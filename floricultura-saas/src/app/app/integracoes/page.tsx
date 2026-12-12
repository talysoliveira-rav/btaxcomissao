import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck, CircleMinus, PlugZap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/platform-admin";
import { Badge, ButtonLink, Card, Empty, PageHeader, Stat, Table } from "@/components/ui";

export const metadata = { title: "Integrações" };
export const dynamic = "force-dynamic";

type Log = {
  id: number; created_at: string; provider: string; event: string; status: "success" | "error" | "skipped";
  http_status: number | null; lead_name: string | null; lead_email: string | null; lead_phone: string | null;
  plan: string | null; external_id: string | null; duration_ms: number | null; error: string | null;
  request: unknown; response: unknown;
};

const EVENT: Record<string, string> = { lead_checkout: "Checkout iniciado", lead_assinante: "Assinante", lead_novoLead: "Novo lead" };
const STATUS = {
  success: { label: "Enviado", cls: "bg-emerald-50 text-emerald-700", Icon: CircleCheck },
  error: { label: "Falhou", cls: "bg-red-50 text-red-700", Icon: CircleAlert },
  skipped: { label: "Não enviado", cls: "bg-amber-50 text-amber-700", Icon: CircleMinus },
};
const FILTERS = [["", "Todos"], ["success", "Enviados"], ["error", "Falhas"], ["skipped", "Não enviados"]] as const;

const when = (d: string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!(await isPlatformAdmin())) notFound();
  const { status } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("integration_logs").select("*").order("created_at", { ascending: false }).limit(200);
  if (status && status in STATUS) q = q.eq("status", status);
  const [{ data }, { data: all }] = await Promise.all([
    q,
    supabase.from("integration_logs").select("status, created_at").gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()),
  ]);
  const logs = (data ?? []) as Log[];
  const week = (all ?? []) as { status: string }[];
  const count = (s: string) => week.filter((r) => r.status === s).length;
  const rate = week.length ? Math.round((count("success") / week.length) * 100) : null;

  return (
    <>
      <PageHeader
        title="Integrações"
        subtitle="Envios de leads para o CRM RavOpero: data, hora, lead e resultado. Visível só para admins de integração."
        actions={FILTERS.map(([v, l]) => (
          <ButtonLink key={v} variant={(status ?? "") === v ? "primary" : "secondary"} href={v ? `?status=${v}` : "?"}>{l}</ButtonLink>
        ))}
      />
      <div className="stagger-children mb-6 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Stat icon={PlugZap} label="Envios (7 dias)" value={week.length} />
        <Stat icon={CircleCheck} label="Enviados" value={count("success")} hint={rate === null ? undefined : `${rate}% de sucesso`} />
        <Stat icon={CircleAlert} tone={count("error") ? "warn" : "default"} label="Falhas" value={count("error")} />
        <Stat icon={CircleMinus} label="Não enviados" value={count("skipped")} hint="sem chave configurada" />
      </div>
      <Card title="Últimos envios" icon={PlugZap}>
        {logs.length === 0 ? (
          <Empty icon={PlugZap} title="Nenhum envio ainda">Quando alguém preencher o formulário do checkout, o envio para o RavOpero aparece aqui.</Empty>
        ) : (
          <Table>
            <thead>
              <tr><th>Data e hora</th><th>Lead</th><th>Etapa</th><th>Resultado</th><th className="text-right">Detalhes</th></tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const s = STATUS[l.status];
                return (
                  <tr key={l.id} className="align-top">
                    <td className="whitespace-nowrap tabular-nums text-stone-600">{when(l.created_at)}</td>
                    <td>
                      <p className="font-medium text-stone-900">{l.lead_name ?? "—"}</p>
                      <p className="text-xs text-stone-500">{l.lead_email}{l.lead_phone ? ` · ${l.lead_phone}` : ""}</p>
                    </td>
                    <td className="whitespace-nowrap">
                      {EVENT[l.event] ?? l.event}
                      {l.plan && <span className="block text-xs text-stone-500">plano {l.plan}</span>}
                    </td>
                    <td>
                      <Badge className={s.cls}><s.Icon className="mr-1 h-3 w-3" aria-hidden />{s.label}</Badge>
                      <p className="mt-1 text-xs text-stone-500">
                        {l.http_status ? `HTTP ${l.http_status}` : ""}{l.duration_ms != null ? ` · ${l.duration_ms} ms` : ""}
                      </p>
                      {l.error && <p className="mt-0.5 max-w-xs text-xs text-red-700">{l.error}</p>}
                      {l.external_id && <p className="mt-0.5 text-xs text-stone-500">negócio {l.external_id.slice(0, 8)}…</p>}
                    </td>
                    <td className="text-right">
                      <details className="inline-block text-left">
                        <summary className="cursor-pointer text-xs font-medium text-brand-700">ver dados</summary>
                        <pre className="mt-2 max-h-64 max-w-[26rem] overflow-auto rounded-lg bg-stone-100 p-2 text-[11px] leading-snug text-stone-700">
                          {JSON.stringify({ enviado: l.request, resposta: l.response }, null, 2)}
                        </pre>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <p className="mt-4 text-center text-xs text-stone-400">Mostra os 200 envios mais recentes. <Link href="/app" className="underline">Voltar ao início</Link></p>
    </>
  );
}
