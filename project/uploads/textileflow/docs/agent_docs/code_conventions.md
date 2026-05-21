# Code Conventions — TextileFlow

Dokumen ini wajib dibaca sebelum menulis baris pertama kode. Reviewer akan menolak PR yang melanggar konvensi di sini.

---

## 1. TypeScript

### 1.1 Strict mode
- `tsconfig.json` wajib: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitAny": true`.
- DILARANG `any`. Gunakan `unknown` + Zod narrowing. Jika benar-benar perlu, sertakan komentar `// eslint-disable-next-line @typescript-eslint/no-explicit-any -- alasan: ...`.

### 1.2 Type inference vs anotasi
- Variabel lokal: biarkan inferred.
- Fungsi public/exported: anotasi return type eksplisit.
- React component: pakai `type Props = {...}` lalu `export function Foo({...}: Props)`.

### 1.3 Contoh BENAR vs SALAH

**SALAH**
```ts
async function getRows(filter: any) {
  const rows: any = await prisma.tableFinalPd.findMany({ where: filter });
  return rows;
}
```

**BENAR**
```ts
type ListFilter = {
  from?: Date;
  to?: Date;
  buyer?: string;
};

export async function getRows(filter: ListFilter): Promise<TableFinalPd[]> {
  return prisma.tableFinalPd.findMany({
    where: {
      deleted_at: null,
      tanggal: { gte: filter.from, lte: filter.to },
      buyer: filter.buyer ? { contains: filter.buyer, mode: "insensitive" } : undefined,
    },
  });
}
```

---

## 2. Naming Conventions

| Kategori | Konvensi | Contoh |
|----------|----------|--------|
| Variabel & fungsi | `camelCase` | `parseTsvData`, `userName` |
| Komponen React | `PascalCase` | `DataTable`, `PasteImporter` |
| File komponen | `PascalCase.tsx` | `DataTable.tsx` |
| File util / helper | `camelCase.ts` | `tsv-parser.ts` (kebab-case juga OK untuk multi-kata) |
| Hook | `useXxx` | `useDebounce`, `useColumnVisibility` |
| Constant | `SCREAMING_SNAKE_CASE` | `DEFAULT_PAGE_SIZE = 50` |
| Type / Interface | `PascalCase` | `TableFinalPdRow` |
| Enum | `PascalCase` value `SCREAMING_SNAKE_CASE` | `enum Role { ADMIN, OPERATOR, VIEWER }` |
| Kolom DB | `snake_case` | `created_at`, `grade_a_pct` |
| Route file | sesuai App Router (`page.tsx`, `route.ts`) | |

> Catatan: kolom DB pakai `snake_case` agar konsisten dengan SQL convention. Mapping ke camelCase di TypeScript dilakukan dengan `@map` di Prisma jika dibutuhkan. Default: biarkan field Prisma sama dengan kolom DB untuk simplicity.

---

## 3. Struktur File

### 3.1 Aturan ukuran
- Maksimal **400 baris** per file komponen. Jika lebih, split.
- Maksimal **5 export** per file. Helper internal tetap di-private (tidak di-export).

### 3.2 Urutan dalam file komponen

```tsx
"use client";   // jika perlu

// 1. import third-party
import { useState } from "react";
import { z } from "zod";

// 2. import alias project
import { Button } from "@/components/ui/Button";
import { prisma } from "@/lib/prisma";

// 3. types
type Props = { ... };

// 4. constants
const PAGE_SIZE = 50;

// 5. component
export function DataTable({ columns, data }: Props) { ... }

// 6. helper internal (tidak diexport)
function formatHeader(key: string) { ... }
```

### 3.3 Path alias
- Pakai `@/*` untuk `src/*` (config di `tsconfig.json` paths).
- DILARANG `../../../` relative import yang dalam.

---

## 4. Pattern Arsitektur

### 4.1 Service / Repository pattern (ringan)

Untuk akses DB, gunakan helper di `src/lib/services/*` daripada langsung memanggil Prisma di route handler. Memudahkan testing & reuse.

**Contoh:**
```ts
// src/lib/services/pd.ts
import { prisma } from "@/lib/prisma";

export async function listPd(filter: ListFilter) { ... }
export async function createManyPd(rows: PdInput[], userId: string) { ... }
export async function softDeletePd(id: number) {
  return prisma.tableFinalPd.update({
    where: { id },
    data: { deleted_at: new Date() },
  });
}
```

Route handler tipis:
```ts
// src/app/api/pd/route.ts
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = listQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query", details: { issues: parsed.error.issues } }, { status: 400 });
  }

  const { rows, total } = await listPd(parsed.data);
  return NextResponse.json({ rows, total, page: parsed.data.page, limit: parsed.data.limit });
}
```

### 4.2 Schema-driven component

Komponen `DataTable`, `DataForm`, `PasteImporter`, `ExportButton` menerima **schema** sebagai props. Hindari hardcode kolom.

```ts
// src/lib/schemas/types.ts
export type ColumnSchema = {
  key: string;
  label: string;
  type: 'string' | 'number' | 'decimal' | 'date' | 'percent';
  required?: boolean;
  defaultVisible?: boolean;
};
```

### 4.3 Form validation dengan Zod

```ts
// src/lib/schemas/table_final_pd.ts
import { z } from "zod";

export const pdRowSchema = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  order: z.string().min(1),
  buyer: z.string().min(1),
  // ...
  jumlah: z.coerce.number().nonnegative(),
  // ...
});

export type PdRowInput = z.infer<typeof pdRowSchema>;

export const pdBulkSchema = z.object({
  rows: z.array(pdRowSchema).min(1).max(1000),
});
```

