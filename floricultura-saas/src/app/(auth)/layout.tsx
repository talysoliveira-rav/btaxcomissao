import Link from "next/link";
import { Logo } from "@/components/logo";
import { Lily, Lotus } from "@/components/flowers";
import { AuthCard } from "./auth-card";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* flores em traço fino, bem ao fundo */}
      <Lily className="auth-float pointer-events-none absolute -left-16 top-10 h-64 w-64 text-brand-400/15 sm:h-80 sm:w-80" strokeWidth={1} />
      <Lotus className="auth-float-slow pointer-events-none absolute -bottom-16 -right-10 h-72 w-72 text-brand-400/15 sm:h-96 sm:w-96" strokeWidth={1} />
      <div className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-brand-200/30 blur-3xl" />
      <Link href="/" className="mb-8 transition-transform duration-300 hover:scale-[1.03]"><Logo className="text-xl" /></Link>
      <AuthCard>{children}</AuthCard>
      <p className="mt-6 text-center text-xs text-stone-400">
        <Link href="/termos" className="hover:text-stone-600">Termos</Link> · <Link href="/privacidade" className="hover:text-stone-600">Privacidade</Link>
      </p>
    </div>
  );
}
