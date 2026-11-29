"use client";
import { useActionState } from "react";
import { Alert, Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createOrganization, type OnboardingState } from "./actions";

export function OnboardingForm() {
  const [state, action] = useActionState<OnboardingState, FormData>(createOrganization, {});
  return (
    <form action={action} className="space-y-4">
      {state.error && <Alert>{state.error}</Alert>}
      <Field label="Nome da floricultura">
        <Input name="name" required maxLength={80} placeholder="Ex.: Flor de Lis" />
      </Field>
      <Field label="WhatsApp / telefone (opcional)">
        <Input name="phone" mask="phone" />
      </Field>
      <SubmitButton className="w-full" pendingText="Criando…">Criar minha floricultura</SubmitButton>
    </form>
  );
}
