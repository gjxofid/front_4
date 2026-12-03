import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "타건소 — 직접 조합하는 키보드 (포트폴리오용 가상 쇼핑몰)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Satori needs the font file itself to draw Korean
const font = readFile(join(process.cwd(), "node_modules/pretendard/dist/public/static/Pretendard-Bold.otf"));

const KEYS = ["#c2410c", "#f3f1ec", "#f3f1ec", "#f3f1ec", "#b9bcc2", "#f3f1ec", "#f3f1ec", "#c2410c"];

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#fafaf9",
          fontFamily: "Pretendard",
          color: "#141414",
        }}
      >
        <div style={{ display: "flex", gap: 14 }}>
          {KEYS.map((c, i) => (
            <div
              key={i}
              style={{ width: 84, height: 84, borderRadius: 16, background: c, borderBottom: "8px solid rgba(0,0,0,0.15)" }}
            />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 34, color: "#c2410c" }}>타건소</div>
          <div style={{ fontSize: 72, lineHeight: 1.15, marginTop: 12 }}>손에 맞는 한 대를,</div>
          <div style={{ fontSize: 72, lineHeight: 1.15 }}>고르는 동안 바로 보면서.</div>
          <div style={{ fontSize: 28, color: "#5f6368", marginTop: 24 }}>포트폴리오용 가상 쇼핑몰 · 실제로 판매하지 않습니다</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Pretendard", data: await font, weight: 700, style: "normal" }] },
  );
}
