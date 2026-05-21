import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { userCreateSchema } from "@/lib/schemas/listQuery";
import { createUser, listUsers } from "@/lib/services/users";

export async function GET() {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  const users = await listUsers();
  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = userCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: { issues: parsed.error.issues } },
      { status: 400 },
    );
  }

  const result = await createUser(parsed.data);
  if ("error" in result) {
    return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });
  }
  return NextResponse.json({ ok: true, user: result }, { status: 201 });
}
