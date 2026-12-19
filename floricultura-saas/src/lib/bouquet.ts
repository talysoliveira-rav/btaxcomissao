/**
 * Montador de buquê: configuração da loja, estimativa de preço e motor de montagem.
 * Tudo aqui é puro e determinístico: o mesmo buquê gera sempre a mesma imagem
 * no celular do cliente, no painel da loja e no link /b/[code].
 *
 * Atenção: o preço que vale é o calculado no banco (submit_bouquet). A estimativa daqui
 * segue a mesma regra só para mostrar o valor enquanto o cliente monta.
 */

export type Shape = "classico" | "redondo" | "coracao";
export const SHAPES: { id: Shape; label: string }[] = [
  { id: "classico", label: "Clássico" },
  { id: "redondo", label: "Redondo" },
  { id: "coracao", label: "Coração" },
];

export type Swatch = { id: string; label: string; color: string };
export type Addon = { id: string; label: string; price: number };

export type BuilderConfig = {
  enabled: boolean;
  assembly_fee: number;
  min_flowers: number;
  max_flowers: number;
  day_discount_pct: number;
  papers: Swatch[];
  ribbons: Swatch[];
  addons: Addon[];
};

export const DEFAULT_CONFIG: BuilderConfig = {
  enabled: false,
  assembly_fee: 15,
  min_flowers: 3,
  max_flowers: 40,
  day_discount_pct: 20,
  papers: [
    { id: "kraft", label: "Kraft", color: "#c8a27a" },
    { id: "rosa", label: "Rosa chá", color: "#f3c9d3" },
    { id: "branco", label: "Branco perolado", color: "#f4f1ea" },
  ],
  ribbons: [
    { id: "cetim-rosa", label: "Cetim rosa", color: "#e05a8a" },
    { id: "juta", label: "Juta", color: "#b08a5a" },
    { id: "cetim-branco", label: "Cetim branco", color: "#fbfaf6" },
  ],
  addons: [
    { id: "cartao", label: "Cartão escrito à mão", price: 5 },
    { id: "chocolate", label: "Caixa de bombons", price: 29.9 },
  ],
};

const num = (v: unknown, d: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const color = (c: unknown) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : "#e7e5e4");

function swatches(v: unknown, fallback: Swatch[]): Swatch[] {
  if (!Array.isArray(v)) return fallback;
  return v
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => ({ id: slug(String(x.id ?? x.label ?? "")), label: String(x.label ?? "").trim().slice(0, 40), color: color(x.color) }))
    .filter((x) => x.id && x.label)
    .slice(0, 12);
}

/** Lê builder_config do banco com valores seguros (qualquer campo estranho vira o padrão). */
export function parseConfig(raw: unknown): BuilderConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const min = Math.round(num(r.min_flowers, DEFAULT_CONFIG.min_flowers, 1, 100));
  return {
    enabled: r.enabled === true,
    assembly_fee: num(r.assembly_fee, DEFAULT_CONFIG.assembly_fee, 0, 10000),
    min_flowers: min,
    max_flowers: Math.round(num(r.max_flowers, DEFAULT_CONFIG.max_flowers, min, 120)),
    day_discount_pct: num(r.day_discount_pct, DEFAULT_CONFIG.day_discount_pct, 0, 90),
    papers: swatches(r.papers, DEFAULT_CONFIG.papers),
    ribbons: swatches(r.ribbons, DEFAULT_CONFIG.ribbons),
    addons: Array.isArray(r.addons)
      ? r.addons
          .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
          .map((x) => ({ id: slug(String(x.id ?? x.label ?? "")), label: String(x.label ?? "").trim().slice(0, 60), price: num(x.price, 0, 0, 10000) }))
          .filter((x) => x.id && x.label)
          .slice(0, 12)
      : DEFAULT_CONFIG.addons,
  };
}

/* ------------------------------------------------------------------ */
/* Preço                                                               */
/* ------------------------------------------------------------------ */

export type BuilderItem = {
  id: string;
  name: string;
  kind: "flor" | "folhagem";
  price: number;
  /** hastes vendáveis (sem lotes vencidos) */
  available: number;
  /** hastes de lotes que vencem hoje ou amanhã: entram com o desconto da Flor do dia */
  day_qty: number;
  photos: string[];
};

export type Selection = Record<string, number>;

const cents = (v: number) => Math.round(v * 100) / 100;

