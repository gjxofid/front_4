import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = { title: "주문하기", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <h1 className="mb-6 text-[28px] font-bold tracking-tight">주문하기</h1>
      <CheckoutForm />
    </>
  );
}
