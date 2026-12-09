import type { Metadata } from "next";
import { Suspense } from "react";
import { Orders } from "@/components/admin/Orders";

export const metadata: Metadata = { title: "주문" };

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />}>
      <Orders />
    </Suspense>
  );
}
