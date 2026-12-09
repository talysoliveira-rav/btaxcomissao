"use server";
import { run, type ActionResult } from "@/lib/action";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org";
import type { OrderStatus } from "@/lib/types";
import { isValidPhone, maskPhone, sanitizeText } from "@/lib/validation";
import { FieldError, uuid } from "@/lib/form";
import { statusChangePrompt, type ConfirmPrompt } from "@/lib/order-checks";

/** Texto curto saneado (até `max` caracteres); vazio vira null. */
const text = (max = 200, multiline = false) =>
  z.string().nullable().optional().transform((v) => {
    const s = sanitizeText(v ?? "", max, multiline);
    return s === "" ? null : s;
  });
const phoneZ = z
  .string()
  .nullable()
  .optional()
  .refine((v) => !v || !v.trim() || isValidPhone(v), "Telefone inválido. Use DDD + número, ex.: (41) 99968-9700.")
  .transform((v) => (v && v.trim() ? maskPhone(v) : null));
const STATUSES = ["novo", "confirmado", "em_producao", "pronto", "em_rota", "entregue", "cancelado"] as const;

const itemSchema = z.object({
  product_id: z.string().uuid().nullable(),
  description: z.string().transform((v) => sanitizeText(v, 160)).pipe(z.string().min(1, "Descreva cada item do pedido.")),
  quantity: z.coerce.number().int("Quantidade deve ser um número inteiro.").positive("Quantidade deve ser maior que zero.").max(9999),
  unit_price: z.coerce.number().min(0, "Preço não pode ser negativo.").max(1_000_000),
  notes: text(300),
});

const orderSchema = z.object({
  customer_id: z.string().uuid().nullable(),
  new_customer_name: text(120),
  new_customer_phone: phoneZ,
  fulfillment: z.enum(["entrega", "retirada"]),
  channel: text(40),
  delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de entrega inválida.").nullable(),
  delivery_period: z.enum(["manha", "tarde", "noite", "horario"]).nullable(),
  delivery_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:\d{2})?$/, "Horário inválido.").nullable().or(z.literal("").transform(() => null)),
  recipient_name: text(120),
  recipient_phone: phoneZ,
  address_street: text(160),
  address_number: text(20),
  address_complement: text(80),
  address_neighborhood: text(80),
  address_city: text(80),
  address_reference: text(200),
  save_address: z.boolean(),
  card_message: text(600, true),
  card_signature: text(80),
  anonymous: z.boolean(),
  internal_notes: text(1000, true),
  delivery_fee: z.coerce.number().min(0, "Taxa de entrega não pode ser negativa.").max(100_000),
  discount: z.coerce.number().min(0, "Desconto não pode ser negativo.").max(1_000_000),
  payment_method: text(40),
  payment_status: z.enum(["pendente", "pago", "estornado"]),
  items: z.array(itemSchema).min(1, "Adicione pelo menos um item.").max(100, "Pedido com itens demais."),
});

export type OrderPayload = z.infer<typeof orderSchema>;
export type OrderFormState = { error?: string };

async function persist(orderId: string | null, payload: unknown): Promise<OrderFormState | string> {
  const parsed = orderSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const p = parsed.data;
  if (p.fulfillment === "entrega" && !p.address_street) return { error: "Informe o endereço de entrega." };
  if (!p.delivery_date) return { error: "Informe a data de entrega/retirada." };

  const { org } = await getOrgContext();
  const supabase = await createClient();

  let customerId = p.customer_id;
  if (!customerId && p.new_customer_name) {
    const { data, error } = await supabase
      .from("customers")
      .insert({ org_id: org.id, name: p.new_customer_name, phone: p.new_customer_phone })
      .select("id")
      .single();
    if (error) { console.error("[order]", error); return { error: "Não foi possível salvar o pedido. Tente de novo." }; }
    customerId = data.id;
  }

  if (customerId && p.save_address && p.fulfillment === "entrega" && p.address_street) {
    await supabase.from("customer_addresses").insert({
      org_id: org.id,
      customer_id: customerId,
      label: p.recipient_name,
      street: p.address_street,
      number: p.address_number,
      complement: p.address_complement,
      neighborhood: p.address_neighborhood,
      city: p.address_city,
      reference: p.address_reference,
    });
  }

  const isDelivery = p.fulfillment === "entrega";
  const row = {
    org_id: org.id,
    customer_id: customerId,
    fulfillment: p.fulfillment,
    channel: p.channel,
    delivery_date: p.delivery_date,
    delivery_period: p.delivery_period,
    delivery_time: p.delivery_period === "horario" ? p.delivery_time : null,
    recipient_name: p.recipient_name,
    recipient_phone: p.recipient_phone,
    address_street: isDelivery ? p.address_street : null,
    address_number: isDelivery ? p.address_number : null,
    address_complement: isDelivery ? p.address_complement : null,
    address_neighborhood: isDelivery ? p.address_neighborhood : null,
    address_city: isDelivery ? p.address_city : null,
    address_reference: isDelivery ? p.address_reference : null,
    card_message: p.card_message,
    card_signature: p.card_signature,
    anonymous: p.anonymous,
    internal_notes: p.internal_notes,
    delivery_fee: isDelivery ? p.delivery_fee : 0,
    discount: p.discount,
    payment_method: p.payment_method,
    payment_status: p.payment_status,
  };

  let id = orderId;
  if (id) {
    const { data: current } = await supabase.from("orders").select("stock_consumed").eq("id", id).single();
    const { error } = await supabase.from("orders").update(row).eq("id", id);
    if (error) { console.error("[order]", error); return { error: "Não foi possível salvar o pedido. Tente de novo." }; }
    if (!current?.stock_consumed) {
      await supabase.from("order_items").delete().eq("order_id", id);
    } else {
      return id; // itens travados após a produção começar
    }
  } else {
    const { data, error } = await supabase.from("orders").insert(row).select("id").single();
    if (error) { console.error("[order]", error); return { error: "Não foi possível salvar o pedido. Tente de novo." }; }
    id = data.id as string;
  }

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(p.items.map((i) => ({ ...i, notes: i.notes || null, org_id: org.id, order_id: id })));
  if (itemsError) { console.error("[order items]", itemsError); return { error: "Não foi possível salvar os itens do pedido." }; }
  return id!;
}

