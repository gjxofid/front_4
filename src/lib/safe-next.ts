/** 로그인 후 돌아갈 주소: 같은 사이트 경로만 ("/account" O, "//evil.example"·"https://…" X) */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}
