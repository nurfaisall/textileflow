"use client";

import { useState } from "react";
import { Role } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Field, Select, TextInput } from "@/components/ui/Inputs";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { IconEye, IconEyeOff, IconPlus, IconWarn } from "@/components/icons";
import { ROLE_COLOR, ROLE_LABEL } from "@/components/layout/ProtectedShell";
import type { UserPublic } from "@/lib/services/users";

type FormState = {
  name: string;
  email: string;
  password: string;
  role: Role;
};

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  password: "",
  role: Role.OPERATOR,
};

export function AdminUsersClient({
  initialUsers,
  currentUserId,
}: {
  initialUsers: UserPublic[];
  currentUserId: string;
}) {
  const toast = useToast();
  const [users, setUsers] = useState<UserPublic[]>(initialUsers);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showPwd, setShowPwd] = useState(false);
  const [errs, setErrs] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setErrs({});
    setShowPwd(false);
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const errors: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) errors.name = "Wajib diisi";
    if (!form.email.trim()) errors.email = "Wajib diisi";
    else if (!/^[^@]+@[^@]+\.[^@]+$/.test(form.email)) errors.email = "Format email tidak valid";
    if (!form.password) errors.password = "Wajib diisi";
    else if (form.password.length < 8) errors.password = "Minimal 8 karakter";
    setErrs(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: UserPublic;
        error?: string;
      };
      if (res.status === 409) {
        setErrs({ email: "Email sudah terdaftar" });
        return;
      }
      if (!res.ok || !data.ok || !data.user) {
        toast.error(data.error ?? "Gagal menambahkan user");
        return;
      }
      setUsers((prev) => [...prev, data.user!]);
      toast.success("User berhasil ditambahkan");
      setShowAdd(false);
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menambahkan user");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[12px] text-slate-500">Total {users.length} pengguna</div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setShowAdd(true)} icon={<IconPlus size={14} />}>
            Tambah user
          </Button>
        </div>
      </div>

      <Card>
        <table className="w-full text-[13px]">
          <thead className="bg-slate-50">
            <tr className="border-b border-slate-200 text-left">
              <th className="px-4 py-2.5 font-medium text-slate-600">Nama</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">Email</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">Peran</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">Dibuat</th>
              <th className="px-4 py-2.5 font-medium text-slate-600 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const initials = u.name
                .split(" ")
                .map((x) => x[0])
                .filter(Boolean)
                .slice(0, 2)
                .join("");
              return (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-[11px] font-semibold">
                        {initials}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{u.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-slate-700">{u.email}</td>
                  <td className="px-4 py-2.5">
                    <Badge color={ROLE_COLOR[u.role]}>{ROLE_LABEL[u.role]}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-[12px] text-slate-500">
                    {u.created_at.slice(0, 10)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {u.id === currentUserId ? <Badge color="brand">Anda</Badge> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Card className="p-4 bg-amber-50 ring-amber-100">
        <div className="flex gap-3">
          <IconWarn size={18} className="text-amber-600 mt-0.5 shrink-0" />
          <div className="text-[12px] text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Catatan keamanan:</strong> Password disimpan sebagai
            bcrypt cost-10 hash. Setelah dibuat, password tidak dapat dilihat kembali — untuk reset
            password lupa, admin DB melakukan reset manual via Prisma Studio (sesuai SPEC §4.5).
          </div>
        </div>
      </Card>

      <Modal
        open={showAdd}
        onClose={() => {
          setShowAdd(false);
          resetForm();
        }}
        title="Tambah pengguna baru"
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setShowAdd(false);
                resetForm();
              }}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button onClick={() => void submit()} loading={submitting}>
              Simpan
            </Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-3">
          <Field label="Nama lengkap" error={errs.name} required>
            <TextInput
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full"
              wrapperClassName="w-full"
              placeholder="Nama Operator…"
            />
          </Field>
          <Field label="Email" error={errs.email} required>
            <TextInput
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full"
              wrapperClassName="w-full"
              placeholder="nama@textileflow.local"
            />
          </Field>
          <Field
            label="Password"
            error={errs.password}
            hint="Minimal 8 karakter. Tidak dapat dilihat lagi setelah disimpan."
            required
          >
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="h-8 w-full bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none px-2.5 pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={showPwd ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPwd ? <IconEyeOff size={14} /> : <IconEye size={14} />}
              </button>
            </div>
          </Field>
          <Field label="Peran" required>
            <Select
              value={form.role}
              onChange={(v) => setForm((f) => ({ ...f, role: v as Role }))}
              options={[
                { value: Role.ADMIN, label: "Admin — semua akses + edit/delete" },
                { value: Role.OPERATOR, label: "Operator — input + read + export" },
                { value: Role.VIEWER, label: "Viewer — read only (dashboard & preview)" },
              ]}
              className="w-full"
            />
          </Field>
          <button type="submit" hidden />
        </form>
      </Modal>
    </div>
  );
}
