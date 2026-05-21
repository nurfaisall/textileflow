// Detail Grading — FILTER & VIEW existing data
// Input form is used to filter rows; results show aggregated grading + defect names

const GRADE_GROUPS = [
  { id: 'a1', label: 'Grade A1', color: '#10b981', tone: 'emerald', main: 'A' },
  { id: 'a2', label: 'Grade A2', color: '#10b981', tone: 'emerald', main: 'A' },
  { id: 'a3', label: 'Grade A3', color: '#10b981', tone: 'emerald', main: 'A' },
  { id: 'a4', label: 'Grade A4', color: '#10b981', tone: 'emerald', main: 'A' },
  { id: 'b_proses',         label: 'B proses',         color: '#f59e0b', tone: 'amber', main: 'B' },
  { id: 'grade_b_weaving',  label: 'Grade B weaving',  color: '#f59e0b', tone: 'amber', main: 'B' },
  { id: 'grade_b_persiapan',label: 'Grade B persiapan',color: '#f59e0b', tone: 'amber', main: 'B' },
  { id: 'grade_c',          label: 'Grade C',          color: '#f43f5e', tone: 'rose',  main: 'C' },
  { id: 'bs_kodi',          label: 'BS kodi',          color: '#94a3b8', tone: 'slate', main: 'BS' },
  { id: 'bs_karung',        label: 'BS karung',        color: '#94a3b8', tone: 'slate', main: 'BS' },
  { id: 'bs_sampah',        label: 'BS sampah',        color: '#94a3b8', tone: 'slate', main: 'BS' },
];

function computeGradingFromRows(rows) {
  const sumByMain = { A: 0, B: 0, C: 0, BS: 0 };
  const perGroup = {};
  const perGroupCacat = {};       // groupId → { defectName → { yard, count } }
  let totalYard = 0;
  let totalPcs = 0;
  let totalJumlah = 0;
  let totalFinish = 0;
  let totalSusut = 0;

  GRADE_GROUPS.forEach(g => {
    perGroup[g.id] = { yard: 0, pcs: 0 };
    perGroupCacat[g.id] = {};
  });

  rows.forEach(r => {
    totalJumlah += Number(r.jumlah) || 0;
    totalFinish += Number(r.finish) || 0;
    totalSusut  += Number(r.susut) || 0;
    GRADE_GROUPS.forEach(g => {
      const y = Number(r[`${g.id}_yard`]) || 0;
      const p = Number(r[`${g.id}_pcs`]) || 0;
      perGroup[g.id].yard += y;
      perGroup[g.id].pcs += p;
      sumByMain[g.main] += y;
      totalYard += y;
      totalPcs += p;
      const cacat = r[`${g.id}_jenis_cacat`];
      if (cacat && y > 0) {
        const name = String(cacat).trim().toLowerCase();
        if (!perGroupCacat[g.id][name]) perGroupCacat[g.id][name] = { name, yard: 0, count: 0 };
        perGroupCacat[g.id][name].yard += y;
        perGroupCacat[g.id][name].count += 1;
      }
    });
  });

  GRADE_GROUPS.forEach(g => {
    perGroup[g.id].pct = totalYard > 0 ? (perGroup[g.id].yard / totalYard) * 100 : 0;
  });

  const denom = totalYard;
  return {
    rowCount: rows.length,
    totalJumlah, totalFinish, totalSusut,
    sumByMain, perGroup, perGroupCacat,
    totalYard, totalPcs, denom,
    gradeAPct: denom > 0 ? (sumByMain.A / denom) * 100 : 0,
    gradeBPct: denom > 0 ? (sumByMain.B / denom) * 100 : 0,
    gradeCPct: denom > 0 ? (sumByMain.C / denom) * 100 : 0,
    bsPct:     denom > 0 ? (sumByMain.BS / denom) * 100 : 0,
  };
}

