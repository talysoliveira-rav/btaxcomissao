import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const dev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy com nonce por requisição: só roda script que o próprio Next marcou.
 * Bloqueia XSS (script injetado), embed do site em outro (clickjacking) e envio de dados para domínios estranhos.
 */
function csp(nonce: string) {
  const ws = SUPABASE.replace(/^https/, "wss");
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://connect.facebook.net${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: ${SUPABASE} https://www.facebook.com`,
    `font-src 'self' data:`,
    `connect-src 'self' ${SUPABASE} ${ws} https://www.facebook.com https://connect.facebook.net${dev ? " ws:" : ""}`,
    `frame-src 'none'`,
    `frame-ancestors 'none'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `manifest-src 'self'`,
    `worker-src 'self' blob:`,
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = csp(nonce);
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", policy);

  const path = request.nextUrl.pathname;
  // Página inicial, páginas legais e vitrine: públicas, sempre no tema claro, sem sessão
  const isPublic = path === "/" || path === "/termos" || path === "/privacidade" || path.startsWith("/loja/") || path.startsWith("/s/") || path.startsWith("/b/");
  let response: NextResponse;
  if (isPublic) {
    headers.set("x-storefront", "1");
    response = NextResponse.next({ request: { headers } });
  } else {
    response = await updateSession(request, headers);
  }
  response.headers.set("content-security-policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
    },
  ],
};
