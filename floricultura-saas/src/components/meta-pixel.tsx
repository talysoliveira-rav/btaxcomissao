"use client";

import { useEffect } from "react";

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

export function track(event: string, params?: Record<string, unknown>) {
  ensurePixel();
  window.fbq?.("track", event, params);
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
