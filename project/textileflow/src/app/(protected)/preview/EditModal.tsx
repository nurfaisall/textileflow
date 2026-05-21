"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { cx } from "@/lib/utils";
import type { ColumnSchema } from "@/lib/schemas/columns";

type RowAny = Record<string, string | number | null>;

export function EditModal({
  row,
  columns,
  onClose,
  onSave,
}: {
  row: RowAny;
  columns: readonly ColumnSchema[];
  onClose: () => void;
  onSave: (changes: Record<string, unknown>) => void;
}) {
  const [draft, setDraft] = useState<RowAny>({ ...row });
  const [changes, setChanges] = useState<Record<string, unknown>>({});

  const groups = useMemo(() => {
    const g: Record<string, ColumnSchema[]> = {};
    columns.forEach((c) => {
      (g[c.group] ||= []).push(c);
    });
    return g;
  }, [columns]);

  const firstGroup = Object.keys(groups)[0] ?? "Header";
  const [active, setActive] = useState(firstGroup);
  const activeCols = groups[active] ?? [];

  const update = (key: string, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setChanges((c) => ({ ...c, [key]: value === "" ? null : value }));
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={`Edit baris #${row.id}`}
      footer={
        <>
          <span className="text-[11px] text-slate-500 mr-auto">
            {Object.keys(changes).length} kolom diubah
          </span>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            onClick={() => onSave(changes)}
            disabled={Object.keys(changes).length === 0}
          >
            Simpan perubahan
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <div className="w-[180px] shrink-0 space-y-0.5 max-h-[60vh] overflow-y-auto">
          {Object.keys(groups).map((g) => (
            <button
              key={g}
              onClick={() => setActive(g)}
              className={cx(
                "w-full text-left px-3 py-1.5 text-[12px] rounded-md",
                active === g
                  ? "bg-brand-50 text-brand-700 font-medium"
                  : "text-slate-600 hover:bg-slate-50",
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {activeCols.map((c) => {
            const raw = draft[c.key];
            const value =
              raw == null ? "" : c.type === "date" ? String(raw).slice(0, 10) : String(raw);
            return (
              <div key={c.key}>
                <label className="block text-[11px] text-slate-500 mb-1">
                  {c.label} <span className="text-slate-400 mono">· {c.type}</span>
                </label>
                <input
                  type={c.type === "date" ? "date" : "text"}
                  value={value}
                  onChange={(e) => update(c.key, e.target.value)}
                  className={cx(
                    "w-full h-8 px-2 ring-1 ring-slate-200 rounded-md text-[12px] focus:ring-brand-500 focus:ring-2 outline-none",
                    c.type === "number" || c.type === "percent" ? "mono tnum text-right" : "",
                  )}
                />
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
