/**
 * Staff Login — ONE login page for all roles.
 * After login each role is auto-redirected to their own portal section.
 *
 * Role → Home:
 *   admin              →  /admin            (full dashboard)
 *   manager            →  /admin            (full dashboard)
 *   receptionist       →  /admin/front-office
 *   restaurant_manager →  /admin/restaurant-orders
 *   hr_officer         →  /admin/hr
 */
import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { ROLE_HOME } from '../../components/PrivateRoute';
import type { StaffRole } from '../../components/PrivateRoute';
import {
  FaEnvelope, FaLock, FaArrowRight,
  FaUserShield, FaUserTie, FaUtensils, FaIdCard, FaConciergeBell, FaCheck,
} from 'react-icons/fa';

// ── Real Employee Accounts (Existing in HR System) ──────────────────────────
const DEMOS = [
  // ── Management & Admin ────────────────────────────────────────────────────
  {
    name:     'System Administrator',
    email:    'admin@hotel.com',
    empId:    '',
    password: 'admin123',
    label:    'System Administrator',
    sublabel: 'Full access — all modules & configurations',
    role:     'admin' as StaffRole,
    icon:     FaUserShield,
    color:    'text-accent',
  },
  {
    name:     'Restaurant Manager',
    email:    'restaurant@hotel.com',
    empId:    '',
    password: 'restaurant123',
    label:    'Restaurant Manager',
    sublabel: 'Orders · Kitchen · Menu · Tables · Room Service',
    role:     'restaurant_manager' as StaffRole,
    icon:     FaUtensils,
    color:    'text-orange-400',
  },
  {
    name:     'Meron Bekele',
    email:    'meron@bloomhotel.com',
    empId:    'EMP-004',
    password: 'Meron@123',
    label:    'HR Officer',
    sublabel: 'EMP-004 · HR Operations · Employees · Leaves · Attendance',
    role:     'hr_officer' as StaffRole,
    icon:     FaIdCard,
    color:    'text-purple-400',
  },
  {
    name:     'Dawit Haile',
    email:    'dawit@bloomhotel.com',
    empId:    'EMP-003',
    password: 'Dawit@123',
    label:    'Restaurant Manager',
    sublabel: 'EMP-003 · Chef · Restaurant Operations · Menu & Orders',
    role:     'restaurant_manager' as StaffRole,
    icon:     FaUtensils,
    color:    'text-orange-400',
  },
  {
    name:     'Kebede Alemu',
    email:    'kebede@bloomhotel.com',
    empId:    'EMP-005',
    password: 'Kebede@123',
    label:    'Security Supervisor',
    sublabel: 'EMP-005 · Security Department · Staff Access Level',
    role:     'staff' as StaffRole,
    icon:     FaUserShield,
    color:    'text-blue-400',
  },
  
  // ── Front Office Staff ────────────────────────────────────────────────────
  {
    name:     'Abebe Girma',
    email:    'abebe@bloomhotel.com',
    empId:    'EMP-001',
    password: 'Abebe@123',
    label:    'Front Office Staff',
    sublabel: 'EMP-001 · Receptionist · Guest Services · Active Employee',
    role:     'staff' as StaffRole,
    icon:     FaConciergeBell,
    color:    'text-green-400',
  },
  {
    name:     'Tigist Worku',
    email:    'tigist@bloomhotel.com',
    empId:    'EMP-006',
    password: 'Tigist@123',
    label:    'Front Office Receptionist',
    sublabel: 'EMP-006 · Front Desk · Tourism Graduate · Active',
    role:     'staff' as StaffRole,
    icon:     FaConciergeBell,
    color:    'text-teal-400',
  },
  
  // ── Housekeeping & Support Staff ──────────────────────────────────────────
  {
    name:     'Sara Tadesse',
    email:    'sara@bloomhotel.com',
    empId:    'EMP-002',
    password: 'Sara@123',
    label:    'Housekeeping Staff',
    sublabel: 'EMP-002 · Room Services · Hotel Management Graduate',
    role:     'staff' as StaffRole,
    icon:     FaConciergeBell,
    color:    'text-pink-400',
  },
  {
    name:     'Hana Girma',
    email:    'hana@bloomhotel.com',
    empId:    'EMP-008',
    password: 'Hana@123',
    label:    'Housekeeping Staff (On Leave)',
    sublabel: 'EMP-008 · Currently On Leave · Hotel Insurance',
    role:     'staff' as StaffRole,
    icon:     FaConciergeBell,
    color:    'text-rose-400',
  },
  
  // ── Test Roles (Additional) ────────────────────────────────────────────────
  {
    name:     'HR Manager',
    email:    'hrmanager@hotel.com',
    empId:    '',
    password: 'hr123',
    label:    'HR Manager',
    sublabel: 'Full HR Module Access · Training · Performance · Payroll',
    role:     'hr_manager' as StaffRole,
    icon:     FaIdCard,
    color:    'text-purple-600',
  },
  {
    name:     'Front Office Manager',
    email:    'frontmanager@hotel.com',
    empId:    '',
    password: 'front123',
    label:    'Front Office Manager',
    sublabel: 'Dashboard · Bookings · Rooms · Guests · Analytics',
    role:     'front_office_manager' as StaffRole,
    icon:     FaUserTie,
    color:    'text-blue-600',
  },
  {
    name:     'Receptionist',
    email:    'receptionist@hotel.com',
    empId:    '',
    password: 'reception123',
    label:    'Receptionist',
    sublabel: 'Front Office · Check-in/out · Guest Management',
    role:     'receptionist' as StaffRole,
    icon:     FaConciergeBell,
    color:    'text-green-600',
  },
];

