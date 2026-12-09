"use client";

import { CircleCheck, Clock } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatWon } from "@/lib/format";
import { ORDER_STATUS_LABEL, type ServerOrder } from "@/lib/order-status";
import { apiFetch } from "@/kit/validation/client";

export function ServerOrderComplete() {
  const orderNumber = useSearchParams().get("order") ?? "";
  const [order, setOrder] = useState<ServerOrder | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ order: ServerOrder }>(`/api/orders/${encodeURIComponent(orderNumber)}`)
      .then((r) => setOrder(r.order))
      .catch((e: Error) => setError(e.message));
  }, [orderNumber]);

  if (error) {
    return (
      <div className="rounded-[20px] border border-dashed border-line-strong px-6 py-20 text-center">
        <h1 className="text-xl font-semibold">주문을 찾을 수 없어요</h1>
        <p className="mt-2 text-[14px] text-muted">{error}</p>
        <Link href="/account" className="mt-5 inline-block rounded-full bg-fg px-5 py-2.5 text-[15px] text-white hover:bg-fg/85">
          주문 내역
        </Link>
      </div>
    );
  }
  if (!order) return <div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />;

  const paid = order.status === "PAID";
  const subtotal = order.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        {paid ? <CircleCheck size={44} aria-hidden="true" className="mx-auto text-ok" /> : <Clock size={44} aria-hidden="true" className="mx-auto text-muted" />}
        <h1 className="mt-4 text-[28px] font-bold tracking-tight">{paid ? "결제가 완료됐어요" : ORDER_STATUS_LABEL[order.status]}</h1>
        <p className="mt-2 text-muted">토스페이먼츠 테스트 결제라 실제로 돈이 나가거나 배송되지 않아요.</p>
      </div>

      <section aria-label="주문 정보" className="mt-10 rounded-[20px] border border-line bg-surface p-6 sm:p-8">
        <dl className="grid grid-cols-[6.5rem_1fr] gap-y-2 text-[15px]">
          <dt className="text-muted">주문 번호</dt>
          <dd className="tabular break-all font-semibold">{order.orderNumber}</dd>
          <dt className="text-muted">결제 일시</dt>
          <dd>{order.paidAt ? new Date(order.paidAt).toLocaleString("ko-KR", { dateStyle: "long", timeStyle: "short" }) : "-"}</dd>
          <dt className="text-muted">결제 수단</dt>
          <dd>{order.method ?? "-"} (테스트)</dd>
          {order.shipping && (
            <>
              <dt className="text-muted">받는 분</dt>
              <dd>
                {order.shipping.name} · <span className="tabular">{order.shipping.phone}</span>
              </dd>
              <dt className="text-muted">배송지</dt>
              <dd>{order.shipping.address}</dd>
            </>
          )}
        </dl>

        <ul className="mt-6 space-y-3 border-t border-line pt-5">
          {order.items.map((i) => (
            <li key={i.name} className="flex justify-between gap-3 text-[15px]">
              <Link href={`/products/${i.slug}`} className="min-w-0 hover:underline">
                {i.name} <span className="tabular text-muted">× {i.qty}</span>
              </Link>
              <span className="tabular shrink-0">{formatWon(i.unitPrice * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-1.5 border-t border-line pt-4 text-[15px]">
          <div className="flex justify-between"><dt className="text-muted">상품 금액</dt><dd className="tabular">{formatWon(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">배송비</dt><dd className="tabular">{order.shippingFee ? formatWon(order.shippingFee) : "무료"}</dd></div>
          <div className="flex justify-between pt-1 text-[17px] font-bold"><dt>결제 금액</dt><dd className="tabular">{formatWon(order.amount)}</dd></div>
        </dl>
      </section>

      {paid && (
        <p className="mt-6 text-center text-[14px] text-muted">
          상품 페이지에서 <strong className="font-medium text-fg">구매 후기</strong>를 남길 수 있어요.
        </p>
      )}
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/account" className="rounded-full border border-line-strong px-5 py-2.5 hover:bg-surface-2">주문 내역</Link>
        <Link href="/products" className="rounded-full bg-fg px-5 py-2.5 text-white hover:bg-fg/85">계속 쇼핑하기</Link>
      </div>
    </div>
  );
}
