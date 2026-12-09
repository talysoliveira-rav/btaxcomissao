import Link from "next/link";
import { AuthForm } from "../auth-form";
import { AuthAlert } from "../auth-ui";
import { PLANS } from "@/lib/plans";

export const metadata = { title: "Criar conta" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  const { plano } = await searchParams;
  const plan = PLANS.find((p) => p.key === plano && p.price !== null);
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Criar conta</h1>
      {plan ? (
        <>
          <p className="mb-4 text-sm text-stone-500">Use o mesmo e-mail que você informou no pagamento.</p>
          <div className="mb-4"><AuthAlert kind="success"><b className="font-semibold">Plano {plan.name} confirmado.</b> Crie seu acesso para abrir o painel.</AuthAlert></div>
        </>
      ) : (
        <p className="mb-5 text-sm text-stone-500">Se você foi convidado por uma floricultura, use o mesmo e-mail do convite.</p>
      )}
      <AuthForm mode="signup" />
      <p className="mt-4 text-center text-xs leading-relaxed text-stone-500">
        Ao criar a conta você concorda com os{" "}
        <Link href="/termos" target="_blank" className="underline hover:text-stone-800">Termos de Uso</Link> e a{" "}
        <Link href="/privacidade" target="_blank" className="underline hover:text-stone-800">Política de Privacidade</Link>.
      </p>
      <p className="mt-5 text-center text-sm text-stone-500">
        Já tem conta? <Link href="/login" className="font-medium text-brand-600 hover:underline">Entrar</Link>
      </p>
    </>
  );
}
