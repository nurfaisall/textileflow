# TextileFlow — Spesifikasi Produk (SPEC.md)

> Versi: 1.0 (MVP)
> Status: Draft siap implementasi
> Owner: PM Internal Produksi
> Deployment target: `localhost:3000`

---

## 1. Ringkasan Produk

### 1.1 Masalah
Saat ini tim produksi pabrik tekstil mencatat data produksi harian (grade A/B/C, BS, proses finishing) di file Excel yang disebar via WhatsApp/email. Konsekuensinya:

- Versi file tidak konsisten antar shift.
- Sulit melakukan agregasi bulanan — harus copy-paste manual ke pivot.
- Tidak ada audit log siapa yang mengubah data.
- Rentan kehilangan data karena file korup atau terhapus.
- Manajemen tidak punya dashboard real-time.

### 1.2 Solusi
**TextileFlow** menyediakan satu sumber data terpusat dengan:

1. **Input cepat** — paste langsung dari Excel (TSV) ke webapp, parse otomatis, preview editable, lalu bulk insert.
2. **Preview & edit terstruktur** — filter, sort, pagination, column visibility toggle untuk tabel 71 kolom (PD) / 74 kolom (ZB).
3. **Export multi-format** — Excel/CSV/PDF sesuai filter yang sedang aktif.
4. **Dashboard analitik** — KPI cards, line/bar/pie chart dari Recharts.
5. **RBAC tiga peran** — Admin, Operator, Viewer.

### 1.3 Value Proposition
> "Hilangkan 80% waktu copy-paste Excel & berikan manajemen visibilitas produksi real-time, tanpa migrasi format data (Excel TSV tetap menjadi input utama)."

---

## 2. Target Pengguna & Persona

### 2.1 Persona 1 — Pak Budi (Admin Produksi)
- **Umur**: 42 tahun
- **Posisi**: Kepala bagian QC produksi
- **Skill teknis**: Excel mahir, web user biasa
- **Goals**: Memastikan semua data produksi harian masuk sistem, mengoreksi kesalahan input operator, melihat tren mingguan
- **Pain points**: Bolak-balik tanya WA grup soal versi Excel terbaru
- **Frekuensi pakai**: Setiap hari, ~5 sesi 10 menit

### 2.2 Persona 2 — Mbak Sari (Operator Data Entry)
- **Umur**: 26 tahun
- **Posisi**: Admin shift produksi
- **Skill teknis**: Excel menengah
- **Goals**: Input data hasil produksi shift selesai dengan cepat (target <3 menit untuk 50 baris)
- **Pain points**: Harus retype kalau salah, format kolom yang tidak konsisten
- **Frekuensi pakai**: 2-3 kali per shift, total ~30 baris

### 2.3 Persona 3 — Bu Linda (Manager / Viewer)
- **Umur**: 38 tahun
- **Posisi**: Manager produksi
- **Skill teknis**: User awam web
- **Goals**: Cek dashboard pagi hari, lihat buyer terbesar bulan ini, % grade A
- **Pain points**: Tidak punya akses real-time, harus tunggu laporan kepala bagian
- **Frekuensi pakai**: Sekali sehari, durasi ~5 menit di dashboard

---

## 3. Daftar Fitur

| ID | Nama Fitur | Deskripsi Singkat | Prioritas | Status |
|----|------------|-------------------|-----------|--------|
| F-01 | Input Data (Paste Excel) | Paste TSV, parse, preview editable, bulk insert | **P0** | Planned |
| F-02 | Preview Data | Tabel filter + sort + pagination + edit/delete (admin) | **P0** | Planned |
| F-03 | Export Multi-Format | Excel / CSV / PDF dari filter aktif | **P0** | Planned |
| F-04 | Dashboard Analitik | KPI + line/bar/pie chart | **P0** | Planned |
| F-05 | Autentikasi & RBAC | Login NextAuth Credentials + role enforcement | **P0** | Planned |
| F-06 | Register User UI (Admin) | Form admin tambah user (V1 boleh seed script) | **P1** | Planned |
| F-07 | Audit log perubahan field | Track siapa edit kolom apa kapan | **P2** | Out of scope V1 |
| F-08 | Notifikasi email harian | Ringkasan produksi via email | **P2** | Out of scope V1 |

