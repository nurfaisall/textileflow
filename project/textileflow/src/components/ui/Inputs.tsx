"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "@/lib/utils";
import { IconChevDown } from "@/components/icons";

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  icon?: ReactNode;
  wrapperClassName?: string;
};

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { icon, className, wrapperClassName, ...rest },
  ref,
) {
  return (
    <div className={cx("relative inline-flex items-center", wrapperClassName)}>
      {icon ? (
        <span className="absolute left-2.5 text-slate-400 pointer-events-none">{icon}</span>
      ) : null}
      <input
        ref={ref}
        {...rest}
        className={cx(
          "h-8 w-full bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none transition-all",
          icon ? "pl-8 pr-2.5" : "px-2.5",
          rest.disabled && "bg-slate-50 text-slate-400",
          className,
        )}
      />
    </div>
  );
});

type SelectOption = { value: string; label: string };

export function Select({
  value,
  onChange,
  options,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly SelectOption[];
  className?: string;
}) {
  return (
    <div className={cx("relative inline-block", className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none h-8 w-full pl-2.5 pr-7 bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
        <IconChevDown size={14} />
      </span>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-slate-700 mb-1">
        {label}
        {required ? <span className="text-rose-500 ml-0.5">*</span> : null}
      </label>
      {children}
      {error ? (
        <div className="mt-1 text-[11px] text-rose-600">{error}</div>
      ) : hint ? (
        <div className="mt-1 text-[11px] text-slate-500">{hint}</div>
      ) : null}
    </div>
  );
}
