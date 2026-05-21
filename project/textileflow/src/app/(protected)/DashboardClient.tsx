"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { BarChart, ChartSkeleton, EmptyChart, LineChart, PieChart } from "@/components/charts/Charts";
import { cx } from "@/lib/utils";
import { fmtDate, fmtID } from "@/lib/format";
import type { DashboardPayload } from "@/lib/services/dashboard";

const PERIODS = [
  { value: "today", label: "Hari ini" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
] as const;

const TABLES = [
  { value: "all", label: "Semua" },
  { value: "pd", label: "PD" },
  { value: "zb", label: "ZB" },
] as const;

type Period = (typeof PERIODS)[number]["value"];
type Table = (typeof TABLES)[number]["value"];

export function DashboardClient() {
  const [period, setPeriod] = useState<Period>("30d");
  const [table, setTable] = useState<Table>("all");
  const [barGran, setBarGran] = useState<"weekly" | "monthly">("weekly");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/dashboard?period=${period}&table=${table}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? r.statusText);
        return (await r.json()) as DashboardPayload;
      })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [period, table]);

  const kpi = data?.kpi;
  const line = data?.line;
  const bar = data?.bar;
  const pie = data?.pie ?? [];

  const gradeColor =
    kpi?.grade_a_pct_month == null
      ? "text-slate-500"
      : kpi.grade_a_pct_month >= 90
        ? "text-emerald-600"
        : kpi.grade_a_pct_month >= 70
          ? "text-amber-600"
          : "text-rose-600";

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-500">Periode</span>
          <Tabs value={period} onChange={setPeriod} options={PERIODS} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-500">Tabel</span>
          <Tabs value={table} onChange={setTable} options={TABLES} />
        </div>
      </div>

      {error ? (
        <Card className="p-4 ring-rose-200 bg-rose-50 text-[13px] text-rose-700">
          Gagal memuat dashboard: {error}
        </Card>
      ) : null}

      <div className="grid grid-cols-4 gap-4">
        {loading || !kpi ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5 h-[112px] shimmer" />
          ))
        ) : (
          <>
            <KpiCard
              label="Total produksi hari ini"
              value={kpi.total_today > 0 ? fmtID(kpi.total_today, 0) + " yd" : "—"}
              hint={
                kpi.total_today > 0
                  ? fmtDate(new Date())
                  : "Belum ada data hari ini"
              }
              large
            />
            <KpiCard
              label="Total bulan ini"
              value={fmtID(kpi.total_month, 0) + " yd"}
              hint={
                kpi.delta_month_pct == null
                  ? "Data referensi belum cukup"
                  : (kpi.delta_month_pct >= 0 ? "▲ " : "▼ ") +
                    Math.abs(kpi.delta_month_pct).toFixed(1) +
                    "% vs bulan lalu"
              }
              accent={
                kpi.delta_month_pct == null
                  ? "text-slate-500"
                  : kpi.delta_month_pct >= 0
                    ? "text-emerald-600"
                    : "text-rose-600"
              }
              large
            />
            <KpiCard
              label="Top buyer bulan ini"
              value={kpi.top_buyer ? kpi.top_buyer.name : "—"}
              hint={kpi.top_buyer ? fmtID(kpi.top_buyer.total, 0) + " yd" : ""}
            />
            <KpiCard
              label="% Grade A bulan ini"
              value={
                kpi.grade_a_pct_month == null ? "—" : kpi.grade_a_pct_month.toFixed(1) + "%"
              }
              hint={
                kpi.grade_a_pct_month == null
                  ? ""
                  : kpi.grade_a_pct_month >= 90
                    ? "Sangat baik"
                    : kpi.grade_a_pct_month >= 70
                      ? "Perlu perhatian"
                      : "Di bawah target"
              }
              accent={gradeColor}
              large
            />
          </>
        )}
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-[14px] font-semibold text-slate-900">
              {line?.label ?? "Produksi"}
            </div>
            <div className="text-[12px] text-slate-500">Total yard per hari, semua buyer</div>
          </div>
          <Badge color="brand">yard</Badge>
        </div>
        {loading || !line ? <ChartSkeleton height={260} /> : <LineChart data={line.points} height={260} />}
      </Card>

      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5 col-span-2">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-[14px] font-semibold text-slate-900">Produksi per Periode</div>
              <div className="text-[12px] text-slate-500">
                Agregat{" "}
                {barGran === "weekly"
                  ? "mingguan 8 minggu terakhir"
                  : "bulanan 6 bulan terakhir"}
              </div>
            </div>
            <Tabs
              value={barGran}
              onChange={setBarGran}
              options={[
                { value: "weekly", label: "Mingguan" },
                { value: "monthly", label: "Bulanan" },
              ]}
            />
          </div>
          {loading || !bar ? (
            <ChartSkeleton height={260} />
          ) : (
            <BarChart data={barGran === "weekly" ? bar.weekly : bar.monthly} height={260} />
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-2">
            <div className="text-[14px] font-semibold text-slate-900">Komposisi Grade Bulan Ini</div>
            <div className="text-[12px] text-slate-500">Berdasarkan yard</div>
          </div>
          {loading ? (
            <ChartSkeleton height={260} />
          ) : pie.every((p) => p.value === 0) ? (
            <EmptyChart height={260} />
          ) : (
            <PieChart data={pie} />
          )}
        </Card>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  accent,
  large,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: string;
  large?: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="text-[12px] uppercase tracking-wide text-slate-500 font-medium">{label}</div>
      <div
        className={cx(
          "mt-3 font-semibold mono tnum text-slate-900",
          large ? "text-[26px]" : "text-[22px]",
        )}
      >
        {value}
      </div>
      {hint ? <div className={cx("mt-1 text-[12px]", accent ?? "text-slate-500")}>{hint}</div> : null}
    </Card>
  );
}
