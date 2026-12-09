import { z } from "zod";
import { defineRoute } from "@/kit/validation";
import { orderDetail, requireAdmin } from "@/server/admin";

export const GET = defineRoute({ params: z.object({ orderNumber: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/) }) }, async ({ req, params }) => {
  const me = await requireAdmin(req, "orders:read");
  return orderDetail(params.orderNumber, me);
});
