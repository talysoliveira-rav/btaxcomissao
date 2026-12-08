import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { planFromAmount, verifySinnuSignature } from "../src/lib/sinnu.ts";
import { PLANS } from "../src/lib/plans.ts";

test("sinnu: assinatura do webhook", () => {
  const body = Buffer.from('{"type":"transaction.approved","data":{"id":"x"}}');
  const sig = "sha256=" + createHmac("sha256", "segredo").update(body).digest("hex");
  assert.equal(verifySinnuSignature(body, sig, "segredo"), true);
  assert.equal(verifySinnuSignature(body, sig, "outro"), false);
  assert.equal(verifySinnuSignature(Buffer.from(body.toString() + " "), sig, "segredo"), false);
  assert.equal(verifySinnuSignature(body, null, "segredo"), false);
  assert.equal(verifySinnuSignature(body, "sha256=abc", "segredo"), false);
});

test("sinnu: plano pelo valor", () => {
  assert.equal(planFromAmount(197, PLANS), "profissional");
  assert.equal(planFromAmount(97, PLANS), "essencial");
  assert.equal(planFromAmount(50, PLANS), "desconhecido");
});
