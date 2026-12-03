/**
 * Demo account. There is no password and nothing leaves the browser:
 * "logging in" just stores a nickname so the account pages have someone to greet.
 */
export interface DemoUser {
  nickname: string;
  joinedAt: string;
}

export const DEFAULT_NICKNAME = "체험 회원";
export const NICKNAME_MAX = 12;

/** Returns an error message, or null when the nickname is fine. Empty means "use the default". */
export function nicknameError(raw: string): string | null {
  const name = raw.trim();
  if (name === "") return null;
  if (name.length > NICKNAME_MAX) return `닉네임은 ${NICKNAME_MAX}자까지 쓸 수 있어요.`;
  if (!/^[\p{L}\p{N} _.-]+$/u.test(name)) return "닉네임에는 글자, 숫자, 공백, _ . - 만 쓸 수 있어요.";
  return null;
}

export function makeDemoUser(raw: string, now: Date): DemoUser {
  const name = raw.trim().replace(/\s+/g, " ");
  return { nickname: name || DEFAULT_NICKNAME, joinedAt: now.toISOString() };
}

export const WISHLIST_MAX = 50;

/** Add or remove a product; newest first; never more than WISHLIST_MAX. */
export function toggleWish(list: string[], slug: string): string[] {
  if (list.includes(slug)) return list.filter((s) => s !== slug);
  return [slug, ...list].slice(0, WISHLIST_MAX);
}
