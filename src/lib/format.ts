const won = new Intl.NumberFormat("ko-KR");

/** 189000 → "189,000원" */
export function formatWon(value: number): string {
  return `${won.format(value)}원`;
}
