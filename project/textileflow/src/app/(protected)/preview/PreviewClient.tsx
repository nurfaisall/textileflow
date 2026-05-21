"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { TextInput } from "@/components/ui/Inputs";
import { useConfirm, useToast } from "@/components/ui/Toast";
import {
  IconArrowDown,
  IconArrowUp,
  IconCalendar,
  IconChevLeft,
  IconChevRight,
  IconEdit,
  IconReset,
  IconSearch,
  IconTrash,
} from "@/components/icons";
import { cx } from "@/lib/utils";
import { fmtDate, fmtID, toNumber } from "@/lib/format";
import { columnsFor, type ColumnSchema } from "@/lib/schemas/columns";
import { ColumnVisDropdown } from "./ColumnVisDropdown";
import { ExportButton } from "./ExportButton";
import { EditModal } from "./EditModal";

type Table = "pd" | "zb";
type RowAny = Record<string, string | number | null>;

const PAGE_SIZE = 50;
const COLVIS_LS = (t: Table) => `textileflow:colvis:${t}`;

function loadColVis(table: Table, columns: readonly ColumnSchema[]): Record<string, boolean> {
  if (typeof window === "undefined") {
    const v: Record<string, boolean> = {};
    columns.forEach((c) => (v[c.key] = !!c.defaultVisible));
    return v;
  }
  try {
    const raw = localStorage.getItem(COLVIS_LS(table));
    if (raw) return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    // ignore parse errors
  }
  const v: Record<string, boolean> = {};
  columns.forEach((c) => (v[c.key] = !!c.defaultVisible));
  return v;
}

function saveColVis(table: Table, v: Record<string, boolean>): void {
  if (typeof window !== "undefined") localStorage.setItem(COLVIS_LS(table), JSON.stringify(v));
}

