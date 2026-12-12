"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { Check } from "lucide-react";

export type FeatureItem = { eyebrow: string; title: string; text: string; bullets: string[]; icon: ReactNode; mock: ReactNode };

/**
 * Funcionalidades contadas pela rolagem:
 * no computador o texto rola à esquerda e a tela de exemplo fica fixa à direita, trocando a cada etapa;
 * no celular cada etapa mostra o texto e a tela logo abaixo.
 */
export function FeatureScroller({ items }: { items: FeatureItem[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start 0.6", "end 0.6"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="relative lg:grid lg:grid-cols-2 lg:gap-16">
      {/* texto */}
      <div className="relative">
        {/* trilho de progresso */}
        <div aria-hidden className="absolute -left-8 top-0 hidden h-full w-px bg-brand-100 xl:block">
          <motion.div style={{ scaleY: reduce ? 1 : progress }} className="h-full origin-top bg-[image:linear-gradient(to_bottom,#f472b6,#a21caf)]" />
        </div>
        {items.map((f, i) => (
          <div
            key={f.title}
            ref={(el) => { refs.current[i] = el; }}
            data-i={i}
            className="flex flex-col justify-center py-10 lg:min-h-[78vh] lg:py-0"
          >
            <motion.div
              animate={{ opacity: reduce || active === i ? 1 : 0.35 }}
              transition={{ duration: 0.4 }}
              className="max-lg:!opacity-100"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-brand-600">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50">{f.icon}</span>
                {f.eyebrow}
                <span className="ml-1 text-xs font-medium text-stone-400">{String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
              </p>
              <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-stone-900 sm:text-3xl">{f.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">{f.text}</p>
              <ul className="mt-5 space-y-2.5">
                {f.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm leading-relaxed text-stone-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden /> {b}
                  </li>
                ))}
              </ul>
            </motion.div>
            {/* no celular a tela vem logo abaixo do texto */}
            <div className="mt-8 lg:hidden">{f.mock}</div>
          </div>
        ))}
      </div>

      {/* tela fixa (computador) */}
      <div className="hidden lg:block">
        <div className="sticky top-[12vh] flex h-[76vh] items-center">
          <div className="relative w-full">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -20, scale: 0.98, filter: "blur(6px)" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {items[active]?.mock}
              </motion.div>
            </AnimatePresence>
            {/* indicador das etapas */}
            <div className="mt-6 flex justify-center gap-2">
              {items.map((f, i) => (
                <button
                  key={f.title}
                  type="button"
                  aria-label={`Ir para ${f.eyebrow}`}
                  onClick={() => refs.current[i]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })}
                  className={`h-1.5 rounded-full transition-all duration-300 ${active === i ? "w-8 bg-brand-500" : "w-3 bg-brand-200 hover:bg-brand-300"}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
