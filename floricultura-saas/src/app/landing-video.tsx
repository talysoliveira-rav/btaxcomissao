"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { PlayerRef } from "@remotion/player";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Pause, Play } from "lucide-react";

// O Player só é baixado quando a seção chega perto da tela (não pesa no carregamento inicial).
const DemoPlayer = dynamic(() => import("./landing-video-player"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-brand-50/60" />,
});

/**
 * Vídeo demonstrativo feito com Remotion, tocado ao vivo no navegador.
 * - Começa sozinho (sem som) quando aparece; pausa quando sai da tela.
 * - Com "reduzir movimento" ligado, fica parado até a pessoa apertar play.
 * - Ao rolar, o quadro "assenta": sai levemente inclinado e menor e termina reto.
 */
export function DemoVideo() {
  const wrap = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerRef>(null);
  const reduce = useReducedMotion();
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 14, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0.9, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0.4, 1]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px" });
    const vis = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    pre.observe(el);
    vis.observe(el);
    return () => { pre.disconnect(); vis.disconnect(); };
  }, []);

  // toca ao aparecer, pausa ao sair (a menos que a pessoa prefira menos movimento)
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    if (visible && !reduce) p.play();
    else p.pause();
  }, [visible, reduce, ready]);

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    p.addEventListener("play", on);
    p.addEventListener("pause", off);
    return () => { p.removeEventListener("play", on); p.removeEventListener("pause", off); };
  }, [ready]);

  return (
    <motion.div ref={wrap} style={{ rotateX, scale, opacity, transformPerspective: 1400 }} className="relative mx-auto w-full max-w-5xl">
      <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-brand-200/30 blur-3xl" />
      <div className="relative overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/70 p-1.5 shadow-[0_40px_90px_-40px_rgb(157_23_77/0.5)] backdrop-blur sm:rounded-[2rem] sm:p-2">
        <div className="relative aspect-[5/3] overflow-hidden rounded-[1.4rem] sm:rounded-[1.6rem]">
          {near && (
            <DemoPlayer playerRef={player} initialFrame={reduce ? 30 : 0} onReady={() => setReady(true)} />
          )}
          <button
            type="button"
            onClick={() => (playing ? player.current?.pause() : player.current?.play())}
            className="glass-strong absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full border border-white/80 text-brand-700 shadow-md transition hover:scale-105 active:scale-95"
            aria-label={playing ? "Pausar demonstração" : "Tocar demonstração"}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
