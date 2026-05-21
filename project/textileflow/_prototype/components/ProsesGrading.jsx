// Detail Grading Berdasarkan Proses — filter by process step (RELAX, HEATSETT, DYEING, RESIN)

const PROSES_OPTIONS = [
  { value: '',         label: '— Semua proses —', prefix: null,           tables: ['pd','zb'] },
  { value: 'RELAX',    label: 'RELAX',            prefix: 'relax',        tables: ['pd','zb'] },
  { value: 'HEATSETT', label: 'HEATSETT',         prefix: 'heat_sett',    tables: ['pd','zb'] },
  { value: 'DYEING',   label: 'DYEING',           prefix: 'dyeing',       tables: ['pd','zb'] },
  { value: 'RESIN',    label: 'RESIN',            prefix: 'resin_finish', tables: ['pd'] },
];

const GRADE_GROUPS_PROSES = [
  { id: 'a1', label: 'Grade A1', color: '#10b981', main: 'A' },
  { id: 'a2', label: 'Grade A2', color: '#10b981', main: 'A' },
  { id: 'a3', label: 'Grade A3', color: '#10b981', main: 'A' },
  { id: 'a4', label: 'Grade A4', color: '#10b981', main: 'A' },
  { id: 'b_proses',          label: 'B proses',          color: '#f59e0b', main: 'B' },
  { id: 'grade_b_weaving',   label: 'Grade B weaving',   color: '#f59e0b', main: 'B' },
  { id: 'grade_b_persiapan', label: 'Grade B persiapan', color: '#f59e0b', main: 'B' },
  { id: 'grade_c',           label: 'Grade C',           color: '#f43f5e', main: 'C' },
  { id: 'bs_kodi',           label: 'BS kodi',           color: '#94a3b8', main: 'BS' },
  { id: 'bs_karung',         label: 'BS karung',         color: '#94a3b8', main: 'BS' },
  { id: 'bs_sampah',         label: 'BS sampah',         color: '#94a3b8', main: 'BS' },
];

