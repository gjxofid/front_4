import { clientIp, createRateLimit, memoryStore } from "@/kit/api-proxy";
import { prepareUploadInput } from "@/kit/upload";
import { defineRoute, errors } from "@/kit/validation";
import { currentUser } from "@/server/route";
import { uploads } from "@/server/uploads";

const limit = createRateLimit("uploads", { store: memoryStore(), limit: 30, windowMs: 3600_000 });

export const POST = defineRoute({ body: prepareUploadInput }, async ({ req, body }) => {
  const me = await currentUser(req);
  await limit.check(`${me.id}:${clientIp(req)}`);
  const up = uploads().uploader;
  if (!up) throw errors.badRequest("사진 업로드를 지금은 쓸 수 없어요.");
  return up.prepare({ ...body, ownerId: me.id });
});
