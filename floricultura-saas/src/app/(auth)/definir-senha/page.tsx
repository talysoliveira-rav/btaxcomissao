import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "../password-forms";

export const metadata = { title: "Crie sua senha" };

/** Destino do e-mail de convite enviado depois do pagamento na Sinnu. */
export default async function SetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return (
      <>
        <h1 className="mb-1 text-xl font-semibold">Link expirado</h1>
        <p className="mb-5 text-sm text-stone-500">Peça um novo link com o mesmo e-mail que você usou no pagamento.</p>
        <Link href="/esqueci-senha" className="btn-primary flex w-full items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium">Pedir novo link</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Crie sua senha</h1>
      <p className="mb-5 text-sm text-stone-500">
        Último passo antes do painel. Sua conta é <b className="text-stone-700">{user.email}</b>.
      </p>
      <NewPasswordForm />
    </>
  );
}
