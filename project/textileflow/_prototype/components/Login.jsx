// Login page

const LoginPage = ({ onLogin }) => {
  const [email, setEmail] = React.useState('admin@textileflow.local');
  const [password, setPassword] = React.useState('admin123');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [showPwd, setShowPwd] = React.useState(false);
  const toast = useToast();

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setTimeout(() => {
      const db = loadDB();
      const user = db.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
      if (!user) {
        setLoading(false);
        setError('Email atau password salah');
        return;
      }
      const sess = { id: user.id, email: user.email, name: user.name, role: user.role, loginAt: new Date().toISOString() };
      saveSession(sess);
      onLogin(sess);
    }, 400);
  };

  const fillAs = (role) => {
    const map = {
      ADMIN: ['admin@textileflow.local', 'admin123'],
      OPERATOR: ['operator@textileflow.local', 'operator123'],
      VIEWER: ['viewer@textileflow.local', 'viewer123'],
    };
    setEmail(map[role][0]); setPassword(map[role][1]);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 px-6">
      <div className="w-full max-w-[440px]">
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <span className="w-9 h-9 rounded-lg bg-slate-900 text-white grid place-items-center">
            <IconLogo size={20}/>
          </span>
          <div>
            <div className="font-semibold text-slate-900 text-[15px] leading-tight">TextileFlow</div>
            <div className="text-[11px] text-slate-500">Sistem Produksi Tekstil</div>
          </div>
        </div>

        <Card className="p-7 shadow-sm">
          <h1 className="text-[18px] font-semibold text-slate-900">Masuk ke akun Anda</h1>
          <p className="text-[13px] text-slate-500 mt-1">Gunakan kredensial yang diberikan admin sistem.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1.5">Email</label>
              <TextInput type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="anda@textileflow.local" className="w-full !h-10" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input type={showPwd ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)}
                  className="h-10 w-full bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none px-3 pr-10"/>
                <button type="button" onClick={() => setShowPwd(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                  {showPwd ? <IconEyeOff size={16}/> : <IconEye size={16}/>}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 ring-1 ring-rose-200 text-rose-700 text-[12px] rounded-md px-3 py-2 flex gap-2">
                <IconWarn size={14} className="mt-0.5 shrink-0"/>
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" loading={loading}>Masuk</Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="text-[11px] uppercase tracking-wide text-slate-400 font-medium mb-2">Demo — pilih peran</div>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => fillAs('ADMIN')} className="text-[12px] py-2 rounded-md ring-1 ring-slate-200 hover:bg-slate-50">
                <div className="font-medium text-slate-900">Admin</div>
                <div className="text-[10px] text-slate-500">Pak Budi</div>
              </button>
              <button type="button" onClick={() => fillAs('OPERATOR')} className="text-[12px] py-2 rounded-md ring-1 ring-slate-200 hover:bg-slate-50">
                <div className="font-medium text-slate-900">Operator</div>
                <div className="text-[10px] text-slate-500">Mbak Sari</div>
              </button>
              <button type="button" onClick={() => fillAs('VIEWER')} className="text-[12px] py-2 rounded-md ring-1 ring-slate-200 hover:bg-slate-50">
                <div className="font-medium text-slate-900">Viewer</div>
                <div className="text-[10px] text-slate-500">Bu Linda</div>
              </button>
            </div>
          </div>
        </Card>

        <p className="mt-6 text-center text-[11px] text-slate-400">v1.0 MVP · localhost:3000 · © PT Internal Produksi</p>
      </div>
    </div>
  );
};

window.LoginPage = LoginPage;