const GradingPage = ({ session, db, onNavigate }) => {
  const toast = useToast();

  const [table, setTable] = React.useState('all');
  const [filter, setFilter] = React.useState({
    tanggal_dari: '',
    tanggal_hingga: '',
    kode: '',
    corak: '',
  });
  const [applied, setApplied] = React.useState(null); // { tanggal_dari, tanggal_hingga, kode, corak, table }

  const dateRangeValid = filter.tanggal_dari && filter.tanggal_hingga && filter.tanggal_dari <= filter.tanggal_hingga;

  const handleApply = () => {
    if (!dateRangeValid) { toast.warn('Lengkapi rentang tanggal — "dari" harus ≤ "hingga"'); return; }
    setApplied({ ...filter, table });
    toast.success(`Filter diterapkan: ${fmtDate(filter.tanggal_dari)} → ${fmtDate(filter.tanggal_hingga)}`);
  };

  const handleReset = () => {
    setFilter({ tanggal_dari: '', tanggal_hingga: '', kode: '', corak: '' });
    setTable('all');
    setApplied(null);
  };

  // Quick range helpers
  const applyQuickRange = (days) => {
    const to = new Date(todayISO);
    const from = new Date(to);
    from.setDate(from.getDate() - (days - 1));
    setFilter(f => ({ ...f, tanggal_dari: from.toISOString().slice(0,10), tanggal_hingga: todayISO }));
  };

  // Build filtered rows from `applied`
  const rows = React.useMemo(() => {
    if (!applied) return [];
    let all = [];
    if (applied.table === 'all' || applied.table === 'pd') all = all.concat(db.pd);
    if (applied.table === 'all' || applied.table === 'zb') all = all.concat(db.zb);
    all = all.filter(r => !r.deleted_at);
    if (applied.tanggal_dari)   all = all.filter(r => r.tanggal.slice(0,10) >= applied.tanggal_dari);
    if (applied.tanggal_hingga) all = all.filter(r => r.tanggal.slice(0,10) <= applied.tanggal_hingga);
    if (applied.kode)  all = all.filter(r => (r.kode  || '').toLowerCase().includes(applied.kode.toLowerCase()));
    if (applied.corak) all = all.filter(r => (r.corak || '').toLowerCase().includes(applied.corak.toLowerCase()));
    return all;
  }, [db, applied]);

  const calc = React.useMemo(() => computeGradingFromRows(rows), [rows]);

  const gradeLabel = (pct) => pct >= 90 ? { text: 'Sangat baik', tone: 'green' }
    : pct >= 80 ? { text: 'Baik', tone: 'green' }
    : pct >= 70 ? { text: 'Cukup', tone: 'amber' }
    : pct >= 50 ? { text: 'Kurang', tone: 'amber' }
    : { text: 'Di bawah standar', tone: 'rose' };

  return (
    <div className="p-6 space-y-5">

      {/* FILTER FORM */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[14px] font-semibold text-slate-900">Filter data grading</div>
            <div className="text-[12px] text-slate-500 mt-0.5">Pilih rentang tanggal untuk menampilkan agregasi grading. Kode &amp; corak opsional.</div>
          </div>
          <Tabs value={table} onChange={setTable} options={[
            {value:'all',label:'Semua'},{value:'pd',label:'PD'},{value:'zb',label:'ZB'}
          ]}/>
        </div>

        <div className="grid grid-cols-4 gap-3">
          <Field label="Tanggal dari" required>
            <TextInput type="date" value={filter.tanggal_dari}
              onChange={e => setFilter(h => ({...h, tanggal_dari: e.target.value}))}
              max={filter.tanggal_hingga || undefined}
              className="w-full"/>
          </Field>
          <Field label="Tanggal hingga" required>
            <TextInput type="date" value={filter.tanggal_hingga}
              onChange={e => setFilter(h => ({...h, tanggal_hingga: e.target.value}))}
              min={filter.tanggal_dari || undefined}
              className="w-full"/>
          </Field>
          <Field label="Kode" hint="Opsional">
            <TextInput value={filter.kode} onChange={e => setFilter(h => ({...h, kode: e.target.value}))} placeholder="K-001" className="w-full" list="grading-kode-list"/>
            <datalist id="grading-kode-list">{KODES.map(k => <option key={k} value={k}/>)}</datalist>
          </Field>
          <Field label="Corak" hint="Opsional">
            <TextInput value={filter.corak} onChange={e => setFilter(h => ({...h, corak: e.target.value}))} placeholder="Polos / Garis / …" className="w-full" list="grading-corak-list"/>
            <datalist id="grading-corak-list">{CORAKS.map(c => <option key={c} value={c}/>)}</datalist>
          </Field>
        </div>

        <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-500">Cepat:</span>
            <button onClick={() => applyQuickRange(1)}  className="text-[11px] px-2 py-1 rounded ring-1 ring-slate-200 hover:bg-slate-50">Hari ini</button>
            <button onClick={() => applyQuickRange(7)}  className="text-[11px] px-2 py-1 rounded ring-1 ring-slate-200 hover:bg-slate-50">7 hari</button>
            <button onClick={() => applyQuickRange(30)} className="text-[11px] px-2 py-1 rounded ring-1 ring-slate-200 hover:bg-slate-50">30 hari</button>
            <button onClick={() => applyQuickRange(90)} className="text-[11px] px-2 py-1 rounded ring-1 ring-slate-200 hover:bg-slate-50">3 bulan</button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={handleReset} icon={<IconReset size={14}/>}>Reset</Button>
            <Button onClick={handleApply} disabled={!dateRangeValid} icon={<IconFilter size={14}/>}>Tampilkan grading</Button>
          </div>
        </div>

        {!dateRangeValid && filter.tanggal_dari && filter.tanggal_hingga && (
          <div className="mt-3 text-[11.5px] text-rose-600 inline-flex items-center gap-1.5">
            <IconWarn size={13}/> Tanggal "dari" harus lebih kecil atau sama dengan "hingga".
          </div>
        )}
      </Card>

      {/* RESULTS */}
      {!applied ? (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 grid place-items-center mx-auto">
            <IconFilter size={22}/>
          </div>
          <div className="mt-3 text-[14px] font-medium text-slate-700">Belum ada filter diterapkan</div>
          <div className="text-[12px] text-slate-500 mt-1">Pilih rentang tanggal lalu klik <strong>Tampilkan grading</strong> untuk melihat agregasi.</div>
        </Card>
      ) : rows.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 grid place-items-center mx-auto">
            <IconSearch size={22}/>
          </div>
          <div className="mt-3 text-[14px] font-medium text-slate-700">Tidak ada data sesuai filter</div>
          <div className="text-[12px] text-slate-500 mt-1">Coba perlebar rentang tanggal atau kosongkan filter kode/corak.</div>
        </Card>
      ) : (
        <ResultSection calc={calc} rows={rows} applied={applied} gradeLabel={gradeLabel}/>
      )}
    </div>
  );
};

