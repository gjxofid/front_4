import { tossWebhookHandler } from "@/kit/payments";
import { SERVER_MODE } from "@/lib/mode";
import { db } from "@/server/db";
import { toss } from "@/server/payments";

/** 토스 개발자센터 웹훅 주소: https://<도메인>/api/payments/webhook (PAYMENT_STATUS_CHANGED) */
export async function POST(req: Request) {
  const client = SERVER_MODE ? toss() : null;
  if (!client) return new Response(null, { status: 404 });
  return tossWebhookHandler(db(), client)(req);
}
