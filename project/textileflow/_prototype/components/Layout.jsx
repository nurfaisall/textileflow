// Sidebar layout + topbar

const ROLE_LABEL = { ADMIN: 'Admin', OPERATOR: 'Operator', VIEWER: 'Viewer' };
const ROLE_COLOR = { ADMIN: 'brand', OPERATOR: 'green', VIEWER: 'slate' };

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: IconDashboard, path: '/', roles: ['ADMIN','OPERATOR','VIEWER'] },
  { key: 'input',     label: 'Input Data', icon: IconInput, path: '/input', roles: ['ADMIN','OPERATOR'] },
  { key: 'grading',   label: 'Detail Grading', icon: IconGrading, path: '/grading', roles: ['ADMIN','OPERATOR','VIEWER'],
    children: [
      { key: 'kodegrading', label: 'Grading per Kode', path: '/grading-kode', roles: ['ADMIN','OPERATOR','VIEWER'] },
      { key: 'prosesgrading', label: 'Grading per Proses', path: '/grading-proses', roles: ['ADMIN','OPERATOR','VIEWER'] },
    ]
  },
  { key: 'preview',   label: 'Preview Data', icon: IconTable, path: '/preview', roles: ['ADMIN','OPERATOR','VIEWER'] },
  { key: 'users',     label: 'Manajemen User', icon: IconUsers, path: '/admin/users', roles: ['ADMIN'] },
];

const Sidebar = ({ session, route, onNavigate, onLogout }) => {
  const items = NAV_ITEMS.filter(i => i.roles.includes(session.role));
  const isActivePath = (path) => path === '/' ? route === '/' : (route === path || route.startsWith(path + '/') || route.startsWith(path + '?'));
  return (
    <aside className="w-[240px] shrink-0 bg-white ring-1 ring-slate-200 flex flex-col h-full">
      <div className="px-4 py-4 flex items-center gap-2.5 border-b border-slate-100">
        <span className="w-8 h-8 rounded-lg bg-slate-900 text-white grid place-items-center">
          <IconLogo size={18}/>
        </span>
        <div className="leading-tight">
          <div className="font-semibold text-slate-900 text-[14px]">TextileFlow</div>
          <div className="text-[10px] text-slate-500">Produksi Tekstil v1.0</div>
        </div>
      </div>

      <nav className="flex-1 p-2 space-y-0.5">
        <div className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold px-3 py-2">Menu</div>
        {items.map(item => {
          const children = (item.children || []).filter(c => c.roles.includes(session.role));
          const childActive = children.some(c => isActivePath(c.path));
          const isActive = isActivePath(item.path);
          const Icon = item.icon;
          return (
            <div key={item.key}>
              <button onClick={() => onNavigate(item.path)}
                className={cx('w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors',
                  (isActive || childActive)
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}>
                <Icon size={16} className={cx((isActive || childActive) ? 'text-brand-600' : 'text-slate-400')}/>
                <span className="flex-1 text-left">{item.label}</span>
              </button>
              {children.length > 0 && (isActive || childActive) && (
                <div className="ml-[18px] my-0.5 pl-3 border-l border-slate-200 space-y-0.5">
                  {children.map(c => {
                    const cActive = isActivePath(c.path);
                    return (
                      <button key={c.key} onClick={() => onNavigate(c.path)}
                        className={cx('w-full text-left px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors',
                          cActive ? 'text-brand-700 font-medium bg-brand-50/60' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                        )}>
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-[13px] font-semibold">
            {session.name.split(' ').map(x => x[0]).slice(0,2).join('')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-medium text-slate-900 truncate">{session.name}</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge color={ROLE_COLOR[session.role]} className="!py-0 !text-[10px]">{ROLE_LABEL[session.role]}</Badge>
            </div>
          </div>
          <button onClick={onLogout} title="Keluar" className="text-slate-400 hover:text-rose-600 p-1.5 rounded-md hover:bg-slate-50">
            <IconLogout size={16}/>
          </button>
        </div>
      </div>
    </aside>
  );
};

const Topbar = ({ title, subtitle, right }) => (
  <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
    <div>
      <h1 className="text-[15px] font-semibold text-slate-900 leading-tight">{title}</h1>
      {subtitle && <div className="text-[12px] text-slate-500 mt-0.5">{subtitle}</div>}
    </div>
    <div className="flex items-center gap-2">{right}</div>
  </header>
);

const AppLayout = ({ session, route, onNavigate, onLogout, children, title, subtitle, topbarRight }) => (
  <div className="flex h-screen overflow-hidden">
    <Sidebar session={session} route={route} onNavigate={onNavigate} onLogout={onLogout}/>
    <div className="flex-1 flex flex-col overflow-hidden">
      <Topbar title={title} subtitle={subtitle} right={topbarRight}/>
      <main className="flex-1 overflow-y-auto bg-slate-50">{children}</main>
    </div>
  </div>
);

// Access-denied screen for cross-role attempts
const ForbiddenScreen = ({ onHome }) => (
  <div className="h-full grid place-items-center">
    <div className="text-center max-w-md">
      <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 grid place-items-center mx-auto"><IconX size={24}/></div>
      <h2 className="mt-4 text-[18px] font-semibold text-slate-900">Akses ditolak</h2>
      <p className="mt-1.5 text-[13px] text-slate-500">Peran Anda tidak memiliki akses ke halaman ini.</p>
      <Button className="mt-5" onClick={onHome}>Kembali ke Dashboard</Button>
    </div>
  </div>
);

Object.assign(window, { AppLayout, Sidebar, Topbar, ForbiddenScreen, NAV_ITEMS, ROLE_LABEL, ROLE_COLOR });
