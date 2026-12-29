import { Link, NavLink, Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useChat } from '../../context/ChatContext';
import { useState, useEffect, type ComponentType } from 'react';
import {
  FaTachometerAlt, FaCalendarCheck, FaUsers, FaBed,
  FaSignOutAlt, FaBars, FaTimes, FaChartBar,
  FaCog, FaUserShield, FaFileAlt, FaArrowRight, FaChevronDown,
  FaHotel, FaUtensils, FaUserCog, FaChair, FaShoppingCart, FaQrcode, FaClock,
  FaDollarSign, FaDoorOpen, FaDownload, FaChartLine, FaHistory, FaShieldAlt,
  FaCheckSquare, FaUpload, FaBell, FaUserCheck, FaGraduationCap,
  FaLayerGroup, FaRocket, FaUserPlus, FaIdCard, FaComments, FaTag, FaAward,
  FaStore, FaImages,
} from 'react-icons/fa';
import { RequireRole, canAccess, ROLE_HOME, DB_PERM_TO_PAGES } from '../../components/PrivateRoute';
import type { StaffRole } from '../../components/PrivateRoute';
import { RestaurantProvider } from '../../context/RestaurantContext';
import { HRProvider } from '../../context/HRContext';
import AdminBookings      from './AdminBookings';
import AdminGuests        from './AdminGuests';
import AdminRooms         from './AdminRooms';
import AdminAnalytics     from './AdminAnalytics';
import AdminAnalyticsDashboard from './AdminAnalyticsDashboard';
import AdminSettings      from './AdminSettings';
import AdminHRConfig      from './AdminHRConfig';
import AdminRestaurantConfig from './AdminRestaurantConfig';
import AdminFrontOfficeConfig from './AdminFrontOfficeConfig';
import AdminSystemMonitor from './AdminSystemMonitor';
import AdminDataExport    from './AdminDataExport';
import AdminAuditLog      from './AdminAuditLog';
import ConfigBackupRestore from './ConfigBackupRestore';
import AdminBulkOperations from './AdminBulkOperations';
import AdminDataImport    from './AdminDataImport';
import AdminNotificationManagement from './AdminNotificationManagement';
import AdminPackages        from './AdminPackages';
import AdminStaff         from './AdminStaff';
import AdminReports       from './AdminReports';
import AdminBilling       from './AdminBilling';
import AdminAccounts      from './AdminAccounts';
import AdminRolePermissions from './AdminRolePermissions';
import AdminFingerprintConfig from './AdminFingerprintConfig';
import AdminMessagingConfig from './AdminMessagingConfig';
import AdminPressAwards   from './AdminPressAwards';
import AdminGallery       from './AdminGallery';
import FrontOffice        from './FrontOffice';
import AdminLiveSupport   from './AdminLiveSupport';
import { ChatNotificationBar } from '../../components';
import MenuManagement       from '../restaurant/MenuManagement';
import TableManagement     from '../restaurant/TableManagement';
import OrderManagement     from '../restaurant/OrderManagement';
import QRCodeManager       from '../restaurant/QRCodeManager';
import RestaurantReports   from '../restaurant/RestaurantReports';
import RestaurantSettings  from '../restaurant/RestaurantSettings';
import RestaurantHome      from '../restaurant/RestaurantHome';
import OutletManagement    from '../restaurant/OutletManagement';
import MenusPage           from '../restaurant/MenusPage';
import VariantsPage        from '../restaurant/VariantsPage';
import ModifiersPage       from '../restaurant/ModifiersPage';
import CombosPage          from '../restaurant/CombosPage';
import PricingPage         from '../restaurant/PricingPage';
import PromotionsPage      from '../restaurant/PromotionsPage';
import MenuSchedulingPage  from '../restaurant/MenuSchedulingPage';
import FloorPlanPage       from '../restaurant/FloorPlanPage';
import ReservationsPage    from '../restaurant/ReservationsPage';
import OrderTrackingPage   from '../restaurant/OrderTrackingPage';
import RoomServicePage     from '../restaurant/RoomServicePage';
import KDSPage             from '../restaurant/KDSPage';
import KitchenStationsPage from '../restaurant/KitchenStationsPage';
import HRDashboard    from '../hr/HRDashboard';
import HREmployees    from '../hr/HREmployees';
import HREmployeeDetail from '../hr/HREmployeeDetail';
import HRAttendance   from '../hr/HRAttendance';
import HRMonitor      from '../hr/HRMonitor';
import HRDevices      from '../hr/HRDevices';
import HRLeaves       from '../hr/HRLeaves';
import HRReports      from '../hr/HRReports';
import HRShifts       from '../hr/HRShifts';
import HRPayroll      from '../hr/HRPayroll';
import HRTrainingManagement from '../hr/HRTrainingManagement';
import HREmployeeOnboarding from '../hr/HREmployeeOnboarding';
import HRCalendar    from '../hr/HRCalendar';
import HRAnalytics from '../hr/HRAnalytics';
import HREmployeeDocuments from '../hr/HREmployeeDocuments';
import AdminHRAccess from './AdminHRAccess';
import AdminEmployeeAttributes from './AdminEmployeeAttributes';
import AdminDeploymentConfirm from './AdminDeploymentConfirm';
import HREmployeeProfile from '../hr/HREmployeeProfile';
import MyLeave from '../hr/MyLeave';
import HRRecruitment from '../hr/HRRecruitment';
import HRIdCard from '../hr/HRIdCard';
import HRLoans from '../hr/HRLoans';

