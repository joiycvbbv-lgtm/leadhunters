import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  Check,
  Globe,
  LayoutDashboard,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Encontre novos negócios",
    description:
      "Pesquise estabelecimentos por segmento e localização para descobrir oportunidades na sua região.",
  },
  {
    icon: Building2,
    title: "Conheça cada oportunidade",
    description:
      "Consulte as informações públicas do estabelecimento e veja fotos quando estiverem disponíveis.",
  },
  {
    icon: Sparkles,
    title: "Apresente uma ideia de site",
    description:
      "Gere uma primeira versão com IA, personalize os detalhes e revise antes de publicar.",
  },
  {
    icon: LayoutDashboard,
    title: "Acompanhe suas conversas",
    description:
      "Organize contatos e próximos passos em um painel simples de usar no computador ou celular.",
  },
];

const steps = [
  ["01", "Escolha um segmento", "Defina que tipo de empresa você quer atender."],
  ["02", "Pesquise uma região", "Descubra estabelecimentos e revise as informações disponíveis."],
  ["03", "Organize a prospecção", "Salve oportunidades, planeje o contato e prepare uma apresentação."],
];

function Home() {
  return (
    <main className="marketing-home min-h-screen overflow-hidden bg-[#f5faff] text-[#17334b]">
      <header className="marketing-nav mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <a href="/" className="flex items-center gap-3" aria-label="LeadHunter início">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e5f3ff] text-[#176da8]">
            <Target aria-hidden="true" size={21} strokeWidth={2.3} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-[#17334b]">
            Lead<span className="text-[#2688c8]">Hunter</span>
          </span>
        </a>

        <nav className="hidden items-center gap-8 text-sm font-semibold text-[#567087] md:flex" aria-label="Navegação principal">
          <a className="transition hover:text-[#176da8]" href="#recursos">Recursos</a>
          <a className="transition hover:text-[#176da8]" href="#como-funciona">Como funciona</a>
          <a className="transition hover:text-[#176da8]" href="#perguntas">Perguntas</a>
        </nav>

        <a
          href="/app"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#176da8] px-4 text-sm font-bold text-white shadow-lg shadow-sky-900/10 transition hover:bg-[#125b8f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176da8] sm:px-5"
        >
          Acessar painel <ArrowRight aria-hidden="true" size={16} />
        </a>
      </header>

      <section className="marketing-hero relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 sm:pb-24 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d8eaf7] bg-white/90 px-3.5 py-2 text-xs font-bold uppercase tracking-[.12em] text-[#176da8] shadow-sm">
            <Sparkles aria-hidden="true" size={14} />
            Prospecção mais organizada
          </div>
          <h1 className="max-w-3xl text-4xl font-black leading-[1.05] tracking-[-.045em] text-[#17334b] sm:text-5xl lg:text-6xl">
            Encontre empresas e transforme oportunidades em conversas.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#567087] sm:text-lg sm:leading-8">
            Busque estabelecimentos por segmento e região, organize seus contatos e prepare uma apresentação de site com apoio de inteligência artificial.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="/app"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#176da8] px-6 text-sm font-bold text-white shadow-xl shadow-sky-900/15 transition hover:-translate-y-0.5 hover:bg-[#125b8f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176da8]"
            >
              Conhecer o painel <ArrowRight aria-hidden="true" size={17} />
            </a>
            <a
              href="#como-funciona"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#d7e7f2] bg-white px-6 text-sm font-bold text-[#254963] transition hover:border-[#a9d0eb] hover:bg-[#f5faff]"
            >
              Ver como funciona
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#567087]">
            <span className="inline-flex items-center gap-2"><Check aria-hidden="true" className="text-[#2688c8]" size={16} /> Busca por região</span>
            <span className="inline-flex items-center gap-2"><Check aria-hidden="true" className="text-[#2688c8]" size={16} /> Contatos organizados</span>
            <span className="inline-flex items-center gap-2"><Check aria-hidden="true" className="text-[#2688c8]" size={16} /> Sites editáveis</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="marketing-orbit absolute -right-20 -top-16 h-72 w-72 rounded-full border border-[#c9e4f6] sm:-right-10" aria-hidden="true" />
          <div className="marketing-orbit absolute -bottom-16 -left-12 h-56 w-56 rounded-full border border-[#d7eaf7]" aria-hidden="true" />
          <div className="relative rounded-[2rem] border border-[#dbeaf5] bg-white p-4 shadow-[0_28px_80px_-38px_rgba(31,93,137,.32)] sm:p-6">
            <div className="flex items-center justify-between border-b border-[#e8f0f6] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.13em] text-[#7b96aa]">Seu fluxo de prospecção</p>
                <p className="mt-1 text-lg font-extrabold text-[#17334b]">Do primeiro filtro ao próximo passo</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e8f4fc] text-[#176da8]">
                <Target aria-hidden="true" size={21} />
              </span>
            </div>
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-4 rounded-2xl border border-[#dcebf5] bg-[#f8fbfe] p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#2688c8] shadow-sm"><MapPin aria-hidden="true" size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#254963]">Busca local</p>
                  <p className="mt-1 text-xs text-[#7890a3]">Segmento e região em um só lugar</p>
                </div>
                <span className="rounded-full bg-[#e8f4fc] px-2.5 py-1 text-[11px] font-bold text-[#176da8]">1</span>
              </div>
              <div className="flex items-center gap-4 rounded-2xl border border-[#dcebf5] bg-[#f8fbfe] p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#2688c8] shadow-sm"><Users aria-hidden="true" size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#254963]">Oportunidades organizadas</p>
                  <p className="mt-1 text-xs text-[#7890a3]">Contatos e próximos passos no painel</p>
                </div>
                <span className="rounded-full bg-[#e8f4fc] px-2.5 py-1 text-[11px] font-bold text-[#176da8]">2</span>
              </div>
              <div className="flex items-center gap-4 rounded-2xl border border-[#dcebf5] bg-[#f8fbfe] p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#2688c8] shadow-sm"><Globe aria-hidden="true" size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#254963]">Apresentação personalizada</p>
                  <p className="mt-1 text-xs text-[#7890a3]">Crie, revise e apresente uma ideia de site</p>
                </div>
                <span className="rounded-full bg-[#e8f4fc] px-2.5 py-1 text-[11px] font-bold text-[#176da8]">3</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#edf7fd] px-4 py-3.5 text-sm font-semibold text-[#315b77]">
              <ShieldCheck aria-hidden="true" className="shrink-0 text-[#2688c8]" size={18} />
              Revise as informações e personalize a abordagem antes de entrar em contato.
            </div>
          </div>
          <div className="pointer-events-none absolute -bottom-8 right-4 hidden items-center gap-3 rounded-2xl border border-[#dcebf5] bg-white px-4 py-3 shadow-xl sm:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f4fc] text-[#176da8]"><Sparkles aria-hidden="true" size={17} /></span>
            <span><strong className="block text-xs text-[#254963]">Seu trabalho, em um fluxo</strong><small className="text-[11px] text-[#7890a3]">Buscar · organizar · apresentar</small></span>
          </div>
        </div>
      </section>

      <section id="recursos" className="border-y border-[#e2edf5] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#2688c8]">Feito para facilitar sua rotina</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17334b] sm:text-4xl">Tudo para prospectar com mais clareza.</h2>
            <p className="mt-4 text-base leading-7 text-[#617c91]">Menos abas e planilhas espalhadas. Um caminho mais simples para encontrar, acompanhar e apresentar oportunidades.</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <article key={title} className="marketing-feature rounded-2xl border border-[#e1edf5] bg-[#fbfdff] p-5 transition duration-200 hover:-translate-y-1 hover:border-[#b9d9ee] hover:shadow-lg hover:shadow-sky-900/5 sm:p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f4fc] text-[#176da8]"><Icon aria-hidden="true" size={20} /></span>
                <h3 className="mt-5 text-base font-bold text-[#254963]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#688196]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[.8fr_1.2fr] lg:gap-20 lg:px-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-[#2688c8]">Um caminho simples</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17334b] sm:text-4xl">Comece com uma região. Avance no seu ritmo.</h2>
          <p className="mt-4 text-base leading-7 text-[#617c91]">O painel reúne as etapas importantes da prospecção para você trabalhar com mais contexto e manter cada oportunidade organizada.</p>
          <a href="/app" className="mt-7 inline-flex min-h-11 items-center gap-2 font-bold text-[#176da8] transition hover:gap-3 hover:text-[#125b8f]">Acessar o LeadHunter <ArrowRight aria-hidden="true" size={17} /></a>
        </div>
        <div className="space-y-3">
          {steps.map(([number, title, description]) => (
            <article key={number} className="flex gap-4 rounded-2xl border border-[#e1edf5] bg-white p-5 shadow-sm sm:gap-5 sm:p-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f4fc] text-sm font-extrabold text-[#176da8]">{number}</span>
              <div><h3 className="font-bold text-[#254963]">{title}</h3><p className="mt-1 text-sm leading-6 text-[#688196]">{description}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section id="perguntas" className="border-y border-[#e2edf5] bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[.7fr_1.3fr] lg:px-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#2688c8]">Perguntas frequentes</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17334b]">Antes de começar.</h2>
            <p className="mt-4 text-sm leading-6 text-[#688196]">Tenha uma visão clara do que o LeadHunter faz e de como começar.</p>
          </div>
          <div className="space-y-3">
            <details className="group rounded-2xl border border-[#e1edf5] bg-[#fbfdff] p-5">
              <summary className="cursor-pointer list-none font-bold text-[#254963] marker:hidden">Como encontro empresas no painel?<span className="float-right text-[#2688c8]">+</span></summary>
              <p className="mt-3 text-sm leading-6 text-[#688196]">Abra a busca de leads, escolha um segmento e informe a cidade ou região. Os resultados dependem da disponibilidade de dados públicos para aquele local.</p>
            </details>
            <details className="group rounded-2xl border border-[#e1edf5] bg-[#fbfdff] p-5">
              <summary className="cursor-pointer list-none font-bold text-[#254963]">As fotos e contatos aparecem para todos os estabelecimentos?</summary>
              <p className="mt-3 text-sm leading-6 text-[#688196]">O painel mostra as informações e fotos que estiverem disponíveis nas fontes públicas integradas. A disponibilidade pode variar de empresa para empresa.</p>
            </details>
            <details className="group rounded-2xl border border-[#e1edf5] bg-[#fbfdff] p-5">
              <summary className="cursor-pointer list-none font-bold text-[#254963]">Posso revisar o site antes de mostrar ao cliente?</summary>
              <p className="mt-3 text-sm leading-6 text-[#688196]">Sim. Use a primeira versão como ponto de partida, personalize o conteúdo e confira a prévia antes de publicar ou apresentar.</p>
            </details>
            <details className="group rounded-2xl border border-[#e1edf5] bg-[#fbfdff] p-5">
              <summary className="cursor-pointer list-none font-bold text-[#254963]">O painel funciona no celular?</summary>
              <p className="mt-3 text-sm leading-6 text-[#688196]">A interface se adapta a telas menores para você consultar oportunidades e acompanhar sua rotina também pelo celular.</p>
            </details>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="marketing-cta relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#176da8] px-6 py-10 text-white shadow-2xl shadow-sky-900/15 sm:px-10 sm:py-14 lg:px-14">
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-sky-100">LeadHunter</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Sua próxima oportunidade pode estar perto.</h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-sky-50 sm:text-base sm:leading-7">Acesse o painel, explore a busca e organize seu primeiro fluxo de prospecção.</p>
            <a href="/app" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-extrabold text-[#176da8] transition hover:-translate-y-0.5 hover:bg-[#eff8fe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Entrar no painel <ArrowRight aria-hidden="true" size={17} /></a>
          </div>
          <div aria-hidden="true" className="absolute -right-20 -top-36 h-80 w-80 rounded-full border border-white/15" />
          <div aria-hidden="true" className="absolute -right-8 -top-24 h-64 w-64 rounded-full border border-white/15" />
        </div>
      </section>

      <footer className="border-t border-[#e2edf5] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-sm text-[#688196] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <span className="font-bold text-[#254963]">LeadHunter · Prospecção inteligente</span>
          <nav className="flex flex-wrap gap-5" aria-label="Links legais">
            <a className="hover:text-[#176da8]" href="/privacidade">Privacidade</a>
            <a className="hover:text-[#176da8]" href="/termos">Termos de uso</a>
            <a className="hover:text-[#176da8]" href="/app">Acessar painel</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: [
      { title: "LeadHunter — Encontre empresas e organize sua prospecção" },
      {
        name: "description",
        content:
          "Encontre estabelecimentos por segmento e região, organize contatos e prepare apresentações de sites com o LeadHunter.",
      },
    ],
  }),
});
