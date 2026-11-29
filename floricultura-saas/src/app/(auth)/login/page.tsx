import Link from "next/link";
import { AuthForm } from "../auth-form";
import { AuthAlert } from "../auth-ui";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string; confirmado?: string; saiu?: string }> }) {
  const { next, erro, confirmado, saiu } = await searchParams;
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Que bom te ver de novo</h1>
      <p className="mb-5 text-sm text-stone-500">Acesse o painel da sua floricultura.</p>
      {confirmado && (
        <div className="mb-4"><AuthAlert kind="success"><b className="font-semibold">E-mail confirmado!</b> Agora é só entrar com seu e-mail e senha.</AuthAlert></div>
      )}
      {erro === "link" && (
        <div className="mb-4"><AuthAlert kind="info">Este link expirou ou já foi usado. Se você já confirmou o e-mail, é só entrar. Senão, tente entrar e peça um novo link.</AuthAlert></div>
      )}
      {saiu && !confirmado && !erro && (
        <div className="mb-4"><AuthAlert kind="info">Você saiu da sua conta. Até logo!</AuthAlert></div>
      )}
      <AuthForm mode="login" next={next} />
      <p className="mt-3 text-center text-sm">
        <Link href="/esqueci-senha" className="text-stone-500 hover:text-brand-700 hover:underline">Esqueci minha senha</Link>
      </p>
      <p className="mt-5 text-center text-sm text-stone-500">
        Ainda não tem conta? <Link href="/signup" className="font-medium text-brand-600 hover:underline">Criar conta</Link>
      </p>
    </>
  );
}
