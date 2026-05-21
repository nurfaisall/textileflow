// UI primitives: Button, Badge, Modal, Toast, Toolbar

const cx = (...a) => a.filter(Boolean).join(' ');

// ----- Button -----
const Button = ({ children, variant = 'primary', size = 'md', icon, iconRight, loading, disabled, className = '', ...rest }) => {
  const base = 'inline-flex items-center justify-center gap-1.5 font-medium rounded-md transition-colors select-none';
  const sizes = {
    sm: 'h-7 px-2.5 text-[12px]',
    md: 'h-8 px-3 text-[13px]',
    lg: 'h-10 px-4 text-[14px]',
  };
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-300',
    secondary: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60',
    ghost: 'text-slate-700 hover:bg-slate-100',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-300',
    danger:  'bg-rose-600 text-white hover:bg-rose-700 disabled:bg-slate-300',
    dangerOutline: 'bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50',
  };
  return (
    <button {...rest} disabled={disabled || loading}
      className={cx(base, sizes[size], variants[variant], className,
        (disabled || loading) && 'cursor-not-allowed')}>
      {loading ? <IconRing size={14}/> : icon}
      <span>{children}</span>
      {iconRight}
    </button>
  );
};

// ----- Badge -----
const Badge = ({ children, color = 'slate', className = '' }) => {
  const colors = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-200',
    brand: 'bg-brand-50 text-brand-700 ring-brand-100',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200',
    rose:  'bg-rose-50 text-rose-700 ring-rose-200',
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-full ring-1 px-2 py-0.5 text-[11px] font-medium', colors[color], className)}>{children}</span>;
};

// ----- Modal -----
const Modal = ({ open, onClose, title, children, footer, size = 'md' }) => {
  if (!open) return null;
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}>
      <div className={cx('bg-white w-full rounded-xl shadow-2xl ring-1 ring-slate-200 overflow-hidden', widths[size])} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
          <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><IconX size={18}/></button>
        </div>
        <div className="px-5 py-4 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
};

// ----- Toast -----
const ToastContext = React.createContext(null);
const useToast = () => React.useContext(ToastContext);

