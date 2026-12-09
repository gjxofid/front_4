import { defineRoute } from "@/kit/validation";
import { adminOrdersQuery, listOrders, requireAdmin } from "@/server/admin";

export const GET = defineRoute({ query: adminOrdersQuery }, async ({ req, query }) => {
  const me = await requireAdmin(req, "orders:read");
  return listOrders(query, me);
});
