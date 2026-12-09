import { z } from "zod";
import { getUser } from "@/kit/auth";
import { defineRoute } from "@/kit/validation";
import { auth } from "@/server/auth";
import { createReview, listReviews, reviewInput, reviewListQuery } from "@/server/reviews";
import { assertServerMode, currentUser } from "@/server/route";

const params = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/).max(60) });

export const GET = defineRoute({ params, query: reviewListQuery }, async ({ req, params, query }) => {
  assertServerMode();
  const viewer = await getUser(auth(), req);
  return listReviews(params.slug, query, viewer?.id);
});

export const POST = defineRoute({ params, body: reviewInput }, async ({ req, params, body }) => {
  const me = await currentUser(req);
  const r = await createReview(me.id, params.slug, body);
  return { id: r.id };
});
