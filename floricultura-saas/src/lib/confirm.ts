/** Pergunta de confirmação devolvida por uma ação antes de fazer algo arriscado. */
export type ConfirmPrompt = { title: string; lines: string[]; confirmLabel: string; tone?: "warn" | "danger" };
