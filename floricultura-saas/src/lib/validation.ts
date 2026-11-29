/**
 * Validação, máscaras e saneamento usados no navegador E no servidor.
 * Tudo aqui é puro (sem dependências), para a regra ser exatamente a mesma nos dois lados.
 */

export const onlyDigits = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");

/** Remove caracteres de controle e espaços invisíveis, junta espaços repetidos e corta no limite. */
export function sanitizeText(v: string | null | undefined, max = 500, multiline = false) {
  if (v == null) return "";
  let s = String(v).normalize("NFC");
  // controles C0/C1 (exceto \n e \t quando multilinha), zero-width e marcas de direção
  s = s.replace(multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g : /[\u0000-\u001F\u007F-\u009F]/g, multiline ? "" : " ");
  s = s.replace(/[​-‏‪-‮⁠-⁤﻿]/g, "");
  s = multiline ? s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim().slice(0, max);
}

/* ---------- Telefone (Brasil) ---------- */

/** Dígitos nacionais (DDD + número), sem o 55. */
function nationalPhone(v: string) {
  let d = onlyDigits(v);
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  return d.slice(0, 11);
}

/** Máscara enquanto digita: (41) 99968-9700 ou (41) 3333-4444. */
export function maskPhone(v: string) {
  const d = nationalPhone(v);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function isValidPhone(v: string) {
  const d = nationalPhone(v);
  if (d.length !== 10 && d.length !== 11) return false;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99 || d[1] === "0") return false;
  if (d.length === 11 && d[2] !== "9") return false; // celular sempre começa com 9
  if (d.length === 10 && !/[2-5]/.test(d[2])) return false; // fixo começa com 2 a 5
  return !/^(\d)\1+$/.test(d.slice(2)); // "99999999" não é um número
}

/* ---------- CPF / CNPJ ---------- */

export function maskDocument(v: string) {
  const d = onlyDigits(v).slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
  }
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function isValidCPF(v: string) {
  const d = onlyDigits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export function isValidCNPJ(v: string) {
  const d = onlyDigits(v);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (len: number) => {
    const w = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = w.reduce((a, wi, i) => a + Number(d[i]) * wi, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}

export const isValidDocument = (v: string) => (onlyDigits(v).length <= 11 ? isValidCPF(v) : isValidCNPJ(v));

/* ---------- CEP ---------- */

export const maskCep = (v: string) => onlyDigits(v).slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2");
export const isValidCep = (v: string) => /^\d{8}$/.test(onlyDigits(v)) && !/^0{8}$/.test(onlyDigits(v));

/* ---------- E-mail ---------- */

export function normalizeEmail(v: string) {
  return sanitizeText(v, 254).replace(/\s/g, "").toLowerCase();
}
export function isValidEmail(v: string) {
  const e = normalizeEmail(v);
  if (e.length < 6 || e.length > 254) return false;
  // local@dominio.tld, sem pontos duplos e com TLD de pelo menos 2 letras
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/.test(e) && !e.includes("..");
}

/* ---------- Dinheiro e números ---------- */

/** Aceita "1.234,56", "1234,56", "1234.56" e "R$ 12". Retorna null se não for número. */
export function parseMoney(v: string | number | null | undefined) {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = String(v).replace(/[R$\s]/g, "");
  if (!/^-?[\d.,]+$/.test(s)) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if ((s.match(/\./g) ?? []).length > 1) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Máscara de dinheiro enquanto digita: mantém só dígitos e uma vírgula com até 2 casas. */
export function maskMoney(v: string) {
  const s = v.replace(/[^\d,]/g, "");
  const [int, ...rest] = s.split(",");
  const dec = rest.join("").slice(0, 2);
  const intClean = int.replace(/^0+(?=\d)/, "").slice(0, 9);
  return s.includes(",") ? `${intClean || "0"},${dec}` : intClean;
}

/* ---------- Outros ---------- */

export const maskInstagram = (v: string) => v.replace(/^@+/, "").replace(/[^a-zA-Z0-9._]/g, "").slice(0, 30);
export const isValidInstagram = (v: string) => /^[a-zA-Z0-9._]{1,30}$/.test(v.replace(/^@/, ""));

export const isValidSlug = (v: string) => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(v) && !v.includes("--");

/** Tipos de máscara usados pelos campos do sistema. */
export type MaskKind = "phone" | "document" | "cep" | "money" | "decimal" | "instagram";

/** Quantidade com até 3 casas (ex.: 2,5 m de papel). */
export function maskDecimal(v: string) {
  const s = v.replace(/\./g, ",").replace(/[^\d,]/g, "");
  const [int, ...rest] = s.split(",");
  const dec = rest.join("").slice(0, 3);
  const intClean = int.replace(/^0+(?=\d)/, "").slice(0, 7);
  return s.includes(",") ? `${intClean || "0"},${dec}` : intClean;
}

export const MASKS: Record<MaskKind, { mask: (v: string) => string; valid?: (v: string) => boolean; message: string; inputMode: "tel" | "numeric" | "decimal" | "text"; maxLength: number; placeholder?: string }> = {
  phone: { mask: maskPhone, valid: isValidPhone, message: "Informe um telefone com DDD, ex.: (41) 99968-9700.", inputMode: "tel", maxLength: 15, placeholder: "(41) 99999-9999" },
  document: { mask: maskDocument, valid: isValidDocument, message: "CPF ou CNPJ inválido. Confira os números.", inputMode: "numeric", maxLength: 18, placeholder: "000.000.000-00" },
  cep: { mask: maskCep, valid: isValidCep, message: "CEP deve ter 8 números, ex.: 80000-000.", inputMode: "numeric", maxLength: 9, placeholder: "00000-000" },
  money: { mask: maskMoney, valid: (v) => parseMoney(v) !== null, message: "Informe um valor, ex.: 189,90.", inputMode: "decimal", maxLength: 13, placeholder: "0,00" },
  decimal: { mask: maskDecimal, valid: (v) => parseMoney(v) !== null, message: "Informe um número, ex.: 12 ou 2,5.", inputMode: "decimal", maxLength: 11 },
  instagram: { mask: maskInstagram, valid: isValidInstagram, message: "Use só letras, números, ponto e sublinhado.", inputMode: "text", maxLength: 30, placeholder: "suafloricultura" },
};