---

## 4. Detail Fitur P0 & P1

### F-01 Input Data (Paste Excel) — P0

**Deskripsi teknis**
- Halaman: `/input`
- Komponen utama: `<PasteImporter>` (generic), `<DataTable>` (mode editable)
- Tab switcher target tabel: **PD** atau **ZB**. Saat user paste, sistem hitung jumlah kolom: 71 → asumsi PD, 74 → asumsi ZB. Jika tidak cocok, tampilkan warning + minta user pilih manual.
- Parser TSV: split `\n` untuk baris, split `\t` untuk kolom. Trim whitespace per cell. String kosong → `null`.
- Preview grid editable (inline `<input>` per cell, lazy-render via virtual list jika >200 row).
- Validasi tipe per kolom (numeric vs string vs date) ditampilkan sebagai warning kuning di pojok cell — **tidak blocking submit**.
- Tombol "Submit All" → POST `/api/pd` (atau `/api/zb`) dengan payload `{ rows: [...] }`. Server validasi dengan Zod + bulk insert via `prisma.$transaction([prisma.tableFinalPd.createMany(...)])`.

**Acceptance Criteria**
- [ ] Paste 50 baris × 71 kolom dari Excel selesai parse < **500ms**.
- [ ] Preview menampilkan badge "PD (71 kolom)" atau "ZB (74 kolom)" otomatis dengan akurasi **100%** untuk input valid.
- [ ] Edit cell preview langsung terupdate ke state lokal tanpa reload halaman.
- [ ] Cell yang gagal validasi tipe diberi border kuning + tooltip pesan error (mis. "tidak valid sebagai angka").
- [ ] Submit 100 baris dengan koneksi DB lokal < **2 detik** end-to-end.
- [ ] Setelah submit sukses: toast hijau "Berhasil simpan N baris" + redirect ke `/preview?table=pd` (atau zb) dalam 1 detik.
- [ ] Jika network error saat submit: toast merah dengan tombol "Coba lagi", data preview TIDAK hilang.
- [ ] Operator role boleh akses; Viewer role mendapat 403 / redirect ke `/`.

---

### F-02 Preview Data — P0

**Deskripsi teknis**
- Halaman: `/preview`
- Tab switcher: PD / ZB.
- Filter bar (`<FilterBar>`): date range (tanggal mulai/akhir), `buyer` (input text), `kode` (input text), `corak` (input text). Filter dikirim ke server sebagai query string `?from=&to=&buyer=&kode=&corak=&page=&limit=&sortBy=&sortDir=`.
- Tabel server-side pagination: 50 row per page. Komponen `<DataTable>` menerima props `{ columns, data, total, page, onPageChange, onSort }`.
- Sort: klik header → toggle `asc` → `desc` → reset. Hanya satu kolom sort aktif.
- Column visibility: dropdown checkbox per kolom (default tampilkan 12 kolom paling penting: `tanggal`, `order/join`, `buyer`, `kode`, `corak`, `cw`, `jumlah`, `finish`, `susut`, `grade_a_pct`, `grade_b_weaving_pct`, `grade_c_pct`). User bisa toggle. Preferensi disimpan di `localStorage` per tabel.
- Action per row (kolom terakhir, sticky kanan):
  - **Admin** → ikon Edit (buka `<Modal>` dengan `<DataForm>`) + ikon Delete (konfirmasi).
  - **Operator/Viewer** → kolom action tidak dirender.
- Edit: PUT `/api/pd/[id]` atau `/api/zb/[id]` dengan payload partial.
- Delete: DELETE → set `deleted_at = now()` (soft delete). Konfirmasi modal: "Yakin hapus baris tanggal X buyer Y? Data masih bisa direstore admin DB."

**Acceptance Criteria**
- [ ] Filter date range 30 hari dengan 5.000 row di DB → respons API < **800ms** p95.
- [ ] Pagination tidak mem-fetch ulang seluruh dataset; hanya 50 row sesuai `page` dan `limit`.
- [ ] Klik header `tanggal` 2× → urutan berubah dari desc ke asc dengan indikator panah jelas.
- [ ] Toggle column visibility menyimpan state ke `localStorage` key `textileflow:colvis:pd` (atau zb), persisten setelah reload.
- [ ] Tombol Delete hanya muncul untuk role ADMIN — verified via DOM + verified via server (DELETE oleh operator → HTTP 403).
- [ ] Soft delete: row hilang dari listing default, masih ada di DB dengan `deleted_at != null`.
- [ ] Edit modal pre-fill semua kolom; submit hanya kirim field yang berubah.

