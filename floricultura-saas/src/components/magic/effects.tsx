"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

/* ------------------------------------------------------------------ */
/* BorderBeam (Magic UI): um feixe de luz percorrendo a borda.         */
/* ------------------------------------------------------------------ */
export function BorderBeam({ duration = 9, size = 18, className = "", radius = 24 }: { duration?: number; size?: number; delay?: number; className?: string; radius?: number }) {
  const id = `beam${useId().replace(/:/g, "")}`;
  const reduce = useReducedMotion();
  if (reduce) return null;
  // size = tamanho do feixe em % do contorno
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${className}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f472b6" stopOpacity="0" />
          <stop offset="50%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#a21caf" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        rx={radius}
        pathLength={100}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth={1.75}
        strokeLinecap="round"
        className="border-beam-rect"
        style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)", strokeDasharray: `${size} ${100 - size}`, animationDuration: `${duration}s` }}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* SpotlightCard (React Bits): brilho suave que segue o mouse.         */
/* ------------------------------------------------------------------ */
export function SpotlightCard({ children, className = "", color = "rgb(244 114 182 / 0.16)" }: { children: ReactNode; className?: string; color?: string }) {
  const x = useMotionValue(-300);
  const y = useMotionValue(-300);
  const bg = useMotionTemplate`radial-gradient(320px circle at ${x}px ${y}px, ${color}, transparent 70%)`;
  function move(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  }
  return (
    <div onMouseMove={move} onMouseLeave={() => { x.set(-300); y.set(-300); }} className={`group/spot relative overflow-hidden ${className}`}>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/spot:opacity-100" style={{ background: bg }} />
      <div className="relative">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TiltCard (React Bits): leve inclinação 3D acompanhando o mouse.     */
/* ------------------------------------------------------------------ */
export function TiltCard({ children, className = "", max = 6 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [max, -max]), { stiffness: 140, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-max, max]), { stiffness: 140, damping: 18 });
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onMouseLeave={() => { mx.set(0); my.set(0); }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* AnimatedGradientText (Magic UI): texto com degradê que desliza.     */
/* ------------------------------------------------------------------ */
export function GradientText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`animated-gradient-text ${className}`}>{children}</span>;
}

/* ------------------------------------------------------------------ */
/* Marquee (Magic UI): faixa que rola sem fim, pausa no hover.          */
/* ------------------------------------------------------------------ */
export function Marquee({ children, className = "", duration = 40, reverse = false }: { children: ReactNode; className?: string; duration?: number; reverse?: boolean }) {
  return (
    <div className={`marquee group/marquee flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] ${className}`} style={{ "--marquee-duration": `${duration}s` } as CSSProperties}>
      {[0, 1].map((i) => (
        <div key={i} aria-hidden={i === 1} className={`marquee-track flex shrink-0 items-center gap-3 pr-3 ${reverse ? "[animation-direction:reverse]" : ""}`}>
          {children}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ScrollProgress (Magic UI): barra fininha no topo mostrando a leitura.*/
/* ------------------------------------------------------------------ */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  return <motion.div aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-[image:var(--rose-gradient)]" />;
}

/* ------------------------------------------------------------------ */
/* Petals (React Bits, adaptado): pétalas caindo devagar, bem sutis.   */
/* ------------------------------------------------------------------ */
export function Petals({ count = 14, className = "" }: { count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduce || !visible) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0;
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const n = w < 640 ? Math.ceil(count / 2) : count;
    const colors = ["#f9a8c9", "#f472b6", "#fbcfe0", "#f0abfc"];
    const petals = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h - h,
      r: 5 + Math.random() * 7, vy: 0.25 + Math.random() * 0.45, vx: -0.2 + Math.random() * 0.4,
      rot: Math.random() * Math.PI, vr: -0.01 + Math.random() * 0.02, sway: Math.random() * Math.PI * 2,
      c: colors[Math.floor(Math.random() * colors.length)], a: 0.25 + Math.random() * 0.35,
    }));
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of petals) {
        p.sway += 0.012; p.y += p.vy; p.x += p.vx + Math.sin(p.sway) * 0.35; p.rot += p.vr;
        if (p.y - p.r > h) { p.y = -p.r * 2; p.x = Math.random() * w; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.moveTo(0, -p.r);
        ctx.bezierCurveTo(p.r * 0.9, -p.r * 0.6, p.r * 0.7, p.r * 0.7, 0, p.r);
        ctx.bezierCurveTo(-p.r * 0.7, p.r * 0.7, -p.r * 0.9, -p.r * 0.6, 0, -p.r);
        ctx.fill(); ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [count, reduce, visible]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/* ------------------------------------------------------------------ */
/* BlurText (React Bits): palavras surgem uma a uma, desfocadas.        */
/* ------------------------------------------------------------------ */
export function BlurText({ text, className = "", delay = 0, step = 0.08 }: { text: string; className?: string; delay?: number; step?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block whitespace-pre"
          initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: delay + i * step, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {w}{i < text.split(" ").length - 1 ? " " : ""}
        </motion.span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Magnetic (React Bits): botão que "puxa" levemente em direção ao mouse.*/
/* ------------------------------------------------------------------ */
export function Magnetic({ children, strength = 0.25, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 16 });
  const y = useSpring(0, { stiffness: 220, damping: 16 });
  if (reduce) return <span className={className}>{children}</span>;
  return (
    <motion.span
      className={`inline-flex ${className}`}
      style={{ x, y }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onMouseLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.span>
  );
}
