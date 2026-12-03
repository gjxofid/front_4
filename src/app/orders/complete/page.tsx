import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderComplete } from "@/components/checkout/OrderComplete";

export const metadata: Metadata = { title: "주문 완료", robots: { index: false } };

// The order lives in this browser's storage and is picked by ?id=, so it renders on the client.
export default function OrderCompletePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />}>
      <OrderComplete />
    </Suspense>
  );
}
