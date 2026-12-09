# 코드 투어

타건소 코드를 처음 읽는 사람을 위한 안내입니다. 파일을 **읽는 순서대로** 10곳을 골라 "무엇을 하는지"보다 **왜 이렇게 만들었는지**와 **다르게 만들 수도 있었던 방법**을 적었습니다. 줄 번호는 바뀌기 쉬워서 함수 이름으로 가리킵니다.

| # | 위치 | 한 줄 요약 |
| --- | --- | --- |
| 1 | `src/lib/types.ts`, `src/data/products.ts` | 상품 = 옵션 그룹 × 선택지. 가격 차이·재고·호환 조건이 선택지에 붙어 있음 |
| 2 | `src/lib/pricing.ts` | 옵션 조합 → 가격·재고·호환. 이 앱의 핵심 규칙 |
| 3 | `src/lib/cart.ts`, `src/store/cart.ts` | 계산은 순수 함수, 상태는 Zustand. 둘을 나눈 이유 |
| 4 | `src/components/product/ProductConfigurator.tsx` | 화면은 규칙을 호출만 함. 3D 지연 로딩, URL 옵션 |
| 5 | `src/lib/order.ts` | 주문 검증·생성. 데모에서도, 서버에서도 같은 함수 |
| 6 | `src/server/orders.ts`, `src/kit/payments/orders.ts` | 결제: 금액을 믿지 않는 법, 상태 전이, 동시 요청 |
| 7 | `src/server/policy.ts`, `src/server/admin.ts` | 권한표 한 곳, 개인정보는 서버에서 가림 |
| 8 | `src/lib/agent/` → `src/server/agent/` → `src/store/assistant.ts` | 쇼핑 도우미: 도구, 루프, 스트리밍 |
| 9 | `src/kit/validation/route.ts` | 모든 API의 입력 검증·오류 형식 |
| 10 | `tests/`, `e2e/`, `.github/workflows/ci.yml` | 무엇을 어디서 검증하나 |

---

## 1. 데이터 모양 — `types.ts`, `data/products.ts`

상품은 **옵션 그룹**(배열·스위치·키캡·하우징) 목록이고, 각 그룹에 **선택지**가 있습니다. 선택지에는 `priceDelta`(기본가에 더할 금액), `stock`(부품 재고, 없으면 추적 안 함), `requires`(다른 그룹이 특정 값일 때만 가능)가 붙습니다. 고른 상태는 `Selection = { 그룹 id: 선택지 id }` 객체 하나입니다.

- **왜**: "TG-One 75% 사일런트 리니어 샌드"를 상품 하나로 따로 만들면 조합 수(수백 개)만큼 데이터가 늘어납니다. 부품 단위로 두면 데이터는 작고, 가격·재고는 계산으로 나옵니다.
- **다르게 할 수도**: 실제 쇼핑몰처럼 SKU(조합)마다 재고를 따로 두는 방식. 재고 관리는 정확해지지만 조합 수가 폭발합니다. 이 앱은 "가장 부족한 부품 = 그 조합의 재고"로 단순화했습니다.

## 2. 핵심 규칙 — `lib/pricing.ts`

| 함수 | 하는 일 |
| --- | --- |
| `unitPrice` | 기본가 + 고른 선택지의 `priceDelta` 합 |
| `variantStock` | 호환이 깨졌으면 0, 아니면 **추적하는 부품 중 가장 적은 재고** |
| `isChoiceCompatible` | 이 선택지를 고르면 규칙이 깨지는지, **양쪽 방향**으로 확인 (A가 B를 요구 + B를 요구하는 다른 선택지) |
| `applyChoice` | 하나를 고르고, 깨지는 그룹은 첫 호환 선택지로 **자동으로 옮긴 뒤** 무엇이 바뀌었는지 돌려줌 |
| `defaultSelection` | 그룹마다 재고 있고 호환되는 첫 선택지 |

