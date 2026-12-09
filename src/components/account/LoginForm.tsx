"use client";

import { Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DEFAULT_NICKNAME, NICKNAME_MAX, nicknameError } from "@/lib/account";
import { SERVER_MODE } from "@/lib/mode";
import { safeNextPath } from "@/lib/safe-next";
import { useAccount } from "@/store/account";
import { ServerLoginForm } from "./ServerLoginForm";

export function LoginForm() {
  return SERVER_MODE ? <ServerLoginForm /> : <DemoLoginForm />;
}

function DemoLoginForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"), "/account");
  const user = useAccount((s) => s.user);
  const hydrated = useAccount((s) => s.hydrated);
  const login = useAccount((s) => s.login);
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);

  // already logged in: go straight on
  useEffect(() => {
    if (hydrated && user) router.replace(next);
  }, [hydrated, user, next, router]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const err = nicknameError(nickname);
    setError(err);
    if (err) return;
    login(nickname);
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-md rounded-[24px] border border-line bg-surface p-6 sm:p-8">
      <h1 className="text-[26px] font-bold tracking-tight">로그인</h1>
      <div className="mt-4 flex gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-[14px] leading-relaxed">
        <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
        <p>
          포트폴리오용 <strong className="font-semibold">데모 로그인</strong>이에요. 비밀번호나 이메일은 받지 않고, 닉네임만 이
          브라우저에 저장해요.
        </p>
      </div>

      <label htmlFor="nickname" className="mt-6 mb-1.5 flex items-baseline gap-2 text-[14px] font-medium">
        닉네임 <span className="font-normal text-muted">(선택)</span>
      </label>
      <input
        id="nickname"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        maxLength={NICKNAME_MAX + 8}
        placeholder={DEFAULT_NICKNAME}
        autoComplete="nickname"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "nickname-error" : "nickname-hint"}
        className={`h-12 w-full rounded-xl border bg-surface px-4 text-[16px] placeholder:text-muted/70 ${
          error ? "border-danger" : "border-line-strong focus:border-fg"
        }`}
      />
      {error ? (
        <p id="nickname-error" role="alert" className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : (
        <p id="nickname-hint" className="mt-1.5 text-[13px] text-muted">
          비워 두면 ‘{DEFAULT_NICKNAME}’으로 시작해요.
        </p>
      )}

      <button
        type="submit"
        className="mt-6 h-12 w-full rounded-full bg-fg font-semibold text-white transition-colors hover:bg-fg/85"
      >
        데모 계정으로 시작하기
      </button>
    </form>
  );
}
