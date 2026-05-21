import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { pdUpdateSchema } from "@/lib/schemas/pd";
import { softDeletePd, updatePd } from "@/lib/services/pd";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = pdUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: { issues: parsed.error.issues } },
      { status: 400 },
    );
  }

  const row = await updatePd(id, parsed.data);
  if (!row) return NextResponse.json({ error: "Not Found" }, { status: 404 });
  return NextResponse.json({ ok: true, row });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const ok = await softDeletePd(id);
  if (!ok) return NextResponse.json({ error: "Not Found" }, { status: 404 });
  return NextResponse.json({ ok: true, id });
}
