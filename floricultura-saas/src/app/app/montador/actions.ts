"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, type ActionResult } from "@/lib/action";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org";
import { FieldError } from "@/lib/form";

const id = z.string().uuid();
const value = z.coerce.number().min(0).max(100_000);

function dbError(msg: string): never {
  if (msg.includes("out_of_stock")) {
    const names = msg.split("out_of_stock:")[1]?.trim();
    throw new FieldError(`Estoque insuficiente${names ? ` de ${names}` : ""}. Ajuste o estoque ou recuse a solicitação.`);
  }
  if (msg.includes("already_decided")) throw new FieldError("Esta solicitação já foi respondida.");
  if (msg.includes("invalid_value")) throw new FieldError("Valor inválido: precisa cobrir pelo menos a taxa de entrega.");
  if (msg.includes("not_found")) throw new FieldError("Solicitação não encontrada.");
  throw new Error(msg);
}

/** Confirma: reconfere estoque e cria o pedido normal (tudo numa transação no banco). */
export async function confirmBouquet(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    await getOrgContext();
    const bid = id.parse(fd.get("id"));
    const raw = String(fd.get("value") ?? "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
    const v = raw ? value.parse(raw) : null;
    const supabase = await createClient();
    const { error } = await supabase.rpc("confirm_bouquet", { p_id: bid, p_value: v });
    if (error) dbError(error.message);
    revalidatePath("/app/montador");
    revalidatePath("/app/pedidos");
  });
}

export async function rejectBouquet(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const bid = id.parse(fd.get("id"));
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("bouquet_requests")
      .update({ status: "recusada", decided_at: new Date().toISOString() })
      .eq("id", bid).eq("org_id", org.id).eq("status", "nova")
      .select("id");
    if (error) throw error;
    if (!data?.length) throw new FieldError("Esta solicitação já foi respondida.");
    revalidatePath("/app/montador");
  });
}
