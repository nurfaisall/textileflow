# API Contracts — TextileFlow

> Base URL: `http://localhost:3000/api`
> Format: JSON
> Auth: JWT session cookie (NextAuth). Endpoint tertentu juga butuh role check di server.
> Tanggal: ISO 8601 (`YYYY-MM-DD` atau full ISO).
> Decimal: dikirim sebagai `number` (server convert dari Prisma `Decimal`).

## Konvensi Umum

### Response sukses
```json
{ "ok": true, "data": { ... } }
```
atau langsung object data tergantung endpoint (dispesifikasi di bawah).

### Response error
```json
{ "error": "Pesan error", "details": { /* opsional, biasanya issues Zod */ } }
```

### Status code

| Code | Arti |
|------|------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request (validasi Zod gagal) |
| 401 | Unauthorized (tidak login) |
| 403 | Forbidden (role tidak cukup) |
| 404 | Not Found |
| 409 | Conflict (mis. email duplikat) |
| 422 | Unprocessable (mis. row data ambigu) |
| 500 | Internal Server Error |

---

## 1. POST `/api/auth/[...nextauth]`

Handled by NextAuth. Dipakai untuk `signIn('credentials', ...)`. Tidak perlu di-implement manual selain config di `src/lib/auth.ts`. Skip detail.

---

## 2. POST `/api/pd` — Bulk create PD

- **Auth**: ADMIN | OPERATOR
- **Deskripsi**: Insert banyak baris ke `TableFinalPd` dalam satu transaksi.

### Request body

```json
{
  "rows": [
    {
      "tanggal": "2026-05-19",
      "order": "ORD-001",
      "buyer": "PT Maju Jaya",
      "kode": "K-001",
      "corak": "Polos",
      "d_hash": "D1",
      "cw": "CW1",
      "jumlah": 1000.50,
      "finish": 980.00,
      "susut": 20.50,
      "grade_a_pcs": 50,
      "grade_a_yard": 950.00,
      "grade_a_pct": 96.84,
      "a1_pcs": 10, "a1_yard": 200, "a1_pct": 21.05, "a1_jenis_cacat": null,
      "a2_pcs": 10, "a2_yard": 200, "a2_pct": 21.05, "a2_jenis_cacat": null,
      "a3_pcs": 10, "a3_yard": 200, "a3_pct": 21.05, "a3_jenis_cacat": null,
      "a4_pcs": 10, "a4_yard": 200, "a4_pct": 21.05, "a4_jenis_cacat": null,
      "b_proses_pcs": 0, "b_proses_yard": 0, "b_proses_pct": 0, "b_proses_jenis_cacat": null,
      "grade_b_weaving_pcs": 1, "grade_b_weaving_yard": 15, "grade_b_weaving_pct": 1.50, "grade_b_weaving_jenis_cacat": "noda",
      "grade_b_persiapan_pcs": 0, "grade_b_persiapan_yard": 0, "grade_b_persiapan_pct": 0, "grade_b_persiapan_jenis_cacat": null,
      "grade_c_pcs": 0, "grade_c_yard": 0, "grade_c_pct": 0, "grade_c_jenis_cacat": null,
      "bs_kodi_pcs": 0, "bs_kodi_yard": 0, "bs_kodi_pct": 0, "bs_kodi_jenis_cacat": null,
      "bs_karung_pcs": 0, "bs_karung_yard": 0, "bs_karung_pct": 0, "bs_karung_jenis_cacat": null,
      "bs_sampah_pcs": 0, "bs_sampah_yard": 0, "bs_sampah_pct": 0, "bs_sampah_jenis_cacat": null,
      "sample_yard": 5, "sample_keterangan": "REF-A",
      "relax_mc": "MC-01", "relax_gr": 100, "relax_nama": "Operator A",
      "heat_sett_mc": null, "heat_sett_gr": null, "heat_sett_nama": null,
      "dyeing_mc": null, "dyeing_gr": null, "dyeing_nama": null,
      "resin_finish_mc": null, "resin_finish_gr": null, "resin_finish_nama": null
    }
  ]
}
```

### Response 201

