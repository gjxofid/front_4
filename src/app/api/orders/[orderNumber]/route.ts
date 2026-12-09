import { z } from "zod";
import { defineRoute } from "@/kit/validation";
import { customerKeyOf, getMyOrder } from "@/server/orders";
import { currentUser } from "@/server/route";

export const GET = defineRoute({ params: z.object({ orderNumber: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/) }) }, async ({ req, params }) => {
  const me = await currentUser(req);
  return { order: await getMyOrder(me.id, params.orderNumber), customerKey: customerKeyOf(me.id), customerEmail: me.email.endsWith(".invalid") ? undefined : me.email, customerName: me.name };
});