- **왜 순수 함수인가**: 같은 규칙을 상세 화면, 장바구니, 주문 검증, 서버 주문 생성, 쇼핑 도우미 도구가 **모두 같이** 씁니다. 화면 코드 안에 있었다면 서버에서 다시 짜야 하고, 둘이 어긋나면 화면 가격과 결제 금액이 달라집니다.
- **왜 자동 조정인가**: 로우 프로파일 스위치를 고르면 일반 키캡을 쓸 수 없습니다. 고르지 못하게 막을 수도 있지만, 사용자가 "어떤 키캡이 맞는지"를 몰라도 되도록 옮겨 주고 **무엇을 바꿨는지 알려 주는**(`adjusted`) 쪽을 택했습니다.
- 테스트: `tests/pricing.test.ts`

## 3. 계산과 상태 나누기 — `lib/cart.ts`, `store/cart.ts`

`addLine`, `setLineQty`, `cartTotals`는 입력을 받아 새 값을 돌려주는 순수 함수이고, Zustand 저장소(`useCart`)는 그 결과를 저장만 합니다.

- **왜**: 재고 한도·한 줄 최대 10개·같은 조합 합치기·배송비 같은 규칙을 **브라우저 없이 단위 테스트**할 수 있습니다. 저장소를 Redux나 서버 장바구니로 바꿔도 규칙은 그대로입니다.
- **`skipHydration: true`**: 서버가 그린 HTML에는 장바구니가 비어 있는데, 브라우저가 곧바로 localStorage 값으로 그리면 두 결과가 달라 React가 하이드레이션 오류를 냅니다. 그래서 첫 화면은 서버와 똑같이 그리고, 마운트 후에 저장값을 읽습니다(`StoreHydrator`). `hydrated` 값으로 "아직 읽는 중"을 구분합니다.

## 4. 화면 — `components/product/ProductConfigurator.tsx`

화면은 고른 값을 들고 있다가 2번의 함수를 호출만 합니다. 규칙을 화면에서 다시 쓰지 않습니다.

- **3D 지연 로딩**: three.js가 약 900KB라 `next/dynamic`으로 **3D 버튼을 누를 때만** 불러옵니다. WebGL이 없거나 "동작 줄이기" 설정이면 3D를 아예 보여 주지 않습니다(`useSyncExternalStore`로 서버에선 false, 브라우저에선 실제 값).
- **URL로 옵션 받기** (`SelectionFromUrl`): `?switch=silent-linear`처럼 들어오면 그 옵션으로 엽니다. 상세 페이지는 미리 만들어 두는 정적 페이지라 URL을 서버에서 읽을 수 없어서, 브라우저에서 한 번만 적용합니다. 처음에는 화면을 통째로 바꿔 끼웠는데, 로드 직후 누른 옵션이 사라지는 문제가 E2E에서 드러나 지금 방식으로 바꿨습니다(README 문제 해결 기록 9).
- 옵션 버튼은 `<input type="radio">`라 키보드 화살표 이동과 스크린리더 읽기가 기본으로 됩니다.

## 5. 주문 — `lib/order.ts`

`validateOrder`(폼 검증)와 `placeOrder`(장바구니 → 주문, 재고 재확인, 합계 계산)가 있습니다.

- **왜 `lib`에 있나**: 데모 모드에서는 브라우저가 이 함수로 가상 주문을 만들고, 서버 모드에서는 **서버가 같은 함수를 다시 실행**합니다(6번). 브라우저가 보낸 값은 조작될 수 있으니 서버가 처음부터 다시 계산하되, 규칙은 하나만 둡니다.

## 6. 결제 — `server/orders.ts`, `kit/payments/orders.ts`

흐름: 주문 생성(서버가 금액 계산) → 토스 결제위젯 → 성공 URL → 승인 요청(`confirmPayment`) → 주문 PAID. 웹훅은 같은 결과를 한 번 더 확인합니다.

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant S as 서버
    participant T as 토스
    B->>S: POST /api/orders (옵션·수량만, 가격 없음)
    S->>S: placeOrder로 재계산, 같은 조합 합치기, 재고 확인
    S-->>B: 주문번호 + 서버가 계산한 금액
    B->>T: 결제위젯 (금액은 서버 값)
    T-->>B: 성공 URL (paymentKey, orderId, amount)
    B->>S: POST /api/payments/confirm
    S->>S: amount == 주문 금액? 주문 주인 맞나? 상태 PENDING?
    S->>T: 승인 요청 (Idempotency-Key)
    T-->>S: DONE
    S->>S: PENDING → PAID (상태 조건부 UPDATE)
    T-->>S: 웹훅 (내용은 믿지 않고 토스에 다시 조회)
