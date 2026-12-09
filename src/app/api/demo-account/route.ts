import { randomBytes } from "node:crypto";
import { clientIp, createRateLimit, memoryStore } from "@/kit/api-proxy";
import { defineRoute } from "@/kit/validation";
import { auth } from "@/server/auth";
import { assertServerMode } from "@/server/route";

// IP당 1시간에 5개 (인스턴스별 메모리 카운터라 대략적인 제한)
const limit = createRateLimit("demo-account", { store: memoryStore(), limit: 5, windowMs: 3600_000 });

/**
 * "데모 계정으로 체험": 방문자마다 새 계정을 만든다.
 * 하나의 공유 계정을 쓰면 다른 방문자의 주문·후기가 섞이고, 누군가 쓴 글이 모두에게 "데모 계정"으로 보이게 된다.
 * 비밀번호는 서버에서 무작위로 만들고 아무에게도 보여주지 않는다(세션 쿠키로만 로그인 유지).
 */
export const POST = defineRoute({}, async ({ req }) => {
  assertServerMode();
  await limit.check(clientIp(req));
  const id = randomBytes(5).toString("hex");
  return auth().api.signUpEmail({
    body: { email: `demo-${id}@demo.tageonso.invalid`, password: randomBytes(24).toString("base64url"), name: `체험 손님 ${id.slice(0, 4).toUpperCase()}` },
    headers: req.headers,
    asResponse: true,
  });
});
