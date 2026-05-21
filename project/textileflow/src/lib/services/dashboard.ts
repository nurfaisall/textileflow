import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import type { DashboardQuery } from "@/lib/schemas/listQuery";

export type DashboardPayload = {
  kpi: {
    total_today: number;
    total_month: number;
    total_month_prev: number;
    delta_month_pct: number | null;
    top_buyer: { name: string; total: number } | null;
    grade_a_pct_month: number | null;
  };
  line: { label: string; points: { date: string; value: number }[] };
  bar: { weekly: { label: string; value: number }[]; monthly: { label: string; value: number }[] };
  pie: { name: string; value: number; color: string }[];
};

type CompactRow = {
  tanggal: Date;
  buyer: string;
  jumlah: number;
  grade_a_yard: number;
  grade_b_weaving_yard: number;
  grade_b_persiapan_yard: number;
  grade_c_yard: number;
  bs_kodi_yard: number;
  bs_karung_yard: number;
  bs_sampah_yard: number;
};

function resolveRange(q: DashboardQuery, now: Date): { from: Date; to: Date; days: number } {
  if (q.period === "custom" && q.from && q.to) {
    const from = new Date(q.from);
    const to = new Date(q.to + "T23:59:59.999Z");
    const days = Math.max(1, Math.round((+to - +from) / 86_400_000));
    return { from, to, days };
  }
  const days = q.period === "today" ? 1 : q.period === "7d" ? 7 : 30;
  const to = new Date(now);
  const from = new Date(now);
  from.setUTCDate(from.getUTCDate() - (days - 1));
  from.setUTCHours(0, 0, 0, 0);
  to.setUTCHours(23, 59, 59, 999);
  return { from, to, days };
}

function getWeekKey(d: Date): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((+x - +yearStart) / 86_400_000 + 1) / 7);
  return "W" + String(weekNo).padStart(2, "0");
}

const select = {
  tanggal: true,
  buyer: true,
  jumlah: true,
  grade_a_yard: true,
  grade_b_weaving_yard: true,
  grade_b_persiapan_yard: true,
  grade_c_yard: true,
  bs_kodi_yard: true,
  bs_karung_yard: true,
  bs_sampah_yard: true,
} as const;

function normalize(rows: Record<string, unknown>[]): CompactRow[] {
  return rows.map((r) => ({
    tanggal: r.tanggal as Date,
    buyer: r.buyer as string,
    jumlah: toNumber(r.jumlah),
    grade_a_yard: toNumber(r.grade_a_yard),
    grade_b_weaving_yard: toNumber(r.grade_b_weaving_yard),
    grade_b_persiapan_yard: toNumber(r.grade_b_persiapan_yard),
    grade_c_yard: toNumber(r.grade_c_yard),
    bs_kodi_yard: toNumber(r.bs_kodi_yard),
    bs_karung_yard: toNumber(r.bs_karung_yard),
    bs_sampah_yard: toNumber(r.bs_sampah_yard),
  }));
}

