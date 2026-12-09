"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

/** 토스 결제창 실패·취소 (?code&message&orderId). 주문은 결제 대기로 남아 다시 결제할 수 있다. */
export function PayFail() {
  const p = useSearchParams();
  const order = p.get("orderId");
  const canceled = p.get("code") === "PAY_PROCESS_CANCELED";
  return (
    <div className="mx-auto max-w-lg rounded-[20px] border border-line bg-surface px-6 py-10 text-center">
      <h1 className="text-xl font-semibold">{canceled ? "결제를 취소했어요" : "결제가 완료되지 않았어요"}</h1>
      {!canceled && p.get("message") && <p className="mt-2 text-muted">{p.get("message")}</p>}
      <div className="mt-5 flex justify-center gap-3">
        {order && /^[A-Za-z0-9_-]{6,64}$/.test(order) && (
          <Link href={`/checkout/pay?order=${order}`} className="rounded-full bg-fg px-5 py-2.5 text-white hover:bg-fg/85">
            다시 결제하기
          </Link>
        )}
        <Link href="/cart" className="rounded-full border border-line-strong px-5 py-2.5 hover:bg-surface-2">
          장바구니
        </Link>
      </div>
    </div>
  );
}