// ----- Results section -----
const ResultSection = ({ calc, rows, applied, gradeLabel }) => {
  const aL = gradeLabel(calc.gradeAPct);
  const aColor = calc.gradeAPct >= 90 ? 'text-emerald-600'
    : calc.gradeAPct >= 70 ? 'text-amber-600' : 'text-rose-600';

  // Total cacat tercatat
  const allDefects = [];
  GRADE_GROUPS.forEach(g => {
    Object.values(calc.perGroupCacat[g.id]).forEach(d => {
      allDefects.push({ ...d, groupId: g.id, groupLabel: g.label, color: g.color, main: g.main });
    });
  });
  allDefects.sort((a, b) => b.yard - a.yard);

  return (
    <div className="space-y-4">
      {/* Hero summary */}
      <Card className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10.5px] uppercase tracking-wide text-slate-400 font-semibold">Hasil grading</div>
            <div className="text-[12.5px] text-slate-500 mt-0.5">
              {fmtDate(applied.tanggal_dari)} → {fmtDate(applied.tanggal_hingga)}
              {' · '}
              <span className="mono">{Math.round((new Date(applied.tanggal_hingga) - new Date(applied.tanggal_dari))/86400000) + 1} hari</span>
              {applied.kode && <> · kode <span className="mono">{applied.kode}</span></>}
              {applied.corak && <> · corak {applied.corak}</>}
              {' · tabel '}<Badge color="brand" className="!text-[10.5px]">{applied.table.toUpperCase()}</Badge>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={cx('text-[40px] leading-none font-semibold mono tnum', aColor)}>
              {calc.gradeAPct.toFixed(1)}<span className="text-[20px]">%</span>
            </div>
            <Badge color={aL.tone} className="mt-1">{aL.text}</Badge>
            <div className="text-[10.5px] text-slate-400 mt-1 uppercase tracking-wide">Grade A overall</div>
          </div>
        </div>

        {/* Stacked bar */}
        <div className="mt-4">
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
            <div style={{width: calc.gradeAPct + '%', background: '#10b981'}}></div>
            <div style={{width: calc.gradeBPct + '%', background: '#f59e0b'}}></div>
            <div style={{width: calc.gradeCPct + '%', background: '#f43f5e'}}></div>
            <div style={{width: calc.bsPct + '%',     background: '#94a3b8'}}></div>
          </div>
          <div className="grid grid-cols-4 gap-1 mt-2 text-[11px]">
            <Legend dot="#10b981" label="Grade A" val={calc.gradeAPct}/>
            <Legend dot="#f59e0b" label="Grade B" val={calc.gradeBPct}/>
            <Legend dot="#f43f5e" label="Grade C" val={calc.gradeCPct}/>
            <Legend dot="#94a3b8" label="BS"      val={calc.bsPct}/>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-4 gap-x-4 text-[12px]">
          <SumRow label="Batch / baris"    v={fmtIDInt(calc.rowCount)}/>
          <SumRow label="Total produksi"   v={fmtID(calc.totalJumlah) + ' yd'}/>
          <SumRow label="Total finish"     v={fmtID(calc.totalFinish) + ' yd'}/>
          <SumRow label="Total cacat tercatat" v={fmtIDInt(allDefects.length) + ' jenis'} accent="text-rose-600"/>
        </div>
      </Card>

      {/* Grade breakdown table */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200">
          <div className="text-[13.5px] font-semibold text-slate-900">Detail per sub-kategori grade</div>
          <div className="text-[11.5px] text-slate-500 mt-0.5">Akumulasi yard, pcs, dan persentase relatif terhadap total yang dialokasikan.</div>
        </div>
        <table className="w-full text-[12.5px]">
          <thead className="bg-slate-50/60">
            <tr className="text-left border-b border-slate-200">
              <th className="px-4 py-2 font-medium text-slate-500 w-[180px]">Kategori</th>
              <th className="px-3 py-2 font-medium text-slate-500 text-right w-[110px]">Pcs</th>
              <th className="px-3 py-2 font-medium text-slate-500 text-right w-[120px]">Yard</th>
              <th className="px-3 py-2 font-medium text-slate-500 text-right w-[80px]">% total</th>
              <th className="px-3 py-2 font-medium text-slate-500">Distribusi</th>
              <th className="px-3 py-2 font-medium text-slate-500 text-right w-[70px]">Cacat</th>
            </tr>
          </thead>
          <tbody>
            {GRADE_GROUPS.map(g => {
              const v = calc.perGroup[g.id];
              const hasYard = v.yard > 0;
              const nDefects = Object.keys(calc.perGroupCacat[g.id]).length;
              return (
                <tr key={g.id} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/50">
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{background: g.color}}></span>
                      <span className="font-medium text-slate-800">{g.label}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right mono tnum text-slate-700">{hasYard ? fmtID(v.pcs) : <span className="text-slate-300">—</span>}</td>
                  <td className="px-3 py-2 text-right mono tnum text-slate-900 font-medium">{hasYard ? fmtID(v.yard) : <span className="text-slate-300 font-normal">—</span>}</td>
                  <td className="px-3 py-2 text-right mono tnum text-slate-700">{hasYard ? v.pct.toFixed(2) + '%' : <span className="text-slate-300">—</span>}</td>
                  <td className="px-3 py-2">
                    {hasYard ? (
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden max-w-[240px]">
                        <div className="h-full rounded-full" style={{width: v.pct + '%', background: g.color}}></div>
                      </div>
                    ) : <span className="text-slate-300 text-[11px]">—</span>}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {nDefects > 0 ? <Badge color="rose" className="!text-[10.5px]">{nDefects}</Badge>
                      : <span className="text-slate-300 text-[11px]">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Defect list per category */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-[13.5px] font-semibold text-slate-900">Nama cacat per kategori</div>
            <div className="text-[11.5px] text-slate-500 mt-0.5">Jenis cacat yang tercatat di setiap kategori grade, diurutkan dari yard terbesar.</div>
          </div>
          <Badge color="rose">{allDefects.length} jenis total</Badge>
        </div>

        {allDefects.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 grid place-items-center mx-auto">
              <IconCheck size={22}/>
            </div>
            <div className="mt-3 text-[13px] text-slate-700 font-medium">Tidak ada cacat tercatat di rentang ini</div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-px bg-slate-100">
            {GRADE_GROUPS.map(g => {
              const defects = Object.values(calc.perGroupCacat[g.id]).sort((a,b) => b.yard - a.yard);
              if (defects.length === 0) return null;
              const bucketTotal = calc.perGroup[g.id].yard;
              const topYard = defects[0].yard;
              return (
                <div key={g.id} className="bg-white p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{background: g.color}}></span>
                      <div className="text-[12px] font-semibold text-slate-800 truncate">{g.label}</div>
                    </div>
                    <div className="text-[10.5px] text-slate-400 mono tnum shrink-0">{fmtID(bucketTotal, 0)} yd · {defects.length} cacat</div>
                  </div>
                  <ul className="space-y-1.5">
                    {defects.map((d, i) => (
                      <li key={d.name} className="flex items-center gap-2.5">
                        <span className={cx('w-5 text-center text-[10.5px] mono shrink-0',
                          i === 0 ? 'text-rose-600 font-semibold' : 'text-slate-400')}>#{i+1}</span>
                        <div className="text-[12.5px] text-slate-800 truncate flex-1">{d.name}</div>
                        <div className="h-1 rounded-full bg-slate-100 overflow-hidden w-[80px]">
                          <div className="h-full rounded-full" style={{width: (d.yard/topYard*100) + '%', background: g.color}}></div>
                        </div>
                        <div className="text-[11px] mono tnum text-slate-700 w-[60px] text-right shrink-0">{fmtID(d.yard, 0)}</div>
                        <div className="text-[10px] text-slate-400 w-[36px] text-right shrink-0">{d.count}×</div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

window.GradingPage = GradingPage;
Object.assign(window, { Legend, SumRow });

// ----- Shared helpers re-declared in case order issue -----
function Legend({ dot, label, val }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-2 h-2 rounded-sm" style={{background: dot}}></span>
      <span className="text-slate-500">{label}</span>
      <span className="ml-auto mono tnum font-medium text-slate-800">{val.toFixed(1)}%</span>
    </div>
  );
}
function SumRow({ label, v, accent }) {
  return (
    <div className="flex justify-between items-baseline">
      <span className="text-slate-500">{label}</span>
      <span className={cx('mono tnum font-medium', accent || 'text-slate-900')}>{v}</span>
    </div>
  );
}
