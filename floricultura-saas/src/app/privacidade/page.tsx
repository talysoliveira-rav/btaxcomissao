import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { LEGAL, contactLine, legalEntity } from "@/lib/legal";

export const metadata: Metadata = {
  title: { absolute: "Política de Privacidade · Florescer" },
  description: "Como o Florescer coleta, usa e protege dados pessoais, de acordo com a LGPD.",
};

const Table = ({ rows }: { rows: [string, string][] }) => (
  <div className="overflow-x-auto rounded-2xl border border-stone-200/70 bg-white/70">
    <table className="w-full text-left text-sm">
      <tbody>
        {rows.map(([a, b]) => (
          <tr key={a} className="border-t border-stone-200/60 first:border-0 align-top">
            <th className="w-1/3 px-4 py-3 font-medium text-stone-900">{a}</th>
            <td className="px-4 py-3 text-stone-700">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const sections: LegalSection[] = [
  {
    id: "papeis",
    title: "Quem é responsável pelos dados",
    body: (
      <>
        <p>A LGPD (Lei 13.709/2018) separa dois papéis, e o {LEGAL.brand} atua nos dois:</p>
        <ul>
          <li><b>Controlador</b> dos dados das pessoas que usam o sistema (donos e equipes das floriculturas): decidimos como esses dados são tratados para prestar o serviço.</li>
          <li><b>Operador</b> dos dados que cada floricultura cadastra sobre os próprios clientes (nomes, telefones, endereços, datas especiais, pedidos): tratamos esses dados só para cumprir o serviço contratado, seguindo as instruções da floricultura, que é a controladora deles.</li>
        </ul>
        <p>Se você é cliente de uma floricultura e quer saber o que foi cadastrado sobre você, procure primeiro a própria floricultura. Também podemos ajudar pelos contatos no fim desta página.</p>
      </>
    ),
  },
  {
    id: "dados",
    title: "Quais dados tratamos",
    body: (
      <Table
        rows={[
          ["Conta de acesso", "Nome, e-mail, senha (guardada de forma criptografada pelo provedor de autenticação) e papel na equipe."],
          ["Dados da floricultura", "Nome, telefone e WhatsApp, documento (CPF/CNPJ), endereço, horário de funcionamento, área de entrega, logo e fotos."],
          ["Dados que a floricultura cadastra", "Clientes (nome, telefone, e-mail, documento, observações), endereços de entrega, datas especiais, pedidos, mensagens de cartão, entregadores, produtos, estoque e compras."],
          ["Uso da vitrine", "Contagem de visitas, produtos vistos e cliques em “Pedir pelo WhatsApp”, registrados por dia e por produto, sem nome, telefone, endereço de IP ou outro dado que identifique o visitante."],
          ["Dados técnicos", "Registros de acesso e de erros mantidos pelos provedores de infraestrutura, por segurança e para resolver problemas."],
        ]}
      />
    ),
  },
  {
    id: "finalidades",
    title: "Para que usamos e com qual base legal",
    body: (
      <Table
        rows={[
          ["Prestar o serviço contratado", "Criar a conta, guardar os registros da floricultura, gerar relatórios, listas de compras e a vitrine. Base: execução de contrato (art. 7º, V)."],
          ["Segurança e prevenção de fraude", "Autenticação, controle de acesso, registros técnicos. Base: legítimo interesse e proteção do titular (art. 7º, IX)."],
          ["Comunicações sobre o serviço", "E-mails de confirmação de conta, redefinição de senha e avisos importantes. Base: execução de contrato."],
          ["Métricas da vitrine", "Mostrar à floricultura quantas visitas e cliques a vitrine recebeu. Base: legítimo interesse, com dados anônimos."],
          ["Obrigações legais", "Guardar o que a lei exigir, como registros fiscais e de acesso. Base: cumprimento de obrigação legal (art. 7º, II)."],
        ]}
      />
    ),
  },
  {
    id: "compartilhamento",
    title: "Com quem compartilhamos",
    body: (
      <>
        <p>Não vendemos dados pessoais. Compartilhamos apenas com prestadores necessários para o serviço funcionar:</p>
        <Table
          rows={[
            ["Supabase", "Banco de dados, autenticação e armazenamento de fotos. Servidores em São Paulo (Brasil)."],
            ["Vercel", "Hospedagem do site e processamento das páginas. Servidores nos Estados Unidos."],
            ["IBGE", "Consulta pública da lista de cidades para a área de entrega. Nenhum dado pessoal é enviado."],
            ["WhatsApp (Meta)", "Os botões de pedido abrem o aplicativo do próprio usuário com a mensagem pronta. O Florescer não envia dados ao WhatsApp."],
          ]}
        />
        <p>Também podemos compartilhar dados quando a lei ou uma autoridade competente exigir.</p>
      </>
    ),
  },
  {
    id: "internacional",
    title: "Transferência internacional",
    body: <p>Parte do processamento das páginas acontece em servidores da Vercel nos Estados Unidos. Essa transferência é feita para executar o contrato com você e com provedores que adotam medidas de segurança compatíveis com a LGPD (art. 33). O banco de dados e as fotos ficam no Brasil.</p>,
  },
  {
    id: "cookies",
    title: "Cookies e armazenamento no navegador",
    body: (
      <>
        <p>Usamos apenas cookies necessários para o sistema funcionar e para lembrar suas preferências. <b>Não usamos cookies de publicidade nem de rastreamento de terceiros.</b></p>
        <Table
          rows={[
            ["Sessão de login", "Mantém você conectado com segurança."],
            ["Floricultura ativa", "Lembra qual loja você está usando, se tiver mais de uma."],
            ["Tema e menu", "Lembram o tema claro ou escuro e se o menu está recolhido."],
            ["Primeiros passos", "Lembra se você ocultou o checklist do Início."],
            ["Contagem da vitrine", "Registro temporário no navegador do visitante, apagado ao fechar a aba, para não contar a mesma visita duas vezes."],
          ]}
        />
      </>
    ),
  },
  {
    id: "retencao",
    title: "Por quanto tempo guardamos",
    body: (
      <ul>
        <li>Os dados da conta e da floricultura ficam guardados enquanto a conta estiver ativa.</li>
        <li>Depois do encerramento, você tem 30 dias para pedir a exportação. Em seguida, os dados são excluídos, salvo o que a lei obrigar a manter pelo prazo legal.</li>
        <li>Fotos e registros excluídos pela floricultura são removidos do sistema.</li>
      </ul>
    ),
  },
  {
    id: "direitos",
    title: "Seus direitos",
    body: (
      <>
        <p>Pela LGPD (art. 18), você pode pedir:</p>
        <ul>
          <li>confirmação de que tratamos seus dados e acesso a eles;</li>
          <li>correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei;</li>
          <li>portabilidade dos dados;</li>
          <li>informação sobre com quem compartilhamos;</li>
          <li>revisão do consentimento, quando ele for a base legal.</li>
        </ul>
        <p>Responderemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </>
    ),
  },
  {
    id: "seguranca",
    title: "Como protegemos os dados",
    body: (
      <ul>
        <li>Conexão sempre criptografada (HTTPS).</li>
        <li>Cada floricultura só enxerga os próprios dados: o isolamento é aplicado direto no banco de dados, e não apenas nas telas.</li>
        <li>Senhas guardadas de forma criptografada pelo provedor de autenticação. Nem a equipe do {LEGAL.brand} tem acesso a elas.</li>
        <li>Acesso por pessoa, com papéis (dono, administrador, equipe) definidos pela floricultura.</li>
      </ul>
    ),
  },
  {
    id: "menores",
    title: "Crianças e adolescentes",
    body: <p>O {LEGAL.brand} é destinado a empresas e a maiores de 18 anos. Não coletamos intencionalmente dados de crianças e adolescentes.</p>,
  },
  {
    id: "contato",
    title: "Contato e encarregado de dados",
    body: (
      <>
        <p>Para exercer seus direitos ou tirar dúvidas sobre privacidade, fale com o encarregado de dados de {legalEntity()} {contactLine()}.</p>
        <p>Esta Política pode ser atualizada. A data da última versão fica no topo da página, e mudanças relevantes serão avisadas. Veja também os <Link href="/termos" className="font-medium text-brand-700 underline">Termos de Uso</Link>.</p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Política de Privacidade"
      other={{ href: "/termos", label: "Termos de Uso" }}
      intro={<p>Esta Política explica, em linguagem simples, quais dados pessoais o {LEGAL.brand} trata, para quê, com quem compartilha e como você exerce seus direitos, de acordo com a Lei Geral de Proteção de Dados (LGPD).</p>}
      sections={sections}
    />
  );
}
