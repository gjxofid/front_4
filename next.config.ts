import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // DATABASE_URL이 있으면 실제 로그인·결제(서버 모드), 없으면 브라우저 저장 데모 모드.
  // 빌드할 때 정해져 클라이언트 코드에도 그대로 들어간다.
  env: {
    NEXT_PUBLIC_SERVER_MODE: process.env.DATABASE_URL ? "1" : "",
    // 쇼핑 도우미: API 키가 있거나(실제 모델) 테스트 모델을 켰을 때만 버튼이 보인다. DB와는 무관.
    NEXT_PUBLIC_ASSISTANT: process.env.ANTHROPIC_API_KEY || process.env.ASSISTANT_TEST_MODEL === "1" ? "1" : "",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
