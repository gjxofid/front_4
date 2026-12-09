import { statsQuerySchema } from "@/kit/stats";
import { defineRoute } from "@/kit/validation";
import { overview, requireAdmin } from "@/server/admin";

export const GET = defineRoute({ query: statsQuerySchema({ maxDays: 366 }) }, async ({ req, query }) => {
  await requireAdmin(req, "orders:read");
  return overview(query.range, query.unit);
});
