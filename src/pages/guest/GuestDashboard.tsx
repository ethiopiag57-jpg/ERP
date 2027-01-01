import { useEffect } from 'react';
import { Link, useNavigate, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useRoomContext } from '../../context/RoomContext';
import {
  FaHome, FaBed, FaSignOutAlt, FaCalendarCheck,
  FaHistory, FaCog, FaArrowRight, FaStar, FaAward, FaPhone,
} from 'react-icons/fa';
import GuestBookings from './GuestBookings';
import GuestProfile  from './GuestProfile';
import GuestLoyalty  from './GuestLoyalty';
import GuestReview   from './GuestReview';

function GuestHome() {
  const { currentGuest, getGuestBookings, refreshBookings } = useBooking();
  const { rooms } = useRoomContext();
  useEffect(() => { refreshBookings(); }, []); // eslint-disable-line

  const bookings = getGuestBookings(currentGuest?.id ?? '');
  const realBookings = bookings.filter(b => !b.id.startsWith('local-'));
  const upcoming   = realBookings.filter(b => b.status === 'confirmed' || b.status === 'pending' || b.status === 'checked-in');
  const checkedOut = realBookings.filter(b => b.status === 'checked-out' && !isNaN(parseInt(b.id, 10)));
  const past       = realBookings.filter(b => b.status === 'checked-out' || b.status === 'cancelled');

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-[#0f0c09] via-[#1c150e] to-[#2d2113] text-white px-6 py-7 sm:px-8 sm:py-9 rounded-2xl relative overflow-hidden shadow-lg border border-accent/25">
        <div
          className="absolute right-0 top-0 w-64 h-64 opacity-10 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(#c9a84c 1.5px, transparent 1.5px)', backgroundSize: '14px 14px' }}
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-1.5">
              Bloom Addis Hotel · Guest Portal
            </p>
            <h1 className="font-primary text-2xl sm:text-4xl leading-tight mb-1">
              Welcome back, {currentGuest?.name?.split(' ')[0]}
            </h1>
            <p className="text-white/65 text-xs sm:text-sm">
              Manage your reservations, rewards, and reviews in one place.
            </p>
          </div>
          <Link
            to="/rooms"
            className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2.5px] text-[10px] sm:text-[11px] px-6 py-3 rounded-full shadow-lg shadow-black/25 transition-colors shrink-0"
          >
            <span>Book a Stay</span>
            <FaArrowRight className="text-[9px]" />
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Total',     sub: 'Reservations', value: bookings.length, icon: FaCalendarCheck, color: 'text-blue-600 bg-blue-50 border-blue-100' },
          { label: 'Upcoming',  sub: 'Active Stays', value: upcoming.length, icon: FaBed,           color: 'text-accent bg-amber-50 border-amber-100' },
          { label: 'Completed', sub: 'Past Stays',   value: past.length,     icon: FaHistory,       color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
        ].map(({ label, sub, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center ${color}`}>
                <Icon className="text-sm sm:text-base" />
              </div>
              <span className="font-primary text-2xl sm:text-3xl text-gray-900 leading-none">{value}</span>
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-gray-800 leading-tight">{label}</p>
            <p className="hidden sm:block text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Upcoming Reservations */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-primary text-lg sm:text-xl text-gray-900">Upcoming Reservations</h2>
          {upcoming.length > 0 && (
            <Link to="/guest/bookings" className="text-[10px] font-bold uppercase tracking-[2px] text-accent hover:underline flex items-center gap-1">
              View All <FaArrowRight className="text-[9px]" />
            </Link>
          )}
        </div>

        {upcoming.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-[#faf7f2] border border-[#ede8e0] flex items-center justify-center mx-auto mb-4">
              <FaBed className="text-3xl text-accent/50" />
            </div>
            <p className="text-gray-700 font-medium mb-1">No upcoming stays yet</p>
            <p className="text-gray-400 text-xs mb-5">Explore our luxury suites and plan your next visit to Addis Ababa.</p>
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2.5px] text-[10px] px-6 py-3 rounded-full hover:bg-accent-hover transition-colors shadow-sm"
            >
              Browse Rooms <FaArrowRight className="text-[9px]" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {upcoming.slice(0, 3).map(b => {
              const imgSrc = b.roomImage || rooms.find(r => r.id === b.roomId)?.imageLg || '';
              const statusCfg: Record<string, { bg: string; text: string }> = {
                confirmed:    { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
                pending:      { bg: 'bg-amber-50 border-amber-200',     text: 'text-amber-700' },
                'checked-in': { bg: 'bg-blue-50 border-blue-200',       text: 'text-blue-700' },
              };
              const s = statusCfg[b.status] ?? { bg: 'bg-gray-50 border-gray-200', text: 'text-gray-600' };
              return (
                <div key={b.id} className="flex flex-col sm:flex-row hover:bg-[#faf7f2]/40 transition-colors">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={b.roomName}
                      className="w-full sm:w-40 h-36 sm:h-auto object-cover shrink-0"
                      onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full sm:w-40 h-36 sm:h-auto bg-gray-100 shrink-0 flex items-center justify-center">
                      <FaBed className="text-gray-300 text-3xl" />
                    </div>
                  )}
                  <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-primary text-lg text-gray-900 mb-1 truncate">{b.roomName}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-1.5">
                        <span className="font-semibold text-accent">{b.checkIn}</span>
                        <FaArrowRight className="text-[9px] text-gray-300" />
                        <span>{b.checkOut}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-400 font-tertiary uppercase tracking-[1.5px]">
                        <span>{b.nights} night{b.nights !== 1 ? 's' : ''}</span>
                        <span>·</span>
                        <span>{b.adults} adult{b.adults !== 1 ? 's' : ''}{b.kids ? `, ${b.kids} kid${b.kids !== 1 ? 's' : ''}` : ''}</span>
                        {b.confirmationCode && (
                          <>
                            <span>·</span>
                            <span className="font-mono text-gray-400">{b.confirmationCode}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1">
                      <p className="text-accent font-bold text-2xl font-primary leading-none">${b.totalPrice}</p>
                      <span className={`inline-block text-[9px] font-bold uppercase tracking-[1px] px-2.5 py-1 rounded-full border ${s.bg} ${s.text}`}>
                        {b.status === 'checked-in' ? 'In House' : b.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Review Prompt */}
      {checkedOut.length > 0 && (
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 bg-white/10 rounded-full flex items-center justify-center shrink-0">
              <FaStar className="text-accent text-base" />
            </div>
            <div>
              <p className="font-primary text-lg">Share Your Experience</p>
              <p className="text-white/60 text-xs sm:text-sm">
                {checkedOut.length} completed stay{checkedOut.length > 1 ? 's' : ''} ready for your review
              </p>
            </div>
          </div>
          <Link
            to="/guest/review"
            className="inline-flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2.5px] text-[10px] px-6 py-3 rounded-full hover:bg-accent-hover transition-colors shrink-0"
          >
            Write Review <FaArrowRight className="text-[9px]" />
          </Link>
        </div>
      )}
    </div>
  );
}

export default function GuestDashboard() {
  const { currentGuest, guestLogout } = useBooking();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    guestLogout();
    navigate('/guest/login');
  };

  if (!currentGuest) return <Navigate to="/guest/login" />;

  const NAV_ITEMS = [
    { label: 'Home',     path: '/guest',          icon: FaHome,          exact: true },
    { label: 'Bookings', path: '/guest/bookings', icon: FaCalendarCheck, exact: false },
    { label: 'Loyalty',  path: '/guest/loyalty',  icon: FaAward,         exact: false },
    { label: 'Reviews',  path: '/guest/review',   icon: FaStar,          exact: false },
    { label: 'Profile',  path: '/guest/profile',  icon: FaCog,           exact: false },
  ];

  const initials = currentGuest.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('') || 'G';

  return (
    /* pt-[68px] clears the fixed site Header so neither sidebar nor content clips underneath */
    <div className="min-h-screen bg-[#f7f5f2] pt-[68px] flex flex-col lg:flex-row">

      {/* ── Mobile / Tablet Top Profile & Scrollable Nav Tabs ── */}
      <div className="lg:hidden bg-white border-b border-gray-200 sticky top-[68px] z-30">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent to-amber-700 text-white font-bold text-sm flex items-center justify-center shrink-0 ring-2 ring-accent/20">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-primary text-base text-gray-900 truncate leading-tight">{currentGuest.name}</p>
              <p className="text-[11px] text-gray-400 truncate">{currentGuest.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-500 hover:text-red-500 px-3 py-1.5 rounded-full border border-gray-200 shrink-0"
          >
            <FaSignOutAlt /> Out
          </button>
        </div>

        <nav className="flex gap-1.5 px-4 pb-3 overflow-x-auto scrollbar-hide">
          {NAV_ITEMS.map(({ label, path, icon: Icon, exact }) => {
            const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
            return (
              <NavLink
                key={path}
                to={path}
                end={exact}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Icon className="text-[11px]" />
                {label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* ── Desktop Fixed-Height Sticky Sidebar ── */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-white border-r border-gray-200/80 flex-col sticky top-[68px] h-[calc(100vh-68px)] overflow-y-auto">
        {/* Profile Card */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-3.5">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent to-amber-700 flex items-center justify-center text-white text-2xl font-bold shadow-lg ring-4 ring-accent/15">
                {initials}
              </div>
              <span className="absolute bottom-0.5 right-0.5 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white" title="Active" />
            </div>
            <h3 className="font-primary text-lg text-gray-900 leading-tight truncate max-w-full">{currentGuest.name}</h3>
            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-full">{currentGuest.email}</p>
            {currentGuest.phone && (
              <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-1">
                <FaPhone className="text-[9px] text-accent" /> {currentGuest.phone}
              </p>
            )}
            <span className="mt-3 px-3 py-1 bg-accent/10 text-accent rounded-full text-[9px] font-bold uppercase tracking-[1.5px]">
              Valued Guest
            </span>
            <p className="text-[10px] text-gray-300 mt-2">
              Member since {currentGuest.createdAt?.slice(0, 10) ?? '—'}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map(({ label, path, icon: Icon, exact }) => {
            const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
            return (
              <NavLink
                key={path}
                to={path}
                end={exact}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-gray-600 hover:bg-[#faf7f2] hover:text-accent'
                }`}
              >
                <Icon className="text-sm shrink-0" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Concierge Help Card */}
        <div className="px-4 pb-3">
          <div className="bg-gradient-to-br from-[#0f0c09] to-[#231b12] rounded-2xl p-4 text-white border border-accent/20">
            <p className="font-primary text-sm mb-1">Need Assistance?</p>
            <p className="text-white/60 text-xs mb-3 leading-relaxed">
              Our concierge team is ready to help you 24/7.
            </p>
            <Link
              to="/contact"
              className="flex items-center justify-center gap-2 bg-white/10 hover:bg-accent text-white rounded-xl py-2.5 px-3 text-[10px] font-tertiary font-bold uppercase tracking-[2px] whitespace-nowrap transition-colors"
            >
              <FaPhone className="text-[10px]" /> Contact Us
            </Link>
          </div>
        </div>

        {/* Sign Out */}
        <div className="p-4 border-t border-gray-100">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-red-500 py-2.5 rounded-xl hover:bg-red-50 transition-colors font-medium"
          >
            <FaSignOutAlt /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <Routes>
            <Route path="/" element={<GuestHome />} />
            <Route path="/bookings" element={<GuestBookings />} />
            <Route path="/loyalty" element={<GuestLoyalty />} />
            <Route path="/review" element={<GuestReview />} />
            <Route path="/profile" element={<GuestProfile />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
