/**
 * Leitura de FormData em server actions, com saneamento e validação no servidor.
 * O navegador já valida (máscaras e mensagens), mas o servidor nunca confia nisso:
 * qualquer valor inválido aqui interrompe a ação com uma mensagem clara.
 */
import {
  isValidCep,
  isValidDocument,
  isValidEmail,
  isValidInstagram,
  isValidPhone,
  maskCep,
  maskDocument,
  maskPhone,
  normalizeEmail,
  parseMoney,
  sanitizeText,
} from "./validation";

/** Erro de validação: a mensagem é segura para mostrar ao usuário. */
export class FieldError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FieldError";
  }
}

const LABEL: Record<string, string> = {
  name: "Nome",
  phone: "Telefone",
  whatsapp: "WhatsApp",
  email: "E-mail",
  document: "CPF/CNPJ",
  zip: "CEP",
  street: "Rua",
  title: "Título",
  date: "Data",
  price: "Preço",
  quantity: "Quantidade",
};
const label = (k: string) => LABEL[k] ?? k;

/** Campos de texto longo (aceitam quebra de linha e mais caracteres). */
const LONG = new Set(["notes", "description", "store_description", "card_message", "message", "reference", "address"]);

/** Texto saneado ou null. Campos longos aceitam até 2000 caracteres; os demais, 200. */
export const str = (fd: FormData, k: string, max?: number) => {
  const v = fd.get(k);
  if (typeof v !== "string") return null;
  const long = LONG.has(k);
  const s = sanitizeText(v, max ?? (long ? 2000 : 200), long);
  return s === "" ? null : s;
};

export const reqStr = (fd: FormData, k: string, max?: number) => {
  const v = str(fd, k, max);
  if (!v) throw new FieldError(`Preencha o campo ${label(k)}.`);
  return v;
};

/** Aceita "12,5", "1.234,56" e "12.5". Rejeita texto e valores fora do intervalo. */
export const decimal = (fd: FormData, k: string, fallback = 0, { min = -1e9, max = 1e9 } = {}) => {
  const raw = fd.get(k);
  if (raw === null || (typeof raw === "string" && raw.trim() === "")) return fallback;
  const n = parseMoney(typeof raw === "string" ? raw : null);
  if (n === null) throw new FieldError(`${label(k)}: informe um número válido.`);
  if (n < min || n > max) throw new FieldError(`${label(k)}: valor fora do permitido.`);
  return Math.round(n * 1000) / 1000;
};

/** Valor em dinheiro (nunca negativo, até R$ 1 milhão). */
export const money = (fd: FormData, k: string, fallback = 0) => decimal(fd, k, fallback, { min: 0, max: 1_000_000 });

export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";

/** Telefone opcional: valida e guarda sempre no formato "(41) 99968-9700". */
export const phone = (fd: FormData, k = "phone") => {
  const v = str(fd, k, 30);
  if (!v) return null;
  if (!isValidPhone(v)) throw new FieldError(`${label(k)} inválido. Use DDD + número, ex.: (41) 99968-9700.`);
  return maskPhone(v);
};
export const reqPhone = (fd: FormData, k = "phone") => {
  const v = phone(fd, k);
  if (!v) throw new FieldError(`Preencha o campo ${label(k)}.`);
  return v;
};

export const email = (fd: FormData, k = "email") => {
  const v = str(fd, k, 254);
  if (!v) return null;
  if (!isValidEmail(v)) throw new FieldError("E-mail inválido. Confira, ex.: nome@empresa.com.br.");
  return normalizeEmail(v);
};
export const reqEmail = (fd: FormData, k = "email") => {
  const v = email(fd, k);
  if (!v) throw new FieldError("Preencha o e-mail.");
  return v;
};

export const document = (fd: FormData, k = "document") => {
  const v = str(fd, k, 30);
  if (!v) return null;
  if (!isValidDocument(v)) throw new FieldError("CPF ou CNPJ inválido. Confira os números.");
  return maskDocument(v);
};

export const cep = (fd: FormData, k = "zip") => {
  const v = str(fd, k, 12);
  if (!v) return null;
  if (!isValidCep(v)) throw new FieldError("CEP inválido. Use 8 números, ex.: 80000-000.");
  return maskCep(v);
};

export const instagram = (fd: FormData, k = "instagram") => {
  const v = str(fd, k, 40)?.replace(/^@+/, "") ?? null;
  if (!v) return null;
  if (!isValidInstagram(v)) throw new FieldError("Instagram inválido: use só letras, números, ponto e sublinhado.");
  return v;
};

/** UUID vindo do formulário (ids escondidos). Impede valores forjados de virar consulta. */
export const uuid = (fd: FormData, k: string) => {
  const v = str(fd, k, 40);
  if (!v || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) throw new FieldError("Registro inválido.");
  return v.toLowerCase();
};

/** Data "AAAA-MM-DD" válida. */
export const isoDate = (fd: FormData, k: string) => {
  const v = str(fd, k, 10);
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T12:00:00Z`))) throw new FieldError(`${label(k)} inválida.`);
  return v;
};

/** Mensagem segura para o usuário a partir de um erro qualquer. */
export function userMessage(e: unknown, fallback = "Não foi possível salvar. Tente de novo.") {
  if (e instanceof FieldError) return e.message;
  return fallback;
}
