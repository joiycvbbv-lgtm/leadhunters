import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  Activity,
  ExternalLink,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import {
  adminLogin,
  adminOverview,
  adminSetAnnouncement,
  adminSiteAction,
  type AdminOverview,
} from "@/lib/admin.functions";

const TOKEN = "lh_admin_token";
const panel = "rounded-2xl border border-sky-100 bg-white shadow-sm shadow-sky-950/[0.04]";
const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:opacity-60";
const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100";

function dateLabel(value: string) {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function waLink(phone: string, name: string) {
  const digits = phone.replace(/\D/g, "");
  const number = digits.startsWith("55") ? digits : `55${digits}`;
  const message = `Oi, ${name || "tudo bem"}! Posso ajudar você a conhecer melhor o LeadHunter?`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function AdminApp() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const load = useCallback(async (currentToken: string) => {
    const result = await adminOverview({ data: { token: currentToken } }).catch(() => null);
    if (result?.ok) {
      setData(result);
      setAnnouncement(result.announcement);
      return;
    }
    sessionStorage.removeItem(TOKEN);
    setToken("");
    setData(null);
    setLoginError("Sua sessão terminou. Entre novamente.");
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(TOKEN);
    if (saved) {
      setToken(saved);
      void load(saved);
    }
  }, [load]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLoginError("");
    try {
      const result = await adminLogin({ data: { password } });
      if (!result.ok) {
        setLoginError(
          result.code === "SEM_SENHA"
            ? "Defina ADMIN_PASSWORD nas variáveis de ambiente da Vercel."
            : "Senha incorreta.",
        );
        return;
      }
      sessionStorage.setItem(TOKEN, result.token);
      setToken(result.token);
      setPassword("");
      await load(result.token);
    } catch {
      setLoginError("Não foi possível conectar ao painel. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function saveAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const result = await adminSetAnnouncement({ data: { token, text: announcement } }).catch(() => null);
    if (result?.ok) setNotice("Aviso atualizado para os clientes.");
    else setNotice("Não foi possível salvar o aviso. Atualize a página e tente novamente.");
    await load(token);
    setBusy(false);
  }

  async function updateSite(slug: string, action: "suspender" | "reativar" | "excluir") {
    if (action === "excluir" && !window.confirm("Excluir este site permanentemente?")) return;
    setBusy(true);
    const result = await adminSiteAction({ data: { token, slug, action } }).catch(() => null);
    setNotice(result?.ok ? "Site atualizado." : "Não foi possível atualizar o site.");
    await load(token);
    setBusy(false);
  }

  function logout() {
    sessionStorage.removeItem(TOKEN);
    setToken("");
    setData(null);
    setAnnouncement("");
  }

  if (!token || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-sky-50/70 px-4 py-10">
        <form onSubmit={(event) => void login(event)} className={`w-full max-w-md space-y-5 p-6 sm:p-8 ${panel}`}>
          <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <ShieldCheck className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">LeadHunter</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-950">Painel administrativo</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">Entre com a senha de administração para gerenciar o app.</p>
          </div>
          <label className="block space-y-2 text-sm font-semibold text-slate-700">
            Senha de administração
            <input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Digite sua senha" className={input} autoComplete="current-password" />
          </label>
          {loginError && <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">{loginError}</p>}
          <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
            Acessar painel
          </button>
        </form>
      </main>
    );
  }

  const maxSearches = Math.max(1, ...data.daily.map((day) => day.searches));
  const today = data.stats.searchesToday;

  return (
    <main className="min-h-screen bg-sky-50/60 px-4 py-5 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${panel}`}>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">Área de controle</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Painel administrativo</h1>
            <p className="mt-1 text-sm text-slate-600">Visão do produto, sites e suporte aos usuários.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => void load(token)}>
              <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> Atualizar
            </button>
            <button type="button" className={secondaryButton} onClick={logout}>
              <LogOut className="size-4" /> Sair
            </button>
          </div>
        </header>

        {notice && <p role="status" className={`rounded-xl border px-4 py-3 text-sm font-medium ${notice.includes("Não foi") ? "border-rose-200 bg-rose-50 text-rose-700" : "border-sky-200 bg-sky-50 text-sky-800"}`}>{notice}</p>}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumo do aplicativo">
          <article className={`p-5 ${panel}`}>
            <div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">Buscas hoje</span><Activity className="size-5 text-sky-600" /></div>
            <p className="mt-3 text-3xl font-bold tracking-tight">{today.toLocaleString("pt-BR")}</p>
            <p className="mt-1 text-xs text-slate-500">Atividade de prospecção</p>
          </article>
          <article className={`p-5 ${panel}`}>
            <div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">Sites publicados</span><Store className="size-5 text-sky-600" /></div>
            <p className="mt-3 text-3xl font-bold tracking-tight">{data.sites.filter((site) => site.status === "ativo").length}</p>
            <p className="mt-1 text-xs text-slate-500">Disponíveis para visita</p>
          </article>
          <article className={`p-5 ${panel}`}>
            <div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">Pessoas em teste</span><Users className="size-5 text-sky-600" /></div>
            <p className="mt-3 text-3xl font-bold tracking-tight">{data.trials.length}</p>
            <p className="mt-1 text-xs text-slate-500">Cadastros recentes</p>
          </article>
          <article className={`p-5 ${panel}`}>
            <div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">Acesso ao app</span><Sparkles className="size-5 text-sky-600" /></div>
            <p className="mt-3 text-lg font-bold tracking-tight">Google ou e-mail</p>
            <p className="mt-1 text-xs text-slate-500">Sem cobrança ativa nesta fase</p>
          </article>
        </section>

        <section className={`p-5 sm:p-6 ${panel}`}>
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-bold">Atividade de busca</h2>
              <p className="mt-1 text-sm text-slate-500">Volume diário dos últimos dias disponíveis.</p>
            </div>
            <p className="text-sm font-semibold text-sky-700">{today.toLocaleString("pt-BR")} buscas hoje</p>
          </div>
          <div className="mt-6 grid h-40 grid-cols-[repeat(14,minmax(0,1fr))] items-end gap-1 sm:gap-2">
            {data.daily.slice(-14).map((day) => (
              <div key={day.day} className="flex h-full min-w-0 flex-col items-center justify-end gap-2" title={`${day.day}: ${day.searches} buscas`}>
                <div className="w-full max-w-10 rounded-t-md bg-sky-500 transition-colors hover:bg-sky-700" style={{ height: `${Math.max(4, (day.searches / maxSearches) * 112)}px` }} />
                <span className="max-w-full truncate text-[9px] text-slate-500 sm:text-[10px]">{day.day.slice(-2)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={`p-5 sm:p-6 ${panel}`}>
          <div>
            <h2 className="text-lg font-bold">Aviso para clientes</h2>
            <p className="mt-1 text-sm text-slate-500">O aviso aparece no painel dos usuários. Deixe vazio para removê-lo.</p>
          </div>
          <form onSubmit={(event) => void saveAnnouncement(event)} className="mt-4 space-y-3">
            <textarea value={announcement} onChange={(event) => setAnnouncement(event.target.value)} rows={3} maxLength={500} placeholder="Escreva um aviso claro e curto..." className={input} />
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <span className="text-xs text-slate-500">{announcement.length}/500 caracteres</span>
              <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="size-4 animate-spin" />} Publicar aviso</button>
            </div>
          </form>
        </section>

        <section className={`p-5 sm:p-6 ${panel}`}>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Sites publicados</h2>
              <p className="mt-1 text-sm text-slate-500">Revise os sites criados no app e controle a publicação.</p>
            </div>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">{data.sites.length}</span>
          </div>
          {data.sites.length ? (
            <div className="mt-4 divide-y divide-slate-100">
              {data.sites.map((site) => (
                <article key={site.slug} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-semibold">{site.name}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${site.status === "ativo" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{site.status === "ativo" ? "Publicado" : "Suspenso"}</span>
                      <span className="text-xs text-slate-500">{site.kind === "final" ? "Site final" : "Prévia"}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{site.owner} · {site.views.toLocaleString("pt-BR")} visitas · {dateLabel(site.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a className={secondaryButton} href={`/s/${site.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Abrir site</a>
                    {site.status === "ativo" ? (
                      <button type="button" disabled={busy} className={secondaryButton} onClick={() => void updateSite(site.slug, "suspender")}>Suspender</button>
                    ) : (
                      <button type="button" disabled={busy} className={secondaryButton} onClick={() => void updateSite(site.slug, "reativar")}>Reativar</button>
                    )}
                    <button type="button" disabled={busy} className="inline-flex min-h-9 items-center rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50" onClick={() => void updateSite(site.slug, "excluir")}>Excluir</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="mt-5 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Ainda não há sites publicados.</p>}
        </section>

        <section className={`p-5 sm:p-6 ${panel}`}>
          <div>
            <h2 className="text-lg font-bold">Pessoas em teste</h2>
            <p className="mt-1 text-sm text-slate-500">Acompanhe os cadastros e ofereça ajuda para começar.</p>
          </div>
          {data.trials.length ? (
            <div className="mt-4 divide-y divide-slate-100">
              {data.trials.map((trial) => (
                <article key={trial.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold">{trial.name || "Sem nome"}</h3>
                    <p className="mt-1 text-sm text-slate-500">{trial.whatsapp} · cadastro em {dateLabel(trial.createdAt)}</p>
                  </div>
                  <a className={secondaryButton} href={waLink(trial.whatsapp, trial.name)} target="_blank" rel="noreferrer"><MessageCircle className="size-4" /> Oferecer ajuda</a>
                </article>
              ))}
            </div>
          ) : <p className="mt-5 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Nenhum cadastro de teste por enquanto.</p>}
        </section>
        <footer className="pb-4 text-center text-xs text-slate-500">Painel LeadHunter · acesso protegido para administração</footer>
      </div>
    </main>
  );
}
