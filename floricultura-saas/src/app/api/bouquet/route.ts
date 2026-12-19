import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { isValidPhone, maskPhone, sanitizeText } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = z.string().regex(/^[0-9a-f-]{36}$/i);
const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
  items: z.array(z.object({ id: uuid, qty: z.number().int().min(1).max(200) })).min(1).max(30),
  layout: z.array(uuid).max(200).default([]),
  shape: z.enum(["classico", "redondo", "coracao"]),
  paper: z.string().max(60).nullable().optional(),
  ribbon: z.string().max(60).nullable().optional(),
  addons: z.array(z.string().max(40)).max(12).default([]),
  name: z.string().min(2).max(120),
  phone: z.string().max(30),
  fulfillment: z.enum(["retirada", "entrega"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  region: z.string().max(120).optional().default(""),
  address: z.string().max(300).optional().default(""),
  card: z.string().max(400).optional().default(""),
  website: z.string().max(0).optional(), // armadilha para robôs (campo escondido)
});

const MESSAGES: Record<string, string> = {
  store_unavailable: "Esta loja não está aceitando buquês montados agora.",
  rate_limited: "Recebemos muitos pedidos seguidos. Aguarde alguns minutos e tente de novo.",
  out_of_stock: "Uma das flores acabou enquanto você montava. Revise o buquê e tente de novo.",
  item_unavailable: "Uma das flores não está mais disponível. Revise o buquê.",
  too_few: "O buquê precisa de mais flores.",
  too_many: "O buquê passou do limite de flores.",
  invalid_date: "Escolha uma data a partir de hoje.",
  address_required: "Informe o endereço de entrega.",
  invalid_items: "Revise as flores do buquê.",
};

const hits = new Map<string, number[]>();
/** Teto por IP (por instância): 4 envios por 10 minutos. O banco também limita por loja e por telefone. */
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 4;
}

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return NextResponse.json({ error: "Pedido grande demais." }, { status: 413 });
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Confira os dados do pedido." }, { status: 400 });
  const b = parsed.data;
  if (b.website) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  if (!isValidPhone(b.phone)) return NextResponse.json({ error: "WhatsApp inválido. Use DDD + número." }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  if (ip && limited(ip)) return NextResponse.json({ error: MESSAGES.rate_limited }, { status: 429 });

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // o navegador manda só ids e quantidades; preço, desconto e estoque saem do banco
  const { data, error } = await supabase.rpc("submit_bouquet", {
    p_slug: b.slug,
    p_payload: {
      items: b.items,
      layout: b.layout,
      shape: b.shape,
      paper: b.paper ? sanitizeText(b.paper, 60) : null,
      ribbon: b.ribbon ? sanitizeText(b.ribbon, 60) : null,
      addons: b.addons,
      name: sanitizeText(b.name, 120),
      phone: maskPhone(b.phone),
      fulfillment: b.fulfillment,
      date: b.date,
      region: sanitizeText(b.region, 120),
      address: sanitizeText(b.address, 300),
      card: sanitizeText(b.card, 400, true),
    },
  });
  if (error) {
    const key = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    if (!key) console.error("[bouquet]", error.message);
    return NextResponse.json({ error: key ? MESSAGES[key] : "Não foi possível enviar agora. Tente de novo." }, { status: key === "rate_limited" ? 429 : 400 });
  }
  return NextResponse.json(data);
}
