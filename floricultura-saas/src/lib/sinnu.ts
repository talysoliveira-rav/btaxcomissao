import { createHmac, timingSafeEqual } from "node:crypto";
import type { Plan } from "./plans";

/** Confere o header X-Sinnu-Signature (sha256=<hex>) contra o HMAC do corpo original. */
export function verifySinnuSignature(rawBody: Uint8Array, signature: string | null, secret: string): boolean {
  if (!secret) throw new Error("Configure SINNU_WEBHOOK_SECRET no servidor.");
  if (!signature || !/^sha256=[a-fA-F0-9]{64}$/.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(signature.slice("sha256=".length), "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/** Descobre o plano pelo valor pago (em reais). */
export function planFromAmount(amount: number, plans: Plan[]): "essencial" | "profissional" | "desconhecido" {
  const plan = plans.find((p) => p.price !== null && Math.abs(p.price - amount) < 0.01);
  return plan && (plan.key === "essencial" || plan.key === "profissional") ? plan.key : "desconhecido";
}

export type SinnuEvent = {
  version?: string;
  type: string;
  test?: boolean;
  data: {
    id: string;
    status?: string;
    amount?: number;
    customer?: { name?: string | null; email?: string | null } | null;
  };
};