```json
{ "ok": true, "count": 1 }
```

### Response 400 — Zod validation

```json
{
  "error": "Validation failed",
  "details": {
    "issues": [
      { "path": ["rows", 0, "jumlah"], "message": "Expected number, received string" }
    ]
  }
}
```

### Response 403

```json
{ "error": "Forbidden" }
```

---

## 3. GET `/api/pd` — List PD

- **Auth**: ADMIN | OPERATOR | VIEWER
- **Deskripsi**: List dengan filter, sort, pagination.

### Query params

| Param | Type | Default | Keterangan |
|-------|------|---------|------------|
| `from` | ISO date | none | filter `tanggal >=` |
| `to` | ISO date | none | filter `tanggal <=` |
| `buyer` | string | none | `contains` insensitive |
| `kode` | string | none | `contains` insensitive |
| `corak` | string | none | `contains` insensitive |
| `sortBy` | string | `tanggal` | nama kolom |
| `sortDir` | `asc` \| `desc` | `desc` | |
| `page` | int | 1 | |
| `limit` | int | 50 | max 200 |

### Contoh request

```
GET /api/pd?from=2026-05-01&to=2026-05-19&buyer=Maju&page=1&limit=50
```

### Response 200

```json
{
  "rows": [
    {
      "id": 1,
      "tanggal": "2026-05-19T00:00:00.000Z",
      "order": "ORD-001",
      "buyer": "PT Maju Jaya",
      "...": "semua 71 field data PD (lihat schema TableFinalPd di SPEC.md)",
      "created_by": "ckxxx",
      "created_at": "2026-05-19T03:14:00.000Z",
      "updated_at": "2026-05-19T03:14:00.000Z",
      "deleted_at": null
    }
  ],
  "total": 1234,
  "page": 1,
  "limit": 50
}
```

### Response 400

```json
{ "error": "Invalid query", "details": { "issues": [...] } }
```

---

## 4. PUT `/api/pd/[id]` — Update PD

- **Auth**: ADMIN only

### Request body (partial)

```json
{ "buyer": "PT Maju Jaya Sentosa", "jumlah": 1050.00 }
```

### Response 200

```json
{ "ok": true, "row": { "id": 1, "...": "row terbaru" } }
```

### Response 404

```json
{ "error": "Not Found" }
```

### Response 403 (operator/viewer)

```json
{ "error": "Forbidden" }
```

---

## 5. DELETE `/api/pd/[id]` — Soft delete PD

- **Auth**: ADMIN only

### Response 200

```json
{ "ok": true, "id": 1 }
```

Server set `deleted_at = now()`. Row tidak akan muncul lagi di GET default.

### Response 404

```json
{ "error": "Not Found" }
```

---

## 6. POST `/api/zb`, GET `/api/zb`, PUT `/api/zb/[id]`, DELETE `/api/zb/[id]`

Identik dengan PD kecuali:
- Field `order` digantikan `join`.
- Field finishing `resin_finish_mc/gr/nama` DIHAPUS (3 field).
- Field finishing `step1_mc/gr/nama` & `step2_mc/gr/nama` DITAMBAH (6 field).
- Total **74 field data** + 5 field audit (vs PD: 71 + 5).

### Contoh request body POST `/api/zb` (potongan field yang beda dari PD)

```json
{
  "rows": [
    {
      "tanggal": "2026-05-19",
      "join": "JN-001",
      "buyer": "PT Maju Jaya",
      "kode": "K-001",
      "...": "field grade A/B/C/BS, sample identik dengan PD",
      "sample_keterangan": "REF-A",
      "relax_mc": "MC-01", "relax_gr": 100, "relax_nama": "Operator A",
      "heat_sett_mc": null, "heat_sett_gr": null, "heat_sett_nama": null,
      "dyeing_mc": null, "dyeing_gr": null, "dyeing_nama": null,
      "step1_mc": "MC-S1", "step1_gr": 80, "step1_nama": "Operator B",
      "step2_mc": null, "step2_gr": null, "step2_nama": null
    }
  ]
}
```

Gunakan schema Zod `tableFinalZbInputSchema` di `src/lib/schemas/table_final_zb.ts`.

