import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Página inicial e vitrine: públicas, sempre no tema claro
  if (path === "/" || path === "/termos" || path === "/privacidade" || path.startsWith("/loja/") || path.startsWith("/s/")) {
    const headers = new Headers(request.headers);
    headers.set("x-storefront", "1");
    return NextResponse.next({ request: { headers } });
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
