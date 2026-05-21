import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { exportBodySchema } from "@/lib/schemas/listQuery";
import { columnsFor } from "@/lib/schemas/columns";
import { listAllPdForExport } from "@/lib/services/pd";
import { listAllZbForExport } from "@/lib/services/zb";
import { buildExcel } from "@/lib/exporters/excel";
import { buildCsv } from "@/lib/exporters/csv";
import { buildPdf } from "@/lib/exporters/pdf";
import { exportFilename } from "@/lib/exporters/filename";

const CONTENT_TYPE = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
  pdf: "application/pdf",
} as const;

export async function POST(req: NextRequest) {
  const auth = await requireRole("ADMIN", "OPERATOR");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = exportBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: { issues: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { table, format, filter, visibleColumns } = parsed.data;
  const allColumns = columnsFor(table);

  try {
    const rows =
      table === "pd" ? await listAllPdForExport(filter) : await listAllZbForExport(filter);

    let payload: Buffer | string;
    if (format === "xlsx") {
      payload = buildExcel(rows, allColumns);
    } else if (format === "csv") {
      payload = buildCsv(rows, allColumns);
    } else {
      const visibleSet = new Set(visibleColumns);
      const cols = visibleColumns.length
        ? allColumns.filter((c) => visibleSet.has(c.key))
        : allColumns.filter((c) => c.defaultVisible);
      payload = buildPdf(rows, cols.length ? cols : allColumns.slice(0, 12), {
        table,
        filter,
      });
    }

    const filename = exportFilename(table, format, filter);
    const bodyOut = typeof payload === "string" ? payload : new Uint8Array(payload);
    return new NextResponse(bodyOut, {
      status: 200,
      headers: {
        "Content-Type": CONTENT_TYPE[format],
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[POST /api/export]", err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Gagal generate file", details: detail },
      { status: 500 },
    );
  }
}
