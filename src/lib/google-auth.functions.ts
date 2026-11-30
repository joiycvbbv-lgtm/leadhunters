import { createServerFn } from "@tanstack/react-start";
import type { AccessInfo } from "./keys.server";
import { authMiddleware } from "./auth/middleware";

type GoogleAccessResult =
  | { ok: true; token: string; info: AccessInfo }
  | { ok: false; code: string };

/** Troca uma sessão Google verificada por uma sessão interna do app, sem mostrar keys ao cliente. */
export const authenticateGoogleSession = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: { deviceId: string }) => ({
    deviceId: String(data?.deviceId ?? "").slice(0, 80),
  }))
  .handler(async ({ data, context }): Promise<GoogleAccessResult> => {
    const { getSessionUser } = await import("./auth/verify.server");
    const user = await getSessionUser(context.bearerToken);
    if (!user || user.id !== context.userId || !user.email || !user.emailVerified) {
      return { ok: false, code: "GOOGLE_NAO_VERIFICADO" };
    }
    if (data.deviceId.length < 8) return { ok: false, code: "DADOS_INVALIDOS" };

    const email = user.email.trim().toLowerCase();
    const { getDb } = await import("./db-app.server");
    const { checkAccess, generateKey, hashKey, issueSessionToken } = await import("./keys.server");
    const sql = await getDb();
    const mapped = await sql.query<{ key_id: number }>(
      "select key_id from auth_entitlements where user_id = $1",
      [context.userId],
    );
    let keyId = mapped[0]?.key_id ?? null;
    let createdKeyId: number | null = null;

    if (!keyId) {
      const existing = await sql.query<{ key_id: number }>(
        "select key_id from google_links where lower(trim(email)) = $1 " +
          "union all select key_id from email_accounts where lower(trim(email)) = $1 " +
          "union all select k.id as key_id from access_keys k " +
          "where k.status = 'ativa' and k.kind = 'full' and exists (" +
          "select 1 from orders o where o.key_id = k.id and o.paid_at is not null " +
          "and lower(trim(o.buyer_email)) = $1) order by key_id desc limit 1",
        [email],
      );
      keyId = existing[0]?.key_id ?? null;
      if (!keyId) {
        const created = await sql.query<{ id: number }>(
          "insert into access_keys (key_hash, kind, status, buyer, note, daily_limit, max_devices, plan_id) " +
            "values ($1, 'free', 'ativa', $2, 'Acesso ilimitado via Google', 0, 0, 'free') returning id",
          [hashKey(generateKey("full")), String(user.name || email).slice(0, 200)],
        );
        keyId = created[0]?.id ?? null;
        createdKeyId = keyId;
      }
      if (!keyId) return { ok: false, code: "ERRO_SERVIDOR" };

      try {
        await sql.query(
          "insert into auth_entitlements (user_id, email, key_id) values ($1, $2, $3) " +
            "on conflict (user_id) do nothing",
          [context.userId, email, keyId],
        );
      } catch (error) {
        if (createdKeyId) await sql.query("delete from access_keys where id = $1", [createdKeyId]);
        if ((error as { code?: string }).code === "23505") {
          return { ok: false, code: "CONTA_JA_VINCULADA" };
        }
        throw error;
      }

      const winner = await sql.query<{ key_id: number }>(
        "select key_id from auth_entitlements where user_id = $1",
        [context.userId],
      );
      if (!winner[0]) return { ok: false, code: "ERRO_SERVIDOR" };
      if (createdKeyId && winner[0].key_id !== createdKeyId) {
        await sql.query("delete from access_keys where id = $1", [createdKeyId]);
      }
      keyId = winner[0].key_id;
    }

    await sql.query(
      "update access_keys set plan_id = 'free', daily_limit = 0, max_devices = 0, valid_days = null, valid_minutes = null, activated_at = null, expires_at = null where id = $1 and status = 'ativa'",
      [keyId],
    );

    const token = issueSessionToken(keyId);
    const access = await checkAccess(token, data.deviceId, true);
    if (!access.ok) return { ok: false, code: access.code };
    return { ok: true, token, info: access.info };
  });
