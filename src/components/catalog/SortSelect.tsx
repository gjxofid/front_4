"use client";

import { SORTS, type Sort } from "@/lib/catalog-query";

/** Submits its form as soon as the choice changes. Without JS the form's button still works. */
export function SortSelect({ value }: { value: Sort }) {
  return (
    <label className="flex items-center gap-2 text-[14px] text-muted">
      <span className="sr-only sm:not-sr-only">정렬</span>
      <select
        name="sort"
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-10 rounded-full border border-line-strong bg-surface pl-4 pr-9 text-[14px] text-fg"
      >
        {(Object.keys(SORTS) as Sort[]).map((s) => (
          <option key={s} value={s}>
            {SORTS[s]}
          </option>
        ))}
      </select>
    </label>
  );
}
