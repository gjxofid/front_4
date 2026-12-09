import "server-only";
import { SERVER_MODE } from "@/lib/mode";
import { requireUser } from "@/kit/auth";
import { errors } from "@/kit/validation";
import { auth } from "./auth";

/** 데모 모드에서는 서버 API가 없는 것처럼 404 */
export function assertServerMode() {
  if (!SERVER_MODE) throw errors.notFound();
}

export async function currentUser(req: Request) {
  assertServerMode();
  return requireUser(auth(), req);
}
