"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";

/** Parallax: o elemento rola um pouco mais devagar (ou mais rápido) que a página. */
export function Parallax({ children, speed = 0.15, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : [`${speed * 100}%`, `${-speed * 100}%`]);
  const rotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-6 * Math.sign(speed), 6 * Math.sign(speed)]);
  return (
    <motion.div ref={ref} style={{ y, rotate }} className={className} aria-hidden>
      {children}
    </motion.div>
  );
}

/**
 * Texto que "acende" palavra por palavra conforme a rolagem (Text Reveal, Magic UI).
 * Bem sutil: as palavras saem de 25% para 100% de opacidade.
 */
export function ScrollRevealText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "start 0.45"] });
  const words = text.split(" ");
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w}
        </Word>
      ))}
    </span>
  );
}
function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <motion.span aria-hidden style={{ opacity, y }} className="inline-block whitespace-pre">
      {children}{" "}
    </motion.span>
  );
}

/**
 * Caule que cresce: uma linha vertical que se desenha conforme a rolagem pela seção,
 * com botões que "desabrocham" ao serem alcançados. Fica à esquerda, no computador.
 */
export function ScrollStem({ children, marks = 3 }: { children: ReactNode; marks?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] });
  const grow = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const [p, setP] = useState(0);
  useMotionValueEvent(grow, "change", (v) => setP(v));
  return (
    <div ref={ref} className="relative">
      <div aria-hidden className="pointer-events-none absolute -left-10 top-2 bottom-2 hidden w-px bg-brand-100 xl:block">
        <motion.div style={{ scaleY: reduce ? 1 : grow }} className="absolute inset-0 origin-top bg-[image:linear-gradient(to_bottom,#f472b6,#db2777,#a21caf)]" />
        {Array.from({ length: marks }, (_, i) => {
          const at = (i + 0.15) / marks;
          const on = reduce || p >= at;
          return (
            <motion.span
              key={i}
              className="absolute -left-[7px] grid h-[15px] w-[15px] place-items-center rounded-full border-2 border-white shadow-sm"
              style={{ top: `${at * 100}%` }}
              animate={{ scale: on ? 1 : 0.5, backgroundColor: on ? "#db2777" : "#fbcfe0" }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            />
          );
        })}
      </div>
      {children}
    </div>
  );
}

/** Linha que liga os passos e vai se preenchendo com a rolagem. */
export function StepsLine() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "start 0.35"] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-[16%] right-[16%] top-[2.9rem] hidden h-px bg-brand-100 md:block">
      <motion.div style={{ scaleX: reduce ? 1 : scaleX }} className="h-full origin-left bg-[image:var(--rose-gradient)]" />
    </div>
  );
}

/** Bloco que cresce de leve e arredonda menos ao entrar (bom para a chamada final). */
export function ScaleOnScroll({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.92, 1]);
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [40, 0]);
  return (
    <motion.div ref={ref} style={{ scale, y }} className={className}>
      {children}
    </motion.div>
  );
}

/** Cabeçalho que ganha sombra e fica mais compacto depois que a página rola. */
export function ScrollHeader({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header data-scrolled={scrolled || undefined} className={`${className} transition-[box-shadow,background-color,padding] duration-300 data-[scrolled]:shadow-[0_10px_30px_-18px_rgb(157_23_77/0.35)]`}>
      {children}
    </header>
  );
}
