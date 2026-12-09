import { defineRoute } from "@/kit/validation";
import { createOrderInput, createShopOrder, customerKeyOf, listMyOrders } from "@/server/orders";
import { toss } from "@/server/payments";
import { currentUser } from "@/server/route";
import { errors } from "@/kit/validation";

export const POST = defineRoute({ body: createOrderInput, maxBodyBytes: 32 * 1024 }, async ({ req, body }) => {
  const me = await currentUser(req);
  if (!toss()) throw errors.upstream("결제 설정이 아직 없어요. (TOSS_SECRET_KEY)");
  const order = await createShopOrder(me.id, body);
  return { ...order, customerKey: customerKeyOf(me.id) };
});

export const GET = defineRoute({}, async ({ req }) => {
  const me = await currentUser(req);
  return { orders: await listMyOrders(me.id) };
});
