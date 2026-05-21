import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "format harus YYYY-MM-DD")
  .optional();

export const listQuerySchema = z.object({
  from: isoDate,
  to: isoDate,
  buyer: z.string().optional(),
  kode: z.string().optional(),
  corak: z.string().optional(),
  sortBy: z.string().optional().default("tanggal"),
  sortDir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export const dashboardQuerySchema = z
  .object({
    period: z.enum(["today", "7d", "30d", "custom"]).optional().default("30d"),
    from: isoDate,
    to: isoDate,
    table: z.enum(["all", "pd", "zb"]).optional().default("all"),
  })
  .refine(
    (q) => q.period !== "custom" || (q.from && q.to),
    "Period custom requires from & to",
  );

export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;

export const exportBodySchema = z.object({
  table: z.enum(["pd", "zb"]),
  format: z.enum(["xlsx", "csv", "pdf"]),
  filter: z
    .object({
      from: isoDate,
      to: isoDate,
      buyer: z.string().optional(),
      kode: z.string().optional(),
      corak: z.string().optional(),
    })
    .optional()
    .default({}),
  visibleColumns: z.array(z.string()).optional().default([]),
});

export type ExportBody = z.infer<typeof exportBodySchema>;

export const userCreateSchema = z.object({
  name: z.string().min(1).max(128),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "OPERATOR", "VIEWER"]),
});
