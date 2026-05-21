// Admin Users page — list users, add user, reset DB

const AdminUsersPage = ({ session, db, setDB, onNavigate }) => {
  if (session.role !== 'ADMIN') return <ForbiddenScreen onHome={() => onNavigate('/')}/>;
  const toast = useToast();
  const confirm = useConfirm();
  const [showAdd, setShowAdd] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', email: '', password: '', role: 'OPERATOR' });
  const [showPwd, setShowPwd] = React.useState(false);
  const [errs, setErrs] = React.useState({});

  const submit = (e) => {
    e.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Wajib diisi';
    if (!form.email.trim()) errors.email = 'Wajib diisi';
    else if (!/^[^@]+@[^@]+\.[^@]+$/.test(form.email)) errors.email = 'Format email tidak valid';
    else if (db.users.some(u => u.email.toLowerCase() === form.email.trim().toLowerCase())) errors.email = 'Email sudah terdaftar';
    if (!form.password) errors.password = 'Wajib diisi';
    else if (form.password.length < 8) errors.password = 'Minimal 8 karakter';
    setErrs(errors);
    if (Object.keys(errors).length > 0) return;

    const next = JSON.parse(JSON.stringify(db));
    next.users.push({
      id: 'u_' + Math.random().toString(36).slice(2, 8),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: form.role,
      created_at: new Date().toISOString(),
    });
    setDB(next); saveDB(next);
    setShowAdd(false);
    setForm({ name: '', email: '', password: '', role: 'OPERATOR' });
    toast.success('User berhasil ditambahkan');
  };

  const handleResetDB = async () => {
    const ok = await confirm({
      title: 'Reset data demo?',
      body: 'Semua data PD/ZB dan user akan dihapus, lalu di-seed ulang dengan data contoh 45 hari terakhir. Anda akan dikembalikan ke halaman login.',
      confirmLabel: 'Ya, reset',
      danger: true,
    });
    if (!ok) return;
    resetDB();
    saveSession(null);
    location.reload();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[12px] text-slate-500">Total {db.users.length} pengguna</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="dangerOutline" onClick={handleResetDB} icon={<IconReset size={14}/>}>Reset data demo</Button>
          <Button onClick={() => setShowAdd(true)} icon={<IconPlus size={14}/>}>Tambah user</Button>
        </div>
      </div>

      <Card>
        <table className="w-full text-[13px]">
          <thead className="bg-slate-50">
            <tr className="border-b border-slate-200 text-left">
              <th className="px-4 py-2.5 font-medium text-slate-600">Nama</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">Email</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">Peran</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">Password (demo)</th>
              <th className="px-4 py-2.5 font-medium text-slate-600 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {db.users.map(u => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-[11px] font-semibold">
                      {u.name.split(' ').map(x => x[0]).slice(0,2).join('')}
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">{u.name}</div>
                      <div className="text-[11px] text-slate-500 mono">{u.id}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 mono text-[12px] text-slate-700">{u.email}</td>
                <td className="px-4 py-2.5"><Badge color={ROLE_COLOR[u.role]}>{ROLE_LABEL[u.role]}</Badge></td>
                <td className="px-4 py-2.5 mono text-[12px] text-slate-500">{u.password ? '••••••••' : '—'}</td>
                <td className="px-4 py-2.5 text-right">
                  {u.id === session.id && <Badge color="brand">Anda</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-4 bg-amber-50 ring-amber-100">
        <div className="flex gap-3">
          <IconWarn size={18} className="text-amber-600 mt-0.5 shrink-0"/>
          <div className="text-[12px] text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Peringatan keamanan (demo):</strong> Pada implementasi produksi, password disimpan sebagai bcrypt cost-10 hash, bukan plaintext. Untuk reset password lupa, admin DB melakukan reset manual via Prisma Studio (sesuai SPEC §4.5).
          </div>
        </div>
      </Card>

      {/* Add user modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah pengguna baru" size="md"
        footer={<>
          <Button variant="secondary" onClick={() => setShowAdd(false)}>Batal</Button>
          <Button onClick={submit}>Simpan</Button>
        </>}>
        <form onSubmit={submit} className="space-y-3">
          <Field label="Nama lengkap" error={errs.name}>
            <TextInput value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} className="w-full" placeholder="Nama Operator…"/>
          </Field>
          <Field label="Email" error={errs.email}>
            <TextInput value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} type="email" className="w-full" placeholder="nama@textileflow.local"/>
          </Field>
          <Field label="Password" error={errs.password} hint="Minimal 8 karakter. Tidak dapat dilihat lagi setelah disimpan.">
            <div className="relative">
              <input type={showPwd ? 'text' : 'password'} value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))}
                className="h-8 w-full bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none px-2.5 pr-9"/>
              <button type="button" onClick={() => setShowPwd(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                {showPwd ? <IconEyeOff size={14}/> : <IconEye size={14}/>}
              </button>
            </div>
          </Field>
          <Field label="Peran">
            <Select value={form.role} onChange={v => setForm(f => ({...f, role: v}))}
              options={[
                {value: 'ADMIN', label: 'Admin — semua akses + edit/delete'},
                {value: 'OPERATOR', label: 'Operator — input + read + export'},
                {value: 'VIEWER', label: 'Viewer — read only (dashboard & preview)'},
              ]} className="w-full"/>
          </Field>
        </form>
      </Modal>
    </div>
  );
};

const Field = ({ label, hint, error, required, children }) => (
  <div>
    <label className="block text-[12px] font-medium text-slate-700 mb-1">
      {label}{required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
    {children}
    {error ? <div className="mt-1 text-[11px] text-rose-600">{error}</div>
      : hint ? <div className="mt-1 text-[11px] text-slate-500">{hint}</div> : null}
  </div>
);

window.AdminUsersPage = AdminUsersPage;
