"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatWon } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { PageTitle, RangeTabs, useAdminData, type RangeId } from "./ui";

interface Kpi {
  current: number;
  previous: number;
  change: number;
  changeRate: number | null;
}
interface OverviewData {
  kpis: { revenue: Kpi; orders: Kpi; averageOrder: Kpi; customers: Kpi };
  series: { bucket: string; revenue: number; orders: number }[];
  topProducts: { slug: string; name: string; units: number; revenue: number }[];
  statuses: Record<string, number>;
}

const wonShort = (n: number) => (n >= 10000 ? `${Math.round(n / 10000).toLocaleString("ko-KR")}만` : n.toLocaleString("ko-KR"));
const label = (bucket: string) => `${Number(bucket.slice(5, 7))}/${Number(bucket.slice(8, 10))}`;

export function Overview() {
  const [range, setRange] = useState<RangeId>("30d");
  const { data, error } = useAdminData<OverviewData>(`/api/admin/overview?range=${range}`);

  return (
    <>
      <PageTitle title="개요">
        <RangeTabs value={range} onChange={setRange} />
      </PageTitle>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!data ? (
        <div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />
      ) : (
        <div className="space-y-6">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard title="매출" kpi={data.kpis.revenue} format={formatWon} />
            <KpiCard title="결제 건수" kpi={data.kpis.orders} format={(n) => `${n.toLocaleString("ko-KR")}건`} />
            <KpiCard title="객단가" kpi={data.kpis.averageOrder} format={formatWon} />
            <KpiCard title="구매 고객" kpi={data.kpis.customers} format={(n) => `${n.toLocaleString("ko-KR")}명`} />
          </ul>

          <section aria-labelledby="trend" className="rounded-[20px] border border-line bg-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="trend" className="font-semibold">매출 추이</h2>
              <p className="flex items-center gap-4 text-[13px] text-muted">
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-accent" aria-hidden="true" />매출</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-line-strong" aria-hidden="true" />결제 건수</span>
              </p>
            </div>
            <figure className="mt-4 h-64" aria-describedby="trend-table">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.series} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="bucket" tickFormatter={label} tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={false} axisLine={false} minTickGap={16} />
                  <YAxis yAxisId="won" tickFormatter={wonShort} tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={false} axisLine={false} width={44} />
                  <YAxis yAxisId="n" orientation="right" hide />
                  <Tooltip
                    formatter={(v, name) => (name === "revenue" ? [formatWon(Number(v)), "매출"] : [`${v}건`, "결제 건수"])}
                    labelFormatter={(b) => String(b)}
                    contentStyle={{ borderRadius: 12, border: "1px solid var(--line)", fontSize: 13 }}
                  />
                  <Bar yAxisId="n" dataKey="orders" fill="var(--line-strong)" radius={[3, 3, 0, 0]} maxBarSize={14} isAnimationActive={false} />
                  <Line yAxisId="won" dataKey="revenue" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </figure>
            {/* 차트를 볼 수 없는 사용자를 위한 같은 데이터 표 */}
            <table id="trend-table" className="sr-only">
              <caption>기간별 매출과 결제 건수</caption>
              <thead><tr><th>기간</th><th>매출</th><th>결제 건수</th></tr></thead>
              <tbody>{data.series.map((p) => <tr key={p.bucket}><td>{p.bucket}</td><td>{formatWon(p.revenue)}</td><td>{p.orders}</td></tr>)}</tbody>
            </table>
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section aria-labelledby="top" className="rounded-[20px] border border-line bg-surface p-5">
              <div className="flex items-baseline justify-between">
                <h2 id="top" className="font-semibold">많이 팔린 상품</h2>
                <Link href="/admin/products" className="text-[13px] text-muted hover:text-fg">전체 보기</Link>
              </div>
              {data.topProducts.length === 0 ? (
                <p className="mt-4 text-muted">이 기간에 결제된 주문이 없어요.</p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {data.topProducts.map((p, i) => {
                    const max = data.topProducts[0]!.revenue || 1;
                    return (
                      <li key={p.slug}>
                        <div className="flex justify-between gap-3 text-[14px]">
                          <span className="min-w-0 truncate"><span className="tabular text-muted">{i + 1}. </span>{p.name}</span>
                          <span className="tabular shrink-0">{formatWon(p.revenue)} <span className="text-muted">· {p.units}개</span></span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-surface-2" aria-hidden="true">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${(p.revenue / max) * 100}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <section aria-labelledby="status" className="rounded-[20px] border border-line bg-surface p-5">
              <h2 id="status" className="font-semibold">주문 상태</h2>
              <dl className="mt-4 space-y-2 text-[14px]">
                {["PAID", "PENDING", "CANCELED", "FAILED", "EXPIRED"].map((s) => (
                  <div key={s} className="flex justify-between">
                    <dt className="text-muted">{ORDER_STATUS_LABEL[s]}</dt>
                    <dd className="tabular">
                      <Link href={`/admin/orders?status=${s}`} className="hover:underline">{(data.statuses[s] ?? 0).toLocaleString("ko-KR")}건</Link>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      )}
    </>
  );
}

function KpiCard({ title, kpi, format }: { title: string; kpi: Kpi; format: (n: number) => string }) {
  const rate = kpi.changeRate;
  const up = kpi.change > 0;
  const flat = kpi.change === 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <li className="rounded-[18px] border border-line bg-surface p-4">
      <p className="text-[13px] text-muted">{title}</p>
      <p className="tabular mt-1 text-[20px] font-bold tracking-tight sm:text-[22px]">{format(kpi.current)}</p>
      <p className={`mt-1 flex items-center gap-1 text-[12px] ${flat ? "text-muted" : up ? "text-ok" : "text-danger"}`}>
        <Icon size={14} aria-hidden="true" />
        {rate === null ? "직전 기간 없음" : `${up ? "+" : ""}${(rate * 100).toFixed(1)}%`}
        <span className="text-muted">직전 기간 대비</span>
      </p>
    </li>
  );
}
