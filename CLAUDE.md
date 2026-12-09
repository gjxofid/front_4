# Claude 작업 안내

이 저장소에서 작업하기 전에 `PROJECT_BRIEF.md`를 먼저 읽고, 그 안의 "0. AI 지시사항"과 결정 사항을 따른다.
결정이 바뀌거나 새로 생기면 `PROJECT_BRIEF.md`의 해당 항목과 "10. 결정 기록"을 갱신한다.

Next.js 16은 학습 데이터와 API가 다를 수 있으므로 `AGENTS.md`의 안내대로 `node_modules/next/dist/docs/`의 문서를 확인하고 작성한다.

- 가상 쇼핑몰이다. 실제 브랜드명·로고, 지어낸 후기·별점·인증 마크를 넣지 않는다. 결제 단계에 카드 번호 등 결제 정보 입력란을 직접 만들지 않는다.
  서버 모드의 결제 화면은 토스페이먼츠 결제위젯(테스트 키)만 쓴다. 라이브 키는 넣지 않는다.
- 두 모드: `DATABASE_URL` 없이 빌드하면 데모 모드(기존), 있으면 서버 모드(`src/lib/mode.ts`). 데모 모드 E2E가 계속 통과해야 한다.
- `src/kit/`은 backend-kit 복사본이다. 고칠 때 다른 프로젝트에도 쓸 만하면 backend-kit에도 반영한다.
- 쇼핑 도우미(`src/lib/agent/`): 가격·재고는 도구 결과(`lib/pricing`)만 화면에 쓴다. 결제·주문·장바구니를 바꾸는 도구는 추가하지 않는다(담기는 사용자 버튼). `ANTHROPIC_API_KEY`는 커밋하지 않는다. 도구·프롬프트를 바꾸면 `tests/agent-*.test.ts`와 평가 세트(`src/lib/agent/eval.ts`)를 함께 고친다.
- 가격·재고·장바구니 계산은 `src/lib/`의 순수 함수에 두고, 바꿀 때마다 `tests/`의 단위 테스트를 함께 고친다.
- 커밋 작성자: 허태량 <osl54579680@gmail.com> (저장소 로컬 git config)
- 작업은 브랜치 + PR로 올린다. GitHub Actions CI가 통과하면 Claude가 머지하고, 진행된 화면을 스크린샷 이미지로 사용자에게 보여 준다.
