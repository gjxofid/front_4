import type { KeyboardLayout, Swatch } from "@/lib/types";
import { LAYOUT_ROWS, layoutSize } from "./layouts";
import { shade } from "./color";

const U = 40; // one key unit in SVG px
const INSET = 2.5;
const PAD = 0.55; // housing border around the keys, in units

interface Props {
  layout: KeyboardLayout;
  keycap: Swatch;
  /** omit to draw a loose keycap set without a case */
  housing?: Swatch;
  /** low-profile keycaps: flatter skirt */
  lowProfile?: boolean;
  label: string;
  decorative?: boolean;
  className?: string;
}

export function KeyboardSvg({ layout, keycap, housing, lowProfile = false, label, decorative = false, className }: Props) {
  const rows = LAYOUT_ROWS[layout];
  const size = layoutSize(rows);
  const pad = housing ? PAD : 0.15;
  const w = (size.width + pad * 2) * U;
  const h = (size.height + pad * 2) * U;
  const skirt = lowProfile ? 1.5 : 4;

  const fill = { a: keycap.base, m: keycap.mod ?? keycap.base, x: keycap.accent ?? keycap.base };

  const keys: React.ReactNode[] = [];
  let y = pad * U;
  rows.forEach((row, ri) => {
    y += (row.gapAbove ?? 0) * U;
    let x = pad * U;
    row.keys.forEach(([kw, kind], ki) => {
      if (kind !== "g") {
        const kx = x + INSET;
        const ky = y + INSET;
        const kwPx = kw * U - INSET * 2;
        const khPx = U - INSET * 2;
        const color = fill[kind];
        keys.push(
          <g key={`${ri}-${ki}`}>
            {/* skirt: the darker side of the key */}
            <rect x={kx} y={ky} width={kwPx} height={khPx} rx={5} className="kb-fill" style={{ fill: shade(color, -0.18) }} />
            {/* top surface */}
            <rect
              x={kx + 2}
              y={ky + 1}
              width={kwPx - 4}
              height={khPx - skirt - 1}
              rx={4}
              className="kb-fill"
              style={{ fill: color }}
            />
            {/* legend mark */}
            {kw < 5 && (
              <rect
                x={kx + 7}
                y={ky + 6}
                width={Math.min(8, kwPx - 14)}
                height={2.2}
                rx={1.1}
                className="kb-fill"
                style={{ fill: keycap.legend ?? shade(color, -0.5), opacity: 0.75 }}
              />
            )}
          </g>,
        );
      }
      x += kw * U;
    });
    y += U;
  });

  return (
    <svg
      viewBox={`0 0 ${w} ${h + 12}`}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      className={className}
    >
      {!decorative && <title>{label}</title>}
      {housing && (
        <>
          {/* shadow on the desk */}
          <ellipse cx={w / 2} cy={h + 4} rx={w * 0.46} ry={7} fill="rgb(20 20 20 / 0.10)" />
          <rect x={0} y={0} width={w} height={h} rx={18} className="kb-fill" style={{ fill: shade(housing.base, -0.12) }} />
          <rect x={1.5} y={1} width={w - 3} height={h - 5} rx={17} className="kb-fill" style={{ fill: housing.base }} />
          <rect
            x={pad * U - 4}
            y={pad * U - 4}
            width={size.width * U + 8}
            height={size.height * U + 8}
            rx={8}
            className="kb-fill"
            style={{ fill: housing.legend ?? shade(housing.base, -0.25) }}
          />
        </>
      )}
      {keys}
    </svg>
  );
}
