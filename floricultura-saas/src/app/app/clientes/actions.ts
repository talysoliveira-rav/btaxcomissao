"use server";
import { run, type ActionResult } from "@/lib/action";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org";
import { FieldError, cep, document, email, isoDate, phone, reqStr, str, uuid } from "@/lib/form";

const customerRow = (fd: FormData) => ({
  name: reqStr(fd, "name", 120),
  phone: phone(fd),
  email: email(fd),
  document: document(fd),
  notes: str(fd, "notes"),
});

export async function createCustomer(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const supabase = await createClient();
    const { data, error } = await supabase.from("customers").insert({ ...customerRow(fd), org_id: org.id }).select("id").single();
    if (error) throw new Error(error.message);
    // "Salvar e cadastrar outro": fica na lista com o formulário limpo
    if (fd.get("next") === "outro") {
      revalidatePath("/app/clientes");
      return;
    }
    redirect(`/app/clientes/${data.id}`);
  });
}

export async function updateCustomer(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    const id = uuid(fd, "id");
    const { error } = await supabase.from("customers").update(customerRow(fd)).eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath(`/app/clientes/${id}`);
  });
}

export async function deleteCustomer(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    await supabase.from("customers").delete().eq("id", uuid(fd, "id"));
    redirect("/app/clientes");
  });
}

export async function addAddress(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const customer_id = uuid(fd, "customer_id");
    const supabase = await createClient();
    const { error } = await supabase.from("customer_addresses").insert({
      org_id: org.id,
      customer_id,
      label: str(fd, "label"),
      street: reqStr(fd, "street"),
      number: str(fd, "number"),
      complement: str(fd, "complement"),
      neighborhood: str(fd, "neighborhood"),
      city: str(fd, "city"),
      state: str(fd, "state", 2)?.toUpperCase() ?? null,
      zip: cep(fd),
      reference: str(fd, "reference"),
    });
    if (error) throw new Error(error.message);
    revalidatePath(`/app/clientes/${customer_id}`);
  });
}

export async function removeAddress(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    await supabase.from("customer_addresses").delete().eq("id", uuid(fd, "id"));
    revalidatePath(`/app/clientes/${uuid(fd, "customer_id")}`);
  });
}

export async function addSpecialDate(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const { org } = await getOrgContext();
    const customer_id = uuid(fd, "customer_id");
    const date = isoDate(fd, "date");
    if (!date) throw new FieldError("Informe a data.");
    const [, m, d] = date.split("-").map(Number); // input type=date; o ano é ignorado
    const supabase = await createClient();
    const { error } = await supabase.from("special_dates").insert({
      org_id: org.id,
      customer_id,
      title: reqStr(fd, "title"),
      person_name: str(fd, "person_name"),
      month: m,
      day: d,
      notes: str(fd, "notes"),
    });
    if (error) throw new Error(error.message);
    revalidatePath(`/app/clientes/${customer_id}`);
  });
}

export async function removeSpecialDate(fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const supabase = await createClient();
    await supabase.from("special_dates").delete().eq("id", uuid(fd, "id"));
    revalidatePath(`/app/clientes/${uuid(fd, "customer_id")}`);
  });
}
