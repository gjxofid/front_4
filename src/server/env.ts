import "server-only";
import { z } from "zod";
import { createEnv } from "@/kit/validation";

const schema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "32자 이상 (openssl rand -base64 32)"),
  BETTER_AUTH_URL: z.url().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
  VERCEL: z.string().optional(),
  // 결제 (없으면 결제 버튼이 꺼진다)
  TOSS_SECRET_KEY: z.string().optional(),
  // 업로드 (없으면 개발에서는 public/uploads, Vercel에서는 사진 업로드 꺼짐)
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_BASE_URL: z.url().optional(),
});

let cached: z.output<typeof schema> | undefined;

/** 서버 모드에서만 호출된다. 빠진 값이 있으면 어떤 키인지 알려 주고 멈춘다. */
export function env() {
  cached ??= createEnv(schema);
  return cached;
}

export function baseUrl(): string {
  const e = env();
  if (e.BETTER_AUTH_URL) return e.BETTER_AUTH_URL;
  if (e.VERCEL_PROJECT_PRODUCTION_URL) return `https://${e.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
