import type { ColumnSchema } from "@/lib/schemas/columns";

export type ParsedRow = Record<string, string | null>;

export function parseTsv(text: string): string[][] {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.length > 0)
    .map((line) =>
      line.split("\t").map((cell) => {
        const v = cell.trim();
        return v;
      }),
    );
}

export function rowsToObjects(
  parsed: string[][],
  columns: readonly ColumnSchema[],
): ParsedRow[] {
  return parsed.map((row) => {
    const obj: ParsedRow = {};
    columns.forEach((col, i) => {
      const v = row[i];
      obj[col.key] = v === undefined || v === "" ? null : v;
    });
    return obj;
  });
}

export function detectTable(colCount: number): "pd" | "zb" | null {
  if (colCount === 71) return "pd";
  if (colCount === 74) return "zb";
  return null;
}

export function validateCell(value: unknown, type: ColumnSchema["type"]): string | null {
  if (value === null || value === undefined || value === "") return null;
  const s = String(value);
  if (type === "number" || type === "percent") {
    if (Number.isNaN(Number(s))) return "tidak valid sebagai angka";
    if (type === "percent") {
      const n = Number(s);
      if (n < 0 || n > 100) return "persentase harus 0–100";
    }
  }
  if (type === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "format harus YYYY-MM-DD";
  }
  return null;
}
