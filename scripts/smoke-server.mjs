// 서버 모드 API 점검 (npm run build && npm start 상태에서). 결제 승인은 브라우저 E2E에서 확인한다.
const BASE = process.env.BASE ?? "http://localhost:3400";
let fail = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "✔" : "✘"} ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) fail++;
};
async function req(path, { method = "GET", json, cookie, origin = BASE } = {}) {
  const res = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: { origin, ...(json !== undefined ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { res, body, cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}
const shipping = { name: "김타건", phone: "010-1234-5678", address1: "서울특별시 가상구 키보드로 87", address2: "", memo: "", agree: true };

const demo = await req("/api/demo-account", { method: "POST" });
check("데모 계정 생성 + 쿠키", demo.res.status === 200 && demo.cookie.includes("session_token"), demo.res.status);
const me = await req("/api/auth/get-session", { cookie: demo.cookie });
check("데모 계정 이름·역할", me.body?.user?.name?.startsWith("체험 손님") && me.body.user.role === "user", JSON.stringify(me.body).slice(0, 120));


const products = await fetch(`${BASE}/products/tg-one`).then((r) => r.text());
check("상품 페이지 서버 모드로 빌드됨(후기 영역 포함 번들)", products.includes("TG-One"));

// 키캡 상품 하나 (선택지 그대로) — 실제 slug/선택은 상품 데이터에서
const { PRODUCTS } = await import("../src/data/products.ts").catch(() => ({ PRODUCTS: null }));
const line = PRODUCTS
  ? (() => { const p = PRODUCTS.find((x) => x.category === "deskmat") ?? PRODUCTS[0]; return { slug: p.slug, selection: Object.fromEntries(p.optionGroups.map((g) => [g.id, (g.choices.find((c) => c.stock === undefined || c.stock > 0) ?? g.choices[0]).id])), qty: 1 }; })()
  : null;
check("상품 데이터 읽기", !!line);

check("비로그인 주문 401", (await req("/api/orders", { method: "POST", json: { lines: [line], shipping } })).res.status === 401);

const bad = await req("/api/orders", { method: "POST", json: { lines: [line], shipping: { ...shipping, phone: "123", agree: false } }, cookie: demo.cookie });
check("배송지 오류 422 + 필드", bad.res.status === 422 && bad.body.error.fields.phone && bad.body.error.fields.agree, JSON.stringify(bad.body));

const fake = await req("/api/orders", { method: "POST", json: { lines: [{ ...line, selection: { color: "gold-plated" } }], shipping }, cookie: demo.cookie });
check("없는 옵션 조합 → 거부", fake.res.status === 409 || fake.res.status === 422, `${fake.res.status} ${JSON.stringify(fake.body)}`);

const over = await req("/api/orders", { method: "POST", json: { lines: [{ ...line, qty: 6 }, { ...line, qty: 6 }], shipping }, cookie: demo.cookie });
check("같은 조합 두 줄로 한도(10) 넘기기 → 409", over.res.status === 409, `${over.res.status} ${JSON.stringify(over.body)}`);

const priced = await req("/api/orders", { method: "POST", json: { lines: [{ ...line, price: 1, unitPrice: 1 }], shipping }, cookie: demo.cookie });
check("주문 생성 (가격 필드를 보내도 무시)", priced.res.status === 200 && priced.body.amount > 1000 && priced.body.customerKey?.startsWith("c_"), JSON.stringify(priced.body));
const orderNumber = priced.body.orderNumber;

const detail = await req(`/api/orders/${orderNumber}`, { cookie: demo.cookie });
check("내 주문 조회: 결제 대기, 배송지 전화번호 가림", detail.body.order?.status === "PENDING" && detail.body.order.shipping.phone === "010-****-5678", JSON.stringify(detail.body).slice(0, 200));

const other = await req("/api/demo-account", { method: "POST" });
check("다른 사람은 내 주문 404", (await req(`/api/orders/${orderNumber}`, { cookie: other.cookie })).res.status === 404);

const tampered = await req("/api/payments/confirm", { method: "POST", json: { paymentKey: "tgen_fake", orderId: orderNumber, amount: 100 }, cookie: demo.cookie });
check("금액을 바꾼 승인 요청 → 400 (토스 호출 전 차단)", tampered.res.status === 400, JSON.stringify(tampered.body));
const fakeKey = await req("/api/payments/confirm", { method: "POST", json: { paymentKey: "tgen_fake_key_123", orderId: orderNumber, amount: priced.body.amount }, cookie: demo.cookie });
check("가짜 paymentKey → 토스가 거절 → 400", fakeKey.res.status === 400, `${fakeKey.res.status} ${JSON.stringify(fakeKey.body)}`);

const elig = await req(`/api/products/${line.slug}/reviews/eligibility`, { cookie: other.cookie });
check("구매 안 한 상품 후기 불가", elig.body.canWrite === false && elig.body.reason === "not-purchased", JSON.stringify(elig.body));
const rv = await req(`/api/products/${line.slug}/reviews`, { method: "POST", json: { body: "결제 안 했지만 후기를 써 봅니다" }, cookie: other.cookie });
check("구매 안 한 후기 작성 → 403", rv.res.status === 403, rv.res.status);
const list = await req(`/api/products/${line.slug}/reviews`);
check("후기 목록(로그인 없이) 빈 목록", list.res.status === 200 && Array.isArray(list.body.items) && list.body.total === 0, JSON.stringify(list.body));

const prep = await req("/api/uploads", { method: "POST", json: { contentType: "image/svg+xml", size: 100 }, cookie: demo.cookie });
check("SVG 업로드 거부 415", prep.res.status === 415);
const prep2 = await req("/api/uploads", { method: "POST", json: { contentType: "image/png", size: 100 }, cookie: demo.cookie });
check("PNG 업로드 주소 발급 (로컬 저장소)", prep2.res.status === 200 && prep2.body.uploadUrl.startsWith("/api/uploads/local"), JSON.stringify(prep2.body));

const webhook = await req("/api/payments/webhook", { method: "POST", json: { eventType: "PAYMENT_STATUS_CHANGED", data: { paymentKey: "nope", status: "DONE" } } });
check("웹훅: 모르는 결제 200으로 무시", webhook.res.status === 200);
const csrf = await req("/api/auth/sign-out", { method: "POST", json: {}, cookie: demo.cookie, origin: "https://evil.example" });
check("다른 Origin 로그아웃 → 403", csrf.res.status === 403);

// ── 관리자 화면 권한 ──────────────────────────────────────────────
{
  const { execFileSync } = await import("node:child_process");
  check("관리자 API 비로그인 401", (await req("/api/admin/overview")).res.status === 401);
  check("일반 고객 403", (await req("/api/admin/overview", { cookie: demo.cookie })).res.status === 403);

  const viewer = await req("/api/demo-admin", { method: "POST" });
  const vme = await req("/api/admin/me", { cookie: viewer.cookie });
  check("데모 관리자 = viewer, 개인정보 가림", vme.body.role === "viewer" && vme.body.masked === true && !vme.body.permissions.includes("orders:cancel"), JSON.stringify(vme.body));
  const ov = await req("/api/admin/overview?range=90d", { cookie: viewer.cookie });
  check("개요: KPI·시계열 (90일은 주 단위 13~14칸)", ov.res.status === 200 && ov.body.series.length >= 13 && ov.body.series.length <= 14 && typeof ov.body.kpis.revenue.current === "number", JSON.stringify(ov.body).slice(0, 150));
  const vlist = await req("/api/admin/customers", { cookie: viewer.cookie });
  check("viewer는 이름·이메일이 가려져 보임", vlist.body.items.every((c) => c.name.endsWith("**") && c.email.includes("***@")), JSON.stringify(vlist.body.items?.[0]));
  const vorders = await req("/api/admin/orders?status=PAID", { cookie: viewer.cookie });
  const target = vorders.body.items?.find((o) => o.orderNumber.startsWith("seed_"));
  check("주문 목록 상태 필터", vorders.res.status === 200 && vorders.body.items.every((o) => o.status === "PAID"));
  if (target) {
    const vd = await req(`/api/admin/orders/${target.orderNumber}`, { cookie: viewer.cookie });
    check("viewer 주문 상세: 주소 가림", vd.body.shipping?.address.endsWith("***"), JSON.stringify(vd.body.shipping));
    check("viewer 주문 취소 → 403", (await req(`/api/admin/orders/${target.orderNumber}/cancel`, { method: "POST", json: { reason: "테스트" }, cookie: viewer.cookie })).res.status === 403);
  }
  check("viewer 역할 변경 → 403", (await req(`/api/admin/customers/${me.body.user.id}/role`, { method: "PATCH", json: { role: "admin" }, cookie: viewer.cookie })).res.status === 403);
  check("잘못된 기간 → 422", (await req("/api/admin/overview?range=forever", { cookie: viewer.cookie })).res.status === 422);

  // 진짜 관리자: 가입 → 스크립트로 승격 (API로는 관리자가 될 수 없음)
  const email = `admin-${Date.now()}@test.invalid`;
  const signup = await req("/api/auth/sign-up/email", { method: "POST", json: { email, password: "admin-password-1", name: "운영자", role: "admin" } });
  const pre = await req("/api/admin/me", { cookie: signup.cookie });
  check("가입할 때 role: admin을 보내도 관리자가 안 됨", pre.res.status === 403);
  if (process.env.DATABASE_URL) {
    execFileSync("node", ["--experimental-strip-types", "--no-warnings", "scripts/promote-admin.ts", email], { stdio: "ignore" });
    const am = await req("/api/admin/me", { cookie: signup.cookie });
    check("승격 후 관리자, 개인정보 그대로", am.body.role === "admin" && am.body.masked === false);
    const al = await req("/api/admin/customers?q=demo-", { cookie: signup.cookie });
    check("관리자는 이메일 원문", al.body.items.some((c) => c.email.startsWith("demo-")), JSON.stringify(al.body.items?.[0]));
    if (target) {
      const c = await req(`/api/admin/orders/${target.orderNumber}/cancel`, { method: "POST", json: { reason: "점검 스크립트 취소" }, cookie: signup.cookie });
      check("관리자 주문 취소 (가상 주문은 DB에서만)", c.body.status === "CANCELED", JSON.stringify(c.body));
      check("이미 취소된 주문 다시 취소 → 409", (await req(`/api/admin/orders/${target.orderNumber}/cancel`, { method: "POST", json: { reason: "다시" }, cookie: signup.cookie })).res.status === 409);
    }
    check("관리자 자기 역할 변경 → 400", (await req(`/api/admin/customers/${am.body && (await req("/api/auth/get-session", { cookie: signup.cookie })).body.user.id}/role`, { method: "PATCH", json: { role: "user" }, cookie: signup.cookie })).res.status === 400);
    check("viewer 역할 직접 부여 → 400", (await req(`/api/admin/customers/${me.body.user.id}/role`, { method: "PATCH", json: { role: "viewer" }, cookie: signup.cookie })).res.status === 400);
  } else {
    console.log("· DATABASE_URL이 없어 관리자 승격 점검은 건너뜀");
  }
}

console.log(fail ? `\n실패 ${fail}개` : "\n전부 통과");
process.exit(fail ? 1 : 0);
