import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { LEGAL } from "@/lib/legal";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Página de documento legal: cabeçalho, índice e seções numeradas. */
export function LegalPage({ title, intro, sections, other }: { title: string; intro: React.ReactNode; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <div className="min-h-screen">
      <header className="glass-strong sticky top-0 z-30 border-b border-white/70">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-stone-900">
            <LogoMark className="h-8 w-8" /> {LEGAL.brand}
          </Link>
          <Link href={other.href} className="ml-auto text-sm font-medium text-stone-600 hover:text-brand-700">{other.label}</Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Documento</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-stone-500">Última atualização: {LEGAL.updatedAt}</p>
        <div className="mt-6 text-stone-700">{intro}</div>

        <nav aria-label="Índice" className="surface mt-8 rounded-2xl border p-5">
          <p className="text-sm font-semibold text-stone-900">Nesta página</p>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`} className="text-stone-600 hover:text-brand-700">{i + 1}. {s.title}</a></li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="text-xl font-semibold tracking-tight text-stone-900">{i + 1}. {s.title}</h2>
              <div className="mt-3 space-y-3 leading-relaxed text-stone-700 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">{s.body}</div>
            </section>
          ))}
        </div>
      </main>
      <footer className="border-t border-stone-200/70 py-8 text-center text-sm text-stone-500">
        <Link href="/" className="hover:text-stone-800">Início</Link> · <Link href="/termos" className="hover:text-stone-800">Termos de Uso</Link> · <Link href="/privacidade" className="hover:text-stone-800">Privacidade</Link>
      </footer>
    </div>
  );
}
