import { z } from "zod";
import { defineRoute } from "@/kit/validation";
import { deleteReview } from "@/server/reviews";
import { currentUser } from "@/server/route";

export const DELETE = defineRoute({ params: z.object({ id: z.uuid() }) }, async ({ req, params }) => {
  const me = await currentUser(req);
  await deleteReview(me.id, params.id);
});
