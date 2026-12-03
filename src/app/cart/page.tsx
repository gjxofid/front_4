import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "장바구니", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <h1 className="mb-6 text-[28px] font-bold tracking-tight">장바구니</h1>
      <CartView />
    </>
  );
}
