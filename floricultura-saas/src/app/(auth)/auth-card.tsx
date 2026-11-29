"use client";
import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";

/** Cartão de vidro que entra suave e muda de tamanho com mola entre as telas de acesso. */
export function AuthCard({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const path = usePathname();
  return (
    <motion.div
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], layout: { type: "spring", stiffness: 260, damping: 30 } }}
      className="surface relative w-full max-w-sm rounded-3xl border p-6 sm:p-7"
    >
      <motion.div key={path} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 }}>
        {children}
      </motion.div>
    </motion.div>
  );
}
