import { useEffect } from 'react';
import { Link, useNavigate, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useRoomContext } from '../../context/RoomContext';
import {
  FaHome, FaBed, FaSignOutAlt, FaCalendarCheck,
  FaHistory, FaCog, FaArrowRight, FaStar, FaEdit, FaUser, FaAward, FaPhone, FaEnvelope,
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
    <div className="space-y-6">
      {/* Welcome banner - gradient gold */}
      <div className="bg-gradient-to-br from-accent via-accent-hover to-amber-700 text-white px-8 py-10 rounded-2xl relative overflow-hidden shadow-lg">
        <div className="absolute right-0 top-0 w-64 h-64 opacity-10" style={{ backgroundImage: 'radial-gradient(white 2px, transparent 2px)', backgroundSize: '16px 16px' }} />
        <div className="relative z-10">
          <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-white/60 mb-1">Bloom Addis Hotel</p>
          <h1 className="font-primary text-4xl mb-2">Welcome, {currentGuest?.name?.split(' ')[0]}!</h1>
          <p className="text-white/70 text-sm">Your personalized guest portal</p>
        </div>
      </div>

      {/* Stat cards - gradient style */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label:'Total Bookings',  value:bookings.length, icon:FaCalendarCheck, bg:'from-blue-600 to-blue-800',   emoji:'📅' },
          { label:'Upcoming Stays',  value:upcoming.length, icon:FaBed,           bg:'from-accent to-amber-700',     emoji:'🛏' },
          { label:'Completed Stays', value:past.length,     icon:FaHistory,       bg:'from-emerald-600 to-emerald-800', emoji:'✅' },
        ].map(({ label, value, icon: Icon, bg, emoji }) => (
          <div key={label} className={`bg-gradient-to-br ${bg} rounded-2xl p-5 shadow-md text-white`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-white/70">{label}</p>
              <span className="text-2xl">{emoji}</span>
            </div>
            <p className="font-primary text-3xl leading-none">{value}</p>
          </div>
        ))}
      </div>

      {/* Upcoming reservations */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <h2 className="font-primary text-xl text-gray-900">Upcoming Reservations</h2>
          {upcoming.length > 0 && (
            <Link to="/guest/bookings" className="text-[10px] font-bold uppercase tracking-[2px] text-accent hover:underline flex items-center gap-1">
              View All <FaArrowRight className="text-[9px]" />
            </Link>
          )}
        </div>

        {upcoming.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <FaBed className="text-4xl text-gray-300" />
            </div>
            <p className="text-gray-400 mb-4 font-medium">No upcoming stays</p>
            <Link to="/rooms" className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors">
              Browse Rooms <FaArrowRight className="text-[9px]" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {upcoming.slice(0, 3).map(b => {
              const imgSrc = b.roomImage || rooms.find(r => r.id === b.roomId)?.imageLg || '';
              const statusCfg: Record<string, {bg:string;text:string}> = {
                confirmed:    {bg:'bg-green-100', text:'text-green-700'},
                pending:      {bg:'bg-amber-100', text:'text-amber-700'},
                'checked-in': {bg:'bg-blue-100',  text:'text-blue-700'},
              };
              const s = statusCfg[b.status] ?? {bg:'bg-gray-100',text:'text-gray-500'};
              return (
              <div key={b.id} className="flex flex-col sm:flex-row hover:bg-gray-50/40 transition-colors">
                {imgSrc
                  ? <img src={imgSrc} alt={b.roomName} className="w-full sm:w-36 h-32 sm:h-auto object-cover shrink-0"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  : <div className="w-full sm:w-36 h-32 sm:h-auto bg-gradient-to-br from-gray-100 to-gray-200 shrink-0 flex items-center justify-center">
                      <FaBed className="text-gray-300 text-3xl" />
                    </div>
                }
                <div className="flex-1 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-primary text-lg text-gray-900 mb-1">{b.roomName}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                      <span className="font-semibold text-accent">{b.checkIn}</span>
                      <FaArrowRight className="text-[9px]" />
                      <span>{b.checkOut}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-gray-400 font-tertiary uppercase tracking-[1.5px]">
                      <span>{b.nights} nights</span>
                      <span>·</span>
                      <span>{b.adults} adults{b.kids ? `, ${b.kids} kids` : ''}</span>
                    </div>
                    <p className="text-[9px] text-gray-300 font-mono mt-1">{b.confirmationCode}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-accent font-bold text-2xl font-primary leading-none mb-2">${b.totalPrice}</p>
                    <span className={`inline-block text-[9px] font-bold px-2 py-1 rounded-full ${s.bg} ${s.text}`}>
                      {b.status==='checked-in'?'In House':b.status}
                    </span>
                    {b.paymentStatus === 'unpaid' && (
                      <p className="text-[10px] text-amber-600 mt-1 font-medium">Pay on arrival</p>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Review prompt */}
      {checkedOut.length > 0 && (
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center shrink-0">
              <FaStar className="text-accent text-lg" />
            </div>
            <div>
              <p className="font-primary text-lg">Share Your Experience</p>
              <p className="text-white/60 text-sm">{checkedOut.length} completed stay{checkedOut.length > 1 ? 's' : ''} waiting for your review</p>
            </div>
          </div>
          <Link to="/guest/review" className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors shrink-0">
            Write Review <FaArrowRight className="text-[9px]" />
          </Link>
        </div>
      )}

      {/* Book a room CTA */}
      <div className="bg-gradient-to-r from-accent/10 to-accent/5 border-2 border-accent/20 rounded-2xl p-8 text-center">
        <p className="font-primary text-2xl mb-2 text-gray-900">Plan Your Next Stay</p>
        <p className="text-gray-500 text-sm mb-5">Explore our luxurious rooms and suites</p>
        <Link to="/rooms" className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-8 py-4 rounded-xl hover:bg-accent-hover transition-all hover:shadow-lg">
          <FaBed className="text-sm" /> Browse Available Rooms
        </Link>
      </div>
    </div>
  );
}

export default function GuestDashboard() {
  const { currentGuest, guestLogout } = useBooking();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    guestLogout();
    navigate('/login');
  };

  if (!currentGuest) return <Navigate to="/login" />;

  const NAV_ITEMS = [
    { label:'Home',     path:'/guest',          icon:FaHome,          exact:true },
    { label:'Bookings', path:'/guest/bookings', icon:FaCalendarCheck, exact:false },
    { label:'Loyalty',  path:'/guest/loyalty',  icon:FaAward,         exact:false },
    { label:'Reviews',  path:'/guest/review',   icon:FaStar,          exact:false },
    { label:'Profile',  path:'/guest/profile',  icon:FaCog,           exact:false },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-48 bg-white border-r border-gray-100 flex flex-col">
        {/* Profile card */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-4">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-accent to-amber-700 flex items-center justify-center text-white text-3xl font-bold shadow-lg ring-4 ring-accent/20">
                {currentGuest.name.charAt(0).toUpperCase()}
              </div>
              <span className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 rounded-full border-4 border-white" title="Active" />
            </div>
            <h3 className="font-primary text-xl mb-0.5 text-gray-900">{currentGuest.name}</h3>
            <p className="text-xs text-gray-400 mb-2">{currentGuest.email}</p>
            {currentGuest.phone && (
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <FaPhone className="text-[9px]" /> {currentGuest.phone}
              </p>
            )}
            <div className="mt-3 px-3 py-1 bg-accent/10 text-accent rounded-full text-[9px] font-bold uppercase tracking-[1.5px]">
              Valued Guest
            </div>
            <p className="text-[9px] text-gray-300 mt-2">Member since {currentGuest.createdAt?.slice(0,10)??'—'}</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <div className="space-y-1.5">
            {NAV_ITEMS.map(({ label, path, icon: Icon, exact }) => {
              const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
              return (
                <NavLink key={path} to={path} end={exact}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-accent'
                  }`}>
                  <Icon className="text-base" />
                  {label}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Help card */}
        <div className="p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 text-white">
            <p className="font-primary text-sm mb-2">Need Assistance?</p>
            <p className="text-white/60 text-xs mb-4 leading-relaxed">Our concierge team is ready to help you 24/7.</p>
            <Link to="/contact" className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white rounded-lg py-2 px-3 text-xs font-bold uppercase tracking-[2px] transition-colors justify-center">
              <FaPhone className="text-[10px]" /> Contact Us
            </Link>
          </div>
        </div>

        {/* Logout */}
        <div className="p-4 border-t border-gray-100">
          <button onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-red-500 py-3 rounded-xl hover:bg-red-50 transition-colors font-medium">
            <FaSignOutAlt /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <Routes>
          <Route path="/" element={<GuestHome />} />
          <Route path="/bookings" element={<GuestBookings />} />
          <Route path="/loyalty" element={<GuestLoyalty />} />
          <Route path="/review" element={<GuestReview />} />
          <Route path="/profile" element={<GuestProfile />} />
        </Routes>
      </main>
    </div>
  );
}