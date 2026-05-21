// Mock data, schemas, and seed rows for TextileFlow
// Exposed as globals on window for sibling script files

// ---------- Column definitions ----------
// Each col: { key, label, type: 'date'|'number'|'percent'|'text', group, defaultVisible }

const _gradeBlock = (prefix, label, withCacat = true) => {
  const cols = [
    { key: `${prefix}_pcs`, label: `${label} pcs`, type: 'number', group: label },
    { key: `${prefix}_yard`, label: `${label} yard`, type: 'number', group: label },
    { key: `${prefix}_pct`, label: `${label} %`, type: 'percent', group: label },
  ];
  if (withCacat) cols.push({ key: `${prefix}_jenis_cacat`, label: `${label} jenis cacat`, type: 'text', group: label });
  return cols;
};

const _finishingBlock = (prefix, label) => ([
  { key: `${prefix}_mc`, label: `${label} MC`, type: 'text', group: `Finishing ${label}` },
  { key: `${prefix}_gr`, label: `${label} GR`, type: 'number', group: `Finishing ${label}` },
  { key: `${prefix}_nama`, label: `${label} nama`, type: 'text', group: `Finishing ${label}` },
]);

const _headerCommonPD = [
  { key: 'tanggal', label: 'Tanggal', type: 'date', group: 'Header', defaultVisible: true },
  { key: 'order',   label: 'Order',   type: 'text', group: 'Header', defaultVisible: true },
  { key: 'buyer',   label: 'Buyer',   type: 'text', group: 'Header', defaultVisible: true },
  { key: 'kode',    label: 'Kode',    type: 'text', group: 'Header', defaultVisible: true },
  { key: 'corak',   label: 'Corak',   type: 'text', group: 'Header', defaultVisible: true },
  { key: 'd_hash',  label: 'D#',      type: 'text', group: 'Header' },
  { key: 'cw',      label: 'CW',      type: 'text', group: 'Header', defaultVisible: true },
  { key: 'jumlah',  label: 'Jumlah',  type: 'number', group: 'Header', defaultVisible: true },
  { key: 'finish',  label: 'Finish',  type: 'number', group: 'Header', defaultVisible: true },
  { key: 'susut',   label: 'Susut',   type: 'number', group: 'Header', defaultVisible: true },
];

const _headerCommonZB = _headerCommonPD.map(c =>
  c.key === 'order' ? { key: 'join', label: 'Join', type: 'text', group: 'Header', defaultVisible: true } : c
);

const _gradeASummary = [
  { key: 'grade_a_pcs',  label: 'Grade A pcs',  type: 'number',  group: 'Grade A' },
  { key: 'grade_a_yard', label: 'Grade A yard', type: 'number',  group: 'Grade A' },
  { key: 'grade_a_pct',  label: 'Grade A %',    type: 'percent', group: 'Grade A', defaultVisible: true },
];

const _gradeABCD = [
  ..._gradeBlock('a1', 'A1'),
  ..._gradeBlock('a2', 'A2'),
  ..._gradeBlock('a3', 'A3'),
  ..._gradeBlock('a4', 'A4'),
];

const _gradeBCBS = [
  ..._gradeBlock('b_proses',          'B proses'),
  ..._gradeBlock('grade_b_weaving',   'Grade B weaving'),
  ..._gradeBlock('grade_b_persiapan', 'Grade B persiapan'),
  ..._gradeBlock('grade_c',           'Grade C'),
  ..._gradeBlock('bs_kodi',           'BS kodi'),
  ..._gradeBlock('bs_karung',         'BS karung'),
  ..._gradeBlock('bs_sampah',         'BS sampah'),
];
// Mark the % columns in the priority defaults
_gradeBCBS.forEach(c => { if (c.key === 'grade_b_weaving_pct' || c.key === 'grade_c_pct') c.defaultVisible = true; });

const _sample = [
  { key: 'sample_yard', label: 'Sample yard', type: 'number', group: 'Sample' },
  { key: 'sample_keterangan', label: 'Sample keterangan', type: 'text', group: 'Sample' },
];

const _finishingPD = [
  ..._finishingBlock('relax',        'Relax'),
  ..._finishingBlock('heat_sett',    'Heat Sett'),
  ..._finishingBlock('dyeing',       'Dyeing'),
  ..._finishingBlock('resin_finish', 'Resin Finish'),
];
const _finishingZB = [
  ..._finishingBlock('relax',     'Relax'),
  ..._finishingBlock('heat_sett', 'Heat Sett'),
  ..._finishingBlock('dyeing',    'Dyeing'),
  ..._finishingBlock('step1',     'Step 1'),
  ..._finishingBlock('step2',     'Step 2'),
];

const PD_COLUMNS = [
  ..._headerCommonPD,
  ..._gradeASummary,
  ..._gradeABCD,
  ..._gradeBCBS,
  ..._sample,
  ..._finishingPD,
];

const ZB_COLUMNS = [
  ..._headerCommonZB,
  ..._gradeASummary,
  ..._gradeABCD,
  ..._gradeBCBS,
  ..._sample,
  ..._finishingZB,
];

