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
  decorative = false,
}: {
  product: Product;
  selection: Selection;
  className?: string;
  /** inside a link or next to the product name: hide from screen readers so the name isn't read twice */
  decorative?: boolean;
}) {
  const pick = (group: string) => findChoice(product, group, selection[group]);
  const label = `${product.name} 미리보기: ${describeSelection(product, selection)}`;
  const a11y = decorative ? ({ "aria-hidden": true } as const) : ({ role: "img", "aria-label": label } as const);
  const title = decorative ? null : <title>{label}</title>;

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
          decorative={decorative}
          className={className}
        />
      );
    }
    case "keycaps":
      return (
        <KeyboardSvg
          layout="75"
          keycap={pick("keycap")?.swatch ?? FALLBACK}
          label={label}
          decorative={decorative}
          className={className}
        />
      );
    case "deskmat": {
      const sw = pick("color")?.swatch ?? { base: "#45464a" };
      // mm, drawn at 1px per mm; no size option means a small mouse pad
      const [w, h] = selection.size === "l" ? [900, 400] : selection.size === "m" ? [600, 300] : [300, 250];
      return (
        <svg viewBox="0 0 920 430" {...a11y} className={className}>
          {title}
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
      const fabric = pick("color")?.swatch;
      return (
        <svg viewBox="0 0 860 240" {...a11y} className={className}>
          {title}
          <defs>
            <linearGradient id="walnut" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7a5236" />
              <stop offset="1" stopColor="#5a3a25" />
            </linearGradient>
          </defs>
          <g transform={`translate(${(860 - w) / 2} 60)`}>
            <ellipse cx={w / 2} cy={118} rx={w * 0.48} ry={9} fill="rgb(20 20 20 / 0.10)" />
            {fabric ? (
              <>
                <rect width={w} height={110} rx={50} className="kb-fill" style={{ fill: fabric.base }} />
                <rect
                  x={14}
                  y={12}
                  width={w - 28}
                  height={86}
                  rx={40}
                  fill="none"
                  strokeWidth={2}
                  strokeDasharray="6 6"
                  className="kb-fill"
                  style={{ stroke: fabric.legend ?? shade(fabric.base, -0.2) }}
                />
              </>
            ) : (
              <>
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
              </>
            )}
          </g>
        </svg>
      );
    }
    case "cable": {
      const sw = pick("color")?.swatch ?? { base: "#d9541a" };
      const edge = sw.legend ?? shade(sw.base, -0.3);
      // a coil drawn as overlapping loops between two straight runs
      const loops = Array.from({ length: 11 }, (_, i) => 300 + i * 26);
      return (
        <svg viewBox="0 0 860 300" {...a11y} className={className}>
          {title}
          <g fill="none" strokeLinecap="round">
            <path d="M 70 150 L 290 150" strokeWidth={12} className="kb-fill" style={{ stroke: edge }} />
            <path d="M 70 150 L 290 150" strokeWidth={8} className="kb-fill" style={{ stroke: sw.base }} />
            {loops.map((x) => (
              <ellipse key={x} cx={x} cy={150} rx={22} ry={46} strokeWidth={9} className="kb-fill" style={{ stroke: sw.base }} />
            ))}
            {loops.map((x) => (
              <path key={`e${x}`} d={`M ${x - 22} 150 A 22 46 0 0 0 ${x + 22} 150`} strokeWidth={2} className="kb-fill" style={{ stroke: edge }} />
            ))}
            <path d="M 570 150 L 790 150" strokeWidth={12} className="kb-fill" style={{ stroke: edge }} />
            <path d="M 570 150 L 790 150" strokeWidth={8} className="kb-fill" style={{ stroke: sw.base }} />
          </g>
          {/* plugs */}
          <rect x={22} y={136} width={52} height={28} rx={6} fill="#c8c9cc" />
          <rect x={786} y={138} width={46} height={24} rx={8} fill="#c8c9cc" />
          <rect x={826} y={144} width={14} height={12} rx={3} fill="#9a9ca1" />
        </svg>
      );
    }
  }
}
