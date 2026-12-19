/**
 * Imagens padrão do montador (public/montador/). As fotos fotográficas ainda não foram entregues:
 * enquanto um arquivo não estiver em AVAILABLE, o montador mostra um marcador neutro no lugar.
 * Ao adicionar um arquivo em public/montador/, inclua o caminho aqui e a origem/licença em public/montador/ORIGEM.md.
 */
export const AVAILABLE = new Set<string>([
  // ex.: "flores/rosa-vermelha-1.webp",
]);

export const DEFAULT_FLOWERS = [
  "rosa-vermelha", "rosa-cor-de-rosa", "rosa-branca", "girassol", "gerbera-laranja", "lirio-rosa",
  "lisianto-lilas", "cravo-pink", "tulipa-amarela", "mosquitinho", "eucalipto",
] as const;

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Fotos padrão para um insumo pelo nome (ex.: "Rosa vermelha Carola" → rosa-vermelha-1..3), se existirem. */
export function defaultPhotos(name: string): string[] {
  const s = slug(name);
  const key = DEFAULT_FLOWERS.find((f) => s.startsWith(f) || s.includes(f));
  if (!key) return [];
  return [1, 2, 3].map((i) => `flores/${key}-${i}.webp`).filter((f) => AVAILABLE.has(f)).map((f) => `/montador/${f}`);
}

/** Camadas fotográficas do embrulho (papel neutro, tingido pela cor escolhida). */
export const layer = (file: "papel-tras.webp" | "papel-frente.webp" | "laco.webp" | "hastes.webp") => (AVAILABLE.has(file) ? `/montador/${file}` : null);
