"use client";

import { useEffect } from "react";
import { attributionFromUrl, originLabel, type Attribution } from "@/lib/attribution";

const ATTR_KEY = "florescer_origem";

/** Origem guardada da última visita que chegou com UTM/fbclid (vale 30 dias). */
export function storedAttribution(): Attribution | null {
  try {
    const a = JSON.parse(localStorage.getItem(ATTR_KEY) ?? "null") as Attribution | null;
    if (a?.at && Date.now() - Date.parse(a.at) > 30 * 864e5) return null;
    return a;
  } catch {
    return null;
  }
}

function saveAttribution() {
  try {
    const a = attributionFromUrl(window.location.href);
    if (a) localStorage.setItem(ATTR_KEY, JSON.stringify(a));
  } catch {
    /* navegador sem localStorage */
  }
}

/** Pixel da Meta (conjunto de dados "Florescer Site"). */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "29935513812732823";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[][]; loaded: boolean; version: string; push: Fbq };
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq } }

function ensurePixel() {
  if (typeof window === "undefined" || window.fbq) return;
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args); else n.queue.push(args);
  } as Fbq;
  n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
  window.fbq = n; window._fbq = n;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  n("init", META_PIXEL_ID);
}

export function track(event: string, params?: Record<string, unknown>, eventID?: string) {
  ensurePixel();
  if (eventID) window.fbq?.("track", event, params, { eventID });
  else window.fbq?.("track", event, params);
}

/** Cookie _fbp do Pixel (melhora o casamento da API de Conversões). */
export function fbpCookie(): string | undefined {
  return document.cookie.match(/(?:^|; )_fbp=([^;]+)/)?.[1];
}

/** Carrega o Pixel e envia PageView. Com `event`, envia também esse evento ao abrir a página. */
export function MetaPixel({ event, params }: { event?: string; params?: Record<string, unknown> }) {
  useEffect(() => {
    track("PageView");
    if (event) track(event, params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** Link que registra um evento do Pixel no clique (ex.: InitiateCheckout no botão Assinar). */
export function TrackedLink({ event, params, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { event?: string; params?: Record<string, unknown> }) {
  return <a {...props} onClick={(e) => { if (event) track(event, params); props.onClick?.(e); }} />;
}

/**
 * Medição da landing: clique em qualquer link do WhatsApp vira "Contact" e a
 * chegada à seção de planos (#planos) vira "ViewContent", uma vez por visita.
 */
export function LandingTracking() {
  useEffect(() => {
    saveAttribution();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href*='wa.me']") as HTMLAnchorElement | null;
      if (!a) return;
      // Leva a origem do anúncio para a conversa, para lançar o lead no CRM com a origem certa.
      const origin = originLabel(storedAttribution());
      if (origin !== "direto" && !a.href.includes("ref%3A")) {
        try {
          const url = new URL(a.href);
          url.searchParams.set("text", `${url.searchParams.get("text") ?? ""} (ref: ${origin})`.trim());
          a.href = url.toString();
        } catch {
          /* link fora do padrão: segue sem a origem */
        }
      }
      const section = a.closest("section[id], header, footer");
      track("Contact", { content_name: section?.id || section?.tagName.toLowerCase() || "pagina" });
    };
    document.addEventListener("click", onClick, true);

    const planos = document.getElementById("planos");
    let io: IntersectionObserver | undefined;
    if (planos && "IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          track("ViewContent", { content_name: "planos" });
          io?.disconnect();
        }
      }, { threshold: 0.25 });
      io.observe(planos);
    }
    return () => { document.removeEventListener("click", onClick, true); io?.disconnect(); };
  }, []);
  return null;
}
