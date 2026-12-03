# 타건소 — 직접 조합하는 키보드 (가상 쇼핑몰)

> 프런트엔드 포트폴리오용 **가상 쇼핑몰**입니다. 상품·브랜드는 모두 지어낸 것이며 실제 주문·결제는 되지 않습니다.

배열·스위치·키캡·하우징을 고르면 가격·재고·미리보기가 바로 바뀌는 키보드 쇼핑몰입니다.
현재 홈 → 목록(카테고리·검색·정렬·페이지네이션) → 상세 옵션 빌더 → 장바구니 → 주문서(가상 결제) → 주문 완료까지 구매 흐름 전체를 만들었으며, 계획과 결정 기록은 [`PROJECT_BRIEF.md`](./PROJECT_BRIEF.md)에 있습니다.

## 실행

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 가격·재고·장바구니 단위 테스트 (Vitest)
npm run build
```

## 구조

```
src/
  data/products.ts          가상 상품 데이터 (옵션, 가격 차이, 부품별 재고, 호환 규칙)
  lib/pricing.ts            옵션 조합 → 가격·재고·호환성, 충돌 시 자동 조정
  lib/cart.ts               장바구니 순수 함수 (합치기, 재고 한도, 합계·배송비)
  lib/catalog-query.ts      목록 URL 파싱 → 필터·검색·정렬·페이지네이션
  lib/order.ts              주문서 유효성 검사, 재고 재확인, 주문 생성 (결제 정보는 받지 않음)
  store/                    Zustand: 장바구니(localStorage 저장), 토스트
  components/preview/       코드로 그리는 상품 미리보기 (SVG 키보드 65%/75%/TKL 등)
  components/product/       옵션 빌더(라디오 그룹), 상품 카드
  components/catalog/       목록 화면 (카테고리 탭, 검색, 정렬, 페이지네이션, 스켈레톤)
  components/home/          홈 히어로, 스크롤 리빌
  components/cart/          미니 장바구니(<dialog>), 수량 조절
tests/                      Vitest 단위 테스트
```

## 설계 메모

- **계산은 순수 함수로 분리**: 화면 코드 없이 테스트할 수 있고, 장바구니 가격은 저장값이 아니라 카탈로그에서 매번 다시 계산합니다.
- **목록 상태는 URL에**: `/products?category=keycaps&sort=price-asc&page=2`처럼 공유·뒤로 가기가 그대로 동작합니다. 잘못된 값은 기본값으로 대체합니다.
- **재고 = 조합에서 가장 부족한 부품**: 예) 키캡 6개·스위치 12개 → 그 조합은 6개까지.
- **호환 규칙**: 로우 프로파일 스위치를 고르면 키캡이 전용 키캡으로 자동으로 바뀌고, 바뀐 내용을 화면과 스크린리더에 알립니다.
- **접근성**: 옵션은 실제 라디오 버튼이라 방향키로 고를 수 있고, 장바구니는 네이티브 `<dialog>`로 포커스 가두기와 Esc 닫기를 처리합니다. `prefers-reduced-motion`을 따릅니다.
