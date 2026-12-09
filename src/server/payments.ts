import "server-only";
import { createTossClient } from "@/kit/payments";
import { env } from "./env";

let client: ReturnType<typeof createTossClient> | null | undefined;

/** 토스 시크릿 키가 없으면 null → 결제 기능 꺼짐. 라이브 키는 받지 않는다(포트폴리오). */
export function toss() {
  if (client !== undefined) return client;
  const key = env().TOSS_SECRET_KEY;
  client = key ? createTossClient({ secretKey: key }) : null;
  return client;
}
