/**
 * AdminDeploymentConfirm — Pre-deployment checklist and go-live confirmation panel.
 * Admins run through each category, mark items as done, and generate a
 * deployment sign-off report. State persists in localStorage.
 */
import { useState, useEffect } from 'react';
import {
  FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaRocket,
  FaDatabase, FaShieldAlt, FaCog, FaUsers, FaHotel, FaUtensils,
  FaEnvelope, FaGlobe, FaSync, FaDownload, FaChartBar, FaKey,
  FaClock, FaMoneyBillWave, FaFileAlt, FaServer, FaWifi,
  FaFingerprint, FaCheckSquare, FaRegCircle, FaPrint,
} from 'react-icons/fa';

// ── Types ──────────────────────────────────────────────────────────────────────
interface CheckItem {
  id: string;
  label: string;
  description: string;
  critical: boolean;
  status: 'pending' | 'done' | 'skipped' | 'na';
  note: string;
}
interface CheckCategory {
  id: string;
  title: string;
  icon: React.ElementType;
  color: string;
  items: CheckItem[];
}

const STORAGE_KEY = 'deployment_checklist_v2';

const CATEGORIES: Omit<CheckCategory, 'items'>[] = [
  { id: 'backend',  title: 'Backend & Database',    icon: FaDatabase,       color: 'from-blue-600 to-blue-500'    },
  { id: 'security', title: 'Security',              icon: FaShieldAlt,      color: 'from-red-600 to-red-500'      },
  { id: 'hotel',    title: 'Hotel Operations',      icon: FaHotel,          color: 'from-accent to-amber-600'     },
  { id: 'hr',       title: 'HR Module',             icon: FaUsers,          color: 'from-purple-600 to-purple-500'},
  { id: 'restaurant',title:'Restaurant',            icon: FaUtensils,       color: 'from-green-600 to-green-500'  },
  { id: 'notify',   title: 'Notifications & Email', icon: FaEnvelope,       color: 'from-indigo-600 to-indigo-500'},
  { id: 'infra',    title: 'Infrastructure',        icon: FaServer,         color: 'from-slate-600 to-slate-500'  },
  { id: 'finance',  title: 'Payroll & Finance',     icon: FaMoneyBillWave,  color: 'from-emerald-600 to-emerald-500'},
];

