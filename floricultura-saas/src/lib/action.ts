import "server-only";
import { unstable_rethrow } from "next/navigation";
import { userMessage } from "./form";

/** Resultado padrão das server actions de formulário. */
export type ActionResult = { ok?: boolean; error?: string } | undefined;

/**
 * Executa a ação e devolve { ok } ou { error } em vez de estourar a página.
 * - Erros de validação (FieldError) chegam ao usuário com a mensagem original.
 * - Erros internos (banco, rede) viram uma mensagem genérica e só aparecem no log do servidor.
 * - redirect() e notFound() continuam funcionando normalmente.
 */
export async function run(fn: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true };
  } catch (e) {
    unstable_rethrow(e);
    const msg = userMessage(e);
    if (!(e instanceof Error && e.name === "FieldError")) console.error("[action]", e);
    return { error: msg };
  }
}
