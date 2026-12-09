"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { TriangleAlert } from "lucide-react";
import type { ConfirmPrompt } from "@/lib/confirm";
import { buttonClass } from "./ui";

/** Janela de confirmação (Esc ou clique fora cancela; foco vai para "Voltar", a opção segura). */
export function ConfirmDialog({ prompt, onConfirm, onCancel, busy = false }: { prompt: ConfirmPrompt | null; onConfirm: () => void; onCancel: () => void; busy?: boolean }) {
  const reduce = useReducedMotion();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!prompt) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prompt, onCancel]);

  // renderiza no <body>: cartões com vidro (backdrop-filter) prenderiam um "position: fixed" dentro deles
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const danger = prompt?.tone === "danger";
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {prompt && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-stone-900/30 p-3 backdrop-blur-[2px] sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={reduce ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="glass-strong w-full max-w-md rounded-3xl border border-white/80 p-5 shadow-[0_30px_80px_-30px_rgb(28_25_23/0.45)]"
          >
            <div className="flex items-start gap-3">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${danger ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                <TriangleAlert className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 id="confirm-title" className="font-semibold text-stone-900">{prompt.title}</h2>
                <ul className="mt-2 space-y-1.5 text-sm text-stone-600">
                  {prompt.lines.map((l) => (
                    <li key={l} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-stone-400" />{l}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button ref={cancelRef} type="button" onClick={onCancel} className={buttonClass("secondary")}>Voltar</button>
              <button type="button" onClick={onConfirm} disabled={busy} className={buttonClass(danger ? "danger" : "primary")}>{prompt.confirmLabel}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
