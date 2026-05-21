"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart as RBarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtDate, fmtID } from "@/lib/format";

type LinePoint = { date: string; value: number };
type BarPoint = { label: string; value: number };
type PieSlice = { name: string; value: number; color: string };

export function LineChart({
  data,
  height = 260,
  color = "#2563eb",
  label = "Yard",
}: {
  data: readonly LinePoint[];
  height?: number;
  color?: string;
  label?: string;
}) {
  if (!data.length) return <EmptyChart height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={[...data]} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: "#94a3b8" }}
          tickFormatter={(v: string) => {
            const d = new Date(v);
            return `${d.getDate()}/${d.getMonth() + 1}`;
          }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: "#94a3b8" }}
          tickFormatter={(v: number) => Math.round(v).toLocaleString("id-ID")}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip
          contentStyle={{
            background: "#0f172a",
            border: "none",
            borderRadius: 6,
            color: "white",
            fontSize: 11,
          }}
          labelStyle={{ color: "white", fontWeight: 600 }}
          formatter={(v: number) => [`${fmtID(v, 0)}`, label]}
          labelFormatter={(v: string) => fmtDate(v)}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          fill="url(#lineFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarChart({
  data,
  height = 260,
  color = "#2563eb",
}: {
  data: readonly BarPoint[];
  height?: number;
  color?: string;
}) {
  if (!data.length) return <EmptyChart height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RBarChart data={[...data]} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 10, fill: "#94a3b8" }}
          tickFormatter={(v: number) => Math.round(v).toLocaleString("id-ID")}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip
          contentStyle={{
            background: "#0f172a",
            border: "none",
            borderRadius: 6,
            color: "white",
            fontSize: 11,
          }}
          formatter={(v: number) => [`${fmtID(v, 0)} yard`, ""]}
        />
        <Bar dataKey="value" fill={color} radius={[3, 3, 0, 0]} />
      </RBarChart>
    </ResponsiveContainer>
  );
}

export function PieChart({ data }: { data: readonly PieSlice[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex items-center gap-6">
      <div className="relative" style={{ width: 240, height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RPieChart>
            <Pie
              data={[...data]}
              dataKey="value"
              innerRadius={64}
              outerRadius={100}
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              {data.map((s, i) => (
                <Cell key={i} fill={s.color} />
              ))}
            </Pie>
          </RPieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="text-[11px] text-slate-400">Total</div>
          <div className="text-[18px] font-semibold mono text-slate-900">{fmtID(total, 0)}</div>
        </div>
      </div>
      <div className="space-y-2 flex-1">
        {data.map((s) => {
          const pct = total > 0 ? (s.value / total) * 100 : 0;
          return (
            <div key={s.name} className="flex items-center justify-between text-[12px]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
                <span className="text-slate-700">{s.name}</span>
              </div>
              <div className="mono tnum text-slate-900 font-medium">{pct.toFixed(1)}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function EmptyChart({ height = 260 }: { height?: number }) {
  return (
    <div
      className="flex items-center justify-center text-slate-400 text-[13px]"
      style={{ height }}
    >
      Tidak ada data untuk periode ini
    </div>
  );
}

export function ChartSkeleton({ height = 260 }: { height?: number }) {
  return <div className="rounded-lg shimmer" style={{ height }} />;
}
