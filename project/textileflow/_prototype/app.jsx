// App shell — auth state, hash router, page mounting

const PAGE_TITLES = {
  '/':            { title: 'Dashboard Produksi', subtitle: 'KPI harian, mingguan, bulanan dari seluruh shift' },
  '/input':       { title: 'Input Data',         subtitle: 'Paste dari Excel · parse otomatis · bulk insert' },
  '/grading':     { title: 'Detail Grading',     subtitle: 'Filter data produksi untuk melihat agregasi grading + nama cacat' },
  '/grading-kode':{ title: 'Grading per Kode',   subtitle: 'Agregasi seluruh produksi per kode + cacat dominan (top 1)' },
  '/grading-proses':{ title: 'Detail Grading Berdasarkan Proses', subtitle: 'Filter data grading berdasarkan proses finishing (RELAX/HEATSETT/DYEING/RESIN)' },
  '/preview':     { title: 'Preview Data',       subtitle: 'Filter, sort, edit, dan export data produksi' },
  '/admin/users': { title: 'Manajemen User',     subtitle: 'Kelola akun pengguna sistem' },
};

function parseRoute(hash) {
  const h = (hash || '').replace(/^#/, '') || '/';
  return h.startsWith('/') ? h : '/' + h;
}

const App = () => {
  const [session, setSession] = React.useState(() => loadSession());
  const [db, setDB] = React.useState(() => loadDB());
  const [route, setRoute] = React.useState(() => parseRoute(location.hash));

  React.useEffect(() => {
    const h = () => setRoute(parseRoute(location.hash));
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const navigate = (path, opts = {}) => {
    if (opts.replace) location.replace('#' + path);
    else location.hash = path;
    setRoute(path);
  };

  const handleLogin = (sess) => {
    setSession(sess);
    // role-based landing: viewer → dashboard, others → dashboard
    navigate('/');
  };

  const handleLogout = () => {
    saveSession(null);
    setSession(null);
    navigate('/');
  };

  if (!session) return <LoginPage onLogin={handleLogin}/>;

  // Page selection
  const cleanPath = route.split('?')[0];
  const meta = PAGE_TITLES[cleanPath] || PAGE_TITLES['/'];

  let page;
  if (cleanPath === '/') page = <DashboardPage session={session} db={db} onNavigate={navigate}/>;
  else if (cleanPath === '/input') page = <InputDataPage session={session} db={db} setDB={setDB} onNavigate={navigate}/>;
  else if (cleanPath === '/grading') page = <GradingPage session={session} db={db} setDB={setDB} onNavigate={navigate}/>;
  else if (cleanPath === '/grading-kode') page = <KodeGradingPage session={session} db={db} onNavigate={navigate}/>;
  else if (cleanPath === '/grading-proses') page = <ProsesGradingPage session={session} db={db} onNavigate={navigate}/>;
  else if (cleanPath === '/preview') page = <PreviewPage session={session} db={db} setDB={setDB} route={route} onNavigate={navigate}/>;
  else if (cleanPath === '/admin/users') page = <AdminUsersPage session={session} db={db} setDB={setDB} onNavigate={navigate}/>;
  else page = <DashboardPage session={session} db={db} onNavigate={navigate}/>;

  // Topbar right content per page
  const topbarRight = (() => {
    if (cleanPath === '/input') {
      return <Badge color="brand">Role: {ROLE_LABEL[session.role]}</Badge>;
    }
    return null;
  })();

  return (
    <AppLayout
      session={session}
      route={cleanPath}
      onNavigate={navigate}
      onLogout={handleLogout}
      title={meta.title}
      subtitle={meta.subtitle}
      topbarRight={topbarRight}>
      {page}
    </AppLayout>
  );
};

// Mount with Toast + Confirm providers
const Root = () => (
  <ToastHost>
    <ConfirmHost>
      <App/>
    </ConfirmHost>
  </ToastHost>
);

ReactDOM.createRoot(document.getElementById('root')).render(<Root/>);