const ToastHost = ({ children }) => {
  const [toasts, setToasts] = React.useState([]);
  const dismiss = (id) => setToasts(t => t.filter(x => x.id !== id));
  const push = React.useCallback((toast) => {
    const id = Math.random().toString(36).slice(2);
    const t = { id, kind: 'info', duration: toast.kind === 'error' ? 8000 : 4000, ...toast };
    setToasts(prev => [...prev, t]);
    if (t.duration > 0) setTimeout(() => dismiss(id), t.duration);
    return id;
  }, []);
  const api = React.useMemo(() => ({
    success: (msg, opts) => push({ kind: 'success', msg, ...opts }),
    error:   (msg, opts) => push({ kind: 'error', msg, ...opts }),
    warn:    (msg, opts) => push({ kind: 'warn', msg, ...opts }),
    info:    (msg, opts) => push({ kind: 'info', msg, ...opts }),
    dismiss,
  }), [push]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed top-4 right-4 z-[60] space-y-2 w-[360px]">
        {toasts.map(t => (
          <div key={t.id} className={cx(
            'toast-in flex items-start gap-2 rounded-lg ring-1 shadow-lg px-3.5 py-3 text-[13px] bg-white',
            t.kind === 'success' && 'ring-emerald-200',
            t.kind === 'error'   && 'ring-rose-200',
            t.kind === 'warn'    && 'ring-amber-200',
            t.kind === 'info'    && 'ring-slate-200',
          )}>
            <span className={cx('mt-0.5',
              t.kind === 'success' && 'text-emerald-600',
              t.kind === 'error'   && 'text-rose-600',
              t.kind === 'warn'    && 'text-amber-600',
              t.kind === 'info'    && 'text-brand-600',
            )}>
              {t.kind === 'success' && <IconCheck size={16}/>}
              {t.kind === 'error'   && <IconX size={16}/>}
              {t.kind === 'warn'    && <IconWarn size={16}/>}
              {t.kind === 'info'    && <IconInfo size={16}/>}
            </span>
            <div className="flex-1 leading-snug text-slate-700">{t.msg}{t.action && <div className="mt-1.5">{t.action}</div>}</div>
            <button className="text-slate-400 hover:text-slate-700" onClick={() => dismiss(t.id)}><IconX size={14}/></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// ----- Confirm dialog (returns a promise) -----
const ConfirmContext = React.createContext(null);
const useConfirm = () => React.useContext(ConfirmContext);

const ConfirmHost = ({ children }) => {
  const [opts, setOpts] = React.useState(null);
  const resolverRef = React.useRef(null);
  const ask = React.useCallback((opts) => {
    return new Promise((resolve) => {
      setOpts(opts);
      resolverRef.current = resolve;
    });
  }, []);
  const finish = (ok) => {
    if (resolverRef.current) resolverRef.current(ok);
    setOpts(null);
  };
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Modal open={!!opts} onClose={() => finish(false)} title={opts?.title || 'Konfirmasi'}
        footer={<>
          <Button variant="secondary" onClick={() => finish(false)}>{opts?.cancelLabel || 'Batal'}</Button>
          <Button variant={opts?.danger ? 'danger' : 'primary'} onClick={() => finish(true)}>{opts?.confirmLabel || 'Ya, lanjutkan'}</Button>
        </>}>
        <p className="text-[13px] text-slate-600 leading-relaxed">{opts?.body}</p>
      </Modal>
    </ConfirmContext.Provider>
  );
};

// ----- Tab switcher -----
const Tabs = ({ value, onChange, options }) => (
  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
    {options.map(o => (
      <button key={o.value} onClick={() => onChange(o.value)}
        className={cx('h-8 px-3.5 text-[13px] font-medium rounded-md transition-all',
          value === o.value ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900')}>
        {o.label}
      </button>
    ))}
  </div>
);

// ----- Input -----
const TextInput = React.forwardRef(({ icon, className = '', ...rest }, ref) => (
  <div className={cx('relative inline-flex items-center', className)}>
    {icon && <span className="absolute left-2.5 text-slate-400 pointer-events-none">{icon}</span>}
    <input ref={ref} {...rest}
      className={cx('h-8 w-full bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none transition-all',
        icon ? 'pl-8 pr-2.5' : 'px-2.5', rest.disabled && 'bg-slate-50 text-slate-400')}/>
  </div>
));

// ----- Select (native, styled) -----
const Select = ({ value, onChange, options, className = '' }) => (
  <div className={cx('relative inline-block', className)}>
    <select value={value} onChange={e => onChange(e.target.value)}
      className="appearance-none h-8 pl-2.5 pr-7 bg-white ring-1 ring-slate-200 rounded-md text-[13px] focus:ring-brand-500 focus:ring-2 outline-none cursor-pointer">
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"><IconChevDown size={14}/></span>
  </div>
);

// ----- Dropdown -----
const Dropdown = ({ trigger, children, align = 'right' }) => {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={() => setOpen(o => !o)}>{trigger}</div>
      {open && (
        <div className={cx('absolute z-30 mt-1 min-w-[200px] bg-white ring-1 ring-slate-200 rounded-lg shadow-lg py-1',
          align === 'right' ? 'right-0' : 'left-0')}>
          {typeof children === 'function' ? children({ close: () => setOpen(false) }) : children}
        </div>
      )}
    </div>
  );
};

// ----- Card -----
const Card = ({ children, className = '' }) => (
  <div className={cx('bg-white rounded-xl ring-1 ring-slate-200', className)}>{children}</div>
);

Object.assign(window, { cx, Button, Badge, Modal, ToastHost, useToast, ConfirmHost, useConfirm, Tabs, TextInput, Select, Dropdown, Card });
