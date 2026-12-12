"use client";
import type { ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { TiltCard } from "@/components/magic/effects";

const ease = [0.22, 1, 0.36, 1] as const;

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
