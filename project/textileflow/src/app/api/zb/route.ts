import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { listQuerySchema } from "@/lib/schemas/listQuery";
import { zbBulkSchema } from "@/lib/schemas/zb";
import { createManyZb, listZb } from "@/lib/services/zb";

export async function GET(req: NextRequest) {
  const auth = await requireRole("ADMIN", "OPERATOR", "VIEWER");
  if (!auth.ok) return auth.response;

  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = listQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: { issues: parsed.error.issues } },
      { status: 400 },
    );
  }

  const result = await listZb(parsed.data);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("ADMIN", "OPERATOR");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = zbBulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: { issues: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const count = await createManyZb(parsed.data.rows, auth.session.user.id);
    return NextResponse.json({ ok: true, count }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/zb]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
