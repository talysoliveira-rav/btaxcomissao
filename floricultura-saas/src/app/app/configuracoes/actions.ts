"use server";
import { parseConfig } from "@/lib/bouquet";
import { run, type ActionResult } from "@/lib/action";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext, requireAdmin } from "@/lib/org";
import { FieldError, bool, document, instagram, money, phone, reqEmail, reqPhone, reqStr, str, uuid } from "@/lib/form";
import { isValidSlug } from "@/lib/validation";
import { hoursError, parseHours, summarizeHours } from "@/lib/hours";
import { parseRegions, summarizeRegions } from "@/lib/regions";

export async function updateOrganization(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("organizations")
      .update({ name: reqStr(fd, "name", 120), phone: phone(fd), document: document(fd), address: str(fd, "address", 300), delivery_fee_default: money(fd, "delivery_fee_default") })
      .eq("id", org.id);
    if (error) throw new Error(error.message);
    revalidatePath("/app", "layout");
  });
}

export async function saveDriver(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const supabase = await createClient();
    const id = str(fd, "id");
    const row = { name: reqStr(fd, "name", 120), phone: phone(fd), vehicle: str(fd, "vehicle", 60) };
    if (id) await supabase.from("drivers").update({ ...row, active: bool(fd, "active") }).eq("id", id);
    else await supabase.from("drivers").insert({ ...row, org_id: org.id });
    revalidatePath("/app/configuracoes");
  });
}

export async function inviteMember(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await requireAdmin();
    const supabase = await createClient();
    const email = reqEmail(fd);
    const role = (str(fd, "role") ?? "staff") as "admin" | "staff";
    if (role !== "admin" && role !== "staff") throw new FieldError("Papel inválido.");

    // Se a pessoa já tem conta, entra direto; senão o convite fica pendente até o cadastro.
    const { data: profile } = await supabase.rpc("find_user_by_email", { p_org: org.id, p_email: email });
    if (profile) {
      const { error } = await supabase.rpc("add_member", { p_org: org.id, p_user: profile, p_role: role });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("invitations").upsert({ org_id: org.id, email, role }, { onConflict: "org_id,email" });
      if (error) throw new Error(error.message);
    }
    revalidatePath("/app/configuracoes");
  });
}

export async function cancelInvite(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    await requireAdmin();
    const supabase = await createClient();
    await supabase.from("invitations").delete().eq("id", reqStr(fd, "id"));
    revalidatePath("/app/configuracoes");
  });
}

export async function updateMemberRole(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await requireAdmin();
    const supabase = await createClient();
    const newRole = reqStr(fd, "role");
    if (!["admin", "staff"].includes(newRole)) throw new FieldError("Papel inválido.");
    await supabase.from("memberships").update({ role: newRole }).eq("org_id", org.id).eq("user_id", uuid(fd, "user_id"));
    revalidatePath("/app/configuracoes");
  });
}

export async function removeMember(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await requireAdmin();
    const supabase = await createClient();
    await supabase.from("memberships").delete().eq("org_id", org.id).eq("user_id", uuid(fd, "user_id"));
    revalidatePath("/app/configuracoes");
  });
}

export async function saveCategory(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const supabase = await createClient();
    const id = str(fd, "id");
    if (id && fd.get("delete")) await supabase.from("supply_categories").delete().eq("id", id);
    else await supabase.from("supply_categories").insert({ org_id: org.id, name: reqStr(fd, "name") });
    revalidatePath("/app/configuracoes");
  });
}

export type StorefrontState = { error?: string; ok?: boolean };

export async function updateStorefront(_: StorefrontState, fd: FormData): Promise<StorefrontState> {
  let ctx;
  try {
    ctx = await requireAdmin();
  } catch {
    return { error: "Somente administradores podem alterar a vitrine." };
  }
  const slug = (str(fd, "slug") ?? "").toLowerCase();
  if (!isValidSlug(slug)) return { error: "O endereço deve ter de 3 a 40 letras minúsculas, números ou hífen (sem começar ou terminar com hífen)." };
  // Só aceita imagens enviadas para a pasta desta floricultura no Storage (evita links externos/rastreadores)
  const storePrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/store/${ctx.org.id}/`;
  const clean = (u: string | null) => (u && u.startsWith(storePrefix) && !u.includes("..") && u.length < 500 ? u : null);
  const json = (k: string) => {
    try {
      return JSON.parse(String(fd.get(k) ?? "null"));
    } catch {
      return null;
    }
  };
  const hours = parseHours(json("business_hours"));
  if (hours) {
    const err = hoursError(hours);
    if (err) return { error: err };
  }
  const regions = parseRegions(json("delivery_regions"));
  let whatsapp: string, insta: string | null;
  try {
    whatsapp = reqPhone(fd, "whatsapp");
    insta = instagram(fd);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      storefront_enabled: bool(fd, "storefront_enabled"),
      slug,
      tagline: str(fd, "tagline", 120),
      store_description: str(fd, "store_description"),
      whatsapp,
      instagram: insta,
      business_hours: hours,
      opening_hours: hours ? summarizeHours(hours) : null,
      delivery_regions: regions,
      delivery_area: regions.length ? summarizeRegions(regions) : null,
      logo_url: clean(str(fd, "logo_url")),
      cover_url: clean(str(fd, "cover_url")),
    })
    .eq("id", ctx.org.id);
  if (error) return { error: error.code === "23505" ? "Esse endereço já está em uso por outra floricultura." : "Não foi possível salvar." };
  revalidatePath("/app", "layout");
  revalidatePath(`/loja/${ctx.org.slug}`, "layout");
  revalidatePath(`/loja/${slug}`, "layout");
  return { ok: true };
}

export type BuilderState = { error?: string; ok?: boolean };

/** Configuração do montador de buquê (só administradores). Valores passam por parseConfig no servidor. */
export async function updateBuilderConfig(_: BuilderState, fd: FormData): Promise<BuilderState> {
  let ctx;
  try {
    ctx = await requireAdmin();
  } catch {
    return { error: "Somente administradores podem alterar o montador." };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("config") ?? "{}"));
  } catch {
    return { error: "Dados inválidos." };
  }
  const cfg = parseConfig(raw);
  const supabase = await createClient();
  const { error } = await supabase.from("organizations").update({ builder_config: cfg }).eq("id", ctx.org.id);
  if (error) return { error: "Não foi possível salvar." };
  revalidatePath("/app/configuracoes");
  revalidatePath(`/loja/${ctx.org.slug}`, "layout");
  return { ok: true };
}