---

## 5. Error Handling

### 5.1 API route — pattern wajib

```ts
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.user.role === "VIEWER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

    const parsed = pdBulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: { issues: parsed.error.issues } },
        { status: 400 }
      );
    }

    const result = await createManyPd(parsed.data.rows, session.user.id);
    return NextResponse.json({ ok: true, count: result.count }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/pd]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

### 5.2 Client component

- Selalu tampilkan error ke user via toast / banner.
- Jangan biarkan promise reject tanpa di-handle.
- Loading state wajib (button disabled + spinner).

---

## 6. Tailwind CSS

### 6.1 Aturan
- DILARANG `style={{ ... }}` inline.
- DILARANG arbitrary value `[123px]` jika ada token padanan (`text-base`, `px-4`).
- Gunakan `clsx` / `tailwind-merge` untuk class conditional.
- Token warna dari `tailwind.config.ts`:

```ts
// tailwind.config.ts
extend: {
  colors: {
    primary: { 50: '#eff6ff', 600: '#2563eb', 700: '#1d4ed8' },
    success: { 50: '#ecfdf5', 600: '#059669' },
    warning: { 50: '#fffbeb', 600: '#d97706' },
    danger:  { 50: '#fef2f2', 600: '#dc2626' },
  }
}
```

### 6.2 Contoh

**SALAH**
```tsx
<button style={{ backgroundColor: '#2563eb', padding: '8px 16px' }}>Simpan</button>
```

**BENAR**
```tsx
<button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md">
  Simpan
</button>
```

---

## 7. Komentar

- **Hindari** komentar yang menjelaskan apa yang kode lakukan (kode harus self-explanatory).
- **Wajib** komentar untuk:
  - Algoritma non-obvious (mis. cara hitung delta bulan ini vs bulan lalu).
  - Workaround / hack — sebut alasan.
  - Raw SQL — alasan kenapa tidak pakai Prisma builder.
- Format: gunakan `// ` untuk inline, `/** ... */` JSDoc untuk public function.

**SALAH**
```ts
// increment i by 1
i = i + 1;
```

**BENAR**
```ts
// Decimal Prisma di-serialize jadi string oleh JSON.stringify.
// Force ke number agar Recharts bisa parse.
const value = Number(row.jumlah);
```

---

## 8. Prisma

### 8.1 Akses
- Selalu import dari `@/lib/prisma` (singleton).
- Jangan `new PrismaClient()` lagi.

### 8.2 Soft delete
- DILARANG `prisma.tableFinalPd.delete(...)`.
- Pakai `prisma.tableFinalPd.update({ where: { id }, data: { deleted_at: new Date() } })`.
- Semua list endpoint default `where: { deleted_at: null }`.

### 8.3 Transaction
- Bulk insert WAJIB `prisma.$transaction([...])`.
- Untuk operasi multi-step (mis. delete user + reassign), pakai `prisma.$transaction(async (tx) => {...})`.

### 8.4 Raw SQL
- Hanya jika `groupBy` / agregat kompleks lambat.
- WAJIB pakai `Prisma.sql` tagged template (parameterized).
- Tambah komentar `// raw karena <alasan>`.

---

## 9. Git & Commit

### 9.1 Conventional Commits

Format: `<type>(<scope>): <subject>`

| Type | Pakai untuk |
|------|-------------|
| `feat` | Fitur baru |
| `fix` | Bug fix |
| `refactor` | Refactor tanpa ubah behavior |
| `chore` | Tugas maintenance (deps update, config) |
| `docs` | Dokumentasi |
| `style` | Formatting / lint |
| `perf` | Optimasi performance |
| `test` | Test |

### 9.2 Contoh

```
feat(input): support paste TSV with auto-detect PD vs ZB
fix(preview): soft-deleted rows muncul di listing default
refactor(api/pd): extract createManyPd ke services
docs(spec): tambah AC untuk dashboard %grade A
```

### 9.3 Branch
- `main` — production-ready.
- `feature/<slug>` — fitur baru.
- `fix/<slug>` — bug fix.

---

## 10. Testing (MVP)

- V1: **manual integration test** sesuai langkah di `features_spec.md`.
- Unit test opsional untuk pure function di `lib/parsers/` & `lib/exporters/`.
- V2 target: setup Vitest + Playwright untuk smoke E2E (`/login`, `/input`, `/preview`).
- Untuk parser TSV: minimal 5 test case (kosong, 1 baris, banyak baris, kolom kurang, kolom lebih).

---

## 11. Internationalization

- V1: hardcode Bahasa Indonesia.
- Centralkan string di `src/lib/strings.ts` kalau mulai banyak (V2).
- Format angka: `value.toLocaleString('id-ID', { minimumFractionDigits: 2 })`.
- Format tanggal: gunakan `Intl.DateTimeFormat('id-ID', { dateStyle: 'long' })`.

---

## 12. Quick Reference Checklist

Sebelum commit, pastikan:

- [ ] Tidak ada `any`.
- [ ] Tidak ada `style={{ ... }}` inline.
- [ ] Text UI Bahasa Indonesia.
- [ ] API route validasi Zod + cek RBAC.
- [ ] Soft delete dipakai (bukan hard delete).
- [ ] Decimal di-convert ke number sebelum return ke client.
- [ ] `npx tsc --noEmit` lulus.
- [ ] `npm run lint` lulus.
- [ ] Conventional commit message.
