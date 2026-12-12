import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRavoperoLead } from "@/lib/ravopero";
import { sendCapiEvent } from "@/lib/meta-capi";
import { sanitizeAttribution } from "@/lib/attribution";
import { PLANS } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().max(30).optional(),
  plan: z.string().max(20),
  eventId: z.string().max(60).optional(),
  attribution: z.unknown().optional(),
  fbp: z.string().max(80).optional(),
});

const hits = new Map<string, number[]>();
/** Teto simples por IP (por instância): 5 envios por minuto. */
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

/**
 * Formulário antes do checkout: grava a origem, cria o lead em "Checkout iniciado"
 * no RavOpero, avisa a Meta (InitiateCheckout) e devolve o link da Sinnu.
 * Se algo falhar, o visitante segue para o checkout mesmo assim.
 */
export async function POST(req: Request) {
  const plan = PLANS.find((p) => p.checkoutUrl);
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "dados inválidos" }, { status: 400 });
  const body = parsed.data;
  const chosen = PLANS.find((p) => p.key === body.plan && p.checkoutUrl) ?? plan;
  if (!chosen?.checkoutUrl) return NextResponse.json({ error: "plano inválido" }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  if (ip && limited(ip)) return NextResponse.json({ checkoutUrl: chosen.checkoutUrl });
  const ua = req.headers.get("user-agent")?.slice(0, 300) ?? null;
  const attribution = sanitizeAttribution(body.attribution);
  const phone = body.phone?.replace(/[^\d+]/g, "") || null;

  try {
    await createAdminClient()
      .from("lead_attribution")
      .insert({ email: body.email, name: body.name, phone, plan: chosen.key, attribution, fbp: body.fbp ?? null, ip, user_agent: ua });
  } catch (e) {
    console.error("lead: falha ao gravar origem", e instanceof Error ? e.message : e);
  }

  // o CRM pode levar vários segundos: o visitante já segue para o pagamento e o envio termina em segundo plano
  after(() => Promise.all([
    createRavoperoLead({
      name: body.name,
      email: body.email,
      phone,
      stage: "checkout",
      title: `${body.name} · checkout ${chosen.name}`,
      value: chosen.price ?? undefined,
      attribution,
      notes: `Preencheu o formulário e foi para o checkout do plano ${chosen.name}.`,
      customFields: { plano: chosen.key },
    }),
    sendCapiEvent({
      name: "InitiateCheckout",
      eventId: body.eventId ?? `ic-${Date.now()}`,
      sourceUrl: req.headers.get("referer") ?? undefined,
      user: { email: body.email, name: body.name, phone, fbc: attribution.fbc, fbp: body.fbp, ip, ua },
      value: chosen.price ?? undefined,
      contentName: chosen.key,
    }),
  ]));

  return NextResponse.json({ checkoutUrl: chosen.checkoutUrl });
}
