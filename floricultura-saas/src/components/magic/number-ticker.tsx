"use client";
import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

/**
 * NumberTicker (inspirado no Magic UI): conta de 0 até o valor quando aparece na tela.
 * O texto final é renderizado no servidor (bom para SEO e leitores de tela).
 */
export function NumberTicker({
  value,
  format = "int",
  prefix = "",
  suffix = "",
  duration = 1.1,
  className,
}: {
  value: number;
  format?: "int" | "money" | "decimal";
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const fmt = (n: number) =>
    format === "money"
      ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n)
      : format === "decimal"
        ? new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n)
        : new Intl.NumberFormat("pt-BR").format(Math.round(n));

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduce || !Number.isFinite(value)) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { el.textContent = `${prefix}${fmt(v)}${suffix}`; },
    });
    return () => controls.stop();
  }, [inView, value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ""}`}>
      {prefix}{fmt(value)}{suffix}
    </span>
  );
}
