import { ArrowLeft, BadgeCheck, Check, Sparkles } from "lucide-react";

export function PlanApp() {
  return (
    <main className="min-h-screen bg-[#f4f9fd] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <a href="/app" className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-800 shadow-sm transition hover:bg-sky-50">
          <ArrowLeft className="size-4" /> Voltar ao LeadHunter
        </a>
        <section className="mx-auto mt-10 rounded-3xl border border-sky-200 bg-white p-6 shadow-[0_20px_60px_-38px_rgba(15,85,130,.45)] sm:p-10">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <Sparkles className="size-6" />
          </div>
          <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-sky-700">
            <BadgeCheck className="size-4" /> Acesso atual
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Tudo liberado para sua conta</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Faça buscas, use as ferramentas de IA e crie ou publique sites sem cotas de plano. O Google pode limitar os resultados disponíveis em cada consulta.
          </p>
          <ul className="mt-7 grid gap-3 border-t border-slate-100 pt-6 text-sm text-slate-700 sm:grid-cols-2">
            {["Buscas sem limite diário", "Até 60 resultados por consulta do Google", "Gerações de IA sem cota diária", "Sites e publicações sem limite de plano", "Sem cobrança de plano ou checkout ativo"].map((feature) => (
              <li key={feature} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sky-600" />{feature}</li>
            ))}
          </ul>
        </section>
        <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-5 text-slate-500">
          O login Google já está conectado ao provedor integrado. A conta não precisa informar uma chave OAuth no aplicativo.
        </p>
      </div>
    </main>
  );
}
