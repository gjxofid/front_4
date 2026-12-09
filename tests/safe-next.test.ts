import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-next";

describe("safeNextPath", () => {
  it("같은 사이트 경로만 허용", () => {
    expect(safeNextPath("/checkout")).toBe("/checkout");
    expect(safeNextPath("/account?tab=orders", "/x")).toBe("/account?tab=orders");
  });
  it("외부 주소·프로토콜 상대 주소는 기본값으로", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, undefined]) {
      expect(safeNextPath(bad, "/account")).toBe("/account");
    }
  });
});
