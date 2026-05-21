# Features Spec — TextileFlow

Dokumen ini memberi detail step-by-step alur, AC, edge case, dan catatan UI/UX untuk setiap fitur. Gunakan sebagai sumber kebenaran saat implementasi. Untuk konteks bisnis & prioritas, baca `SPEC.md`.

Estimasi kompleksitas: **S** (≤ 0.5 hari), **M** (1-2 hari), **L** (3-5 hari), **XL** (> 5 hari).

---

## F-01 Input Data (Paste Excel) — Kompleksitas: **L**

### User Flow Step-by-Step

1. User login sebagai ADMIN atau OPERATOR.
2. Buka menu sidebar **"Input Data"** → route `/input`.
3. Halaman menampilkan tab switcher di atas: **[ PD ] [ ZB ]** (default: PD).
4. Di tengah halaman ada textarea besar (`<textarea>` 80 char × 12 row) berlabel **"Paste data dari Excel di sini"**.
5. User membuka Excel, select range data (tanpa baris header), `Ctrl+C`, lalu paste ke textarea.
6. User klik tombol primary **"Parse Data"**.
7. Sistem:
   - Split `\r\n` / `\n` untuk baris, `\t` untuk kolom.
   - Hitung jumlah kolom baris pertama:
     - **71 kolom** → otomatis pilih tab PD, tampilkan badge hijau "Terdeteksi: PD (71 kolom)".
     - **74 kolom** → otomatis pilih tab ZB, tampilkan badge hijau "Terdeteksi: ZB (74 kolom)".
     - lainnya → tampilkan warning kuning "Jumlah kolom (X) tidak cocok dengan PD (71) maupun ZB (74). Pilih tabel manual."
8. Muncul tabel preview di bawah (`<DataTable>` mode editable) dengan header sesuai schema kolom.
9. Tiap cell adalah `<input>` inline. User boleh edit langsung.
10. Cell yang gagal validasi tipe (mis. tipe numeric tapi isi "abc") diberi:
    - Border kuning 2px
    - Ikon warning kecil pojok kanan atas
    - Tooltip on hover: "Tidak valid sebagai angka"
    - **Validasi tipe tidak blocking submit** — user tetap bisa submit, server akan tolak bila kritikal.
11. Tombol **"Submit All (N baris)"** di kanan atas tabel preview.
12. User klik → loading state di tombol; POST `/api/pd` body `{ rows: [...] }`.
13. Jika sukses:
    - Toast hijau "Berhasil simpan N baris ke tabel PD".
    - Setelah 1 detik, `router.push('/preview?table=pd')`.
14. Jika error server (400/500):
    - Toast merah dengan pesan error spesifik.
    - State preview tetap utuh, user bisa edit & coba lagi.
15. Tombol sekunder **"Bersihkan"** untuk clear textarea + preview.

### Acceptance Criteria

- [ ] Paste 50 row × 71 kolom selesai di-parse < 500ms (diukur dengan `performance.now()`).
- [ ] Auto-detect PD (71 kolom) vs ZB (74 kolom) akurat 100% untuk input jumlah kolom valid.
- [ ] Cell preview bisa di-edit, value masuk ke state lokal.
- [ ] Cell yang gagal tipe diberi indikator visual tanpa memblokir submit.
- [ ] Submit 100 baris selesai < 2 detik end-to-end (jaringan localhost).
- [ ] Toast sukses muncul dengan jumlah baris yang tersimpan.
- [ ] Redirect ke `/preview` setelah submit sukses.
- [ ] Jika network gagal: toast merah + preview tetap utuh.
- [ ] VIEWER yang akses `/input` → redirect ke `/` dengan toast "Anda tidak punya akses".

### Edge Cases

| Skenario | Ekspektasi |
|----------|-----------|
| Textarea kosong, klik Parse | Toast warning "Tidak ada data untuk di-parse" |
| Hanya 1 baris pasted | Tetap di-parse jadi 1 row preview |
| Baris terakhir punya newline trailing | Diabaikan (jangan jadi row kosong) |
| Kolom mengandung `\t` di dalam value | Tidak didukung V1; dokumentasikan di tooltip |
| Paste dari Google Sheets (HTML format) | Browser biasanya tetap kirim plain text TSV, OK |
| Excel format tanggal `dd/mm/yyyy` | Tetap accept di preview; server akan reject jika tidak ISO → tampilkan warning di cell |
| 1000+ row paste | Preview render virtualized (react-window); parser tetap < 1s |
| Submit gagal di tengah transaksi | Transaction rollback; toast "Gagal simpan, tidak ada baris yang masuk" |
| Network timeout | Tombol Submit aktif lagi setelah 30 detik, toast merah |
| User klik Submit 2x cepat | Tombol disabled selama loading |
| Browser refresh setelah paste belum submit | Preview hilang (acceptable V1; warning saat beforeunload optional) |

