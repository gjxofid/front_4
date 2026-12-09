import type { Metadata } from "next";
import { Products } from "@/components/admin/Products";

export const metadata: Metadata = { title: "상품·재고" };

export default function AdminProductsPage() {
  return <Products />;
}
