/** Lighten (amount > 0) or darken (amount < 0) a #rrggbb colour. amount is -1..1. */
export function shade(hex: string, amount: number): string {
  const n = hex.replace("#", "");
  const channels = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  const out = channels.map((c) => {
    const v = amount < 0 ? c * (1 + amount) : c + (255 - c) * amount;
    return Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, "0");
  });
  return `#${out.join("")}`;
}
