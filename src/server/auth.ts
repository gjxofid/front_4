import "server-only";
import { createAuth } from "@/kit/auth";
import { db } from "./db";
import { baseUrl, env } from "./env";

let instance: ReturnType<typeof createAuth> | undefined;

export function auth() {
  instance ??= createAuth({
    db: db(),
    secret: env().BETTER_AUTH_SECRET,
    baseURL: baseUrl(),
    // Vercel 미리보기 배포 주소에서도 로그인되게
    trustedOrigins: env().VERCEL ? ["https://*.vercel.app"] : undefined,
  });
  return instance;
}
