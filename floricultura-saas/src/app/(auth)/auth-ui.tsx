"use client";
import { useActionState, useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { ArrowLeft, CircleAlert, CircleCheck, Eye, EyeOff, Info, MailCheck, RotateCw } from "lucide-react";
import { Input } from "@/components/ui";
import { Spinner } from "@/components/submit-button";
import { resendConfirmation, type AuthState } from "./actions";

/** Aviso animado (erro treme de leve; sucesso entra suave). Reage a cada novo envio via `stamp`. */
export function AuthAlert({ kind = "error", stamp, children }: { kind?: "error" | "success" | "info"; stamp?: number; children: ReactNode }) {
  const controls = useAnimationControls();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (kind === "error" && stamp && !reduce) void controls.start({ x: [0, -7, 7, -5, 5, -2, 0], transition: { duration: 0.42 } });
  }, [stamp, kind, controls, reduce]);
  const style = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-sky-200 bg-sky-50 text-sky-800",
  }[kind];
  const Icon = kind === "error" ? CircleAlert : kind === "success" ? CircleCheck : Info;
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: -6, height: 0 }}
      animate={{ opacity: 1, y: 0, height: "auto" }}
      exit={{ opacity: 0, y: -6, height: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden"
    >
      <motion.div animate={controls} role={kind === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${style}`}>
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <div className="min-w-0">{children}</div>
      </motion.div>
    </motion.div>
  );
}

/** Senha com mostrar/ocultar, aviso de Caps Lock e (opcional) medidor de força. */
export function PasswordInput({ strength, ...p }: ComponentProps<"input"> & { strength?: boolean }) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [value, setValue] = useState("");
  const score = passwordScore(value);
  const labels = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];
  const colors = ["bg-red-400", "bg-orange-400", "bg-amber-400", "bg-lime-500", "bg-emerald-500"];
  return (
    <span className="block">
      <span className="relative block">
        <Input
          {...p}
          type={show ? "text" : "password"}
          className="pr-10"
          maxLength={72}
          onChange={(e) => { setValue(e.target.value); p.onChange?.(e); }}
          onKeyUp={(e) => setCaps(e.getModifierState?.("CapsLock") ?? false)}
          onBlur={() => setCaps(false)}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
          aria-label={show ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={show}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={show ? "h" : "s"} initial={{ opacity: 0, rotate: -30, scale: 0.7 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 30, scale: 0.7 }} transition={{ duration: 0.15 }}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </span>
      <AnimatePresence>
        {caps && (
          <motion.span initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="block overflow-hidden pt-1 text-xs font-medium text-amber-700">
            Caps Lock está ligado.
          </motion.span>
        )}
      </AnimatePresence>
      {strength && value.length > 0 && (
        <span className="mt-2 block" aria-live="polite">
          <span className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-stone-200">
                <motion.span
                  className={`block h-full ${colors[score]}`}
                  initial={false}
                  animate={{ width: score > i ? "100%" : "0%" }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            ))}
          </span>
          <span className="mt-1 block text-xs text-stone-500">
            Força da senha: <b className="font-medium text-stone-700">{labels[score]}</b>
            {score < 3 && " · use 8+ caracteres com letras e números"}
          </span>
        </span>
      )}
    </span>
  );
}

export function passwordScore(v: string) {
  if (!v) return 0;
  let s = 0;
  if (v.length >= 8) s++;
  if (v.length >= 12) s++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
  if (/\d/.test(v) && /[a-zA-Z]/.test(v)) s++;
  if (/[^a-zA-Z0-9]/.test(v)) s++;
  if (v.length < 8) s = Math.min(s, 1);
  return Math.min(4, s);
}

const TYPOS: Record<string, string> = {
  "gmail.con": "gmail.com", "gmail.co": "gmail.com", "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmail.com.br": "gmail.com",
  "hotmail.con": "hotmail.com", "hotmal.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmial.com": "hotmail.com",
  "outlook.con": "outlook.com", "outlok.com": "outlook.com", "yahoo.con": "yahoo.com", "yaho.com": "yahoo.com", "icloud.con": "icloud.com",
};
/** E-mail com sugestão de correção ("você quis dizer gmail.com?"). */
export function EmailInput(p: ComponentProps<"input">) {
  const [suggest, setSuggest] = useState<string | null>(null);
  return (
    <span className="block">
      <Input
        {...p}
        type="email"
        maxLength={254}
        autoComplete="email"
        spellCheck={false}
        onBlur={(e) => {
          const [user, domain] = e.target.value.trim().toLowerCase().split("@");
          setSuggest(user && domain && TYPOS[domain] ? `${user}@${TYPOS[domain]}` : null);
          p.onBlur?.(e);
        }}
      />
      <AnimatePresence>
        {suggest && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            onClick={(e) => {
              const input = (e.currentTarget.parentElement?.querySelector("input") as HTMLInputElement) ?? null;
              if (input) input.value = suggest;
              setSuggest(null);
            }}
            className="mt-1 text-left text-xs text-brand-700 hover:underline"
          >
            Você quis dizer <b>{suggest}</b>?
          </motion.button>
        )}
      </AnimatePresence>
    </span>
  );
}

function webmail(email: string): { label: string; href: string } | null {
  const d = email.split("@")[1] ?? "";
  if (/gmail|googlemail/.test(d)) return { label: "Abrir o Gmail", href: "https://mail.google.com/mail/u/0/#search/from%3Asupabase+OR+Florescer" };
  if (/hotmail|outlook|live|msn/.test(d)) return { label: "Abrir o Outlook", href: "https://outlook.live.com/mail/0/" };
  if (/yahoo/.test(d)) return { label: "Abrir o Yahoo Mail", href: "https://mail.yahoo.com/" };
  if (/icloud|me\.com|mac\.com/.test(d)) return { label: "Abrir o iCloud Mail", href: "https://www.icloud.com/mail" };
  return null;
}

/** Tela "confira seu e-mail": envelope animado, atalho para o webmail e reenvio com contagem regressiva. */
export function EmailSent({ email, kind, onBack }: { email: string; kind: "signup" | "reset"; onBack?: () => void }) {
  const reduce = useReducedMotion();
  const [state, resend] = useActionState<AuthState, FormData>(resendConfirmation, {});
  const [wait, setWait] = useState(60);
  const [pending, setPending] = useState(false);
  const mail = webmail(email);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => {
    if (state.at) { setPending(false); setWait(60); }
  }, [state.at]);

  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="text-center">
      <div className="relative mx-auto mb-4 grid h-20 w-20 place-items-center">
        {!reduce && (
          <motion.span
            className="absolute inset-0 rounded-full bg-brand-200/60"
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <motion.span
          initial={reduce ? false : { scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
          className="relative grid h-16 w-16 place-items-center rounded-2xl bg-[image:var(--rose-gradient)] text-[#fff] shadow-[0_12px_30px_-10px_rgb(219_39_119/0.6)]"
        >
          <MailCheck className="h-8 w-8" aria-hidden />
        </motion.span>
      </div>
      <h1 className="text-xl font-semibold text-stone-900">Confira seu e-mail</h1>
      <p className="mt-2 text-sm leading-relaxed text-stone-600">
        {kind === "signup" ? "Enviamos um link de confirmação para" : "Se houver uma conta, enviamos um link para criar uma nova senha em"}
        <br />
        <b className="break-all text-stone-800">{email}</b>
      </p>
      <ol className="mx-auto mt-4 max-w-xs space-y-1.5 text-left text-xs text-stone-500">
        <li className="flex gap-2"><span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700">1</span>Abra o e-mail “{kind === "signup" ? "Confirme seu cadastro" : "Redefinir senha"}”.</li>
        <li className="flex gap-2"><span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700">2</span>Toque no link. Ele vale por 1 hora.</li>
        <li className="flex gap-2"><span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700">3</span>Não achou? Olhe no spam ou em “Promoções”.</li>
      </ol>
      {mail && (
        <a href={mail.href} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium">
          <MailCheck className="h-4 w-4" aria-hidden /> {mail.label}
        </a>
      )}
      <AnimatePresence>
        {state.message && <div className="mt-3"><AuthAlert kind="success" stamp={state.at}>{state.message}</AuthAlert></div>}
        {state.error && <div className="mt-3"><AuthAlert stamp={state.at}>{state.error}</AuthAlert></div>}
      </AnimatePresence>
      {kind === "signup" && (
        <form action={(fd) => { setPending(true); resend(fd); }} className="mt-3">
          <input type="hidden" name="email" value={email} />
          <button
            type="submit"
            disabled={wait > 0 || pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 transition hover:border-brand-200 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? <Spinner /> : <RotateCw className="h-4 w-4" aria-hidden />}
            {wait > 0 ? `Reenviar em ${wait}s` : "Reenviar e-mail"}
          </button>
        </form>
      )}
      {onBack && (
        <button type="button" onClick={onBack} className="mt-4 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-brand-700">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Usar outro e-mail
        </button>
      )}
    </motion.div>
  );
}
