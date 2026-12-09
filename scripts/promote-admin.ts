/**
 * 가입한 계정을 관리자로 만든다 (첫 관리자 지정용, API로는 노출하지 않음).
 *   DATABASE_URL=... npm run admin:promote -- me@example.com
 */
import postgres from "postgres";

const email = process.argv[2]?.toLowerCase();
if (!process.env.DATABASE_URL || !email) throw new Error("사용법: DATABASE_URL=... npm run admin:promote -- <이메일>");
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const rows = await sql`update "user" set role = 'admin' where email = ${email} returning id`;
console.log(rows.length ? `${email} → admin` : `${email} 계정이 없습니다. 먼저 가입하세요.`);
await sql.end();
process.exit(rows.length ? 0 : 1);