### Catatan UI/UX

- Textarea pakai `font-mono` agar kolom rapi visual.
- Tab switcher: pill style, active = `bg-blue-600 text-white`, inactive = `bg-gray-100 text-gray-700`.
- Tabel preview: header sticky atas, max-height `60vh`, scroll vertikal + horizontal.
- Cell focus: outline biru 2px.
- Tombol Submit: `bg-emerald-600 hover:bg-emerald-700`, disabled = `bg-gray-300`.
- Toast position: top-right, auto-dismiss 4 detik (sukses) / 8 detik (error).

---

## F-02 Preview Data — Kompleksitas: **L**

### User Flow Step-by-Step

1. User akses `/preview` (default `?table=pd`).
2. Tab switcher PD / ZB di atas tabel.
3. FilterBar di atas tabel berisi:
   - Date range picker: **Tanggal mulai** & **Tanggal akhir**.
   - Input text: **Buyer**, **Kode**, **Corak** (placeholder "ketik untuk filter…").
   - Tombol **"Terapkan"** untuk submit filter (atau debounce 400ms saat user mengetik).
   - Tombol **"Reset"** untuk clear semua filter.
4. Toolbar kanan: dropdown **"Kolom"** (column visibility) + **`<ExportButton>`**.
5. Tabel render 50 row per page.
6. Klik header kolom → sort asc → klik lagi → desc → klik lagi → reset. Indikator panah `▲ / ▼`.
7. Pagination footer: `« Prev | 1 2 3 ... 10 | Next »` + input "Jump to page".
8. Kolom **Action** (sticky kanan) hanya muncul untuk ADMIN:
   - Ikon ✏️ → buka `<Modal>` `<DataForm>` (pre-filled). Submit → PUT `/api/pd/[id]`.
   - Ikon 🗑️ → konfirmasi modal "Yakin hapus baris ini?" → DELETE `/api/pd/[id]`.
9. Setelah edit / delete, refetch data current page.

### Acceptance Criteria

- [ ] Filter date range 30 hari (5.000 row di DB) → response < 800ms p95.
- [ ] Hanya 50 row dikirim per request (verified via Network tab).
- [ ] Klik header `tanggal` 1× → urut DESC, 2× → ASC, 3× → tanpa sort.
- [ ] Column visibility tersimpan di `localStorage` per tabel.
- [ ] Tombol Delete & Edit tidak dirender untuk OPERATOR/VIEWER.
- [ ] Operator yang call DELETE secara langsung → HTTP 403.
- [ ] Soft delete: row hilang dari listing default, masih ada di DB `deleted_at != null`.
- [ ] Modal edit menampilkan semua field; submit hanya kirim field yang berubah (diff).
- [ ] Reset filter mengosongkan semua input dan refetch dari halaman 1.

### Edge Cases

| Skenario | Ekspektasi |
|----------|-----------|
| Filter tanpa data match | Tabel kosong + empty state "Tidak ada data sesuai filter" |
| Date range invalid (mulai > akhir) | Toast warning, filter tidak diterapkan |
| User edit row di tab/window lain → row di sini stale | Saat submit edit, server return 409 jika `updated_at` mismatch (optimistic locking) — opsional V1 |
| Delete row terakhir di page 5 → tampil kosong | Auto fetch page 4 atau page 1 |
| Klik sort sangat cepat 5x | Debounce 200ms; hanya request terakhir di-handle |
| Buyer berisi karakter `%` `_` (SQL LIKE wildcard) | Prisma `contains` auto-escape; aman |
| Tab visibility kolom user reset (clear localStorage) | Fallback ke default 12 kolom |
| User akses `/preview?table=invalid` | Redirect ke `/preview?table=pd` |
| Network gagal saat fetch | Banner merah "Gagal memuat data, coba lagi" + tombol Retry |

### Catatan UI/UX

- Color coding kolom grade:
  - `grade_a_pct` ≥ 90% → cell background `bg-emerald-50`.
  - 70–89% → `bg-yellow-50`.
  - <70% → `bg-red-50`.
- Action icons: hover background `bg-gray-100`, focus outline jelas (a11y).
- Delete modal: heading merah "Hapus baris?", body deskriptif, tombol primary `bg-red-600` "Ya, hapus".
- Modal edit: 2 column form, label kiri, input kanan; tombol Simpan + Batal di footer.
- Loading state: skeleton row (5 rows abu-abu).
- Filter sticky di atas saat scroll panjang.

---

## F-03 Export Multi-Format — Kompleksitas: **M**

### User Flow Step-by-Step

