# TextileFlow — CLAUDE.md

## Deskripsi Produk

**TextileFlow** adalah webapp internal untuk pabrik tekstil yang menggantikan workflow Excel manual menjadi sistem terpusat. Aplikasi menerima paste data tab-separated dari Excel, menampilkan preview editable, menyimpan ke PostgreSQL via Prisma, lalu menyediakan dashboard analitik produksi serta export multi-format (Excel/CSV/PDF). MVP berjalan di `localhost:3000` dengan dua tabel utama: `TableFinalPd` (**71 kolom data + 5 audit**) dan `TableFinalZb` (**74 kolom data + 5 audit**). Auto-detect target tabel di halaman Input: jumlah kolom paste **71 → PD**, **74 → ZB**.

---

## Stack Teknologi

| Layer | Teknologi | Versi |
|-------|-----------|-------|
| Framework | Next.js (App Router) | 15.x |
| Bahasa | TypeScript (strict) | 5.4+ |
| Database | PostgreSQL | 15+ |
| ORM | Prisma | 5.x |
| Styling | Tailwind CSS murni (tanpa shadcn / headlessui / daisyui) | 3.4+ |
| Chart | Recharts | 2.12+ |
| Excel / CSV / PDF | SheetJS `xlsx` / papaparse / jsPDF + autotable | 0.20+ / 5.4+ / 2.5+ |
| Auth | NextAuth.js (Credentials) + bcrypt | v5 beta / 5.1+ |
| Validasi | Zod | 3.23+ |
| Runtime | Node.js | 20 LTS |

---

## Struktur Direktori

```
textileflow/
├── prisma/           ← schema.prisma + seed.ts
├── src/
│   ├── app/
│   │   ├── (auth)/login/         ← halaman login publik
│   │   ├── (protected)/          ← route group yang butuh session
│   │   │   ├── page.tsx          ← Dashboard (Main)
│   │   │   ├── input/page.tsx    ← Paste Excel + preview
│   │   │   └── preview/page.tsx  ← Tabel data + filter
│   │   └── api/                  ← Route handlers (pd, zb, dashboard, export, auth)
│   ├── components/   ← UI primitives + DataTable / PasteImporter / ExportButton
│   ├── lib/          ← prisma.ts, auth.ts, schemas/, parsers/, exporters/, utils.ts
│   ├── middleware.ts ← Proteksi route + role check
│   └── types/
├── public/
└── docs/agent_docs/  ← Dokumen detail tambahan
```

---

## Perintah Penting

| Tujuan | Perintah |
|--------|----------|
| Install / dev / build / start | `npm install` / `npm run dev` / `npm run build` / `npm start` |
| Lint & typecheck | `npm run lint` / `npx tsc --noEmit` |
| Prisma generate / migrate dev / reset / seed / studio | `npx prisma generate` / `npx prisma migrate dev --name <nama>` / `npx prisma migrate reset` / `npx prisma db seed` / `npx prisma studio` |

---

## Aturan Wajib (Project-Specific)

- **TypeScript strict ON** — dilarang `any`; gunakan `unknown` + narrowing atau Zod inference.
- **Akses DB lewat Prisma** — raw SQL hanya untuk agregat dashboard dan wajib diberi komentar alasan.
- **Soft delete only** — set `deleted_at`; JANGAN hard-delete record `TableFinalPd` / `TableFinalZb`.
- **Komponen reusable & schema-driven** — `DataTable`, `DataForm`, `PasteImporter`, `ExportButton`, `FilterBar` didorong oleh schema di `src/lib/schemas/`. Tambah tabel baru di V2 cukup tambah file schema + route.
- **Validasi Zod** di setiap API route; return 400 jika gagal.
- **Bahasa Indonesia** untuk seluruh UI text. Nama variabel/fungsi tetap Inggris.
- **Tailwind only** — dilarang `style={{ ... }}` inline; hindari arbitrary value `[123px]` jika ada token padanan.
- **RBAC enforced di server** — JANGAN andalkan hide button UI saja.
- **DB pakai snake_case, TypeScript camelCase** — gunakan `@map` di Prisma. Field `sample_keterangan` di-map ke kolom DB `sample_` (trailing underscore Excel asli).

---

## Dokumen Tambahan

`SPEC.md` (spesifikasi lengkap & data model) · `docs/agent_docs/architecture.md` (arsitektur & alur data) · `docs/agent_docs/features_spec.md` (detail fitur + AC + edge case) · `docs/agent_docs/api_contracts.md` (kontrak request/response) · `docs/agent_docs/code_conventions.md` (konvensi kode) · `.claude/agents/planner.md` (subagent perencana) · `.claude/agents/reviewer.md` (subagent reviewer).
