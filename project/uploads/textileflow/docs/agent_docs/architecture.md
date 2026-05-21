# Architecture — TextileFlow

## 1. Overview

TextileFlow adalah aplikasi **monolithic Next.js 15 (App Router)** yang berjalan di satu mesin lokal. Tidak ada microservices, tidak ada queue. Database PostgreSQL dijalankan di host yang sama (atau VM intranet). Single-page-app feel diberikan oleh React Server Components + Client Components hybrid.

```
[Browser]
   |  HTTP/HTTPS (localhost:3000)
   v
[Next.js 15 App Router]
   |--- Middleware (auth + RBAC)
   |--- Server Components (RSC) — render awal
   |--- Client Components — interaktif (DataTable, PasteImporter, Chart)
   |--- Route Handlers /api/* — JSON API
   v
[Prisma Client] -- TCP 5432 --> [PostgreSQL 15]
```

---

## 2. Alur Data Utama

### 2.1 Alur "Paste Excel → Simpan"

```
User
  | 1. paste TSV ke textarea (/input)
  v
PasteImporter (client)
  | 2. parse TSV → 2D array
  | 3. deteksi PD/ZB via column count (75 vs 76)
  | 4. tampilkan preview editable
  | 5. user klik "Submit All"
  v
fetch POST /api/pd  (atau /api/zb)
  | body: { rows: [...] }
  v
Route Handler /api/pd/route.ts
  | 6. auth() — ambil session
  | 7. RBAC check (ADMIN | OPERATOR) — else 403
  | 8. Zod validate payload
  | 9. prisma.$transaction([
  |       prisma.tableFinalPd.createMany({ data })
  |    ])
  | 10. return { ok: true, count: N }
  v
PasteImporter
  | 11. toast sukses + router.push('/preview?table=pd')
```

### 2.2 Alur "Lihat Preview"

```
User -> /preview?table=pd&from=2026-05-01&to=2026-05-19&page=1
  v
page.tsx (Server Component)
  | 1. ambil session via auth()
  | 2. pass searchParams ke DataTable client
  v
DataTable (client) -- fetch GET /api/pd?from=...&to=...&page=1
  v
Route Handler /api/pd/route.ts (GET)
  | 3. Zod parse query
  | 4. prisma.tableFinalPd.findMany({
  |       where: { deleted_at: null, tanggal: { gte, lte }, buyer: { contains } },
  |       orderBy: { [sortBy]: sortDir },
  |       skip: (page-1)*50, take: 50
  |    })
  | 5. prisma.tableFinalPd.count(...) untuk total
  | 6. convert Decimal -> number
  | 7. return { rows, total, page, limit }
  v
DataTable render 50 row, footer pagination
```

### 2.3 Alur Dashboard

```
/ (page.tsx, RSC)
  v
fetch GET /api/dashboard?period=30d&table=all
  v
Route Handler
  | 1. aggregate via prisma.$queryRaw (lebih cepat dari groupBy untuk multi-agg)
  | 2. hitung KPI: total hari ini, total bulan, top buyer, %grade A
  | 3. data line chart (30 hari), bar (12 minggu/bulan), pie (A/B/C)
  | 4. return { kpi, line, bar, pie }
  v
Dashboard render Recharts (client component)
```

### 2.4 Alur Export

```
User klik Export Excel di /preview
  v
ExportButton (client) -- fetch POST /api/export
  | body: { table:'pd', format:'xlsx', filter:{...}, visibleColumns:[...] }
  v
Route Handler /api/export
  | 1. RBAC (ADMIN | OPERATOR) - else 403
  | 2. ambil semua row sesuai filter (no pagination)
  | 3. switch(format):
  |    - xlsx -> SheetJS workbook -> Buffer
  |    - csv  -> papaparse string
  |    - pdf  -> jsPDF landscape + autotable
  | 4. return NextResponse(blob, { headers: Content-Disposition })
  v
Browser auto-download file
```

---

## 3. Komponen Sistem

