"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/utils";
import { IconRing } from "@/components/icons";

type Variant = "primary" | "secondary" | "ghost" | "success" | "danger" | "dangerOutline";
type Size = "sm" | "md" | "lg";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
};

const SIZES: Record<Size, string> = {
  sm: "h-7 px-2.5 text-[12px]",
  md: "h-8 px-3 text-[13px]",
  lg: "h-10 px-4 text-[14px]",
};

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-300",
  secondary: "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60",
  ghost: "text-slate-700 hover:bg-slate-100",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-300",
  danger: "bg-rose-600 text-white hover:bg-rose-700 disabled:bg-slate-300",
  dangerOutline: "bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading,
  disabled,
  className,
  type = "button",
  ...rest
}: Props) {
  return (
    <button
      type={type}
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 font-medium rounded-md transition-colors select-none",
        SIZES[size],
        VARIANTS[variant],
        (disabled || loading) && "cursor-not-allowed",
        className,
      )}
    >
      {loading ? <IconRing size={14} /> : icon}
      <span>{children}</span>
      {iconRight}
    </button>
  );
}