---

### F-03 Export Multi-Format — P0

**Deskripsi teknis**
- Komponen `<ExportButton>` (dropdown: Excel / CSV / PDF) muncul di toolbar `/preview`.
- Akses: ADMIN + OPERATOR. VIEWER tidak melihat tombol export, server pun menolak.
- Scope export = **filter aktif saat itu** (bukan hanya 50 row di page aktif, tapi seluruh hasil filter — server harus support `limit=all` atau iterate dengan cursor).
- Generator:
  - **Excel**: SheetJS `XLSX.utils.json_to_sheet(rows)` → workbook → blob.
  - **CSV**: papaparse `Papa.unparse(rows)`.
  - **PDF**: jsPDF landscape A4 + jspdf-autotable. Karena 71/74 kolom terlalu lebar, PDF default hanya export kolom yang sedang **visible** di preview.
- Penamaan file: `[tabel]_[YYYYMMDD-YYYYMMDD]_[timestamp].[ext]`. Contoh: `pd_20260101-20260131_20260519143205.xlsx`.

**Acceptance Criteria**
- [ ] Export 1.000 row Excel selesai download < **3 detik**.
- [ ] File Excel valid dibuka di Microsoft Excel & LibreOffice Calc tanpa warning.
- [ ] Nama kolom di Excel header sesuai label (Bahasa Indonesia) dari `lib/schemas/table_final_pd.ts` (mis. "Tanggal", bukan `tanggal`).
- [ ] CSV memakai delimiter koma + quoted string yang mengandung koma/newline.
- [ ] PDF landscape, ukuran A4, footer berisi "Halaman X dari Y" + "Generated: <timestamp>".
- [ ] Penamaan file mengikuti pola; jika filter tanpa date range, gunakan `all` (mis. `pd_all_20260519143205.xlsx`).
- [ ] VIEWER yang mencoba memanggil POST `/api/export` → HTTP 403.

---

### F-04 Dashboard Analitik — P0

**Deskripsi teknis**
- Halaman: `/` (root, di dalam `(protected)` group).
- Filter periode (radio button): Today / 7d / 30d / Custom (date range picker).
- Filter tabel: All / PD only / ZB only.
- KPI cards (4 cards):
  1. **Total produksi hari ini** — sum `jumlah` untuk `tanggal = today`.
  2. **Total bulan ini** — sum `jumlah` untuk bulan berjalan.
  3. **Top buyer bulan ini** — buyer dengan sum `jumlah` tertinggi.
  4. **% Grade A bulan ini** — `sum(grade_a_yard) / sum(grade_a_yard + grade_b_*_yard + grade_c_yard + bs_*_yard) * 100`.
- Line chart (`Recharts <LineChart>`): produksi per hari, 30 hari terakhir, sumbu Y = `jumlah` yard.
- Bar chart (`Recharts <BarChart>`): toggle granularitas Mingguan / Bulanan, 12 minggu / 12 bulan terakhir.
- Pie chart (`Recharts <PieChart>`): breakdown Grade A vs Grade B (weaving+persiapan) vs Grade C, persentase total bulan berjalan.
- Semua data berasal dari satu endpoint GET `/api/dashboard?period=...&table=...`.

**Acceptance Criteria**
- [ ] Endpoint `/api/dashboard?period=30d&table=all` selesai < **1 detik** untuk 10.000 row.
- [ ] KPI "Total hari ini" update jika ada submit baru di `/input` (setelah refresh halaman; live update tidak wajib V1).
- [ ] Line chart menampilkan tooltip on hover dengan format `Tanggal: DD MMM YYYY — Jumlah: X yard`.
- [ ] Pie chart label persentase 1 desimal (mis. "Grade A — 82.3%").
- [ ] Mengganti filter periode → semua chart re-fetch & re-render dengan loading skeleton, tidak ada layout shift.
- [ ] Empty state: jika tidak ada data, KPI menampilkan "—" dan chart menampilkan "Tidak ada data untuk periode ini".