function computeGradingFromRowsP(rows) {
  const sumByMain = { A: 0, B: 0, C: 0, BS: 0 };
  const perGroup = {};
  const perGroupCacat = {};
  let totalYard = 0, totalPcs = 0, totalJumlah = 0, totalFinish = 0;

  GRADE_GROUPS_PROSES.forEach(g => {
    perGroup[g.id] = { yard: 0, pcs: 0 };
    perGroupCacat[g.id] = {};
  });

  rows.forEach(r => {
    totalJumlah += Number(r.jumlah) || 0;
    totalFinish += Number(r.finish) || 0;
    GRADE_GROUPS_PROSES.forEach(g => {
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

  GRADE_GROUPS_PROSES.forEach(g => {
    perGroup[g.id].pct = totalYard > 0 ? (perGroup[g.id].yard / totalYard) * 100 : 0;
  });

  const denom = totalYard;
  return {
    rowCount: rows.length, totalJumlah, totalFinish,
    sumByMain, perGroup, perGroupCacat,
    totalYard, totalPcs, denom,
    gradeAPct: denom > 0 ? sumByMain.A / denom * 100 : 0,
    gradeBPct: denom > 0 ? sumByMain.B / denom * 100 : 0,
    gradeCPct: denom > 0 ? sumByMain.C / denom * 100 : 0,
    bsPct:     denom > 0 ? sumByMain.BS / denom * 100 : 0,
  };
}

const ProsesGradingPage = ({ session, db, onNavigate }) => {
  const toast = useToast();

  const [filter, setFilter] = React.useState({
    tanggal_dari: '',
    tanggal_hingga: '',
    proses: '',
  });
  const [applied, setApplied] = React.useState(null);

  const dateRangeValid = filter.tanggal_dari && filter.tanggal_hingga && filter.tanggal_dari <= filter.tanggal_hingga;

  const handleApply = () => {
    if (!dateRangeValid) { toast.warn('Lengkapi rentang tanggal — "dari" harus ≤ "hingga"'); return; }
    setApplied({ ...filter });
    const p = PROSES_OPTIONS.find(o => o.value === filter.proses);
    toast.success(`Filter diterapkan: ${fmtDate(filter.tanggal_dari)} → ${fmtDate(filter.tanggal_hingga)}${p && p.value ? ' · proses ' + p.label : ''}`);
  };

  const handleReset = () => {
    setFilter({ tanggal_dari: '', tanggal_hingga: '', proses: '' });
    setApplied(null);
  };

  const applyQuickRange = (days) => {
    const to = new Date(todayISO);
    const from = new Date(to);
    from.setDate(from.getDate() - (days - 1));
    setFilter(f => ({ ...f, tanggal_dari: from.toISOString().slice(0,10), tanggal_hingga: todayISO }));
  };

  // Filtered rows
  const rows = React.useMemo(() => {
    if (!applied) return [];
    const proseOpt = PROSES_OPTIONS.find(o => o.value === applied.proses) || PROSES_OPTIONS[0];

    let all = [];
    if (proseOpt.tables.includes('pd')) all = all.concat(db.pd);
    if (proseOpt.tables.includes('zb')) all = all.concat(db.zb);
    all = all.filter(r => !r.deleted_at);
    if (applied.tanggal_dari)   all = all.filter(r => r.tanggal.slice(0,10) >= applied.tanggal_dari);
    if (applied.tanggal_hingga) all = all.filter(r => r.tanggal.slice(0,10) <= applied.tanggal_hingga);

    // If proses selected → only rows where <prefix>_nama is non-empty
    if (proseOpt.prefix) {
      const namaKey = `${proseOpt.prefix}_nama`;
      all = all.filter(r => r[namaKey] && String(r[namaKey]).trim() !== '');
    }
    return all;
  }, [db, applied]);

  const calc = React.useMemo(() => computeGradingFromRowsP(rows), [rows]);

  // Group by operator (process nama) when proses is selected
  const operatorGroups = React.useMemo(() => {
    if (!applied || !applied.proses) return null;
    const proseOpt = PROSES_OPTIONS.find(o => o.value === applied.proses);
    if (!proseOpt || !proseOpt.prefix) return null;
    const mcKey   = `${proseOpt.prefix}_mc`;
    const grKey   = `${proseOpt.prefix}_gr`;
    const namaKey = `${proseOpt.prefix}_nama`;

    const map = {};
    rows.forEach(r => {
      const op = r[namaKey] || '(tanpa nama)';
      if (!map[op]) map[op] = { nama: op, rowCount: 0, totalYard: 0, gradeA: 0, gradeB: 0, gradeC: 0, bs: 0, totalGr: 0, mcSet: new Set() };
      map[op].rowCount++;
      const mc = r[mcKey]; if (mc) map[op].mcSet.add(mc);
      map[op].totalGr += Number(r[grKey]) || 0;
      GRADE_GROUPS_PROSES.forEach(g => {
        const y = Number(r[`${g.id}_yard`]) || 0;
        map[op].totalYard += y;
        if (g.main === 'A')  map[op].gradeA += y;
        if (g.main === 'B')  map[op].gradeB += y;
        if (g.main === 'C')  map[op].gradeC += y;
        if (g.main === 'BS') map[op].bs += y;
      });
    });
    return Object.values(map)
      .map(o => ({
        ...o,
        mcs: [...o.mcSet],
        gradeAPct: o.totalYard > 0 ? o.gradeA / o.totalYard * 100 : 0,
      }))
      .sort((a, b) => b.totalYard - a.totalYard);
  }, [rows, applied]);

  const gradeLabel = (pct) => pct >= 90 ? { text: 'Sangat baik', tone: 'green' }
    : pct >= 80 ? { text: 'Baik', tone: 'green' }
    : pct >= 70 ? { text: 'Cukup', tone: 'amber' }
    : pct >= 50 ? { text: 'Kurang', tone: 'amber' }
    : { text: 'Di bawah standar', tone: 'rose' };

  const proseOptForApplied = applied ? PROSES_OPTIONS.find(o => o.value === applied.proses) : null;

  return (
    <div className="p-6 space-y-5">

      {/* FILTER FORM */}
      <Card className="p-5">
        <div className="mb-3">
          <div className="text-[14px] font-semibold text-slate-900">Filter berdasarkan proses finishing</div>
          <div className="text-[12px] text-slate-500 mt-0.5">
            Pilih rentang tanggal (wajib) dan jenis proses (opsional). Saat proses dipilih, hanya batch yang memiliki catatan operator pada proses tersebut yang ditampilkan.
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Tanggal dari" required>
            <TextInput type="date" value={filter.tanggal_dari}
              onChange={e => setFilter(h => ({...h, tanggal_dari: e.target.value}))}
              max={filter.tanggal_hingga || undefined} className="w-full"/>
          </Field>
          <Field label="Tanggal hingga" required>
            <TextInput type="date" value={filter.tanggal_hingga}
              onChange={e => setFilter(h => ({...h, tanggal_hingga: e.target.value}))}
              min={filter.tanggal_dari || undefined} className="w-full"/>
          </Field>
          <Field label="Proses" hint={
            filter.proses === 'RESIN' ? 'RESIN hanya tersedia di tabel PD'
            : filter.proses ? `Memfilter baris yang memiliki ${PROSES_OPTIONS.find(o => o.value === filter.proses).prefix}_nama terisi`
            : 'Opsional — kosongkan untuk lihat semua'
          }>
            <Select value={filter.proses} onChange={v => setFilter(h => ({...h, proses: v}))}
              options={PROSES_OPTIONS.map(o => ({ value: o.value, label: o.label }))}
              className="w-full"/>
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
          <div className="text-[12px] text-slate-500 mt-1">Pilih rentang tanggal lalu klik <strong>Tampilkan grading</strong>.</div>
        </Card>
      ) : rows.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 grid place-items-center mx-auto">
            <IconSearch size={22}/>
          </div>
          <div className="mt-3 text-[14px] font-medium text-slate-700">Tidak ada data sesuai filter</div>
          <div className="text-[12px] text-slate-500 mt-1">
            {applied.proses
              ? <>Tidak ada batch yang menjalani proses <strong>{applied.proses}</strong> di rentang ini. Coba ganti proses atau perlebar tanggal.</>
              : 'Coba perlebar rentang tanggal.'}
          </div>
        </Card>
      ) : (
        <ProsesResultSection calc={calc} rows={rows} applied={applied} proseOpt={proseOptForApplied}
          operatorGroups={operatorGroups} gradeLabel={gradeLabel}/>
      )}
    </div>
  );
};

// ----- Results -----
const ProsesResultSection = ({ calc, rows, applied, proseOpt, operatorGroups, gradeLabel }) => {
  const aL = gradeLabel(calc.gradeAPct);
  const aColor = calc.gradeAPct >= 90 ? 'text-emerald-600'
    : calc.gradeAPct >= 70 ? 'text-amber-600' : 'text-rose-600';

  const allDefects = [];
  GRADE_GROUPS_PROSES.forEach(g => {
    Object.values(calc.perGroupCacat[g.id]).forEach(d => allDefects.push({...d, groupLabel: g.label, color: g.color}));
  });
  allDefects.sort((a, b) => b.yard - a.yard);

  return (
    <div className="space-y-4">
      {/* Hero */}
      <Card className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[10.5px] uppercase tracking-wide text-slate-400 font-semibold">Hasil grading per proses</div>
            <div className="text-[12.5px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span>{fmtDate(applied.tanggal_dari)} → {fmtDate(applied.tanggal_hingga)}</span>
              <span>·</span>
              <span className="mono">{Math.round((new Date(applied.tanggal_hingga) - new Date(applied.tanggal_dari))/86400000) + 1} hari</span>
              <span>·</span>
              {applied.proses
                ? <Badge color="brand" className="!text-[10.5px]">Proses: {applied.proses}</Badge>
                : <Badge color="slate" className="!text-[10.5px]">Semua proses</Badge>}
              <span>·</span>
              <span>{fmtIDInt(calc.rowCount)} batch</span>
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

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-4 gap-x-4 text-[12px]">
          <SumRow label="Total produksi" v={fmtID(calc.totalJumlah) + ' yd'}/>
          <SumRow label="Total finish"   v={fmtID(calc.totalFinish) + ' yd'}/>
          <SumRow label="Total dialokasi" v={fmtID(calc.totalYard) + ' yd'}/>
          <SumRow label="Jenis cacat"    v={fmtIDInt(allDefects.length)} accent="text-rose-600"/>
        </div>
      </Card>

      {/* Operator breakdown — only when proses is selected */}
      {operatorGroups && operatorGroups.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <div>
              <div className="text-[13.5px] font-semibold text-slate-900">Operator proses {applied.proses}</div>
              <div className="text-[11.5px] text-slate-500 mt-0.5">
                Dikelompokkan berdasarkan <span className="mono">{proseOpt.prefix}_nama</span>. Diurutkan dari total yard yang ditangani.
              </div>
            </div>
            <Badge color="brand">{operatorGroups.length} operator</Badge>
          </div>
          <table className="w-full text-[12.5px]">
            <thead className="bg-slate-50/60">
              <tr className="text-left border-b border-slate-200">
                <th className="px-4 py-2 font-medium text-slate-500 w-[200px]">Nama operator</th>
                <th className="px-3 py-2 font-medium text-slate-500 w-[160px]">Mesin (MC)</th>
                <th className="px-3 py-2 font-medium text-slate-500 text-right w-[90px]">Batch</th>
                <th className="px-3 py-2 font-medium text-slate-500 text-right w-[120px]">Total yard</th>
                <th className="px-3 py-2 font-medium text-slate-500 text-right w-[110px]">Grade A %</th>
                <th className="px-3 py-2 font-medium text-slate-500">Distribusi grade</th>
              </tr>
            </thead>
            <tbody>
              {operatorGroups.map(o => {
                const aPct = o.totalYard > 0 ? o.gradeA / o.totalYard * 100 : 0;
                const bPct = o.totalYard > 0 ? o.gradeB / o.totalYard * 100 : 0;
                const cPct = o.totalYard > 0 ? o.gradeC / o.totalYard * 100 : 0;
                const bsPct = o.totalYard > 0 ? o.bs / o.totalYard * 100 : 0;
                const aTone = aPct >= 90 ? 'text-emerald-600' : aPct >= 70 ? 'text-amber-600' : 'text-rose-600';
                return (
                  <tr key={o.nama} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/50">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-[11px] font-semibold">
                          {o.nama.split(' ').map(x => x[0]).slice(0,2).join('').toUpperCase()}
                        </div>
                        <div className="font-medium text-slate-900">{o.nama}</div>
                      </div>
                    </td>
                    <td className="px-3 py-2 mono text-[11.5px] text-slate-600">
                      {o.mcs.length > 0 ? o.mcs.slice(0, 3).join(', ') + (o.mcs.length > 3 ? ` +${o.mcs.length-3}` : '') : '—'}
                    </td>
                    <td className="px-3 py-2 text-right mono tnum text-slate-700">{fmtIDInt(o.rowCount)}</td>
                    <td className="px-3 py-2 text-right mono tnum text-slate-900 font-medium">{fmtID(o.totalYard)}</td>
                    <td className={cx('px-3 py-2 text-right mono tnum font-medium', aTone)}>{aPct.toFixed(1)}%</td>
                    <td className="px-3 py-2">
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden flex max-w-[280px]">
                        <div style={{width: aPct + '%', background: '#10b981'}}></div>
                        <div style={{width: bPct + '%', background: '#f59e0b'}}></div>
                        <div style={{width: cPct + '%', background: '#f43f5e'}}></div>
                        <div style={{width: bsPct + '%', background: '#94a3b8'}}></div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Grade breakdown table */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200">
          <div className="text-[13.5px] font-semibold text-slate-900">Detail per sub-kategori grade</div>
          <div className="text-[11.5px] text-slate-500 mt-0.5">Akumulasi yard, pcs, dan persentase relatif total yang dialokasikan.</div>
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
            {GRADE_GROUPS_PROSES.map(g => {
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
            <div className="text-[11.5px] text-slate-500 mt-0.5">Jenis cacat yang tercatat di batch terfilter, diurutkan dari yard terbesar.</div>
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
            {GRADE_GROUPS_PROSES.map(g => {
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

window.ProsesGradingPage = ProsesGradingPage;
