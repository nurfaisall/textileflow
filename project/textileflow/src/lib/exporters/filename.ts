import { isoTimestamp } from "@/lib/format";

export function exportFilename(
  table: "pd" | "zb",
  ext: "xlsx" | "csv" | "pdf",
  filter: { from?: string; to?: string },
): string {
  const range = filter.from || filter.to ? `${filter.from || "awal"}-${filter.to || "akhir"}` : "all";
  return `${table}_${range}_${isoTimestamp()}.${ext}`;
}
