import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { dbConfigured, getDb } from "./db-app.server";
import { checkAccess, generateKey, hashKey, issueSessionToken } from "./keys.server";
import type { Sql } from "./db";
import { allowAttempt, getClientIp } from "./rate-limit.server";

const derive = promisify(scrypt);

async function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = await derive(password, salt, 64) as Buffer;
  return salt + ":" + hash.toString("hex");
}

async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, hash] = (stored ?? "00000000000000000000000000000000:" + "0".repeat(128)).split(":");
  const actual = Buffer.from((await hashPassword(password, salt)).split(":")[1], "hex");
  const expected = Buffer.from(hash, "hex");
  return Boolean(stored) && actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function authenticate(data: {
  mode: "login" | "signup";
  email: string;
  password: string;
  name: string;
  deviceId: string;
}) {
  const { mode, email, password, name, deviceId } = data;
  const invalid = (code: string) => ({ ok: false as const, code });
  if (!dbConfigured()) return invalid("SEM_BANCO");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 8 || password.length > 128 || deviceId.length < 8 || deviceId.length > 80 ||
      (mode === "signup" && (name.length < 2 || name.length > 100))) return invalid("DADOS_INVALIDOS");

  const sql = await getDb();
  const ip = getClientIp();
  if (!await allowAttempt(sql, mode + ":email:" + email, 8) ||
      !await allowAttempt(sql, mode + ":device:" + deviceId, mode === "signup" ? 3 : 20) ||
      (ip !== null && !await allowAttempt(sql, mode + ":ip:" + ip, mode === "signup" ? 12 : 60))) {
    return invalid("MUITAS_TENTATIVAS");
  }

  let keyId: number;
  if (mode === "signup") {
    const passwordHash = await hashPassword(password);
    try {
      const created = await sql.query<{ key_id: number }>(
        `with new_key as (
           insert into access_keys (key_hash, kind, status, buyer, note, daily_limit, max_devices, plan_id)
           values ($1, 'free', 'ativa', $2, 'Acesso ilimitado via e-mail', 0, 0, 'free')
           returning id
         )
         insert into email_accounts (email, password_hash, key_id)
         select $3, $4, id from new_key returning key_id`,
        [hashKey(generateKey("full")), name, email, passwordHash],
      );
      keyId = created[0].key_id;
    } catch (error) {
      if ((error as { code?: string }).code === "23505") return invalid("CADASTRO_INDISPONIVEL");
      throw error;
    }
  } else {
    const [account] = await sql.query<{ key_id: number; password_hash: string }>(
      "select key_id, password_hash from email_accounts where email = $1",
      [email],
    );
    if (!await verifyPassword(password, account?.password_hash)) return invalid("CREDENCIAIS_INVALIDAS");
    keyId = account.key_id;
  }

  await sql.query(
    "update access_keys set plan_id = 'free', daily_limit = 0, max_devices = 0, valid_days = null, valid_minutes = null, activated_at = null, expires_at = null where id = $1 and status = 'ativa'",
    [keyId],
  );

  const token = issueSessionToken(keyId);
  const access = await checkAccess(token, deviceId, true);
  if (!access.ok) return invalid(access.code);
  return { ok: true as const, token, info: access.info };
}
