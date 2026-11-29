"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site";
import { isValidEmail, normalizeEmail, sanitizeText } from "@/lib/validation";

export type AuthState = {
  error?: string;
  message?: string;
  /** e-mail enviado (cadastro, reenvio): mostra a tela "confira seu e-mail" */
  sentTo?: string;
  /** login bloqueado porque o e-mail ainda não foi confirmado */
  unconfirmed?: string;
  /** muda a cada envio, para a interface reagir mesmo com a mesma mensagem */
  at?: number;
  /** valores digitados, devolvidos para o formulário não apagar o que o usuário escreveu */
  email?: string;
  name?: string;
};

const now = () => Date.now();

/** Traduz os erros do Supabase Auth para mensagens claras (sem revelar detalhes internos). */
function authError(message: string, status?: number): string {
  const m = message.toLowerCase();
  if (status === 429 || /rate limit|too many|for security purposes|seconds/.test(m)) return "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.";
  if (/invalid login credentials|invalid credentials/.test(m)) return "E-mail ou senha incorretos.";
  if (/already registered|already been registered|user already exists/.test(m)) return "Este e-mail já tem conta. Entre com sua senha ou use “Esqueci minha senha”.";
  if (/pwned|leaked|compromised/.test(m)) return "Essa senha apareceu em vazamentos de dados. Escolha outra.";
  if (/weak|password should|at least/.test(m)) return "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.";
  if (/invalid email|email address .* is invalid|unable to validate email/.test(m)) return "E-mail inválido. Confira e tente de novo.";
  if (/signups not allowed|signup is disabled/.test(m)) return "Novos cadastros estão temporariamente desativados.";
  if (/fetch failed|network|timeout|econn/.test(m)) return "Não foi possível falar com o servidor. Confira a internet e tente de novo.";
  return "Algo deu errado. Tente de novo em instantes.";
}

function readEmail(fd: FormData) {
  const email = normalizeEmail(String(fd.get("email") ?? ""));
  return isValidEmail(email) ? email : null;
}

function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/app";
}

export async function signIn(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = readEmail(fd);
  const typed = String(fd.get("email") ?? "").slice(0, 254);
  const password = String(fd.get("password") ?? "");
  if (!email) return { error: "Informe um e-mail válido.", at: now(), email: typed };
  if (!password) return { error: "Informe sua senha.", at: now(), email: typed };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/not confirmed/i.test(error.message)) {
      return { error: "Seu e-mail ainda não foi confirmado. Abra o link que enviamos ou peça um novo abaixo.", unconfirmed: email, at: now(), email: typed };
    }
    return { error: authError(error.message, error.status), at: now(), email: typed };
  }
  redirect(safeNext(String(fd.get("next") ?? "")));
}

export async function signUp(_: AuthState, fd: FormData): Promise<AuthState> {
  const name = sanitizeText(String(fd.get("full_name") ?? ""), 80);
  const email = readEmail(fd);
  const typed = String(fd.get("email") ?? "").slice(0, 254);
  const password = String(fd.get("password") ?? "");
  if (name.length < 2) return { email: typed, name, error: "Informe seu nome.", at: now() };
  if (!email) return { email: typed, name, error: "Informe um e-mail válido.", at: now() };
  if (password.length < 8) return { email: typed, name, error: "A senha precisa ter pelo menos 8 caracteres.", at: now() };
  if (password.length > 72) return { email: typed, name, error: "A senha pode ter no máximo 72 caracteres.", at: now() };
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return { email: typed, name, error: "Use letras e números na senha.", at: now() };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${await siteUrl()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { email: typed, name, error: authError(error.message, error.status), at: now() };
  // Supabase devolve um usuário "falso" sem identidades quando o e-mail já existe (para não revelar contas)
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return { email: typed, name, error: "Este e-mail já tem conta. Entre com sua senha ou use “Esqueci minha senha”.", at: now() };
  }
  if (!data.session) return { sentTo: email, at: now() };
  redirect("/onboarding");
}

/** Reenvia o e-mail de confirmação de cadastro. */
export async function resendConfirmation(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = readEmail(fd);
  if (!email) return { error: "Informe um e-mail válido.", at: now() };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${await siteUrl()}/auth/callback?next=/onboarding` },
  });
  if (error) return { error: authError(error.message, error.status), sentTo: email, at: now() };
  return { message: "Enviamos um novo link. Confira a caixa de entrada e o spam.", sentTo: email, at: now() };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login?saiu=1");
}

/** Envia o link de redefinição. Sempre responde igual, para não revelar quais e-mails têm conta. */
export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = readEmail(fd);
  if (!email) return { error: "Informe um e-mail válido.", at: now() };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await siteUrl()}/auth/callback?next=/redefinir-senha` });
  if (error && (error.status === 429 || /rate|limit|seconds/i.test(error.message))) return { error: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.", at: now() };
  return { sentTo: email, at: now() };
}

export async function updatePassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres.", at: now() };
  if (password.length > 72) return { error: "A senha pode ter no máximo 72 caracteres.", at: now() };
  if (password !== confirm) return { error: "As duas senhas não são iguais.", at: now() };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "O link expirou. Peça um novo em “Esqueci minha senha”.", at: now() };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (/same|different/i.test(error.message)) return { error: "A nova senha precisa ser diferente da anterior.", at: now() };
    return { error: authError(error.message, error.status), at: now() };
  }
  redirect("/app?senha=ok");
}
