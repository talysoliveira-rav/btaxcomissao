"use server";
import { run, type ActionResult } from "@/lib/action";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org";
import { FieldError, bool, decimal, isoDate, money, reqStr, str, uuid } from "@/lib/form";

function supplyRow(fd: FormData) {
  const shelf = str(fd, "shelf_life_days", 4);
  if (shelf && !/^\d{1,3}$/.test(shelf)) throw new FieldError("Validade deve ser um número inteiro de dias.");
  const category = str(fd, "category_id", 40);
  return {
    name: reqStr(fd, "name", 120),
    unit: str(fd, "unit", 12) ?? "un",
    category_id: category ? uuid(fd, "category_id") : null,
    min_quantity: decimal(fd, "min_quantity", 0, { min: 0, max: 1e6 }),
    cost: money(fd, "cost"),
    shelf_life_days: shelf ? Math.min(365, Number(shelf)) : null,
    purchase_multiple: Math.max(0.01, decimal(fd, "purchase_multiple", 1, { min: 0, max: 1e5 }) || 1),
    in_builder: bool(fd, "in_builder"),
    builder_kind: (() => {
      const k = str(fd, "builder_kind", 10);
      if (k && k !== "flor" && k !== "folhagem") throw new FieldError("Tipo inválido no montador.");
      return k;
    })(),
    sale_price: str(fd, "sale_price") ? money(fd, "sale_price") : null,
  };
}

export async function createSupply(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const supabase = await createClient();
    const { data, error } = await supabase.from("supplies").insert({ ...supplyRow(fd), org_id: org.id }).select("id").single();
    if (error) throw new Error(error.message);
    const initial = decimal(fd, "initial_quantity", 0, { min: 0, max: 1e6 });
    if (initial > 0) {
      await supabase.rpc("receive_supply", { p_supply: data.id, p_quantity: initial, p_unit_cost: money(fd, "cost"), p_supplier: null, p_expires_at: null });
    }
    revalidatePath("/app/estoque");
  });
}

export async function updateSupply(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    const { error } = await supabase.from("supplies").update({ ...supplyRow(fd), active: bool(fd, "active") }).eq("id", uuid(fd, "id"));
    if (error) throw new Error(error.message);
    revalidatePath("/app/estoque", "layout");
  });
}

export async function receiveSupply(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const id = uuid(fd, "supply_id");
    const supabase = await createClient();
    const { error } = await supabase.rpc("receive_supply", {
      p_supply: id,
      p_quantity: decimal(fd, "quantity", 0, { min: 0.001, max: 1e6 }),
      p_unit_cost: money(fd, "unit_cost"),
      p_supplier: str(fd, "supplier", 80),
      p_expires_at: isoDate(fd, "expires_at"),
    });
    if (error) throw new Error(error.message);
    revalidatePath("/app/estoque", "layout");
  });
}

/** Perda, saída avulsa ou ajuste de inventário. */
export async function adjustSupply(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const id = uuid(fd, "supply_id");
    const type = reqStr(fd, "type") as "perda" | "saida" | "ajuste";
    if (!["perda", "saida", "ajuste"].includes(type)) throw new FieldError("Tipo de movimentação inválido.");
    const supabase = await createClient();
    let quantity = decimal(fd, "quantity", 0, { min: 0, max: 1e6 });
    if (type === "ajuste") {
      // Ajuste informa a contagem real; registramos a diferença
      const { data } = await supabase.from("supplies").select("quantity").eq("id", id).single();
      quantity = quantity - Number(data?.quantity ?? 0);
      if (quantity === 0) return;
    } else {
      quantity = -Math.abs(quantity);
    }
    const { error } = await supabase.from("stock_movements").insert({ org_id: org.id, supply_id: id, type, quantity, reason: str(fd, "reason", 200) });
    if (error) throw new Error(error.message);
    revalidatePath("/app/estoque", "layout");
  });
}

export async function discardBatch(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("discard_batch", { p_batch: uuid(fd, "batch_id"), p_reason: "Lote vencido/descartado" });
    if (error) throw new Error(error.message);
    revalidatePath("/app", "layout");
  });
}

export async function deleteSupply(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    const { error } = await supabase.from("supplies").delete().eq("id", uuid(fd, "id"));
    if (error) {
      if (error.message.includes("foreign key")) throw new FieldError("Este insumo está em uma ficha técnica. Desative-o em vez de excluir.");
      throw new Error(error.message);
    }
    redirect("/app/estoque");
  });
}

/** Perda parcial de um lote específico (ex.: 5 de 20 hastes murcharam). */
export async function registerBatchLoss(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const batchId = uuid(fd, "batch_id");
    const supabase = await createClient();
    const { data: batch } = await supabase.from("supply_batches").select("supply_id, remaining").eq("id", batchId).single();
    if (!batch) throw new FieldError("Lote não encontrado.");
    const qty = Math.min(decimal(fd, "quantity", 0, { min: 0, max: 1e6 }), Number(batch.remaining));
    if (qty <= 0) return;
    const { error } = await supabase.from("stock_movements").insert({
      org_id: org.id,
      supply_id: batch.supply_id,
      batch_id: batchId,
      type: "perda",
      quantity: -qty,
      reason: str(fd, "reason", 200) ?? "Perda no lote",
    });
    if (error) throw new Error(error.message);
    revalidatePath("/app", "layout");
  });
}

/** Registra várias entradas de uma vez (depois de fazer as compras da lista). */
export async function receiveMany(items: { supply_id: string; quantity: number; unit_cost: number; supplier: string | null }[]): Promise<{ error?: string; count?: number }> {
  const supabase = await createClient();
  let count = 0;
  for (const it of items.slice(0, 200)) {
    const qty = Number(it.quantity);
    if (!it.supply_id || !(qty > 0)) continue;
    const { error } = await supabase.rpc("receive_supply", {
      p_supply: it.supply_id,
      p_quantity: qty,
      p_unit_cost: Math.max(0, Number(it.unit_cost) || 0),
      p_supplier: it.supplier?.trim() || null,
      p_expires_at: null, // usa a validade média do insumo
    });
    if (error) { console.error("[receiveMany]", error); return { error: `Parou no item ${count + 1}. Confira os valores e tente de novo.`, count }; }
    count++;
  }
  revalidatePath("/app", "layout");
  return { count };
}

/** Foto recortada do insumo para o montador (variação 0 = frente, 1 = esquerda, 2 = direita). */
export async function saveSupplyPhoto(supplyId: string, variant: number, url: string | null): Promise<{ error?: string }> {
  const { org } = await getOrgContext();
  if (!/^[0-9a-f-]{36}$/i.test(supplyId) || ![0, 1, 2].includes(variant)) return { error: "Dados inválidos." };
  const supabase = await createClient();
  if (url === null) {
    await supabase.from("supply_photos").delete().eq("supply_id", supplyId).eq("variant", variant).eq("org_id", org.id);
  } else {
    // só aceita arquivo enviado para a pasta desta floricultura
    const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/store/${org.id}/montador/`;
    if (!url.startsWith(prefix) || url.includes("..") || url.length > 500) return { error: "Foto inválida." };
    const { error } = await supabase.from("supply_photos").upsert({ org_id: org.id, supply_id: supplyId, variant, url }, { onConflict: "supply_id,variant" });
    if (error) return { error: "Não foi possível salvar a foto." };
  }
  revalidatePath(`/app/estoque/${supplyId}`);
  return {};
}