1. User di `/preview` dengan filter aktif.
2. Klik tombol **"Export"** di toolbar → dropdown muncul: **Excel (.xlsx)** / **CSV (.csv)** / **PDF (.pdf)**.
3. User klik salah satu → tombol loading spinner.
4. Client POST `/api/export` dengan body `{ table, format, filter, visibleColumns }`.
5. Server:
   - Cek RBAC (ADMIN/OPERATOR).
   - Query Prisma sesuai filter (TANPA pagination, atau iterate dengan cursor untuk dataset besar).
   - Generate file di memory.
   - Return blob dengan header `Content-Type` & `Content-Disposition: attachment; filename="..."`.
6. Browser auto-download.

### Acceptance Criteria

- [ ] Export 1.000 row Excel < 3 detik.
- [ ] Export 1.000 row CSV < 1 detik.
- [ ] Export 1.000 row PDF < 5 detik.
- [ ] File Excel valid di Microsoft Excel + LibreOffice Calc.
- [ ] CSV memakai delimiter `,` + quoted string sesuai RFC 4180.
- [ ] PDF landscape A4, footer "Halaman X dari Y" + "Generated: <ISO timestamp>".
- [ ] Nama file mengikuti pola `[tabel]_[from-to]_[timestamp].[ext]`.
- [ ] Tanpa date filter → bagian range = `all`.
- [ ] VIEWER memanggil endpoint → HTTP 403.
- [ ] Hanya kolom yang `visible` di preview yang masuk ke PDF.
- [ ] Excel & CSV memuat **semua** kolom (71 untuk PD, 74 untuk ZB) terlepas dari visible setting.

### Edge Cases

| Skenario | Ekspektasi |
|----------|-----------|
| 0 row hasil filter | Tetap generate file dengan header saja + toast "Tidak ada data, file kosong di-generate" |
| 50.000 row export | Tetap jalan tapi server stream / chunk; warning di UI "Memproses, mohon tunggu" |
| Karakter unicode di buyer (mis. tanda kutip) | Excel & CSV escape sesuai standar |
| Filter date range > 1 tahun | Tetap diizinkan; server log info |
| Browser block download (popup blocker) | Beri instruction toast "Aktifkan download otomatis di setting browser" |
| Mid-download network putus | Browser handle; tombol kembali enable |
| Decimal yang besar (mis. 99999999.99) | Format Excel `#,##0.00` tetap presisi |
| PDF dengan banyak kolom visible (>15) | Auto kecilkan font ke 6pt; warning jika tetap overflow |

### Catatan UI/UX

- Tombol Export style: outline `border-gray-300`, hover `bg-gray-50`.
- Dropdown muncul di bawah dengan animasi fade 150ms.
- Loading: spinner kecil di tombol + label "Mempersiapkan…".
- Setelah selesai: toast hijau "Berhasil export N baris ke <filename>".

---

## F-04 Dashboard Analitik — Kompleksitas: **L**

### User Flow Step-by-Step

1. User akses `/` (root).
2. Header dashboard: **"Dashboard Produksi"**.
3. Filter bar atas: radio button periode `[Today] [7 hari] [30 hari] [Custom ▼]` + radio tabel `[All] [PD] [ZB]`.
4. 4 KPI card berjajar:
   - **Total produksi hari ini** — angka besar + label "yard".
   - **Total bulan ini** — angka + delta dibanding bulan lalu (panah ▲/▼).
   - **Top buyer bulan ini** — nama buyer + total yard.
   - **% Grade A bulan ini** — persentase + warna (≥90% hijau, 70-89% kuning, <70% merah).
5. Line chart **"Produksi 30 Hari Terakhir"** — sumbu X tanggal, sumbu Y yard.
6. Bar chart **"Produksi per Periode"** — toggle Mingguan/Bulanan.
7. Pie chart **"Komposisi Grade Bulan Ini"** — slice A / B (weaving + persiapan) / C.
8. Ubah filter periode → semua komponen re-fetch (loading skeleton 800ms).

### Acceptance Criteria

- [ ] Endpoint `/api/dashboard?period=30d&table=all` < 1 detik untuk 10.000 row.
- [ ] 4 KPI card menampilkan angka dengan format `id-ID` (`1.234,56`).
- [ ] Line chart 30 titik data, tooltip menampilkan `DD MMM YYYY` + nilai.
- [ ] Bar chart toggle Mingguan/Bulanan langsung re-render tanpa fetch ulang (data dikirim sekaligus dari API).
- [ ] Pie chart label persen 1 desimal.
- [ ] Empty state: KPI "—", chart "Tidak ada data untuk periode ini".
- [ ] Ganti filter periode → loading skeleton muncul, tidak ada layout shift.
- [ ] Dashboard accessible oleh semua role login.

### Edge Cases

