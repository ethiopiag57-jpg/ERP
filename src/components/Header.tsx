import { useRoomContext } from '../context/RoomContext';
import { useBooking } from '../context/BookingContext';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogoPhoto } from '../assets';
import {
  FaUser, FaSignOutAlt, FaHome,
  FaCalendarCheck, FaCog, FaTachometerAlt,
  FaArrowRight, FaBars, FaTimes, FaChevronDown,
} from 'react-icons/fa';
import type { ReactNode } from 'react';

export default function Header() {
  const { resetRoomFilterData } = useRoomContext();
  const { currentGuest, currentAdmin, guestLogout, adminLogout } = useBooking();

  const [scrolled,    setScrolled]    = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const location   = useLocation();
  const navigate   = useNavigate();

  const solidPaths = ['/guest', '/contact', '/rooms', '/compare', '/book', '/room/', '/restaurant', '/meetings', '/spa', '/careers'];
  const forceSolid = solidPaths.some(p => location.pathname.startsWith(p));
  const isSolid    = scrolled || forceSolid;

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn, { passive: true });
    fn();
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  /* close dropdown on outside click */
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node))
        setProfileOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  /* lock body scroll on mobile drawer */
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const navLinks = [
    { label: 'Home',       to: '/' },
    { label: 'Rooms',      to: '/rooms' },
    { label: 'Restaurant', to: '/restaurant' },
    { label: 'Meetings',   to: '/meetings' },
    { label: 'Spa',        to: '/spa' },
    { label: 'Contact',    to: '/contact' },
    { label: 'Careers',    to: '/careers' },
  ];

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const handleLogout = () => {
    if (currentGuest) guestLogout();
    if (currentAdmin) adminLogout();
    setMobileOpen(false);
    setProfileOpen(false);
    navigate('/');
  };

  const activeUser  = currentGuest ?? currentAdmin ?? null;
  const displayName = activeUser?.name ?? '';
  const firstName   = displayName.split(' ')[0];
  const initials    = displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const isAdmin     = !!currentAdmin;
  const roleLabel   = isAdmin ? (currentAdmin?.role?.replace(/_/g, ' ') ?? 'Admin') : 'Guest';

  const navTxt = isSolid ? 'text-primary' : 'text-white';

  return (
    <>
      {/* ════════════════════════════════ HEADER BAR ════════════════════════════════ */}
      <header className={`fixed z-50 w-full transition-all duration-300
        ${isSolid ? 'bg-white/95 backdrop-blur-md shadow-md border-b border-gray-100' : 'bg-gradient-to-b from-black/75 via-black/35 to-transparent'}`}>
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">

          {/* ── Logo ── */}
          <Link to="/" onClick={resetRoomFilterData}
            className="flex items-center gap-2.5 shrink-0" aria-label="Bloom Addis Hotel Home">
            <div className={`w-10 h-10 rounded-full overflow-hidden border-2 shrink-0 transition-colors duration-300
              ${isSolid ? 'border-accent/40' : 'border-white/50'}`}>
              <img src={LogoPhoto} alt="Bloom Addis Hotel" className="w-full h-full object-cover" loading="eager" />
            </div>
            <div className="leading-tight">
              <p className={`font-primary text-sm sm:text-[15px] tracking-wide transition-colors duration-300
                ${isSolid ? 'text-primary' : 'text-white'}`}>Bloom Addis</p>
              <p className={`font-tertiary uppercase tracking-[2.5px] sm:tracking-[3px] text-[7px] sm:text-[8px] transition-colors duration-300
                ${isSolid ? 'text-accent' : 'text-white/70'}`}>Hotel · Addis Ababa</p>
            </div>
          </Link>

          {/* ── Desktop nav ── */}
          <nav className={`hidden lg:flex items-center gap-6 font-tertiary tracking-[2px] text-[11px] uppercase ${navTxt}`}>
            {navLinks.map(({ label, to }) => (
              <Link key={to} to={to}
                onClick={to === '/' || to === '/rooms' ? resetRoomFilterData : undefined}
                className={`transition-colors hover:text-accent pb-0.5
                  ${isActive(to) ? 'text-accent border-b border-accent' : ''}`}>
                {label}
              </Link>
            ))}
          </nav>

          {/* ── Desktop right: auth ── */}
          <div className="hidden lg:flex items-center gap-3">
            {activeUser ? (
              /* ── PROFILE DROPDOWN ── */
              <div className="relative" ref={profileRef} style={{ zIndex: 60 }}>
                <button
                  onClick={() => setProfileOpen(o => !o)}
                  aria-expanded={profileOpen}
                  aria-label="Open profile menu"
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-full border transition-all duration-200
                    ${profileOpen
                      ? 'bg-accent text-white border-accent shadow-lg'
                      : isSolid
                        ? 'border-gray-200 text-primary hover:border-accent hover:bg-accent/5'
                        : 'border-white/40 text-white hover:border-white hover:bg-white/10'}`}
                >
                  {/* avatar */}
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors
                    ${profileOpen ? 'bg-white text-accent' : isAdmin ? 'bg-yellow-500 text-white' : 'bg-accent text-white'}`}>
                    {initials}
                  </div>
                  <span className="font-tertiary text-[11px] uppercase tracking-[2px] max-w-[90px] truncate">
                    {firstName}
                  </span>
                  <FaChevronDown className={`text-[9px] transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* ── DROPDOWN PANEL ── rendered in a portal-like fixed layer */}
                {profileOpen && (
                  <>
                    {/* invisible backdrop to catch outside clicks */}
                    <div className="fixed inset-0" style={{ zIndex: 58 }} onClick={() => setProfileOpen(false)} />

                    <div
                      className="absolute right-0 top-[calc(100%+10px)] w-64 bg-white rounded-2xl
                        shadow-[0_20px_60px_-10px_rgba(0,0,0,0.25)] border border-gray-100
                        overflow-hidden animate-scale-pop"
                      style={{ zIndex: 59 }}
                    >
                      {/* profile card */}
                      <div className="bg-gradient-to-br from-primary to-gray-800 px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-base
                            font-bold text-white shadow-inner shrink-0
                            ${isAdmin ? 'bg-yellow-500' : 'bg-accent'}`}>
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="text-white font-primary text-sm truncate leading-tight">{displayName}</p>
                            <p className="text-white/50 font-tertiary uppercase tracking-[2px] text-[9px] mt-0.5 capitalize">
                              {roleLabel}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                              <span className="text-green-400/80 font-tertiary text-[8px] uppercase tracking-[2px]">Online</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* menu items */}
                      <div className="py-1.5">
                        {currentGuest && (
                          <>
                            <DropItem icon={<FaHome />}         label="Dashboard"   onClick={() => { navigate('/guest');           setProfileOpen(false); }} />
                            <DropItem icon={<FaCalendarCheck />} label="My Bookings" onClick={() => { navigate('/guest/bookings');  setProfileOpen(false); }} />
                            <DropItem icon={<FaCog />}           label="My Profile"  onClick={() => { navigate('/guest/profile');   setProfileOpen(false); }} />
                          </>
                        )}
                        {currentAdmin && (
                          <DropItem
                            icon={<FaTachometerAlt className="text-yellow-500" />}
                            label="Admin Dashboard"
                            onClick={() => { navigate('/admin'); setProfileOpen(false); }}
                          />
                        )}
                      </div>

                      {/* sign out */}
                      <div className="border-t border-gray-100 py-1.5">
                        <button onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary
                            uppercase tracking-[2px] text-red-400 hover:bg-red-50 transition-colors">
                          <FaSignOutAlt className="text-sm shrink-0" /> Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <Link to="/guest/login"
                  className={`flex items-center gap-2 font-tertiary uppercase tracking-[2px] text-[11px]
                    px-4 py-2 border transition-all rounded-full
                    ${isSolid
                      ? 'border-gray-300 text-primary hover:border-primary hover:bg-primary hover:text-white'
                      : 'border-white/40 text-white hover:bg-white/15'}`}>
                  <FaUser className="text-[10px]" /> Sign In
                </Link>
                <Link to="/rooms"
                  className="flex items-center gap-2 font-tertiary uppercase tracking-[2px] text-[11px]
                    px-5 py-2.5 bg-accent text-white hover:bg-accent-hover transition-colors rounded-full shadow-lg shadow-black/20">
                  Book Now <FaArrowRight className="text-[9px]" />
                </Link>
              </>
            )}
          </div>

          {/* ── Mobile right controls ── */}
          <div className="lg:hidden flex items-center gap-2">
            {activeUser ? (
              <button onClick={() => setMobileOpen(o => !o)} aria-label="Open menu"
                className="relative flex items-center justify-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md
                  ${isAdmin ? 'bg-yellow-500' : 'bg-accent'}`}>
                  {initials}
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-green-400 border border-white" />
              </button>
            ) : (
              <>
                <Link to="/guest/login" aria-label="Sign in"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors
                    ${isSolid ? 'text-primary hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                  <FaUser className="text-sm" />
                </Link>
                <Link to="/rooms"
                  className="flex items-center gap-1.5 font-tertiary uppercase tracking-[2px] text-[10px]
                    px-3 py-2 bg-accent text-white hover:bg-accent-hover transition-colors rounded">
                  Book <FaArrowRight className="text-[8px]" />
                </Link>
              </>
            )}
            <button onClick={() => setMobileOpen(o => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className={`p-2 transition-colors ${isSolid ? 'text-primary' : 'text-white'}`}>
              {mobileOpen ? <FaTimes className="text-xl" /> : <FaBars className="text-xl" />}
            </button>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════ MOBILE DRAWER ════════════════════════════ */}
      <div className={`fixed inset-0 z-40 lg:hidden transition-all duration-300
        ${mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}>

        {/* backdrop */}
        <div
          className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300
            ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMobileOpen(false)}
        />

        {/* drawer panel */}
        <div className={`absolute top-0 right-0 h-full w-[300px] bg-[#0f0c09] flex flex-col
          transition-transform duration-300 ease-in-out shadow-2xl
          ${mobileOpen ? 'translate-x-0' : 'translate-x-full'}`}>

          {/* drawer header */}
          <div className="flex items-center justify-between px-5 h-[68px] border-b border-white/10 shrink-0">
            <div>
              <p className="font-primary text-white text-base">Bloom Addis</p>
              <p className="font-tertiary uppercase tracking-[3px] text-[8px] text-accent">Hotel · Menu</p>
            </div>
            <button onClick={() => setMobileOpen(false)}
              className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white
                rounded-full hover:bg-white/10 transition-colors"
              aria-label="Close menu">
              <FaTimes className="text-lg" />
            </button>
          </div>

          {/* ── USER PROFILE CARD (when logged in) ── */}
          {activeUser && (
            <div className="mx-4 mt-4 rounded-2xl overflow-hidden border border-white/10 shrink-0">
              {/* card header */}
              <div className="bg-gradient-to-br from-accent/30 to-accent/10 px-4 py-4 flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-base
                  font-bold text-white shadow-lg shrink-0 ring-2 ring-white/20
                  ${isAdmin ? 'bg-yellow-500' : 'bg-accent'}`}>
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-white font-primary text-sm truncate leading-snug">{displayName}</p>
                  <p className="text-white/50 font-tertiary uppercase tracking-[2px] text-[9px] capitalize mt-0.5">
                    {roleLabel}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-green-400/80 font-tertiary text-[8px] uppercase tracking-[2px]">Online</span>
                  </div>
                </div>
              </div>

              {/* quick links for logged-in user */}
              <div className="bg-white/5 divide-y divide-white/5">
                {currentGuest && (
                  <>
                    <MobileProfileLink icon={<FaHome />}          label="Dashboard"   onClick={() => { navigate('/guest');          setMobileOpen(false); }} />
                    <MobileProfileLink icon={<FaCalendarCheck />}  label="My Bookings" onClick={() => { navigate('/guest/bookings'); setMobileOpen(false); }} />
                    <MobileProfileLink icon={<FaCog />}            label="My Profile"  onClick={() => { navigate('/guest/profile');  setMobileOpen(false); }} />
                  </>
                )}
                {currentAdmin && (
                  <MobileProfileLink
                    icon={<FaTachometerAlt className="text-yellow-400" />}
                    label="Admin Dashboard"
                    onClick={() => { navigate('/admin'); setMobileOpen(false); }}
                  />
                )}
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-xs font-tertiary
                    uppercase tracking-[2px] text-red-400 hover:bg-red-500/10 transition-colors">
                  <FaSignOutAlt className="text-sm shrink-0" /> Sign Out
                </button>
              </div>
            </div>
          )}

          {/* ── NAV LINKS ── */}
          <nav className="flex-1 overflow-y-auto px-5 pt-4 pb-2">
            {navLinks.map(({ label, to }) => (
              <Link key={to} to={to}
                onClick={() => { if (to === '/' || to === '/rooms') resetRoomFilterData(); setMobileOpen(false); }}
                className={`flex items-center justify-between py-3.5 border-b border-white/8
                  font-tertiary uppercase tracking-[2px] text-[12px] transition-colors
                  ${isActive(to) ? 'text-accent' : 'text-white/70 hover:text-white'}`}>
                {label}
                {isActive(to) && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
              </Link>
            ))}
          </nav>

          {/* ── BOTTOM CTAs (not logged in) ── */}
          {!activeUser && (
            <div className="px-5 pb-8 pt-4 border-t border-white/10 flex flex-col gap-3 shrink-0">
              <Link to="/rooms" onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 py-3 bg-accent text-white
                  font-tertiary uppercase tracking-[3px] text-xs hover:bg-accent-hover transition-colors rounded-lg">
                Book Now <FaArrowRight className="text-[9px]" />
              </Link>
              <Link to="/guest/login" onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 py-3 border border-white/20 text-white
                  font-tertiary uppercase tracking-[3px] text-xs hover:border-accent hover:text-accent transition-colors rounded-lg">
                <FaUser className="text-[10px]" /> Sign In
              </Link>
              <Link to="/guest/register" onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center py-2.5 text-white/40 hover:text-accent
                  font-tertiary uppercase tracking-[2px] text-[10px] transition-colors">
                Create Account
              </Link>
            </div>
          )}

          {/* safe area spacer on iOS */}
          <div className="h-safe-bottom shrink-0" />
        </div>
      </div>
    </>
  );
}

/* ── Desktop dropdown item ─────────────────────────────────────────────────── */
function DropItem({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[2px]
        text-gray-600 hover:bg-accent/5 hover:text-accent transition-colors text-left group">
      <span className="text-accent text-sm shrink-0 group-hover:scale-110 transition-transform">{icon}</span>
      {label}
    </button>
  );
}

/* ── Mobile profile quick-link ─────────────────────────────────────────────── */
function MobileProfileLink({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 text-xs font-tertiary uppercase tracking-[2px]
        text-white/70 hover:text-white hover:bg-white/5 transition-colors text-left">
      <span className="text-accent text-sm shrink-0">{icon}</span>
      {label}
    </button>
  );
}
