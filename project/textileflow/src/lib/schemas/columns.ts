export type ColumnType = "date" | "number" | "percent" | "text";

export type ColumnSchema = {
  key: string;
  label: string;
  type: ColumnType;
  group: string;
  defaultVisible?: boolean;
};

const gradeBlock = (prefix: string, label: string, withCacat = true): ColumnSchema[] => {
  const cols: ColumnSchema[] = [
    { key: `${prefix}_pcs`, label: `${label} pcs`, type: "number", group: label },
    { key: `${prefix}_yard`, label: `${label} yard`, type: "number", group: label },
    { key: `${prefix}_pct`, label: `${label} %`, type: "percent", group: label },
  ];
  if (withCacat) {
    cols.push({
      key: `${prefix}_jenis_cacat`,
      label: `${label} jenis cacat`,
      type: "text",
      group: label,
    });
  }
  return cols;
};

const finishingBlock = (prefix: string, label: string): ColumnSchema[] => [
  { key: `${prefix}_mc`, label: `${label} MC`, type: "text", group: `Finishing ${label}` },
  { key: `${prefix}_gr`, label: `${label} GR`, type: "number", group: `Finishing ${label}` },
  {
    key: `${prefix}_nama`,
    label: `${label} nama`,
    type: "text",
    group: `Finishing ${label}`,
  },
];

const headerCommonPd: ColumnSchema[] = [
  { key: "tanggal", label: "Tanggal", type: "date", group: "Header", defaultVisible: true },
  { key: "order", label: "Order", type: "text", group: "Header", defaultVisible: true },
  { key: "buyer", label: "Buyer", type: "text", group: "Header", defaultVisible: true },
  { key: "kode", label: "Kode", type: "text", group: "Header", defaultVisible: true },
  { key: "corak", label: "Corak", type: "text", group: "Header", defaultVisible: true },
  { key: "d_hash", label: "D#", type: "text", group: "Header" },
  { key: "cw", label: "CW", type: "text", group: "Header", defaultVisible: true },
  { key: "jumlah", label: "Jumlah", type: "number", group: "Header", defaultVisible: true },
  { key: "finish", label: "Finish", type: "number", group: "Header", defaultVisible: true },
  { key: "susut", label: "Susut", type: "number", group: "Header", defaultVisible: true },
];

const headerCommonZb: ColumnSchema[] = headerCommonPd.map((c) =>
  c.key === "order"
    ? { key: "join", label: "Join", type: "text", group: "Header", defaultVisible: true }
    : c,
);

const gradeASummary: ColumnSchema[] = [
  { key: "grade_a_pcs", label: "Grade A pcs", type: "number", group: "Grade A" },
  { key: "grade_a_yard", label: "Grade A yard", type: "number", group: "Grade A" },
  {
    key: "grade_a_pct",
    label: "Grade A %",
    type: "percent",
    group: "Grade A",
    defaultVisible: true,
  },
];

const gradeAGroups: ColumnSchema[] = [
  ...gradeBlock("a1", "A1"),
  ...gradeBlock("a2", "A2"),
  ...gradeBlock("a3", "A3"),
  ...gradeBlock("a4", "A4"),
];

const gradeBCBs: ColumnSchema[] = [
  ...gradeBlock("b_proses", "B proses"),
  ...gradeBlock("grade_b_weaving", "Grade B weaving"),
  ...gradeBlock("grade_b_persiapan", "Grade B persiapan"),
  ...gradeBlock("grade_c", "Grade C"),
  ...gradeBlock("bs_kodi", "BS kodi"),
  ...gradeBlock("bs_karung", "BS karung"),
  ...gradeBlock("bs_sampah", "BS sampah"),
];
gradeBCBs.forEach((c) => {
  if (c.key === "grade_b_weaving_pct" || c.key === "grade_c_pct") c.defaultVisible = true;
});

const sample: ColumnSchema[] = [
  { key: "sample_yard", label: "Sample yard", type: "number", group: "Sample" },
  { key: "sample_keterangan", label: "Sample keterangan", type: "text", group: "Sample" },
];

const finishingPd: ColumnSchema[] = [
  ...finishingBlock("relax", "Relax"),
  ...finishingBlock("heat_sett", "Heat Sett"),
  ...finishingBlock("dyeing", "Dyeing"),
  ...finishingBlock("resin_finish", "Resin Finish"),
];

const finishingZb: ColumnSchema[] = [
  ...finishingBlock("relax", "Relax"),
  ...finishingBlock("heat_sett", "Heat Sett"),
  ...finishingBlock("dyeing", "Dyeing"),
  ...finishingBlock("step1", "Step 1"),
  ...finishingBlock("step2", "Step 2"),
];

export const PD_COLUMNS: readonly ColumnSchema[] = [
  ...headerCommonPd,
  ...gradeASummary,
  ...gradeAGroups,
  ...gradeBCBs,
  ...sample,
  ...finishingPd,
];

export const ZB_COLUMNS: readonly ColumnSchema[] = [
  ...headerCommonZb,
  ...gradeASummary,
  ...gradeAGroups,
  ...gradeBCBs,
  ...sample,
  ...finishingZb,
];

if (PD_COLUMNS.length !== 71) {
  throw new Error(`PD_COLUMNS expected 71, got ${PD_COLUMNS.length}`);
}
if (ZB_COLUMNS.length !== 74) {
  throw new Error(`ZB_COLUMNS expected 74, got ${ZB_COLUMNS.length}`);
}

export const columnsFor = (table: "pd" | "zb"): readonly ColumnSchema[] =>
  table === "pd" ? PD_COLUMNS : ZB_COLUMNS;
