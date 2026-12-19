import Link from "next/link";
import { Flower2 } from "lucide-react";
import { getOrgContext } from "@/lib/org";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, Empty, Field, Input, PageHeader } from "@/components/ui";
import { Form } from "@/components/form";
import { SubmitButton } from "@/components/submit-button";
import { BouquetPreview } from "@/components/bouquet-preview";
import { expandOrder, parseConfig, SHAPES, type Shape } from "@/lib/bouquet";
import { defaultPhotos } from "@/lib/montador-assets";
import { dateBR, money, whatsappLink } from "@/lib/format";
import { confirmBouquet, rejectBouquet } from "./actions";

export const metadata = { title: "Buquês da vitrine" };

type Req = {
  id: string; code: string; status: "nova" | "confirmada" | "recusada"; shape: Shape; paper: string | null; ribbon: string | null;
  addons: { label: string; price: number }[]; layout: string[]; customer_name: string; customer_phone: string;
  fulfillment: "retirada" | "entrega"; delivery_date: string; region_label: string | null; address: string | null; card_message: string | null;
  discount_total: number; delivery_fee: number; total: number; final_value: number | null; order_id: string | null; created_at: string;
  bouquet_items: { supply_id: string; quantity: number; unit_price: number; discounted_qty: number }[];
};
type Sup = { id: string; name: string; quantity: number; cost: number | null; builder_kind: "flor" | "folhagem" | null; unit: string };

const STATUS = { nova: "Nova", confirmada: "Confirmada", recusada: "Recusada" } as const;
const TONE = { nova: "bg-brand-100 text-brand-800", confirmada: "bg-emerald-100 text-emerald-800", recusada: "bg-stone-200 text-stone-700" } as const;

