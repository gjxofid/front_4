import "server-only";
import { getDb } from "@/kit/db";
import { env } from "./env";
import { schema } from "./schema";

export function db() {
  return getDb({ url: env().DATABASE_URL, schema });
}
