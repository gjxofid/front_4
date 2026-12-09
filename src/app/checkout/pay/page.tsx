import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PayStep } from "@/components/server/PayStep";
import { SERVER_MODE } from "@/lib/mode";

export const metadata: Metadata = { title: "결제", robots: { index: false } };

export default function Page() {
  if (!SERVER_MODE) notFound();
  return (
    <>
      <h1 className="mb-6 text-[28px] font-bold tracking-tight">결제</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />}>
        <PayStep />
      </Suspense>
    </>
  );
}
