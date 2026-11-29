"use client";
import type { ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { CircleCheck, MessageCircle, TrendingDown } from "lucide-react";
import { TiltCard } from "@/components/magic/effects";

const ease = [0.22, 1, 0.36, 1] as const;

/** Notificação flutuante em volta do painel do hero (entra com mola e flutua devagar). */
function FloatChip({ children, className, delay, float = 8 }: { children: ReactNode; className: string; delay: number; float?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`absolute z-20 ${className}`}
      initial={reduce ? false : { opacity: 0, scale: 0.85, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      transition={{ delay, type: "spring", stiffness: 180, damping: 18 }}
    >
      <motion.div
        animate={reduce ? undefined : { y: [0, -float, 0] }}
        transition={{ duration: 5 + delay, repeat: Infinity, ease: "easeInOut", delay: delay + 0.6 }}
        className="glass-strong flex items-center gap-2.5 rounded-2xl border border-white/80 px-3 py-2.5 text-xs shadow-[0_18px_40px_-18px_rgb(157_23_77/0.45)]"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/**
 * Painel do hero: entra com profundidade (escala + desfoque), inclina levemente com o mouse,
 * tem um feixe de luz percorrendo a borda e notificações chegando ao redor.
 * Ao rolar, sobe um pouco mais devagar que a página (parallax sutil).
 */
export function HeroVisual({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : -40]);
  return (
    <motion.div style={{ y }} className="relative">
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.92, rotateX: 12, y: 40, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 1.1, ease, delay: 0.35 }}
        style={{ transformPerspective: 1200 }}
      >
        <TiltCard max={5}>
          <div className="relative mx-auto max-w-xl rounded-3xl">
            {children}
          </div>
        </TiltCard>
      </motion.div>

      <FloatChip className="-left-2 -bottom-6 sm:-left-8" delay={1.25}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#25D366]/15 text-[#128C7E]"><MessageCircle className="h-4 w-4" aria-hidden /></span>
        <span>
          <b className="block font-semibold text-stone-900">Novo pedido</b>
          <span className="text-stone-500">Buquê 12 rosas · via vitrine</span>
        </span>
      </FloatChip>
      <FloatChip className="right-24 -bottom-10 hidden md:flex" delay={1.6} float={6}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-emerald-700"><TrendingDown className="h-4 w-4" aria-hidden /></span>
        <span>
          <b className="block font-semibold text-stone-900">Perdas em queda</b>
          <span className="text-stone-500">flores usadas antes de vencer</span>
        </span>
      </FloatChip>
      <FloatChip className="-top-4 left-6 hidden sm:flex" delay={1.95} float={5}>
        <CircleCheck className="h-4 w-4 text-brand-600" aria-hidden />
        <span className="font-medium text-stone-700">Lista de compras pronta</span>
      </FloatChip>
    </motion.div>
  );
}

/** Texto do hero em cascata: cada bloco entra desfocado e sobe. */
export function HeroStagger({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <div>{children}</div>;
  return (
    <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}>
      {children}
    </motion.div>
  );
}

export function HeroItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 22, filter: "blur(8px)" },
        show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease } },
      }}
    >
      {children}
    </motion.div>
  );
}
