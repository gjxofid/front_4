"use client";

import { Info, Sparkles } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient, authErrorMessage } from "@/kit/auth/client";
import { safeNextPath } from "@/lib/safe-next";

type Mode = "signIn" | "signUp";

/** 서버 모드 로그인: 이메일·비밀번호, 또는 방문자마다 새로 만드는 데모 계정 */
export function ServerLoginForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"), "/account");
  const { data: session, isPending } = authClient.useSession();
  const [mode, setMode] = useState<Mode>("signIn");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"form" | "demo" | null>(null);

  useEffect(() => {
    if (!isPending && session) router.replace(next);
  }, [isPending, session, next, router]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setError("");
    setBusy("form");
    const { error } =
      mode === "signUp"
        ? await authClient.signUp.email({ email, password, name: String(f.get("name") ?? "").trim() || email.split("@")[0]! })
        : await authClient.signIn.email({ email, password });
    setBusy(null);
    if (error) {
      setError(authErrorMessage(error));
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function demo() {
    setError("");
    setBusy("demo");
    const res = await fetch("/api/demo-account", { method: "POST" });
    if (!res.ok) {
      setBusy(null);
      setError(res.status === 429 ? "데모 계정을 너무 많이 만들었어요. 잠시 후 다시 시도해 주세요." : "데모 계정을 만들지 못했어요.");
      return;
    }
    // 새 세션 쿠키를 모든 화면이 다시 읽도록 전체 이동
    window.location.assign(next);
  }

  const field = "h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-[16px] focus:border-fg";

  return (
    <div className="mx-auto max-w-md rounded-[24px] border border-line bg-surface p-6 sm:p-8">
      <h1 className="text-[26px] font-bold tracking-tight">{mode === "signUp" ? "회원가입" : "로그인"}</h1>

      <button
        type="button"
        onClick={demo}
        disabled={busy !== null}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        <Sparkles size={17} aria-hidden="true" />
        {busy === "demo" ? "데모 계정 만드는 중…" : "가입 없이 데모 계정으로 체험"}
      </button>
      <p className="mt-2 text-center text-[13px] text-muted">방문할 때마다 새 체험 계정이 만들어져요. 다른 사람과 섞이지 않아요.</p>

      <div className="my-6 flex items-center gap-3 text-[13px] text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" /> 또는 이메일로 <span className="h-px flex-1 bg-line" />
      </div>

      <div role="group" aria-label="로그인 방식" className="mb-4 flex gap-2">
        {(["signIn", "signUp"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`h-9 rounded-full px-4 text-[14px] ${mode === m ? "bg-fg text-white" : "border border-line-strong hover:bg-surface-2"}`}
          >
            {m === "signIn" ? "로그인" : "회원가입"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        {mode === "signUp" && (
          <div>
            <label htmlFor="name" className="mb-1.5 block text-[14px] font-medium">
              이름 <span className="font-normal text-muted">(후기에는 첫 글자만 보여요)</span>
            </label>
            <input id="name" name="name" autoComplete="name" maxLength={30} className={field} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[14px] font-medium">
            이메일
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" className={field} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-[14px] font-medium">
            비밀번호 <span className="font-normal text-muted">(8자 이상)</span>
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete={mode === "signUp" ? "new-password" : "current-password"}
            className={field}
          />
        </div>
        {error && (
          <p role="alert" className="text-[14px] text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy !== null} className="h-12 w-full rounded-full bg-fg font-semibold text-white hover:bg-fg/85 disabled:opacity-60">
          {busy === "form" ? "처리 중…" : mode === "signUp" ? "가입하기" : "로그인"}
        </button>
      </form>

      <div className="mt-6 flex gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted">
        <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>포트폴리오용 가상 쇼핑몰이에요. 결제는 토스페이먼츠 테스트 모드라 실제로 돈이 나가지 않아요.</p>
      </div>
    </div>
  );
}
