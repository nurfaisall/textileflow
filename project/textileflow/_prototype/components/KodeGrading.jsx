// Grading per Kode — aggregate analysis: group all rows by `kode`, show top-1 defect per kode

const GRADE_BUCKETS_AGG = [
  { id: 'a1', label: 'A1', main: 'A', color: '#10b981' },
  { id: 'a2', label: 'A2', main: 'A', color: '#10b981' },
  { id: 'a3', label: 'A3', main: 'A', color: '#10b981' },
  { id: 'a4', label: 'A4', main: 'A', color: '#10b981' },
  { id: 'b_proses',          label: 'B proses',          main: 'B', color: '#f59e0b' },
  { id: 'grade_b_weaving',   label: 'Grade B weaving',   main: 'B', color: '#f59e0b' },
  { id: 'grade_b_persiapan', label: 'Grade B persiapan', main: 'B', color: '#f59e0b' },
  { id: 'grade_c',           label: 'Grade C',           main: 'C', color: '#f43f5e' },
  { id: 'bs_kodi',           label: 'BS kodi',           main: 'BS', color: '#94a3b8' },
  { id: 'bs_karung',         label: 'BS karung',         main: 'BS', color: '#94a3b8' },
  { id: 'bs_sampah',         label: 'BS sampah',         main: 'BS', color: '#94a3b8' },
];

// Categories that the user wants per-category top defect for
const FOCUS_BUCKETS = ['a3', 'a4', 'b_proses', 'grade_b_weaving', 'grade_b_persiapan', 'bs_kodi'];

function computeKodeAggregates(rows) {
  const byKode = {};
  rows.forEach(r => {
    const k = r.kode || '(tanpa kode)';
    if (!byKode[k]) {
      byKode[k] = {
        kode: k,
        rowCount: 0,
        buyers: new Set(),
        coraks: new Set(),
        totalJumlah: 0,
        totalFinish: 0,
        totalSusut: 0,
        gradeYards: { A: 0, B: 0, C: 0, BS: 0 },
        gradeBreakdown: {},
        cacatPerBucket: {},  // bucketId → { defectName → { yard, count } }
        lastTanggal: null,
      };
      GRADE_BUCKETS_AGG.forEach(g => {
        byKode[k].gradeBreakdown[g.id] = 0;
        byKode[k].cacatPerBucket[g.id] = {};
      });
    }
    const k0 = byKode[k];
    k0.rowCount++;
    if (r.buyer) k0.buyers.add(r.buyer);
    if (r.corak) k0.coraks.add(r.corak);
    k0.totalJumlah += Number(r.jumlah) || 0;
    k0.totalFinish += Number(r.finish) || 0;
    k0.totalSusut  += Number(r.susut) || 0;
    if (r.tanggal && (!k0.lastTanggal || r.tanggal > k0.lastTanggal)) k0.lastTanggal = r.tanggal;

    GRADE_BUCKETS_AGG.forEach(g => {
      const y = Number(r[`${g.id}_yard`]) || 0;
      k0.gradeBreakdown[g.id] += y;
      k0.gradeYards[g.main] += y;
      const cacat = r[`${g.id}_jenis_cacat`];
      if (cacat && y > 0) {
        const name = String(cacat).trim().toLowerCase();
        const bucketMap = k0.cacatPerBucket[g.id];
        if (!bucketMap[name]) bucketMap[name] = { name, yard: 0, count: 0 };
        bucketMap[name].yard += y;
        bucketMap[name].count += 1;
      }
    });
  });

  return Object.values(byKode).map(k => {
    const denom = k.gradeYards.A + k.gradeYards.B + k.gradeYards.C + k.gradeYards.BS;
    const gradeAPct = denom > 0 ? k.gradeYards.A / denom * 100 : 0;

    // Compute top-1 defect per FOCUS bucket
    const topPerBucket = {};
    FOCUS_BUCKETS.forEach(bid => {
      const items = Object.values(k.cacatPerBucket[bid] || {});
      const top = items.sort((a,b) => b.yard - a.yard)[0] || null;
      topPerBucket[bid] = top;
    });

    // Also keep an overall #1 across the FOCUS buckets for the card preview
    let overallTop = null;
    FOCUS_BUCKETS.forEach(bid => {
      const t = topPerBucket[bid];
      if (t && (!overallTop || t.yard > overallTop.yard)) {
        const g = GRADE_BUCKETS_AGG.find(x => x.id === bid);
        overallTop = { ...t, bucketId: bid, bucketLabel: g.label, color: g.color };
      }
    });

    return {
      ...k,
      buyers: [...k.buyers],
      coraks: [...k.coraks],
      denom,
      gradeAPct,
      gradeBPct: denom > 0 ? k.gradeYards.B / denom * 100 : 0,
      gradeCPct: denom > 0 ? k.gradeYards.C / denom * 100 : 0,
      bsPct:     denom > 0 ? k.gradeYards.BS / denom * 100 : 0,
      topPerBucket,
      overallTop,
    };
  }).sort((a, b) => b.totalJumlah - a.totalJumlah);
}

