"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/utils";

type ChildrenArg = ((args: { close: () => void }) => ReactNode) | ReactNode;

export function Dropdown({
  trigger,
  children,
  align = "right",
  width = 200,
}: {
  trigger: ReactNode;
  children: ChildrenArg;
  align?: "left" | "right";
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open ? (
        <div
          className={cx(
            "absolute z-30 mt-1 bg-white ring-1 ring-slate-200 rounded-lg shadow-lg py-1",
            align === "right" ? "right-0" : "left-0",
          )}
          style={{ minWidth: width }}
        >
          {typeof children === "function" ? children({ close: () => setOpen(false) }) : children}
        </div>
      ) : null}
    </div>
  );
}
