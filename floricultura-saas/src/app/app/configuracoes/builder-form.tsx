"use client";
import { useActionState, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { toast } from "@/components/toast";
import { parseMoney } from "@/lib/validation";
import type { Addon, BuilderConfig, Swatch } from "@/lib/bouquet";
import { updateBuilderConfig, type BuilderState } from "./actions";

const newId = () => Math.random().toString(36).slice(2, 8);

/** Configuração do montador de buquê da vitrine. */
export function BuilderForm({ initial, slug, storefront }: { initial: BuilderConfig; slug: string | null; storefront: boolean }) {
  const [state, action] = useActionState<BuilderState, FormData>(updateBuilderConfig, {});
  const [cfg, setCfg] = useState<BuilderConfig>(initial);
  const set = <K extends keyof BuilderConfig>(k: K, v: BuilderConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  useEffect(() => {
    if (state.ok) toast.success("Montador salvo");
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="config" value={JSON.stringify(cfg)} />
      <label className="flex min-h-11 items-center gap-3 rounded-xl border border-stone-200 bg-white/70 px-3 text-sm font-medium text-stone-800">
        <input type="checkbox" checked={cfg.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-5 w-5 accent-brand-600" />
        Mostrar “Monte seu buquê” na vitrine
      </label>
      {cfg.enabled && !storefront && <p className="text-xs text-amber-700">Ative a vitrine online para o montador aparecer.</p>}
      {cfg.enabled && storefront && slug && (
        <p className="text-xs text-stone-500">Endereço: <a href={`/loja/${slug}/montar`} target="_blank" className="font-medium text-brand-700 underline">/loja/{slug}/montar</a></p>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Montagem e embrulho (R$)"><Input mask="money" value={String(cfg.assembly_fee).replace(".", ",")} onChange={(e) => set("assembly_fee", parseMoney(e.target.value) ?? 0)} /></Field>
        <Field label="Mínimo de flores"><Input type="number" min={1} max={100} value={cfg.min_flowers} onChange={(e) => set("min_flowers", Number(e.target.value) || 1)} /></Field>
        <Field label="Máximo de flores"><Input type="number" min={1} max={120} value={cfg.max_flowers} onChange={(e) => set("max_flowers", Number(e.target.value) || 1)} /></Field>
        <Field label="Desconto Flor do dia (%)" hint="Só nas hastes de lotes que vencem hoje ou amanhã.">
          <Input type="number" min={0} max={90} value={cfg.day_discount_pct} onChange={(e) => set("day_discount_pct", Number(e.target.value) || 0)} />
        </Field>
      </div>

      <SwatchList title="Cores de papel" items={cfg.papers} onChange={(v) => set("papers", v)} />
      <SwatchList title="Cores de laço" items={cfg.ribbons} onChange={(v) => set("ribbons", v)} />

      <div>
        <p className="mb-2 text-xs font-medium text-stone-600">Acompanhamentos</p>
        <ul className="space-y-2">
          {cfg.addons.map((a, i) => (
            <li key={a.id} className="flex gap-2">
              <Input value={a.label} maxLength={60} aria-label="Nome do acompanhamento" onChange={(e) => set("addons", cfg.addons.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <Input mask="money" className="!w-32" aria-label="Preço" value={String(a.price).replace(".", ",")} onChange={(e) => set("addons", cfg.addons.map((x, j) => (j === i ? { ...x, price: parseMoney(e.target.value) ?? 0 } : x)))} />
              <button type="button" aria-label={`Remover ${a.label}`} onClick={() => set("addons", cfg.addons.filter((_, j) => j !== i))} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        {cfg.addons.length < 12 && (
          <button type="button" onClick={() => set("addons", [...cfg.addons, { id: newId(), label: "", price: 0 } as Addon])} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"><Plus className="h-4 w-4" /> Adicionar acompanhamento</button>
        )}
      </div>

      <SubmitButton>Salvar montador</SubmitButton>
    </form>
  );
}

function SwatchList({ title, items, onChange }: { title: string; items: Swatch[]; onChange: (v: Swatch[]) => void }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-stone-600">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {items.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-white py-1 pl-1 pr-1.5">
            <input type="color" value={s.color} aria-label={`Cor de ${s.label}`} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)))} className="h-8 w-8 cursor-pointer rounded-full border-0 bg-transparent p-0" />
            <input value={s.label} maxLength={40} aria-label="Nome" onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="w-28 bg-transparent text-sm outline-none" />
            <button type="button" aria-label={`Remover ${s.label}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="grid h-8 w-8 place-items-center rounded-full text-stone-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
          </li>
        ))}
        {items.length < 12 && (
          <li><button type="button" onClick={() => onChange([...items, { id: newId(), label: "Nova cor", color: "#f3c9d3" }])} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed border-stone-300 px-3 text-sm text-stone-600"><Plus className="h-4 w-4" /> Cor</button></li>
        )}
      </ul>
    </div>
  );
}
