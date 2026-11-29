import { getOrgContext } from "@/lib/org";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, Empty, Input, PageHeader, Stat, Table } from "@/components/ui";
import { dateBR, money, num, todayISO } from "@/lib/format";
import { RankBars, TrendArea } from "@/components/charts";
import { ChartColumn, CreditCard, Store, TrendingDown, TrendingUp } from "lucide-react";

export const metadata = { title: "Relatórios" };

type OrderRow = {
  id: string; total: number; delivery_date: string; channel: string | null; payment_method: string | null; payment_status: string;
  fulfillment: string; status: string; delivery_fee: number; drivers: { name: string } | null;
  order_items: { description: string; quantity: number; unit_price: number; product_id: string | null }[];
};

function groupSum(rows: OrderRow[], key: (o: OrderRow) => string) {
  const m = new Map<string, { value: number; n: number }>();
  for (const o of rows) {
    const k = key(o);
    const cur = m.get(k) ?? { value: 0, n: 0 };
    m.set(k, { value: cur.value + Number(o.total), n: cur.n + 1 });
  }
  return [...m.entries()].map(([label, v]) => ({ label, value: v.value, extra: `(${v.n})` })).sort((a, b) => b.value - a.value);
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ de?: string; ate?: string }> }) {
  const sp = await searchParams;
  const de = sp.de ?? todayISO().slice(0, 8) + "01";
  const ate = sp.ate ?? todayISO();
  const { org } = await getOrgContext();
  const supabase = await createClient();

  const [{ data }, { data: losses }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, total, delivery_date, channel, payment_method, payment_status, fulfillment, status, delivery_fee, drivers(name), order_items(description, quantity, unit_price, product_id)")
      .eq("org_id", org.id)
      .neq("status", "cancelado")
      .gte("delivery_date", de)
      .lte("delivery_date", ate),
    supabase
      .from("stock_movements")
      .select("quantity, supplies(name, cost)")
      .eq("org_id", org.id)
      .eq("type", "perda")
      .gte("created_at", de)
      .lte("created_at", `${ate}T23:59:59`),
  ]);
  const orders = (data ?? []) as unknown as OrderRow[];
  const revenue = orders.reduce((a, o) => a + Number(o.total), 0);
  const received = orders.filter((o) => o.payment_status === "pago").reduce((a, o) => a + Number(o.total), 0);

  const products = new Map<string, { qty: number; value: number }>();
  for (const o of orders) for (const i of o.order_items) {
    const cur = products.get(i.description) ?? { qty: 0, value: 0 };
    products.set(i.description, { qty: cur.qty + i.quantity, value: cur.value + i.quantity * Number(i.unit_price) });
  }
  const topProducts = [...products.entries()].sort((a, b) => b[1].value - a[1].value).slice(0, 10);

  const lossRows = (losses ?? []) as unknown as { quantity: number; supplies: { name: string; cost: number } }[];
  const lossBySupply = new Map<string, number>();
  for (const l of lossRows) lossBySupply.set(l.supplies.name, (lossBySupply.get(l.supplies.name) ?? 0) + -Number(l.quantity) * Number(l.supplies.cost));
  const lossTotal = [...lossBySupply.values()].reduce((a, b) => a + b, 0);

  // faturamento por dia do período (até 92 dias para o gráfico ficar legível)
  const dayList: string[] = [];
  for (let d = new Date(`${de}T12:00:00Z`); d <= new Date(`${ate}T12:00:00Z`) && dayList.length < 92; d = new Date(d.getTime() + 86400000)) dayList.push(d.toISOString().slice(0, 10));
  const revByDay = new Map(dayList.map((d) => [d, 0]));
  for (const o of orders) if (revByDay.has(o.delivery_date)) revByDay.set(o.delivery_date, (revByDay.get(o.delivery_date) ?? 0) + Number(o.total));
  const revenueSeries = dayList.map((d) => ({ label: dateBR(d).slice(0, 5), value: revByDay.get(d) ?? 0 }));
  const lossRowsChart = [...lossBySupply.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));

  const deliveries = orders.filter((o) => o.fulfillment === "entrega");
  const byDriver = new Map<string, { n: number; fee: number }>();
  for (const o of deliveries.filter((o) => o.status === "entregue")) {
    const k = o.drivers?.name ?? "Sem entregador";
    const cur = byDriver.get(k) ?? { n: 0, fee: 0 };
    byDriver.set(k, { n: cur.n + 1, fee: cur.fee + Number(o.delivery_fee) });
  }

  return (
    <>
      <PageHeader title="Relatórios" subtitle="Considera a data de entrega/retirada dos pedidos não cancelados." />
      <form className="mb-6 flex flex-wrap items-end gap-2">
        <Input type="date" name="de" defaultValue={de} className="!w-44" aria-label="De" />
        <Input type="date" name="ate" defaultValue={ate} className="!w-44" aria-label="Até" />
        <Button variant="secondary">Atualizar</Button>
      </form>
      <div className="stagger-children grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Stat icon={TrendingUp} label="Faturamento" value={revenue} format="money" hint={`${orders.length} pedidos`} />
        <Stat icon={CreditCard} label="Recebido" value={received} format="money" hint={`a receber ${money(revenue - received)}`} />
        <Stat icon={ChartColumn} label="Ticket médio" value={orders.length ? revenue / orders.length : 0} format="money" />
        <Stat icon={TrendingDown} tone={lossTotal > 0 ? "warn" : "default"} label="Perdas de estoque" value={lossTotal} format="money" hint={revenue ? `${((lossTotal / revenue) * 100).toFixed(1)}% do faturamento` : undefined} />
      </div>
      <Card className="mt-6" icon={TrendingUp} title="Faturamento por dia" actions={<span className="text-xs text-stone-500">pela data de entrega/retirada</span>}>
        {orders.length === 0 ? <Empty>Sem pedidos no período.</Empty> : <TrendArea data={revenueSeries} name="Faturamento" height={240} />}
      </Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card icon={Store} title="Por canal de venda">
          {orders.length === 0 ? <Empty>Sem dados no período.</Empty> : <RankBars rows={groupSum(orders, (o) => o.channel ?? "Não informado")} />}
        </Card>
        <Card icon={CreditCard} title="Por forma de pagamento">
          {orders.length === 0 ? <Empty>Sem dados no período.</Empty> : <RankBars rows={groupSum(orders, (o) => o.payment_method ?? "Não informado")} />}
        </Card>
        <Card title="Produtos mais vendidos">
          {topProducts.length === 0 ? <Empty>Sem vendas no período.</Empty> : (
            <Table>
              <thead><tr><th>Produto</th><th className="text-right">Qtd</th><th className="text-right">Valor</th></tr></thead>
              <tbody>{topProducts.map(([name, v]) => <tr key={name}><td>{name}</td><td className="text-right">{v.qty}</td><td className="text-right">{money(v.value)}</td></tr>)}</tbody>
            </Table>
          )}
        </Card>
        <div className="space-y-6">
          <Card title="Entregas realizadas por entregador">
            {byDriver.size === 0 ? <Empty>Nenhuma entrega concluída.</Empty> : (
              <Table>
                <thead><tr><th>Entregador</th><th className="text-right">Entregas</th><th className="text-right">Taxas</th></tr></thead>
                <tbody>{[...byDriver.entries()].map(([n, v]) => <tr key={n}><td>{n}</td><td className="text-right">{v.n}</td><td className="text-right">{money(v.fee)}</td></tr>)}</tbody>
              </Table>
            )}
          </Card>
          <Card title="Perdas por insumo">
            {lossBySupply.size === 0 ? <Empty>Nenhuma perda registrada no período.</Empty> : <RankBars rows={lossRowsChart} max={6} />}
            <p className="mt-3 text-xs text-stone-500">{num(lossRows.length)} registro(s) de perda no período.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