export async function saveOrder(_: OrderFormState, fd: FormData): Promise<OrderFormState> {
  const orderId = (fd.get("order_id") as string) || null;
  let payload: unknown;
  try {
    payload = JSON.parse(String(fd.get("payload") ?? "{}"));
  } catch {
    return { error: "Dados inválidos." };
  }
  const res = await persist(orderId, payload);
  if (typeof res !== "string") return res;
  revalidatePath("/app", "layout");
  redirect(`/app/pedidos/${res}`);
}

export async function setOrderStatus(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const id = uuid(fd, "id");
    const status = String(fd.get("status")) as OrderStatus;
    if (!STATUSES.includes(status)) throw new FieldError("Status inválido.");
    const supabase = await createClient();
    if (fd.get("confirm") !== "1") {
      const prompt = await statusChangePrompt(supabase, id, status);
      if (prompt) return { confirm: prompt };
    }
    const update: Record<string, unknown> = { status };
    const proof = fd.get("delivery_proof");
    if (typeof proof === "string" && proof.trim()) update.delivery_proof = proof.trim();
    const { error } = await supabase.from("orders").update(update).eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/app", "layout");
  });
}

export async function assignDriver(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const id = uuid(fd, "id");
    const driver = String(fd.get("driver_id") ?? "");
    const supabase = await createClient();
    await supabase.from("orders").update({ driver_id: driver || null }).eq("id", id);
    revalidatePath("/app", "layout");
  });
}

export async function markPaid(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const id = uuid(fd, "id");
    const supabase = await createClient();
    const method = fd.get("payment_method");
    await supabase
      .from("orders")
      .update({ payment_status: "pago", ...(typeof method === "string" && method ? { payment_method: method } : {}) })
      .eq("id", id);
    revalidatePath("/app", "layout");
  });
}

export async function duplicateOrder(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const id = uuid(fd, "id");
    const supabase = await createClient();
    const { data: o } = await supabase.from("orders").select("*").eq("id", id).single();
    const { data: items } = await supabase.from("order_items").select("*").eq("order_id", id);
    if (!o) throw new FieldError("Pedido não encontrado.");
    const {
      id: _id, number: _n, total: _t, subtotal: _s, status: _st, stock_consumed: _sc, delivered_at: _d,
      delivery_proof: _p, created_at: _c, updated_at: _u, created_by: _cb, driver_id: _dr, payment_status: _ps,
      ...rest
    } = o;
    const { data: copy, error } = await supabase.from("orders").insert({ ...rest, delivery_date: null }).select("id").single();
    if (error) throw new Error(error.message);
    if (items?.length) {
      await supabase.from("order_items").insert(
        items.map(({ id: _i, order_id: _o, ...it }) => ({ ...it, order_id: copy.id })),
      );
    }
    redirect(`/app/pedidos/${copy.id}/editar`);
  });
}

/** Usado pelo quadro de produção: devolve o erro em vez de lançar, para a UI desfazer o movimento. */
export async function moveOrder(id: string, status: OrderStatus, confirmed = false): Promise<{ error?: string; confirm?: ConfirmPrompt }> {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !STATUSES.includes(status)) return { error: "Pedido inválido." };
  const supabase = await createClient();
  if (!confirmed) {
    const prompt = await statusChangePrompt(supabase, id, status);
    if (prompt) return { confirm: prompt };
  }
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) return { error: "Não foi possível mover o pedido. Tente de novo." };
  revalidatePath("/app", "layout");
  return {};
}