```

| 지킨 것 | 코드 |
| --- | --- |
| 브라우저가 보낸 가격은 받지 않음 | `createOrderInput`에 가격 필드가 없음. `createShopOrder`가 `placeOrder`로 계산 |
| 같은 조합을 두 줄로 나눠 재고 넘기기 | `createShopOrder` 첫 부분에서 `lineKey`로 합친 뒤 검사 |
| 결제 금액 위조 | `confirmPayment`가 주문 금액과 비교. 웹훅 경로(`applyPayment`)에서도 한 번 더 |
| 허용된 상태 변화만 | `applyPayment`의 `allowed` 표 (PAID → CANCELED는 되지만 FAILED → PAID는 안 됨) |
| 승인 요청과 웹훅이 동시에 옴 | `UPDATE … WHERE status = 이전 상태` — 한쪽만 반영됨 |
| 승인 결과를 모름(타임아웃) | `isUnknownOutcome`이면 FAILED로 바꾸지 않고 PENDING 유지, 웹훅·재조회로 확정 |
| 같은 승인 요청 반복 | 토스에 `Idempotency-Key`, 이미 PAID면 같은 paymentKey일 때 그대로 성공 |

- **다르게 할 수도**: 재고를 DB에서 차감하지 않습니다(상품 데이터가 정적). 실제 서비스라면 주문 생성 때 재고를 예약하고 만료되면 돌려놓는 처리가 필요합니다.

## 7. 권한 — `server/policy.ts`, `server/admin.ts`

```ts
export const policy = definePolicy({ roles: ["user", "viewer", "admin"], permissions: {
  "admin:access": ["viewer", "admin"], "orders:cancel": ["admin"], … } });
