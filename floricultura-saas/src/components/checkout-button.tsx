"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Lock, X } from "lucide-react";
import { MaskedInput } from "@/components/masked-input";
import { fbpCookie, storedAttribution, track } from "@/components/meta-pixel";

/**
 * Botão "Assinar": antes de ir à Sinnu pede nome, e-mail e WhatsApp.
 * Assim o lead entra no CRM com a origem do anúncio e a venda é ligada a ele pelo e-mail.
 * Se a API falhar, o visitante segue para o pagamento do mesmo jeito.
 */
export function CheckoutButton({ plan, planName, price, checkoutUrl, className, children }: {
  plan: string; planName: string; price: number | null; checkoutUrl: string; className?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    const f = new FormData(e.currentTarget);
    const eventId = `ic-${crypto.randomUUID()}`;
    track("InitiateCheckout", { content_name: planName, value: price, currency: "BRL" }, eventId);
    let url = checkoutUrl;
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          name: f.get("name"), email: f.get("email"), phone: f.get("phone"), plan, eventId,
          attribution: storedAttribution(), fbp: fbpCookie(),
        }),
        signal: AbortSignal.timeout(6000),
      });
      const data = await res.json().catch(() => null);
      if (data?.checkoutUrl) url = data.checkoutUrl;
    } catch {
      /* segue para o pagamento */
    }
    window.location.href = url;
  }

  const input = "w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{children}</button>
      {open && (
        <div role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="fixed inset-0 z-[100] grid place-items-center bg-stone-900/40 p-4 backdrop-blur-sm" onClick={() => !sending && setOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-sm rounded-2xl bg-white p-6 text-left shadow-2xl">
            <button type="button" aria-label="Fechar" onClick={() => setOpen(false)} className="absolute right-3 top-3 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600">
              <X className="h-4 w-4" aria-hidden />
            </button>
            <h3 id="checkout-title" className="text-lg font-semibold text-stone-900">Assinar o {planName}</h3>
            <p className="mt-1 text-sm text-stone-500">Use o mesmo e-mail no pagamento: é por ele que liberamos o seu acesso.</p>
            <div className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-stone-700">Seu nome
                <input name="name" required minLength={2} maxLength={80} autoComplete="name" className={`mt-1 ${input}`} />
              </label>
              <label className="block text-sm font-medium text-stone-700">E-mail
                <input name="email" type="email" required maxLength={120} autoComplete="email" className={`mt-1 ${input}`} />
              </label>
              <label className="block text-sm font-medium text-stone-700">WhatsApp
                <MaskedInput mask="phone" name="phone" required autoComplete="tel" className={`mt-1 ${input}`} />
              </label>
            </div>
            <button type="submit" disabled={sending} className="btn-primary mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-70">
              <Lock className="h-4 w-4" aria-hidden /> {sending ? "Abrindo o pagamento…" : "Ir para o pagamento seguro"}
            </button>
            <p className="mt-2 text-center text-xs text-stone-400">Garantia de 7 dias · sem fidelidade · suporte humano</p>
          </form>
        </div>
      )}
    </>
  );
}