export async function getDashboard(q: DashboardQuery, now = new Date()): Promise<DashboardPayload> {
  const { from, to, days } = resolveRange(q, now);

  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const prevMonthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));

  const earliest = new Date(Math.min(+prevMonthStart, +from));
  const latest = new Date(Math.max(+monthEnd, +to));

  const includePd = q.table === "all" || q.table === "pd";
  const includeZb = q.table === "all" || q.table === "zb";

  const [pdAll, zbAll, barPd, barZb] = await Promise.all([
    includePd
      ? prisma.tableFinalPd.findMany({
          where: { deleted_at: null, tanggal: { gte: earliest, lte: latest } },
          select,
        })
      : [],
    includeZb
      ? prisma.tableFinalZb.findMany({
          where: { deleted_at: null, tanggal: { gte: earliest, lte: latest } },
          select,
        })
      : [],
    // for weekly/monthly bar chart we want a wider window (12 weeks / 12 months)
    includePd
      ? prisma.tableFinalPd.findMany({
          where: {
            deleted_at: null,
            tanggal: { gte: new Date(now.getFullYear() - 1, now.getMonth(), 1) },
          },
          select: { tanggal: true, jumlah: true },
        })
      : [],
    includeZb
      ? prisma.tableFinalZb.findMany({
          where: {
            deleted_at: null,
            tanggal: { gte: new Date(now.getFullYear() - 1, now.getMonth(), 1) },
          },
          select: { tanggal: true, jumlah: true },
        })
      : [],
  ]);

  const all = normalize([...pdAll, ...zbAll]);

  const totalToday = all
    .filter((r) => r.tanggal >= todayStart && r.tanggal <= todayEnd)
    .reduce((s, r) => s + r.jumlah, 0);
  const monthRows = all.filter((r) => r.tanggal >= monthStart && r.tanggal <= monthEnd);
  const totalMonth = monthRows.reduce((s, r) => s + r.jumlah, 0);
  const totalPrevMonth = all
    .filter((r) => r.tanggal >= prevMonthStart && r.tanggal <= prevMonthEnd)
    .reduce((s, r) => s + r.jumlah, 0);
  const deltaPct =
    totalPrevMonth > 0 ? ((totalMonth - totalPrevMonth) / totalPrevMonth) * 100 : null;

  const buyerMap = new Map<string, number>();
  monthRows.forEach((r) => buyerMap.set(r.buyer, (buyerMap.get(r.buyer) ?? 0) + r.jumlah));
  let topBuyer: { name: string; total: number } | null = null;
  for (const [name, total] of buyerMap) {
    if (!topBuyer || total > topBuyer.total) topBuyer = { name, total };
  }

  const sumA = monthRows.reduce((s, r) => s + r.grade_a_yard, 0);
  const sumB = monthRows.reduce((s, r) => s + r.grade_b_weaving_yard + r.grade_b_persiapan_yard, 0);
  const sumC = monthRows.reduce((s, r) => s + r.grade_c_yard, 0);
  const sumBS = monthRows.reduce((s, r) => s + r.bs_kodi_yard + r.bs_karung_yard + r.bs_sampah_yard, 0);
  const denom = sumA + sumB + sumC + sumBS;
  const gradeAPct = denom > 0 ? (sumA / denom) * 100 : null;

  // Line chart points within from..to
  const byDate = new Map<string, number>();
  all
    .filter((r) => r.tanggal >= from && r.tanggal <= to)
    .forEach((r) => {
      const key = r.tanggal.toISOString().slice(0, 10);
      byDate.set(key, (byDate.get(key) ?? 0) + r.jumlah);
    });
  const linePoints: { date: string; value: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    linePoints.push({ date: key, value: Number((byDate.get(key) ?? 0).toFixed(2)) });
  }

  // Bar chart — weekly (last 8) + monthly (last 6) from wider data set
  const barAll = [...barPd, ...barZb].map((r) => ({
    tanggal: r.tanggal as Date,
    jumlah: toNumber(r.jumlah),
  }));
  const weeks = new Map<string, number>();
  const months = new Map<string, number>();
  barAll.forEach((r) => {
    const wk = getWeekKey(r.tanggal);
    const mo = r.tanggal.toISOString().slice(0, 7);
    weeks.set(wk, (weeks.get(wk) ?? 0) + r.jumlah);
    months.set(mo, (months.get(mo) ?? 0) + r.jumlah);
  });
  const weekly = [...weeks.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([label, value]) => ({ label, value: Number(value.toFixed(2)) }));
  const monthly = [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([label, value]) => ({
      label: label.slice(2).replace("-", "/"),
      value: Number(value.toFixed(2)),
    }));

  return {
    kpi: {
      total_today: Number(totalToday.toFixed(2)),
      total_month: Number(totalMonth.toFixed(2)),
      total_month_prev: Number(totalPrevMonth.toFixed(2)),
      delta_month_pct: deltaPct === null ? null : Number(deltaPct.toFixed(2)),
      top_buyer: topBuyer ? { name: topBuyer.name, total: Number(topBuyer.total.toFixed(2)) } : null,
      grade_a_pct_month: gradeAPct === null ? null : Number(gradeAPct.toFixed(2)),
    },
    line: {
      label:
        q.period === "today"
          ? "Produksi Hari Ini"
          : q.period === "7d"
            ? "Produksi 7 Hari Terakhir"
            : q.period === "30d"
              ? "Produksi 30 Hari Terakhir"
              : "Produksi Custom",
      points: linePoints,
    },
    bar: { weekly, monthly },
    pie: [
      { name: "Grade A", value: Number(sumA.toFixed(2)), color: "#10b981" },
      { name: "Grade B", value: Number(sumB.toFixed(2)), color: "#f59e0b" },
      { name: "Grade C", value: Number(sumC.toFixed(2)), color: "#f43f5e" },
      { name: "BS", value: Number(sumBS.toFixed(2)), color: "#94a3b8" },
    ],
  };
}
