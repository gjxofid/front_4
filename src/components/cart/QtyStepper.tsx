"use client";

import { Minus, Plus } from "lucide-react";

interface Props {
  value: number;
  min?: number;
  max: number;
  onChange: (n: number) => void;
  /** what is being counted, for screen readers: "TG-One 수량" */
  label: string;
  size?: "sm" | "md";
}

export function QtyStepper({ value, min = 1, max, onChange, label, size = "md" }: Props) {
  const h = size === "sm" ? "h-8" : "h-11";
  const btn = `grid ${h} ${size === "sm" ? "w-8" : "w-11"} place-items-center rounded-full transition-colors hover:bg-surface-2 disabled:opacity-35 disabled:hover:bg-transparent`;
  return (
    <div role="group" aria-label={label} className={`inline-flex ${h} items-center rounded-full border border-line-strong bg-surface`}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="하나 빼기">
        <Minus size={16} aria-hidden="true" />
      </button>
      <output className="tabular w-8 text-center text-[15px] font-medium" aria-live="polite">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="하나 더하기">
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
