"use client";
import { useEffect, useId, useRef, useState, type ChangeEvent, type ComponentProps, type FocusEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { MASKS, type MaskKind } from "@/lib/validation";

/**
 * Campo com máscara e validação ao vivo (telefone, CPF/CNPJ, CEP, dinheiro, Instagram).
 * - Só aceita os caracteres certos e formata enquanto digita.
 * - Ao sair do campo, mostra um aviso curto se o valor estiver errado (e um check se estiver certo).
 * - Usa setCustomValidity: o formulário não envia com o campo inválido.
 * Funciona como campo controlado (value/onChange) ou não controlado (defaultValue).
 */
export function MaskedInput({
  mask,
  className,
  onChange,
  onBlur,
  defaultValue,
  value,
  required,
  ...p
}: ComponentProps<"input"> & { mask: MaskKind }) {
  const cfg = MASKS[mask];
  const ref = useRef<HTMLInputElement>(null);
  const msgId = useId();
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<"idle" | "ok" | "bad">("idle");
  const fmt = (v: unknown) => {
    const raw = String(v ?? "");
    // dinheiro vindo do banco ("189.9") vira "189,90" antes da máscara
    if ((mask === "money" || mask === "decimal") && /^-?\d+(\.\d+)?$/.test(raw)) return cfg.mask(mask === "money" ? Number(raw).toFixed(2).replace(".", ",") : String(Number(raw)).replace(".", ","));
    return cfg.mask(raw);
  };
  const initial = defaultValue != null ? fmt(defaultValue) : undefined;

  function check(v: string) {
    const el = ref.current;
    if (!el) return;
    const empty = v.trim() === "";
    const ok = empty ? !required : cfg.valid ? cfg.valid(v) : true;
    el.setCustomValidity(ok ? "" : empty ? "Preencha este campo." : cfg.message);
    setState(empty ? "idle" : ok ? "ok" : "bad");
  }

  // valida o valor inicial (sem mostrar aviso até o usuário mexer)
  useEffect(() => {
    if (ref.current) check(ref.current.value);
    // quando o formulário é limpo depois de salvar, volta ao estado neutro
    const form = ref.current?.form;
    const onReset = () => requestAnimationFrame(() => { setTouched(false); if (ref.current) check(ref.current.value); });
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (value !== undefined && ref.current) check(String(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const before = el.value;
    const caretFromEnd = before.length - (el.selectionStart ?? before.length);
    const masked = cfg.mask(before);
    el.value = masked;
    // mantém o cursor no lugar certo depois da formatação
    const pos = Math.max(0, masked.length - caretFromEnd);
    try { el.setSelectionRange(pos, pos); } catch {}
    check(masked);
    onChange?.(e);
  }

  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    setTouched(true);
    check(e.target.value);
    onBlur?.(e);
  }

  const showBad = touched && state === "bad";
  const showOk = touched && state === "ok" && mask !== "money" && mask !== "decimal";

  return (
    <span className="relative block">
      <input
        ref={ref}
        inputMode={cfg.inputMode}
        maxLength={cfg.maxLength}
        placeholder={p.placeholder ?? cfg.placeholder}
        autoComplete={mask === "phone" ? "tel" : mask === "cep" ? "postal-code" : p.autoComplete ?? "off"}
        required={required}
        aria-invalid={showBad || undefined}
        aria-describedby={showBad ? msgId : undefined}
        defaultValue={initial}
        value={value === undefined ? undefined : fmt(value)}
        onChange={handleChange}
        onBlur={handleBlur}
        onInvalid={() => setTouched(true)}
        className={`${className ?? ""} ${showOk || showBad ? "pr-9" : ""}`}
        {...p}
      />
      <AnimatePresence>
        {(showOk || showBad) && (
          <motion.span
            key={showBad ? "bad" : "ok"}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: "spring", stiffness: 500, damping: 24 }}
            className={`pointer-events-none absolute right-2.5 top-[19px] -translate-y-1/2 ${showBad ? "text-red-500" : "text-emerald-500"}`}
            aria-hidden
          >
            {showBad ? <CircleAlert className="h-4 w-4" /> : <CircleCheck className="h-4 w-4" />}
          </motion.span>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showBad && (
          <motion.span
            id={msgId}
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="block overflow-hidden pt-1 text-xs font-medium text-red-600"
          >
            {cfg.message}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
