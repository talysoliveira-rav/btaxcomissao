import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { planFromAmount, verifySinnuSignature, type SinnuEvent } from "@/lib/sinnu";
import { siteUrl } from "@/lib/site";
import { PLANS } from "@/lib/plans";
import { createRavoperoLead } from "@/lib/ravopero";
import { sendCapiEvent } from "@/lib/meta-capi";
import type { Attribution } from "@/lib/attribution";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS: Record<string, "active" | "refunded" | "chargeback" | "declined"> = {
  "transaction.approved": "active",
  "transaction.refunded": "refunded",
  "transaction.chargeback": "chargeback",
};

/**
 * Webhook da Sinnu. Quando um pagamento é aprovado:
 * 1. grava o evento (idempotente por transação + tipo);
 * 2. cria/atualiza a assinatura pelo e-mail do comprador;
 * 3. convida o comprador por e-mail para criar a senha (só na primeira vez).
 * Estorno e chargeback marcam a assinatura; o acesso em si ainda não é bloqueado.
 */
export async function POST(request: Request) {
  const raw = Buffer.from(await request.arrayBuffer());
  let valid = false;
  try {
    valid = verifySinnuSignature(raw, request.headers.get("x-sinnu-signature"), process.env.SINNU_WEBHOOK_SECRET ?? "");
  } catch {
    return NextResponse.json({ error: "webhook não configurado" }, { status: 500 });
  }
  if (!valid) return NextResponse.json({ error: "assinatura inválida" }, { status: 400 });

  let event: SinnuEvent;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }
  if (!event?.type || !event.data?.id) return NextResponse.json({ error: "evento inválido" }, { status: 400 });
  if (event.test) return NextResponse.json({ ok: true, test: true });

  const db = createAdminClient();
  const { data: logged, error: logError } = await db
    .from("payment_events")
    .upsert({ transaction_id: event.data.id, type: event.type, payload: event }, { onConflict: "transaction_id,type", ignoreDuplicates: true })
    .select("transaction_id");
  if (logError) return NextResponse.json({ error: "falha ao gravar" }, { status: 500 });
  // Reenvio do mesmo evento pela Sinnu: não repete CRM nem Meta.
  const firstDelivery = (logged?.length ?? 0) > 0;

  const status = STATUS[event.type];
  const email = event.data.customer?.email?.trim().toLowerCase();
  if (!status || !email) return NextResponse.json({ ok: true, ignored: true });

  const { data: existing, error: findError } = await db.from("subscriptions").select("id, invited_at, user_id").ilike("email", email).maybeSingle();
  if (findError) return NextResponse.json({ error: "falha ao ler" }, { status: 500 });

  const amount = Number(event.data.amount ?? 0);
  const row = {
    email,
    status,
    updated_at: new Date().toISOString(),
    last_transaction_id: event.data.id,
    ...(status === "active" ? { amount, plan: planFromAmount(amount, PLANS), customer_name: event.data.customer?.name ?? null } : {}),
  };

  let subId = existing?.id as string | undefined;
  if (existing) {
    const { error } = await db.from("subscriptions").update(row).eq("id", existing.id);
    if (error) return NextResponse.json({ error: "falha ao atualizar" }, { status: 500 });
  } else {
    if (status !== "active") return NextResponse.json({ ok: true, ignored: true });
    const { data, error } = await db.from("subscriptions").insert({ plan: "desconhecido", ...row }).select("id").single();
    if (error) return NextResponse.json({ error: "falha ao criar" }, { status: 500 });
    subId = data.id;
  }

  if (status === "active" && !existing?.invited_at) {
    const { data, error } = await db.auth.admin.inviteUserByEmail(email, {
      data: { full_name: event.data.customer?.name ?? undefined },
      redirectTo: `${await siteUrl()}/auth/callback?next=/definir-senha`,
    });
    // Conta já existente: não reenvia convite, só liga a assinatura a ela.
    const already = error && /already|registered|exists/i.test(error.message);
    if (error && !already) return NextResponse.json({ error: "falha ao convidar" }, { status: 500 });
    await db.from("subscriptions").update({ invited_at: new Date().toISOString(), user_id: data?.user?.id ?? null }).eq("id", subId!);
  }

  if (status === "active" && firstDelivery) await notifySale(db, event, email, amount);

  return NextResponse.json({ ok: true });
}

/**
 * Venda aprovada: cria o Assinante no RavOpero e envia a compra à Meta (API de Conversões).
 * Usa a origem gravada quando o cliente passou pelo formulário antes do checkout.
 * Nunca derruba o webhook.
 */
async function notifySale(db: ReturnType<typeof createAdminClient>, event: SinnuEvent, email: string, amount: number) {
  try {
    const { data: lead } = await db
      .from("lead_attribution")
      .select("name, phone, attribution, fbp, ip, user_agent")
      .ilike("email", email)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const attribution = (lead?.attribution ?? null) as Attribution | null;
    const name = event.data.customer?.name || lead?.name || email;
    const plan = planFromAmount(amount, PLANS);
    await Promise.all([
      createRavoperoLead({
        name,
        email,
        phone: lead?.phone ?? null,
        stage: "assinante",
        title: `${name} · Assinante ${plan}`,
        value: amount,
        attribution,
        notes: `Pagamento aprovado na Sinnu (transação ${event.data.id}).`,
        customFields: { plano: plan, transacao_sinnu: event.data.id },
      }),
      sendCapiEvent({
        name: "Purchase",
        eventId: `sinnu-${event.data.id}`,
        sourceUrl: `${await siteUrl()}/bem-vindo`,
        user: { email, name, phone: lead?.phone, fbc: attribution?.fbc, fbp: lead?.fbp, ip: lead?.ip, ua: lead?.user_agent },
        value: amount,
        contentName: plan,
      }),
    ]);
  } catch (e) {
    console.error("webhook: falha ao avisar CRM/Meta", e instanceof Error ? e.message : e);
  }
}