| Skenario | Ekspektasi |
|----------|-----------|
| Data hari ini belum masuk | KPI "Total hari ini" tampil "0" + hint "Belum ada data hari ini" |
| Tidak ada data bulan lalu (data baru 1 minggu) | Delta dibanding bulan lalu disembunyikan + label "Data referensi belum cukup" |
| 1 buyer mendominasi 99% | Pie chart tetap dirender, label tidak tumpang tindih (use legend) |
| Custom range > 1 tahun | Line chart sample down (group per minggu kalau >90 hari) |
| Filter table=PD only | Pie chart hanya breakdown PD; legend menjelaskan |
| Database down | Page menampilkan banner merah "Gagal memuat dashboard, refresh halaman" |
| Decimal serialize string | Convert ke number di server sebelum return |

### Catatan UI/UX

- KPI card style: `rounded-xl bg-white shadow-sm p-6`.
- Warna chart: blue (primary), emerald (Grade A), amber (Grade B), red (Grade C).
- Recharts `<ResponsiveContainer width="100%" height={300}>`.
- Skeleton loading: 4 card abu + 3 chart abu shimmer animation.

---

## F-05 Autentikasi & RBAC — Kompleksitas: **M**

### User Flow Step-by-Step

1. User belum login → akses route protected → redirect ke `/login?callbackUrl=...`.
2. `/login` menampilkan card center: logo + form email + password + tombol "Masuk".
3. Submit form → `signIn('credentials', { email, password })`.
4. Server `authorize()` → cari user → bcrypt.compare → return user atau null.
5. Sukses → JWT issued → cookie set → redirect ke `callbackUrl` atau `/`.
6. Gagal → tampil error "Email atau password salah" (generic untuk security).
7. Header (di `(protected)/layout.tsx`) menampilkan nama + dropdown user → tombol "Keluar" → `signOut()` → redirect ke `/login`.

### Acceptance Criteria

- [ ] Akses `/preview` tanpa session → 302 ke `/login?callbackUrl=/preview`.
- [ ] Login kredensial salah → error generic.
- [ ] Login sukses → redirect ke `callbackUrl` atau `/`.
- [ ] Session JWT memuat `id`, `email`, `name`, `role` (typed).
- [ ] OPERATOR call DELETE → HTTP 403 body `{ error: "Forbidden" }`.
- [ ] VIEWER call POST → HTTP 403.
- [ ] Logout invalidate session, semua route protected redirect ke `/login`.
- [ ] Seed script membuat admin `admin@textileflow.local` pwd `admin123`.
- [ ] Password disimpan sebagai hash bcrypt cost 10 (verified via DB inspection).
- [ ] Session expire 7 hari (config).

### Edge Cases

| Skenario | Ekspektasi |
|----------|-----------|
| Email belum terdaftar | Error generic "Email atau password salah" |
| User di-delete saat session masih aktif | Middleware fetch user setiap request? V1: skip, JWT tetap valid sampai expire. Risiko diterima |
| Brute force 100 percobaan/menit | V1: tidak ada rate limit; V2 tambah |
| User reset password lupa | V1: tidak ada flow; admin reset via Prisma Studio (hash manual) |
| Tab/multi-window login | Sama-sama valid; logout di satu tab tidak otomatis logout tab lain (acceptable) |
| Cookie dimatikan browser | Login akan terus redirect; tampilkan banner "Aktifkan cookie untuk login" |

### Catatan UI/UX

- Halaman login centered card max-w-md, latar `bg-gradient-to-br from-slate-50 to-slate-200`.
- Input email/password border-gray-300 + focus ring-blue-500.
- Tombol "Masuk" full width primary.
- Loading state: spinner di tombol.
- Header user dropdown: avatar bulat dengan inisial nama + dropdown menu.

---

## F-06 Register User UI (Admin) — Kompleksitas: **S/M** (P1)

### User Flow Step-by-Step

1. ADMIN akses `/admin/users`.
2. List user dengan kolom: nama, email, role, created_at.
3. Tombol **"+ Tambah user"** → modal form: name, email, password, role (select).
4. Submit → POST `/api/users` → hash + create → toast sukses + refresh list.

### Acceptance Criteria

- [ ] Hanya ADMIN bisa akses (lainnya 403 / redirect).
- [ ] Email duplikat → error 409 "Email sudah terdaftar".
- [ ] Password ≥ 8 karakter.
- [ ] Role wajib salah satu dari ADMIN/OPERATOR/VIEWER.

### Edge Cases

- Email case-insensitive (simpan lower-case).
- Tidak bisa demote diri sendiri (admin terakhir).

### Catatan UI/UX

- Modal generic `<DataForm>`.
- Password input `type="password"` + tombol show/hide.
- Konfirmasi "Password tidak dapat dilihat lagi setelah disimpan".