```

- **권한표 한 곳**: 화면 버튼을 끌지(클라이언트)와 API를 막을지(`requireAdmin(req, "orders:cancel")`)가 같은 표를 봅니다. 버튼만 숨기면 API를 직접 부를 수 있으니, **판단은 항상 서버**가 하고 화면은 따라만 갑니다.
- **개인정보 가리기는 서버에서**: 읽기 전용 데모 관리자(`viewer`)에게는 `maskName`·`maskEmail`·`maskAddress`로 가린 값만 응답에 담습니다. 화면에서 CSS로 숨기면 개발자 도구로 원문이 보입니다.
- **첫 관리자는 스크립트로만**(`scripts/promote-admin.ts`): API로 관리자가 되는 길을 아예 만들지 않았습니다. 가입 때 `role`을 보내도 Better Auth 설정(`input: false`)이 무시합니다.

## 8. 쇼핑 도우미 — `lib/agent/` → `server/agent/` → `store/assistant.ts`

| 파일 | 역할 |
| --- | --- |
| `lib/agent/tools.ts` | 도구 4개. Zod로 입력 검증, 가격·재고는 `pricing.ts`로 계산. JSON 스키마도 같은 Zod 스키마에서 생성 |
| `lib/agent/loop.ts` | 에이전트 루프 (`runAgent`). 모델은 `ModelClient` 인터페이스로 주입 |
| `lib/agent/prompt.ts` | 시스템 프롬프트 (지켜야 할 규칙, 답변 형식) |
| `server/agent/handler.ts` | API: 입력 검증, IP 제한, 하루 상한, NDJSON 스트리밍, 중지 |
| `server/agent/anthropic-model.ts` | 실제 Claude 연결. SDK를 아는 유일한 파일 |
| `lib/agent/client.ts`, `store/assistant.ts` | 브라우저: 스트림 줄 단위 해석(`createLineDecoder`), 이벤트를 화면 상태로(`applyEvent`) |

`runAgent`의 한 바퀴:

1. 모델에게 대화 + 도구 설명을 보냄
2. 응답을 **그대로** 대화에 추가 (다음 턴에 모델이 자기 도구 호출을 봐야 함)
3. 도구 호출이 없으면 끝. `max_tokens`로 잘렸으면 잘린 호출은 실행하지 않고 끝
4. 이번 턴의 도구 호출을 **모두** 실행하고, 결과를 **한 개의 user 메시지**로 묶어 보냄 (API 규칙: 한 턴의 호출에 대한 결과는 다음 메시지에 함께)
5. 도구가 실패하면 예외를 던지지 않고 `is_error: true`로 돌려줘 **모델이 고쳐서 다시 부르게** 함
6. 상한(호출 6회, 토큰 예산)에 닿거나 중지되면 이유와 함께 끝

- **왜 직접 구현했나**: 각 단계를 화면에 보여 주고(`tool_start`/`tool_end` 이벤트), 상한과 오류 처리를 직접 정하고, 모델을 **규칙 기반 테스트 모델로 바꿔 끼워** CI에서 API 키 없이 테스트하기 위해서입니다.
- **왜 카드 가격을 다시 계산하나**: 모델은 숫자를 틀리게 말할 수 있습니다. `show_recommendations`는 조합만 받고, 가격·재고는 서버가 `pricing.ts`로 다시 구해 카드에 넣습니다.
- **왜 브라우저는 대화를 글자로만 보내나**: 이전 도구 호출·결과까지 받으면 브라우저가 "도구 결과"를 위조해 보낼 수 있습니다(`toMessages`).
- **왜 NDJSON인가**: 이벤트 한 개 = JSON 한 줄이라, 조각이 중간에서 잘려 와도 줄바꿈까지 모았다가 해석하면 됩니다. 한글 한 글자(3바이트)가 조각 사이에서 잘리는 경우도 `TextDecoder`의 `stream: true`로 처리합니다(테스트 있음).
- 평가: `lib/agent/eval.ts`의 규칙으로 20문항을 채점합니다(README 참고).

## 9. API 공통 틀 — `kit/validation/route.ts`

```ts
export const POST = defineRoute({ body: schema }, async ({ req, body }) => { … });
```

- 모든 API가 같은 틀을 씁니다: 본문 크기 제한 → Zod 검증(실패하면 422와 필드별 메시지) → 핸들러 → 오류는 `AppError`로 정해진 형식(`{ error: { code, message } }`).
- **Next.js 신호는 다시 던짐** (`isFrameworkSignal`): `redirect()`·`notFound()`·프리렌더 중단은 Next.js가 특별한 예외로 처리하는데, 처음에는 이것까지 500으로 바꿔 빌드 로그에 에러 10개가 찍혔습니다(README 문제 해결 기록 5).

## 10. 검증 — `tests/`, `e2e/`, CI

| 무엇을 | 어디서 | 예 |
| --- | --- | --- |
| 규칙 | Vitest `tests/` | 가격·재고·자동 조정, 장바구니 한도, 주문 검증, 에이전트 루프 상한·오류 회복, 채점 규칙 |
| 사용자 흐름 | Playwright `e2e/` (데스크톱·휴대폰) | 조합 → 담기 → 주문 → 마이페이지, URL 상태, 도우미 추천 → 담기 |
| 접근성 | axe (`e2e/a11y.spec.ts`) | 주요 페이지 WCAG 2.1 A/AA 위반 0 |
| 서버 보안 | `scripts/smoke-server.mjs` | 가격 위조, 남의 주문, 권한, 업로드 형식 |

CI(`.github/workflows/ci.yml`)는 데모 모드 검사와 서버 모드 검사(실제 Postgres)를 PR마다 돌립니다. 둘 다 통과해야 합칩니다.

---

## 처음 고쳐 보기 좋은 곳

- 새 선택지 추가: `data/products.ts`에 선택지를 넣으면 가격·재고·호환이 따라오고, `swatch`(색)를 주면 2D·3D 미리보기 색도 바뀝니다. `tests/pricing.test.ts`에 기대값을 추가해 보세요.
- 도우미 도구 설명 바꾸기: `TOOL_DESCRIPTIONS`를 고치고 `npm run eval:agent`로 점수 변화를 확인합니다.
