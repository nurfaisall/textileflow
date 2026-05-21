import { PrismaClient, Role, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const BUYERS = [
  "PT Maju Jaya",
  "PT Sumber Rejeki",
  "CV Mitra Tekstil",
  "PT Sinar Abadi",
  "PT Karya Mandiri",
  "PT Berkah Sentosa",
];
const KODES = ["K-001", "K-002", "K-003", "K-007", "K-012", "K-018", "K-021"];
const CORAKS = ["Polos", "Garis", "Kotak", "Motif Bunga", "Dobby", "Jacquard"];
const CACATS = ["noda", "sobek halus", "benang putus", "salah warna", "lipatan"];
const MCS = ["MC-01", "MC-02", "MC-03", "MC-04", "MC-05"];
const NAMAS = ["Andi", "Budi", "Citra", "Dewi", "Eko", "Fitri", "Gita"];

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const rng = seededRandom(42);
const pick = <T,>(arr: readonly T[]): T => {
  const item = arr[Math.floor(rng() * arr.length)];
  if (item === undefined) throw new Error("pick from empty array");
  return item;
};
const randNum = (min: number, max: number, dec = 2): number =>
  Number((min + rng() * (max - min)).toFixed(dec));

type PdInput = Omit<Prisma.TableFinalPdCreateManyInput, "created_by" | "tanggal"> & {
  tanggal: Date;
};
type ZbInput = Omit<Prisma.TableFinalZbCreateManyInput, "created_by" | "tanggal"> & {
  tanggal: Date;
};

function buildCommon(date: Date) {
  const jumlah = randNum(500, 2500);
  const aPct = randNum(75, 96);
  const bwPct = randNum(2, 12);
  const bpPct = randNum(0, 3);
  const cPct = randNum(0, 4);
  const restBS = Math.max(0, 100 - aPct - bwPct - bpPct - cPct);
  const bsk = Number((restBS * 0.5).toFixed(2));
  const bska = Number((restBS * 0.3).toFixed(2));
  const bss = Number((restBS * 0.2).toFixed(2));

  const aYard = Number(((jumlah * aPct) / 100).toFixed(2));
  const a1 = Number((aYard * 0.4).toFixed(2));
  const a2 = Number((aYard * 0.3).toFixed(2));
  const a3 = Number((aYard * 0.2).toFixed(2));
  const a4 = Number((aYard - a1 - a2 - a3).toFixed(2));

  return {
    tanggal: date,
    buyer: pick(BUYERS),
    kode: pick(KODES),
    corak: pick(CORAKS),
    d_hash: "D" + (1 + Math.floor(rng() * 9)),
    cw: "CW" + (1 + Math.floor(rng() * 4)),
    jumlah,
    finish: Number((jumlah * randNum(0.96, 0.99, 4)).toFixed(2)),
    susut: Number((jumlah * randNum(0.005, 0.02, 4)).toFixed(2)),

    grade_a_pcs: Number((aYard / randNum(8, 12)).toFixed(2)),
    grade_a_yard: aYard,
    grade_a_pct: aPct,

    a1_pcs: Number((a1 / 10).toFixed(2)),
    a1_yard: a1,
    a1_pct: Number(((a1 / jumlah) * 100).toFixed(2)),
    a1_jenis_cacat: null,

    a2_pcs: Number((a2 / 10).toFixed(2)),
    a2_yard: a2,
    a2_pct: Number(((a2 / jumlah) * 100).toFixed(2)),
    a2_jenis_cacat: null,

    a3_pcs: Number((a3 / 10).toFixed(2)),
    a3_yard: a3,
    a3_pct: Number(((a3 / jumlah) * 100).toFixed(2)),
    a3_jenis_cacat: null,

    a4_pcs: Number((a4 / 10).toFixed(2)),
    a4_yard: a4,
    a4_pct: Number(((a4 / jumlah) * 100).toFixed(2)),
    a4_jenis_cacat: null,

    b_proses_pcs: 0,
    b_proses_yard: 0,
    b_proses_pct: 0,
    b_proses_jenis_cacat: null,

    grade_b_weaving_pcs: Number(((jumlah * bwPct) / 100 / 10).toFixed(2)),
    grade_b_weaving_yard: Number(((jumlah * bwPct) / 100).toFixed(2)),
    grade_b_weaving_pct: bwPct,
    grade_b_weaving_jenis_cacat: bwPct > 5 ? pick(CACATS) : null,

    grade_b_persiapan_pcs: Number(((jumlah * bpPct) / 100 / 10).toFixed(2)),
    grade_b_persiapan_yard: Number(((jumlah * bpPct) / 100).toFixed(2)),
    grade_b_persiapan_pct: bpPct,
    grade_b_persiapan_jenis_cacat: null,

    grade_c_pcs: Number(((jumlah * cPct) / 100 / 10).toFixed(2)),
    grade_c_yard: Number(((jumlah * cPct) / 100).toFixed(2)),
    grade_c_pct: cPct,
    grade_c_jenis_cacat: cPct > 2 ? pick(CACATS) : null,

    bs_kodi_pcs: Number((bsk / 10).toFixed(2)),
    bs_kodi_yard: Number(((jumlah * bsk) / 100).toFixed(2)),
    bs_kodi_pct: bsk,
    bs_kodi_jenis_cacat: null,

    bs_karung_pcs: Number((bska / 10).toFixed(2)),
    bs_karung_yard: Number(((jumlah * bska) / 100).toFixed(2)),
    bs_karung_pct: bska,
    bs_karung_jenis_cacat: null,

    bs_sampah_pcs: Number((bss / 10).toFixed(2)),
    bs_sampah_yard: Number(((jumlah * bss) / 100).toFixed(2)),
    bs_sampah_pct: bss,
    bs_sampah_jenis_cacat: null,

    sample_yard: Number((rng() * 8).toFixed(2)),
    sample_keterangan: rng() > 0.7 ? "REF-" + Math.floor(rng() * 100) : null,

    relax_mc: pick(MCS),
    relax_gr: randNum(50, 200),
    relax_nama: pick(NAMAS),

    heat_sett_mc: rng() > 0.3 ? pick(MCS) : null,
    heat_sett_gr: rng() > 0.3 ? randNum(50, 200) : null,
    heat_sett_nama: rng() > 0.3 ? pick(NAMAS) : null,

    dyeing_mc: rng() > 0.4 ? pick(MCS) : null,
    dyeing_gr: rng() > 0.4 ? randNum(50, 200) : null,
    dyeing_nama: rng() > 0.4 ? pick(NAMAS) : null,
  };
}

function buildPdRow(date: Date): PdInput {
  const common = buildCommon(date);
  return {
    ...common,
    order: "ORD-" + (1000 + Math.floor(rng() * 9000)),
    resin_finish_mc: rng() > 0.5 ? pick(MCS) : null,
    resin_finish_gr: rng() > 0.5 ? randNum(50, 200) : null,
    resin_finish_nama: rng() > 0.5 ? pick(NAMAS) : null,
  };
}

function buildZbRow(date: Date): ZbInput {
  const common = buildCommon(date);
  return {
    ...common,
    join: "JN-" + (1000 + Math.floor(rng() * 9000)),
    step1_mc: rng() > 0.4 ? pick(MCS) : null,
    step1_gr: rng() > 0.4 ? randNum(50, 200) : null,
    step1_nama: rng() > 0.4 ? pick(NAMAS) : null,
    step2_mc: rng() > 0.6 ? pick(MCS) : null,
    step2_gr: rng() > 0.6 ? randNum(50, 200) : null,
    step2_nama: rng() > 0.6 ? pick(NAMAS) : null,
  };
}

async function main() {
  console.log("→ Seeding users…");
  const hash = (pwd: string) => bcrypt.hashSync(pwd, 10);

  const users = await prisma.$transaction([
    prisma.user.upsert({
      where: { email: "admin@textileflow.local" },
      update: {},
      create: {
        email: "admin@textileflow.local",
        name: "Pak Budi",
        role: Role.ADMIN,
        password_hash: hash("admin123"),
      },
    }),
    prisma.user.upsert({
      where: { email: "operator@textileflow.local" },
      update: {},
      create: {
        email: "operator@textileflow.local",
        name: "Mbak Sari",
        role: Role.OPERATOR,
        password_hash: hash("operator123"),
      },
    }),
    prisma.user.upsert({
      where: { email: "viewer@textileflow.local" },
      update: {},
      create: {
        email: "viewer@textileflow.local",
        name: "Bu Linda",
        role: Role.VIEWER,
        password_hash: hash("viewer123"),
      },
    }),
  ]);

  const adminId = users[0]?.id;
  if (!adminId) throw new Error("Failed to seed admin user");

  console.log("→ Clearing existing PD/ZB rows…");
  await prisma.tableFinalPd.deleteMany();
  await prisma.tableFinalZb.deleteMany();

  console.log("→ Seeding 45 days of demo production rows…");
  const today = new Date("2026-05-19T00:00:00Z");
  const pdRows: Prisma.TableFinalPdCreateManyInput[] = [];
  const zbRows: Prisma.TableFinalZbCreateManyInput[] = [];

  for (let d = 44; d >= 0; d--) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - d);
    const nPd = 2 + Math.floor(rng() * 4);
    const nZb = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < nPd; i++) pdRows.push({ ...buildPdRow(date), created_by: adminId });
    for (let i = 0; i < nZb; i++) zbRows.push({ ...buildZbRow(date), created_by: adminId });
  }

  await prisma.tableFinalPd.createMany({ data: pdRows });
  await prisma.tableFinalZb.createMany({ data: zbRows });

  console.log(`✓ Seed done: ${users.length} users · ${pdRows.length} PD rows · ${zbRows.length} ZB rows`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err: unknown) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
