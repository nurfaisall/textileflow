import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { dashboardQuerySchema } from "@/lib/schemas/listQuery";
import { getDashboard } from "@/lib/services/dashboard";

export async function GET(req: NextRequest) {
  const auth = await requireRole("ADMIN", "OPERATOR", "VIEWER");
  if (!auth.ok) return auth.response;

  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = dashboardQuerySchema.safeParse(params);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Invalid query";
    return NextResponse.json(
      { error: first, details: { issues: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const payload = await getDashboard(parsed.data);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("[GET /api/dashboard]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