// ── Admin Home ──────────────────────────────────────────────────────────────────
function AdminHome() {
  const { bookings, guests, currentAdmin, refreshBookings } = useBooking();
  const role  = currentAdmin?.role ?? 'manager';
  const today = new Date().toISOString().split('T')[0];
  const now   = new Date();
  const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const [dashStats, setDashStats] = useState<import('../../api').AdminDashboardStats | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    import('../../api').then(api => { api.fetchAdminDashboard().then(setDashStats).catch(() => {}); });
  }, []);
  useEffect(() => { refreshBookings(); }, []); // eslint-disable-line
  useEffect(() => { const id = setInterval(() => setTick(t => t+1), 60000); return () => clearInterval(id); }, []);

  const paid          = bookings.filter(b => b.paymentStatus === 'paid');
  const totalRevenue  = dashStats?.total_revenue ?? paid.reduce((a, b) => a + b.totalPrice, 0);
  const inHouse       = bookings.filter(b => b.status === 'checked-in').length;
  const confirmedCnt  = bookings.filter(b => b.status === 'confirmed').length;
  const pendingCnt    = bookings.filter(b => b.status === 'pending').length;
  const arrToday      = bookings.filter(b => b.checkIn  === today && (b.status === 'confirmed' || b.status === 'pending'));
  const depToday      = bookings.filter(b => b.checkOut === today && (b.status === 'confirmed' || b.status === 'checked-in'));
  const recent        = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  // Occupancy estimate (in-house / total confirmed capacity)
  const totalRoomQty  = 42; // matches DB total physical rooms
  const occupancyPct  = Math.min(100, Math.round((inHouse / totalRoomQty) * 100));

  const ALL_QUICK_ACTIONS = [
    { label: 'Front Office', to: '/admin/front-office', icon: FaHotel,         color: 'bg-accent',       desc: 'Check-in · Check-out',   page: 'front-office' },
    { label: 'Live Support', to: '/admin/live-support', icon: FaComments,      color: 'bg-emerald-600',  desc: 'Guest chat · Messages',  page: 'live-support' },
    { label: 'Bookings',     to: '/admin/bookings',     icon: FaCalendarCheck, color: 'bg-blue-600',     desc: 'All reservations',       page: 'bookings'     },
    { label: 'Billing',      to: '/admin/billing',      icon: FaDollarSign,    color: 'bg-violet-600',   desc: 'Folio · Charges',        page: 'billing'      },
    { label: 'Guests',       to: '/admin/guests',       icon: FaUsers,         color: 'bg-purple-600',   desc: 'Guest profiles',         page: 'guests'       },
    { label: 'Rooms',        to: '/admin/rooms',        icon: FaBed,           color: 'bg-teal-600',     desc: 'Room types · Units',     page: 'rooms'        },
    { label: 'Reports',      to: '/admin/reports',      icon: FaFileAlt,       color: 'bg-rose-600',     desc: 'Analytics · Export',     page: 'reports'      },
  ];
  const quickActions = ALL_QUICK_ACTIONS.filter(a => canAccess(role, a.page));

  const STATUS_CFG = {
    'confirmed':   { label: 'Confirmed',   bg: 'bg-green-100',  text: 'text-green-700'  },
    'pending':     { label: 'Pending',     bg: 'bg-amber-100',  text: 'text-amber-700'  },
    'checked-in':  { label: 'In House',    bg: 'bg-blue-100',   text: 'text-blue-700'   },
    'checked-out': { label: 'Checked Out', bg: 'bg-gray-100',   text: 'text-gray-500'   },
    'cancelled':   { label: 'Cancelled',   bg: 'bg-red-100',    text: 'text-red-600'    },
  } as Record<string,{label:string;bg:string;text:string}>;

  const PAY_CFG = {
    'paid':     { label: 'Paid',     cls: 'text-green-600' },
    'unpaid':   { label: 'Unpaid',   cls: 'text-amber-600' },
    'refunded': { label: 'Refunded', cls: 'text-sky-600'   },
  } as Record<string,{label:string;cls:string}>;

  // SVG occupancy ring params
  const R = 42; const C = 2 * Math.PI * R;
  const dashArr = (occupancyPct / 100) * C;

  return (
    <div className="space-y-6 pb-8">

      {/* ── Header bar ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[10px] font-tertiary uppercase tracking-[4px] text-accent mb-0.5">Bloom Addis Hotel</p>
          <h1 className="font-primary text-3xl text-gray-900 leading-tight">Property Overview</h1>
          <p className="text-sm text-gray-400 mt-1">{dateStr} · {timeStr}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[10px] text-green-500 font-tertiary uppercase tracking-[2px] bg-green-50 border border-green-200 px-3 py-2 rounded-xl">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Live
          </div>
          <Link to="/admin/front-office"
            className="flex items-center gap-1.5 text-[11px] font-bold font-tertiary uppercase tracking-[2px] px-4 py-2 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors">
            <FaHotel className="text-[10px]" /> Front Desk
          </Link>
        </div>
      </div>

      {/* ── Primary KPI strip ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Arrivals Today',
            value: arrToday.length,
            sub: arrToday.length === 1 ? '1 guest arriving' : arrToday.length + ' guests arriving',
            icon: '✈',
            bg: 'from-accent to-amber-700',
            text: 'text-white',
            to: '/admin/front-office',
          },
          {
            label: 'In House',
            value: inHouse,
            sub: occupancyPct + '% occupancy',
            icon: '🛏',
            bg: 'from-blue-600 to-blue-800',
            text: 'text-white',
            to: '/admin/bookings',
          },
          {
            label: 'Departures Today',
            value: depToday.length,
            sub: 'guests checking out',
            icon: '🚪',
            bg: 'from-slate-600 to-slate-800',
            text: 'text-white',
            to: '/admin/front-office',
          },
          {
            label: 'Today Revenue',
            value: '$' + Math.round(totalRevenue / 1000) + 'k',
            sub: paid.length + ' paid bookings',
            icon: '💰',
            bg: 'from-emerald-600 to-emerald-800',
            text: 'text-white',
            to: '/admin/reports',
          },
        ].map(k => (
          <Link key={k.label} to={k.to}
            className={'relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all ' + k.bg}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-white/70 text-[10px] font-tertiary uppercase tracking-[2px] mb-1">{k.label}</p>
                <p className={'font-primary text-4xl font-bold leading-none mb-1 ' + k.text}>{k.value}</p>
                <p className="text-white/60 text-xs">{k.sub}</p>
              </div>
              <span className="text-3xl opacity-30">{k.icon}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* ── Secondary KPI row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Confirmed',     value: confirmedCnt, color: 'text-green-700',  bg: 'bg-green-50',  border: 'border-green-100' },
          { label: 'Pending',       value: pendingCnt,   color: 'text-amber-700',  bg: 'bg-amber-50',  border: 'border-amber-100' },
          { label: 'Total Guests',  value: guests.length,color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-100'},
          { label: 'All Bookings',  value: bookings.length,color:'text-blue-700',  bg: 'bg-blue-50',   border: 'border-blue-100'  },
        ].map(s => (
          <div key={s.label} className={'rounded-2xl border p-4 ' + s.bg + ' ' + s.border}>
            <p className={'font-primary text-2xl font-bold ' + s.color}>{s.value}</p>
            <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Main content: 3-column layout ── */}
      <div className="grid lg:grid-cols-3 gap-6">

        {/* ── Left 2 cols: Activity ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Quick actions */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-4">Quick Actions</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {quickActions.map(a => (
                <Link key={a.to} to={a.to}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl border border-gray-100 hover:border-accent/30 hover:bg-gray-50/80 hover:shadow-sm transition-all group text-center">
                  <div className={'w-10 h-10 rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-sm ' + a.color}>
                    <a.icon className="text-sm" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-gray-700 leading-tight">{a.label}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5 hidden sm:block">{a.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Arrivals + Departures split */}
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Arrivals */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <p className="text-sm font-bold text-gray-800">Arrivals</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-green-100 text-green-700">{arrToday.length} today</span>
              </div>
              {arrToday.length === 0 ? (
                <p className="text-center py-8 text-xs text-gray-300 font-tertiary uppercase tracking-[2px]">No arrivals today</p>
              ) : (
                <div className="divide-y divide-gray-50 max-h-52 overflow-y-auto">
                  {arrToday.map(b => {
                    const s = STATUS_CFG[b.status] ?? STATUS_CFG.pending;
                    return (
                      <div key={b.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50/60 transition-colors">
                        <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {b.guestName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-800 truncate">{b.guestName}</p>
                          <p className="text-[10px] text-gray-400 truncate">{b.roomName}</p>
                        </div>
                        <span className={'text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 ' + s.bg + ' ' + s.text}>{s.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Departures */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <p className="text-sm font-bold text-gray-800">Departures</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-blue-100 text-blue-700">{depToday.length} today</span>
              </div>
              {depToday.length === 0 ? (
                <p className="text-center py-8 text-xs text-gray-300 font-tertiary uppercase tracking-[2px]">No departures today</p>
              ) : (
                <div className="divide-y divide-gray-50 max-h-52 overflow-y-auto">
                  {depToday.map(b => (
                    <div key={b.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50/60 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {b.guestName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800 truncate">{b.guestName}</p>
                        <p className="text-[10px] text-gray-400 truncate">{b.roomName}</p>
                      </div>
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 shrink-0">Out</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent bookings */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
              <p className="text-sm font-bold text-gray-800">Recent Bookings</p>
              <Link to="/admin/bookings"
                className="text-[10px] font-bold font-tertiary uppercase tracking-[2px] text-accent hover:underline flex items-center gap-1">
                View all <FaArrowRight className="text-[9px]" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead>
                  <tr className="bg-gray-50/80 text-left">
                    {['Guest','Room','Check-In','Total','Status','Payment'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recent.map((b, i) => {
                    const s = STATUS_CFG[b.status] ?? STATUS_CFG.pending;
                    const p = PAY_CFG[b.paymentStatus]  ?? PAY_CFG.unpaid;
                    return (
                      <tr key={b.id} className={'border-t border-gray-50 hover:bg-gray-50/60 transition-colors ' + (i%2===0?'':'bg-gray-50/20')}>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-accent/15 text-accent text-xs flex items-center justify-center font-bold shrink-0">
                              {b.guestName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-gray-800 truncate max-w-[100px]">{b.guestName}</p>
                              <p className="text-[9px] text-gray-400 font-mono">{b.confirmationCode.slice(-6)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap max-w-[100px] truncate">{b.roomName}</td>
                        <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">{b.checkIn}</td>
                        <td className="px-4 py-2.5 text-xs font-bold text-accent whitespace-nowrap"></td>
                        <td className="px-4 py-2.5">
                          <span className={'text-[9px] font-bold px-2 py-0.5 rounded-full ' + s.bg + ' ' + s.text}>{s.label}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={'text-[10px] font-bold ' + p.cls}>{p.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {recent.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-gray-300">No bookings yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── Right col: Occupancy + Status summary ── */}
        <div className="space-y-5">

          {/* Occupancy ring */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-5">Occupancy</p>
            <div className="flex flex-col items-center">
              <div className="relative w-36 h-36 mb-4">
                <svg viewBox="0 0 100 100" className="w-36 h-36 -rotate-90">
                  <circle cx="50" cy="50" r={R} fill="none" stroke="#f3f4f6" strokeWidth="8" />
                  <circle cx="50" cy="50" r={R} fill="none" stroke="#a37d4c"
                    strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={dashArr + ' ' + (C - dashArr)}
                    style={{ transition: 'stroke-dasharray 1s ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="font-primary text-3xl font-bold text-gray-900 leading-none">{occupancyPct}%</p>
                  <p className="text-[10px] text-gray-400 mt-1">Occupied</p>
                </div>
              </div>
              <div className="w-full space-y-2">
                {[
                  { label: 'In House',   value: inHouse,              color: 'bg-accent'       },
                  { label: 'Available',  value: Math.max(0,totalRoomQty-inHouse), color: 'bg-green-500'  },
                  { label: 'Arriving',   value: arrToday.length,      color: 'bg-amber-500'    },
                  { label: 'Departing',  value: depToday.length,      color: 'bg-blue-500'     },
                ].map(r => (
                  <div key={r.label} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={'w-2 h-2 rounded-full shrink-0 ' + r.color} />
                      <span className="text-gray-500">{r.label}</span>
                    </div>
                    <span className="font-bold text-gray-800">{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Booking status breakdown */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-4">Booking Status</p>
            <div className="space-y-3">
              {[
                { label: 'Confirmed',   count: confirmedCnt,                                         color: '#10b981' },
                { label: 'In House',    count: inHouse,                                              color: '#3b82f6' },
                { label: 'Pending',     count: pendingCnt,                                           color: '#f59e0b' },
                { label: 'Cancelled',   count: bookings.filter(b=>b.status==='cancelled').length,    color: '#ef4444' },
                { label: 'Checked Out', count: bookings.filter(b=>b.status==='checked-out').length,  color: '#6b7280' },
              ].map(s => {
                const pct = bookings.length > 0 ? (s.count / bookings.length) * 100 : 0;
                return (
                  <div key={s.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-500">{s.label}</span>
                      <span className="font-bold text-gray-700">{s.count}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: pct + '%', backgroundColor: s.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Revenue card */}
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-white/50 mb-3">Total Revenue</p>
            <p className="font-primary text-4xl font-bold text-white mb-1"></p>
            <p className="text-white/50 text-xs">{paid.length} paid booking{paid.length!==1?'s':''}</p>
            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-white/50">Avg per booking</span>
              <span className="font-bold text-white"></span>
            </div>
            <Link to="/admin/reports"
              className="mt-3 flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold font-tertiary uppercase tracking-[2px] transition-colors">
              <FaFileAlt className="text-[9px]" /> View Reports
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}


// ── Sidebar — defined OUTSIDE AdminDashboard so it never remounts on re-renders ──
interface NavItem {
  to:      string;
  label:   string;
  icon:    ComponentType<{ className?: string }>;
  end:     boolean;
  page:    string;
  section: 'hotel' | 'restaurant' | 'hr' | 'system';
}

const RESTAURANT_TAB_GROUPS: {
  parentTo: string;
  tabs: { to: string; label: string; page: string }[];
}[] = [
  {
    parentTo: '/admin/restaurant-dashboard',
    tabs: [
      { to: '/admin/restaurant-dashboard', label: 'Dashboard', page: 'restaurant-dashboard' },
      { to: '/admin/restaurant-outlets',   label: 'Outlets',   page: 'restaurant-outlets' },
      { to: '/admin/restaurant-reports',   label: 'Reports',   page: 'restaurant-reports' },
      { to: '/admin/restaurant-settings',  label: 'Settings',  page: 'restaurant-settings' },
    ],
  },
  {
    parentTo: '/admin/restaurant-menu',
    tabs: [
      { to: '/admin/restaurant-menu',       label: 'Menu Items',    page: 'restaurant-menu' },
      { to: '/admin/restaurant-menus',      label: 'Named Menus',   page: 'restaurant-menus' },
      { to: '/admin/restaurant-variants',   label: 'Variants',      page: 'restaurant-variants' },
      { to: '/admin/restaurant-modifiers',  label: 'Modifiers',     page: 'restaurant-modifiers' },
      { to: '/admin/restaurant-combos',     label: 'Combos',        page: 'restaurant-combos' },
      { to: '/admin/restaurant-pricing',    label: 'Pricing Rules', page: 'restaurant-pricing' },
      { to: '/admin/restaurant-promotions', label: 'Promotions',    page: 'restaurant-promotions' },
      { to: '/admin/restaurant-scheduling', label: 'Menu Schedule', page: 'restaurant-scheduling' },
    ],
  },
  {
    parentTo: '/admin/restaurant-tables',
    tabs: [
      { to: '/admin/restaurant-tables', label: 'Tables',     page: 'restaurant-tables' },
      { to: '/admin/restaurant-floor',  label: 'Floor Plan', page: 'restaurant-floor' },
    ],
  },
  {
    parentTo: '/admin/restaurant-room-service',
    tabs: [
      { to: '/admin/restaurant-room-service', label: 'Room Service',   page: 'restaurant-room-service' },
      { to: '/admin/restaurant-orders',       label: 'Orders',         page: 'restaurant-orders' },
      { to: '/admin/restaurant-tracking',     label: 'Order Tracking', page: 'restaurant-tracking' },
      { to: '/admin/restaurant-kds',          label: 'Kitchen (KDS)',  page: 'restaurant-kds' },
      { to: '/admin/restaurant-stations',     label: 'K. Stations',    page: 'restaurant-stations' },
    ],
  },
];

interface SidebarProps {
  sidebarOpen:         boolean;
  setSidebarOpen:      (v: boolean) => void;
  sidebarCollapsed?:   boolean;
  setSidebarCollapsed?:(v: boolean) => void;
  navItems:            NavItem[];
  currentAdmin:        { name: string; role: string };
  totalUnread:         number;
}

function AdminSidebar({ sidebarOpen, setSidebarOpen, sidebarCollapsed = false, setSidebarCollapsed, navItems, currentAdmin, totalUnread }: SidebarProps) {
  const { pathname } = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Restaurant: true,
    'Human Resources': true,
    'My Portal': true,
    'System Administration': true,
  });

  // Split into sections — only render a section if it has at least one item
  const hotelItems      = navItems.filter(n => n.section === 'hotel');
  const restaurantItems = navItems.filter(n => n.section === 'restaurant');
  const hrItems         = navItems.filter(n => n.section === 'hr');
  const systemItems     = navItems.filter(n => n.section === 'system');

  const collapsed = sidebarCollapsed;

  const isGroupRouteActive = (to: string) => {
    const group = RESTAURANT_TAB_GROUPS.find(g => g.parentTo === to);
    return group ? group.tabs.some(t => pathname === t.to || pathname.startsWith(`${t.to}/`)) : false;
  };

  const NavGroup = ({ label, items }: { label: string; items: NavItem[] }) => {
    if (items.length === 0) return null;
    const isOpen = openGroups[label] ?? true;
    return (
      <>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setOpenGroups(prev => ({ ...prev, [label]: !isOpen }))}
            className="w-full flex items-center justify-between px-6 pt-5 pb-1.5 text-[9px] font-tertiary uppercase tracking-[3px] text-slate-500 hover:text-slate-300 transition-colors select-none"
          >
            <span>{label}</span>
            <FaChevronDown className={`text-[9px] transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`} />
          </button>
        )}
        {collapsed && <div className="pt-4 pb-1 mx-auto w-5 border-t border-white/10" />}
        {(collapsed || isOpen) && items.map(({ to, label: itemLabel, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)}
            title={collapsed ? itemLabel : undefined}
            className={({ isActive }) => {
              const active = isActive || isGroupRouteActive(to);
              return `flex items-center gap-3 transition-all relative
               ${collapsed
                 ? 'justify-center px-0 py-3.5 mx-2 rounded-xl'
                 : 'px-6 py-3.5'}
               text-xs font-tertiary uppercase tracking-[2px]
               ${active
                 ? 'bg-accent text-white shadow-sm'
                 : 'text-slate-400 hover:text-white hover:bg-white/8'}`;
            }}>
            <Icon className="text-sm shrink-0" />
            {!collapsed && <span>{itemLabel}</span>}
            {!collapsed && to === '/admin/front-office' && totalUnread > 0 && (
              <span className="ml-auto w-5 h-5 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold animate-bounce">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
            {collapsed && to === '/admin/front-office' && totalUnread > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[8px] flex items-center justify-center font-bold">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
            {!collapsed && to === '/admin/live-support' && totalUnread > 0 && (
              <span className="ml-auto w-5 h-5 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold animate-bounce">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
            {collapsed && to === '/admin/live-support' && totalUnread > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[8px] flex items-center justify-center font-bold">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
          </NavLink>
        ))}
      </>
    );
  };

  // Determine section label based on content — removed, now using explicit sections

  return (
    <div className={`
      fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300
      h-screen overflow-y-auto overflow-x-hidden admin-scroll
      lg:translate-x-0 lg:static lg:flex lg:h-screen lg:sticky lg:top-0
      ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      ${collapsed ? 'w-16' : 'w-48'}
    `}
      style={{ background: '#1e293b' }}>

      {/* Logo + collapse toggle */}
      <div className={`border-b border-white/10 flex items-center justify-between ${collapsed ? 'px-2 py-5' : 'px-6 py-5'}`}>
        {!collapsed && (
          <div className="min-w-0">
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-1 truncate">Bloom Addis Hotel</p>
            <p className="font-primary text-white text-xl">
              {currentAdmin.role === 'staff' ? 'Employee Portal' : 'Admin Portal'}
            </p>
          </div>
        )}
        {collapsed && (
          <div className="flex flex-col items-center w-full gap-1">
            <span className="text-accent text-[8px] font-tertiary uppercase tracking-[2px] text-center leading-none">BAH</span>
          </div>
        )}
        {/* Collapse toggle — desktop only */}
        <button
          onClick={() => setSidebarCollapsed?.(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden lg:flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0
            ${collapsed ? 'w-10 h-10 mx-auto' : 'w-7 h-7 ml-2'}`}>
          {collapsed
            ? <span className="text-base font-bold leading-none">›</span>
            : <span className="text-base font-bold leading-none">‹</span>
          }
        </button>
      </div>

      {/* Nav — grouped by section */}
      <nav className="flex-1 py-1 overflow-y-auto admin-scroll">
        {/* Hotel Operations — no section label, items appear directly */}
        {hotelItems.length > 0 && (
          <>
            {collapsed && <div className="pt-4 pb-1 mx-auto w-5 border-t border-white/10" />}
            {hotelItems.map(({ to, label: itemLabel, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)}
                title={collapsed ? itemLabel : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 transition-all relative
                   ${collapsed
                     ? 'justify-center px-0 py-3.5 mx-2 rounded-xl'
                     : 'px-6 py-3.5'}
                   text-xs font-tertiary uppercase tracking-[2px]
                   ${isActive
                     ? 'bg-accent text-white shadow-sm'
                     : 'text-slate-400 hover:text-white hover:bg-white/8'}`}>
                <Icon className="text-sm shrink-0" />
                {!collapsed && <span>{itemLabel}</span>}
                {!collapsed && to === '/admin/front-office' && totalUnread > 0 && (
                  <span className="ml-auto w-5 h-5 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold animate-bounce">
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </span>
                )}
                {collapsed && to === '/admin/front-office' && totalUnread > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[8px] flex items-center justify-center font-bold">
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </span>
                )}
                {!collapsed && to === '/admin/live-support' && totalUnread > 0 && (
                  <span className="ml-auto w-5 h-5 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold animate-bounce">
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </span>
                )}
                {collapsed && to === '/admin/live-support' && totalUnread > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[8px] flex items-center justify-center font-bold">
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </span>
                )}
              </NavLink>
            ))}
          </>
        )}
        {restaurantItems.length > 0 && !collapsed && (
          <div className="mx-6 my-3 border-t border-white/10" />
        )}
        <NavGroup label="Restaurant" items={restaurantItems} />
        {hrItems.length > 0 && !collapsed && (
          <div className="mx-6 my-3 border-t border-white/10" />
        )}
        <NavGroup label={hrItems.some(i => i.page === 'my-leave') && hrItems.length <= 3 ? 'My Portal' : 'Human Resources'} items={hrItems} />
        {systemItems.length > 0 && !collapsed && (
          <div className="mx-6 my-3 border-t border-white/10" />
        )}
        <NavGroup label="System Administration" items={systemItems} />
      </nav>
    </div>
  );
}

// ── Main Layout ──────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { currentAdmin, adminLogout } = useBooking();
  const { totalUnread } = useChat();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('admin_sidebar_collapsed') === '1'; }
    catch { return false; }
  });
  const [profileOpen, setProfileOpen] = useState(false);

  // Refresh role permissions on mount and whenever the window regains focus
  // or the tab becomes visible — so sidebar updates immediately after an admin
  // changes this role's permissions, even mid-session.
  const { refreshRolePermissions } = useBooking();
  useEffect(() => {
    refreshRolePermissions();
    const onFocus = () => refreshRolePermissions();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshRolePermissions();
    };
    // Poll every 30 s so the sidebar always reflects the latest DB permissions
    // without requiring a focus change (e.g., admin saves perms in same tab).
    const pollInterval = setInterval(() => refreshRolePermissions(), 30_000);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Safety net redirect — RequireAdmin in App.tsx already handles this
  if (!currentAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  const handleLogout = () => { adminLogout(); navigate('/'); };

  // All possible nav items — filtered by role below
  const ALL_NAV: NavItem[] = [
    { to: '/admin',                    label: 'Dashboard',    icon: FaTachometerAlt, end: true,  page: 'dashboard',            section: 'hotel' },
    { to: '/admin/front-office',       label: 'Front Office', icon: FaHotel,         end: false, page: 'front-office',         section: 'hotel' },
    { to: '/admin/live-support',       label: 'Live Support', icon: FaComments,      end: false, page: 'live-support',         section: 'hotel' },
    { to: '/admin/bookings',           label: 'Bookings',     icon: FaCalendarCheck, end: false, page: 'bookings',             section: 'hotel' },
    { to: '/admin/guests',             label: 'Guests',       icon: FaUsers,         end: false, page: 'guests',               section: 'hotel' },
    { to: '/admin/rooms',              label: 'Rooms',        icon: FaBed,           end: false, page: 'rooms',                section: 'hotel' },
    { to: '/admin/packages',           label: 'Packages',     icon: FaTag,           end: false, page: 'packages',             section: 'hotel' },
    { to: '/admin/press-awards',       label: 'Press & Awards', icon: FaAward,   end: false, page: 'press-awards', section: 'hotel' },
    { to: '/admin/gallery',            label: 'Gallery',        icon: FaImages,  end: false, page: 'gallery',      section: 'hotel' },
    { to: '/admin/analytics',          label: 'Analytics',    icon: FaChartBar,      end: false, page: 'analytics',            section: 'hotel' },
    { to: '/admin/reports',            label: 'Reports',      icon: FaFileAlt,       end: false, page: 'reports',              section: 'hotel' },
    { to: '/admin/billing',            label: 'Billing',      icon: FaDollarSign,    end: false, page: 'billing',              section: 'hotel' },
    // Admin-only system/config pages → 'system' section
    { to: '/admin/staff',              label: 'Staff',                    icon: FaUserShield,  end: false, page: 'staff',                section: 'system' },
    { to: '/admin/accounts',           label: 'Accounts',                 icon: FaUserCog,     end: false, page: 'accounts',             section: 'system' },
    { to: '/admin/role-permissions',   label: 'Role Permissions',         icon: FaUserShield,  end: false, page: 'role-permissions',     section: 'system' },
    { to: '/admin/settings',           label: 'Settings',                 icon: FaCog,         end: false, page: 'settings',             section: 'system' },
    { to: '/admin/hr-config',          label: 'HR Configuration',         icon: FaClock,       end: false, page: 'hr-config',            section: 'system' },
    { to: '/admin/restaurant-config',  label: 'Restaurant Config',        icon: FaUtensils,    end: false, page: 'restaurant-config',    section: 'system' },
    { to: '/admin/frontoffice-config', label: 'Front Office Config',      icon: FaDoorOpen,    end: false, page: 'frontoffice-config',   section: 'system' },
    { to: '/admin/fingerprint-config', label: 'Fingerprint Devices',      icon: FaUserCheck,   end: false, page: 'fingerprint-config',   section: 'system' },
    { to: '/admin/messaging-config',   label: 'Messaging & Notifications',icon: FaBell,        end: false, page: 'messaging-config',     section: 'system' },
    { to: '/admin/system-monitor',     label: 'System Monitor',           icon: FaChartBar,    end: false, page: 'system-monitor',       section: 'system' },
    { to: '/admin/analytics-dashboard',label: 'Analytics Dashboard',      icon: FaChartLine,   end: false, page: 'analytics-dashboard',  section: 'system' },
    { to: '/admin/data-export',        label: 'Data Export',              icon: FaDownload,    end: false, page: 'data-export',          section: 'system' },
    { to: '/admin/data-import',        label: 'Data Import',              icon: FaUpload,      end: false, page: 'data-import',          section: 'system' },
    { to: '/admin/bulk-operations',    label: 'Bulk Operations',          icon: FaCheckSquare, end: false, page: 'bulk-operations',      section: 'system' },
    { to: '/admin/notifications',      label: 'Notifications',            icon: FaBell,        end: false, page: 'notifications',        section: 'system' },
    { to: '/admin/audit-log',          label: 'Audit Log',                icon: FaHistory,     end: false, page: 'audit-log',            section: 'system' },
    { to: '/admin/backup-restore',     label: 'Backup & Restore',         icon: FaShieldAlt,   end: false, page: 'backup-restore',       section: 'system' },
    // Restaurant section (6 core sidebar items; combined functions in top tabs)
    { to: '/admin/restaurant-dashboard',    label: 'R. Dashboard',  icon: FaTachometerAlt, end: false, page: 'restaurant-dashboard',    section: 'restaurant' },
    { to: '/admin/restaurant-menu',         label: 'Menu',          icon: FaUtensils,      end: false, page: 'restaurant-menu',         section: 'restaurant' },
    { to: '/admin/restaurant-tables',       label: 'Tables',        icon: FaChair,         end: false, page: 'restaurant-tables',       section: 'restaurant' },
    { to: '/admin/restaurant-reservations', label: 'Reservations',  icon: FaCalendarCheck, end: false, page: 'restaurant-reservations', section: 'restaurant' },
    { to: '/admin/restaurant-room-service', label: 'Room Service',  icon: FaDoorOpen,      end: false, page: 'restaurant-room-service', section: 'restaurant' },
    { to: '/admin/restaurant-qrcodes',      label: 'QR Codes',      icon: FaQrcode,        end: false, page: 'restaurant-qrcodes',      section: 'restaurant' },
    // HR section — completely separate from hotel ops
    { to: '/admin/hr',                 label: 'HR Dashboard', icon: FaUserShield,    end: true,  page: 'hr-dashboard',         section: 'hr' },
    { to: '/admin/hr-employees',       label: 'Employees',    icon: FaUsers,         end: false, page: 'hr-employees',         section: 'hr' },
    { to: '/admin/hr-attendance',      label: 'Attendance',   icon: FaCalendarCheck, end: false, page: 'hr-attendance',        section: 'hr' },
    { to: '/admin/hr-monitor',         label: 'Live Monitor', icon: FaClock,         end: false, page: 'hr-monitor',           section: 'hr' },
    { to: '/admin/hr-devices',         label: 'HR Fingerprint',icon: FaUserCheck,    end: false, page: 'hr-devices',           section: 'system' },
    { to: '/admin/hr-leaves',          label: 'Leave',        icon: FaHotel,         end: false, page: 'hr-leaves',            section: 'hr' },
    { to: '/admin/hr-reports',         label: 'HR Reports',   icon: FaFileAlt,       end: false, page: 'hr-reports',           section: 'hr' },
    { to: '/admin/hr-shifts',          label: 'Shifts',       icon: FaClock,         end: false, page: 'hr-shifts',            section: 'hr' },
    { to: '/admin/hr-payroll',         label: 'Payroll',      icon: FaDollarSign,    end: false, page: 'hr-payroll',           section: 'hr' },
    { to: '/admin/hr-calendar',        label: 'Calendar',     icon: FaCalendarCheck, end: false, page: 'hr-calendar',          section: 'hr' },
    // New HR Features
    { to: '/admin/hr-training',        label: 'Training',     icon: FaGraduationCap, end: false, page: 'hr-training',         section: 'hr' },
    { to: '/admin/hr-onboarding',      label: 'Onboarding',   icon: FaUserCheck,     end: false, page: 'hr-onboarding',        section: 'hr' },
    { to: '/admin/hr-analytics',       label: 'HR Analytics', icon: FaChartLine,     end: false, page: 'hr-analytics',         section: 'hr' },
    { to: '/admin/hr-documents',       label: 'Documents',    icon: FaFileAlt,       end: false, page: 'hr-documents',         section: 'hr' },
    { to: '/admin/hr-recruitment',     label: 'Recruitment',  icon: FaUserPlus,      end: false, page: 'hr-recruitment',       section: 'hr' },
    { to: '/admin/hr-id-cards',        label: 'ID Cards',     icon: FaIdCard,        end: false, page: 'hr-id-cards',          section: 'hr' },
    { to: '/admin/hr-loans',           label: 'Loans',        icon: FaDollarSign,    end: false, page: 'hr-loans',             section: 'hr' },
    // Admin system tools
    { to: '/admin/employee-attributes',label: 'Custom Attributes',    icon: FaLayerGroup, end: false, page: 'employee-attributes', section: 'system' },
    { to: '/admin/deployment-confirm', label: 'Deployment Checklist', icon: FaRocket,     end: false, page: 'deployment-confirm',  section: 'system' },
    // Employee self-service — accessible via profile dropdown only, not sidebar
    // { to: '/admin/my-leave',   label: 'My Leave',   icon: FaUserCheck, end: false, page: 'my-leave',   section: 'hr' },
    // { to: '/admin/hr-profile', label: 'My Profile', icon: FaUserCheck, end: false, page: 'my-profile', section: 'hr' },
  ];

  // ── Pull live role permissions from context ───────────────────────────────
  const { rolePermissionsDb, rolePermsLoaded } = useBooking();
  const myDbPerms: string[] = rolePermissionsDb[currentAdmin.role] ?? [];

  /**
   * Live nav access check.
   * - If DB permissions are loaded, use them to decide sidebar visibility for non-admin roles.
   * - admin role always uses the static matrix (full access to config pages).
   * - Falls back to static matrix when DB is not yet loaded.
   */
  function canAccessNav(role: string, page: string): boolean {
    // Admin always uses static matrix — DB permissions don't restrict config pages for admin
    if (role === 'admin') return canAccess(role, page);

    // Before DB is loaded, use static matrix so sidebar doesn't flash empty
    if (!rolePermsLoaded) return canAccess(role, page);

    // If this role has no DB record yet, fall back to static matrix
    if (!rolePermissionsDb[role]) return canAccess(role, page);

    // DB is loaded — derive page access from DB permissions
    const pagesGrantedByDb = new Set<string>();
    for (const [permKey, pages] of Object.entries(DB_PERM_TO_PAGES)) {
      if (myDbPerms.includes(permKey)) {
        pages.forEach(p => pagesGrantedByDb.add(p));
      }
    }

    // Dashboard is visible if any hotel-ops perm is held
    const hasHotelOps = myDbPerms.some(p =>
      p.startsWith('bookings.') || p.startsWith('rooms.') || p.startsWith('guests.')
    );
    if (hasHotelOps) pagesGrantedByDb.add('dashboard');

    return pagesGrantedByDb.has(page);
  }

  // All nav items this role can access
  const navItems = ALL_NAV.filter(item => canAccessNav(currentAdmin.role, item.page));

  // ── Sidebar section filtering by role ────────────────────────────────────
  // admin → only system/config pages (DB permissions don't gate admin config)
  // all other roles → fully driven by canAccessNav (which reads DB permissions live)
  const ADMIN_CONFIG_PAGES = [
    // System section — admin-only config
    'accounts', 'role-permissions', 'settings', 'hr-config', 'hr-devices', 'restaurant-config',
    'frontoffice-config', 'fingerprint-config', 'messaging-config', 'system-monitor',
    'analytics-dashboard', 'data-export', 'data-import', 'bulk-operations',
    'notifications', 'audit-log', 'backup-restore', 'employee-attributes', 'deployment-confirm',
    'staff',
    // Hotel ops — admin also sees these
    'live-support', 'dashboard', 'front-office', 'bookings', 'guests',
    'rooms', 'packages', 'press-awards', 'gallery', 'analytics', 'reports', 'billing',
  ];

  const filteredNavItems =
    currentAdmin.role === 'admin'
      ? navItems.filter(item => ADMIN_CONFIG_PAGES.includes(item.page))
      : navItems;

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50">
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={(v) => {
          setSidebarCollapsed(v);
          try { localStorage.setItem('admin_sidebar_collapsed', v ? '1' : '0'); }
          catch {}
        }}
        navItems={filteredNavItems}
        currentAdmin={currentAdmin}
        totalUnread={totalUnread}
      />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* Content — independently scrollable */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        {/* Top bar — compact, sticky within the content column */}
        <div className="bg-white shadow-sm px-4 lg:px-5 py-1.5 flex items-center justify-between shrink-0 z-30 border-b border-gray-100">
          {/* Left: mobile menu toggle + desktop collapse toggle + breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setSidebarOpen(o => !o)} className="lg:hidden text-gray-400 hover:text-gray-600 transition-colors">
              {sidebarOpen ? <FaTimes /> : <FaBars />}
            </button>
            {/* Desktop collapse/expand button in top bar */}
            <button
              onClick={() => {
                const next = !sidebarCollapsed;
                setSidebarCollapsed(next);
                try { localStorage.setItem('admin_sidebar_collapsed', next ? '1' : '0'); }
                catch {}
              }}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
              <FaBars className="text-xs" />
            </button>
            {(() => {
              const allTabs = RESTAURANT_TAB_GROUPS.flatMap(g => g.tabs);
              const matchedTab = allTabs.find(t => location.pathname === t.to || location.pathname.startsWith(`${t.to}/`));
              const matchedNav = ALL_NAV.find(n => n.end ? location.pathname === n.to : location.pathname.startsWith(n.to));
              const pageLabel = matchedTab?.label ?? matchedNav?.label ?? 'Dashboard';
              const isRest = location.pathname.startsWith('/admin/restaurant-');
              return (
                <div className="flex items-center gap-2 text-xs truncate">
                  <span className="hidden sm:inline text-gray-400 font-medium">
                    {isRest ? 'Restaurant' : 'Portal'}
                  </span>
                  <span className="hidden sm:inline text-gray-300">/</span>
                  <span className="font-semibold text-gray-800 truncate">{pageLabel}</span>
                </div>
              );
            })()}
          </div>

          {/* Right: quick config + status + profile dropdown */}
          <div className="flex items-center gap-2.5">
            {canAccessNav(currentAdmin.role, location.pathname.startsWith('/admin/restaurant-') ? 'restaurant-settings' : 'settings') && (
              <Link
                to={location.pathname.startsWith('/admin/restaurant-') ? '/admin/restaurant-settings' : '/admin/settings'}
                title="Settings & Configuration"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors"
              >
                <FaCog className="text-xs" />
              </Link>
            )}
            {/* Online indicator */}
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-green-600 font-tertiary uppercase tracking-[1.5px] bg-green-50 px-2 py-0.5 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Online
            </div>
            <div className="hidden sm:block w-px h-5 bg-gray-200" />

            {/* Profile dropdown trigger */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(o => !o)}
                className="flex items-center gap-2 hover:bg-gray-50 rounded-xl px-1.5 py-1 transition-colors group"
              >
                {/* Avatar */}
                <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-white font-primary text-xs shrink-0 shadow-sm">
                  {currentAdmin.name.charAt(0).toUpperCase()}
                </div>
                {/* Name + role */}
                <div className="hidden sm:block leading-none text-left">
                  <p className="text-xs font-semibold text-gray-800 truncate max-w-[130px]">{currentAdmin.name}</p>
                  <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mt-0.5">{currentAdmin.role.replace(/_/g, ' ')}</p>
                </div>
                {/* Chevron */}
                <FaChevronDown className={`text-[9px] text-gray-400 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown panel */}
              {profileOpen && (
                <>
                  {/* Backdrop to close on outside click */}
                  <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-fade-in">
                    {/* Header */}
                    <div className="px-4 py-3 bg-gradient-to-br from-accent/10 to-accent/5 border-b border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-primary text-base shrink-0 shadow">
                          {currentAdmin.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{currentAdmin.name}</p>
                          <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-accent">{currentAdmin.role.replace(/_/g, ' ')}</p>
                        </div>
                      </div>
                    </div>
                    {/* Menu items */}
                    <div className="py-1.5">
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-600 hover:bg-gray-50 hover:text-accent transition-colors"
                      >
                        <FaTachometerAlt className="text-[11px] text-gray-400" /> Dashboard
                      </Link>
                      <Link
                        to="/admin/hr-profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-600 hover:bg-gray-50 hover:text-accent transition-colors"
                      >
                        <FaUserCheck className="text-[11px] text-gray-400" /> My Profile
                      </Link>
                      <Link
                        to="/admin/my-leave"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-600 hover:bg-gray-50 hover:text-accent transition-colors"
                      >
                        <FaCalendarCheck className="text-[11px] text-gray-400" /> My Leave
                      </Link>
                      <Link
                        to="/admin/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-600 hover:bg-gray-50 hover:text-accent transition-colors"
                      >
                        <FaCog className="text-[11px] text-gray-400" /> Settings
                      </Link>
                    </div>
                    {/* Logout */}
                    <div className="border-t border-gray-100 py-1.5">
                      <button
                        onClick={() => { setProfileOpen(false); handleLogout(); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <FaSignOutAlt className="text-[11px]" /> Log Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Page — scrollable */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-5 admin-scroll">
          <RestaurantProvider>
            <HRProvider>
              {/* Quiet new-message notification bar — no popup, slides in at top */}
              <ChatNotificationBar />
              {(() => {
                const activeGroup = RESTAURANT_TAB_GROUPS.find(g =>
                  g.tabs.some(t => location.pathname === t.to || location.pathname.startsWith(`${t.to}/`))
                );
                const visibleTabs = activeGroup?.tabs.filter(t => canAccessNav(currentAdmin.role, t.page)) ?? [];
                if (visibleTabs.length <= 1) return null;
                return (
                  <div className="mb-3 bg-white/90 backdrop-blur-sm border border-gray-200/80 p-1 rounded-xl shadow-sm inline-flex flex-wrap gap-1 max-w-full">
                    {visibleTabs.map(tab => (
                      <NavLink
                        key={tab.to}
                        to={tab.to}
                        className={({ isActive }) =>
                          `px-3 py-1.5 rounded-lg text-[11px] font-medium tracking-wide transition-all ${
                            isActive
                              ? 'bg-gray-900 text-white shadow-sm'
                              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/80'
                          }`
                        }
                      >
                        {tab.label}
                      </NavLink>
                    ))}
                  </div>
                );
              })()}
              <Routes>
              <Route index element={
                // admin / manager / front_office_manager → full dashboard
                // all other roles → redirect to their section
                (['admin', 'manager', 'front_office_manager'] as StaffRole[]).includes(currentAdmin.role as StaffRole)
                  ? <AdminHome />
                  : <Navigate to={ROLE_HOME[currentAdmin.role as StaffRole] ?? '/admin/my-leave'} replace />
              } />
              <Route path="front-office"         element={<RequireRole page="front-office"><FrontOffice /></RequireRole>} />
              <Route path="live-support"         element={<RequireRole page="live-support"><AdminLiveSupport /></RequireRole>} />
              <Route path="bookings"             element={<RequireRole page="bookings"><AdminBookings /></RequireRole>} />
              <Route path="guests"               element={<RequireRole page="guests"><AdminGuests /></RequireRole>} />
              <Route path="rooms"                element={<RequireRole page="rooms"><AdminRooms /></RequireRole>} />
              <Route path="packages"             element={<RequireRole page="packages"><AdminPackages /></RequireRole>} />
              <Route path="press-awards"         element={<RequireRole page="press-awards"><AdminPressAwards /></RequireRole>} />
              <Route path="gallery"              element={<RequireRole page="gallery"><AdminGallery /></RequireRole>} />
              <Route path="analytics"            element={<RequireRole page="analytics"><AdminAnalytics /></RequireRole>} />
              <Route path="reports"              element={<RequireRole page="reports"><AdminReports /></RequireRole>} />
              <Route path="billing"              element={<RequireRole page="billing"><AdminBilling /></RequireRole>} />
              <Route path="staff"                element={<RequireRole page="staff"><AdminStaff /></RequireRole>} />
              <Route path="accounts"             element={<RequireRole page="accounts"><AdminAccounts /></RequireRole>} />
              <Route path="role-permissions"     element={<RequireRole page="role-permissions"><AdminRolePermissions /></RequireRole>} />
              <Route path="settings"             element={<RequireRole page="settings"><AdminSettings /></RequireRole>} />
              <Route path="hr-config"            element={<RequireRole page="hr-config"><AdminHRConfig /></RequireRole>} />
              <Route path="restaurant-config"    element={<RequireRole page="restaurant-config"><AdminRestaurantConfig /></RequireRole>} />
              <Route path="frontoffice-config"   element={<RequireRole page="frontoffice-config"><AdminFrontOfficeConfig /></RequireRole>} />
              <Route path="fingerprint-config"   element={<RequireRole page="fingerprint-config"><AdminFingerprintConfig /></RequireRole>} />
              <Route path="messaging-config"     element={<RequireRole page="messaging-config"><AdminMessagingConfig /></RequireRole>} />
              <Route path="system-monitor"       element={<RequireRole page="system-monitor"><AdminSystemMonitor /></RequireRole>} />
              <Route path="analytics-dashboard"  element={<RequireRole page="analytics-dashboard"><AdminAnalyticsDashboard /></RequireRole>} />
              <Route path="data-export"          element={<RequireRole page="data-export"><AdminDataExport /></RequireRole>} />
              <Route path="data-import"          element={<RequireRole page="data-import"><AdminDataImport /></RequireRole>} />
              <Route path="bulk-operations"      element={<RequireRole page="bulk-operations"><AdminBulkOperations /></RequireRole>} />
              <Route path="notifications"        element={<RequireRole page="notifications"><AdminNotificationManagement /></RequireRole>} />
              <Route path="audit-log"            element={<RequireRole page="audit-log"><AdminAuditLog /></RequireRole>} />
              <Route path="backup-restore"       element={<RequireRole page="backup-restore"><ConfigBackupRestore /></RequireRole>} />
              {/* Restaurant section */}
              <Route path="restaurant-dashboard"   element={<RequireRole page="restaurant-dashboard"><RestaurantHome /></RequireRole>} />
              <Route path="restaurant-outlets"     element={<RequireRole page="restaurant-outlets"><OutletManagement /></RequireRole>} />
              <Route path="restaurant-menu"        element={<RequireRole page="restaurant-menu"><MenuManagement /></RequireRole>} />
              <Route path="restaurant-menus"       element={<RequireRole page="restaurant-menus"><MenusPage /></RequireRole>} />
              <Route path="restaurant-variants"    element={<RequireRole page="restaurant-variants"><VariantsPage /></RequireRole>} />
              <Route path="restaurant-modifiers"   element={<RequireRole page="restaurant-modifiers"><ModifiersPage /></RequireRole>} />
              <Route path="restaurant-combos"      element={<RequireRole page="restaurant-combos"><CombosPage /></RequireRole>} />
              <Route path="restaurant-pricing"     element={<RequireRole page="restaurant-pricing"><PricingPage /></RequireRole>} />
              <Route path="restaurant-promotions"  element={<RequireRole page="restaurant-promotions"><PromotionsPage /></RequireRole>} />
              <Route path="restaurant-scheduling"  element={<RequireRole page="restaurant-scheduling"><MenuSchedulingPage /></RequireRole>} />
              <Route path="restaurant-tables"      element={<RequireRole page="restaurant-tables"><TableManagement /></RequireRole>} />
              <Route path="restaurant-floor"       element={<RequireRole page="restaurant-floor"><FloorPlanPage /></RequireRole>} />
              <Route path="restaurant-reservations"element={<RequireRole page="restaurant-reservations"><ReservationsPage /></RequireRole>} />
              <Route path="restaurant-orders"      element={<RequireRole page="restaurant-orders"><OrderManagement /></RequireRole>} />
              <Route path="restaurant-tracking"    element={<RequireRole page="restaurant-tracking"><OrderTrackingPage /></RequireRole>} />
              <Route path="restaurant-room-service"element={<RequireRole page="restaurant-room-service"><RoomServicePage /></RequireRole>} />
              <Route path="restaurant-kds"         element={<RequireRole page="restaurant-kds"><KDSPage /></RequireRole>} />
              <Route path="restaurant-stations"    element={<RequireRole page="restaurant-stations"><KitchenStationsPage /></RequireRole>} />
              <Route path="restaurant-qrcodes"     element={<RequireRole page="restaurant-qrcodes"><QRCodeManager /></RequireRole>} />
              <Route path="restaurant-reports"     element={<RequireRole page="restaurant-reports"><RestaurantReports /></RequireRole>} />
              <Route path="restaurant-settings"    element={<RequireRole page="restaurant-settings"><RestaurantSettings /></RequireRole>} />
              {/* HR section */}
              <Route path="hr"              element={<RequireRole page="hr-dashboard"><HRDashboard /></RequireRole>} />
              <Route path="hr-employees"    element={<RequireRole page="hr-employees"><HREmployees /></RequireRole>} />
              <Route path="hr-employees/:id" element={<RequireRole page="hr-employees"><HREmployeeDetail /></RequireRole>} />
              <Route path="hr-attendance"   element={<RequireRole page="hr-attendance"><HRAttendance /></RequireRole>} />
              <Route path="hr-monitor"      element={<RequireRole page="hr-monitor"><HRMonitor /></RequireRole>} />
              <Route path="hr-devices"      element={<RequireRole page="hr-devices"><HRDevices /></RequireRole>} />
              <Route path="hr-leaves"       element={<RequireRole page="hr-leaves"><HRLeaves /></RequireRole>} />
              <Route path="hr-reports"      element={<RequireRole page="hr-reports"><HRReports /></RequireRole>} />
              <Route path="hr-shifts"       element={<RequireRole page="hr-shifts"><HRShifts /></RequireRole>} />
              <Route path="hr-payroll"      element={<RequireRole page="hr-payroll"><HRPayroll /></RequireRole>} />
              <Route path="hr-calendar"     element={<RequireRole page="hr-calendar"><HRCalendar /></RequireRole>} />
              <Route path="hr-training"     element={<RequireRole page="hr-training"><HRTrainingManagement /></RequireRole>} />
              <Route path="hr-onboarding"   element={<RequireRole page="hr-onboarding"><HREmployeeOnboarding /></RequireRole>} />
              <Route path="hr-analytics"    element={<RequireRole page="hr-analytics"><HRAnalytics /></RequireRole>} />
              <Route path="hr-documents"    element={<RequireRole page="hr-documents"><HREmployeeDocuments /></RequireRole>} />
              <Route path="hr-recruitment"  element={<RequireRole page="hr-recruitment"><HRRecruitment /></RequireRole>} />
              <Route path="hr-id-cards"     element={<RequireRole page="hr-id-cards"><HRIdCard /></RequireRole>} />
              <Route path="hr-id-cards/:id" element={<RequireRole page="hr-id-cards"><HRIdCard /></RequireRole>} />
              <Route path="hr-loans"        element={<RequireRole page="hr-loans"><HRLoans /></RequireRole>} />
              <Route path="hr-access"            element={<RequireRole page="hr-access"><AdminHRAccess /></RequireRole>} />
              <Route path="hr-profile"           element={<RequireRole page="hr-profile"><HREmployeeProfile /></RequireRole>} />
              <Route path="hr-employees/:id/profile" element={<RequireRole page="hr-employees"><HREmployeeProfile /></RequireRole>} />
              <Route path="employee-attributes"  element={<RequireRole page="employee-attributes"><AdminEmployeeAttributes /></RequireRole>} />
              <Route path="deployment-confirm"   element={<RequireRole page="deployment-confirm"><AdminDeploymentConfirm /></RequireRole>} />
              {/* Employee self-service — staff sees My Leave + My Profile via hr-profile */}
              <Route path="my-leave"             element={<RequireRole page="my-leave"><MyLeave /></RequireRole>} />
            </Routes>
            </HRProvider>
          </RestaurantProvider>
        </div>
      </div>
    </div>
  );
}
