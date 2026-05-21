import Papa from "papaparse";
import type { ColumnSchema } from "@/lib/schemas/columns";
import { toNumber } from "@/lib/format";

type Row = Record<string, unknown>;

export function buildCsv(rows: Row[], columns: readonly ColumnSchema[]): string {
  const data = rows.map((r) => {
    const out: Record<string, string | number> = {};
    columns.forEach((c) => {
      const v = r[c.key];
      if (v === null || v === undefined || v === "") out[c.label] = "";
      else if (c.type === "number" || c.type === "percent") out[c.label] = toNumber(v);
      else if (c.type === "date") out[c.label] = String(v).slice(0, 10);
      else out[c.label] = String(v);
    });
    return out;
  });

  return Papa.unparse(data, {
    columns: columns.map((c) => c.label),
    quotes: true,
    delimiter: ",",
    newline: "\r\n",
  });
}
