import { z } from "zod";
import { defineRoute, errors } from "@/kit/validation";
import { currentUser } from "@/server/route";
import { uploads } from "@/server/uploads";

export const POST = defineRoute({ body: z.object({ key: z.string().max(300) }) }, async ({ req, body }) => {
  const me = await currentUser(req);
  const up = uploads().uploader;
  if (!up) throw errors.badRequest("사진 업로드를 지금은 쓸 수 없어요.");
  return up.confirm(body.key, me.id);
});
