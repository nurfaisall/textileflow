import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { ZB_COLUMNS } from "@/lib/schemas/columns";
import type { ListQuery } from "@/lib/schemas/listQuery";
import type { ZbRowInput, ZbRowUpdate } from "@/lib/schemas/zb";

const ZB_SORTABLE = new Set(ZB_COLUMNS.map((c) => c.key));

export type SerializedZb = Record<string, string | number | null>;

function zbWhere(filter: Partial<ListQuery>): Prisma.TableFinalZbWhereInput {
  const where: Prisma.TableFinalZbWhereInput = { deleted_at: null };
  if (filter.from || filter.to) {
    where.tanggal = {};
    if (filter.from) where.tanggal.gte = new Date(filter.from);
    if (filter.to) where.tanggal.lte = new Date(filter.to + "T23:59:59.999Z");
  }
  if (filter.buyer) where.buyer = { contains: filter.buyer, mode: "insensitive" };
  if (filter.kode) where.kode = { contains: filter.kode, mode: "insensitive" };
  if (filter.corak) where.corak = { contains: filter.corak, mode: "insensitive" };
  return where;
}

function zbOrder(sortBy: string, sortDir: "asc" | "desc"): Prisma.TableFinalZbOrderByWithRelationInput {
  const key = ZB_SORTABLE.has(sortBy) ? sortBy : "tanggal";
  return { [key]: sortDir } as Prisma.TableFinalZbOrderByWithRelationInput;
}

export function serializeZb(row: Record<string, unknown>): SerializedZb {
  const out: SerializedZb = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === null || v === undefined) out[k] = null;
    else if (v instanceof Date) out[k] = v.toISOString();
    else if (typeof v === "object" && "toNumber" in (v as object)) out[k] = toNumber(v);
    else if (typeof v === "object") out[k] = String(v);
    else out[k] = v as string | number;
  }
  return out;
}

export async function listZb(q: ListQuery): Promise<{
  rows: SerializedZb[];
  total: number;
  page: number;
  limit: number;
}> {
  const where = zbWhere(q);
  const [total, rows] = await Promise.all([
    prisma.tableFinalZb.count({ where }),
    prisma.tableFinalZb.findMany({
      where,
      orderBy: zbOrder(q.sortBy, q.sortDir),
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);
  return { rows: rows.map(serializeZb), total, page: q.page, limit: q.limit };
}

export async function listAllZbForExport(
  q: Pick<ListQuery, "from" | "to" | "buyer" | "kode" | "corak">,
): Promise<SerializedZb[]> {
  const rows = await prisma.tableFinalZb.findMany({
    where: zbWhere(q),
    orderBy: { tanggal: "desc" },
  });
  return rows.map(serializeZb);
}

function zbInputToCreate(row: ZbRowInput, userId: string): Prisma.TableFinalZbCreateManyInput {
  return {
    ...row,
    tanggal: new Date(row.tanggal),
    created_by: userId,
  };
}

export async function createManyZb(rows: ZbRowInput[], userId: string): Promise<number> {
  const data = rows.map((r) => zbInputToCreate(r, userId));
  const res = await prisma.tableFinalZb.createMany({ data });
  return res.count;
}

export async function updateZb(id: number, patch: ZbRowUpdate): Promise<SerializedZb | null> {
  const data: Prisma.TableFinalZbUpdateInput = { ...patch };
  if (patch.tanggal) data.tanggal = new Date(patch.tanggal);
  const row = await prisma.tableFinalZb
    .update({ where: { id }, data })
    .catch(() => null);
  return row ? serializeZb(row) : null;
}

export async function softDeleteZb(id: number): Promise<boolean> {
  const res = await prisma.tableFinalZb
    .update({ where: { id }, data: { deleted_at: new Date() } })
    .catch(() => null);
  return res !== null;
}
