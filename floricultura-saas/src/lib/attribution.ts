/**
 * Origem do visitante (UTMs e clique da Meta), guardada no navegador para
 * acompanhar o lead até a venda. Funções puras: usadas no cliente e nos testes.
 */

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  /** Cookie _fbc no formato da Meta (fb.1.<ms>.<fbclid>) */
  fbc?: string;
  landing?: string;
  at?: string;
};

const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const;
const clean = (v: string | null) => (v ?? "").trim().slice(0, 150) || undefined;

/** Lê as UTMs e o fbclid de uma URL. Devolve null quando a visita não traz nenhuma origem. */
export function attributionFromUrl(href: string, now = Date.now()): Attribution | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const out: Attribution = {};
  for (const k of KEYS) {
    const v = clean(url.searchParams.get(k));
    if (v) out[k] = v;
  }
  if (!Object.keys(out).length) return null;
  if (out.fbclid) out.fbc = `fb.1.${now}.${out.fbclid}`;
  out.landing = url.pathname;
  out.at = new Date(now).toISOString();
  return out;
}

/** Nome curto da origem para o CRM e para a mensagem do WhatsApp (ex.: "vendas-vitrine"). */
export function originLabel(a: Attribution | null | undefined): string {
  if (!a) return "direto";
  return a.utm_campaign || a.utm_source || (a.fbclid ? "meta" : "direto");
}

/** Mantém só campos conhecidos e textos curtos (o que vem do navegador não é confiável). */
export function sanitizeAttribution(raw: unknown): Attribution {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out: Attribution = {};
  for (const k of [...KEYS, "fbc", "landing", "at"] as const) {
    const v = r[k];
    if (typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, 200);
  }
  return out;
}
