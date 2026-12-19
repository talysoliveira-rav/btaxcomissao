"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Minus, Plus, Redo2, RotateCcw, Sparkles, Undo2, X } from "lucide-react";
import { BouquetPreview } from "@/components/bouquet-preview";
import { MaskedInput } from "@/components/masked-input";
import { canAdd, estimate, expandOrder, presets, SHAPES, validate, type BuilderItem, type Selection, type Shape } from "@/lib/bouquet";
import { defaultPhotos } from "@/lib/montador-assets";
import { isValidPhone } from "@/lib/validation";
import type { BuilderData } from "@/lib/storefront";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
type Snap = { sel: Selection; order: string[] };
type Tab = "flores" | "embrulho" | "acabamento";

const todaySP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export function Builder({ data, baseUrl }: { data: BuilderData; baseUrl: string }) {
  const { store, config, items } = data;
  const [snap, setSnap] = useState<Snap>({ sel: {}, order: [] });
  const [past, setPast] = useState<Snap[]>([]);
  const [future, setFuture] = useState<Snap[]>([]);
  const [shape, setShape] = useState<Shape>("classico");
  const [paper, setPaper] = useState(config.papers[0]?.id ?? null);
  const [ribbon, setRibbon] = useState(config.ribbons[0]?.id ?? null);
  const [addons, setAddons] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>("flores");
  const [picked, setPicked] = useState<{ index: number; id: string } | null>(null);
  const [review, setReview] = useState(false);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const stems = expandOrder(snap.order, snap.sel);
  const flowers = items.filter((i) => i.kind === "flor");
  const greens = items.filter((i) => i.kind === "folhagem");
  const est = estimate(items, snap.sel, config);
  const problem = validate(items, snap.sel, config);
  const paperColor = config.papers.find((p) => p.id === paper)?.color;
  const ribbonColor = config.ribbons.find((r) => r.id === ribbon)?.color;
  const previewItems = items.map((i) => ({ id: i.id, name: i.name, kind: i.kind, photos: i.photos.length ? i.photos : defaultPhotos(i.name) }));

  function commit(next: Snap) {
    setPast((p) => [...p.slice(-40), snap]);
    setFuture([]);
    setSnap(next);
  }
  function add(it: BuilderItem) {
    if (!canAdd(it, snap.sel, items, config.max_flowers)) return;
    commit({ sel: { ...snap.sel, [it.id]: (snap.sel[it.id] ?? 0) + 1 }, order: [...stems, it.id] });
  }
  function removeOne(id: string, stemIndex?: number) {
    const q = snap.sel[id] ?? 0;
    if (!q) return;
    const order = [...stems];
    const at = stemIndex != null && order[stemIndex] === id ? stemIndex : order.lastIndexOf(id);
    if (at >= 0) order.splice(at, 1);
    const sel = { ...snap.sel, [id]: q - 1 };
    if (!sel[id]) delete sel[id];
    commit({ sel, order });
  }
  function swap(stemIndex: number, from: string, to: BuilderItem) {
    if ((snap.sel[to.id] ?? 0) >= to.available) return;
    const order = [...stems];
    order[stemIndex] = to.id;
    const sel = { ...snap.sel, [to.id]: (snap.sel[to.id] ?? 0) + 1, [from]: (snap.sel[from] ?? 0) - 1 };
    if (!sel[from]) delete sel[from];
    commit({ sel, order });
    setPicked(null);
  }
  const undo = () => { const prev = past[past.length - 1]; if (!prev) return; setFuture((f) => [snap, ...f]); setPast((p) => p.slice(0, -1)); setSnap(prev); };
  const redo = () => { const next = future[0]; if (!next) return; setPast((p) => [...p, snap]); setFuture((f) => f.slice(1)); setSnap(next); };

  // a barra de passos (flores) conta só hastes de flor
  const flowerCount = est.flowers;

  return (
    <div className="mx-auto min-h-dvh max-w-6xl pb-28 lg:grid lg:grid-cols-[1fr_26rem] lg:gap-8 lg:px-6 lg:pb-10">
      {/* prévia: fixa no topo no celular, coluna à esquerda no computador */}
      <div className="sticky top-0 z-20 border-b border-white/70 bg-[var(--page-bg)]/95 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:pt-6">
        <div className="flex items-center gap-2 px-3 pt-2 lg:px-0">
          <Link href={`/loja/${store.slug}`} className="grid h-11 w-11 place-items-center rounded-full text-stone-600 hover:bg-white" aria-label="Voltar para a vitrine"><ArrowLeft className="h-5 w-5" /></Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-stone-900">Monte seu buquê</p>
            <p className="truncate text-xs text-stone-500">{store.name}</p>
          </div>
          <div className="ml-auto flex gap-1">
            <IconBtn label="Desfazer" onClick={undo} disabled={!past.length}><Undo2 className="h-4 w-4" /></IconBtn>
            <IconBtn label="Refazer" onClick={redo} disabled={!future.length}><Redo2 className="h-4 w-4" /></IconBtn>
            <IconBtn label="Começar de novo" onClick={() => commit({ sel: {}, order: [] })} disabled={!stems.length}><RotateCcw className="h-4 w-4" /></IconBtn>
          </div>
        </div>
        <div className="mx-auto w-[min(62vw,19rem)] lg:w-full lg:max-w-md">
          <BouquetPreview
            order={stems}
            items={previewItems}
            shape={shape}
            paperColor={paperColor}
            ribbonColor={ribbonColor}
            selected={picked?.index ?? null}
            onStemClick={(index, id) => setPicked({ index, id })}
          />
        </div>
        <div className="flex justify-center gap-2 pb-2" role="radiogroup" aria-label="Formato do buquê">
          {SHAPES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={shape === s.id} onClick={() => setShape(s.id)} className={`min-h-11 rounded-full px-4 text-sm font-medium transition ${shape === s.id ? "btn-primary" : "bg-white/80 text-stone-700 ring-1 ring-stone-200"}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* escolhas */}
      <div className="px-3 lg:px-0 lg:pt-6">
        <div className="mt-3 flex gap-1 rounded-2xl bg-white/80 p-1 ring-1 ring-stone-200" role="tablist">
          {([["flores", "Flores"], ["embrulho", "Embrulho"], ["acabamento", "Acabamento"]] as [Tab, string][]).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-11 flex-1 rounded-xl text-sm font-medium transition ${tab === id ? "bg-brand-600 text-[#fff] shadow" : "text-stone-600 hover:text-stone-900"}`}>{label}</button>
          ))}
        </div>

        {tab === "flores" && (
          <div className="mt-4 space-y-5">
            {stems.length === 0 && presets(items).length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Começar por um modelo</p>
                <div className="flex flex-wrap gap-2">
                  {presets(items).map((p) => (
                    <button key={p.id} type="button" onClick={() => commit({ sel: p.sel, order: expandOrder([], p.sel) })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-200 hover:ring-brand-300">
                      <Sparkles className="h-4 w-4 text-brand-600" aria-hidden /> {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <ItemList title="Flores" items={flowers} sel={snap.sel} pct={config.day_discount_pct} onAdd={add} onRemove={(id) => removeOne(id)} canAdd={(it) => canAdd(it, snap.sel, items, config.max_flowers)} />
            {greens.length > 0 && <ItemList title="Folhagens" items={greens} sel={snap.sel} pct={config.day_discount_pct} onAdd={add} onRemove={(id) => removeOne(id)} canAdd={(it) => canAdd(it, snap.sel, items, config.max_flowers)} />}
            <p className="text-xs text-stone-500">De {config.min_flowers} a {config.max_flowers} flores. Toque numa flor do buquê para trocar ou remover.</p>
          </div>
        )}

        {tab === "embrulho" && (
          <div className="mt-4 space-y-5">
            <Swatches title="Papel" list={config.papers} value={paper} onChange={setPaper} />
            <Swatches title="Laço" list={config.ribbons} value={ribbon} onChange={setRibbon} />
          </div>
        )}

        {tab === "acabamento" && (
          <div className="mt-4 space-y-2">
            {config.addons.length === 0 && <p className="text-sm text-stone-500">Esta loja não tem acompanhamentos no momento.</p>}
            {config.addons.map((a) => (
              <label key={a.id} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 ring-1 ring-stone-200 has-[:checked]:ring-brand-400">
                <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={addons.includes(a.id)} onChange={(e) => setAddons((x) => (e.target.checked ? [...x, a.id] : x.filter((y) => y !== a.id)))} />
                <span className="flex-1 text-sm font-medium text-stone-800">{a.label}</span>
                <span className="text-sm text-stone-600">+ {brl(a.price)}</span>
              </label>
            ))}
            <p className="pt-2 text-xs text-stone-500">Montagem e embrulho: {brl(config.assembly_fee)}</p>
          </div>
        )}
      </div>

      {/* barra inferior */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/70 bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur lg:static lg:col-start-2 lg:mt-4 lg:rounded-2xl lg:border lg:border-stone-200">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0">
            <p className="text-xs text-stone-500">{flowerCount} {flowerCount === 1 ? "flor" : "flores"}{est.discount > 0 ? ` · Flor do dia −${brl(est.discount)}` : ""}</p>
            <p className="text-lg font-semibold tabular-nums text-stone-900">{brl(estimate(items, snap.sel, config, { addons }).total)}<span className="ml-1 text-xs font-normal text-stone-500">estimado</span></p>
          </div>
          <button type="button" disabled={!!problem} onClick={() => setReview(true)} className="btn-primary ml-auto min-h-12 rounded-xl px-6 text-sm font-semibold disabled:opacity-50">
            Revisar pedido
          </button>
        </div>
        {problem && stems.length > 0 && <p className="mx-auto mt-1 max-w-6xl text-xs text-amber-700">{problem}</p>}
      </div>

      {/* tocar numa flor do buquê: trocar ou remover */}
      <Sheet open={!!picked} onClose={() => setPicked(null)} title={picked ? byId.get(picked.id)?.name ?? "" : ""}>
        {picked && (
          <>
            <button type="button" onClick={() => { removeOne(picked.id, picked.index); setPicked(null); }} className="mb-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-50 text-sm font-medium text-red-700">
              <Minus className="h-4 w-4" /> Remover esta haste
            </button>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Trocar por</p>
            <div className="grid grid-cols-3 gap-2">
              {items.filter((i) => i.id !== picked.id && i.kind === byId.get(picked.id)?.kind && (snap.sel[i.id] ?? 0) < i.available).map((i) => (
                <button key={i.id} type="button" onClick={() => swap(picked.index, picked.id, i)} className="flex min-h-24 flex-col items-center gap-1 rounded-xl bg-white p-2 text-xs ring-1 ring-stone-200 hover:ring-brand-300">
                  <Thumb item={i} />
                  <span className="line-clamp-2 text-center text-stone-700">{i.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </Sheet>

      {review && (
        <Review
          data={data}
          baseUrl={baseUrl}
          sel={snap.sel}
          order={stems}
          shape={shape}
          paper={config.papers.find((p) => p.id === paper) ?? null}
          ribbon={config.ribbons.find((r) => r.id === ribbon) ?? null}
          addons={addons}
          onClose={() => setReview(false)}
        />
      )}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid h-11 w-11 place-items-center rounded-full text-stone-600 transition hover:bg-white disabled:opacity-30">
      {children}
    </button>
  );
}

function Thumb({ item }: { item: BuilderItem }) {
  const src = (item.photos.length ? item.photos : defaultPhotos(item.name))[0];
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" decoding="async" width={56} height={56} className="h-14 w-14 object-contain" />
  ) : (
    <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-stone-100 to-stone-300 text-sm font-semibold text-stone-500" aria-hidden>{item.name.slice(0, 1)}</span>
  );
}

function ItemList({ title, items, sel, pct, onAdd, onRemove, canAdd }: { title: string; items: BuilderItem[]; sel: Selection; pct: number; onAdd: (i: BuilderItem) => void; onRemove: (id: string) => void; canAdd: (i: BuilderItem) => boolean }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((it) => {
          const q = sel[it.id] ?? 0;
          const day = pct > 0 && it.day_qty > 0;
          return (
            <li key={it.id} className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-3 ring-1 ring-stone-200">
              <Thumb item={it} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-stone-900">{it.name}</p>
                <p className="text-xs text-stone-600">
                  {day ? (
                    <>
                      <span className="font-semibold text-brand-700">{brl(it.price * (1 - pct / 100))}</span> <s className="text-stone-400">{brl(it.price)}</s> / haste
                    </>
                  ) : (
                    <>{brl(it.price)} / haste</>
                  )}
                </p>
                {day && <span className="mt-0.5 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">Flor do dia −{Math.round(pct)}%</span>}
                {!day && it.available <= 5 && <span className="mt-0.5 inline-block text-[11px] text-amber-700">Últimas {it.available} hastes</span>}
              </div>
              <div className="flex items-center gap-1">
                <button type="button" aria-label={`Tirar uma ${it.name}`} disabled={!q} onClick={() => onRemove(it.id)} className="grid h-11 w-11 place-items-center rounded-full bg-stone-100 text-stone-700 disabled:opacity-30"><Minus className="h-4 w-4" /></button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{q}</span>
                <button type="button" aria-label={`Adicionar uma ${it.name}`} disabled={!canAdd(it)} onClick={() => onAdd(it)} className="grid h-11 w-11 place-items-center rounded-full bg-brand-600 text-[#fff] disabled:opacity-30"><Plus className="h-4 w-4" /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Swatches({ title, list, value, onChange }: { title: string; list: { id: string; label: string; color: string }[]; value: string | null; onChange: (v: string) => void }) {
  if (!list.length) return null;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={title}>
        {list.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={value === s.id} onClick={() => onChange(s.id)} className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm ring-1 transition ${value === s.id ? "ring-2 ring-brand-500" : "ring-stone-200"}`}>
            <span className="h-8 w-8 rounded-full ring-1 ring-black/10" style={{ backgroundColor: s.color }} aria-hidden />
            {s.label}
            {value === s.id && <Check className="h-4 w-4 text-brand-600" aria-hidden />}
          </button>
        ))}
      </div>
    </div>
  );
}

function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/30 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[var(--page-bg)] p-4 sm:rounded-3xl">
            <div className="mb-3 flex items-center">
              <h2 className="font-semibold text-stone-900">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Fechar" className="ml-auto grid h-11 w-11 place-items-center rounded-full text-stone-500 hover:bg-white"><X className="h-5 w-5" /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function regionLabels(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r) => (r && typeof r === "object" && "label" in r ? String((r as { label: unknown }).label) : "")).filter(Boolean).slice(0, 60);
}

function Review({ data, baseUrl, sel, order, shape, paper, ribbon, addons, onClose }: {
  data: BuilderData; baseUrl: string; sel: Selection; order: string[]; shape: Shape;
  paper: { id: string; label: string } | null; ribbon: { id: string; label: string } | null; addons: string[]; onClose: () => void;
}) {
  const { store, config, items } = data;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(todaySP());
  const [mode, setMode] = useState<"retirada" | "entrega">("retirada");
  const regions = regionLabels(store.delivery_regions);
  const [region, setRegion] = useState(regions[0] ?? "");
  const [address, setAddress] = useState("");
  const [card, setCard] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const est = estimate(items, sel, config, { addons, deliveryFee: mode === "entrega" ? Number(store.delivery_fee) || 0 : 0 });
  const ready = name.trim().length >= 2 && isValidPhone(phone) && date >= todaySP() && (mode === "retirada" || address.trim().length >= 5);

  async function send() {
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/bouquet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: store.slug,
          items: Object.entries(sel).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty })),
          layout: order, shape, paper: paper?.label ?? null, ribbon: ribbon?.label ?? null, addons,
          name, phone, fulfillment: mode, date, region: mode === "entrega" ? region : "", address: mode === "entrega" ? address : "", card,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.code) throw new Error(out.error || "Não foi possível enviar agora. Tente de novo.");
      const link = `${baseUrl}/b/${out.code}`;
      const lines = items.filter((i) => sel[i.id]).map((i) => `• ${sel[i.id]} ${i.name}`);
      const extras = config.addons.filter((a) => addons.includes(a.id)).map((a) => a.label);
      const msg = [
        `Olá, ${store.name}! Montei um buquê na vitrine:`,
        ...lines,
        `Formato: ${SHAPES.find((s) => s.id === shape)?.label}${paper ? ` · papel ${paper.label}` : ""}${ribbon ? ` · laço ${ribbon.label}` : ""}`,
        extras.length ? `Acompanhamentos: ${extras.join(", ")}` : "",
        `${mode === "entrega" ? "Entrega" : "Retirada"} em ${date.split("-").reverse().join("/")}${mode === "entrega" && region ? ` (${region})` : ""}`,
        `Valor estimado: ${brl(Number(out.total))} (a confirmar pela loja)`,
        `Ver o buquê: ${link}`,
        `Meu nome: ${name}`,
      ].filter(Boolean).join("\n");
      const digits = (store.whatsapp ?? "").replace(/\D/g, "");
      window.location.href = `https://wa.me/${digits.length <= 11 ? "55" + digits : digits}?text=${encodeURIComponent(msg)}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar agora.");
      setSending(false);
    }
  }

  const field = "w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100";
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--page-bg)]" role="dialog" aria-modal="true" aria-label="Revisar pedido">
      <div className="mx-auto max-w-lg px-4 pb-10 pt-3">
        <div className="mb-2 flex items-center">
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full text-stone-600 hover:bg-white" aria-label="Voltar ao buquê"><ArrowLeft className="h-5 w-5" /></button>
          <h2 className="font-semibold text-stone-900">Revisar pedido</h2>
        </div>
        <div className="mx-auto w-48"><BouquetPreview order={order} items={items.map((i) => ({ id: i.id, name: i.name, kind: i.kind, photos: i.photos.length ? i.photos : defaultPhotos(i.name) }))} shape={shape} paperColor={config.papers.find((p) => p.id === paper?.id)?.color} ribbonColor={config.ribbons.find((r) => r.id === ribbon?.id)?.color} /></div>

        <div className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-stone-700">Seu nome<input className={`mt-1 ${field}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" /></label>
          <label className="block text-sm font-medium text-stone-700">Seu WhatsApp<MaskedInput mask="phone" className={`mt-1 ${field}`} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          <label className="block text-sm font-medium text-stone-700">Data<input type="date" className={`mt-1 ${field}`} value={date} min={todaySP()} onChange={(e) => setDate(e.target.value)} /></label>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Retirada ou entrega">
            {(["retirada", "entrega"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`min-h-12 rounded-xl text-sm font-medium ring-1 ${mode === m ? "bg-brand-600 text-[#fff] ring-brand-600" : "bg-white text-stone-700 ring-stone-200"}`}>
                {m === "retirada" ? "Retirar na loja" : `Entrega${Number(store.delivery_fee) > 0 ? ` (+ ${brl(Number(store.delivery_fee))})` : ""}`}
              </button>
            ))}
          </div>
          {mode === "entrega" && (
            <>
              {regions.length > 0 && (
                <label className="block text-sm font-medium text-stone-700">Região<select className={`mt-1 ${field}`} value={region} onChange={(e) => setRegion(e.target.value)}>{regions.map((r) => <option key={r}>{r}</option>)}</select></label>
              )}
              <label className="block text-sm font-medium text-stone-700">Endereço de entrega<input className={`mt-1 ${field}`} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} autoComplete="street-address" placeholder="Rua, número, bairro" /></label>
            </>
          )}
          <label className="block text-sm font-medium text-stone-700">Mensagem do cartão (opcional)<textarea className={`mt-1 ${field}`} rows={3} value={card} onChange={(e) => setCard(e.target.value)} maxLength={400} /></label>
        </div>

        <dl className="mt-5 space-y-1.5 rounded-2xl bg-white p-4 text-sm ring-1 ring-stone-200">
          <Row k="Flores e folhagens" v={brl(est.gross)} />
          {est.discount > 0 && <Row k="Flor do dia" v={`− ${brl(est.discount)}`} tone="text-brand-700" />}
          {est.addons > 0 && <Row k="Acompanhamentos" v={brl(est.addons)} />}
          <Row k="Montagem e embrulho" v={brl(est.fee)} />
          {est.delivery > 0 && <Row k="Entrega" v={brl(est.delivery)} />}
          <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-semibold"><dt>Valor estimado</dt><dd className="tabular-nums">{brl(est.total)}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-stone-500">O valor é estimado e depende da confirmação da loja pelo WhatsApp, conforme as flores disponíveis no dia.</p>
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="button" disabled={!ready || sending} onClick={send} className="btn-primary mt-4 min-h-12 w-full rounded-xl text-[15px] font-semibold disabled:opacity-50">
          {sending ? "Enviando…" : "Pedir pelo WhatsApp"}
        </button>
      </div>
    </div>
  );
}

function Row({ k, v, tone = "" }: { k: string; v: string; tone?: string }) {
  return <div className={`flex justify-between ${tone}`}><dt className="text-stone-600">{k}</dt><dd className="tabular-nums">{v}</dd></div>;
}
