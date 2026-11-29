import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { getRequestHeader } from "@tanstack/react-start/server";
import type { Sql } from "./db";

/** Vercel supplies these headers; only persist a hash of the IP-based scope. */
export function getClientIp() {
  const forwarded =
    getRequestHeader("x-vercel-forwarded-for") ??
    getRequestHeader("x-real-ip") ??
    getRequestHeader("x-forwarded-for") ??
    "";
  const ip = forwarded.split(",")[0]?.trim() ?? "";
  return isIP(ip) ? ip : null;
}

/** Atomically allow a bounded number of attempts per scope in a 15-minute window. */
export async function allowAttempt(sql: Sql, scope: string, limit: number) {
  const key = createHash("sha256").update(scope).digest("hex");
  const rows = await sql.query<{ attempts: number }>(
    `insert into email_auth_attempts (scope, attempts, reset_at)
     values ($1, 1, now() + interval '15 minutes')
     on conflict (scope) do update set
       attempts = case when email_auth_attempts.reset_at <= now() then 1 else email_auth_attempts.attempts + 1 end,
       reset_at = case when email_auth_attempts.reset_at <= now() then excluded.reset_at else email_auth_attempts.reset_at end
     returning attempts`,
    [key],
  );
  return rows[0]?.attempts <= limit;
}
