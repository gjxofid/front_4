import { confirmInput, confirmPayment } from "@/kit/payments";
import { defineRoute, errors } from "@/kit/validation";
import { db } from "@/server/db";
import { toss } from "@/server/payments";
import { currentUser } from "@/server/route";

/** 토스 결제창 성공 후 /checkout/success 페이지가 부른다. 금액은 주문에 저장된 값과 비교한다. */
export const POST = defineRoute({ body: confirmInput }, async ({ req, body }) => {
  const me = await currentUser(req);
  const client = toss();
  if (!client) throw errors.upstream("결제 설정이 없어요.");
  const order = await confirmPayment(db(), client, { ...body, userId: me.id });
  return { orderNumber: order.orderNumber, status: order.status };
});
