"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatWon } from "@/lib/format";
import { CATEGORY_LABELS, type Category } from "@/lib/types";
import { PageTitle, RangeTabs, useAdminData, type RangeId } from "./ui";

interface Product {
  slug: string; name: string; category: Category; startingPrice: number; defaultStock: number;
  lowStock: { group: string; choice: string; stock: number }[]; units: number; revenue: number;
}

export function Products() {
  const [range, setRange] = useState<RangeId>("30d");
  const { data, error } = useAdminData<{ products: Product[] }>(`/api/admin/products?range=${range}`);
  const low = data?.products.filter((p) => p.lowStock.length > 0).length ?? 0;

  return (
    <>
      <PageTitle title="상품·재고">
        <RangeTabs value={range} onChange={setRange} />
      </PageTitle>
      <p className="mb-4 text-[14px] text-muted">
        판매 수량·매출은 선택한 기간의 결제 완료 주문 기준이에요. 재고는 상품 데이터 파일(<code className="rounded bg-surface-2 px-1 text-[13px]">src/data/products.ts</code>)의 부품별 재고이고, 주문해도 줄지 않아요(가상 쇼핑몰).
      </p>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!data ? (
        <div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />
      ) : (
        <>
          {low > 0 && (
            <p className="mb-4 flex items-center gap-2 rounded-2xl bg-[#fff6e5] px-4 py-3 text-[14px]">
              <AlertTriangle size={16} aria-hidden="true" className="shrink-0 text-[#8a5a00]" />
              재고가 5개 이하인 옵션이 있는 상품 {low}개
            </p>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.products.map((p) => (
              <li key={p.slug} className="flex flex-col rounded-[18px] border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] text-muted">{CATEGORY_LABELS[p.category]}</p>
                    <Link href={`/products/${p.slug}`} className="font-semibold hover:underline">{p.name}</Link>
                  </div>
                  <p className="tabular shrink-0 text-[13px] text-muted">{formatWon(p.startingPrice)}~</p>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[14px]">
                  <div className="rounded-xl bg-surface-2 px-3 py-2"><dt className="text-[12px] text-muted">판매</dt><dd className="tabular font-semibold">{p.units.toLocaleString("ko-KR")}개</dd></div>
                  <div className="rounded-xl bg-surface-2 px-3 py-2"><dt className="text-[12px] text-muted">매출</dt><dd className="tabular font-semibold">{formatWon(p.revenue)}</dd></div>
                </dl>
                {p.lowStock.length > 0 && (
                  <ul className="mt-3 space-y-1 text-[13px]" aria-label={`${p.name} 재고 부족 옵션`}>
                    {p.lowStock.map((l) => (
                      <li key={`${l.group}-${l.choice}`} className="flex justify-between">
                        <span className="text-muted">{l.group} · {l.choice}</span>
                        <span className={`tabular font-medium ${l.stock === 0 ? "text-danger" : "text-[#8a5a00]"}`}>{l.stock === 0 ? "품절" : `${l.stock}개`}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
