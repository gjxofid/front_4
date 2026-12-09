import { statsQuerySchema } from "@/kit/stats";
import { defineRoute } from "@/kit/validation";
import { productReport, requireAdmin } from "@/server/admin";

export const GET = defineRoute({ query: statsQuerySchema({ maxDays: 366 }) }, async ({ req, query }) => {
  await requireAdmin(req, "products:read");
  return { products: await productReport(query.range) };
});