---

### F-05 Autentikasi & RBAC — P0

**Deskripsi teknis**
- NextAuth.js v5 Credentials Provider.
- Halaman `/login` (public).
- Strategy: JWT session, expires 7 hari, secret di `.env`.
- 3 role: `ADMIN`, `OPERATOR`, `VIEWER`.
- Middleware `src/middleware.ts` proteksi semua route kecuali `/login` & `/api/auth/*`.
- Tambahan check role di server action / API:
  - `OPERATOR` boleh: GET semua, POST `/api/pd|zb`, POST `/api/export`.
  - `OPERATOR` tidak boleh: PUT, DELETE.
  - `VIEWER` boleh: GET semua. Tidak boleh: POST, PUT, DELETE, export.
- Logout via header dropdown → call `signOut()` NextAuth.
- Password hash: bcrypt cost 10.

**Acceptance Criteria**
- [ ] Akses `/preview` tanpa login → redirect 302 ke `/login?callbackUrl=/preview`.
- [ ] Login dengan kredensial salah → tampil error "Email atau password salah" tanpa membocorkan field mana yang salah.
- [ ] Login sukses → redirect ke `callbackUrl` atau `/`.
- [ ] Session JWT berisi `id`, `email`, `name`, `role` (typed via `next-auth.d.ts`).
- [ ] Operator yang panggil DELETE `/api/pd/123` → HTTP 403 dengan body `{ "error": "Forbidden" }`.
- [ ] Logout → semua route protected redirect ke `/login`.
- [ ] Seed script `prisma/seed.ts` membuat admin awal `admin@textileflow.local` password `admin123` (hanya untuk dev).

---

### F-06 Register User UI (Admin) — P1

**Deskripsi teknis**
- Halaman `/admin/users` (admin only).
- List user + tombol "Tambah user" → modal `<DataForm>` dengan field: email, name, password, role.
- POST `/api/users` (admin only) → hash password + create.
- V1 boleh skip UI dan andalkan seed script + `prisma studio`.

**Acceptance Criteria**
- [ ] Hanya role ADMIN bisa akses halaman.
- [ ] Email unik — duplikat → error "Email sudah terdaftar".
- [ ] Password minimal 8 karakter.

---

## 5. Data Model (Prisma Schema)

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  OPERATOR
  VIEWER
}

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  password_hash String
  name          String
  role          Role     @default(VIEWER)
  created_at    DateTime @default(now())
  updated_at    DateTime @updatedAt

  pd_rows TableFinalPd[] @relation("PdCreatedBy")
  zb_rows TableFinalZb[] @relation("ZbCreatedBy")

  @@map("users")
}

