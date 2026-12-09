import "server-only";
import { join } from "node:path";
import { createUploader, localDriver, s3Driver, type LocalDriver } from "@/kit/upload";
import { env } from "./env";

type Uploader = ReturnType<typeof createUploader>;
let state: { uploader: Uploader | null; local: LocalDriver | null } | undefined;

export const REVIEW_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * S3 설정이 있으면 S3 호환 저장소(R2 등), 없으면 개발 환경에서만 .uploads 폴더(/api/uploads/files로 내보냄).
 * Vercel인데 S3 설정이 없으면 사진 업로드를 끈다(null).
 */
export function uploads() {
  if (state) return state;
  const e = env();
  if (e.S3_ENDPOINT && e.S3_BUCKET && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY && e.S3_PUBLIC_BASE_URL) {
    const driver = s3Driver({
      endpoint: e.S3_ENDPOINT,
      region: e.S3_REGION,
      bucket: e.S3_BUCKET,
      accessKeyId: e.S3_ACCESS_KEY_ID,
      secretAccessKey: e.S3_SECRET_ACCESS_KEY,
      publicBaseUrl: e.S3_PUBLIC_BASE_URL,
    });
    state = { uploader: createUploader({ driver, prefix: "reviews", maxBytes: REVIEW_PHOTO_MAX_BYTES }), local: null };
  } else if (!e.VERCEL) {
    const local = localDriver({
      dir: join(process.cwd(), ".uploads"),
      publicPath: "/api/uploads/files",
      uploadPath: "/api/uploads/local",
      secret: `${e.BETTER_AUTH_SECRET}:uploads`,
      maxBytes: REVIEW_PHOTO_MAX_BYTES,
    });
    state = { uploader: createUploader({ driver: local, prefix: "reviews", maxBytes: REVIEW_PHOTO_MAX_BYTES }), local };
  } else {
    state = { uploader: null, local: null };
  }
  return state;
}
