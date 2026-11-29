import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Só aceita caminhos internos (evita redirecionar para outro site com "//site.com"). */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/app";
}

/**
 * Volta do link do e-mail (fluxo PKCE: ?code=...).
 * Se a troca do código falhar — típico quando o link é aberto em OUTRO navegador/aparelho —
 * o e-mail já foi confirmado pelo Supabase; então mandamos para o login com a mensagem certa,
 * em vez de mostrar erro.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const isReset = next === "/redefinir-senha";

  // Erro devolvido pelo próprio Supabase (link expirado, já usado...)
  const errCode = searchParams.get("error_code") ?? searchParams.get("error");
  if (errCode) {
    return NextResponse.redirect(`${origin}${isReset ? "/esqueci-senha?erro=link" : "/login?erro=link"}`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(`${origin}${isReset ? "/esqueci-senha?erro=link" : "/login?confirmado=1"}`);
    }
    return NextResponse.redirect(`${origin}${next}${next.includes("?") ? "&" : "?"}bemvindo=1`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