const DEFAULT_ITEMS: Record<string, Omit<CheckItem, 'status' | 'note'>[]> = {
  backend: [
    { id:'b1', label:'Run all database migrations', description:'python manage.py migrate — check for errors', critical:true },
    { id:'b2', label:'Seed required data (roles, leave types)', description:'python manage.py init_role_permissions && seed scripts', critical:true },
    { id:'b3', label:'Verify DEBUG=False in production', description:'Check .env.production DJANGO_DEBUG=False', critical:true },
    { id:'b4', label:'Confirm SECRET_KEY is set and secure', description:'Long random string, not the default dev key', critical:true },
    { id:'b5', label:'Configure ALLOWED_HOSTS', description:'Set to your actual domain(s)', critical:true },
    { id:'b6', label:'Test database connection', description:'Confirm DB is reachable from app server', critical:true },
    { id:'b7', label:'Run collectstatic', description:'python manage.py collectstatic', critical:false },
    { id:'b8', label:'Set MEDIA_ROOT for file uploads', description:'Ensure photo/document upload path is writable', critical:false },
    { id:'b9', label:'Enable database backups', description:'Automated daily backups configured', critical:false },
  ],
  security: [
    { id:'s1', label:'Change all default admin passwords', description:'No "admin123" or "password" anywhere', critical:true },
    { id:'s2', label:'Enable HTTPS / SSL certificate', description:'Force HTTPS redirect, valid TLS cert', critical:true },
    { id:'s3', label:'Review CORS allowed origins', description:'Only allow your actual frontend domain', critical:true },
    { id:'s4', label:'JWT secret keys are unique and secure', description:'SIMPLE_JWT ACCESS_TOKEN_LIFETIME configured', critical:true },
    { id:'s5', label:'Disable Django admin for public internet', description:'Or restrict to staff-only IP range', critical:false },
    { id:'s6', label:'Confirm API rate limiting', description:'Protect login endpoints from brute force', critical:false },
    { id:'s7', label:'Remove all test/demo accounts', description:'No guest@test.com or admin@demo.com remaining', critical:true },
    { id:'s8', label:'Set cookie SECURE and HTTPONLY flags', description:'SESSION_COOKIE_SECURE=True etc.', critical:false },
  ],
  hotel: [
    { id:'h1', label:'Configure room types and pricing', description:'All rooms set up with correct rates', critical:true },
    { id:'h2', label:'Upload room photos', description:'At least 3 photos per room type', critical:false },
    { id:'h3', label:'Set hotel policies (check-in/out times)', description:'Front office config completed', critical:true },
    { id:'h4', label:'Verify booking confirmation emails work', description:'Test booking → email received', critical:true },
    { id:'h5', label:'Test payment gateway integration', description:'End-to-end payment test with real credentials', critical:true },
    { id:'h6', label:'Configure guest registration restrictions', description:'Account creation policy set', critical:false },
    { id:'h7', label:'Test QR code / digital menu', description:'Scan and view works on mobile', critical:false },
  ],
  hr: [
    { id:'hr1', label:'Create all department and positions', description:'Org chart matches real structure', critical:true },
    { id:'hr2', label:'Import / create employee records', description:'All staff registered with correct departments', critical:true },
    { id:'hr3', label:'Assign shifts to employees', description:'Every active employee has a shift', critical:true },
    { id:'hr4', label:'Configure HR policies (late, leave, payroll)', description:'HR Config page — verify all numbers', critical:true },
    { id:'hr5', label:'Register fingerprint devices', description:'Devices added, IPs confirmed, sync tested', critical:false },
    { id:'hr6', label:'Enroll fingerprints for all employees', description:'Biometric enrollment complete', critical:false },
    { id:'hr7', label:'Configure payroll tax brackets', description:'Matches current Ethiopian tax proclamation', critical:true },
    { id:'hr8', label:'Set up leave types and balances', description:'Annual, sick, maternity etc. configured', critical:true },
    { id:'hr9', label:'Test payroll run (draft)', description:'Run a draft payroll and verify calculations', critical:false },
    { id:'hr10',label:'Employee accounts linked to staff portal', description:'Each employee can log in and view their dashboard', critical:false },
  ],
  restaurant: [
    { id:'r1', label:'Create all menu categories and items', description:'Full menu uploaded with prices', critical:true },
    { id:'r2', label:'Upload food/drink photos', description:'Menu items have appealing images', critical:false },
    { id:'r3', label:'Configure restaurant tables', description:'Table layout and QR codes generated', critical:true },
    { id:'r4', label:'Test digital menu QR code scan', description:'Customer can scan and order on mobile', critical:false },
    { id:'r5', label:'Set restaurant operating hours', description:'Opening/closing times correct', critical:true },
    { id:'r6', label:'Assign restaurant staff roles', description:'Waiters and managers have correct access', critical:true },
  ],
  notify: [
    { id:'n1', label:'Configure SMTP email settings', description:'EMAIL_HOST, EMAIL_PORT, credentials set', critical:true },
    { id:'n2', label:'Test booking confirmation email', description:'Send a test booking — email arrives', critical:true },
    { id:'n3', label:'Configure Telegram bot token', description:'Shift/leave notifications work via Telegram', critical:false },
    { id:'n4', label:'Test leave approval notification', description:'Approve a leave request — employee notified', critical:false },
    { id:'n5', label:'Test payslip notification', description:'Generate payslip — employee gets Telegram message', critical:false },
    { id:'n6', label:'Configure SMS gateway (if applicable)', description:'SMS for booking confirmations set up', critical:false },
  ],
  infra: [
    { id:'i1', label:'Domain DNS configured', description:'A/CNAME records pointing to server IP', critical:true },
    { id:'i2', label:'Web server (Nginx/Apache) configured', description:'Static files, media, and proxy pass set up', critical:true },
    { id:'i3', label:'Process manager (Gunicorn/uWSGI) running', description:'App starts on server boot via systemd', critical:true },
    { id:'i4', label:'Frontend build deployed', description:'npm run build → dist/ served correctly', critical:true },
    { id:'i5', label:'Server firewall configured', description:'Only 80/443 and SSH open externally', critical:true },
    { id:'i6', label:'Log rotation configured', description:'Access and error logs managed', critical:false },
    { id:'i7', label:'Server monitoring alerts set up', description:'Uptime alerts via UptimeRobot or similar', critical:false },
    { id:'i8', label:'CDN configured for static assets', description:'Optional but recommended for performance', critical:false },
  ],
  finance: [
    { id:'f1', label:'Verify pension rates (employee 7%, employer 11%)', description:'Or configured as per HR Configuration page', critical:true },
    { id:'f2', label:'Verify income tax brackets match current law', description:'Ethiopian tax proclamation 1395/2025', critical:true },
    { id:'f3', label:'Set minimum wage', description:'HR Configuration → Payroll → Minimum Wage', critical:true },
    { id:'f4', label:'Confirm payroll day of month', description:'Default is day 30 — adjust as needed', critical:true },
    { id:'f5', label:'Test payslip calculation for one employee', description:'Verify gross, pension, tax, net are correct', critical:true },
    { id:'f6', label:'Configure allowance types', description:'Housing, transport, meals etc. defined', critical:false },
  ],
};


