"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { IconCheck, IconInfo, IconReset, IconTrash } from "@/components/icons";
import { cx } from "@/lib/utils";
import { columnsFor, type ColumnSchema } from "@/lib/schemas/columns";
import { detectTable, parseTsv, rowsToObjects, validateCell } from "@/lib/parsers/tsv";

type Table = "pd" | "zb";
type Row = Record<string, string | null>;

const TODAY_ISO = new Date().toISOString().slice(0, 10);

export function InputDataClient() {
  const router = useRouter();
  const toast = useToast();

  const [table, setTable] = useState<Table>("pd");
  const [pasted, setPasted] = useState("");
  const [parsedRows, setParsedRows] = useState<Row[] | null>(null);
  const [parseInfo, setParseInfo] = useState<{
    detected: Table | null;
    cols: number;
    took: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const columns = columnsFor(table);
  const previewCols = useMemo(() => columns.filter((c) => c.defaultVisible), [columns]);

  const handleParse = () => {
    if (!pasted.trim()) {
      toast.warn("Tidak ada data untuk di-parse");
      return;
    }
    const t0 = performance.now();
    const parsed = parseTsv(pasted);
    if (parsed.length === 0) {
      toast.warn("Tidak ada baris valid setelah parsing");
      return;
    }
    const cols = parsed[0]?.length ?? 0;
    const detected = detectTable(cols);
    const useTable: Table = detected ?? table;
    const useCols = columnsFor(useTable);
    const objs = rowsToObjects(parsed, useCols);
    setTable(useTable);
    setParsedRows(objs);
    const took = (performance.now() - t0).toFixed(1);
    setParseInfo({ detected, cols, took });

    if (detected) {
      toast.success(
        `Terdeteksi ${detected.toUpperCase()} (${cols} kolom) · ${objs.length} baris di-parse dalam ${Math.round(Number(took))}ms`,
      );
    } else {
      toast.warn(
        `Jumlah kolom (${cols}) tidak cocok PD (71) atau ZB (74). Tabel aktif: ${useTable.toUpperCase()}`,
      );
    }
  };

  const updateCell = (rowIdx: number, key: string, value: string) => {
    setParsedRows((rows) =>
      rows
        ? rows.map((r, i) =>
            i === rowIdx ? { ...r, [key]: value === "" ? null : value } : r,
          )
        : rows,
    );
  };

  const removeRow = (idx: number) => {
    setParsedRows((rows) => (rows ? rows.filter((_, i) => i !== idx) : rows));
  };

  const clearAll = () => {
    setPasted("");
    setParsedRows(null);
    setParseInfo(null);
  };

  const insertSample = () => {
    setPasted(buildSamplePaste(table));
  };

  const handleSubmit = async () => {
    if (!parsedRows || parsedRows.length === 0) {
      toast.warn("Tidak ada baris untuk disimpan");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/${table}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rows: parsedRows }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
          details?: { issues?: Array<{ path: (string | number)[]; message: string }> };
        } | null;
        if (body?.details?.issues && body.details.issues.length > 0) {
          const issue = body.details.issues[0];
          if (issue) {
            toast.error(`Validasi gagal: ${issue.path.join(".")} — ${issue.message}`);
          } else {
            toast.error(body.error ?? "Gagal simpan");
          }
        } else {
          toast.error(body?.error ?? "Gagal simpan");
        }
        return;
      }
      const data = (await res.json()) as { count: number };
      toast.success(`Berhasil simpan ${data.count} baris ke tabel ${table.toUpperCase()}`);
      setTimeout(() => router.push(`/preview?table=${table}`), 600);
    } catch (err) {
      toast.error("Gagal simpan: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 space-y-5">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
          <div>
            <div className="text-[14px] font-semibold text-slate-900">1. Paste data dari Excel</div>
            <div className="text-[12px] text-slate-500 mt-0.5">
              Salin range data Anda tanpa header, lalu tempel ke kotak di bawah. Sistem akan
              deteksi PD (71 kolom) atau ZB (74 kolom) otomatis.
            </div>
          </div>
          <Tabs
            value={table}
            onChange={(v: Table) => setTable(v)}
            options={[
              { value: "pd", label: "PD" },
              { value: "zb", label: "ZB" },
            ]}
          />
        </div>

        <textarea
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder={`Paste data dari Excel di sini (TSV — kolom dipisah TAB, baris dipisah ENTER).\nContoh:\n${TODAY_ISO}\\tORD-001\\tPT Maju Jaya\\tK-001\\tPolos\\t...`}
          className="w-full mono text-[12px] h-56 p-3 bg-slate-50 ring-1 ring-slate-200 rounded-md focus:ring-brand-500 focus:ring-2 outline-none resize-none leading-relaxed"
        />

        <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Button onClick={handleParse} icon={<IconCheck size={14} />}>
              Parse Data
            </Button>
            <Button variant="secondary" onClick={clearAll} icon={<IconReset size={14} />}>
              Bersihkan
            </Button>
            <Button variant="ghost" onClick={insertSample}>
              Sisipkan contoh {table.toUpperCase()}
            </Button>
          </div>
          {parseInfo ? (
            <div className="flex items-center gap-2">
              {parseInfo.detected ? (
                <Badge color="green">
                  Terdeteksi: {parseInfo.detected.toUpperCase()} · {parseInfo.cols} kolom
                </Badge>
              ) : (
                <Badge color="amber">
                  Jumlah kolom ({parseInfo.cols}) tidak cocok PD/ZB
                </Badge>
              )}
              <span className="text-[11px] text-slate-500 mono">parse {parseInfo.took}ms</span>
            </div>
          ) : null}
        </div>
      </Card>

      {parsedRows && parsedRows.length > 0 ? (
        <Card>
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-[14px] font-semibold text-slate-900">2. Preview & koreksi</div>
              <div className="text-[12px] text-slate-500 mt-0.5">
                Menampilkan {previewCols.length} dari {columns.length} kolom · cell border kuning =
                peringatan validasi tipe (tidak blocking).
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-slate-500">{parsedRows.length} baris siap disimpan</span>
              <Button
                variant="success"
                onClick={handleSubmit}
                loading={submitting}
                icon={<IconCheck size={14} />}
              >
                Submit semua ({parsedRows.length})
              </Button>
            </div>
          </div>

          <div className="overflow-auto max-h-[60vh]">
            <table className="w-full text-[12px]">
              <thead className="sticky-th">
                <tr className="border-b border-slate-200 text-left">
                  <th className="px-2 py-2 font-medium text-slate-500 w-10">#</th>
                  {previewCols.map((c) => (
                    <th
                      key={c.key}
                      className="px-2 py-2 font-medium text-slate-600 whitespace-nowrap"
                    >
                      {c.label} <span className="text-slate-400 font-normal">· {c.type}</span>
                    </th>
                  ))}
                  <th className="px-2 py-2 font-medium text-slate-500 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {parsedRows.map((row, i) => (
                  <tr key={i} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="px-2 py-1.5 text-slate-400 mono tnum">{i + 1}</td>
                    {previewCols.map((c) => {
                      const err = validateCell(row[c.key], c.type);
                      return (
                        <td key={c.key} className="px-1 py-0.5 align-top">
                          <input
                            value={row[c.key] ?? ""}
                            onChange={(e) => updateCell(i, c.key, e.target.value)}
                            title={err ?? ""}
                            className={cx(
                              "cell-input w-full px-2 py-1 rounded-sm bg-transparent text-[12px] mono tnum",
                              err && "cell-warn",
                              c.type === "text" && "font-sans !font-normal",
                            )}
                          />
                        </td>
                      );
                    })}
                    <td className="px-1 py-1">
                      <button
                        onClick={() => removeRow(i)}
                        className="text-slate-300 hover:text-rose-600 p-1 rounded hover:bg-slate-100"
                        title="Buang baris ini"
                      >
                        <IconTrash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-2">
            <div className="text-[11px] text-slate-500">
              Kolom yang tidak ditampilkan tetap ikut disimpan. Edit langsung di cell untuk koreksi
              inline.
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setParsedRows(null);
                  setParseInfo(null);
                }}
              >
                Batal preview
              </Button>
              <Button
                variant="success"
                onClick={handleSubmit}
                loading={submitting}
                icon={<IconCheck size={14} />}
              >
                Submit semua ({parsedRows.length})
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      <Card className="p-4 bg-brand-50 ring-brand-100">
        <div className="flex gap-3">
          <IconInfo size={18} className="text-brand-600 mt-0.5 shrink-0" />
          <div className="text-[12px] text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Tip alur cepat:</strong> Di Excel pilih range data
            tanpa header → <span className="mono">Ctrl+C</span> → tempel di kotak di atas → klik{" "}
            <em>Parse Data</em>. Target: paste 50 baris dalam <strong>&lt; 500ms</strong>, submit
            100 baris <strong>&lt; 2 detik</strong>. Format tanggal:{" "}
            <span className="mono">YYYY-MM-DD</span>.
          </div>
        </div>
      </Card>
    </div>
  );
}

