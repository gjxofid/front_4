"use client";

import { motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { formatWon } from "@/lib/format";
import { maxQty } from "@/lib/cart";
import { applyChoice, defaultSelection, describeSelection, findChoice, unitPrice, variantStock } from "@/lib/pricing";
import { selectionFromSearch } from "@/lib/selection-url";
import type { Choice, OptionGroup, Product, Selection } from "@/lib/types";
import { useCart, useCartUi } from "@/store/cart";
import { useToast } from "@/store/toast";
import { QtyStepper } from "../cart/QtyStepper";
import { ProductPreview } from "../preview/ProductPreview";
import { hasWebGL } from "../preview/webgl";
import { WishButton } from "./WishButton";

const LOW_STOCK = 5;

const noSubscribe = () => () => {};

// three.js (~600 KB) is fetched only when someone switches to 3D
const Keyboard3D = dynamic(() => import("../preview/Keyboard3D"), {
  ssr: false,
  loading: () => (
    <p role="status" className="grid h-full place-items-center text-[14px] text-muted">
      3D 미리보기를 불러오는 중…
    </p>
  ),
});

/** Korean particle 로/으로 for the word before it ('리니어로', '그린으로', '레일로'). */
function ro(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "로";
  const jong = code % 28;
  return jong === 0 || jong === 8 ? "로" : "으로"; // 8 = ㄹ
}

/**
 * Options can arrive in the URL (`?switch=silent-linear&layout=tkl`, from assistant cards and cart lines).
 * The page is prerendered with the default options, and this small child applies the URL's choices once in
 * the browser. It sits in its own Suspense boundary so reading the URL doesn't push the whole configurator
 * out of the static HTML, and it updates the existing state instead of remounting the configurator (a
 * remount would throw away a click made right after the page loaded).
 */
function SelectionFromUrl({ product, onSelection }: { product: Product; onSelection: (s: Selection) => void }) {
  const query = useSearchParams().toString();
  const applied = useRef<string | null>(null);
  useEffect(() => {
    if (applied.current === query) return;
    applied.current = query;
    if (query) onSelection(selectionFromSearch(product, new URLSearchParams(query)));
  }, [query, product, onSelection]);
  return null;
}

export function ProductConfigurator({ product }: { product: Product }) {
  const [selection, setSelection] = useState<Selection>(() => defaultSelection(product));
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState("");
  const add = useCart((s) => s.add);
  const openCart = useCartUi((s) => s.setOpen);
  const toast = useToast((s) => s.show);
  const reduce = useReducedMotion();
  const [view, setView] = useState<"2d" | "3d">("2d");
  // false on the server and in the first client render, then the browser's real answer
  const webgl = useSyncExternalStore(noSubscribe, hasWebGL, () => false);
  // 3D only for keyboards, with WebGL, and not for people who asked for less motion
  const can3d = product.preview === "keyboard" && !reduce && webgl;
  const show3d = can3d && view === "3d";

  const price = unitPrice(product, selection);
  const stock = variantStock(product, selection);
  const limit = maxQty(product, selection);
  const soldOut = stock === 0;
  const qtyShown = Math.min(Math.max(qty, 1), Math.max(limit, 1));

  function choose(group: OptionGroup, choice: Choice) {
    const { selection: next, adjusted } = applyChoice(product, selection, group.id, choice.id);
    setSelection(next);
    setNotice(
      adjusted
        .map((a) => {
          const g = product.optionGroups.find((x) => x.id === a.groupId)!;
          const to = findChoice(product, a.groupId, a.to)!;
          return `${choice.label}에 맞춰 ${g.label}도 '${to.label}'${ro(to.label)} 바꿨어요.`;
        })
        .join(" "),
    );
  }

  function addToCart() {
    const added = add(product, selection, qtyShown);
    if (added === 0) {
      toast({ message: "더 담을 수 없어요", detail: "이 조합은 장바구니에 담을 수 있는 최대 수량이에요.", tone: "warn" });
      return;
    }
    toast({
      message: `장바구니에 ${added}개 담았어요`,
      detail: added < qtyShown ? `재고 한도 때문에 ${qtyShown}개 중 ${added}개만 담았어요.` : undefined,
      tone: added < qtyShown ? "warn" : "default",
      action: { label: "장바구니 보기", run: () => openCart(true) },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
      <Suspense fallback={null}>
        <SelectionFromUrl product={product} onSelection={setSelection} />
      </Suspense>
      {/* preview: sticky beside the options on wide screens */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-surface-2">
          {show3d ? (
            <Keyboard3D
              layout={(findChoice(product, "layout", selection.layout)?.layout ?? "75")}
              keycap={findChoice(product, "keycap", selection.keycap)?.swatch ?? { base: "#e5e4e0" }}
              housing={findChoice(product, "housing", selection.housing)?.swatch ?? { base: "#d5d7db" }}
              lowProfile={selection.switch === "lp-linear"}
              label={`${product.name} 미리보기: ${describeSelection(product, selection)}`}
            />
          ) : (
            <div className="grid h-full place-items-center p-6 sm:p-10">
              <ProductPreview product={product} selection={selection} className="w-full drop-shadow-sm" />
            </div>
          )}
        </div>
        {can3d && (
          <div role="group" aria-label="미리보기 방식" className="mt-3 flex justify-center">
            <div className="inline-flex rounded-full border border-line-strong bg-surface p-1">
              {(["2d", "3d"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`h-9 rounded-full px-4 text-[14px] font-medium transition-colors ${
                    view === v ? "bg-fg text-white" : "text-muted hover:text-fg"
                  }`}
                >
                  {v === "2d" ? "2D 도면" : "3D로 보기"}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[34px]">{product.name}</h1>
          <WishButton slug={product.slug} name={product.name} />
        </div>
        <p className="mt-2 text-muted">{product.tagline}</p>

        <div className="mt-5 flex items-baseline gap-3">
          {/* new price fades in; no exit animation so two prices never overlap */}
          <motion.p
            key={price}
            initial={reduce ? false : { y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.22 }}
            className="tabular text-[26px] font-bold"
          >
            {formatWon(price)}
          </motion.p>
          <StockLabel stock={stock} />
        </div>

        <div className="mt-8 space-y-7">
          {product.optionGroups.map((group) => (
            <OptionFieldset
              key={group.id}
              group={group}
              value={selection[group.id]}
              onChoose={(c) => choose(group, c)}
            />
          ))}
        </div>

        <p aria-live="polite" className="mt-4 min-h-5 text-[14px] text-accent">
          {notice}
        </p>

        {/* on phones the buy bar stays at the bottom while scrolling through options */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex items-center gap-3 border-t border-line bg-bg/95 px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <QtyStepper value={qtyShown} max={Math.max(limit, 1)} onChange={setQty} label={`${product.name} 수량`} />
          <motion.button
            type="button"
            whileTap={reduce || soldOut ? undefined : { scale: 0.97 }}
            onClick={addToCart}
            disabled={soldOut}
            className="h-11 min-w-0 flex-1 whitespace-nowrap rounded-full bg-accent px-5 font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-fg"
          >
            {soldOut ? (
              "이 조합은 품절이에요"
            ) : (
              <>
                <span className="sr-only sm:not-sr-only">장바구니 </span>담기 · <span className="tabular">{formatWon(price * qtyShown)}</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

function StockLabel({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-[14px] font-medium text-danger">품절</span>;
  if (stock <= LOW_STOCK) return <span className="text-[14px] font-medium text-accent">{stock}개 남음</span>;
  return <span className="text-[14px] text-ok">재고 있음</span>;
}

function OptionFieldset({
  group,
  value,
  onChoose,
}: {
  group: OptionGroup;
  value: string;
  onChoose: (c: Choice) => void;
}) {
  const name = useId();
  const current = group.choices.find((c) => c.id === value);
  const hasSwatches = group.choices.every((c) => c.swatch);

  return (
    <fieldset>
      <legend className="mb-3 flex w-full items-baseline gap-2">
        <span className="font-semibold">{group.label}</span>
        <span className="text-[14px] text-muted">{current?.label}</span>
      </legend>
      <div className={hasSwatches ? "flex flex-wrap gap-2.5" : "grid gap-2 sm:grid-cols-2"}>
        {group.choices.map((c) => {
          const out = c.stock === 0;
          const checked = c.id === value;
          if (hasSwatches) {
            return (
              <label
                key={c.id}
                title={`${c.label}${c.priceDelta ? ` (+${formatWon(c.priceDelta)})` : ""}${out ? " · 품절" : ""}`}
                className={`relative grid h-12 w-12 cursor-pointer place-items-center rounded-full border-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
                  checked ? "border-fg" : "border-transparent hover:border-line-strong"
                } ${out ? "cursor-not-allowed opacity-40" : ""}`}
              >
                <input
                  type="radio"
                  name={name}
                  value={c.id}
                  checked={checked}
                  disabled={out}
                  onChange={() => onChoose(c)}
                  className="sr-only"
                />
                <SwatchDot choice={c} />
                <span className="sr-only">
                  {c.label}
                  {c.note ? `, ${c.note}` : ""}
                  {c.priceDelta ? `, ${formatWon(c.priceDelta)} 추가` : ""}
                  {out ? ", 품절" : ""}
                </span>
                {out && <span aria-hidden="true" className="absolute h-0.5 w-9 rotate-45 rounded bg-fg" />}
              </label>
            );
          }
          return (
            <label
              key={c.id}
              className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
                checked ? "border-fg bg-surface shadow-card" : "border-line bg-surface hover:border-line-strong"
              } ${out ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <input
                type="radio"
                name={name}
                value={c.id}
                checked={checked}
                disabled={out}
                onChange={() => onChoose(c)}
                className="sr-only"
              />
              <span className="min-w-0">
                <span className="block font-medium">{c.label}</span>
                {c.note && <span className="mt-0.5 block text-[13px] text-muted">{c.note}</span>}
              </span>
              <span className="tabular shrink-0 text-[13px] text-muted">
                {out ? "품절" : c.priceDelta ? `+${formatWon(c.priceDelta)}` : ""}
              </span>
            </label>
          );
        })}
      </div>
      {hasSwatches && current?.note && <p className="mt-2 text-[13px] text-muted">{current.note}</p>}
    </fieldset>
  );
}

function SwatchDot({ choice }: { choice: Choice }) {
  const s = choice.swatch!;
  return (
    <span
      aria-hidden="true"
      className="block h-9 w-9 overflow-hidden rounded-full ring-1 ring-black/10"
      style={{
        background: s.accent
          ? `conic-gradient(${s.base} 0 50%, ${s.mod ?? s.base} 50% 80%, ${s.accent} 80% 100%)`
          : s.base,
      }}
    />
  );
}
