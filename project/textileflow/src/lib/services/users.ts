import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type UserPublic = {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
};

export async function listUsers(): Promise<UserPublic[]> {
  const users = await prisma.user.findMany({ orderBy: { created_at: "asc" } });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    created_at: u.created_at.toISOString(),
  }));
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
}): Promise<UserPublic | { error: "duplicate" }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) return { error: "duplicate" };
  const password_hash = await bcrypt.hash(input.password, 10);
  const created = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password_hash,
      role: input.role,
    },
  });
  return {
    id: created.id,
    name: created.name,
    email: created.email,
    role: created.role,
    created_at: created.created_at.toISOString(),
  };
}