// Sanity check counts (PD=71, ZB=74)
console.assert(PD_COLUMNS.length === 71, 'PD columns must be 71, got ' + PD_COLUMNS.length);
console.assert(ZB_COLUMNS.length === 74, 'ZB columns must be 74, got ' + ZB_COLUMNS.length);

// ---------- Seed users ----------
const SEED_USERS = [
  { id: 'u_admin',    email: 'admin@textileflow.local',    name: 'Pak Budi',  role: 'ADMIN',    password: 'admin123' },
  { id: 'u_operator', email: 'operator@textileflow.local', name: 'Mbak Sari', role: 'OPERATOR', password: 'operator123' },
  { id: 'u_viewer',   email: 'viewer@textileflow.local',   name: 'Bu Linda',  role: 'VIEWER',   password: 'viewer123' },
];

// ---------- Seed buyers / kode / corak / cacat ----------
const BUYERS = ['PT Maju Jaya', 'PT Sumber Rejeki', 'CV Mitra Tekstil', 'PT Sinar Abadi', 'PT Karya Mandiri', 'PT Berkah Sentosa'];
const KODES = ['K-001', 'K-002', 'K-003', 'K-007', 'K-012', 'K-018', 'K-021'];
const CORAKS = ['Polos', 'Garis', 'Kotak', 'Motif Bunga', 'Dobby', 'Jacquard'];
const CACATS = ['noda', 'sobek halus', 'benang putus', 'salah warna', 'lipatan'];
const MCS = ['MC-01', 'MC-02', 'MC-03', 'MC-04', 'MC-05'];
const NAMAS = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko', 'Fitri', 'Gita'];

// pseudo-random with seed for stable seed data
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const rng = seededRandom(42);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const randNum = (min, max, dec = 2) => +(min + rng() * (max - min)).toFixed(dec);

function generateRow(table, dateStr, id) {
  const jumlah = randNum(500, 2500);
  // Distribute into grade A (~88%), grade B (~10%), grade C/BS (~2%)
  const aPct  = randNum(75, 96, 2);
  const bwPct = randNum(2, 12, 2);
  const bpPct = randNum(0, 3, 2);
  const cPct  = randNum(0, 4, 2);
  const restBS = Math.max(0, 100 - aPct - bwPct - bpPct - cPct);
  const bsk = +(restBS * 0.5).toFixed(2);
  const bska = +(restBS * 0.3).toFixed(2);
  const bss = +(restBS * 0.2).toFixed(2);

  const aYard = +(jumlah * aPct / 100).toFixed(2);
  const a1 = +(aYard * 0.4).toFixed(2);
  const a2 = +(aYard * 0.3).toFixed(2);
  const a3 = +(aYard * 0.2).toFixed(2);
  const a4 = +(aYard - a1 - a2 - a3).toFixed(2);

  const base = {
    id,
    tanggal: dateStr,
    buyer: pick(BUYERS),
    kode: pick(KODES),
    corak: pick(CORAKS),
    d_hash: 'D' + (1 + Math.floor(rng() * 9)),
    cw: 'CW' + (1 + Math.floor(rng() * 4)),
    jumlah,
    finish: +(jumlah * randNum(0.96, 0.99, 4)).toFixed(2),
    susut: +(jumlah * randNum(0.005, 0.02, 4)).toFixed(2),

    grade_a_pcs: +(aYard / randNum(8, 12, 2)).toFixed(2),
    grade_a_yard: aYard,
    grade_a_pct: aPct,

    a1_pcs: +(a1/10).toFixed(2), a1_yard: a1, a1_pct: +(a1/jumlah*100).toFixed(2), a1_jenis_cacat: null,
    a2_pcs: +(a2/10).toFixed(2), a2_yard: a2, a2_pct: +(a2/jumlah*100).toFixed(2), a2_jenis_cacat: null,
    a3_pcs: +(a3/10).toFixed(2), a3_yard: a3, a3_pct: +(a3/jumlah*100).toFixed(2), a3_jenis_cacat: null,
    a4_pcs: +(a4/10).toFixed(2), a4_yard: a4, a4_pct: +(a4/jumlah*100).toFixed(2), a4_jenis_cacat: null,

    b_proses_pcs: 0, b_proses_yard: 0, b_proses_pct: 0, b_proses_jenis_cacat: null,
    grade_b_weaving_pcs: +(jumlah*bwPct/100/10).toFixed(2), grade_b_weaving_yard: +(jumlah*bwPct/100).toFixed(2), grade_b_weaving_pct: bwPct, grade_b_weaving_jenis_cacat: bwPct > 5 ? pick(CACATS) : null,
    grade_b_persiapan_pcs: +(jumlah*bpPct/100/10).toFixed(2), grade_b_persiapan_yard: +(jumlah*bpPct/100).toFixed(2), grade_b_persiapan_pct: bpPct, grade_b_persiapan_jenis_cacat: null,
    grade_c_pcs: +(jumlah*cPct/100/10).toFixed(2), grade_c_yard: +(jumlah*cPct/100).toFixed(2), grade_c_pct: cPct, grade_c_jenis_cacat: cPct > 2 ? pick(CACATS) : null,
    bs_kodi_pcs: +(bsk/10).toFixed(2), bs_kodi_yard: +(jumlah*bsk/100).toFixed(2), bs_kodi_pct: bsk, bs_kodi_jenis_cacat: null,
    bs_karung_pcs: +(bska/10).toFixed(2), bs_karung_yard: +(jumlah*bska/100).toFixed(2), bs_karung_pct: bska, bs_karung_jenis_cacat: null,
    bs_sampah_pcs: +(bss/10).toFixed(2), bs_sampah_yard: +(jumlah*bss/100).toFixed(2), bs_sampah_pct: bss, bs_sampah_jenis_cacat: null,

    sample_yard: +(rng() * 8).toFixed(2),
    sample_keterangan: rng() > 0.7 ? 'REF-' + Math.floor(rng()*100) : null,

    relax_mc: pick(MCS), relax_gr: randNum(50, 200), relax_nama: pick(NAMAS),
    heat_sett_mc: rng() > 0.3 ? pick(MCS) : null, heat_sett_gr: rng() > 0.3 ? randNum(50, 200) : null, heat_sett_nama: rng() > 0.3 ? pick(NAMAS) : null,
    dyeing_mc: rng() > 0.4 ? pick(MCS) : null, dyeing_gr: rng() > 0.4 ? randNum(50, 200) : null, dyeing_nama: rng() > 0.4 ? pick(NAMAS) : null,

    created_by: pick(SEED_USERS).id,
    created_at: dateStr + 'T07:30:00.000Z',
    updated_at: dateStr + 'T07:30:00.000Z',
    deleted_at: null,
  };

  if (table === 'pd') {
    base.order = 'ORD-' + (1000 + Math.floor(rng()*9000));
    base.resin_finish_mc = rng() > 0.5 ? pick(MCS) : null;
    base.resin_finish_gr = rng() > 0.5 ? randNum(50, 200) : null;
    base.resin_finish_nama = rng() > 0.5 ? pick(NAMAS) : null;
  } else {
    base.join = 'JN-' + (1000 + Math.floor(rng()*9000));
    base.step1_mc = rng() > 0.4 ? pick(MCS) : null;
    base.step1_gr = rng() > 0.4 ? randNum(50, 200) : null;
    base.step1_nama = rng() > 0.4 ? pick(NAMAS) : null;
    base.step2_mc = rng() > 0.6 ? pick(MCS) : null;
    base.step2_gr = rng() > 0.6 ? randNum(50, 200) : null;
    base.step2_nama = rng() > 0.6 ? pick(NAMAS) : null;
  }

  return base;
}

