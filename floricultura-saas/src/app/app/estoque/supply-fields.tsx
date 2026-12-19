import { Field, Input, Select } from "@/components/ui";
import type { Supply } from "@/lib/types";

export const UNITS = ["un", "haste", "maço", "kg", "m", "pacote", "caixa"];

export function SupplyFields({ s, categories }: { s?: Supply; categories: { id: string; name: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Nome" className="col-span-2"><Input name="name" required maxLength={120} defaultValue={s?.name} placeholder="Rosa vermelha Carola" /></Field>
      <Field label="Categoria">
        <Select name="category_id" defaultValue={s?.category_id ?? ""}>
          <option value="">—</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Unidade">
        <Select name="unit" defaultValue={s?.unit ?? "un"}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
      </Field>
      <Field label="Custo unitário (R$)"><Input name="cost" mask="money" defaultValue={s?.cost ?? ""} /></Field>
      <Field label="Estoque mínimo"><Input name="min_quantity" mask="decimal" defaultValue={s?.min_quantity ?? ""} /></Field>
      <Field label="Validade média (dias)" hint="Calcula o vencimento dos lotes.">
        <Input name="shelf_life_days" type="number" inputMode="numeric" min={1} max={365} step={1} defaultValue={s?.shelf_life_days ?? ""} />
      </Field>
      <Field label="Vendido em múltiplos de" hint="Ex.: 20 se vem em maço de 20. Avulso = 1.">
        <Input name="purchase_multiple" mask="decimal" defaultValue={s?.purchase_multiple ?? 1} />
      </Field>
      <fieldset className="col-span-2 mt-1 grid grid-cols-2 gap-3 rounded-xl border border-brand-100 bg-brand-50/40 p-3">
        <legend className="px-1 text-xs font-semibold text-brand-700">Montador de buquê da vitrine</legend>
        <label className="col-span-2 flex min-h-11 items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" name="in_builder" defaultChecked={s?.in_builder ?? false} className="h-5 w-5 accent-brand-600" />
          Aparece no montador para o cliente escolher
        </label>
        <Field label="Tipo">
          <Select name="builder_kind" defaultValue={s?.builder_kind ?? "flor"}>
            <option value="flor">Flor</option>
            <option value="folhagem">Folhagem</option>
          </Select>
        </Field>
        <Field label="Preço de venda por haste (R$)" hint="O cliente vê este valor.">
          <Input name="sale_price" mask="money" defaultValue={s?.sale_price ?? ""} />
        </Field>
      </fieldset>
    </div>
  );
}
