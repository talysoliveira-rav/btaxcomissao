import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";

/** Usuário logado é admin de integração da plataforma? (tabela platform_admins, protegida por RLS) */
export const isPlatformAdmin = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return false;
  const { data: row } = await supabase.from("platform_admins").select("user_id").eq("user_id", uid).maybeSingle();
  return !!row;
});
