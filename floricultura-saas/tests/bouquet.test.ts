import { test } from "node:test";
import assert from "node:assert/strict";
import { canAdd, estimate, expandOrder, layoutBouquet, parseConfig, validate, type BuilderItem } from "../src/lib/bouquet.ts";

const rosa: BuilderItem = { id: "r", name: "Rosa vermelha", kind: "flor", price: 10, available: 12, day_qty: 4, photos: [] };
const euc: BuilderItem = { id: "e", name: "Eucalipto", kind: "folhagem", price: 4, available: 20, day_qty: 0, photos: [] };
const cfg = { assembly_fee: 10, day_discount_pct: 30, addons: [{ id: "cartao", label: "Cartão", price: 5 }], min_flowers: 3, max_flowers: 8 };

test("preço igual ao do servidor (mesmo caso do teste SQL: R$ 86)", () => {
  const e = estimate([rosa, euc], { r: 6, e: 2 }, cfg, { addons: ["cartao", "x"], deliveryFee: 15 });
  assert.equal(e.gross, 68);
  assert.equal(e.discount, 12);
  assert.equal(e.total, 86);
});

test("Flor do dia: desconto só na quantidade dos lotes do dia", () => {
  assert.equal(estimate([rosa], { r: 3 }, cfg).discount, 9); // 3 hastes, todas do lote
  assert.equal(estimate([rosa], { r: 10 }, cfg).discount, 12); // só 4 com desconto
  assert.equal(estimate([rosa], { r: 10 }, { ...cfg, day_discount_pct: 0 }).discount, 0);
  assert.equal(estimate([rosa], {}, cfg).total, 0); // vazio não cobra montagem
});

test("limite de estoque e de flores", () => {
  assert.equal(canAdd(rosa, { r: 12 }, [rosa], 40), false); // saldo
  assert.equal(canAdd(rosa, { r: 8 }, [rosa], 8), false); // máximo do buquê
  assert.equal(canAdd(euc, { r: 8, e: 1 }, [rosa, euc], 8), true); // folhagem não conta no máximo
  assert.match(validate([rosa], { r: 13 }, cfg) ?? "", /Só temos 12/);
  assert.match(validate([rosa], { r: 2 }, cfg) ?? "", /pelo menos 3/);
  assert.equal(validate([rosa], { r: 5 }, cfg), null);
});

test("montagem determinística: mesmo buquê, mesma imagem", () => {
  const order = expandOrder(["r", "e", "r", "r", "r"], { r: 4, e: 1 }).map((id) => (id === "r" ? rosa : euc));
  const a = layoutBouquet(order, "coracao");
  const b = layoutBouquet(order, "coracao");
  assert.deepEqual(a, b);
  assert.equal(a.length, 5);
  assert.notDeepEqual(layoutBouquet(order, "redondo"), a);
  assert.ok(a.every((s) => s.x > 0 && s.x < 100 && s.y > 0 && s.y < 100));
  const big = layoutBouquet(Array.from({ length: 40 }, () => rosa), "classico");
  assert.equal(new Set(big.map((s) => s.variant)).size > 1, true); // alterna as fotos
});

test("configuração com valores estranhos cai nos padrões seguros", () => {
  const c = parseConfig({ enabled: "sim", day_discount_pct: 500, min_flowers: 10, max_flowers: 2, papers: [{ label: "<b>x</b>", color: "red" }] });
  assert.equal(c.enabled, false);
  assert.equal(c.day_discount_pct, 90);
  assert.equal(c.max_flowers, 10);
  assert.equal(c.papers[0].color, "#e7e5e4");
});