/** Mesma regra do submit_bouquet: desconto só na quantidade dos lotes do dia. */
export function estimate(items: BuilderItem[], sel: Selection, cfg: Pick<BuilderConfig, "assembly_fee" | "day_discount_pct" | "addons">, opts: { addons?: string[]; deliveryFee?: number } = {}) {
  let flowers = 0;
  let stems = 0;
  let gross = 0;
  let discount = 0;
  const pct = Math.min(90, Math.max(0, cfg.day_discount_pct));
  for (const it of items) {
    const q = Math.max(0, Math.floor(sel[it.id] ?? 0));
    if (!q) continue;
    stems += q;
    if (it.kind === "flor") flowers += q;
    gross += q * it.price;
    if (pct > 0) discount += cents(Math.min(q, it.day_qty) * it.price * pct / 100);
  }
  const addons = cfg.addons.filter((a) => opts.addons?.includes(a.id)).reduce((s, a) => s + a.price, 0);
  const delivery = Math.max(0, opts.deliveryFee ?? 0);
  const fee = stems > 0 ? Math.max(0, cfg.assembly_fee) : 0;
  return {
    flowers,
    stems,
    gross: cents(gross),
    discount: cents(discount),
    addons: cents(addons),
    fee,
    delivery,
    total: cents(gross - discount + addons + fee + delivery),
  };
}

/** Quanto ainda dá para adicionar de um item, respeitando o saldo e o máximo de flores do buquê. */
export function canAdd(item: BuilderItem, sel: Selection, items: BuilderItem[], maxFlowers: number) {
  const q = sel[item.id] ?? 0;
  if (q >= item.available) return false;
  if (item.kind === "flor") {
    const flowers = items.filter((i) => i.kind === "flor").reduce((s, i) => s + (sel[i.id] ?? 0), 0);
    if (flowers >= maxFlowers) return false;
  }
  return true;
}

/** Problemas que impedem enviar (mesmas regras do servidor). */
export function validate(items: BuilderItem[], sel: Selection, cfg: Pick<BuilderConfig, "min_flowers" | "max_flowers">): string | null {
  const flowers = items.filter((i) => i.kind === "flor").reduce((s, i) => s + (sel[i.id] ?? 0), 0);
  for (const it of items) if ((sel[it.id] ?? 0) > it.available) return `Só temos ${it.available} haste(s) de ${it.name} hoje.`;
  if (flowers < cfg.min_flowers) return `Escolha pelo menos ${cfg.min_flowers} flores.`;
  if (flowers > cfg.max_flowers) return `O buquê aceita até ${cfg.max_flowers} flores.`;
  return null;
}

/* ------------------------------------------------------------------ */
/* Motor de montagem (determinístico)                                  */
/* ------------------------------------------------------------------ */

/** Hash estável de texto (FNV-1a 32 bits). */
export function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Gerador pseudoaleatório com semente (mulberry32): mesmos números sempre para a mesma semente. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tamanho relativo da cabeça da flor pelo nome (girassol e lírio são maiores; mosquitinho é miúdo). */
export function headSize(name: string) {
  const n = name.toLowerCase();
  if (/girassol|lirio|lírio|hortensia|hortênsia/.test(n)) return 1.3;
  if (/gerbera|gérbera|tulipa/.test(n)) return 1.08;
  if (/mosquitinho|gipsofila|statice|lavanda/.test(n)) return 0.62;
  if (/cravo|lisianto/.test(n)) return 0.9;
  return 1;
}

export type Stem = {
  /** posição do centro da cabeça, em % da área do buquê */
  x: number;
  y: number;
  rotate: number;
  scale: number;
  /** 0 = frente, 1 = virada à esquerda, 2 = virada à direita */
  variant: 0 | 1 | 2;
  z: number;
  /** 0 (fundo, mais escura) a 1 (frente) */
  depth: number;
  itemId: string;
  kind: "flor" | "folhagem";
};

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function insideHeart(x: number, y: number) {
  // coração clássico (x²+y²−1)³ − x²y³ ≤ 0, com a ponta para baixo
  const X = x * 1.15;
  const Y = -y * 1.2 + 0.25;
  const a = X * X + Y * Y - 1;
  return a * a * a - X * X * Y * Y * Y <= 0;
}

/**
 * Posições das hastes. `order` é a sequência de ids (uma entrada por haste), na ordem em que o cliente montou.
 * A semente sai da própria composição, então qualquer tela calcula exatamente a mesma imagem.
 */
