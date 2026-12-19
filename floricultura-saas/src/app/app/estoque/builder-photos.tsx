"use client";
import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { extFor, randomName, resizeImage } from "@/lib/images";
import { toast } from "@/components/toast";
import { saveSupplyPhoto } from "./actions";

const LABELS = ["De frente", "Virada à esquerda", "Virada à direita"];

/**
 * Fotos recortadas (fundo transparente) que o montador usa. 1024×1024, só a cabeça da flor.
 * Mantém a transparência: WebP, ou PNG quando o navegador não gera WebP.
 */
export function BuilderPhotos({ orgId, supplyId, photos }: { orgId: string; supplyId: string; photos: (string | null)[] }) {
  const [urls, setUrls] = useState(photos);
  const [busy, setBusy] = useState<number | null>(null);
  const [, start] = useTransition();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  async function upload(v: number, file?: File) {
    if (!file) return;
    setBusy(v);
    try {
      const blob = await resizeImage(file, 1024, 0.9, "image/webp", { transparent: true });
      const path = `${orgId}/montador/${supplyId}-${v}-${randomName()}.${extFor(blob)}`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("store").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      const url = supabase.storage.from("store").getPublicUrl(path).data.publicUrl;
      const r = await saveSupplyPhoto(supplyId, v, url);
      if (r.error) throw new Error(r.error);
      setUrls((u) => u.map((x, i) => (i === v ? url : x)));
      toast.success("Foto salva");
    } catch {
      toast.error("Não foi possível enviar a foto.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((v) => (
          <figure key={v} className="relative">
            <button
              type="button"
              onClick={() => inputs.current[v]?.click()}
              className="checker grid aspect-square w-full place-items-center overflow-hidden rounded-xl border border-dashed border-stone-300 transition hover:border-brand-300"
              aria-label={`${urls[v] ? "Trocar" : "Enviar"} foto: ${LABELS[v]}`}
            >
              {urls[v] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls[v]!} alt="" className="h-full w-full object-contain" loading="lazy" />
              ) : (
                <span className="flex flex-col items-center gap-1 text-xs text-stone-500"><ImagePlus className="h-5 w-5" aria-hidden />{busy === v ? "Enviando…" : "Enviar"}</span>
              )}
            </button>
            <figcaption className="mt-1 text-center text-[11px] text-stone-500">{LABELS[v]}</figcaption>
            {urls[v] && (
              <button
                type="button"
                aria-label={`Remover foto ${LABELS[v]}`}
                onClick={() => start(async () => { await saveSupplyPhoto(supplyId, v, null); setUrls((u) => u.map((x, i) => (i === v ? null : x))); })}
                className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-red-600 shadow"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <input ref={(el) => { inputs.current[v] = el; }} type="file" accept="image/png,image/webp" hidden onChange={(e) => upload(v, e.target.files?.[0])} />
          </figure>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">PNG ou WebP com fundo transparente, 1024×1024, só a cabeça da flor, centralizada e na mesma escala nas três.</p>
    </div>
  );
}