/// TableFinalPd — 71 kolom data + 5 kolom audit (id, created_by, created_at, updated_at, deleted_at)
model TableFinalPd {
  id           Int      @id @default(autoincrement())

  // === Header (10 kolom) ===
  tanggal      DateTime
  order        String   @db.VarChar(64)
  buyer        String   @db.VarChar(128)
  kode         String   @db.VarChar(64)
  corak        String   @db.VarChar(64)
  d_hash       String   @map("d_hash") @db.VarChar(32)  // kolom asli "D#"
  cw           String   @db.VarChar(32)
  jumlah       Decimal  @db.Decimal(14, 2)
  finish       Decimal  @db.Decimal(14, 2)
  susut        Decimal  @db.Decimal(14, 2)

  // === Grade A summary (3 kolom) ===
  grade_a_pcs   Decimal  @db.Decimal(14, 2)
  grade_a_yard  Decimal  @db.Decimal(14, 2)
  grade_a_pct   Decimal  @db.Decimal(5, 2)

  // === A1 / A2 / A3 / A4 (4 grup × 4 kolom = 16 kolom) ===
  a1_pcs         Decimal  @db.Decimal(14, 2)
  a1_yard        Decimal  @db.Decimal(14, 2)
  a1_pct         Decimal  @db.Decimal(5, 2)
  a1_jenis_cacat String?  @db.VarChar(255)

  a2_pcs         Decimal  @db.Decimal(14, 2)
  a2_yard        Decimal  @db.Decimal(14, 2)
  a2_pct         Decimal  @db.Decimal(5, 2)
  a2_jenis_cacat String?  @db.VarChar(255)

  a3_pcs         Decimal  @db.Decimal(14, 2)
  a3_yard        Decimal  @db.Decimal(14, 2)
  a3_pct         Decimal  @db.Decimal(5, 2)
  a3_jenis_cacat String?  @db.VarChar(255)

  a4_pcs         Decimal  @db.Decimal(14, 2)
  a4_yard        Decimal  @db.Decimal(14, 2)
  a4_pct         Decimal  @db.Decimal(5, 2)
  a4_jenis_cacat String?  @db.VarChar(255)

  // === B_proses + Grade B weaving + Grade B persiapan + Grade C + BS kodi + BS karung + BS sampah (7 grup × 4 kolom = 28 kolom) ===
  b_proses_pcs         Decimal  @db.Decimal(14, 2)
  b_proses_yard        Decimal  @db.Decimal(14, 2)
  b_proses_pct         Decimal  @db.Decimal(5, 2)
  b_proses_jenis_cacat String?  @db.VarChar(255)

  grade_b_weaving_pcs         Decimal  @db.Decimal(14, 2)
  grade_b_weaving_yard        Decimal  @db.Decimal(14, 2)
  grade_b_weaving_pct         Decimal  @db.Decimal(5, 2)
  grade_b_weaving_jenis_cacat String?  @db.VarChar(255)

  grade_b_persiapan_pcs         Decimal  @db.Decimal(14, 2)
  grade_b_persiapan_yard        Decimal  @db.Decimal(14, 2)
  grade_b_persiapan_pct         Decimal  @db.Decimal(5, 2)
  grade_b_persiapan_jenis_cacat String?  @db.VarChar(255)

  grade_c_pcs         Decimal  @db.Decimal(14, 2)
  grade_c_yard        Decimal  @db.Decimal(14, 2)
  grade_c_pct         Decimal  @db.Decimal(5, 2)
  grade_c_jenis_cacat String?  @db.VarChar(255)

  bs_kodi_pcs         Decimal  @db.Decimal(14, 2)
  bs_kodi_yard        Decimal  @db.Decimal(14, 2)
  bs_kodi_pct         Decimal  @db.Decimal(5, 2)
  bs_kodi_jenis_cacat String?  @db.VarChar(255)

  bs_karung_pcs         Decimal  @db.Decimal(14, 2)
  bs_karung_yard        Decimal  @db.Decimal(14, 2)
  bs_karung_pct         Decimal  @db.Decimal(5, 2)
  bs_karung_jenis_cacat String?  @db.VarChar(255)

  bs_sampah_pcs         Decimal  @db.Decimal(14, 2)
  bs_sampah_yard        Decimal  @db.Decimal(14, 2)
  bs_sampah_pct         Decimal  @db.Decimal(5, 2)
  bs_sampah_jenis_cacat String?  @db.VarChar(255)

  // === Sample (2 kolom). Field Prisma `sample_keterangan` di-map ke kolom DB asli `sample_` (trailing underscore Excel) ===
  sample_yard        Decimal  @db.Decimal(14, 2)
  sample_keterangan  String?  @map("sample_") @db.VarChar(128)

  // === Proses finishing (4 grup × 3 kolom = 12 kolom) ===
  relax_mc        String?  @db.VarChar(64)
  relax_gr        Decimal? @db.Decimal(14, 2)
  relax_nama      String?  @db.VarChar(128)

  heat_sett_mc    String?  @db.VarChar(64)
  heat_sett_gr    Decimal? @db.Decimal(14, 2)
  heat_sett_nama  String?  @db.VarChar(128)

  dyeing_mc       String?  @db.VarChar(64)
  dyeing_gr       Decimal? @db.Decimal(14, 2)
  dyeing_nama     String?  @db.VarChar(128)

  resin_finish_mc   String?  @db.VarChar(64)
  resin_finish_gr   Decimal? @db.Decimal(14, 2)
  resin_finish_nama String?  @db.VarChar(128)

  // === Audit (5 kolom: id di atas + 4 di bawah) ===
  created_by String
  creator    User    @relation("PdCreatedBy", fields: [created_by], references: [id])

  created_at DateTime  @default(now())
  updated_at DateTime  @updatedAt
  deleted_at DateTime?

  @@index([tanggal])
  @@index([buyer])
  @@index([kode])
  @@index([corak])
  @@index([deleted_at])
  @@map("table_final_pd")
}

