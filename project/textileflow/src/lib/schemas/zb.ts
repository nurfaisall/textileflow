import { z } from "zod";

const decimal = z.coerce.number().finite();
const decimalNonNeg = decimal.nonnegative();
const decimalOptional = z.union([decimal, z.null()]).optional();
const percent = z.coerce.number().min(0).max(100);
const strOpt = z.union([z.string().max(255), z.null()]).optional();

export const zbRowSchema = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "format harus YYYY-MM-DD"),
  join: z.string().min(1).max(64),
  buyer: z.string().min(1).max(128),
  kode: z.string().min(1).max(64),
  corak: z.string().min(1).max(64),
  d_hash: z.string().min(1).max(32),
  cw: z.string().min(1).max(32),
  jumlah: decimalNonNeg,
  finish: decimalNonNeg,
  susut: decimalNonNeg,

  grade_a_pcs: decimalNonNeg,
  grade_a_yard: decimalNonNeg,
  grade_a_pct: percent,

  a1_pcs: decimalNonNeg,
  a1_yard: decimalNonNeg,
  a1_pct: percent,
  a1_jenis_cacat: strOpt,
  a2_pcs: decimalNonNeg,
  a2_yard: decimalNonNeg,
  a2_pct: percent,
  a2_jenis_cacat: strOpt,
  a3_pcs: decimalNonNeg,
  a3_yard: decimalNonNeg,
  a3_pct: percent,
  a3_jenis_cacat: strOpt,
  a4_pcs: decimalNonNeg,
  a4_yard: decimalNonNeg,
  a4_pct: percent,
  a4_jenis_cacat: strOpt,

  b_proses_pcs: decimalNonNeg,
  b_proses_yard: decimalNonNeg,
  b_proses_pct: percent,
  b_proses_jenis_cacat: strOpt,
  grade_b_weaving_pcs: decimalNonNeg,
  grade_b_weaving_yard: decimalNonNeg,
  grade_b_weaving_pct: percent,
  grade_b_weaving_jenis_cacat: strOpt,
  grade_b_persiapan_pcs: decimalNonNeg,
  grade_b_persiapan_yard: decimalNonNeg,
  grade_b_persiapan_pct: percent,
  grade_b_persiapan_jenis_cacat: strOpt,
  grade_c_pcs: decimalNonNeg,
  grade_c_yard: decimalNonNeg,
  grade_c_pct: percent,
  grade_c_jenis_cacat: strOpt,
  bs_kodi_pcs: decimalNonNeg,
  bs_kodi_yard: decimalNonNeg,
  bs_kodi_pct: percent,
  bs_kodi_jenis_cacat: strOpt,
  bs_karung_pcs: decimalNonNeg,
  bs_karung_yard: decimalNonNeg,
  bs_karung_pct: percent,
  bs_karung_jenis_cacat: strOpt,
  bs_sampah_pcs: decimalNonNeg,
  bs_sampah_yard: decimalNonNeg,
  bs_sampah_pct: percent,
  bs_sampah_jenis_cacat: strOpt,

  sample_yard: decimalNonNeg,
  sample_keterangan: strOpt,

  relax_mc: strOpt,
  relax_gr: decimalOptional,
  relax_nama: strOpt,
  heat_sett_mc: strOpt,
  heat_sett_gr: decimalOptional,
  heat_sett_nama: strOpt,
  dyeing_mc: strOpt,
  dyeing_gr: decimalOptional,
  dyeing_nama: strOpt,
  step1_mc: strOpt,
  step1_gr: decimalOptional,
  step1_nama: strOpt,
  step2_mc: strOpt,
  step2_gr: decimalOptional,
  step2_nama: strOpt,
});

export type ZbRowInput = z.infer<typeof zbRowSchema>;

export const zbBulkSchema = z.object({
  rows: z.array(zbRowSchema).min(1).max(1000),
});

export const zbUpdateSchema = zbRowSchema.partial();
export type ZbRowUpdate = z.infer<typeof zbUpdateSchema>;
