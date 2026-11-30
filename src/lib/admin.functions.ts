import { createServerFn } from "@tanstack/react-start";

export type AdminSite = {
  slug: string;
  name: string;
  owner: string;
  kind: string;
  status: string;
  views: number;
  createdAt: string;
};

export type AdminTrial = { id: number; name: string; whatsapp: string; createdAt: string };

export type AdminOverview = {
  ok: true;
  daily: Array<{ day: string; searches: number }>;
  trials: AdminTrial[];
  sites: AdminSite[];
  announcement: string;
  stats: { searchesToday: number };
};

export type AdminFail = { ok: false; code: string };

const T = (data: { token: string }) => String(data?.token || "");

async function guard(token: string) {
  const { verifyAdminToken } = await import("./keys.server");
  return verifyAdminToken(token);
}

export const adminLogin = createServerFn({ method: "POST" })
  .validator((data: { password: string }) => ({ password: String(data?.password || "") }))
  .handler(async ({ data }): Promise<{ ok: true; token: string } | AdminFail> => {
    const { getClientIp, allowAttempt } = await import("./rate-limit.server");
    const ip = getClientIp();
    if (ip) {
      const { dbConfigured, getDb } = await import("./db-app.server");
      if (dbConfigured()) {
        try {
          const sql = await getDb();
          if (!await allowAttempt(sql, "admin:ip:" + ip, 8)) {
            await new Promise((resolve) => setTimeout(resolve, 900));
            return { ok: false, code: "MUITAS_TENTATIVAS" };
          }
        } catch (error) {
          console.error("[adminLogin rate limit]", error instanceof Error ? error.name : "unknown");
          return { ok: false, code: "ERRO_SERVIDOR" };
        }
      }
    }
    const { checkAdminPassword, issueAdminToken } = await import("./keys.server");
    const result = checkAdminPassword(data.password);
    if (result === "sem-senha") return { ok: false, code: "SEM_SENHA" };
    if (result === "errada") {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return { ok: false, code: "SENHA_ERRADA" };
    }
    return { ok: true, token: issueAdminToken() };
  });

export const adminOverview = createServerFn({ method: "POST" })
  .validator((data: { token: string }) => ({ token: T(data) }))
  .handler(async ({ data }): Promise<AdminOverview | AdminFail> => {
    if (!(await guard(data.token))) return { ok: false, code: "SESSAO" };
    const { getDb: getSql } = await import("./db-app.server");
    const sql = await getSql();

    const searches = await sql.query<{ n: number }>(
      "select coalesce(sum(count), 0) as n from search_usage where day = (now() at time zone 'America/Sao_Paulo')::date",
    );

    const days = await sql.query<{ day: string; searches: number }>(
      `select to_char(d::date, 'YYYY-MM-DD') as day,
              coalesce((select sum(u.count) from search_usage u where u.day = d::date), 0) as searches
         from generate_series(
                ((now() at time zone 'America/Sao_Paulo')::date - 13)::timestamp,
                (now() at time zone 'America/Sao_Paulo')::timestamp,
                interval '1 day') as d
        order by d`,
    );

    const trials = await sql.query<{ id: number; name: string; whatsapp: string; created_at: string }>(
      `select id, name, whatsapp,
              to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as created_at
         from trials order by id desc limit 50`,
    );
    const sitesRows = await sql.query<{
      slug: string;
      name: string;
      kind: string;
      status: string;
      views: number;
      created_at: string;
      buyer: string | null;
    }>(
      `select s.slug, s.name, s.kind, s.status, s.views,
              to_char(s.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as created_at, k.buyer
         from sites s left join access_keys k on k.id = s.key_id order by s.id desc limit 100`,
    );
    const announcement = await sql.query<{ value: string }>(
      "select value from app_settings where key = 'announcement'",
    );

    return {
      ok: true,
      sites: sitesRows.map((s) => ({
        slug: s.slug,
        name: s.name,
        owner: s.buyer || "—",
        kind: s.kind,
        status: s.status,
        views: Number(s.views),
        createdAt: s.created_at,
      })),
      trials: trials.map((t) => ({ id: t.id, name: t.name, whatsapp: t.whatsapp, createdAt: t.created_at })),
      announcement: announcement[0]?.value ?? "",
      daily: days.map((d) => ({ day: d.day, searches: Number(d.searches) })),
      stats: { searchesToday: Number(searches[0]?.n ?? 0) },
    };
  });

export const adminSetAnnouncement = createServerFn({ method: "POST" })
  .validator((data: { token: string; text: string }) => ({
    token: T(data),
    text: String(data?.text ?? "").trim().slice(0, 300),
  }))
  .handler(async ({ data }): Promise<{ ok: true } | AdminFail> => {
    if (!(await guard(data.token))) return { ok: false, code: "SESSAO" };
    const { getDb: getSql } = await import("./db-app.server");
    const sql = await getSql();
    await sql.query(
      `insert into app_settings (key, value) values ('announcement', $1)
       on conflict (key) do update set value = $1, updated_at = now()`,
      [data.text],
    );
    return { ok: true };
  });

export const adminSiteAction = createServerFn({ method: "POST" })
  .validator((data: { token: string; slug: string; action: "suspender" | "reativar" | "excluir" }) => ({
    token: T(data),
    slug: String(data?.slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60),
    action: (["suspender", "reativar", "excluir"].includes(data?.action) ? data.action : "suspender") as
      | "suspender"
      | "reativar"
      | "excluir",
  }))
  .handler(async ({ data }): Promise<{ ok: true } | AdminFail> => {
    if (!(await guard(data.token))) return { ok: false, code: "SESSAO" };
    const { getDb: getSql } = await import("./db-app.server");
    const sql = await getSql();
    if (data.action === "excluir") await sql.query("delete from sites where slug = $1", [data.slug]);
    else
      await sql.query("update sites set status = $2 where slug = $1", [
        data.slug,
        data.action === "suspender" ? "suspenso" : "ativo",
      ]);
    return { ok: true };
  });
