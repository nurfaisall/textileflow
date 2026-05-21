import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ColumnSchema } from "@/lib/schemas/columns";
import { fmtID, fmtDate, toNumber } from "@/lib/format";

type Row = Record<string, unknown>;

export function buildPdf(
  rows: Row[],
  visibleColumns: readonly ColumnSchema[],
  meta: { table: "pd" | "zb"; filter: Record<string, string | undefined> },
): Buffer {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(14);
  doc.text(`TextileFlow — Tabel ${meta.table.toUpperCase()}`, 40, 36);
  doc.setFontSize(9);
  doc.setTextColor(120);
  const filterText = [
    meta.filter.from && `dari ${meta.filter.from}`,
    meta.filter.to && `hingga ${meta.filter.to}`,
    meta.filter.buyer && `buyer ${meta.filter.buyer}`,
    meta.filter.kode && `kode ${meta.filter.kode}`,
    meta.filter.corak && `corak ${meta.filter.corak}`,
  ]
    .filter(Boolean)
    .join(" · ");
  doc.text(
    `Generated: ${new Date().toISOString()} · ${rows.length} baris${filterText ? " · filter: " + filterText : ""}`,
    40,
    52,
  );

  const head = [visibleColumns.map((c) => c.label)];
  const body = rows.map((r) =>
    visibleColumns.map((c) => {
      const v = r[c.key];
      if (v === null || v === undefined || v === "") return "";
      if (c.type === "date") return fmtDate(v as string);
      if (c.type === "number" || c.type === "percent") return fmtID(toNumber(v));
      return String(v);
    }),
  );

  autoTable(doc, {
    head,
    body,
    startY: 64,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didDrawPage: (data) => {
      const page = doc.getCurrentPageInfo().pageNumber;
      const total = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(
        `Halaman ${page} dari ${total}`,
        data.settings.margin.left,
        doc.internal.pageSize.getHeight() - 16,
      );
    },
  });

  const ab = doc.output("arraybuffer");
  return Buffer.from(ab);
}
