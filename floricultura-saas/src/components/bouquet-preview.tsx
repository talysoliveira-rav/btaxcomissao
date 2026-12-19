/**
 * Desenho do buquê em camadas: papel de trás, folhagem, flores, papel da frente, laço.
 * Usa o mesmo motor (layoutBouquet) em qualquer tela, então o mesmo buquê sai igual no celular,
 * no painel e no link. Sem "use client": funciona em componente de servidor e de cliente.
 */
import { layoutBouquet, photoFor, type Shape, type Stem } from "@/lib/bouquet";
import { defaultPhotos, layer } from "@/lib/montador-assets";

export type PreviewItem = { id: string; name: string; kind: "flor" | "folhagem"; photos: string[] };

export function BouquetPreview({
  order,
  items,
  shape,
  paperColor,
  ribbonColor,
  className = "",
  onStemClick,
  selected,
}: {
  /** uma entrada por haste (ids), na ordem em que foi montado */
  order: string[];
  items: PreviewItem[];
  shape: Shape;
  paperColor?: string | null;
  ribbonColor?: string | null;
  className?: string;
  onStemClick?: (stemIndex: number, itemId: string) => void;
  selected?: number | null;
}) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const seq = order.map((id) => byId.get(id)).filter((x): x is PreviewItem => !!x);
  const stems = layoutBouquet(seq.map((i) => ({ id: i.id, kind: i.kind, name: i.name })), shape);
  const paper = paperColor ?? "#e9dccb";
  const ribbon = ribbonColor ?? "#e05a8a";
  const back = layer("papel-tras.webp");
  const front = layer("papel-frente.webp");
  const bow = layer("laco.webp");
  const stemsImg = layer("hastes.webp");
  // índice global de cada haste (para tocar e trocar)
  let flowerIndex = -1;

  return (
    <div className={`relative aspect-[4/5] w-full select-none overflow-hidden ${className}`} role="img" aria-label={seq.length ? `Buquê com ${seq.length} hastes` : "Buquê vazio"}>
      {/* hastes amarradas */}
      {stemsImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={stemsImg} alt="" className="absolute bottom-[2%] left-1/2 w-[22%] -translate-x-1/2" />
      ) : (
        <div className="absolute bottom-[3%] left-1/2 h-[30%] w-[14%] -translate-x-1/2 rounded-b-md bg-gradient-to-b from-[#6b8f5a] to-[#4a6b3c] opacity-80" />
      )}

      {/* papel de trás (foto neutra tingida, ou marcador) */}
      <Paper src={back} color={paper} variant="back" />

      {/* folhagem e flores */}
      <div className="absolute inset-x-[6%] top-[4%] h-[72%]">
        {stems.map((s, i) => {
          const it = byId.get(s.itemId);
          if (!it) return null;
          if (s.kind === "flor") flowerIndex++;
          const idx = i;
          return <StemHead key={i} stem={s} item={it} onClick={onStemClick ? () => onStemClick(idx, it.id) : undefined} active={selected === idx} />;
        })}
      </div>

      {/* papel da frente cobre a base das flores */}
      <Paper src={front} color={paper} variant="front" />

      {/* laço */}
      {seq.length > 0 &&
        (bow ? (
          <span className="absolute bottom-[19%] left-1/2 w-[20%] -translate-x-1/2" style={{ backgroundColor: ribbon, WebkitMaskImage: `url(${bow})`, maskImage: `url(${bow})`, WebkitMaskSize: "contain", maskSize: "contain", aspectRatio: "1" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bow} alt="" className="h-full w-full mix-blend-multiply" />
          </span>
        ) : (
          <span className="absolute bottom-[20%] left-1/2 h-[4%] w-[18%] -translate-x-1/2 rounded-full shadow-sm" style={{ backgroundColor: ribbon }} />
        ))}
      {seq.length === 0 && (
        <p className="absolute inset-x-0 top-[36%] px-6 text-center text-sm text-stone-500">Escolha as flores abaixo para começar seu buquê</p>
      )}
      <span className="sr-only">{flowerIndex + 1} flores</span>
    </div>
  );
}

function Paper({ src, color, variant }: { src: string | null; color: string; variant: "back" | "front" }) {
  const box =
    variant === "back"
      ? "absolute inset-x-[4%] top-[18%] h-[66%]"
      : "absolute inset-x-[14%] bottom-[8%] h-[38%]";
  if (src) {
    // foto neutra do papel tingida pela cor da loja (multiply mantém dobras e textura)
    return (
      <div className={box} style={{ backgroundColor: color, WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full mix-blend-multiply" />
      </div>
    );
  }
  // marcador neutro enquanto a foto do papel não chega
  return (
    <div
      className={box}
      style={{
        background: `linear-gradient(${variant === "back" ? "180deg" : "0deg"}, ${color}, color-mix(in srgb, ${color} 78%, #000))`,
        clipPath: variant === "back" ? "polygon(0 0, 100% 0, 62% 100%, 38% 100%)" : "polygon(0 0, 100% 0, 64% 100%, 36% 100%)",
        opacity: variant === "back" ? 0.9 : 0.97,
      }}
    />
  );
}

function StemHead({ stem, item, onClick, active }: { stem: Stem; item: PreviewItem; onClick?: () => void; active?: boolean }) {
  const photos = item.photos.length ? item.photos : defaultPhotos(item.name);
  const src = photoFor(photos, stem.variant);
  const size = stem.kind === "folhagem" ? 30 * stem.scale : 19 * stem.scale; // % da largura
  // as de trás um pouco mais escuras; sombra suave de contato
  const bright = stem.kind === "folhagem" ? 0.9 : 0.84 + stem.depth * 0.18;
  const style = {
    left: `${stem.x}%`,
    top: `${stem.y}%`,
    width: `${size}%`,
    zIndex: stem.z,
    transform: `translate(-50%, -50%) rotate(${stem.rotate}deg)`,
    filter: `brightness(${bright.toFixed(3)}) drop-shadow(0 ${stem.kind === "folhagem" ? 1 : 3}px ${stem.kind === "folhagem" ? 2 : 4}px rgb(0 0 0 / 0.22))`,
  } as const;
  const content = src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" draggable={false} loading="lazy" decoding="async" className="block w-full" style={{ aspectRatio: stem.kind === "folhagem" ? "1 / 1.6" : "1" }} />
  ) : (
    // marcador neutro (a foto ainda não foi enviada): círculo cinza com a inicial
    <span
      className="grid w-full place-items-center rounded-full border border-stone-300/70 bg-gradient-to-br from-stone-100 to-stone-300 text-[10px] font-semibold text-stone-500"
      style={{ aspectRatio: stem.kind === "folhagem" ? "1 / 1.6" : "1", borderRadius: stem.kind === "folhagem" ? "50% 50% 45% 45% / 60% 60% 40% 40%" : "9999px" }}
    >
      {item.name.slice(0, 1)}
    </span>
  );
  if (!onClick) return <span className="absolute" style={style}>{content}</span>;
  return (
    <button type="button" onClick={onClick} aria-label={`${item.name}: trocar ou remover`} className={`absolute rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${active ? "ring-2 ring-brand-500 ring-offset-1" : ""}`} style={style}>
      {content}
    </button>
  );
}
