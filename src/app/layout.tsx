import type { Metadata, Viewport } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { ASSISTANT_ENABLED } from "@/lib/mode";
import { Toaster } from "@/components/Toaster";
import { StoreHydrator } from "@/components/StoreHydrator";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "타건소 — 직접 조합하는 키보드 (가상 쇼핑몰)", template: "%s · 타건소" },
  description: "배열·스위치·키캡을 조합하면 가격과 미리보기가 바로 바뀌는 포트폴리오용 가상 키보드 쇼핑몰입니다.",
  applicationName: "타건소",
  openGraph: { type: "website", locale: "ko_KR", siteName: "타건소" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fafaf9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-fg px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          본문으로 건너뛰기
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:pt-10">
          {children}
        </main>
        <Footer />
        <CartDrawer />
        {ASSISTANT_ENABLED && <AssistantPanel />}
        <Toaster />
        <StoreHydrator />
      </body>
    </html>
  );
}
