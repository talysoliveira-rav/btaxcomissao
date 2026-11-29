"use client";
import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { resendConfirmation, signIn, signUp, type AuthState } from "./actions";
import { AuthAlert, EmailInput, EmailSent, PasswordInput } from "./auth-ui";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action] = useActionState<AuthState, FormData>(mode === "login" ? signIn : signUp, {});
  const [resent, resend] = useActionState<AuthState, FormData>(resendConfirmation, {});
  const [dismissed, setDismissed] = useState<number | undefined>();

  if (mode === "signup" && state.sentTo && state.at !== dismissed) {
    return <EmailSent email={state.sentTo} kind="signup" onBack={() => setDismissed(state.at)} />;
  }

  return (
    <motion.form
      action={action}
      className="space-y-4"
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }}
    >
      <AnimatePresence initial={false}>
        {state.error && state.at !== dismissed && (
          <AuthAlert key="err" stamp={state.at}>
            {state.error}
            {state.unconfirmed && (
              <span className="mt-2 block">
                {resent.message ? (
                  <b className="font-medium text-emerald-700">{resent.message}</b>
                ) : (
                  <button
                    type="submit"
                    formAction={resend}
                    formNoValidate
                    className="font-semibold text-red-900 underline underline-offset-2 hover:no-underline"
                  >
                    Reenviar e-mail de confirmação
                  </button>
                )}
              </span>
            )}
          </AuthAlert>
        )}
      </AnimatePresence>
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "signup" && (
        <Item>
          <Field label="Seu nome">
            <Input name="full_name" defaultValue={state.name} key={`n${state.at}`} required minLength={2} maxLength={80} autoComplete="name" placeholder="Como devemos te chamar?" />
          </Field>
        </Item>
      )}
      <Item>
        <Field label="E-mail">
          <EmailInput name="email" required defaultValue={state.email ?? state.unconfirmed} key={`e${state.at}`} placeholder="voce@floricultura.com.br" />
        </Field>
      </Item>
      <Item>
        <Field label="Senha">
          <PasswordInput
            name="password"
            required
            minLength={mode === "signup" ? 8 : undefined}
            strength={mode === "signup"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </Field>
      </Item>
      <Item>
        <SubmitButton className="w-full py-2.5" pendingText={mode === "login" ? "Entrando…" : "Criando conta…"} doneText={false}>
          {mode === "login" ? "Entrar" : "Criar conta"}
        </SubmitButton>
      </Item>
    </motion.form>
  );
}

function Item({ children }: { children: React.ReactNode }) {
  return (
    <motion.div variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } } }}>
      {children}
    </motion.div>
  );
}
