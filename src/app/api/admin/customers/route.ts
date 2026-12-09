import { defineRoute } from "@/kit/validation";
import { adminCustomersQuery, listCustomers, requireAdmin } from "@/server/admin";

export const GET = defineRoute({ query: adminCustomersQuery }, async ({ req, query }) => {
  const me = await requireAdmin(req, "customers:read");
  return listCustomers(query, me);
});
