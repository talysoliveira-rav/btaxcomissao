import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { LEGAL, contactLine, legalEntity } from "@/lib/legal";

export const metadata: Metadata = {
  title: { absolute: "Termos de Uso · Florescer" },
  description: "Condições de uso do Florescer, sistema de gestão e vitrine online para floriculturas.",
};

const sections: LegalSection[] = [
  {
    id: "aceite",
    title: "Aceite",
    body: (
      <>
        <p>Ao criar uma conta ou usar o {LEGAL.brand}, você declara que leu e concorda com estes Termos e com a <Link href="/privacidade" className="font-medium text-brand-700 underline">Política de Privacidade</Link>. Se estiver usando em nome de uma empresa, declara ter poderes para aceitar em nome dela.</p>
        <p>Se não concordar, não use o serviço.</p>
      </>
    ),
  },
  {
    id: "servico",
    title: "O que é o serviço",
    body: (
      <>
        <p>O {LEGAL.brand} é um sistema online para floriculturas, acessado pelo navegador, que permite:</p>
        <ul>
          <li>registrar pedidos, produção e entregas;</li>
          <li>controlar estoque, validade de lotes, perdas e compras;</li>
          <li>cadastrar clientes, endereços e datas especiais;</li>
          <li>publicar uma vitrine online com produtos, fotos e preços, com pedidos encaminhados ao WhatsApp da floricultura;</li>
          <li>consultar relatórios e métricas de uso da vitrine.</li>
        </ul>
        <p>Podemos melhorar, alterar ou retirar funcionalidades ao longo do tempo. Mudanças que reduzam de forma relevante o que você contratou serão comunicadas com antecedência.</p>
      </>
    ),
  },
  {
    id: "conta",
    title: "Conta e acesso",
    body: (
      <ul>
        <li>Você deve informar dados verdadeiros e manter seu e-mail atualizado.</li>
        <li>O acesso é pessoal. Cada pessoa da equipe deve ter o próprio login, criado por convite do administrador da floricultura.</li>
        <li>Você é responsável por guardar sua senha e por tudo o que for feito com o seu acesso. Avise-nos imediatamente se suspeitar de uso indevido.</li>
        <li>O administrador da floricultura decide quem tem acesso e com qual papel (dono, administrador ou equipe).</li>
      </ul>
    ),
  },
  {
    id: "planos",
    title: "Planos, pagamento e cancelamento",
    body: (
      <ul>
        <li>Os planos, valores e o que cada um inclui são os informados na contratação. Condições sob medida são definidas em proposta própria.</li>
        <li>A cobrança é mensal e sem fidelidade. Você pode cancelar quando quiser; o acesso continua até o fim do período já pago.</li>
        <li>Em caso de atraso no pagamento, o acesso pode ser suspenso após aviso, até a regularização.</li>
        <li>Reajustes de preço serão comunicados com pelo menos 30 dias de antecedência.</li>
      </ul>
    ),
  },
  {
    id: "conteudo",
    title: "Seus dados e o seu conteúdo",
    body: (
      <>
        <p>Tudo o que você cadastra no {LEGAL.brand} (produtos, fotos, preços, textos, clientes, pedidos e demais registros) continua sendo seu. Você nos autoriza a armazenar, processar e exibir esse conteúdo apenas para prestar o serviço, inclusive publicando na sua vitrine o que você marcar como público.</p>
        <p>Você é responsável por:</p>
        <ul>
          <li>ter os direitos sobre as fotos, marcas e textos que publicar;</li>
          <li>informar preços, prazos e condições corretos aos seus clientes;</li>
          <li>tratar os dados pessoais dos seus clientes de acordo com a LGPD, como controlador desses dados (veja a Política de Privacidade).</li>
        </ul>
      </>
    ),
  },
  {
    id: "uso",
    title: "Uso permitido",
    body: (
      <>
        <p>Não é permitido usar o {LEGAL.brand} para:</p>
        <ul>
          <li>publicar conteúdo ilegal, enganoso, ofensivo ou que viole direitos de terceiros;</li>
          <li>enviar spam ou mensagens não solicitadas em massa;</li>
          <li>tentar acessar dados de outras floriculturas, contornar limites de segurança ou sobrecarregar o sistema;</li>
          <li>copiar, revender ou fazer engenharia reversa do sistema.</li>
        </ul>
        <p>O descumprimento pode levar à suspensão ou ao encerramento da conta.</p>
      </>
    ),
  },
  {
    id: "vitrine",
    title: "Vitrine online e pedidos pelo WhatsApp",
    body: (
      <ul>
        <li>A vitrine é uma página pública. Só aparecem os produtos e informações que você marcar para exibição.</li>
        <li>Ao tocar em “Pedir pelo WhatsApp”, a conversa acontece diretamente entre o seu cliente e a sua floricultura, no aplicativo WhatsApp. O {LEGAL.brand} não participa da negociação, do pagamento nem da entrega, e não se responsabiliza por eles.</li>
        <li>O WhatsApp é um serviço de terceiros, sujeito às regras da própria Meta.</li>
      </ul>
    ),
  },
  {
    id: "disponibilidade",
    title: "Disponibilidade e suporte",
    body: (
      <>
        <p>Trabalhamos para manter o serviço disponível e seguro, mas podem ocorrer interrupções por manutenção, falhas de provedores ou eventos fora do nosso controle. Manutenções programadas serão avisadas sempre que possível.</p>
        <p>O suporte é feito pelos canais de contato informados no final destes Termos.</p>
      </>
    ),
  },
  {
    id: "responsabilidade",
    title: "Limites de responsabilidade",
    body: (
      <>
        <p>O {LEGAL.brand} é uma ferramenta de apoio à gestão. Sugestões automáticas, como listas de compras, alertas de validade e ofertas, são estimativas baseadas nos dados cadastrados e não substituem a decisão de quem opera a floricultura.</p>
        <p>Na máxima extensão permitida pela lei, não respondemos por lucros cessantes ou danos indiretos. Nossa responsabilidade total fica limitada ao valor pago por você nos 12 meses anteriores ao fato. Nada nestes Termos afasta direitos que a lei garante e que não possam ser limitados.</p>
      </>
    ),
  },
  {
    id: "encerramento",
    title: "Encerramento da conta",
    body: (
      <ul>
        <li>Você pode encerrar a conta a qualquer momento pelos nossos canais de contato.</li>
        <li>Ao encerrar, você pode solicitar a exportação dos seus dados em até 30 dias. Depois desse prazo, os dados são excluídos, salvo o que precisarmos guardar por obrigação legal.</li>
        <li>Podemos encerrar contas que violem estes Termos, com aviso prévio sempre que possível.</li>
      </ul>
    ),
  },
  {
    id: "propriedade",
    title: "Propriedade intelectual",
    body: <p>O sistema, a marca {LEGAL.brand}, o logotipo, o design e o código pertencem a {legalEntity()}. O uso do serviço não transfere nenhum desses direitos a você.</p>,
  },
  {
    id: "alteracoes",
    title: "Alterações destes Termos",
    body: <p>Podemos atualizar estes Termos. Mudanças relevantes serão avisadas dentro do sistema ou pelos seus contatos cadastrados, com antecedência razoável. Continuar usando o serviço depois da mudança significa concordar com a nova versão.</p>,
  },
  {
    id: "lei",
    title: "Lei aplicável e contato",
    body: (
      <>
        <p>Estes Termos seguem as leis do Brasil.{LEGAL.forumCity ? ` Fica eleito o foro da comarca de ${LEGAL.forumCity} para resolver qualquer questão, ressalvado o direito do consumidor de propor ação no foro do seu domicílio.` : ""}</p>
        <p>Dúvidas sobre estes Termos: fale com a gente {contactLine()}.</p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Termos de Uso"
      other={{ href: "/privacidade", label: "Política de Privacidade" }}
      intro={<p>Estes Termos regulam o uso do {LEGAL.brand}, oferecido por {legalEntity()}. Leia com atenção: eles explicam o que oferecemos, o que esperamos de quem usa e como funcionam planos e cancelamento.</p>}
      sections={sections}
    />
  );
}
