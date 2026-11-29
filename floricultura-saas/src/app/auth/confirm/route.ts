import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/app";
}

/**
 * Confirmação por token_hash (funciona em qualquer aparelho, mesmo diferente de onde a conta foi criada).
 * Usada pelos modelos de e-mail do Supabase:
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/onboarding
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next") ?? (type === "recovery" ? "/redefinir-senha" : "/onboarding"));

  if (token_hash && token_hash.length < 200 && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(`${origin}${next}${next.includes("?") ? "&" : "?"}bemvindo=1`);
  }
  return NextResponse.redirect(`${origin}${type === "recovery" ? "/esqueci-senha?erro=link" : "/login?erro=link"}`);
}
