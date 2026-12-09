"use client";
import { createContext, useContext, useRef, useState, useTransition, type ComponentProps, type FormEvent } from "react";
import { toast } from "./toast";
import { ConfirmDialog } from "./confirm-dialog";
import type { ConfirmPrompt } from "@/lib/confirm";

type Result = { ok?: boolean; error?: string; confirm?: ConfirmPrompt } | undefined | void;
type Status = { pending: boolean; state: "idle" | "success" | "error"; at: number };

const FormStatusCtx = createContext<Status | null>(null);
/** Estado do <Form> mais próximo (usado pelo SubmitButton para o "Salvo" e o tremor de erro). */
export const useFormFeedback = () => useContext(FormStatusCtx);

/**
 * Formulário que chama uma server action e dá retorno visual:
 * - erro: aviso vermelho com a mensagem, campo com problema em foco e nada do que foi digitado se perde;
 * - sucesso: botão mostra "Salvo" e, se `success` for passado, um aviso verde.
 * Antes de enviar, roda a validação nativa (máscaras, obrigatórios) e mostra o primeiro problema.
 */
export function Form({
  action,
  success,
  resetOnSuccess,
  onSuccess,
  children,
  ...props
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (fd: FormData) => Promise<Result>;
  success?: string;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<Status>({ pending: false, state: "idle", at: 0 });
  const [ask, setAsk] = useState<{ prompt: ConfirmPrompt; fd: FormData } | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (pending) return;
    if (!form.checkValidity()) {
      const bad = form.querySelector<HTMLInputElement>(":invalid");
      bad?.focus();
      form.reportValidity();
      setStatus({ pending: false, state: "error", at: Date.now() });
      return;
    }
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    send(new FormData(form, submitter), form);
  }

  function send(fd: FormData, form: HTMLFormElement) {
    start(async () => {
      try {
        const r = await action(fd);
        if (r && r.confirm) {
          setAsk({ prompt: r.confirm, fd });
          setStatus({ pending: false, state: "idle", at: 0 });
          return;
        }
        if (r && r.error) {
          toast.error(r.error);
          setStatus({ pending: false, state: "error", at: Date.now() });
          return;
        }
        if (success) toast.success(success);
        setStatus({ pending: false, state: "success", at: Date.now() });
        if (resetOnSuccess) {
          form.reset();
          // volta o cursor para o primeiro campo, pronto para o próximo cadastro
          form.querySelector<HTMLInputElement>("input:not([type=hidden]), textarea, select")?.focus();
        }
        onSuccess?.();
      } catch (err) {
        // redirect() do servidor também passa por aqui em alguns casos: deixa o Next seguir
        if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_")) throw err;
        toast.error("Sem conexão com o servidor.", { description: "Confira a internet e tente de novo. Nada foi perdido." });
        setStatus({ pending: false, state: "error", at: Date.now() });
      }
    });
  }

  return (
    <FormStatusCtx.Provider value={{ ...status, pending }}>
      <form ref={ref} {...props} onSubmit={submit} noValidate={false} aria-busy={pending || undefined}>
        {children}
      </form>
      <ConfirmDialog
        prompt={ask?.prompt ?? null}
        busy={pending}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (!ask || !ref.current) return;
          const fd = ask.fd;
          fd.set("confirm", "1");
          setAsk(null);
          send(fd, ref.current);
        }}
      />
    </FormStatusCtx.Provider>
  );
}