const KodeGradingPage = ({ session, db, onNavigate }) => {
  const [table, setTable] = React.useState('all');
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [selectedKode, setSelectedKode] = React.useState(null);
  const [sortBy, setSortBy] = React.useState('totalJumlah'); // totalJumlah | gradeAPct | cacat

  const rows = React.useMemo(() => {
    let all = [];
    if (table === 'all' || table === 'pd') all = all.concat(db.pd);
    if (table === 'all' || table === 'zb') all = all.concat(db.zb);
    all = all.filter(r => !r.deleted_at);
    if (from) all = all.filter(r => r.tanggal.slice(0,10) >= from);
    if (to)   all = all.filter(r => r.tanggal.slice(0,10) <= to);
    return all;
  }, [db, table, from, to]);

  const aggregates = React.useMemo(() => computeKodeAggregates(rows), [rows]);

  const filtered = React.useMemo(() => {
    const s = search.trim().toLowerCase();
    let list = aggregates;
    if (s) list = list.filter(a => a.kode.toLowerCase().includes(s) || a.overallTop?.name.includes(s));
    if (sortBy === 'gradeAPct') list = [...list].sort((a,b) => b.gradeAPct - a.gradeAPct);
    else if (sortBy === 'cacat') list = [...list].sort((a,b) => (b.overallTop?.yard || 0) - (a.overallTop?.yard || 0));
    return list;
  }, [aggregates, search, sortBy]);

  // Auto-select first kode when filters change
  React.useEffect(() => {
    if (filtered.length > 0 && (!selectedKode || !filtered.find(k => k.kode === selectedKode))) {
      setSelectedKode(filtered[0].kode);
    } else if (filtered.length === 0) {
      setSelectedKode(null);
    }
  }, [filtered]);

  const selected = filtered.find(k => k.kode === selectedKode) || null;

  // Grand totals (aggregate across all kode, only across FOCUS_BUCKETS)
  const grandTotal = aggregates.reduce((s, a) => s + a.totalJumlah, 0);
  const grandCacatMap = {};
  aggregates.forEach(a => FOCUS_BUCKETS.forEach(bid => {
    const t = a.topPerBucket[bid];
    if (!t) return;
    if (!grandCacatMap[t.name]) grandCacatMap[t.name] = { name: t.name, yard: 0 };
    grandCacatMap[t.name].yard += t.yard;
  }));
  const grandTopCacat = Object.values(grandCacatMap).sort((a,b) => b.yard - a.yard)[0];

  return (
    <div className="p-6 space-y-4">

      {/* Filter bar */}
      <Card className="p-4">
        <div className="flex items-end flex-wrap gap-3">
          <div className="flex flex-col">
            <label className="text-[11px] text-slate-500 font-medium mb-1">Tabel</label>
            <Tabs value={table} onChange={setTable} options={[
              {value:'all',label:'Semua'},{value:'pd',label:'PD'},{value:'zb',label:'ZB'}]}/>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Dari tanggal</label>
            <TextInput type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-[150px]"/>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Sampai tanggal</label>
            <TextInput type="date" value={to} onChange={e => setTo(e.target.value)} className="w-[150px]"/>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-medium mb-1">Cari kode / cacat</label>
            <TextInput value={search} onChange={e => setSearch(e.target.value)} placeholder="K-001, noda, …" className="w-[220px]" icon={<IconSearch size={14}/>}/>
          </div>
          <div className="ml-auto flex flex-col">
            <label className="text-[11px] text-slate-500 font-medium mb-1">Urutkan</label>
            <Select value={sortBy} onChange={setSortBy} options={[
              { value: 'totalJumlah', label: 'Total yard ↓' },
              { value: 'gradeAPct',   label: 'Grade A % ↓' },
              { value: 'cacat',       label: 'Cacat dominan ↓' },
            ]}/>
          </div>
        </div>
      </Card>

      {/* Summary strip */}
      <div className="grid grid-cols-4 gap-4">
        <SummaryStat label="Jumlah kode unik" value={fmtIDInt(aggregates.length)} hint="Dalam rentang filter"/>
        <SummaryStat label="Total produksi" value={fmtID(grandTotal, 0) + ' yd'} hint={`${rows.length} baris produksi`}/>
        <SummaryStat label="Cacat dominan keseluruhan" value={grandTopCacat ? grandTopCacat.name : '—'} hint={grandTopCacat ? fmtID(grandTopCacat.yard) + ' yard · 6 kategori fokus' : 'Belum ada cacat'} mono/>
        <SummaryStat label="Rata-rata Grade A" value={
          aggregates.length > 0 ? (aggregates.reduce((s,a) => s + a.gradeAPct * a.totalJumlah, 0) / Math.max(1, grandTotal)).toFixed(1) + '%' : '—'
        } hint="Weighted by total yard"/>
      </div>

      <div className="grid grid-cols-12 gap-4">
        {/* LEFT: Kode list (5 cols) */}
        <div className="col-span-5 space-y-2">
          <div className="flex items-center justify-between mb-1">
            <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Daftar Kode</div>
            <span className="text-[11px] text-slate-500">{filtered.length} kode</span>
          </div>
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-[13px] text-slate-400">
              Tidak ada data untuk filter saat ini.
            </Card>
          ) : (
            <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
              {filtered.map(k => (
                <KodeCard key={k.kode} k={k} selected={k.kode === selectedKode} onClick={() => setSelectedKode(k.kode)}/>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Detail (7 cols) */}
        <div className="col-span-7">
          {selected ? <KodeDetail k={selected}/> : (
            <Card className="p-12 text-center text-[13px] text-slate-400">Pilih kode di kiri untuk lihat detail</Card>
          )}
        </div>
      </div>
    </div>
  );
};

const SummaryStat = ({ label, value, hint, mono }) => (
  <Card className="p-4">
    <div className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">{label}</div>
    <div className={cx('mt-1.5 text-[20px] font-semibold text-slate-900 truncate', mono && 'mono')}>{value}</div>
    {hint && <div className="text-[11.5px] text-slate-500 mt-0.5">{hint}</div>}
  </Card>
);

// ----- Kode card (list item) -----
const KodeCard = ({ k, selected, onClick }) => {
  const aColor = k.gradeAPct >= 90 ? 'text-emerald-600'
    : k.gradeAPct >= 70 ? 'text-amber-600' : 'text-rose-600';
  return (
    <button onClick={onClick} className={cx('w-full text-left rounded-lg ring-1 transition-all',
      selected ? 'ring-brand-300 bg-brand-50/40 shadow-sm' : 'ring-slate-200 bg-white hover:ring-slate-300')}>
      <div className="p-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <div className="text-[14.5px] font-semibold text-slate-900 mono">{k.kode}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {k.rowCount} batch · {k.buyers.length} buyer · last {fmtDate(k.lastTanggal)}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={cx('text-[18px] font-semibold mono tnum', aColor)}>{k.gradeAPct.toFixed(1)}%</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-wide">Grade A</div>
          </div>
        </div>

        {/* stacked bar */}
        <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
          <div style={{width: k.gradeAPct + '%', background: '#10b981'}}></div>
          <div style={{width: k.gradeBPct + '%', background: '#f59e0b'}}></div>
          <div style={{width: k.gradeCPct + '%', background: '#f43f5e'}}></div>
          <div style={{width: k.bsPct + '%',     background: '#94a3b8'}}></div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {k.overallTop ? (
              <>
                <span className="text-[10px] uppercase tracking-wide text-slate-400 shrink-0">Cacat #1</span>
                <Badge color="rose" className="!text-[10.5px] truncate">{k.overallTop.name}</Badge>
                <span className="text-[11px] text-slate-400 truncate">· {k.overallTop.bucketLabel}</span>
              </>
            ) : (
              <Badge color="green" className="!text-[10.5px]"><IconCheck size={10}/> Tanpa cacat</Badge>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mono tnum shrink-0">{fmtID(k.totalJumlah, 0)} yd</div>
        </div>
      </div>
    </button>
  );
};

// ----- Selected kode detail -----
const KodeDetail = ({ k }) => {
  const aColor = k.gradeAPct >= 90 ? 'text-emerald-600'
    : k.gradeAPct >= 70 ? 'text-amber-600' : 'text-rose-600';
  const aLabel = k.gradeAPct >= 90 ? 'Sangat baik'
    : k.gradeAPct >= 70 ? 'Cukup' : 'Di bawah standar';
  const aTone = k.gradeAPct >= 90 ? 'green' : k.gradeAPct >= 70 ? 'amber' : 'rose';

  // gradeBreakdown sorted by yard desc, filter nonzero
  const breakdown = GRADE_BUCKETS_AGG
    .map(g => ({ ...g, yard: k.gradeBreakdown[g.id] }))
    .filter(g => g.yard > 0);

  const maxBucket = Math.max(...breakdown.map(b => b.yard), 1);

  return (
    <div className="space-y-4">
      {/* Hero */}
      <Card className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10.5px] uppercase tracking-wide text-slate-400 font-semibold">Kode produk</div>
            <div className="text-[28px] font-semibold text-slate-900 mono mt-0.5 leading-none">{k.kode}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {k.buyers.slice(0, 4).map(b => <Badge key={b} color="slate" className="!text-[10.5px]">{b}</Badge>)}
              {k.buyers.length > 4 && <Badge color="slate" className="!text-[10.5px]">+{k.buyers.length - 4}</Badge>}
            </div>
            <div className="mt-1.5 text-[11.5px] text-slate-500">
              Corak: {k.coraks.length > 0 ? k.coraks.slice(0, 4).join(', ') + (k.coraks.length > 4 ? ', …' : '') : '—'}
            </div>
          </div>
          <div className="text-right">
            <div className={cx('text-[40px] leading-none font-semibold mono tnum', aColor)}>
              {k.gradeAPct.toFixed(1)}<span className="text-[20px]">%</span>
            </div>
            <Badge color={aTone} className="mt-1">{aLabel}</Badge>
            <div className="text-[10.5px] text-slate-400 mt-1 uppercase tracking-wide">Grade A overall</div>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
            <div style={{width: k.gradeAPct + '%', background: '#10b981'}}></div>
            <div style={{width: k.gradeBPct + '%', background: '#f59e0b'}}></div>
            <div style={{width: k.gradeCPct + '%', background: '#f43f5e'}}></div>
            <div style={{width: k.bsPct + '%',     background: '#94a3b8'}}></div>
          </div>
          <div className="grid grid-cols-4 gap-1 mt-2 text-[11px]">
            <Legend dot="#10b981" label="Grade A" val={k.gradeAPct}/>
            <Legend dot="#f59e0b" label="Grade B" val={k.gradeBPct}/>
            <Legend dot="#f43f5e" label="Grade C" val={k.gradeCPct}/>
            <Legend dot="#94a3b8" label="BS"      val={k.bsPct}/>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-4 gap-x-3 text-[12px]">
          <SumRow label="Total produksi" v={fmtID(k.totalJumlah) + ' yd'}/>
          <SumRow label="Total finish"   v={fmtID(k.totalFinish) + ' yd'}/>
          <SumRow label="Total susut"    v={fmtID(k.totalSusut) + ' yd'} accent="text-amber-600"/>
          <SumRow label="Jumlah batch"   v={fmtIDInt(k.rowCount)}/>
        </div>
      </Card>

      {/* Top defect PER CATEGORY (6 focus buckets) */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-[13.5px] font-semibold text-slate-900">Cacat dominan per kategori — kode {k.kode}</div>
            <div className="text-[11.5px] text-slate-500 mt-0.5">Top-1 jenis cacat untuk setiap kategori grade berikut. Diagregat dari seluruh batch.</div>
          </div>
          <Badge color="rose">{FOCUS_BUCKETS.filter(b => k.topPerBucket[b]).length}/{FOCUS_BUCKETS.length}</Badge>
        </div>

        <div className="grid grid-cols-2 gap-px bg-slate-100">
          {FOCUS_BUCKETS.map(bid => {
            const g = GRADE_BUCKETS_AGG.find(x => x.id === bid);
            const top = k.topPerBucket[bid];
            const bucketTotalYard = k.gradeBreakdown[bid] || 0;
            return (
              <CategoryCacatCard key={bid} bucket={g} top={top} bucketTotalYard={bucketTotalYard}/>
            );
          })}
        </div>
      </Card>

      {/* Grade breakdown bars */}
      <Card className="p-5">
        <div className="text-[13.5px] font-semibold text-slate-900">Distribusi per sub-kategori grade</div>
        <div className="text-[11.5px] text-slate-500 mt-0.5 mb-3">Total yard tiap bucket (hanya yang punya nilai &gt; 0)</div>
        {breakdown.length === 0 ? (
          <div className="text-[12px] text-slate-400 py-4">Belum ada distribusi.</div>
        ) : (
          <ul className="space-y-1.5">
            {breakdown.map(g => (
              <li key={g.id} className="flex items-center gap-3">
                <div className="w-[150px] text-[12px] text-slate-700 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{background: g.color}}></span>
                  {g.label}
                </div>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full" style={{width: (g.yard / maxBucket * 100) + '%', background: g.color}}></div>
                </div>
                <div className="text-[11.5px] mono tnum text-slate-700 w-[80px] text-right">{fmtID(g.yard, 0)} yd</div>
                <div className="text-[10.5px] mono text-slate-400 w-[50px] text-right">{k.totalJumlah > 0 ? (g.yard/k.totalJumlah*100).toFixed(1)+'%' : '—'}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

window.KodeGradingPage = KodeGradingPage;

// ----- Category cacat card (per FOCUS_BUCKET) -----
const CategoryCacatCard = ({ bucket, top, bucketTotalYard }) => {
  const hasData = !!top;
  return (
    <div className="bg-white p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0" style={{background: bucket.color}}></span>
          <div className="text-[11.5px] font-medium text-slate-700 truncate">{bucket.label}</div>
        </div>
        <div className="text-[10.5px] text-slate-400 mono tnum shrink-0">{fmtID(bucketTotalYard, 0)} yd total</div>
      </div>

      {hasData ? (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg grid place-items-center font-semibold mono text-[11px] shrink-0"
            style={{background: bucket.color + '22', color: bucket.color}}>#1</div>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold text-slate-900 truncate leading-tight">{top.name}</div>
            <div className="text-[10.5px] text-slate-500 mt-0.5">
              {top.count} batch
              {bucketTotalYard > 0 && <> · <span className="mono">{(top.yard/bucketTotalYard*100).toFixed(1)}%</span> dari kategori</>}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[14px] font-semibold mono tnum text-slate-900">{fmtID(top.yard, 0)}</div>
            <div className="text-[9.5px] text-slate-400 uppercase tracking-wide">yard</div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[12px] text-slate-400 py-1">
          <IconCheck size={14} className="text-emerald-500"/>
          <span>Tidak ada cacat tercatat di kategori ini</span>
        </div>
      )}
    </div>
  );
};
