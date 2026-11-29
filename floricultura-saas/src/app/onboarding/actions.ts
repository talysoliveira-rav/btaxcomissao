"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE } from "@/lib/org";
import { isValidPhone, maskPhone, sanitizeText } from "@/lib/validation";

export type OnboardingState = { error?: string };

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
}

export async function createOrganization(_: OnboardingState, fd: FormData): Promise<OnboardingState> {
  const name = sanitizeText(String(fd.get("name") ?? ""), 80);
  if (name.length < 2) return { error: "Informe o nome da floricultura." };
  const rawPhone = String(fd.get("phone") ?? "").trim();
  if (rawPhone && !isValidPhone(rawPhone)) return { error: "Telefone inválido. Use DDD + número, ex.: (41) 99968-9700." };
  const phone = rawPhone ? maskPhone(rawPhone) : null;
  let slug = slugify(name);
  if (slug.length < 3) slug = `flora-${slug}`;
  slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const supabase = await createClient();
  const { data: orgId, error } = await supabase.rpc("create_organization", { p_name: name, p_slug: slug });
  if (error) return { error: "Não foi possível criar a floricultura. Tente de novo." };

  if (phone) await supabase.from("organizations").update({ phone }).eq("id", orgId);

  (await cookies()).set(ORG_COOKIE, orgId as string, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/app");
}
