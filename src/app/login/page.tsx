import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/account/LoginForm";

export const metadata: Metadata = { title: "로그인", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="py-6 sm:py-12">
      <Suspense fallback={<div className="mx-auto h-96 max-w-md animate-pulse rounded-[24px] bg-surface-2" aria-hidden="true" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
