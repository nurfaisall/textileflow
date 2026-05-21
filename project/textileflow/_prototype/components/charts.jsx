// Lightweight hand-rolled SVG charts: LineChart, BarChart, PieChart, plus skeletons

// ---------- LineChart ----------
// data: [{ date: 'YYYY-MM-DD', value: number }]
const LineChart = ({ data, height = 260, color = '#2563eb', label = 'Yard' }) => {
  const w = 800, h = height;
  const padL = 48, padR = 16, padT = 16, padB = 36;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const [hover, setHover] = React.useState(null);
  if (!data || !data.length) return <EmptyChart h={h}/>;

  const values = data.map(d => d.value);
  const maxV = Math.max(...values, 1);
  const minV = 0;
  const x = (i) => padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v) => padT + innerH - ((v - minV) / (maxV - minV)) * innerH;

  const pathD = data.map((d, i) => (i === 0 ? 'M' : 'L') + x(i) + ',' + y(d.value)).join(' ');
  const areaD = pathD + ` L${x(data.length-1)},${padT+innerH} L${x(0)},${padT+innerH} Z`;

  // Y ticks
  const ticks = 4;
  const yTicks = Array.from({length: ticks+1}, (_, i) => maxV * i / ticks);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" preserveAspectRatio="none"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width * w;
          const idx = Math.round((px - padL) / innerW * (data.length - 1));
          if (idx >= 0 && idx < data.length) setHover({ i: idx, x: x(idx), y: y(data[idx].value) });
        }}
        onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18"/>
            <stop offset="100%" stopColor={color} stopOpacity="0"/>
          </linearGradient>
        </defs>
        {/* Grid + Y labels */}
        {yTicks.map((v, i) => (
          <g key={i}>
            <line x1={padL} x2={w-padR} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeDasharray="3 3"/>
            <text x={padL - 8} y={y(v) + 3} fontSize="10" fill="#94a3b8" textAnchor="end" className="mono">{Math.round(v).toLocaleString('id-ID')}</text>
          </g>
        ))}
        {/* X labels — show every Nth */}
        {data.map((d, i) => {
          const every = Math.ceil(data.length / 8);
          if (i % every !== 0 && i !== data.length - 1) return null;
          const dt = new Date(d.date);
          return <text key={i} x={x(i)} y={h - 12} fontSize="10" fill="#94a3b8" textAnchor="middle" className="mono">{dt.getDate()}/{dt.getMonth()+1}</text>;
        })}
        <path d={areaD} fill="url(#lineFill)"/>
        <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
        {hover && (
          <g>
            <line x1={hover.x} x2={hover.x} y1={padT} y2={padT + innerH} stroke="#94a3b8" strokeDasharray="3 3"/>
            <circle cx={hover.x} cy={hover.y} r="4" fill="white" stroke={color} strokeWidth="2"/>
          </g>
        )}
      </svg>
      {hover && (
        <div className="absolute pointer-events-none bg-slate-900 text-white text-[11px] px-2.5 py-1.5 rounded-md shadow-lg"
          style={{ left: `calc(${(hover.x / w) * 100}% + 8px)`, top: `${(hover.y / h) * 100}%`, transform: 'translateY(-110%)' }}>
          <div className="font-medium">{fmtDate(data[hover.i].date)}</div>
          <div className="mono tnum text-slate-300">{label}: {fmtID(data[hover.i].value, 0)}</div>
        </div>
      )}
    </div>
  );
};