### 3.1 Next.js 15 App Router
- **Server Components** menjadi default untuk halaman; mengambil session + data initial.
- **Client Components** ditandai `"use client"` untuk komponen interaktif (`DataTable`, `PasteImporter`, charts).
- **Route Handlers** di `src/app/api/*/route.ts` menjadi JSON API.
- **Middleware** (`src/middleware.ts`) — proteksi route, redirect non-auth ke `/login`.

### 3.2 Prisma ORM
- File: `prisma/schema.prisma`.
- Generate via `npx prisma generate`. Migrasi via `npx prisma migrate dev`.
- Single Prisma client singleton di `src/lib/prisma.ts` untuk hindari connection leak di dev hot-reload:

```ts
// src/lib/prisma.ts
import { PrismaClient } from "@prisma/client";
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

### 3.3 PostgreSQL
- Versi 15+.
- Database name disarankan `textileflow_dev`.
- Tipe `DECIMAL(14,2)` untuk nilai produksi, `DECIMAL(8,4)` untuk persentase.
- Index pada kolom filter umum (lihat schema di `SPEC.md`).

### 3.4 NextAuth v5 (Credentials)
- File: `src/lib/auth.ts`.
- Provider: `Credentials` — cek email + bandingkan password dengan `bcrypt.compare`.
- Session strategy: `jwt` — masukkan `id` dan `role` ke token via callback `jwt`.
- Type augmentation di `src/types/next-auth.d.ts`:

```ts
import { DefaultSession } from "next-auth";
declare module "next-auth" {
  interface Session {
    user: { id: string; role: "ADMIN" | "OPERATOR" | "VIEWER" } & DefaultSession["user"];
  }
}
```

### 3.5 Komponen Reusable Base

| Komponen | Tanggung jawab | Driver |
|----------|----------------|--------|
| `DataTable` | render generic tabular data + sort + pagination + col-visibility | props: `columns`, `data`, `total`, `onSort`, `onPageChange` |
| `DataForm` | render form dari schema (field, type, label) | props: `schema`, `initialValues`, `onSubmit` |
| `PasteImporter` | textarea + parser + preview editable + submit | props: `schema`, `endpoint` |
| `FilterBar` | UI filter generic (date range + text inputs) | props: `fields[]`, `value`, `onChange` |
| `ExportButton` | dropdown export | props: `table`, `filter`, `visibleColumns` |
| `Modal`, `Button`, `Input`, `Select`, `Toast` | UI primitives Tailwind murni | minimal API |

### 3.6 Schema-Driven Pattern

`src/lib/schemas/table_final_pd.ts`:

```ts
export const tableFinalPdColumns = [
  { key: 'tanggal', label: 'Tanggal', type: 'date', required: true },
  { key: 'order', label: 'Order', type: 'string', required: true },
  { key: 'buyer', label: 'Buyer', type: 'string', required: true },
  // ... 72 kolom lain
] as const;
```

Komponen `<DataTable>` & `<DataForm>` & `<PasteImporter>` membaca schema ini untuk meta-info (label, tipe, validasi). Menambah tabel baru = tambah file schema baru tanpa rewrite komponen.

---

## 4. Strategi Autentikasi

1. User submit form `/login` → POST credentials ke NextAuth.
2. NextAuth Credentials provider memanggil `authorize()` → fetch user di DB → `bcrypt.compare(plain, hash)` → return user object.
3. JWT callback tambahkan `id` + `role` ke token.
4. Session callback expose `id` + `role` ke `session.user`.
5. Middleware (`src/middleware.ts`) menggunakan `auth()` untuk cek session:

```ts
export const config = {
  matcher: ["/", "/input", "/preview", "/dashboard", "/api/((?!auth).)*"]
};
```

6. Setiap mutating API route mengecek role lagi (defense in depth):

```ts
const session = await auth();
if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
if (session.user.role === "VIEWER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
```

---

## 5. Strategi Caching

| Layer | Strategi | Catatan |
|-------|----------|---------|
| RSC fetch | `cache: 'no-store'` untuk data dinamis | data produksi berubah real-time |
| Static (CSS, fonts, ikon) | Default Next.js fingerprinted | aman selama bertahun-tahun |
| Client column-visibility | `localStorage` key `textileflow:colvis:<table>` | per browser |
| Dashboard | tidak di-cache di server V1 (data harus up-to-date) | jika perlu, tambah `revalidate = 60` saja |
| Prisma | bawaan node, tidak ada query cache | OK |

---

## 6. Deployment Strategy (MVP Localhost)

### 6.1 Prasyarat host
- Node.js 20 LTS
- PostgreSQL 15
- Git

### 6.2 Setup pertama kali

```bash
# 1. Clone & install
git clone <repo> textileflow
cd textileflow
npm install

# 2. Setup env
cp .env.example .env
# edit .env -> DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL

# 3. Migrate + seed
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed   # buat admin awal

# 4. Run
npm run dev          # dev (HMR)
# atau
npm run build && npm start    # production
```

### 6.3 `.env.example`

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/textileflow_dev?schema=public"
NEXTAUTH_SECRET="<random-32-bytes>"
NEXTAUTH_URL="http://localhost:3000"
```

### 6.4 Future deployment (V2)
- Bisa di-host di VPS dengan Nginx reverse proxy.
- Postgres bisa di-managed (Supabase / Neon) jika multi-user remote.
- Vercel possible jika DB tetap remote.

---

## 7. Keamanan

| Aspek | Mitigasi |
|-------|----------|
| Password storage | `bcrypt` cost 10, hash di `password_hash` |
| Session hijacking | JWT HttpOnly cookie, `NEXTAUTH_SECRET` random |
| SQL Injection | Prisma parameterized query semua. `$queryRaw` hanya pakai `Prisma.sql` tagged template |
| XSS | React escape default, hindari `dangerouslySetInnerHTML` |
| CSRF | NextAuth pakai double-submit token; mutating endpoint hanya menerima JSON + Same-Origin |
| RBAC bypass | Cek role di server, JANGAN andalkan hide UI |
| Data loss | Soft delete untuk PD/ZB, restore via Prisma Studio |
| Brute-force login | Rate limit V2 (V1: warning, monitoring manual) |
| Secret di repo | `.env` di `.gitignore`; `.env.example` di-commit |
| Dependency vuln | `npm audit` rutin |

---

## 8. Skalabilitas & Performance

| Concern | Strategi |
|---------|----------|
| Tabel jutaan row | Index `tanggal`, `buyer`, `kode`, `corak`, `deleted_at` (sudah di schema) |
| Pagination | Server-side, `skip`/`take` Prisma; partial index `WHERE deleted_at IS NULL` jika perlu |
| Dashboard agregasi | Pertimbangkan materialized view bulanan di V2 |
| Render 75 kolom | Default tampil 12 kolom (column visibility), virtualization (react-window) untuk row >200 |
| Decimal serialization | Wrap di helper `serializeRow()` di `lib/utils.ts` — `Number(d.toFixed(2))` |
| Bundle size | Lazy import Recharts hanya di dashboard (`dynamic(() => import(...))`) |

---

## 9. Diagram Direktori Runtime

```
Request
  └── middleware.ts (auth + redirect)
       └── App Router
            ├── (auth)/login/page.tsx                 (public)
            ├── (protected)/layout.tsx                (requires session)
            │     ├── page.tsx                        (Dashboard)
            │     ├── input/page.tsx
            │     └── preview/page.tsx
            └── api/
                  ├── auth/[...nextauth]/route.ts    (NextAuth)
                  ├── pd/route.ts                    (GET, POST)
                  ├── pd/[id]/route.ts               (PUT, DELETE)
                  ├── zb/route.ts
                  ├── zb/[id]/route.ts
                  ├── dashboard/route.ts             (GET)
                  └── export/route.ts                (POST)
```