---

## 7. GET `/api/dashboard` — KPI + chart data

- **Auth**: ADMIN | OPERATOR | VIEWER

### Query params

| Param | Type | Default | Keterangan |
|-------|------|---------|------------|
| `period` | `today` \| `7d` \| `30d` \| `custom` | `30d` | |
| `from` | ISO date | required jika `period=custom` | |
| `to` | ISO date | required jika `period=custom` | |
| `table` | `all` \| `pd` \| `zb` | `all` | |

### Contoh request

```
GET /api/dashboard?period=30d&table=all
```

### Response 200

```json
{
  "kpi": {
    "total_today": 1234.50,
    "total_month": 45678.90,
    "total_month_prev": 42000.00,
    "delta_month_pct": 8.76,
    "top_buyer": { "name": "PT Maju Jaya", "total": 12000.00 },
    "grade_a_pct_month": 87.5
  },
  "line": {
    "label": "Produksi 30 Hari Terakhir",
    "points": [
      { "date": "2026-04-20", "value": 1000.5 },
      { "date": "2026-04-21", "value": 1200.0 }
    ]
  },
  "bar": {
    "weekly": [
      { "label": "W18", "value": 7000 },
      { "label": "W19", "value": 8200 }
    ],
    "monthly": [
      { "label": "2026-03", "value": 30000 },
      { "label": "2026-04", "value": 42000 }
    ]
  },
  "pie": [
    { "name": "Grade A", "value": 38000 },
    { "name": "Grade B", "value": 4500 },
    { "name": "Grade C", "value": 800 }
  ]
}
```

### Response 400

```json
{ "error": "Period custom requires from & to" }
```

---

## 8. POST `/api/export` — Generate file Excel/CSV/PDF

- **Auth**: ADMIN | OPERATOR

### Request body

```json
{
  "table": "pd",
  "format": "xlsx",
  "filter": {
    "from": "2026-05-01",
    "to": "2026-05-19",
    "buyer": "Maju"
  },
  "visibleColumns": ["tanggal", "order", "buyer", "kode", "jumlah", "grade_a_pct"]
}
```

- `table`: `"pd"` | `"zb"`
- `format`: `"xlsx"` | `"csv"` | `"pdf"`
- `filter`: object sama dengan query param GET `/api/pd`
- `visibleColumns`: array kolom (hanya berlaku untuk PDF; Excel & CSV selalu full)

### Response 200

- Binary blob.
- Header:
  - `Content-Type`: 
    - xlsx → `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
    - csv → `text/csv; charset=utf-8`
    - pdf → `application/pdf`
  - `Content-Disposition: attachment; filename="pd_20260501-20260519_20260519143205.xlsx"`

### Response 403

```json
{ "error": "Forbidden" }
```

### Response 500

```json
{ "error": "Gagal generate file", "details": "<error message>" }
```

---

## 9. POST `/api/users` — Tambah user (P1)

- **Auth**: ADMIN only

### Request body

```json
{
  "name": "Operator Shift Pagi",
  "email": "operator.pagi@textileflow.local",
  "password": "rahasia12345",
  "role": "OPERATOR"
}
```

### Response 201

```json
{
  "ok": true,
  "user": {
    "id": "ckxxx",
    "name": "Operator Shift Pagi",
    "email": "operator.pagi@textileflow.local",
    "role": "OPERATOR",
    "created_at": "2026-05-19T03:14:00.000Z"
  }
}
```

> Catatan: `password_hash` JANGAN dikembalikan.

### Response 409

```json
{ "error": "Email sudah terdaftar" }
```

### Response 400

```json
{
  "error": "Validation failed",
  "details": { "issues": [{ "path": ["password"], "message": "String must contain at least 8 character(s)" }] }
}
```

---

## 10. Contoh Error Umum

### Tidak login (401)

```json
{ "error": "Unauthorized" }
```

### Body bukan JSON

```json
{ "error": "Invalid JSON body" }
```

### Internal error

```json
{ "error": "Internal server error" }
```

Server log full stacktrace, tapi response ke client TIDAK boleh expose internal detail di production.
