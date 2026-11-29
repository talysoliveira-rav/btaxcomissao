import { test } from "node:test";
import assert from "node:assert/strict";
import * as v from "../src/lib/validation.ts";

test("telefone: máscara e validação", () => {
  assert.equal(v.maskPhone("41999689700"), "(41) 99968-9700");
  assert.equal(v.maskPhone("+55 41 99968-9700"), "(41) 99968-9700");
  assert.equal(v.maskPhone("4133334444"), "(41) 3333-4444");
  assert.equal(v.maskPhone("abc41x9"), "(41) 9");
  assert.ok(v.isValidPhone("(41) 99968-9700"));
  assert.ok(v.isValidPhone("5541999689700"));
  assert.ok(v.isValidPhone("(41) 3333-4444"));
  assert.ok(!v.isValidPhone("41 8999-96897"));
  assert.ok(!v.isValidPhone("(41) 89996-8970"));
  assert.ok(!v.isValidPhone("(41) 99999-9999"));
  assert.ok(!v.isValidPhone("telefone"));
  assert.ok(!v.isValidPhone("(00) 99968-9700"));
  assert.ok(!v.isValidPhone("123"));
});

test("CPF e CNPJ", () => {
  assert.ok(v.isValidCPF("529.982.247-25"));
  assert.ok(!v.isValidCPF("529.982.247-24"));
  assert.ok(!v.isValidCPF("111.111.111-11"));
  assert.ok(v.isValidCNPJ("11.222.333/0001-81"));
  assert.ok(!v.isValidCNPJ("11.222.333/0001-80"));
  assert.equal(v.maskDocument("52998224725"), "529.982.247-25");
  assert.equal(v.maskDocument("11222333000181"), "11.222.333/0001-81");
  assert.ok(v.isValidDocument("11222333000181"));
});

test("CEP, e-mail, dinheiro", () => {
  assert.equal(v.maskCep("80010000"), "80010-000");
  assert.ok(v.isValidCep("80010-000"));
  assert.ok(!v.isValidCep("8001"));
  assert.ok(v.isValidEmail(" Ana@Exemplo.com.br "));
  assert.ok(!v.isValidEmail("ana@exemplo"));
  assert.ok(!v.isValidEmail("ana..x@exemplo.com"));
  assert.ok(!v.isValidEmail("<script>@x.com"));
  assert.equal(v.parseMoney("1.234,56"), 1234.56);
  assert.equal(v.parseMoney("R$ 189,90"), 189.9);
  assert.equal(v.parseMoney("12.5"), 12.5);
  assert.equal(v.parseMoney("abc"), null);
  assert.equal(v.maskMoney("12a,345"), "12,34");
  assert.equal(v.maskMoney("007"), "7");
});

test("texto saneado", () => {
  assert.equal(v.sanitizeText("  Ana\u0000 ​ Maria  "), "Ana Maria");
  assert.equal(v.sanitizeText("a\n\n\n\nb", 100, true), "a\n\nb");
  assert.equal(v.sanitizeText("x".repeat(20), 5), "xxxxx");
  assert.ok(v.isValidSlug("flores-do-verao"));
  assert.ok(!v.isValidSlug("-flores"));
  assert.ok(!v.isValidSlug("Flores"));
});
