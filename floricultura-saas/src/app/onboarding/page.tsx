import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "./form";
import { AuthCard } from "@/app/(auth)/auth-card";

export const metadata = { title: "Sua floricultura" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ nova?: string }> }) {
  const { nova } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { count } = await supabase.from("memberships").select("*", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) > 0 && !nova) redirect("/app");

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-brand-200/30 blur-3xl" />
      <Logo className="mb-8 text-xl" />
      <AuthCard>
        <h1 className="text-xl font-semibold">Vamos configurar sua floricultura</h1>
        <p className="mb-5 mt-1 text-sm text-stone-500">Leva menos de um minuto. Você pode mudar tudo depois em Configurações.</p>
        <OnboardingForm />
      </AuthCard>
    </div>
  );
}
