import { describe, expect, it } from "vitest";
import { DEFAULT_NICKNAME, WISHLIST_MAX, makeDemoUser, nicknameError, toggleWish } from "@/lib/account";

describe("nicknameError", () => {
  it("allows empty (default name), Korean, letters and numbers", () => {
    for (const ok of ["", "  ", "타건러", "kb_lover 87", "Mr.Key-1"]) expect(nicknameError(ok), ok).toBeNull();
  });

  it("rejects long names and markup-like characters", () => {
    expect(nicknameError("가".repeat(13))).toMatch(/12자/);
    expect(nicknameError("<script>")).not.toBeNull();
    expect(nicknameError("a/b")).not.toBeNull();
  });
});

describe("makeDemoUser", () => {
  it("trims, collapses spaces and falls back to the default name", () => {
    const now = new Date("2026-12-03T02:30:00Z");
    expect(makeDemoUser("  타건   러 ", now)).toEqual({ nickname: "타건 러", joinedAt: "2026-12-03T02:30:00.000Z" });
    expect(makeDemoUser("", now).nickname).toBe(DEFAULT_NICKNAME);
  });
});

describe("toggleWish", () => {
  it("adds to the front and removes on the second toggle", () => {
    const a = toggleWish(["x"], "y");
    expect(a).toEqual(["y", "x"]);
    expect(toggleWish(a, "x")).toEqual(["y"]);
  });

  it("keeps at most WISHLIST_MAX items", () => {
    const full = Array.from({ length: WISHLIST_MAX }, (_, i) => `p${i}`);
    const next = toggleWish(full, "new");
    expect(next).toHaveLength(WISHLIST_MAX);
    expect(next[0]).toBe("new");
    expect(next).not.toContain(`p${WISHLIST_MAX - 1}`);
  });
});
