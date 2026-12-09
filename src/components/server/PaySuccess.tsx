"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/kit/validation/client";
import { useCart } from "@/store/cart";

/**
 * 토스 결제창이 돌려보낸 주소 (?paymentKey&orderId&amount).
 * 서버가 주문 금액과 비교한 뒤 승인한다. 새로고침해도 서버가 같은 결과를 돌려준다(멱등).
 */
export function PaySuccess() {
  const params = useSearchParams();
  const router = useRouter();
  const clearCart = useCart((s) => s.clear);
  const [error, setError] = useState("");
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const body = { paymentKey: params.get("paymentKey"), orderId: params.get("orderId"), amount: params.get("amount") };
    apiFetch<{ orderNumber: string; status: string }>("/api/payments/confirm", { method: "POST", json: body })
      .then((r) => {
        clearCart();
        router.replace(`/orders/complete?order=${r.orderNumber}`);
      })
      .catch((e: Error) => setError(e.message));
  }, [params, router, clearCart]);

  if (error) {
    return (
      <div role="alert" className="mx-auto max-w-lg rounded-[20px] border border-danger/30 bg-[#fdf1f0] px-6 py-10 text-center">
        <h1 className="text-xl font-semibold text-danger">결제를 완료하지 못했어요</h1>
        <p className="mt-2">{error}</p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/account" className="rounded-full border border-line-strong px-5 py-2.5 hover:bg-surface">
            주문 내역
          </Link>
          <Link href="/cart" className="rounded-full bg-fg px-5 py-2.5 text-white hover:bg-fg/85">
            장바구니
          </Link>
        </div>
      </div>
    );
  }
  return (
    <p role="status" className="rounded-[20px] bg-surface-2 px-6 py-16 text-center text-muted">
      결제를 확인하고 있어요…
    </p>
  );
}
