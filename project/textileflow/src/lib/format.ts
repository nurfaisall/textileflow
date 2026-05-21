export const fmtID = (n: number | string | null | undefined, dec = 2): string => {
  if (n === null || n === undefined || n === "") return "—";
  const num = Number(n);
  if (Number.isNaN(num)) return "—";
  return num.toLocaleString("id-ID", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
};

export const fmtIDInt = (n: number | string | null | undefined): string => fmtID(n, 0);

export const fmtDate = (s: string | Date | null | undefined): string => {
  if (!s) return "—";
  const d = typeof s === "string" ? new Date(s) : s;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
};

export const isoDate = (s: string | Date | null | undefined): string => {
  if (!s) return "";
  const d = typeof s === "string" ? new Date(s) : s;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

/**
 * Prisma Decimal serializes to string via JSON. Force to number so charts and
 * arithmetic on the client work without surprises.
 */
export const toNumber = (v: unknown): number => {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : Number(String(v));
  return Number.isFinite(n) ? n : 0;
};

export const isoTimestamp = (): string =>
  new Date().toISOString().replace(/\D/g, "").slice(0, 14);
