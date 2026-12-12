import { createHash } from "node:crypto";

/**
 * API de Conversões da Meta: envia eventos do servidor para o Pixel "Florescer Site".
 * Sem META_CAPI_TOKEN configurado, não faz nada.
 */

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "29935513812732823";
const GRAPH = process.env.META_GRAPH_VERSION ?? "v23.0";

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

/** Normaliza e criptografa (SHA-256) como a Meta pede. Campos vazios ficam de fora. */
export function hashUserData(u: { email?: string | null; phone?: string | null; name?: string | null; externalId?: string | null }) {
  const out: Record<string, string[]> = {};
  const email = u.email?.trim().toLowerCase();
  if (email) out.em = [sha(email)];
  let phone = (u.phone ?? "").replace(/\D/g, "");
  if (phone && phone.length <= 11) phone = `55${phone}`;
  if (phone.length >= 12) out.ph = [sha(phone)];
  const parts = (u.name ?? "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/\s+/).filter(Boolean);
  if (parts.length) out.fn = [sha(parts[0])];
  if (parts.length > 1) out.ln = [sha(parts[parts.length - 1])];
  if (u.externalId) out.external_id = [sha(u.externalId)];
  return out;
}

export type CapiEvent = {
  name: "Purchase" | "Lead" | "InitiateCheckout";
  eventId: string;
  time?: Date;
  sourceUrl?: string;
  user: { email?: string | null; phone?: string | null; name?: string | null; fbc?: string | null; fbp?: string | null; ip?: string | null; ua?: string | null };
  value?: number;
  contentName?: string;
};

export function capiPayload(e: CapiEvent) {
  const user_data: Record<string, unknown> = hashUserData({ ...e.user, externalId: e.user.email?.trim().toLowerCase() });
  if (e.user.fbc) user_data.fbc = e.user.fbc;
  if (e.user.fbp) user_data.fbp = e.user.fbp;
  if (e.user.ip) user_data.client_ip_address = e.user.ip;
  if (e.user.ua) user_data.client_user_agent = e.user.ua;
  return {
    data: [
      {
        event_name: e.name,
        event_time: Math.floor((e.time ?? new Date()).getTime() / 1000),
        event_id: e.eventId,
        action_source: "website",
        ...(e.sourceUrl ? { event_source_url: e.sourceUrl } : {}),
        user_data,
        ...(e.value != null ? { custom_data: { value: e.value, currency: "BRL", ...(e.contentName ? { content_name: e.contentName } : {}) } } : {}),
      },
    ],
    ...(process.env.META_CAPI_TEST_CODE ? { test_event_code: process.env.META_CAPI_TEST_CODE } : {}),
  };
}

/** Envia o evento. Nunca lança erro. */
export async function sendCapiEvent(e: CapiEvent): Promise<{ ok: boolean; skipped?: boolean }> {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return { ok: false, skipped: true };
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(capiPayload(e)),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("meta-capi: falha", res.status, (await res.text().catch(() => "")).slice(0, 300));
    return { ok: res.ok };
  } catch (err) {
    console.error("meta-capi: erro de rede", err instanceof Error ? err.message : err);
    return { ok: false };
  }
}
