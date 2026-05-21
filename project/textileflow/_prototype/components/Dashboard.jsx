// Dashboard page — KPI cards + 3 charts

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hari ini' },
  { value: '7d',    label: '7 hari' },
  { value: '30d',   label: '30 hari' },
];
const TABLE_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'pd',  label: 'PD' },
  { value: 'zb',  label: 'ZB' },
];

function computeDashboard(db, period, tableFilter) {
  const today = new Date(todayISO);
  const days = period === 'today' ? 1 : period === '7d' ? 7 : 30;
  const from = new Date(today); from.setDate(from.getDate() - (days - 1));
  const fromIso = from.toISOString().slice(0,10);

  const all = [];
  if (tableFilter === 'all' || tableFilter === 'pd') db.pd.forEach(r => all.push(r));
  if (tableFilter === 'all' || tableFilter === 'zb') db.zb.forEach(r => all.push(r));
  const active = all.filter(r => !r.deleted_at);

  // KPI
  const totalToday = active.filter(r => r.tanggal.slice(0,10) === todayISO).reduce((s, r) => s + Number(r.jumlah || 0), 0);
  const monthStart = todayISO.slice(0,7) + '-01';
  const prevMonth = (() => {
    const d = new Date(monthStart); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0,10);
  })();
  const prevMonthEnd = (() => {
    const d = new Date(monthStart); d.setDate(0); return d.toISOString().slice(0,10);
  })();
  const totalMonth = active.filter(r => r.tanggal.slice(0,10) >= monthStart).reduce((s, r) => s + Number(r.jumlah || 0), 0);
  const totalPrevMonth = active.filter(r => r.tanggal.slice(0,10) >= prevMonth && r.tanggal.slice(0,10) <= prevMonthEnd).reduce((s, r) => s + Number(r.jumlah || 0), 0);
  const deltaPct = totalPrevMonth > 0 ? ((totalMonth - totalPrevMonth) / totalPrevMonth) * 100 : null;

  // Top buyer bulan ini
  const buyerMap = {};
  active.filter(r => r.tanggal.slice(0,10) >= monthStart).forEach(r => {
    buyerMap[r.buyer] = (buyerMap[r.buyer] || 0) + Number(r.jumlah || 0);
  });
  const topBuyerEntry = Object.entries(buyerMap).sort((a,b) => b[1] - a[1])[0];
  const topBuyer = topBuyerEntry ? { name: topBuyerEntry[0], total: topBuyerEntry[1] } : null;

  // Grade A % bulan ini
  const monthRows = active.filter(r => r.tanggal.slice(0,10) >= monthStart);
  const sumA = monthRows.reduce((s, r) => s + Number(r.grade_a_yard || 0), 0);
  const sumB = monthRows.reduce((s, r) => s + Number(r.grade_b_weaving_yard || 0) + Number(r.grade_b_persiapan_yard || 0), 0);
  const sumC = monthRows.reduce((s, r) => s + Number(r.grade_c_yard || 0), 0);
  const sumBS = monthRows.reduce((s, r) => s + Number(r.bs_kodi_yard || 0) + Number(r.bs_karung_yard || 0) + Number(r.bs_sampah_yard || 0), 0);
  const denom = sumA + sumB + sumC + sumBS;
  const gradeAPct = denom > 0 ? (sumA / denom) * 100 : null;

  // Line: last `days` days
  const byDate = {};
  active.filter(r => r.tanggal.slice(0,10) >= fromIso).forEach(r => {
    const k = r.tanggal.slice(0,10);
    byDate[k] = (byDate[k] || 0) + Number(r.jumlah || 0);
  });
  const linePoints = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from); d.setDate(d.getDate() + i);
    const k = d.toISOString().slice(0,10);
    linePoints.push({ date: k, value: +(byDate[k] || 0).toFixed(2) });
  }

  // Bar weekly (last 8 weeks) + monthly (last 6 months)
  const weeks = {};
  const months = {};
  active.forEach(r => {
    const d = new Date(r.tanggal);
    const wk = getWeekKey(d);
    const mo = r.tanggal.slice(0,7);
    weeks[wk] = (weeks[wk] || 0) + Number(r.jumlah || 0);
    months[mo] = (months[mo] || 0) + Number(r.jumlah || 0);
  });
  const weekKeys = Object.keys(weeks).sort().slice(-8);
  const monthKeys = Object.keys(months).sort().slice(-6);
  const weekly = weekKeys.map(k => ({ label: k, value: +weeks[k].toFixed(2) }));
  const monthly = monthKeys.map(k => ({ label: k.slice(2).replace('-', '/'), value: +months[k].toFixed(2) }));

  return {
    kpi: { totalToday, totalMonth, totalPrevMonth, deltaPct, topBuyer, gradeAPct },
    line: { points: linePoints },
    bar: { weekly, monthly },
    pie: [
      { name: 'Grade A', value: +sumA.toFixed(2), color: '#10b981' },
      { name: 'Grade B', value: +sumB.toFixed(2), color: '#f59e0b' },
      { name: 'Grade C', value: +sumC.toFixed(2), color: '#f43f5e' },
      { name: 'BS',      value: +sumBS.toFixed(2), color: '#94a3b8' },
    ],
  };
}

function getWeekKey(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return 'W' + String(weekNo).padStart(2, '0');
}

