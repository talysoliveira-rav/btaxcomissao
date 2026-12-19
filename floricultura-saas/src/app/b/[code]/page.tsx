import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBouquet } from "@/lib/storefront";
import { BouquetPreview } from "@/components/bouquet-preview";
import { LogoMark } from "@/components/logo";
import { expandOrder, SHAPES } from "@/lib/bouquet";
import { defaultPhotos } from "@/lib/montador-assets";

export const dynamic = "force-dynamic";
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const d = await getBouquet(code);
  if (!d) return { title: "Buquê não encontrado", robots: { index: false } };
  const count = d.items.reduce((s, i) => s + i.quantity, 0);
  return {
    title: { absolute: `Buquê montado · ${d.store.name}` },
    description: `${count} hastes · ${d.items.map((i) => i.name).join(", ")}`,
    robots: { index: false },
  };
}

/** Link público do buquê: só a composição e o valor estimado. Nenhum dado do cliente. */
export default async function BouquetPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const d = await getBouquet(code);
  if (!d) notFound();
  const sel = Object.fromEntries(d.items.map((i) => [i.id, i.quantity]));
  const order = expandOrder(d.bouquet.layout, sel);
  const items = d.items.map((i) => ({ id: i.id, name: i.name, kind: i.kind, photos: i.photos.length ? i.photos : defaultPhotos(i.name) }));
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <header className="mb-4 flex items-center gap-2">
        {d.store.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.store.logo_url} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : <LogoMark className="h-8 w-8" />}
        <div>
          <p className="text-sm font-semibold text-stone-900">{d.store.name}</p>
          <p className="text-xs text-stone-500">Buquê montado na vitrine</p>
        </div>
      </header>
      <div className="surface rounded-3xl border p-3">
        <BouquetPreview order={order} items={items} shape={d.bouquet.shape} />
      </div>
      <ul className="mt-4 space-y-1 text-sm text-stone-700">
        {d.items.map((i) => <li key={i.id} className="flex justify-between"><span>{i.name}</span><span className="tabular-nums">{i.quantity} {i.quantity === 1 ? "haste" : "hastes"}</span></li>)}
      </ul>
      <p className="mt-3 text-xs text-stone-500">
        {SHAPES.find((s) => s.id === d.bouquet.shape)?.label}{d.bouquet.paper ? ` · papel ${d.bouquet.paper}` : ""}{d.bouquet.ribbon ? ` · laço ${d.bouquet.ribbon}` : ""}
        {d.bouquet.addons.length ? ` · ${d.bouquet.addons.join(", ")}` : ""}
      </p>
      <p className="mt-4 text-lg font-semibold text-stone-900">{brl(Number(d.bouquet.total))} <span className="text-xs font-normal text-stone-500">valor estimado, a confirmar pela loja</span></p>
      <Link href={`/loja/${d.store.slug}/montar`} className="btn-primary mt-5 flex min-h-12 items-center justify-center rounded-xl text-sm font-semibold">Montar outro buquê</Link>
    </main>
  );
}
