import type { ReactNode } from "react";
import { cx } from "@/lib/utils";

export type BadgeColor = "slate" | "brand" | "green" | "amber" | "rose";

const COLORS: Record<BadgeColor, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function Badge({
  children,
  color = "slate",
  className,
}: {
  children: ReactNode;
  color?: BadgeColor;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full ring-1 px-2 py-0.5 text-[11px] font-medium",
        COLORS[color],
        className,
      )}
    >
      {children}
    </span>
  );
}
