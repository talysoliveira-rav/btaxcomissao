import "server-only";
import type { Attribution } from "./attribution";
import { originLabel } from "./attribution";

/**
 * Integração com o CRM RavOpero (API POST /api/v1/leads, scope leads:create).
 * Sem RAVOPERO_API_KEY configurada, não faz nada.
 */

const BASE = (process.env.RAVOPERO_API_URL ?? "https://www.ravopero.com/api/v1").replace(/\/$/, "");

/** Funil "Pipeline Principal (Pre-Vendas)" da company Florescer e suas etapas. */
export const RAVOPERO = {
  pipelineId: process.env.RAVOPERO_PIPELINE_ID ?? "121e4c4b-d25b-4371-a46d-e02dda7570d7",
  stages: {
    novoLead: process.env.RAVOPERO_STAGE_NOVO_LEAD ?? "a0441455-97ba-4ea9-9149-578a050de264",
    checkout: process.env.RAVOPERO_STAGE_CHECKOUT ?? "927a69e6-4efb-4658-a8cd-41293fc936b3",
    assinante: process.env.RAVOPERO_STAGE_ASSINANTE ?? "64f6f2b0-0feb-4ea1-9e56-74c165bb9965",
  },
};

export type RavoperoLead = {
  name: string;
  email: string;
  phone?: string | null;
  stage: keyof typeof RAVOPERO.stages;
  title?: string;
  value?: number;
  notes?: string;
  attribution?: Attribution | null;
  customFields?: Record<string, unknown>;
};

export function ravoperoPayload(lead: RavoperoLead) {
  const a = lead.attribution ?? {};
  return {
    pipeline_id: RAVOPERO.pipelineId,
    stage_id: RAVOPERO.stages[lead.stage],
    title: lead.title ?? `${lead.name} · ${originLabel(a)}`,
    name: lead.name,
    email: lead.email,
    ...(lead.phone ? { phone: lead.phone } : {}),
    ...(lead.value != null ? { value: lead.value, estimated_value: lead.value } : {}),
    ...(lead.notes ? { notes: lead.notes } : {}),
    ...(a.utm_source ? { utm_source: a.utm_source } : {}),
    ...(a.utm_medium ? { utm_medium: a.utm_medium } : {}),
    ...(a.utm_campaign ? { utm_campaign: a.utm_campaign } : {}),
    ...(a.fbclid ? { fbclid: a.fbclid } : {}),
    custom_fields: {
      origem: originLabel(a),
      ...(a.utm_content ? { utm_content: a.utm_content } : {}),
      ...(a.landing ? { pagina_entrada: a.landing } : {}),
      ...lead.customFields,
    },
  };
}

/** Cria o lead no RavOpero. Nunca lança erro: devolve ok=false para quem chamou registrar. */
export async function createRavoperoLead(lead: RavoperoLead): Promise<{ ok: boolean; skipped?: boolean; status?: number; dealId?: string }> {
  const key = process.env.RAVOPERO_API_KEY;
  if (!key) return { ok: false, skipped: true };
  try {
    const res = await fetch(`${BASE}/leads`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(ravoperoPayload(lead)),
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json().catch(() => null)) as { data?: { dealId?: string } } | null;
    if (!res.ok) console.error("ravopero: falha ao criar lead", res.status, JSON.stringify(body)?.slice(0, 300));
    return { ok: res.ok, status: res.status, dealId: body?.data?.dealId };
  } catch (e) {
    console.error("ravopero: erro de rede", e instanceof Error ? e.message : e);
    return { ok: false };
  }
}
