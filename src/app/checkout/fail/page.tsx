import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PayFail } from "@/components/server/PayFail";
import { SERVER_MODE } from "@/lib/mode";

export const metadata: Metadata = { title: "결제 실패", robots: { index: false } };

export default function Page() {
  if (!SERVER_MODE) notFound();
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />}>
      
      <PayFail />
    </Suspense>
  );
}