function destForRole(role: string): string {
  return ROLE_HOME[role as StaffRole] ?? '/admin';
}

export default function AdminLogin() {
  const { adminLogin, currentAdmin, apiError, apiLoading } = useBooking();
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '';

  const [email,      setEmail]      = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [password,   setPassword]   = useState('');
  const [showPass,   setShowPass]   = useState(false);
  const [loginMode,  setLoginMode]  = useState<'email' | 'empId'>('email');
  const [error,      setError]      = useState('');
  const [filled,     setFilled]     = useState<string | null>(null);
  const [demoTab,    setDemoTab]    = useState<'all' | 'mgmt' | 'staff'>('all');
  const didRedirect  = useRef(false);

  // Clear any stale demo sessions when the login page loads —
  // this ensures a fresh real login attempt always gets a new token
  useEffect(() => {
    const hasToken  = !!localStorage.getItem('abh_access_token');
    const hasUser   = !!localStorage.getItem('abh_user');
    const isDemo    = hasUser && !hasToken;
    if (isDemo) {
      // Remove the demo user state so BookingContext resets cleanly
      localStorage.removeItem('abh_user');
    }
  }, []);

  // ── Hotel branding (logo + name) — loaded without auth ─────────────────
  const [hotelName,    setHotelName]    = useState('Bloom Addis Hotel');
  const [hotelLogoUrl, setHotelLogoUrl] = useState<string | null>(null);
  const [logoFailed,   setLogoFailed]   = useState(false);

  useEffect(() => {
    const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
    fetch(`${BASE}/config/hotel-settings/`)
      .then(r => r.ok ? r.json() : null)
      .then(hs => {
        if (!hs) return;
        if (hs.hotel_name) setHotelName(hs.hotel_name);

        // Resolve logo URL — derive backend origin from VITE_API_BASE_URL in prod
        const backendOrigin = BASE.startsWith('http')
          ? new URL(BASE).origin
          : (import.meta.env.DEV
              ? `${window.location.protocol}//${window.location.hostname}:8000`
              : window.location.origin);

        let logoUrl: string | null = null;
        if (hs.logo_image_url) {
          logoUrl = hs.logo_image_url;
        } else if (hs.logo_url && hs.logo_url.startsWith('http')) {
          logoUrl = hs.logo_url;
        } else if (hs.logo_image) {
          const path = String(hs.logo_image).startsWith('/') ? hs.logo_image : `/${hs.logo_image}`;
          logoUrl = `${backendOrigin}${path}`;
        } else if (hs.logo_url) {
          logoUrl = hs.logo_url;
        }
        setHotelLogoUrl(logoUrl);
      })
      .catch(() => { /* keep defaults */ });
  }, []);

  // After login, redirect to role-specific home (fires once per login event)
  useEffect(() => {
    if (!currentAdmin) { didRedirect.current = false; return; }
    if (didRedirect.current) return;
    didRedirect.current = true;
    const dest = destForRole(currentAdmin.role);
    // Never redirect back to the login page — that would create an infinite loop
    const isLoginPage = rawFrom === '/admin/login' || rawFrom === '/admin/login/';
    const safeFrom = !isLoginPage && rawFrom.startsWith(dest) ? rawFrom : dest;
    navigate(safeFrom, { replace: true });
  }, [currentAdmin, rawFrom, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Login with email or employee ID
    if (loginMode === 'empId') {
      adminLogin(employeeId.trim(), password, true); // Third param = use employee_id
    } else {
      adminLogin(email.trim(), password);
    }
  };

  const loginDemo = (acc: typeof DEMOS[0]) => {
    if (acc.empId) {
      setEmployeeId(acc.empId);
      setLoginMode('empId');
    } else {
      setEmail(acc.email);
      setLoginMode('email');
    }
    setPassword(acc.password);
    setError('');
    
    // Login with appropriate method
    if (acc.empId) {
      adminLogin(acc.empId, acc.password, true);
    } else {
      adminLogin(acc.email, acc.password);
    }
  };

  const displayError = error || apiError || '';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0f0c09 0%, #1a1208 50%, #0f0c09 100%)' }}>

      {/* Background dots */}
      <div className="absolute inset-0 opacity-5"
        style={{ backgroundImage: 'radial-gradient(#c9a86c 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-60" />
      <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-30" />

      <div className="w-full max-w-5xl relative z-10">

        {/* Brand */}
        <div className="text-center mb-8">
          {/* Logo — image if available, icon fallback */}
          <div className="inline-flex items-center justify-center mb-4">
            {hotelLogoUrl && !logoFailed ? (
              <img
                src={hotelLogoUrl}
                alt={hotelName}
                className="h-14 w-auto max-w-[180px] object-contain"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <div className="w-14 h-14 border-2 border-accent/40 bg-accent/10 flex items-center justify-center">
                <FaUserShield className="text-accent text-2xl" />
              </div>
            )}
          </div>
          <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-1.5">{hotelName}</p>
          <h1 className="font-primary text-3xl sm:text-4xl text-white mb-1">Staff Login</h1>
          <p className="text-white/40 text-sm font-tertiary">Sign in — you'll be redirected directly to your portal</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left: Manual sign-in card (immediately visible) */}
        <div className="lg:col-span-5 bg-white/4 border border-white/10 p-6 sm:p-7 rounded-xl">
          <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-5 flex items-center gap-2">
            <span className="flex-1 h-px bg-accent/25" />
            Staff Sign In
            <span className="flex-1 h-px bg-accent/25" />
          </p>
          
          {/* Login Mode Toggle */}
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setLoginMode('email')}
              className={`flex-1 py-2 px-3 text-xs font-tertiary uppercase tracking-[2px] border transition-all ${
                loginMode === 'email'
                  ? 'border-accent text-accent bg-accent/10'
                  : 'border-white/15 text-white/50 hover:border-white/30'
              }`}
            >
              Email Login
            </button>
            <button
              type="button"
              onClick={() => setLoginMode('empId')}
              className={`flex-1 py-2 px-3 text-xs font-tertiary uppercase tracking-[2px] border transition-all ${
                loginMode === 'empId'
                  ? 'border-accent text-accent bg-accent/10'
                  : 'border-white/15 text-white/50 hover:border-white/30'
              }`}
            >
              Employee ID
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {loginMode === 'email' ? (
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-white/40 mb-1.5">Email Address</label>
                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 text-sm pointer-events-none" />
                  <input type="email" required value={email}
                    onChange={e => { setEmail(e.target.value); setFilled(null); }}
                    placeholder="your@email.com"
                    className="w-full bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-accent transition-colors" />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-white/40 mb-1.5">Employee ID</label>
                <div className="relative">
                  <FaIdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 text-sm pointer-events-none" />
                  <input type="text" required value={employeeId}
                    onChange={e => { setEmployeeId(e.target.value); setFilled(null); }}
                    placeholder="EMP-001"
                    className="w-full bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-accent transition-colors uppercase" />
                </div>
              </div>
            )}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-white/40 mb-1.5">Password</label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 text-sm pointer-events-none" />
                <input type={showPass ? 'text' : 'password'} required value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 pl-11 pr-11 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-accent transition-colors" />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>
            {displayError && (
              <div className="bg-red-900/25 border border-red-500/25 px-4 py-3">
                <span className="text-red-400 text-xs">{displayError}</span>
              </div>
            )}
            <button type="submit" disabled={apiLoading}
              className="w-full h-[50px] bg-accent text-white font-tertiary uppercase tracking-[3px] text-sm flex items-center justify-center gap-2 hover:bg-accent-hover active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2">
              {apiLoading
                ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Signing in…</span>
                : <>Sign In <FaArrowRight className="text-xs" /></>}
            </button>
          </form>
        </div>

        {/* Right: Demo & Role Quick-Login Cards */}
        <div className="lg:col-span-7 border border-accent/25 rounded-xl overflow-hidden bg-white/[0.02]">
          <div className="bg-accent/10 px-5 py-3 border-b border-accent/20 flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="font-tertiary uppercase tracking-[3px] text-[11px] text-accent">
                Quick Role &amp; Demo Login
              </p>
              <p className="text-[10px] text-white/35 mt-0.5">{DEMOS.length} live accounts connected to backend</p>
            </div>
            <div className="flex gap-1">
              {([
                ['all',   'All'],
                ['mgmt',  'Management'],
                ['staff', 'Employees'],
              ] as const).map(([k, lbl]) => (
                <button key={k} type="button" onClick={() => setDemoTab(k)}
                  className={`px-2.5 py-1 text-[10px] font-tertiary uppercase tracking-[1.5px] border transition-colors ${
                    demoTab === k ? 'bg-accent text-white border-accent' : 'border-white/15 text-white/45 hover:text-white/80'
                  }`}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-white/5">
            {([
              {
                key: 'mgmt',
                label: 'Management & Administration',
                color: 'text-accent',
                accounts: DEMOS.filter(a => ['admin','hr_manager','front_office_manager','receptionist','hr_officer','restaurant_manager'].includes(a.role as string)),
              },
              {
                key: 'staff',
                label: 'Hotel Employees (Staff Portal)',
                color: 'text-emerald-400',
                accounts: DEMOS.filter(a => a.role === 'staff' && a.empId),
              },
            ] as const)
              .filter(g => demoTab === 'all' || demoTab === g.key)
              .map(group => (
                <div key={group.label}>
                  <div className="px-5 py-2 bg-white/5 border-b border-white/5">
                    <p className={`text-[9px] font-tertiary uppercase tracking-[2px] ${group.color}`}>{group.label}</p>
                  </div>
                  <div className="divide-y divide-white/5">
                    {group.accounts.map(acc => {
                      const Icon = acc.icon;
                      const fillKey = acc.empId || acc.email;
                      return (
                        <div key={acc.email}
                          className="flex items-center gap-3.5 px-5 py-3 hover:bg-white/6 transition-colors">
                          <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                            <Icon className={`${acc.color} text-sm`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-white text-sm font-medium truncate">{acc.name}</p>
                              {acc.empId && (
                                <span className="text-[9px] font-mono text-white/40 border border-white/15 px-1.5 py-0.5 rounded shrink-0">{acc.empId}</span>
                              )}
                            </div>
                            <p className={`text-[10px] font-tertiary uppercase tracking-[1px] truncate ${acc.color}`}>
                              {acc.label}
                            </p>
                            <p className="text-white/30 text-[10px] truncate">{acc.sublabel}</p>
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <button type="button"
                              onClick={() => {
                                if (acc.empId) { setEmployeeId(acc.empId); setLoginMode('empId'); }
                                else { setEmail(acc.email); setLoginMode('email'); }
                                setPassword(acc.password);
                                setFilled(fillKey);
                              }}
                              className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1.5 border transition-all
                                ${filled === fillKey ? 'border-accent text-accent bg-accent/10' : 'border-white/15 text-white/50 hover:border-accent/60 hover:text-accent/80'}`}>
                              {filled === fillKey ? <><FaCheck className="inline text-[8px] mr-0.5" />Filled</> : 'Fill'}
                            </button>
                            <button type="button" onClick={() => loginDemo(acc)}
                              className="text-[9px] font-tertiary uppercase tracking-[1px] bg-accent text-white px-3 py-1.5 hover:bg-accent-hover active:scale-95 transition-all flex items-center gap-1">
                              Login <FaArrowRight className="text-[7px]" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>

          <div className="px-5 py-2.5 bg-white/3 border-t border-white/10 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-tertiary text-white/35">
            <span>Admin: <strong className="text-white/60">admin123</strong></span>
            <span>Managers: <strong className="text-white/60">hr123 · front123 · reception123 · restaurant123</strong></span>
            <span>Employees: <strong className="text-white/60">Firstname@123</strong></span>
          </div>
        </div>
        </div>

        <div className="flex justify-center mt-6">
          <Link to="/" className="text-[10px] font-tertiary uppercase tracking-[3px] text-white/25 hover:text-accent/80 transition-colors">
            ← Back to Website
          </Link>
        </div>
      </div>
    </div>
  );
}
