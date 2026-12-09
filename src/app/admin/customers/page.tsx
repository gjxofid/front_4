import type { Metadata } from "next";
import { Suspense } from "react";
import { Customers } from "@/components/admin/Customers";

export const metadata: Metadata = { title: "고객" };

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />}>
      <Customers />
    </Suspense>
  );
}