export function layoutBouquet(order: { id: string; kind: "flor" | "folhagem"; name: string }[], shape: Shape): Stem[] {
  const flowers = order.filter((o) => o.kind === "flor");
  const greens = order.filter((o) => o.kind === "folhagem");
  const seed = hash(shape + "|" + order.map((o) => o.id).join(","));
  const rand = rng(seed);

  // mistura as flores para as cores se espalharem (determinístico)
  const mixed = [...flowers];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }

  const n = Math.max(1, mixed.length);
  // espiral de girassol: pontos bem distribuídos num disco
  const pts: { x: number; y: number }[] = [];
  const want = shape === "coracao" ? n * 4 + 8 : n;
  for (let i = 0; pts.length < n && i < want * 4; i++) {
    const r = Math.sqrt((i + 0.5) / (shape === "coracao" ? want : n));
    const t = i * GOLDEN;
    const x = r * Math.cos(t);
    const y = r * Math.sin(t);
    if (shape === "coracao" && !insideHeart(x, y)) continue;
    pts.push({ x, y });
  }
  // raio do buquê cresce com a quantidade (poucas flores ficam juntinhas)
  const spread = Math.min(38, 14 + Math.sqrt(n) * 4.2);
  const stems: Stem[] = mixed.map((f, i) => {
    const p = pts[i] ?? { x: 0, y: 0 };
    let x = p.x * spread;
    let y = p.y * spread;
    if (shape === "classico") {
      y = y * 1.18 - Math.abs(x) * 0.18; // domo um pouco mais alto que largo
    }
    const jitter = () => (rand() - 0.5) * 2;
    x += jitter() * 1.6;
    y += jitter() * 1.6;
    const depth = Math.max(0, Math.min(1, 0.5 + (y / (spread * 2.2)) + jitter() * 0.08));
    return {
      x: 50 + x,
      y: 46 + y,
      rotate: Math.round(jitter() * 18 + x * 0.45),
      scale: headSize(f.name) * (0.92 + rand() * 0.16) * (0.88 + depth * 0.14),
      variant: (Math.abs(x) < 4 ? 0 : x < 0 ? 1 : 2) as 0 | 1 | 2,
      z: 0,
      depth,
      itemId: f.id,
      kind: "flor" as const,
    };
  });

  // folhagem: ao redor, atrás das flores
  const g = Math.max(1, greens.length);
  const greenStems: Stem[] = greens.map((f, i) => {
    const t = (i / g) * Math.PI * 2 + rand() * 0.6;
    const r = spread * (0.95 + rand() * 0.25);
    const x = Math.cos(t) * r * 1.05;
    const y = Math.sin(t) * r * 0.9 - 4;
    return {
      x: 50 + x,
      y: 46 + y,
      rotate: Math.round((Math.atan2(y, x) * 180) / Math.PI + 90 + (rand() - 0.5) * 30),
      scale: 1.1 + rand() * 0.3,
      variant: (i % 3) as 0 | 1 | 2,
      z: 0,
      depth: 0,
      itemId: f.id,
      kind: "folhagem" as const,
    };
  });

  // flores de trás primeiro (as de cima e mais ao fundo), frente por último
  const all = [...greenStems, ...stems.sort((a, b) => a.depth - b.depth)];
  all.forEach((s, i) => (s.z = i + 1));
  return all;
}

/** Expande a seleção numa sequência de hastes, preservando a ordem em que foram adicionadas. */
export function expandOrder(order: string[], sel: Selection) {
  const out: string[] = [];
  const left: Selection = { ...sel };
  for (const id of order) if ((left[id] ?? 0) > 0) { out.push(id); left[id]--; }
  for (const [id, q] of Object.entries(left)) for (let i = 0; i < q; i++) out.push(id);
  return out;
}

/** Foto da haste: a variação pedida, ou a que existir. */
export function photoFor(photos: string[], variant: number) {
  if (!photos.length) return null;
  return photos[variant % photos.length] ?? photos[0];
}

/** Modelos prontos para começar: usam as flores que a loja tem, em proporções clássicas. */
export function presets(items: BuilderItem[]): { id: string; label: string; sel: Selection }[] {
  const flowers = items.filter((i) => i.kind === "flor" && i.available > 0);
  const green = items.find((i) => i.kind === "folhagem" && i.available > 0);
  const pick = (re: RegExp) => flowers.find((f) => re.test(f.name.toLowerCase()));
  const out: { id: string; label: string; sel: Selection }[] = [];
  const add = (id: string, label: string, parts: [BuilderItem | undefined, number][]) => {
    const sel: Selection = {};
    for (const [it, q] of parts) if (it) sel[it.id] = Math.min(q, it.available);
    if (Object.values(sel).reduce((a, b) => a + b, 0) >= 3) out.push({ id, label, sel });
  };
  add("classico-rosas", "12 rosas", [[pick(/rosa vermelha/) ?? pick(/rosa/), 12], [green, 3]]);
  add("alegria", "Alegria", [[pick(/girassol/), 3], [pick(/gerbera|gérbera/), 4], [pick(/mosquitinho/), 3], [green, 2]]);
  add("romantico", "Romântico", [[pick(/rosa cor|rosa rosa|rosa pink/), 6], [pick(/lisianto/), 4], [pick(/rosa branca/), 4], [green, 3]]);
  return out;
}
