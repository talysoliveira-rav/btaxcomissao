"use client";
import { useActionState, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Field } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { requestPasswordReset, updatePassword, type AuthState } from "./actions";
import { AuthAlert, EmailInput, EmailSent, PasswordInput } from "./auth-ui";

export function ForgotForm() {
  const [state, action] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  const [dismissed, setDismissed] = useState<number | undefined>();
  if (state.sentTo && state.at !== dismissed) return <EmailSent email={state.sentTo} kind="reset" onBack={() => setDismissed(state.at)} />;
  return (
    <form action={action} className="space-y-4">
      <AnimatePresence initial={false}>{state.error && <AuthAlert key="e" stamp={state.at}>{state.error}</AuthAlert>}</AnimatePresence>
      <Field label="E-mail da sua conta">
        <EmailInput name="email" required autoFocus placeholder="voce@floricultura.com.br" />
      </Field>
      <SubmitButton className="w-full py-2.5" pendingText="Enviando…" doneText={false}>Enviar link</SubmitButton>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState<AuthState, FormData>(updatePassword, {});
  return (
    <form action={action} className="space-y-4">
      <AnimatePresence initial={false}>{state.error && <AuthAlert key="e" stamp={state.at}>{state.error}</AuthAlert>}</AnimatePresence>
      <Field label="Nova senha">
        <PasswordInput name="password" required minLength={8} strength autoComplete="new-password" autoFocus />
      </Field>
      <Field label="Repita a nova senha">
        <PasswordInput name="confirm" required minLength={8} autoComplete="new-password" />
      </Field>
      <SubmitButton className="w-full py-2.5" pendingText="Salvando…" doneText={false}>Salvar nova senha</SubmitButton>
    </form>
  );
}
