import { SERVER_MODE } from "@/lib/mode";
import { uploads } from "@/server/uploads";

/** 개발용 저장소(public/uploads)로 올리는 주소. S3 설정이 있거나 Vercel이면 쓰지 않는다. */
export async function PUT(req: Request) {
  const local = SERVER_MODE ? uploads().local : null;
  if (!local) return new Response(null, { status: 404 });
  return local.verifyAndWrite(req);
}