// ---------- BarChart ----------
// data: [{ label, value }]
const BarChart = ({ data, height = 260, color = '#2563eb' }) => {
  const w = 800, h = height;
  const padL = 48, padR = 16, padT = 16, padB = 36;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  if (!data || !data.length) return <EmptyChart h={h}/>;
  const maxV = Math.max(...data.map(d => d.value), 1);
  const barW = (innerW / data.length) * 0.7;
  const gap  = (innerW / data.length) * 0.3;
  const y = (v) => padT + innerH - (v / maxV) * innerH;
  const ticks = 4;
  const yTicks = Array.from({length: ticks+1}, (_, i) => maxV * i / ticks);
  const [hover, setHover] = React.useState(null);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" preserveAspectRatio="none">
        {yTicks.map((v, i) => (
          <g key={i}>
            <line x1={padL} x2={w-padR} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeDasharray="3 3"/>
            <text x={padL - 8} y={y(v) + 3} fontSize="10" fill="#94a3b8" textAnchor="end" className="mono">{Math.round(v).toLocaleString('id-ID')}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const xb = padL + i * (barW + gap) + gap/2;
          return (
            <g key={i}
              onMouseEnter={() => setHover({ i, x: xb + barW/2, y: y(d.value) })}
              onMouseLeave={() => setHover(null)}>
              <rect x={xb} y={y(d.value)} width={barW} height={padT + innerH - y(d.value)}
                fill={color} rx="3" opacity={hover && hover.i !== i ? .6 : 1}/>
              <text x={xb + barW/2} y={h - 12} fontSize="10" fill="#94a3b8" textAnchor="middle" className="mono">{d.label}</text>
            </g>
          );
        })}
      </svg>
      {hover && (
        <div className="absolute pointer-events-none bg-slate-900 text-white text-[11px] px-2.5 py-1.5 rounded-md shadow-lg"
          style={{ left: `calc(${(hover.x / w) * 100}% + 0px)`, top: `${(hover.y / h) * 100}%`, transform: 'translate(-50%, -110%)' }}>
          <div className="font-medium">{data[hover.i].label}</div>
          <div className="mono tnum text-slate-300">{fmtID(data[hover.i].value, 0)} yard</div>
        </div>
      )}
    </div>
  );
};

// ---------- PieChart ----------
// data: [{ name, value, color }]
const PieChart = ({ data, height = 240 }) => {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const cx0 = 120, cy0 = 120, r = 100, ir = 64;
  let acc = 0;
  const arcs = data.map((d, i) => {
    const a0 = acc / total * Math.PI * 2 - Math.PI / 2;
    acc += d.value;
    const a1 = acc / total * Math.PI * 2 - Math.PI / 2;
    const large = (a1 - a0) > Math.PI ? 1 : 0;
    const x0 = cx0 + r * Math.cos(a0), y0 = cy0 + r * Math.sin(a0);
    const x1 = cx0 + r * Math.cos(a1), y1 = cy0 + r * Math.sin(a1);
    const ix0 = cx0 + ir * Math.cos(a1), iy0 = cy0 + ir * Math.sin(a1);
    const ix1 = cx0 + ir * Math.cos(a0), iy1 = cy0 + ir * Math.sin(a0);
    const d_ = `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} L ${ix0} ${iy0} A ${ir} ${ir} 0 ${large} 0 ${ix1} ${iy1} Z`;
    return { ...d, d: d_, pct: d.value / total * 100 };
  });
  return (
    <div className="flex items-center gap-6">
      <svg width="240" height="240" viewBox="0 0 240 240">
        {arcs.map((a, i) => <path key={i} d={a.d} fill={a.color}/>)}
        <text x="120" y="115" fontSize="11" fill="#94a3b8" textAnchor="middle">Total</text>
        <text x="120" y="135" fontSize="18" fontWeight="600" fill="#0f172a" textAnchor="middle" className="mono">{fmtID(total, 0)}</text>
      </svg>
      <div className="space-y-2 flex-1">
        {arcs.map((a, i) => (
          <div key={i} className="flex items-center justify-between text-[12px]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{background: a.color}}></span>
              <span className="text-slate-700">{a.name}</span>
            </div>
            <div className="mono tnum text-slate-900 font-medium">{a.pct.toFixed(1)}%</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const EmptyChart = ({ h = 260 }) => (
  <div className="flex items-center justify-center text-slate-400 text-[13px]" style={{height: h}}>Tidak ada data untuk periode ini</div>
);

const ChartSkeleton = ({ h = 260 }) => (
  <div className="rounded-lg shimmer" style={{height: h}}></div>
);

Object.assign(window, { LineChart, BarChart, PieChart, EmptyChart, ChartSkeleton });
