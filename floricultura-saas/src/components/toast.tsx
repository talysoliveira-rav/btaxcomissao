"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, CircleCheck, Info, Mail, X } from "lucide-react";

type Kind = "success" | "error" | "info" | "email";
type Toast = { id: number; kind: Kind; title: string; description?: string; duration: number };

/* Pequena store global: qualquer componente chama toast.success(...) sem provider. */
let items: Toast[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let seq = 0;

function push(kind: Kind, title: string, opts: { description?: string; duration?: number } = {}) {
  // evita empilhar o mesmo aviso repetido
  items = items.filter((t) => !(t.title === title && t.kind === kind));
  const t: Toast = { id: ++seq, kind, title, description: opts.description, duration: opts.duration ?? (kind === "error" ? 6000 : 3800) };
  items = [...items, t].slice(-4);
  emit();
  return t.id;
}
export function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (title: string, opts?: { description?: string; duration?: number }) => push("success", title, opts),
  error: (title: string, opts?: { description?: string; duration?: number }) => push("error", title, opts),
  info: (title: string, opts?: { description?: string; duration?: number }) => push("info", title, opts),
  email: (title: string, opts?: { description?: string; duration?: number }) => push("email", title, opts),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => items;
const empty: Toast[] = [];

const STYLE: Record<Kind, { icon: typeof CircleCheck; ring: string; iconBg: string; bar: string }> = {
  success: { icon: CircleCheck, ring: "ring-emerald-200/70", iconBg: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" },
  error: { icon: CircleAlert, ring: "ring-red-200/80", iconBg: "bg-red-100 text-red-700", bar: "bg-red-500" },
  info: { icon: Info, ring: "ring-sky-200/70", iconBg: "bg-sky-100 text-sky-700", bar: "bg-sky-500" },
  email: { icon: Mail, ring: "ring-brand-200/80", iconBg: "bg-brand-100 text-brand-700", bar: "bg-brand-500" },
};

function ToastItem({ t }: { t: Toast }) {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const s = STYLE[t.kind];
  const Icon = s.icon;

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => dismiss(t.id), t.duration);
    return () => clearTimeout(timer);
  }, [paused, t.id, t.duration]);

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, x: 40, scale: 0.96, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      drag={reduce ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.1, right: 0.8 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 80 || info.velocity.x > 500) dismiss(t.id);
      }}
      onHoverStart={() => setPaused(true)}
      onHoverEnd={() => setPaused(false)}
      role={t.kind === "error" ? "alert" : "status"}
      className={`glass-strong pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-white/70 shadow-[0_18px_50px_-20px_rgb(28_25_23/0.35)] ring-1 ${s.ring}`}
    >
      <div className="flex items-start gap-3 p-3.5 pr-10">
        <motion.span
          initial={reduce ? false : { scale: 0.4, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 18, delay: 0.05 }}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${s.iconBg}`}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </motion.span>
        <div className="min-w-0 pt-0.5">
          <p className="text-sm font-semibold text-stone-900">{t.title}</p>
          {t.description && <p className="mt-0.5 text-[13px] leading-snug text-stone-600">{t.description}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={() => dismiss(t.id)}
        className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
        aria-label="Fechar aviso"
      >
        <X className="h-4 w-4" />
      </button>
      {!reduce && (
        <span
          key={String(paused)}
          className={`toast-bar absolute bottom-0 left-0 h-0.5 w-full origin-left ${s.bar} opacity-60`}
          style={{ animationDuration: `${t.duration}ms`, animationPlayState: paused ? "paused" : "running" }}
        />
      )}
    </motion.li>
  );
}

/** Onde os avisos aparecem: embaixo no celular, canto inferior direito no computador. */
export function Toaster() {
  const list = useSyncExternalStore(subscribe, snapshot, () => empty);
  return (
    <ol
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[100] flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[22rem] md:bottom-6"
    >
      <AnimatePresence initial={false}>
        {list.map((t) => (
          <ToastItem key={t.id} t={t} />
        ))}
      </AnimatePresence>
    </ol>
  );
}
