"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { IconChevDown, IconColumns } from "@/components/icons";
import type { ColumnSchema } from "@/lib/schemas/columns";

export function ColumnVisDropdown({
  columns,
  colVis,
  onToggle,
  visibleCount,
  totalCount,
  onResetDefault,
}: {
  columns: readonly ColumnSchema[];
  colVis: Record<string, boolean>;
  onToggle: (key: string) => void;
  visibleCount: number;
  totalCount: number;
  onResetDefault: () => void;
}) {
  const groups = useMemo(() => {
    const g: Record<string, ColumnSchema[]> = {};
    columns.forEach((c) => {
      (g[c.group] ||= []).push(c);
    });
    return g;
  }, [columns]);

  return (
    <Dropdown
      width={320}
      trigger={
        <Button
          variant="secondary"
          icon={<IconColumns size={14} />}
          iconRight={<IconChevDown size={12} />}
        >
          Kolom <span className="text-slate-400 ml-1">{visibleCount}/{totalCount}</span>
        </Button>
      }
    >
      {() => (
        <div className="w-[320px] max-h-[70vh] overflow-y-auto">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
            <div className="text-[12px] font-medium text-slate-700">Kolom yang ditampilkan</div>
            <button
              onClick={onResetDefault}
              className="text-[11px] text-brand-600 hover:underline"
            >
              Reset default
            </button>
          </div>
          {Object.entries(groups).map(([group, cols]) => (
            <div key={group}>
              <div className="px-3 pt-2.5 pb-1 text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                {group}
              </div>
              {cols.map((c) => (
                <label
                  key={c.key}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={!!colVis[c.key]}
                    onChange={() => onToggle(c.key)}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-[12px] text-slate-700">{c.label}</span>
                  <span className="ml-auto text-[10px] text-slate-400 mono">{c.type}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </Dropdown>
  );
}
