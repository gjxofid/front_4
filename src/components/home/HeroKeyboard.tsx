"use client";

import { useState } from "react";
import { getProduct } from "@/data/products";
import { ProductPreview } from "../preview/ProductPreview";

const tgOne = getProduct("tg-one")!;
const COLORWAYS = tgOne.optionGroups.find((g) => g.id === "keycap")!.choices.filter((c) => !c.requires);

/** Hero picture with a tiny taste of the builder: three keycap colourways to try. */
export function HeroKeyboard() {
  const [keycap, setKeycap] = useState("ink-orange");
  const selection = { layout: "75", switch: "cream-linear", keycap, housing: keycap === "ink-orange" ? "space-black" : "silver" };

  return (
    <div className="rounded-[28px] bg-surface-2 p-6 sm:p-10">
      <ProductPreview product={tgOne} selection={selection} className="w-full drop-shadow-sm" />
      <fieldset className="mt-6 flex items-center justify-center gap-3">
        <legend className="sr-only">키캡 색상 미리 바꿔 보기</legend>
        {COLORWAYS.map((c) => (
          <label
            key={c.id}
            title={c.label}
            className={`grid h-10 w-10 cursor-pointer place-items-center rounded-full border-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
              keycap === c.id ? "border-fg" : "border-transparent hover:border-line-strong"
            }`}
          >
            <input
              type="radio"
              name="hero-keycap"
              value={c.id}
              checked={keycap === c.id}
              onChange={() => setKeycap(c.id)}
              className="sr-only"
            />
            <span className="sr-only">{c.label}</span>
            <span
              aria-hidden="true"
              className="block h-7 w-7 rounded-full ring-1 ring-black/10"
              style={{
                background: `conic-gradient(${c.swatch!.base} 0 50%, ${c.swatch!.mod} 50% 80%, ${c.swatch!.accent} 80% 100%)`,
              }}
            />
          </label>
        ))}
      </fieldset>
    </div>
  );
}
