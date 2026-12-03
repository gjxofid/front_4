/** Wordmark for the fictional shop: a single keycap + 타건소. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 font-bold tracking-tight">
      <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
        <rect x="1" y="3" width="26" height="23" rx="6" fill="#141414" />
        <rect x="4" y="4" width="20" height="16" rx="4" fill="#3a3a3a" />
        <rect x="8" y="8" width="7" height="2.4" rx="1.2" fill="#c2410c" />
      </svg>
      <span className="text-[17px]">타건소</span>
    </span>
  );
}
