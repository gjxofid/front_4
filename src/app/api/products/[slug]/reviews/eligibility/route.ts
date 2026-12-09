import { z } from "zod";
import { getUser } from "@/kit/auth";
import { defineRoute } from "@/kit/validation";
import { auth } from "@/server/auth";
import { eligibility } from "@/server/reviews";
import { assertServerMode } from "@/server/route";

export const GET = defineRoute({ params: z.object({ slug: z.string().regex(/^[a-z0-9-]+$/).max(60) }) }, async ({ req, params }) => {
  assertServerMode();
  const me = await getUser(auth(), req);
  if (!me) return { canWrite: false, reason: "signed-out" };
  return eligibility(me.id, params.slug);
});
