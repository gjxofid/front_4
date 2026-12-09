# 타건소 — 직접 조합하는 키보드 (가상 쇼핑몰)

> 프런트엔드 포트폴리오용 **가상 쇼핑몰**입니다. 상품·브랜드는 모두 지어낸 것이며 실제 주문·배송은 되지 않습니다.
> 서버 모드의 결제는 **토스페이먼츠 테스트 모드**라 돈이 나가지 않습니다.

배열·스위치·키캡·하우징을 고르면 **가격, 재고, 2D/3D 미리보기가 그 자리에서 바뀌는** 키보드 쇼핑몰입니다.
홈 → 목록 → 상세(옵션 조합) → 장바구니 → 주문서(가상 결제) → 주문 완료 → 마이페이지까지 구매 흐름 전체를 만들었습니다.

![상세 페이지: 옵션을 고르면 3D 미리보기와 가격이 바로 바뀝니다](docs/screens/detail-3d.png)

| 홈 | 목록 (카테고리·검색·정렬) |
| --- | --- |
| ![홈](docs/screens/home.png) | ![목록](docs/screens/list.png) |
| **주문서 (오류 안내)** | **주문 완료** |
| ![주문서](docs/screens/checkout.png) | ![주문 완료](docs/screens/complete.png) |

<img src="docs/screens/mobile-detail.png" alt="모바일 상세 페이지: 하단 고정 구매 바" width="260">

## 두 가지 모드

| | 데모 모드 (기본) | 서버 모드 (`DATABASE_URL` 설정 후 빌드) |
| --- | --- | --- |
| 로그인 | 닉네임만, 브라우저에 저장 | 이메일·비밀번호 + **가입 없이 데모 계정** (방문자마다 새 계정) |
| 결제 | 결제 수단 선택만 (가상) | **토스페이먼츠 결제위젯 테스트 결제** → 서버 승인 |
| 주문 내역 | 이 브라우저에만 | DB, 다른 기기에서도 |
| 구매 후기 | 없음 | 결제한 상품에만, 사진 3장까지 |

