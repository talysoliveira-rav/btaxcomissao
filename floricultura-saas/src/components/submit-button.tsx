"use client";
import { useEffect, useState, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { Button, buttonClass, type Variant } from "./ui";
import { useFormFeedback } from "./form";

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Botão de enviar com retorno visual:
 * carregando (spinner) → "Salvo" com check por 1,6 s, ou um leve tremor quando há erro.
 */
export function SubmitButton({
  children,
  pendingText,
  doneText = "Salvo",
  className,
  variant = "primary",
  disabled,
  ...p
}: Omit<ComponentProps<typeof Button>, "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart" | "style"> & { pendingText?: string; doneText?: string | false; variant?: Variant }) {
  const native = useFormStatus();
  const fb = useFormFeedback();
  const pending = fb ? fb.pending : native.pending;
  const reduce = useReducedMotion();
  const shake = useAnimationControls();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!fb || fb.at === 0) return;
    if (fb.state === "success" && doneText) {
      setDone(true);
      const t = setTimeout(() => setDone(false), 1600);
      return () => clearTimeout(t);
    }
    if (fb.state === "error" && !reduce) void shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.36 } });
  }, [fb?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = pending ? (
    <span key="p" className="inline-flex items-center gap-2"><Spinner />{pendingText ?? "Salvando…"}</span>
  ) : done ? (
    <span key="d" className="inline-flex items-center gap-1.5"><Check className="h-4 w-4" aria-hidden />{doneText}</span>
  ) : (
    <span key="c" className="inline-flex items-center gap-1.5">{children}</span>
  );

  return (
    <motion.button
      animate={shake}
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={buttonClass(variant, className)}
      {...p}
    >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={pending ? "p" : done ? "d" : "c"}
            initial={reduce ? false : { opacity: 0, y: 6, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? undefined : { opacity: 0, y: -6, filter: "blur(2px)" }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center"
          >
            {label}
          </motion.span>
        </AnimatePresence>
    </motion.button>
  );
}
