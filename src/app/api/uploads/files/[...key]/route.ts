import { SERVER_MODE } from "@/lib/mode";
import { uploads } from "@/server/uploads";

/** 개발용 저장소의 사진을 내보낸다 (S3·R2를 쓰면 사진은 그쪽 주소에서 바로 열린다). */
export async function GET(_req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const local = SERVER_MODE ? uploads().local : null;
  if (!local) return new Response(null, { status: 404 });
  return local.serve((await ctx.params).key.join("/"));
}
