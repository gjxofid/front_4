import { SERVER_MODE } from "@/lib/mode";
import { auth } from "@/server/auth";

const notFound = () => new Response(null, { status: 404 });

export async function GET(req: Request) {
  return SERVER_MODE ? auth().handler(req) : notFound();
}
export async function POST(req: Request) {
  return SERVER_MODE ? auth().handler(req) : notFound();
}
