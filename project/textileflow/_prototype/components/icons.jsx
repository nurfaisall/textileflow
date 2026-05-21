// Stroked SVG icons (lucide-style), inline so we don't pull a CDN

const Icon = ({ d, size = 16, className = '', stroke = 1.75, children }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
    className={className}>
    {d ? <path d={d}></path> : children}
  </svg>
);

const IconLogo = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2.5" y="2.5" width="19" height="19" rx="4" stroke="currentColor" strokeWidth="1.75"></rect>
    <path d="M6 8h12M6 12h12M6 16h7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"></path>
  </svg>
);

const IconDashboard = (p) => <Icon {...p}><rect x="3" y="3" width="7" height="9" rx="1"></rect><rect x="14" y="3" width="7" height="5" rx="1"></rect><rect x="14" y="12" width="7" height="9" rx="1"></rect><rect x="3" y="16" width="7" height="5" rx="1"></rect></Icon>;
const IconInput = (p) => <Icon {...p}><path d="M4 4h12l4 4v12H4z"></path><path d="M16 4v4h4"></path><path d="M8 13h8M8 17h5"></path></Icon>;
const IconTable = (p) => <Icon {...p}><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M3 9h18M3 15h18M9 3v18M15 3v18"></path></Icon>;
const IconUsers = (p) => <Icon {...p}><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20c.5-3.5 3.3-5.5 6.5-5.5s6 2 6.5 5.5"></path><circle cx="17" cy="9" r="2.5"></circle><path d="M16 14c2.5 0 4.5 1.5 5 4"></path></Icon>;
const IconLogout = (p) => <Icon {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><path d="M16 17l5-5-5-5"></path><path d="M21 12H9"></path></Icon>;
const IconDownload = (p) => <Icon {...p}><path d="M12 3v12"></path><path d="M7 10l5 5 5-5"></path><path d="M5 21h14"></path></Icon>;
const IconFilter = (p) => <Icon {...p}><path d="M3 5h18l-7 9v6l-4-2v-4z"></path></Icon>;
const IconColumns = (p) => <Icon {...p}><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M9 3v18M15 3v18"></path></Icon>;
const IconEdit = (p) => <Icon {...p}><path d="M4 20h4l10-10-4-4L4 16z"></path><path d="M14 6l4 4"></path></Icon>;
const IconTrash = (p) => <Icon {...p}><path d="M4 7h16"></path><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"></path><path d="M10 11v6M14 11v6"></path></Icon>;
const IconCheck = (p) => <Icon {...p}><path d="M5 12l4 4 10-10"></path></Icon>;
const IconX = (p) => <Icon {...p}><path d="M6 6l12 12M18 6L6 18"></path></Icon>;
const IconWarn = (p) => <Icon {...p}><path d="M12 3l10 18H2z"></path><path d="M12 10v5M12 18v.5"></path></Icon>;
const IconInfo = (p) => <Icon {...p}><circle cx="12" cy="12" r="9"></circle><path d="M12 8v.5M12 11v6"></path></Icon>;
const IconChevDown = (p) => <Icon {...p}><path d="M6 9l6 6 6-6"></path></Icon>;
const IconChevLeft = (p) => <Icon {...p}><path d="M15 18l-6-6 6-6"></path></Icon>;
const IconChevRight = (p) => <Icon {...p}><path d="M9 6l6 6-6 6"></path></Icon>;
const IconArrowUp = (p) => <Icon {...p}><path d="M12 19V5M5 12l7-7 7 7"></path></Icon>;
const IconArrowDown = (p) => <Icon {...p}><path d="M12 5v14M19 12l-7 7-7-7"></path></Icon>;
const IconPlus = (p) => <Icon {...p}><path d="M12 5v14M5 12h14"></path></Icon>;
const IconSearch = (p) => <Icon {...p}><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></Icon>;
const IconCalendar = (p) => <Icon {...p}><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M3 10h18M8 3v4M16 3v4"></path></Icon>;
const IconReset = (p) => <Icon {...p}><path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path></Icon>;
const IconEye = (p) => <Icon {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></Icon>;
const IconGrading = (p) => <Icon {...p}><path d="M3 17l6-6 4 4 8-8"></path><path d="M14 7h7v7"></path></Icon>;
const IconBarcode = (p) => <Icon {...p}><path d="M4 5v14M7 5v14M10 5v14M13 5v14M16 5v14M19 5v14"></path></Icon>;
const IconProsess = (p) => <Icon {...p}><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></Icon>;
const IconEyeOff = (p) => <Icon {...p}><path d="M3 3l18 18"></path><path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3.2 4"></path><path d="M6.6 6.6A18 18 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 4.4-1"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path></Icon>;
const IconRing = (p) => (
  <svg width={p.size||16} height={p.size||16} viewBox="0 0 24 24" className={p.className}>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" fill="none"></circle>
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round">
      <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.9s" repeatCount="indefinite"/>
    </path>
  </svg>
);

Object.assign(window, {
  IconLogo, IconDashboard, IconInput, IconTable, IconUsers, IconLogout,
  IconDownload, IconFilter, IconColumns, IconEdit, IconTrash,
  IconCheck, IconX, IconWarn, IconInfo, IconChevDown, IconChevLeft, IconChevRight,
  IconArrowUp, IconArrowDown, IconPlus, IconSearch, IconCalendar, IconReset,
  IconEye, IconEyeOff, IconRing, IconGrading, IconBarcode, IconProsess,
});
