import type { ReactNode } from "react";
import { cx } from "@/lib/utils";

export function Card({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("bg-white rounded-xl ring-1 ring-slate-200", className)}>{children}</div>
  );
}
