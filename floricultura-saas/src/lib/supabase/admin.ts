import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Cliente com a service role: ignora RLS. Só para rotas de servidor (ex.: webhook da Sinnu). */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configure SUPABASE_SERVICE_ROLE_KEY no servidor.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
