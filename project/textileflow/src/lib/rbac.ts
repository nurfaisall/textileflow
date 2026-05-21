import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import type { Session } from "next-auth";

export type Allowed = "ADMIN" | "OPERATOR" | "VIEWER";

export async function requireSession(): Promise<
  { ok: true; session: Session } | { ok: false; response: NextResponse }
> {
  const session = await auth();
  if (!session?.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, session };
}

export async function requireRole(
  ...allowed: readonly Allowed[]
): Promise<{ ok: true; session: Session } | { ok: false; response: NextResponse }> {
  const result = await requireSession();
  if (!result.ok) return result;
  if (!allowed.includes(result.session.user.role as Allowed)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return result;
}

export function canEdit(role: Role): boolean {
  return role === Role.ADMIN;
}
export function canWrite(role: Role): boolean {
  return role === Role.ADMIN || role === Role.OPERATOR;
}