const KpiCard = ({ label, value, hint, accent, icon, large }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between">
      <div className="text-[12px] uppercase tracking-wide text-slate-500 font-medium">{label}</div>
      {icon && <div className="text-slate-400">{icon}</div>}
    </div>
    <div className={cx('mt-3 font-semibold mono tnum text-slate-900', large ? 'text-[26px]' : 'text-[22px]')}>{value}</div>
    {hint && <div className={cx('mt-1 text-[12px]', accent || 'text-slate-500')}>{hint}</div>}
  </Card>
);

const DashboardPage = ({ session, db, onNavigate }) => {
  const [period, setPeriod] = React.useState('30d');
  const [tableFilter, setTableFilter] = React.useState('all');
  const [loading, setLoading] = React.useState(true);
  const [barGran, setBarGran] = React.useState('weekly');

  React.useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 320);
    return () => clearTimeout(t);
  }, [period, tableFilter]);

  const data = React.useMemo(() => computeDashboard(db, period, tableFilter), [db, period, tableFilter]);
  const { kpi, line, bar, pie } = data;

  const gradeColor = kpi.gradeAPct == null ? 'text-slate-500'
    : kpi.gradeAPct >= 90 ? 'text-emerald-600'
    : kpi.gradeAPct >= 70 ? 'text-amber-600' : 'text-rose-600';

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-500">Periode</span>
          <Tabs value={period} onChange={setPeriod} options={PERIOD_OPTIONS}/>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-500">Tabel</span>
          <Tabs value={tableFilter} onChange={setTableFilter} options={TABLE_OPTIONS}/>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-4 gap-4">
        {loading ? Array.from({length: 4}).map((_, i) => <Card key={i} className="p-5 h-[112px] shimmer"></Card>) : (
          <>
            <KpiCard
              label="Total produksi hari ini"
              value={kpi.totalToday > 0 ? fmtID(kpi.totalToday, 0) + ' yd' : '—'}
              hint={kpi.totalToday > 0 ? fmtDate(todayISO) : 'Belum ada data hari ini'}
              large/>
            <KpiCard
              label="Total bulan ini"
              value={fmtID(kpi.totalMonth, 0) + ' yd'}
              hint={kpi.deltaPct == null
                ? 'Data referensi belum cukup'
                : (kpi.deltaPct >= 0 ? '▲ ' : '▼ ') + Math.abs(kpi.deltaPct).toFixed(1) + '% vs bulan lalu'}
              accent={kpi.deltaPct == null ? 'text-slate-500' : kpi.deltaPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}
              large/>
            <KpiCard
              label="Top buyer bulan ini"
              value={kpi.topBuyer ? kpi.topBuyer.name : '—'}
              hint={kpi.topBuyer ? fmtID(kpi.topBuyer.total, 0) + ' yd' : ''}/>
            <KpiCard
              label="% Grade A bulan ini"
              value={kpi.gradeAPct == null ? '—' : kpi.gradeAPct.toFixed(1) + '%'}
              hint={kpi.gradeAPct == null ? '' : kpi.gradeAPct >= 90 ? 'Sangat baik' : kpi.gradeAPct >= 70 ? 'Perlu perhatian' : 'Di bawah target'}
              accent={gradeColor}
              large/>
          </>
        )}
      </div>

      {/* Line chart */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-[14px] font-semibold text-slate-900">Produksi {period === 'today' ? 'Hari Ini' : period === '7d' ? '7 Hari Terakhir' : '30 Hari Terakhir'}</div>
            <div className="text-[12px] text-slate-500">Total yard per hari, semua buyer</div>
          </div>
          <Badge color="brand">yard</Badge>
        </div>
        {loading ? <ChartSkeleton h={260}/> : <LineChart data={line.points} height={260}/>}
      </Card>

      {/* Bar + Pie */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5 col-span-2">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-[14px] font-semibold text-slate-900">Produksi per Periode</div>
              <div className="text-[12px] text-slate-500">Agregat {barGran === 'weekly' ? 'mingguan 8 minggu terakhir' : 'bulanan 6 bulan terakhir'}</div>
            </div>
            <Tabs value={barGran} onChange={setBarGran} options={[
              { value: 'weekly', label: 'Mingguan' },
              { value: 'monthly', label: 'Bulanan' },
            ]}/>
          </div>
          {loading ? <ChartSkeleton h={260}/> : <BarChart data={barGran === 'weekly' ? bar.weekly : bar.monthly} height={260}/>}
        </Card>

        <Card className="p-5">
          <div className="mb-2">
            <div className="text-[14px] font-semibold text-slate-900">Komposisi Grade Bulan Ini</div>
            <div className="text-[12px] text-slate-500">Berdasarkan yard</div>
          </div>
          {loading ? <ChartSkeleton h={260}/> : (pie.every(p => p.value === 0) ? <EmptyChart h={260}/> : <PieChart data={pie}/>)}
        </Card>
      </div>

      <div className="text-[11px] text-slate-400">
        Catatan demo: tanggal "hari ini" disimulasi sebagai <span className="mono">{todayISO}</span>. Data sumber localStorage; klik Reset Data di Manajemen User untuk re-seed.
      </div>
    </div>
  );
};

window.DashboardPage = DashboardPage;
