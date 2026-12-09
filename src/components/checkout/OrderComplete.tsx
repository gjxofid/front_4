"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getProduct } from "@/data/products";
import { formatWon } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/order";
import { SERVER_MODE } from "@/lib/mode";
import { useOrders } from "@/store/orders";
import { ServerOrderComplete } from "../server/ServerOrderComplete";
import { Totals } from "../cart/Totals";
import { ProductPreview } from "../preview/ProductPreview";

export function OrderComplete() {
  return SERVER_MODE ? <ServerOrderComplete /> : <DemoOrderComplete />;
}

function DemoOrderComplete() {
  const id = useSearchParams().get("id");
  const hydrated = useOrders((s) => s.hydrated);
  const order = useOrders((s) => s.orders.find((o) => o.id === id));

  if (!hydrated) return <div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />;

  if (!order) {
    return (
      <div className="rounded-[20px] border border-dashed border-line-strong px-6 py-20 text-center">
        <h1 className="text-xl font-semibold">주문을 찾을 수 없어요</h1>
        <p className="mt-2 text-[14px] text-muted">주문 기록은 주문한 브라우저에만 저장돼요.</p>
        <Link href="/products" className="mt-5 inline-block rounded-full bg-fg px-5 py-2.5 text-[15px] text-white hover:bg-fg/85">
          상품 보러 가기
        </Link>
      </div>
    );
  }

  const placed = new Date(order.createdAt).toLocaleString("ko-KR", { dateStyle: "long", timeStyle: "short" });

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <CircleCheck size={44} aria-hidden="true" className="mx-auto text-ok" />
        <h1 className="mt-4 text-[28px] font-bold tracking-tight">가상 주문이 완료됐어요</h1>
        <p className="mt-2 text-muted">실제로 결제되거나 배송되지 않아요. 흐름을 끝까지 둘러봐 주셔서 고마워요.</p>
      </div>

      <section aria-label="주문 정보" className="mt-10 rounded-[20px] border border-line bg-surface p-6 sm:p-8">
        <dl className="grid grid-cols-[6.5rem_1fr] gap-y-2 text-[15px]">
          <dt className="text-muted">주문 번호</dt>
          <dd className="tabular font-semibold">{order.id}</dd>
          <dt className="text-muted">주문 일시</dt>
          <dd>{placed}</dd>
          <dt className="text-muted">결제 수단</dt>
          <dd>{PAYMENT_METHODS[order.payment]} (가상)</dd>
          <dt className="text-muted">받는 분</dt>
          <dd>
            {order.shipping.name} · <span className="tabular">{order.shipping.phone}</span>
          </dd>
          <dt className="text-muted">배송지</dt>
          <dd>{order.shipping.address}</dd>
          {order.shipping.memo && (
            <>
              <dt className="text-muted">배송 메모</dt>
              <dd>{order.shipping.memo}</dd>
            </>
          )}
        </dl>

        <h2 className="mt-8 border-t border-line pt-6 font-semibold">주문 상품</h2>
        <ul className="mt-3 divide-y divide-line">
          {order.items.map((item) => {
            const p = getProduct(item.slug);
            return (
              <li key={`${item.slug}-${item.summary}`} className="flex items-center gap-4 py-3">
                {p && (
                  <div className="grid h-14 w-16 shrink-0 place-items-center rounded-lg bg-surface-2 p-1.5">
                    <ProductPreview decorative product={p} selection={item.selection} className="w-full" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {item.name} <span className="tabular text-muted">× {item.qty}</span>
                  </p>
                  <p className="text-[13px] text-muted">{item.summary}</p>
                </div>
                <p className="tabular shrink-0">{formatWon(item.unitPrice * item.qty)}</p>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 border-t border-line pt-4">
          <Totals totals={order.totals} showFreeShippingHint={false} />
        </div>
      </section>

      <div className="mt-8 flex justify-center">
        <Link
          href="/products"
          className="inline-flex h-12 items-center rounded-full bg-fg px-6 font-medium text-white hover:bg-fg/85"
        >
          계속 둘러보기
        </Link>
      </div>
    </div>
  );
}
