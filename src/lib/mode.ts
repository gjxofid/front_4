/**
 * 서버 모드: DATABASE_URL을 설정하고 빌드하면 켜진다 (next.config.ts).
 * - 꺼짐(기본): 닉네임 데모 로그인, 가상 결제, 브라우저 저장
 * - 켜짐: 이메일 로그인, 토스페이먼츠 테스트 결제, 구매 후기
 */
export const SERVER_MODE = process.env.NEXT_PUBLIC_SERVER_MODE === "1";

/** 쇼핑 도우미 버튼을 보여 줄지 (빌드 때 ANTHROPIC_API_KEY 또는 ASSISTANT_TEST_MODEL=1) */
export const ASSISTANT_ENABLED = process.env.NEXT_PUBLIC_ASSISTANT === "1";