export function PreviewClient({ initialTable }: { initialTable: Table }) {
  const router = useRouter();
  const search = useSearchParams();
  const { data: session } = useSession();
  const role = session?.user?.role;
  const canEdit = role === "ADMIN";
  const canExport = role === "ADMIN" || role === "OPERATOR";

  const toast = useToast();
  const confirm = useConfirm();

  const [table, setTable] = useState<Table>(initialTable);
  const columns = columnsFor(table);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [buyer, setBuyer] = useState("");
  const [kode, setKode] = useState("");
  const [corak, setCorak] = useState("");

  const [sortBy, setSortBy] = useState("tanggal");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<RowAny[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [colVis, setColVis] = useState<Record<string, boolean>>(() => loadColVis(table, columns));
  const [editingRow, setEditingRow] = useState<RowAny | null>(null);

  // Sync URL when table changes
  useEffect(() => {
    const sp = new URLSearchParams(search?.toString() ?? "");
    if (sp.get("table") !== table) {
      sp.set("table", table);
      router.replace(`/preview?${sp.toString()}`);
    }
  }, [table, router, search]);

  useEffect(() => {
    setColVis(loadColVis(table, columns));
  }, [table, columns]);

  useEffect(() => {
    setPage(1);
  }, [from, to, buyer, kode, corak, table]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (buyer) params.set("buyer", buyer);
    if (kode) params.set("kode", kode);
    if (corak) params.set("corak", corak);
    params.set("sortBy", sortBy);
    params.set("sortDir", sortDir);
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));

    fetch(`/api/${table}?${params.toString()}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? r.statusText);
        return (await r.json()) as { rows: RowAny[]; total: number };
      })
      .then((data) => {
        if (!cancelled) {
          setRows(data.rows);
          setTotal(data.total);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          toast.error("Gagal memuat data: " + err.message);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [table, from, to, buyer, kode, corak, sortBy, sortDir, page, toast]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const visibleColumns = columns.filter((c) => colVis[c.key]);
  const visibleCount = visibleColumns.length;

  const onSort = (key: string) => {
    if (sortBy === key) {
      if (sortDir === "desc") setSortDir("asc");
      else {
        setSortBy("tanggal");
        setSortDir("desc");
      }
    } else {
      setSortBy(key);
      setSortDir("desc");
    }
  };

  const resetFilters = () => {
    setFrom("");
    setTo("");
    setBuyer("");
    setKode("");
    setCorak("");
  };

  const toggleCol = (key: string) => {
    const next = { ...colVis, [key]: !colVis[key] };
    setColVis(next);
    saveColVis(table, next);
  };

  const onResetCols = () => {
    const def: Record<string, boolean> = {};
    columns.forEach((c) => (def[c.key] = !!c.defaultVisible));
    setColVis(def);
    saveColVis(table, def);
  };

  const reload = () => {
    setPage((p) => p);
    setRows((r) => [...r]);
  };

  const handleDelete = async (row: RowAny) => {
    const ok = await confirm({
      title: "Hapus baris?",
      body: `Yakin hapus baris tanggal ${fmtDate(row.tanggal as string)} buyer ${row.buyer}? Data masih bisa direstore admin DB (soft delete).`,
      confirmLabel: "Ya, hapus",
      cancelLabel: "Batal",
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/${table}/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Gagal hapus");
      return;
    }
    toast.success("Baris dihapus (soft delete)");
    reload();
  };

  const handleEditSave = async (changed: Record<string, unknown>) => {
    if (!editingRow) return;
    const res = await fetch(`/api/${table}/${editingRow.id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(changed),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Gagal simpan perubahan");
      return;
    }
    toast.success("Perubahan tersimpan");
    setEditingRow(null);
    reload();
  };

  const filterObj = useMemo(() => ({ from, to, buyer, kode, corak }), [from, to, buyer, kode, corak]);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Tabs
          value={table}
          onChange={setTable}
          options={[
            { value: "pd", label: "PD" },
            { value: "zb", label: "ZB" },
          ]}
        />
        <div className="flex items-center gap-2">
          <ColumnVisDropdown
            columns={columns}
            colVis={colVis}
            onToggle={toggleCol}
            visibleCount={visibleCount}
            totalCount={columns.length}
            onResetDefault={onResetCols}
          />
          {canExport ? (
            <ExportButton table={table} filter={filterObj} visibleColumns={visibleColumns} />
          ) : null}
        </div>
      </div>

      <Card className="p-4">
        <div className="flex items-end gap-3 flex-wrap">
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Dari tanggal</label>
            <TextInput
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              wrapperClassName="w-[150px]"
              icon={<IconCalendar size={14} />}
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Sampai tanggal</label>
            <TextInput
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              wrapperClassName="w-[150px]"
              icon={<IconCalendar size={14} />}
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Buyer</label>
            <TextInput
              value={buyer}
              onChange={(e) => setBuyer(e.target.value)}
              placeholder="ketik untuk filter…"
              wrapperClassName="w-[180px]"
              icon={<IconSearch size={14} />}
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Kode</label>
            <TextInput
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              placeholder="K-…"
              wrapperClassName="w-[140px]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Corak</label>
            <TextInput
              value={corak}
              onChange={(e) => setCorak(e.target.value)}
              placeholder="motif/polos…"
              wrapperClassName="w-[160px]"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" onClick={resetFilters} icon={<IconReset size={14} />}>
              Reset
            </Button>
          </div>
        </div>
        <div className="mt-3 text-[12px] text-slate-500">
          Menampilkan{" "}
          <span className="text-slate-900 font-medium mono tnum">{total.toLocaleString("id-ID")}</span>{" "}
          baris hasil filter · halaman <span className="mono">{page}/{totalPages}</span> · {visibleCount} dari{" "}
          {columns.length} kolom terlihat
        </div>
      </Card>

      <Card>
        <div className="overflow-auto max-h-[62vh]">
          <table className="w-full text-[12px]">
            <thead className="sticky-th">
              <tr className="border-b border-slate-200">
                {visibleColumns.map((c) => (
                  <th
                    key={c.key}
                    className="px-2.5 py-2.5 text-left font-medium text-slate-600 whitespace-nowrap select-none"
                  >
                    <button
                      onClick={() => onSort(c.key)}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>{c.label}</span>
                      {sortBy === c.key && sortDir === "asc" ? (
                        <IconArrowUp size={12} className="text-brand-600" />
                      ) : null}
                      {sortBy === c.key && sortDir === "desc" ? (
                        <IconArrowDown size={12} className="text-brand-600" />
                      ) : null}
                    </button>
                  </th>
                ))}
                {canEdit ? (
                  <th className="px-2.5 py-2.5 text-left font-medium text-slate-600 w-[110px] sticky-action">
                    Aksi
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={visibleCount + (canEdit ? 1 : 0)}
                    className="px-4 py-12 text-center"
                  >
                    <div className="shimmer rounded-md h-6 max-w-xs mx-auto" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleCount + (canEdit ? 1 : 0)}
                    className="px-4 py-12 text-center text-slate-400 text-[13px]"
                  >
                    <div className="inline-flex flex-col items-center gap-2">
                      <IconSearch size={20} className="text-slate-300" />
                      <span>Tidak ada data sesuai filter</span>
                      <button
                        className="text-brand-600 hover:underline text-[12px]"
                        onClick={resetFilters}
                      >
                        Reset filter
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={String(row.id)}
                    className="border-b border-slate-100 hover:bg-slate-50/60 bg-white"
                  >
                    {visibleColumns.map((c) => (
                      <DataCell key={c.key} col={c} row={row} />
                    ))}
                    {canEdit ? (
                      <td className="px-2.5 py-1.5 sticky-action bg-white">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingRow(row)}
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-brand-600"
                            title="Edit"
                          >
                            <IconEdit size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(row)}
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-rose-600"
                            title="Hapus"
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-2">
          <div className="text-[12px] text-slate-500">
            {total > 0 ? (
              <>
                Menampilkan{" "}
                <span className="mono tnum">
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(total, page * PAGE_SIZE)}
                </span>{" "}
                dari <span className="mono tnum">{total.toLocaleString("id-ID")}</span> baris
              </>
            ) : (
              "Tidak ada baris"
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              icon={<IconChevLeft size={14} />}
            >
              Prev
            </Button>
            <PageNumbers page={page} totalPages={totalPages} onChange={setPage} />
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              iconRight={<IconChevRight size={14} />}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {editingRow ? (
        <EditModal
          row={editingRow}
          columns={columns}
          onClose={() => setEditingRow(null)}
          onSave={handleEditSave}
        />
      ) : null}
    </div>
  );
}

function DataCell({ col, row }: { col: ColumnSchema; row: RowAny }) {
  const v = row[col.key];
  let cls = "px-2.5 py-1.5 mono tnum whitespace-nowrap";
  let display: React.ReactNode = "—";

  if (col.type === "date") {
    display = v ? fmtDate(v as string) : "—";
    cls += " text-slate-700";
  } else if (col.type === "number") {
    display = v == null ? "—" : fmtID(v as number, 2);
    cls += " text-right text-slate-700";
  } else if (col.type === "percent") {
    const n = toNumber(v);
    display = v == null ? "—" : n.toFixed(2) + "%";
    cls += " text-right";
    if (col.key === "grade_a_pct") {
      if (n >= 90) cls += " bg-emerald-50 text-emerald-700";
      else if (n >= 70) cls += " bg-amber-50 text-amber-700";
      else cls += " bg-rose-50 text-rose-700";
    } else {
      cls += " text-slate-700";
    }
  } else {
    display = v == null || v === "" ? <span className="text-slate-300">—</span> : String(v);
    cls += " text-slate-700 font-sans";
  }
  return <td className={cls}>{display}</td>;
}

function PageNumbers({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (n: number) => void;
}) {
  const items: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) items.push(i);
  } else {
    items.push(1);
    if (page > 3) items.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) items.push(i);
    if (page < totalPages - 2) items.push("…");
    items.push(totalPages);
  }
  return (
    <>
      {items.map((p, i) =>
        p === "…" ? (
          <span key={"e" + i} className="px-2 text-slate-400 text-[12px]">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={cx(
              "h-7 min-w-[28px] px-1.5 text-[12px] rounded-md mono tnum",
              p === page ? "bg-brand-600 text-white" : "text-slate-700 hover:bg-slate-100",
            )}
          >
            {p}
          </button>
        ),
      )}
    </>
  );
}