function buildInitial(): CheckCategory[] {
  return CATEGORIES.map(cat => ({
    ...cat,
    items: (DEFAULT_ITEMS[cat.id] || []).map(item => ({
      ...item, status: 'pending' as const, note: '',
    })),
  }));
}

function loadState(): CheckCategory[] {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return buildInitial();
    const saved = JSON.parse(s) as CheckCategory[];
    // Merge: keep saved status/notes, add new items from DEFAULT_ITEMS
    return CATEGORIES.map(cat => {
      const savedCat = saved.find(c => c.id === cat.id);
      const defaultItems = DEFAULT_ITEMS[cat.id] || [];
      const items = defaultItems.map(def => {
        const found = savedCat?.items.find(i => i.id === def.id);
        return found ? { ...def, status: found.status, note: found.note } : { ...def, status: 'pending' as const, note: '' };
      });
      return { ...cat, items };
    });
  } catch { return buildInitial(); }
}

export default function AdminDeploymentConfirm() {
  const [cats,    setCats]    = useState<CheckCategory[]>(loadState);
  const [expanded,setExpanded]= useState<string>('backend');
  const [signedOff,setSignedOff]=useState(false);
  const [signName, setSignName]=useState('');
  const [signDate, setSignDate]=useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cats));
  }, [cats]);

  const updateItem = (catId: string, itemId: string, patch: Partial<CheckItem>) => {
    setCats(prev => prev.map(c => c.id === catId
      ? { ...c, items: c.items.map(i => i.id === itemId ? { ...i, ...patch } : i) }
      : c));
  };

  const markAll = (catId: string, status: CheckItem['status']) => {
    setCats(prev => prev.map(c => c.id === catId
      ? { ...c, items: c.items.map(i => ({ ...i, status })) }
      : c));
  };

  const reset = () => {
    if (!confirm('Reset ALL checklist items to pending? This cannot be undone.')) return;
    setCats(buildInitial()); setSignedOff(false); setSignName('');
  };

  // Aggregate stats
  const totalItems    = cats.flatMap(c => c.items).length;
  const doneItems     = cats.flatMap(c => c.items).filter(i => i.status === 'done' || i.status === 'na').length;
  const criticalLeft  = cats.flatMap(c => c.items).filter(i => i.critical && i.status === 'pending').length;
  const pct           = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
  const readyToLaunch = criticalLeft === 0 && pct >= 80;

  const StatusIcon = ({ status }: { status: CheckItem['status'] }) => {
    if (status === 'done')    return <FaCheckCircle className="text-emerald-500 text-base shrink-0" />;
    if (status === 'skipped') return <FaExclamationTriangle className="text-amber-400 text-base shrink-0" />;
    if (status === 'na')      return <FaCheckCircle className="text-gray-300 text-base shrink-0" />;
    return <FaRegCircle className="text-gray-300 text-base shrink-0" />;
  };

  const exportReport = () => {
    const lines: string[] = [
      '========================================',
      '  BLOOM ADDIS HOTEL — DEPLOYMENT REPORT',
      '========================================',
      `Date: ${signDate}  Signed by: ${signName || '(unsigned)'}`,
      `Overall: ${pct}% complete (${doneItems}/${totalItems} items)`,
      `Critical items remaining: ${criticalLeft}`,
      '',
    ];
    cats.forEach(cat => {
      lines.push(`\n== ${cat.title.toUpperCase()} ==`);
      cat.items.forEach(item => {
        const s = item.status === 'done' ? '✓' : item.status === 'na' ? 'N/A' : item.status === 'skipped' ? '!' : '○';
        lines.push(`  [${s}] ${item.label}${item.critical?' (CRITICAL)':''}`);
        if (item.note) lines.push(`      Note: ${item.note}`);
      });
    });
    lines.push('\n========================================');
    lines.push(signedOff ? `SIGNED OFF by ${signName} on ${signDate}` : 'NOT YET SIGNED OFF');
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `deployment_report_${signDate}.txt`; a.click();
  };

  return (
    <div className="flex flex-col -m-6 lg:-m-8 min-h-full">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Admin</p>
            <h1 className="font-primary text-3xl text-gray-900">Deployment Checklist</h1>
            <p className="text-sm text-gray-400 mt-1">Complete all items before going live</p>
          </div>
          <div className="flex gap-3">
            <button onClick={reset} className="flex items-center gap-2 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:border-red-300 hover:text-red-500 transition-colors">
              <FaSync className="text-xs" /> Reset All
            </button>
            <button onClick={exportReport} className="flex items-center gap-2 bg-gray-800 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-gray-700 transition-colors">
              <FaDownload className="text-xs" /> Export Report
            </button>
          </div>
        </div>

        {/* Progress overview */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className={`rounded-2xl p-4 text-white ${readyToLaunch ? 'bg-gradient-to-br from-emerald-500 to-green-600' : 'bg-gradient-to-br from-gray-600 to-gray-700'}`}>
            <div className="flex items-center gap-2 mb-1">
              {readyToLaunch ? <FaRocket className="text-lg" /> : <FaClock className="text-lg opacity-60" />}
              <p className="font-primary text-2xl">{pct}%</p>
            </div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-white/70">
              {readyToLaunch ? 'Ready to Launch!' : 'Overall Progress'}
            </p>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
            <p className="font-primary text-2xl text-emerald-600">{doneItems}</p>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-emerald-500 mt-0.5">Completed</p>
          </div>
          <div className={`border rounded-2xl p-4 ${criticalLeft > 0 ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
            <p className={`font-primary text-2xl ${criticalLeft > 0 ? 'text-red-600' : 'text-gray-400'}`}>{criticalLeft}</p>
            <p className={`text-[10px] font-tertiary uppercase tracking-[2px] mt-0.5 ${criticalLeft > 0 ? 'text-red-500' : 'text-gray-400'}`}>Critical Remaining</p>
          </div>
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4">
            <p className="font-primary text-2xl text-gray-600">{totalItems - doneItems}</p>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mt-0.5">Items Left</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 w-full bg-gray-100 rounded-full h-2.5">
          <div className={`h-2.5 rounded-full transition-all duration-700 ${readyToLaunch ? 'bg-emerald-500' : 'bg-accent'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-3">

        {/* Categories */}
        {cats.map(cat => {
          const done    = cat.items.filter(i => i.status === 'done' || i.status === 'na').length;
          const total   = cat.items.length;
          const catPct  = total > 0 ? Math.round(done / total * 100) : 0;
          const hasCrit = cat.items.some(i => i.critical && i.status === 'pending');
          const Icon    = cat.icon;
          const open    = expanded === cat.id;

          return (
            <div key={cat.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <button onClick={() => setExpanded(open ? '' : cat.id)}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors text-left">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center shrink-0`}>
                  <Icon className="text-white text-base" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-gray-900">{cat.title}</p>
                    {hasCrit && <span className="text-[9px] bg-red-100 text-red-600 font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full">Critical items pending</span>}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="flex-1 max-w-[200px] bg-gray-100 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full transition-all ${catPct === 100 ? 'bg-emerald-500' : 'bg-accent'}`} style={{ width: `${catPct}%` }} />
                    </div>
                    <p className="text-xs text-gray-400">{done}/{total}</p>
                  </div>
                </div>
                <div className={`text-xs transition-transform ${open ? 'rotate-90' : ''} text-gray-300`}>▶</div>
              </button>

              {open && (
                <div className="border-t border-gray-100">
                  <div className="flex items-center gap-3 px-6 py-3 bg-gray-50 border-b border-gray-100">
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mr-auto">Bulk actions:</p>
                    <button onClick={() => markAll(cat.id, 'done')} className="text-xs text-emerald-600 hover:underline font-medium">Mark all done</button>
                    <span className="text-gray-300">|</span>
                    <button onClick={() => markAll(cat.id, 'pending')} className="text-xs text-gray-400 hover:underline">Reset all</button>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {cat.items.map(item => (
                      <div key={item.id} className={`flex items-start gap-4 px-6 py-4 transition-colors hover:bg-gray-50/50 ${item.status==='done'?'bg-emerald-50/30':''}`}>
                        <StatusIcon status={item.status} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`text-sm font-medium ${item.status==='done'?'text-gray-400 line-through':'text-gray-800'}`}>{item.label}</p>
                            {item.critical && <span className="text-[9px] bg-red-100 text-red-600 font-tertiary uppercase tracking-[1px] px-1.5 py-0.5 rounded-full">Critical</span>}
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">{item.description}</p>
                          {(item.status !== 'pending' || item.note) && (
                            <input
                              value={item.note}
                              onChange={e => updateItem(cat.id, item.id, { note: e.target.value })}
                              placeholder="Add a note…"
                              className="mt-2 w-full max-w-sm border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-accent bg-white"
                            />
                          )}
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {(['done','pending','skipped','na'] as CheckItem['status'][]).map(s => (
                            <button key={s} onClick={() => updateItem(cat.id, item.id, { status: s })}
                              className={`px-2 py-1 rounded-lg text-[9px] font-tertiary uppercase tracking-[1px] transition-all
                                ${item.status===s
                                  ? s==='done'    ? 'bg-emerald-500 text-white shadow-sm'
                                  : s==='skipped' ? 'bg-amber-400 text-white shadow-sm'
                                  : s==='na'      ? 'bg-gray-400 text-white shadow-sm'
                                  : 'bg-gray-200 text-gray-700'
                                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}>
                              {s === 'na' ? 'N/A' : s}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Sign-off panel */}
        <div className={`rounded-2xl border-2 shadow-sm p-6 ${readyToLaunch ? 'border-emerald-300 bg-emerald-50' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${readyToLaunch ? 'bg-emerald-500' : 'bg-gray-200'}`}>
              <FaRocket className={`text-base ${readyToLaunch ? 'text-white' : 'text-gray-400'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Deployment Sign-off</h3>
              <p className="text-xs text-gray-500">{readyToLaunch ? 'All critical items complete. Ready to go live!' : `Complete ${criticalLeft} critical item(s) before signing off`}</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Authorized By</label>
              <input value={signName} onChange={e=>setSignName(e.target.value)} placeholder="Full name and title"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white" />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Sign-off Date</label>
              <input type="date" value={signDate} onChange={e=>setSignDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white" />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => { if (!signName.trim()) { alert('Enter your name first'); return; } setSignedOff(true); }}
              disabled={!readyToLaunch || signedOff}
              className={`flex items-center gap-2 font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl transition-colors shadow-sm disabled:opacity-50
                ${signedOff ? 'bg-emerald-500 text-white' : 'bg-accent text-white hover:bg-accent/90'}`}>
              {signedOff ? <FaCheckCircle /> : <FaRocket />}
              {signedOff ? `Signed off by ${signName}` : 'Sign Off & Go Live'}
            </button>
            <button onClick={exportReport} className="flex items-center gap-2 border border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
              <FaPrint className="text-xs" /> Print Report
            </button>
          </div>
          {signedOff && (
            <div className="mt-4 flex items-center gap-3 bg-emerald-100 border border-emerald-200 rounded-xl px-4 py-3">
              <FaCheckCircle className="text-emerald-600 text-xl shrink-0" />
              <div>
                <p className="text-sm font-semibold text-emerald-800">System officially signed off for production deployment</p>
                <p className="text-xs text-emerald-600">{signName} · {signDate} · {pct}% checklist complete</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