/// TableFinalZb — 74 kolom data + 5 kolom audit
/// Beda dengan PD:
///   - "order" diganti "join"
///   - resin_finish_* (3 kolom) DIHAPUS
///   - step1_* dan step2_* (6 kolom) DITAMBAH
model TableFinalZb {
  id          Int      @id @default(autoincrement())

  // === Header (10 kolom) ===
  tanggal     DateTime
  join        String   @db.VarChar(64)           // pengganti "order" di PD
  buyer       String   @db.VarChar(128)
  kode        String   @db.VarChar(64)
  corak       String   @db.VarChar(64)
  d_hash      String   @map("d_hash") @db.VarChar(32)  // kolom asli "D#"
  cw          String   @db.VarChar(32)
  jumlah      Decimal  @db.Decimal(14, 2)
  finish      Decimal  @db.Decimal(14, 2)
  susut       Decimal  @db.Decimal(14, 2)

  // === Grade A summary (3 kolom) ===
  grade_a_pcs   Decimal  @db.Decimal(14, 2)
  grade_a_yard  Decimal  @db.Decimal(14, 2)
  grade_a_pct   Decimal  @db.Decimal(5, 2)

  // === A1 / A2 / A3 / A4 (4 grup × 4 kolom = 16 kolom) ===
  a1_pcs         Decimal  @db.Decimal(14, 2)
  a1_yard        Decimal  @db.Decimal(14, 2)
  a1_pct         Decimal  @db.Decimal(5, 2)
  a1_jenis_cacat String?  @db.VarChar(255)

  a2_pcs         Decimal  @db.Decimal(14, 2)
  a2_yard        Decimal  @db.Decimal(14, 2)
  a2_pct         Decimal  @db.Decimal(5, 2)
  a2_jenis_cacat String?  @db.VarChar(255)

  a3_pcs         Decimal  @db.Decimal(14, 2)
  a3_yard        Decimal  @db.Decimal(14, 2)
  a3_pct         Decimal  @db.Decimal(5, 2)
  a3_jenis_cacat String?  @db.VarChar(255)

  a4_pcs         Decimal  @db.Decimal(14, 2)
  a4_yard        Decimal  @db.Decimal(14, 2)
  a4_pct         Decimal  @db.Decimal(5, 2)
  a4_jenis_cacat String?  @db.VarChar(255)

  // === B_proses + Grade B weaving + Grade B persiapan + Grade C + BS kodi + BS karung + BS sampah (7 grup × 4 = 28 kolom) ===
  b_proses_pcs         Decimal  @db.Decimal(14, 2)
  b_proses_yard        Decimal  @db.Decimal(14, 2)
  b_proses_pct         Decimal  @db.Decimal(5, 2)
  b_proses_jenis_cacat String?  @db.VarChar(255)

  grade_b_weaving_pcs         Decimal  @db.Decimal(14, 2)
  grade_b_weaving_yard        Decimal  @db.Decimal(14, 2)
  grade_b_weaving_pct         Decimal  @db.Decimal(5, 2)
  grade_b_weaving_jenis_cacat String?  @db.VarChar(255)

  grade_b_persiapan_pcs         Decimal  @db.Decimal(14, 2)
  grade_b_persiapan_yard        Decimal  @db.Decimal(14, 2)
  grade_b_persiapan_pct         Decimal  @db.Decimal(5, 2)
  grade_b_persiapan_jenis_cacat String?  @db.VarChar(255)

  grade_c_pcs         Decimal  @db.Decimal(14, 2)
  grade_c_yard        Decimal  @db.Decimal(14, 2)
  grade_c_pct         Decimal  @db.Decimal(5, 2)
  grade_c_jenis_cacat String?  @db.VarChar(255)

  bs_kodi_pcs         Decimal  @db.Decimal(14, 2)
  bs_kodi_yard        Decimal  @db.Decimal(14, 2)
  bs_kodi_pct         Decimal  @db.Decimal(5, 2)
  bs_kodi_jenis_cacat String?  @db.VarChar(255)

  bs_karung_pcs         Decimal  @db.Decimal(14, 2)
  bs_karung_yard        Decimal  @db.Decimal(14, 2)
  bs_karung_pct         Decimal  @db.Decimal(5, 2)
  bs_karung_jenis_cacat String?  @db.VarChar(255)

  bs_sampah_pcs         Decimal  @db.Decimal(14, 2)
  bs_sampah_yard        Decimal  @db.Decimal(14, 2)
  bs_sampah_pct         Decimal  @db.Decimal(5, 2)
  bs_sampah_jenis_cacat String?  @db.VarChar(255)

  // === Sample (2 kolom) ===
  sample_yard        Decimal  @db.Decimal(14, 2)
  sample_keterangan  String?  @map("sample_") @db.VarChar(128)

  // === Proses finishing (5 grup × 3 = 15 kolom). Tanpa resin_finish, tambah step1 & step2 ===
  relax_mc       String?  @db.VarChar(64)
  relax_gr       Decimal? @db.Decimal(14, 2)
  relax_nama     String?  @db.VarChar(128)

  heat_sett_mc   String?  @db.VarChar(64)
  heat_sett_gr   Decimal? @db.Decimal(14, 2)
  heat_sett_nama String?  @db.VarChar(128)

  dyeing_mc      String?  @db.VarChar(64)
  dyeing_gr      Decimal? @db.Decimal(14, 2)
  dyeing_nama    String?  @db.VarChar(128)

  step1_mc       String?  @db.VarChar(64)
  step1_gr       Decimal? @db.Decimal(14, 2)
  step1_nama     String?  @db.VarChar(128)

  step2_mc       String?  @db.VarChar(64)
  step2_gr       Decimal? @db.Decimal(14, 2)
  step2_nama     String?  @db.VarChar(128)

  // === Audit (5 kolom) ===
  created_by String
  creator    User    @relation("ZbCreatedBy", fields: [created_by], references: [id])

  created_at DateTime  @default(now())
  updated_at DateTime  @updatedAt
  deleted_at DateTime?

  @@index([tanggal])
  @@index([buyer])
  @@index([kode])
  @@index([corak])
  @@index([deleted_at])
  @@map("table_final_zb")
}
```

> Catatan:
> - Kata kunci `order` di-quote sebagai identifier biasa di Postgres lewat `@@map`. Jika ada konflik, kolom Prisma boleh tetap `order`, table column bisa di-rename pakai `@map("order_no")`.
> - Field Prisma `sample_keterangan` sengaja di-rename agar tidak punya trailing underscore yang membingungkan di TypeScript, namun `@map("sample_")` mempertahankan nama kolom DB asli sesuai header Excel.
> - `Decimal(14,2)` untuk nilai pcs/yard/jumlah. `Decimal(5,2)` untuk pct (rentang 0.00–100.00).
> - **Total kolom PD**: 71 data + 5 audit. **Total kolom ZB**: 74 data + 5 audit.

---

## 6. API Endpoints (Ringkas)

> Detail lengkap di `docs/agent_docs/api_contracts.md`.

| Method | Path | Deskripsi | Auth (Role) |
|--------|------|-----------|-------------|
| POST | `/api/auth/[...nextauth]` | Login / session (NextAuth) | Public |
| POST | `/api/pd` | Bulk create PD rows | ADMIN, OPERATOR |
| GET | `/api/pd` | List PD (filter, sort, pagination) | Semua role |
| PUT | `/api/pd/[id]` | Update 1 row PD | ADMIN |
| DELETE | `/api/pd/[id]` | Soft delete PD | ADMIN |
| POST | `/api/zb` | Bulk create ZB rows | ADMIN, OPERATOR |
| GET | `/api/zb` | List ZB | Semua role |
| PUT | `/api/zb/[id]` | Update 1 row ZB | ADMIN |
| DELETE | `/api/zb/[id]` | Soft delete ZB | ADMIN |
| GET | `/api/dashboard` | KPI + chart data | Semua role |
| POST | `/api/export` | Generate Excel/CSV/PDF | ADMIN, OPERATOR |
| POST | `/api/users` | Tambah user (P1) | ADMIN |

---

## 7. KPI & Metrik Sukses

| Metrik | Target V1 | Cara Ukur |
|--------|-----------|-----------|
| Waktu input 50 baris vs Excel manual | turun ≥ **70%** (target ≤ 3 menit) | Time-tracking 5 operator selama 2 minggu |
| Akurasi data input (tanpa typo) | ≥ **99%** | Audit sampling 100 baris/minggu vs sumber asli |
| Uptime localhost | ≥ **99%** jam kerja | Health-check script |
| Adopsi operator (rasio pakai vs Excel) | ≥ **90%** dalam 4 minggu | Jumlah baris masuk via webapp / total |
| Response time API list (5k rows) p95 | < **800ms** | Logging server |
| Export 1k row Excel | < **3 detik** | Manual timing |
| % grade A dashboard match Excel laporan | selisih ≤ **0.1%** | Cross-check 4 minggu pertama |

---

## 8. Out of Scope V1

- Audit log per field (siapa ubah field apa).
- Notifikasi email harian.
- Integrasi langsung dengan mesin produksi / IoT.
- Multi-tenant / multi-pabrik.
- Mobile app native.
- Import dari file `.xlsx` upload (V1 hanya paste TSV).
- Backup otomatis ke cloud (manual `pg_dump` cukup untuk MVP).
- Forgot password / reset password flow (admin reset manual via Prisma Studio).
- Real-time websocket update dashboard.
- Internationalization (i18n) — V1 hanya Bahasa Indonesia hardcoded.

---

## 9. Risiko & Mitigasi

| # | Risiko | Dampak | Probabilitas | Mitigasi |
|---|--------|--------|--------------|----------|
| R-1 | Paste Excel dengan kolom kurang/lebih → bulk insert gagal sebagian | Data tidak konsisten | Tinggi | Validasi jumlah kolom di parser + warning sebelum submit + transaction rollback semua-atau-tidak |
| R-2 | DataTable 71/74 kolom × 50 row lambat di browser | UX buruk | Sedang | Virtual scroll (react-window) + column visibility default 12 kolom + pagination server-side |
| R-3 | Password admin bocor (seed `admin123`) | Akses tidak sah | Tinggi | Wajib ganti password saat login pertama (P1); README memberi peringatan |
| R-4 | `Decimal` Prisma di-serialize ke string oleh JSON → chart break | Bug visual | Sedang | Helper `toNumber()` di lib/utils saat fetching ke client |
| R-5 | Konflik nama kolom `order` (SQL reserved) | Migration error | Sedang | `@@map` ke `order_no` jika perlu, atau quote identifier eksplisit |
| R-6 | Operator hapus baris penting tanpa konfirmasi | Data loss | Rendah (soft delete) | Soft delete + konfirmasi modal + restore via Prisma Studio admin |
| R-7 | Browser cache lokal lama setelah deploy baru | User lihat versi lama | Rendah | Next.js fingerprinted assets default; hint user hard refresh |

---

## 10. Pertanyaan Terbuka (Open Questions)

1. **Format `tanggal` input** — Excel sering memberi format `dd/mm/yyyy` atau serial number. Apakah parser perlu support keduanya? **Default: hanya ISO `YYYY-MM-DD` dengan dokumentasi format wajib.**
2. **Multi-shift / kode operator** — perlu tambah field `shift` (P/S/M) di tabel? **Saat ini tidak; bisa derive dari `created_at` time-window di V2.**
3. **Decimal precision** — apakah 14,2 cukup, atau perlu 16,4 untuk persentase? **Pakai 14,2 untuk nilai (pcs/yard/jumlah/gr) dan 5,2 untuk persen (0.00–100.00).**
4. **Permission OPERATOR edit miliknya sendiri** — apakah operator boleh edit dalam window 1 jam setelah submit (typo correction)? **V1: tidak. Semua edit lewat admin. Bisa di-revisit.**
5. **Export PDF kolom mana saja** — full 71/74 kolom (multi-page) atau hanya kolom visible? **V1: hanya kolom visible (max ~12).** 
6. **Locale angka di dashboard** — pakai pemisah ribuan `1.234,56` (ID) atau `1,234.56` (US)? **Pakai ID (`toLocaleString('id-ID')`).**
7. **Backup DB** — siapa eksekusi `pg_dump`? **Admin sistem; bukan tanggung jawab app V1.**
