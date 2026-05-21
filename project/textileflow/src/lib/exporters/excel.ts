import * as XLSX from "xlsx";
import type { ColumnSchema } from "@/lib/schemas/columns";
import { toNumber } from "@/lib/format";

type Row = Record<string, unknown>;

export function buildExcel(rows: Row[], columns: readonly ColumnSchema[]): Buffer {
  const data = rows.map((r) => {
    const out: Record<string, string | number> = {};
    columns.forEach((c) => {
      const v = r[c.key];
      if (v === null || v === undefined || v === "") {
        out[c.label] = "";
      } else if (c.type === "number" || c.type === "percent") {
        out[c.label] = toNumber(v);
      } else if (c.type === "date") {
        out[c.label] = String(v).slice(0, 10);
      } else {
        out[c.label] = String(v);
      }
    });
    return out;
  });

  const ws = XLSX.utils.json_to_sheet(data, { header: columns.map((c) => c.label) });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return buf;
}
