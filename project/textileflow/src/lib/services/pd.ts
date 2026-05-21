import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { PD_COLUMNS } from "@/lib/schemas/columns";
import type { ListQuery } from "@/lib/schemas/listQuery";
import type { PdRowInput, PdRowUpdate } from "@/lib/schemas/pd";

const PD_SORTABLE = new Set(PD_COLUMNS.map((c) => c.key));

export type SerializedPd = Record<string, string | number | null>;

function pdWhere(filter: Partial<ListQuery>): Prisma.TableFinalPdWhereInput {
  const where: Prisma.TableFinalPdWhereInput = { deleted_at: null };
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

function pdOrder(sortBy: string, sortDir: "asc" | "desc"): Prisma.TableFinalPdOrderByWithRelationInput {
  const key = PD_SORTABLE.has(sortBy) ? sortBy : "tanggal";
  return { [key]: sortDir } as Prisma.TableFinalPdOrderByWithRelationInput;
}

export function serializePd(row: Record<string, unknown>): SerializedPd {
  const out: SerializedPd = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === null || v === undefined) out[k] = null;
    else if (v instanceof Date) out[k] = v.toISOString();
    else if (typeof v === "object" && "toNumber" in (v as object)) out[k] = toNumber(v);
    else if (typeof v === "object") out[k] = String(v);
    else out[k] = v as string | number;
  }
  return out;
}

export async function listPd(q: ListQuery): Promise<{
  rows: SerializedPd[];
  total: number;
  page: number;
  limit: number;
}> {
  const where = pdWhere(q);
  const [total, rows] = await Promise.all([
    prisma.tableFinalPd.count({ where }),
    prisma.tableFinalPd.findMany({
      where,
      orderBy: pdOrder(q.sortBy, q.sortDir),
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);
  return { rows: rows.map(serializePd), total, page: q.page, limit: q.limit };
}

export async function listAllPdForExport(
  q: Pick<ListQuery, "from" | "to" | "buyer" | "kode" | "corak">,
): Promise<SerializedPd[]> {
  const rows = await prisma.tableFinalPd.findMany({
    where: pdWhere(q),
    orderBy: { tanggal: "desc" },
  });
  return rows.map(serializePd);
}

function pdInputToCreate(row: PdRowInput, userId: string): Prisma.TableFinalPdCreateManyInput {
  return {
    ...row,
    tanggal: new Date(row.tanggal),
    created_by: userId,
  };
}

export async function createManyPd(rows: PdRowInput[], userId: string): Promise<number> {
  const data = rows.map((r) => pdInputToCreate(r, userId));
  const res = await prisma.tableFinalPd.createMany({ data });
  return res.count;
}

export async function updatePd(id: number, patch: PdRowUpdate): Promise<SerializedPd | null> {
  const data: Prisma.TableFinalPdUpdateInput = { ...patch };
  if (patch.tanggal) data.tanggal = new Date(patch.tanggal);
  const row = await prisma.tableFinalPd
    .update({ where: { id }, data })
    .catch(() => null);
  return row ? serializePd(row) : null;
}

export async function softDeletePd(id: number): Promise<boolean> {
  const res = await prisma.tableFinalPd
    .update({ where: { id }, data: { deleted_at: new Date() } })
    .catch(() => null);
  return res !== null;
}