서버 기능은 직접 만든 [backend-kit](https://github.com/gjxofid/backend-kit)의 `auth`·`payments`·`upload` 모듈을 `src/kit`에 복사해 연결했습니다.

**서버 모드에서 지킨 것**
- 브라우저는 장바구니 구성(상품·옵션·수량)과 배송지만 보내고, **가격·재고·배송비는 서버가 상품 데이터로 다시 계산**합니다. 기존 주문 검증 함수(`lib/order.ts`)를 서버에서 그대로 실행해 화면과 서버의 규칙이 어긋나지 않습니다.
- 결제 승인 때 토스가 돌려준 금액을 **주문에 저장된 금액과 비교**하고, 다르면 토스에 승인 요청을 보내지 않습니다.
- 데모 계정 버튼은 공유 계정이 아니라 **방문자마다 새 계정**을 만듭니다(다른 사람의 주문·후기가 섞이지 않게).
- 후기 사진은 확장자가 아니라 **파일 앞부분 바이트로 실제 이미지인지 확인**합니다. HTML을 png로 바꿔 올리면 거부합니다.
- 후기에 별점은 없고, 지어낸 예시 후기도 넣지 않았습니다. 처음에는 비어 있습니다.

| 결제 (토스 결제위젯, 테스트 환경) | 후기 쓰기 (가짜 이미지는 거부) |
| --- | --- |
| ![결제](docs/screens/server-pay.png) | ![후기](docs/screens/server-review.png) |

## 기술 스택

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Zustand · Motion · three.js / React Three Fiber · Vitest · Playwright · GitHub Actions
서버 모드: Postgres (Drizzle ORM) · Better Auth · 토스페이먼츠 결제위젯 SDK v2 · S3 호환 저장소(R2)

## 실행

```bash
npm install
npm run dev          # http://localhost:3000

npm test             # 단위 테스트 (Vitest)
npm run build
npx playwright install chromium   # 처음 한 번
npm run e2e          # E2E·접근성 테스트 (빌드 후 실행)
```

서버 모드로 실행:

```bash
cp .env.example .env.local   # DATABASE_URL, BETTER_AUTH_SECRET 채우기 (토스 키는 문서 공개 테스트 키가 들어 있음)
npm run db:migrate
npm run build && npm start
npm run smoke:server          # 서버 모드 API 점검 (다른 터미널, BASE=http://localhost:3000)
```

배포 주소를 정하면 `NEXT_PUBLIC_SITE_URL`에 넣어 주세요. sitemap·robots·OG 이미지의 절대 주소에 쓰입니다. Vercel에서는 자동으로 잡힙니다.

## 설계 의도

**계산은 화면과 분리한 순수 함수로.** 가격·재고·호환 규칙·장바구니·주문·목록 쿼리는 모두 `src/lib/`에 있고 React 없이 테스트합니다.

- **재고 = 조합에서 가장 부족한 부품.** 키캡 6개·스위치 12개가 남았다면 그 조합은 6개까지 담을 수 있습니다. 품절 옵션은 고를 수 없습니다.
- **호환 규칙.** 로우 프로파일 스위치를 고르면 키캡이 전용 키캡으로 자동으로 바뀌고, 무엇이 바뀌었는지 화면과 스크린리더에 알립니다.
- **가격은 저장하지 않고 다시 계산.** 장바구니는 상품과 옵션만 저장하고, 가격은 항상 카탈로그에서 계산합니다. 주문은 반대로 주문 시점의 가격을 복사해 남깁니다.
- **목록 상태는 URL에.** `/products?category=keycaps&sort=price-asc&page=2`처럼 공유·뒤로 가기가 그대로 동작합니다. 잘못된 값(`?category=toString` 등)은 기본값으로 대체합니다.

**미리보기는 이미지 없이 코드로.** 상품 사진 대신 같은 키 배열 데이터로 SVG 도면과 3D 모델을 그립니다. 그래서 어떤 조합이든 정확히 보여 줄 수 있고 라이선스 걱정이 없습니다.

- 3D는 **"3D로 보기"를 눌렀을 때만** three.js를 내려받고(`next/dynamic`), 변화가 있을 때만 다시 그립니다. WebGL이 없거나 모션 감소 설정이면 2D만 보여 줍니다.

**가상이지만 진짜처럼 조심스럽게.**

- 결제 단계는 결제 수단 **선택만** 있고 카드·계좌 정보 입력란이 없습니다.
- 데모 로그인은 닉네임만 받습니다. 서버 없이 비밀번호를 저장하는 건 나쁜 예시라 받지 않습니다.
- 주문 기록의 휴대폰 번호는 뒤 4자리만 남깁니다. 모든 데이터는 이 브라우저의 localStorage에만 있습니다.
- 로그인 후 이동 주소(`?next`)는 같은 사이트 경로만 허용합니다(오픈 리다이렉트 방지).

**접근성.** 옵션은 실제 라디오 버튼(방향키로 선택), 장바구니·메뉴는 네이티브 `<dialog>`(포커스 가두기·Esc), 마이페이지는 WAI-ARIA 탭 패턴, 주문서 오류는 요약 박스로 포커스를 옮기고 각 항목으로 연결합니다. 글자 대비는 WCAG AA를 기준으로 맞췄고, axe 검사를 E2E에서 자동으로 돌립니다.

## 테스트

| 종류 | 위치 | 내용 |
| --- | --- | --- |
| 단위 (Vitest) | `tests/` | 가격·재고·호환 규칙, 장바구니 합계·배송비, 목록 쿼리, 주문 검증·생성, 계정, 키 배열 |
| E2E (Playwright) | `e2e/` | 조합 → 담기 → 주문 → 마이페이지 확인, 재고 한도, URL 상태와 뒤로 가기, 404 — 데스크톱·모바일 |
| 접근성 (axe) | `e2e/a11y.spec.ts` | 주요 8개 페이지 WCAG 2.1 A/AA 위반 0, 본문 건너뛰기 링크 |

PR마다 GitHub Actions가 lint → 단위 테스트 → 빌드 → 타입 검사 → E2E를 실행합니다.

## 파일 구조

```
src/
  app/                      페이지 (홈, 목록, 상세, 장바구니, 주문, 로그인, 마이페이지, FAQ, 404, sitemap·robots·OG)
  data/products.ts          가상 상품 데이터 (옵션, 가격 차이, 부품별 재고, 호환 규칙)
  lib/
    pricing.ts              옵션 조합 → 가격·재고·호환성, 충돌 시 자동 조정
    cart.ts                 장바구니 (합치기, 재고 한도, 합계·배송비)
    catalog-query.ts        목록 URL → 필터·검색·정렬·페이지네이션
    order.ts                주문서 검증, 주문 생성
    account.ts              데모 계정, 찜
  store/                    Zustand (장바구니, 주문, 계정, 토스트) — localStorage 저장
  components/
    preview/                SVG 도면, 3D 모델, 키 배열 데이터
    product/ catalog/ cart/ checkout/ account/ home/
tests/                      단위 테스트
e2e/                        E2E·접근성 테스트
PROJECT_BRIEF.md            기획·결정 기록
```

## 다음 단계

- 실제 휴대폰에서 3D 미리보기 성능 확인, 필요하면 저사양 기기에서 2D 기본 유지
- 상품 수 확장(20~30개)과 문구 다듬기
- 서버 모드 배포: Neon DB 연결, 본인 토스 테스트 키, R2 버킷(후기 사진), 토스 웹훅 등록
- 찜 목록도 서버에 저장 (지금은 두 모드 모두 브라우저 저장)
