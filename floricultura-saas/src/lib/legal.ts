/**
 * Dados da empresa usados em Termos de Uso e Política de Privacidade.
 * Preencha os campos vazios: enquanto estiverem vazios, as frases que dependem deles não aparecem.
 */
export const LEGAL = {
  brand: "Florescer",
  companyName: "", // razão social, ex.: "Florescer Tecnologia Ltda."
  cnpj: "", // ex.: "00.000.000/0001-00"
  email: "", // e-mail de contato e do encarregado de dados (LGPD)
  forumCity: "", // cidade/UF do foro, ex.: "Curitiba/PR"
  whatsapp: "(41) 99968-9700",
  updatedAt: "28/11/2026",
};

/** "Florescer (Razão Social, CNPJ ...)" conforme o que estiver preenchido. */
export function legalEntity() {
  const parts = [LEGAL.companyName, LEGAL.cnpj && `CNPJ ${LEGAL.cnpj}`].filter(Boolean);
  return parts.length ? `${LEGAL.brand} (${parts.join(", ")})` : LEGAL.brand;
}

export function contactLine() {
  return [LEGAL.email && `pelo e-mail ${LEGAL.email}`, LEGAL.whatsapp && `pelo WhatsApp ${LEGAL.whatsapp}`].filter(Boolean).join(" ou ");
}