export default async function MontadorPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams;
  const tab = sp.s === "todas" ? "todas" : "nova";
  const { org } = await getOrgContext();
  const supabase = await createClient();
  let q = supabase.from("bouquet_requests").select("*, bouquet_items(supply_id, quantity, unit_price, discounted_qty)")
    .eq("org_id", org.id).order("created_at", { ascending: false }).limit(50);
  if (tab === "nova") q = q.eq("status", "nova");
  const { data } = await q;
  const reqs = (data ?? []) as Req[];

  const ids = [...new Set(reqs.flatMap((r) => r.bouquet_items.map((i) => i.supply_id)))];
  const [{ data: sups }, { data: photos }] = ids.length
    ? await Promise.all([
        supabase.from("supplies").select("id, name, quantity, cost, builder_kind, unit").in("id", ids),
        supabase.from("supply_photos").select("supply_id, variant, url").in("supply_id", ids).order("variant"),
      ])
    : [{ data: [] }, { data: [] }];
  const supById = new Map(((sups ?? []) as Sup[]).map((s) => [s.id, s]));
  const photosBy = new Map<string, string[]>();
  for (const p of (photos ?? []) as { supply_id: string; url: string }[]) photosBy.set(p.supply_id, [...(photosBy.get(p.supply_id) ?? []), p.url]);
  const cfg = parseConfig((org as { builder_config?: unknown }).builder_config);
  const colorOf = (list: { id: string; label: string; color: string }[], v: string | null) =>
    list.find((s) => s.id === v || s.label === v)?.color ?? null;

  return (
    <>
      <PageHeader title="Buquês da vitrine" subtitle="Solicitações feitas no montador. Confira a ficha e confirme para virar pedido." />
      <nav className="mb-4 flex gap-2" aria-label="Filtro">
        {(["nova", "todas"] as const).map((t) => (
          <Link key={t} href={t === "nova" ? "/app/montador" : "/app/montador?s=todas"} aria-current={tab === t ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${tab === t ? "border-brand-600 bg-brand-600 text-white" : "bg-white/70 text-stone-700 dark:bg-white/5 dark:text-stone-200"}`}>
            {t === "nova" ? "Aguardando resposta" : "Todas"}
          </Link>
        ))}
      </nav>
      {reqs.length === 0 ? (
        <Card><Empty icon={Flower2} title={tab === "nova" ? "Nenhuma solicitação nova" : "Nenhuma solicitação ainda"}>
          Quando um cliente montar um buquê na vitrine, ele aparece aqui. Ative o montador em Configurações.
        </Empty></Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {reqs.map((r) => {
            const sel = Object.fromEntries(r.bouquet_items.map((i) => [i.supply_id, i.quantity]));
            const items = r.bouquet_items.map((i) => {
              const s = supById.get(i.supply_id);
              const name = s?.name ?? "Insumo removido";
              return { id: i.supply_id, name, kind: (s?.builder_kind ?? "flor") as "flor" | "folhagem", photos: photosBy.get(i.supply_id) ?? defaultPhotos(name) };
            });
            const cost = r.bouquet_items.reduce((t, i) => t + i.quantity * Number(supById.get(i.supply_id)?.cost ?? 0), 0);
            const value = Number(r.final_value ?? r.total);
            const net = value - Number(r.delivery_fee);
            const margin = net > 0 ? ((net - cost) / net) * 100 : 0;
            const wa = whatsappLink(r.customer_phone);
            return (
              <Card key={r.id}>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="surface w-full shrink-0 rounded-2xl border p-2 sm:w-44">
                    <BouquetPreview order={expandOrder(r.layout, sel)} items={items} shape={r.shape}
                      paperColor={colorOf(cfg.papers, r.paper)} ribbonColor={colorOf(cfg.ribbons, r.ribbon)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-stone-900 dark:text-stone-100">#{r.code}</h2>
                      <Badge className={TONE[r.status]}>{STATUS[r.status]}</Badge>
                      {r.order_id && <Link href={`/app/pedidos/${r.order_id}`} className="text-sm text-brand-700 underline">ver pedido</Link>}
                    </div>
                    <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
                      {r.customer_name} · {wa ? <a href={wa} target="_blank" rel="noopener" className="hover:text-emerald-700">{r.customer_phone}</a> : r.customer_phone}
                    </p>
                    <p className="text-sm text-stone-500">
                      {r.fulfillment === "entrega" ? `Entrega${r.region_label ? ` · ${r.region_label}` : ""}` : "Retirada"} em {dateBR(r.delivery_date)}
                      {" · "}{SHAPES.find((s) => s.id === r.shape)?.label}{r.paper ? ` · papel ${r.paper}` : ""}{r.ribbon ? ` · laço ${r.ribbon}` : ""}
                    </p>
                    {r.address && <p className="text-sm text-stone-500">{r.address}</p>}
                    {r.card_message && <p className="mt-1 rounded-lg bg-stone-100 p-2 text-sm italic text-stone-700 dark:bg-white/5 dark:text-stone-300">“{r.card_message}”</p>}
                    {r.addons.length > 0 && <p className="mt-1 text-sm text-stone-600">+ {r.addons.map((a) => a.label).join(", ")}</p>}
                  </div>
                </div>

                <table className="mt-4 w-full text-sm">
                  <caption className="sr-only">Ficha do buquê</caption>
                  <thead className="text-left text-xs text-stone-500">
                    <tr><th className="py-1 font-medium">Insumo</th><th className="text-right font-medium">Usa</th><th className="text-right font-medium">Tem</th><th className="text-right font-medium">Fica</th></tr>
                  </thead>
                  <tbody>
                    {r.bouquet_items.map((i) => {
                      const s = supById.get(i.supply_id);
                      const has = Number(s?.quantity ?? 0);
                      const left = has - i.quantity;
                      return (
                        <tr key={i.supply_id} className="border-t border-stone-200/70 dark:border-white/10">
                          <td className="py-1.5">{s?.name ?? "Insumo removido"}{i.discounted_qty > 0 && <span className="ml-1 text-xs text-brand-700">({i.discounted_qty} flor do dia)</span>}</td>
                          <td className="text-right tabular-nums">{i.quantity}</td>
                          <td className="text-right tabular-nums">{has}</td>
                          <td className={`text-right tabular-nums ${left < 0 ? "font-semibold text-red-600" : ""}`}>{left}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-xs text-stone-500">Custo</dt><dd className="font-medium tabular-nums">{money(cost)}</dd></div>
                  <div><dt className="text-xs text-stone-500">Valor{r.final_value != null && Number(r.final_value) !== Number(r.total) ? " (ajustado)" : ""}</dt><dd className="font-medium tabular-nums">{money(value)}</dd></div>
                  <div><dt className="text-xs text-stone-500">Margem</dt><dd className={`font-medium tabular-nums ${margin < 30 ? "text-amber-700" : "text-emerald-700"}`}>{margin.toFixed(0)}%</dd></div>
                </dl>
                <p className="mt-1 text-xs text-stone-500">Estimativa do cliente: {money(r.total)}{Number(r.discount_total) > 0 ? ` (já com ${money(r.discount_total)} de flor do dia)` : ""}{Number(r.delivery_fee) > 0 ? ` · entrega ${money(r.delivery_fee)}` : ""}</p>

                {r.status === "nova" && (
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <Form action={confirmBouquet} className="flex flex-1 items-end gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <Field label="Valor final" className="flex-1">
                        <Input name="value" inputMode="decimal" defaultValue={value.toFixed(2).replace(".", ",")} aria-describedby={`h-${r.id}`} />
                      </Field>
                      <SubmitButton>Confirmar pedido</SubmitButton>
                    </Form>
                    <Form action={rejectBouquet}>
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton variant="secondary">Recusar</SubmitButton>
                    </Form>
                  </div>
                )}
                {r.status === "nova" && <p id={`h-${r.id}`} className="mt-1 text-xs text-stone-500">Ao confirmar, o estoque é conferido de novo e o pedido entra em Pedidos. A baixa acontece quando ele for para produção.</p>}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
