import { findChoice, describeSelection } from "@/lib/pricing";
import type { KeyboardLayout, Product, Selection, Swatch } from "@/lib/types";
import { KeyboardSvg } from "./KeyboardSvg";
import { shade } from "./color";

const FALLBACK: Swatch = { base: "#e5e4e0", mod: "#c9c8c4", accent: "#c2410c", legend: "#3a3a3a" };

/** Code-drawn picture of a product in the selected options. */
export function ProductPreview({
  product,
  selection,
  className,
}: {
  product: Product;
  selection: Selection;
  className?: string;
}) {
  const pick = (group: string) => findChoice(product, group, selection[group]);
  const label = `${product.name} 미리보기: ${describeSelection(product, selection)}`;

  switch (product.preview) {
    case "keyboard": {
      const layout = (pick("layout")?.layout ?? "75") as KeyboardLayout;
      return (
        <KeyboardSvg
          layout={layout}
          keycap={pick("keycap")?.swatch ?? FALLBACK}
          housing={pick("housing")?.swatch ?? { base: "#d5d7db" }}
          lowProfile={selection.switch === "lp-linear"}
          label={label}
          className={className}
        />
      );
    }
    case "keycaps":
      return <KeyboardSvg layout="75" keycap={pick("keycap")?.swatch ?? FALLBACK} label={label} className={className} />;
    case "deskmat": {
      const large = selection.size === "l";
      const sw = pick("color")?.swatch ?? { base: "#45464a" };
      const w = large ? 900 : 600;
      const h = large ? 400 : 300;
      return (
        <svg viewBox="0 0 920 430" role="img" aria-label={label} className={className}>
          <title>{label}</title>
          <g transform={`translate(${(920 - w) / 2} ${(420 - h) / 2})`}>
            <rect x={0} y={6} width={w} height={h} rx={22} fill="rgb(20 20 20 / 0.08)" />
            <rect width={w} height={h} rx={22} className="kb-fill" style={{ fill: sw.base }} />
            <rect
              x={10}
              y={10}
              width={w - 20}
              height={h - 20}
              rx={14}
              fill="none"
              strokeWidth={2}
              strokeDasharray="7 6"
              className="kb-fill"
              style={{ stroke: sw.legend ?? shade(sw.base, -0.2) }}
            />
          </g>
        </svg>
      );
    }
    case "wristrest": {
      const len = { "65": 320, "75": 340, tkl: 365 }[(pick("length")?.layout ?? "75") as KeyboardLayout];
      const w = len * 2.2;
      return (
        <svg viewBox="0 0 860 240" role="img" aria-label={label} className={className}>
          <title>{label}</title>
          <defs>
            <linearGradient id="walnut" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7a5236" />
              <stop offset="1" stopColor="#5a3a25" />
            </linearGradient>
          </defs>
          <g transform={`translate(${(860 - w) / 2} 60)`}>
            <ellipse cx={w / 2} cy={118} rx={w * 0.48} ry={9} fill="rgb(20 20 20 / 0.10)" />
            <rect width={w} height={110} rx={26} fill="url(#walnut)" />
            {[22, 44, 70, 88].map((gy, i) => (
              <path
                key={gy}
                d={`M 20 ${gy} C ${w * 0.3} ${gy - 8 + i * 3}, ${w * 0.6} ${gy + 9 - i * 2}, ${w - 20} ${gy - 2}`}
                stroke="#4a2f1d"
                strokeOpacity={0.35}
                strokeWidth={1.5}
                fill="none"
              />
            ))}
          </g>
        </svg>
      );
    }
  }
}
