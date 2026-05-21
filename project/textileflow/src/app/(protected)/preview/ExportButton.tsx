"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { useToast } from "@/components/ui/Toast";
import { IconChevDown, IconDownload } from "@/components/icons";
import type { ColumnSchema } from "@/lib/schemas/columns";

type Filter = { from?: string; to?: string; buyer?: string; kode?: string; corak?: string };

const CONTENT_TYPES: Record<"xlsx" | "csv" | "pdf", string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv;charset=utf-8",
  pdf: "application/pdf",
};

export function ExportButton({
  table,
  filter,
  visibleColumns,
}: {
  table: "pd" | "zb";
  filter: Filter;
  visibleColumns: readonly ColumnSchema[];
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const doExport = async (format: "xlsx" | "csv" | "pdf") => {
    setBusy(true);
    try {
      const res = await fetch(`/api/export`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          table,
          format,
          filter,
          visibleColumns: visibleColumns.map((c) => c.key),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(body?.error ?? `Gagal export (${res.status})`);
        return;
      }
      const disposition = res.headers.get("content-disposition") ?? "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename = match?.[1] ?? `${table}_export.${format}`;
      const blob = new Blob([await res.arrayBuffer()], { type: CONTENT_TYPES[format] });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 200);
      toast.success(`Berhasil export ke ${format.toUpperCase()}`);
    } catch (err) {
      toast.error("Gagal export: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dropdown
      width={200}
      trigger={
        <Button
          variant="secondary"
          loading={busy}
          icon={<IconDownload size={14} />}
          iconRight={<IconChevDown size={12} />}
        >
          Export
        </Button>
      }
    >
      {({ close }) => (
        <div className="py-1 w-[200px]">
          <Item onClick={() => { close(); void doExport("xlsx"); }} tag="XLSX" sub="Microsoft Excel (.xlsx)" />
          <Item onClick={() => { close(); void doExport("csv"); }} tag="CSV" sub="Comma-separated (.csv)" />
          <Item onClick={() => { close(); void doExport("pdf"); }} tag="PDF" sub="Kolom visible saja" />
        </div>
      )}
    </Dropdown>
  );
}

function Item({ onClick, tag, sub }: { onClick: () => void; tag: string; sub: string }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 text-left">
      <span className="text-[10px] font-bold text-brand-700 bg-brand-50 ring-1 ring-brand-100 rounded px-1.5 py-0.5 mono">
        {tag}
      </span>
      <span className="flex-1">
        <div className="text-[12.5px] font-medium text-slate-900">{tag}</div>
        <div className="text-[10.5px] text-slate-500">{sub}</div>
      </span>
    </button>
  );
}
