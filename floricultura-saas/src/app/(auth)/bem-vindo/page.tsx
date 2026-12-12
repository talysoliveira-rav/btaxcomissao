import Link from "next/link";
import { ArrowRight, MessageCircle, PartyPopper } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PLANS, waLink } from "@/lib/plans";
import { MetaPixel } from "@/components/meta-pixel";

export const metadata = { title: "Boas-vindas" };

/**
 * Página para onde o checkout da Sinnu manda o cliente depois do pagamento aprovado
 * (URL de redirecionamento: /bem-vindo?plano=essencial ou ?plano=profissional).
 * Explica os próximos passos antes de cair no cadastro.
 */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  const { plano } = await searchParams;
  const plan = PLANS.find((p) => p.key === plano && p.price !== null);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const signupHref = plan ? `/signup?plano=${plan.key}` : "/signup";
  const help = waLink(`Oi! Acabei de assinar a Florescer${plan ? ` (plano ${plan.name})` : ""} e quero ajuda para começar.`);

  // Com o webhook da Sinnu configurado, o acesso chega sozinho por e-mail; sem ele, o cliente cria a conta.
  const auto = !!process.env.SINNU_WEBHOOK_SECRET && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  const steps = [
    ...(auto
      ? [
          { title: "Abra o e-mail “Seu acesso à Florescer”", text: "Enviamos para o e-mail que você informou no pagamento. Pode levar alguns minutos; olhe também no spam." },
          { title: "Crie sua senha", text: "Toque no botão do e-mail e escolha uma senha." },
        ]
      : [
          { title: "Crie seu acesso", text: "Use o mesmo e-mail que você informou no pagamento." },
          { title: "Confirme o e-mail", text: "Enviamos um link. Ele vale por 1 hora." },
        ]),
    { title: "Dê nome à sua floricultura", text: "Leva menos de um minuto. Depois a gente te ajuda a cadastrar o catálogo pelo WhatsApp." },
  ];

  return (
    <div className="text-center">
      {/* Com a API de Conversões ativa, a compra vai à Meta pelo webhook (dado real da Sinnu); aqui só o PageView. */}
      <MetaPixel event={plan && !process.env.META_CAPI_TOKEN ? "Purchase" : undefined} params={plan ? { value: plan.price, currency: "BRL", content_name: plan.name } : undefined} />
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[image:var(--rose-gradient)] text-[#fff] shadow-[0_12px_30px_-10px_rgb(219_39_119/0.6)]">
        <PartyPopper className="h-7 w-7" aria-hidden />
      </div>
      {plan && (
        <span className="mb-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Plano {plan.name} · pagamento confirmado
        </span>
      )}
      <h1 className="text-xl font-semibold text-stone-900">Boas-vindas à Florescer!</h1>
      <p className="mt-1 text-sm leading-relaxed text-stone-500">
        Menos flores no lixo, mais pedidos no WhatsApp. {auto ? "Seu acesso já está a caminho do seu e-mail." : "Faltam só 3 passos para abrir o seu painel."}
      </p>

      <ol className="mt-5 space-y-3 text-left">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-xl border border-stone-200/70 bg-white/60 p-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{i + 1}</span>
            <span>
              <b className="block text-sm font-semibold text-stone-800">{s.title}</b>
              <span className="text-xs leading-relaxed text-stone-500">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      {user ? (
        <Link href="/app" className="btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium">
          Ir para o meu painel <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <Link href={auto ? "/login" : signupHref} className="btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium">
          {auto ? "Já criei minha senha, entrar" : "Criar meu acesso"} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
      <a
        href={help}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 transition hover:border-brand-200 hover:text-brand-700"
      >
        <MessageCircle className="h-4 w-4" aria-hidden /> {auto ? "Não chegou? Fale com a gente" : "Falar com a gente no WhatsApp"}
      </a>
      {!user && (
        <p className="mt-5 text-sm text-stone-500">
          {auto ? (
            <>O e-mail não chegou? <Link href={signupHref} className="font-medium text-brand-600 hover:underline">Criar acesso manualmente</Link></>
          ) : (
            <>Já tem conta? <Link href="/login" className="font-medium text-brand-600 hover:underline">Entrar</Link></>
          )}
        </p>
      )}
    </div>
  );
}
