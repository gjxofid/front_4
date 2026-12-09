import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { clientIp, createRateLimit, memoryStore } from "@/kit/api-proxy";
import { defineRoute } from "@/kit/validation";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { assertServerMode } from "@/server/route";
import { user } from "@/server/schema";

const limit = createRateLimit("demo-admin", { store: memoryStore(), limit: 5, windowMs: 3600_000 });

/**
 * "관리자 화면 둘러보기": 방문자마다 새 계정을 만들고 읽기 전용(viewer) 역할을 준다.
 * 진짜 관리자 권한(주문 취소·역할 변경)은 주지 않고, 다른 사람의 개인정보는 가려서 보여준다.
 */
export const POST = defineRoute({}, async ({ req }) => {
  assertServerMode();
  await limit.check(clientIp(req));
  const id = randomBytes(5).toString("hex");
  const email = `demo-admin-${id}@demo.tageonso.invalid`;
  const res = await auth().api.signUpEmail({
    body: { email, password: randomBytes(24).toString("base64url"), name: `데모 관리자 ${id.slice(0, 4).toUpperCase()}` },
    headers: req.headers,
    asResponse: true,
  });
  if (res.ok) await db().update(user).set({ role: "viewer" }).where(eq(user.email, email));
  return res;
});
