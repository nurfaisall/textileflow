"use client";

import { cx } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly Option<T>[];
}) {
  return (
    <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          type="button"
          className={cx(
            "h-8 px-3.5 text-[13px] font-medium rounded-md transition-all",
            value === o.value
              ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
              : "text-slate-600 hover:text-slate-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
