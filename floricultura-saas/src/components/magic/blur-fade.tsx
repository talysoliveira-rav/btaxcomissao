"use client";
import { useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, type Variants } from "motion/react";

/**
 * BlurFade (inspirado no Magic UI): o elemento surge desfocado e sobe suavemente
 * quando entra na tela. Respeita "reduzir movimento".
 */
export function BlurFade({
  children,
  className,
  delay = 0,
  duration = 0.6,
  y = 14,
  blur = 8,
  once = true,
  inView = true,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  blur?: number;
  once?: boolean;
  /** false = anima assim que monta (ex.: primeira dobra) */
  inView?: boolean;
  as?: "div" | "li" | "section" | "span";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once, margin: "0px 0px -8% 0px" });
  const reduce = useReducedMotion();
  const show = !inView || seen;
  const variants: Variants = {
    hidden: { opacity: 0, y, filter: `blur(${blur}px)` },
    visible: { opacity: 1, y: 0, filter: "blur(0px)" },
  };
  const Comp = motion[as] as typeof motion.div;
  if (reduce) return <Comp className={className}>{children}</Comp>;
  return (
    <Comp
      ref={ref}
      className={className}
      initial="hidden"
      animate={show ? "visible" : "hidden"}
      variants={variants}
      transition={{ delay, duration, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}

/** Lista em cascata: cada filho entra um pouco depois do anterior. */
export function Stagger({ children, className, delay = 0, step = 0.07, inView = true }: { children: ReactNode; className?: string; delay?: number; step?: number; inView?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={!inView || seen ? "visible" : "hidden"}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: step, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  );
}
