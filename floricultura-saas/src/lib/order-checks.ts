import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dateBR, num, todayISO } from "./format";
import type { OrderStatus } from "./types";

import type { ConfirmPrompt } from "./confirm";
export type { ConfirmPrompt };

/** Etapas em que a ficha técnica já baixou (ou baixa) as flores do estoque. */
const CONSUMES: OrderStatus[] = ["em_producao", "pronto", "em_rota", "entregue"];
const STAGE_RANK: Record<OrderStatus, number> = { novo: 0, confirmado: 1, em_producao: 2, pronto: 3, em_rota: 4, entregue: 5, cancelado: -1 };

export type Shortage = { name: string; unit: string; need: number; have: number };

/** Insumos que vão faltar se este pedido for para produção agora. */
export async function orderShortages(supabase: SupabaseClient, orderId: string): Promise<Shortage[]> {
  const { data: items } = await supabase.from("order_items").select("product_id, quantity").eq("order_id", orderId).not("product_id", "is", null);
  const products = [...new Set((items ?? []).map((i) => i.product_id as string))];
  if (!products.length) return [];
  const { data: comps } = await supabase
    .from("product_components")
    .select("product_id, quantity, supply_id, supplies(name, unit, quantity)")
    .in("product_id", products);
  const need = new Map<string, Shortage>();
  for (const i of items ?? []) {
    for (const c of (comps ?? []) as unknown as { product_id: string; quantity: number; supply_id: string; supplies: { name: string; unit: string; quantity: number } }[]) {
      if (c.product_id !== i.product_id) continue;
      const cur = need.get(c.supply_id) ?? { name: c.supplies.name, unit: c.supplies.unit, need: 0, have: Number(c.supplies.quantity) };
      cur.need += Number(i.quantity) * Number(c.quantity);
      need.set(c.supply_id, cur);
    }
  }
  return [...need.values()].filter((s) => s.need > s.have + 1e-9);
}

/**
 * Avisos antes de mudar a etapa de um pedido:
 * - a ficha técnica vai pedir mais flores do que há no estoque (saldo ficaria negativo);
 * - o pedido está indo para rota/entregue (ou sendo montado) muito antes da data de entrega.
 * Devolve null quando não há nada a avisar.
 */
export async function statusChangePrompt(supabase: SupabaseClient, orderId: string, next: OrderStatus): Promise<ConfirmPrompt | null> {
  const { data: o } = await supabase.from("orders").select("number, status, stock_consumed, delivery_date").eq("id", orderId).maybeSingle();
  if (!o || next === "cancelado" || STAGE_RANK[next] <= STAGE_RANK[o.status as OrderStatus]) return null;

  const lines: string[] = [];
  let danger = false;

  if (CONSUMES.includes(next) && !o.stock_consumed) {
    const short = await orderShortages(supabase, orderId);
    for (const s of short) {
      lines.push(`${s.name}: a ficha pede ${num(s.need)} ${s.unit}, mas há ${num(Math.max(0, s.have))} no estoque. O saldo ficaria em ${num(s.have - s.need)} ${s.unit}.`);
    }
    if (short.length) danger = true;
  }

  const today = todayISO();
  if (o.delivery_date && o.delivery_date > today) {
    const when = dateBR(o.delivery_date).slice(0, 5);
    if (next === "em_rota" || next === "entregue") {
      lines.push(`A entrega está marcada para ${when}, mas o pedido vai para “${next === "em_rota" ? "Em rota" : "Entregue"}” hoje.`);
    } else if ((next === "em_producao" || next === "pronto") && o.delivery_date > todayISO(2)) {
      lines.push(`A entrega é só em ${when}. Montar agora pode fazer as flores perderem frescor até lá.`);
    }
  }

  if (!lines.length) return null;
  return {
    title: danger ? `Faltam flores para o pedido #${o.number}` : `Confira o pedido #${o.number}`,
    lines,
    confirmLabel: "Avançar mesmo assim",
    tone: danger ? "danger" : "warn",
  };
}