function generateSeedRows() {
  // 45 days back of data
  const rows = { pd: [], zb: [] };
  const today = new Date('2026-05-19T00:00:00');
  let pdId = 1, zbId = 1;
  for (let d = 44; d >= 0; d--) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    const iso = date.toISOString().slice(0,10);
    const nPd = 2 + Math.floor(rng() * 4); // 2-5 per day
    const nZb = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < nPd; i++) rows.pd.push(generateRow('pd', iso, pdId++));
    for (let i = 0; i < nZb; i++) rows.zb.push(generateRow('zb', iso, zbId++));
  }
  return rows;
}

// ---------- LocalStorage layer ----------
const LS_KEY = 'textileflow:db:v1';
const LS_SESSION = 'textileflow:session:v1';

function loadDB() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  const rows = generateSeedRows();
  const db = { users: SEED_USERS, pd: rows.pd, zb: rows.zb };
  saveDB(db);
  return db;
}
function saveDB(db) {
  localStorage.setItem(LS_KEY, JSON.stringify(db));
}
function resetDB() {
  localStorage.removeItem(LS_KEY);
  return loadDB();
}

function loadSession() {
  try { const raw = localStorage.getItem(LS_SESSION); if (raw) return JSON.parse(raw); } catch (e) {}
  return null;
}
function saveSession(user) {
  if (user) localStorage.setItem(LS_SESSION, JSON.stringify(user));
  else localStorage.removeItem(LS_SESSION);
}

// ---------- Helpers ----------
const fmtID = (n, dec = 2) => {
  if (n == null || n === '' || isNaN(n)) return '—';
  return Number(n).toLocaleString('id-ID', { minimumFractionDigits: dec, maximumFractionDigits: dec });
};
const fmtIDInt = (n) => fmtID(n, 0);
const fmtDate = (s) => {
  if (!s) return '—';
  const d = new Date(s);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};
const todayISO = '2026-05-19'; // demo "today"

// expose to window for sibling babel script files
Object.assign(window, {
  PD_COLUMNS, ZB_COLUMNS, SEED_USERS, BUYERS, KODES, CORAKS,
  loadDB, saveDB, resetDB, loadSession, saveSession,
  fmtID, fmtIDInt, fmtDate, todayISO,
});