function buildSamplePaste(table: Table): string {
  const cols: readonly ColumnSchema[] = columnsFor(table);
  const buyers = ["PT Maju Jaya", "PT Sumber Rejeki", "CV Mitra Tekstil"];
  const corak = ["Polos", "Garis", "Kotak"];
  const rows: string[] = [];
  for (let i = 0; i < 5; i++) {
    const row = cols.map((c) => {
      if (c.key === "tanggal") return TODAY_ISO;
      if (c.key === "order") return "ORD-" + (5000 + i);
      if (c.key === "join") return "JN-" + (5000 + i);
      if (c.key === "buyer") return buyers[i % buyers.length] ?? "PT Maju Jaya";
      if (c.key === "kode") return "K-" + String(100 + i).padStart(3, "0");
      if (c.key === "corak") return corak[i % corak.length] ?? "Polos";
      if (c.key === "d_hash") return "D" + ((i % 9) + 1);
      if (c.key === "cw") return "CW" + ((i % 4) + 1);
      if (c.key === "jumlah") return (1200 + i * 137).toFixed(2);
      if (c.key === "finish") return (1180 + i * 137).toFixed(2);
      if (c.key === "susut") return (18 + i).toFixed(2);
      if (c.key === "grade_a_pcs") return "50";
      if (c.key === "grade_a_yard") return (1050 + i * 120).toFixed(2);
      if (c.key === "grade_a_pct") return (88 + i).toFixed(2);
      if (c.type === "number") return (Math.random() * 100).toFixed(2);
      if (c.type === "percent") return (Math.random() * 5).toFixed(2);
      if (c.type === "text")
        return c.key.endsWith("_jenis_cacat") || c.key.endsWith("_keterangan")
          ? ""
          : "val-" + (i + 1);
      return "";
    });
    rows.push(row.join("\t"));
  }
  return rows.join("\n");
}
