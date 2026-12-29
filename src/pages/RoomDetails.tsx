/**
 * RoomDetails — premium redesign with Front Office quick-action panel.
 *
 * Layout:
 *  1. Full-bleed split hero (large image left + booking panel right, desktop)
 *  2. Breadcrumb + room title with tier badge
 *  3. Photo gallery masonry strip
 *  4. 3-col body: [Description + Policies | Facilities grid | Front-Office Panel]
 *  5. Inclusions strip (what's included)
 *  6. Guest Reviews
 *  7. Related rooms carousel
 *  8. Keyboard-navigable lightbox
 *
 * IMPORTANT — icon safety rule:
 *   All Fa/Md icon components are stored in ICON_MAP and resolved at render time
 *   via a string key. NEVER store <FaX /> JSX elements in module-level data —
 *   it crashes React's lazy initialiser (Cannot convert object to primitive value).
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ScrollToTop } from '../components';
import RoomReviews from '../components/RoomReviews';
import { useRoomContext } from '../context/RoomContext';
import { useBooking } from '../context/BookingContext';
import { fetchRoom, checkRoomAvailability } from '../api';
import type { ApiRoom } from '../api';
import type { Room } from '../types';
import {
  FaWifi, FaSwimmingPool, FaParking, FaCar, FaConciergeBell,
  FaSpa, FaTshirt, FaShieldAlt, FaBriefcase, FaCoffee,
  FaHeartbeat, FaUsers, FaTv, FaSnowflake, FaUtensils,
  FaBath, FaDumbbell, FaBed, FaArrowRight, FaArrowLeft,
  FaCalendarAlt, FaCheckCircle, FaTimesCircle, FaSpinner,
  FaExpand, FaTimes, FaChevronLeft, FaChevronRight,
  FaStar, FaCheck, FaLock, FaPhone, FaEnvelope,
  FaSignInAlt, FaSignOutAlt, FaExclamationTriangle,
  FaBell, FaWrench,
} from 'react-icons/fa';
import { BsArrowsFullscreen, BsPeople } from 'react-icons/bs';
import { MdOutlineRoomService, MdFitnessCenter, MdLocalBar, MdBalcony } from 'react-icons/md';

// ── Icon map (component refs only — never JSX elements at module level) ───────
const ICON_MAP: Record<string, React.ElementType> = {
  FaWifi, FaSwimmingPool, FaParking, FaCar, FaConciergeBell,
  FaSpa, FaTshirt, FaShieldAlt, FaBriefcase, FaCoffee,
  FaHeartbeat, FaUsers, FaTv, FaSnowflake, FaUtensils,
  FaBath, FaDumbbell, FaBed, MdOutlineRoomService,
  MdFitnessCenter, MdLocalBar, MdBalcony,
};

// ── Date helpers ──────────────────────────────────────────────────────────────
function todayStr() { return new Date().toISOString().split('T')[0]; }
function addDays(d: string, n: number) {
  const dt = new Date(d + 'T00:00:00'); dt.setDate(dt.getDate() + n);
  return dt.toISOString().split('T')[0];
}
function nightsBetween(a: string, b: string) {
  return Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
}

// ── Lightbox ──────────────────────────────────────────────────────────────────
function Lightbox({ images, index, onClose, onPrev, onNext }: {
  images: string[]; index: number;
  onClose: () => void; onPrev: () => void; onNext: () => void;
}) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     onClose();
      if (e.key === 'ArrowLeft')  onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, [onClose, onPrev, onNext]);

  return (
    <div className="fixed inset-0 z-[200] bg-black/96 flex items-center justify-center" onClick={onClose}>
      <button onClick={onClose} aria-label="Close"
        className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors rounded-full">
        <FaTimes />
      </button>
      <button onClick={e => { e.stopPropagation(); onPrev(); }} aria-label="Previous"
        className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors rounded-full">
        <FaChevronLeft />
      </button>
      <img src={images[index]} alt={`Photo ${index + 1}`}
        className="max-h-[88vh] max-w-[88vw] object-contain shadow-2xl"
        onClick={e => e.stopPropagation()} />
      <button onClick={e => { e.stopPropagation(); onNext(); }} aria-label="Next"
        className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors rounded-full">
        <FaChevronRight />
      </button>
      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-white/40 text-xs font-tertiary uppercase tracking-[4px]">
        {index + 1} &nbsp;/&nbsp; {images.length}
      </p>
    </div>
  );
}

// ── Front Office quick-action panel (admin only, visible when logged in) ──────
function FrontOfficePanel({ roomId, roomName }: { roomId: number; roomName: string }) {
  const { currentAdmin, bookings, updateBookingStatus, updatePaymentStatus } = useBooking();
  if (!currentAdmin) return null;

  const todayDate = todayStr();
  const roomBookings = bookings.filter(b => b.roomId === roomId);
  const arriving  = roomBookings.filter(b => b.checkIn  === todayDate && (b.status === 'confirmed' || b.status === 'pending'));
  const departing = roomBookings.filter(b => b.checkOut === todayDate && (b.status === 'confirmed' || b.status === 'checked-in'));
  const inHouse   = roomBookings.filter(b => b.status === 'checked-in');
  const upcoming  = roomBookings.filter(b => b.status === 'confirmed' && b.checkIn > todayDate).slice(0, 3);

  return (
    <div className="bg-[#1e293b] text-white rounded-2xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center gap-3">
        <div className="w-8 h-8 bg-accent/20 rounded-lg flex items-center justify-center">
          <FaBell className="text-accent text-sm" />
        </div>
        <div>
          <p className="text-xs font-tertiary uppercase tracking-[3px] text-accent">Front Office</p>
          <p className="text-sm font-medium text-white/80">{roomName}</p>
        </div>
        <Link to="/admin/front-office"
          className="ml-auto text-[10px] font-tertiary uppercase tracking-[2px] text-white/30 hover:text-accent transition-colors flex items-center gap-1">
          Full View <FaArrowRight className="text-[8px]" />
        </Link>
      </div>

      <div className="p-4 space-y-3">
        {/* Arriving today */}
        {arriving.map(b => (
          <div key={b.id} className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <FaSignInAlt className="text-green-400 text-xs shrink-0" />
              <span className="text-xs font-tertiary uppercase tracking-[1px] text-green-400">Arriving Today</span>
            </div>
            <p className="text-sm font-medium">{b.guestName}</p>
            <p className="text-xs text-white/40">{b.nights} night{b.nights !== 1 ? 's' : ''} · {b.adults} guest{b.adults !== 1 ? 's' : ''}</p>
            <div className="flex gap-2 mt-3">
              {b.paymentStatus === 'unpaid' && (
                <button onClick={() => updatePaymentStatus(b.id, 'paid')}
                  className="flex-1 text-[10px] font-tertiary uppercase tracking-[1px] py-1.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg hover:bg-amber-500/30 transition-colors">
                  Collect $
                </button>
              )}
              <button onClick={() => updateBookingStatus(b.id, 'checked-in')}
                className="flex-1 text-[10px] font-tertiary uppercase tracking-[1px] py-1.5 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg hover:bg-green-500/30 transition-colors flex items-center justify-center gap-1">
                <FaCheck className="text-[8px]" /> Check In
              </button>
            </div>
          </div>
        ))}

        {/* Departing today */}
        {departing.map(b => (
          <div key={b.id} className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <FaSignOutAlt className="text-blue-400 text-xs shrink-0" />
              <span className="text-xs font-tertiary uppercase tracking-[1px] text-blue-400">Departing Today</span>
            </div>
            <p className="text-sm font-medium">{b.guestName}</p>
            <button onClick={() => updateBookingStatus(b.id, 'checked-out')}
              className="mt-3 w-full text-[10px] font-tertiary uppercase tracking-[1px] py-1.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-500/30 transition-colors">
              Check Out
            </button>
          </div>
        ))}

        {/* In house */}
        {inHouse.map(b => (
          <div key={b.id} className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1">
              <FaBed className="text-accent text-xs shrink-0" />
              <span className="text-xs font-tertiary uppercase tracking-[1px] text-accent">In House</span>
            </div>
            <p className="text-sm font-medium">{b.guestName}</p>
            <p className="text-xs text-white/40">Checking out {b.checkOut}</p>
          </div>
        ))}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-white/30 mb-2">Upcoming</p>
            {upcoming.map(b => (
              <div key={b.id} className="flex items-center gap-2 py-2 border-t border-white/5">
                <FaCalendarAlt className="text-white/20 text-xs shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{b.guestName}</p>
                  <p className="text-[10px] text-white/30">{b.checkIn} · {b.nights}n</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Nothing for today */}
        {arriving.length === 0 && departing.length === 0 && inHouse.length === 0 && (
          <p className="text-center py-4 text-white/20 text-xs font-tertiary uppercase tracking-[2px]">
            No activity today
          </p>
        )}

        {/* Quick links */}
        <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2">
          {[
            { label: 'Check-in', icon: FaSignInAlt, to: '/admin/front-office', cls: 'text-green-400' },
            { label: 'Service',  icon: MdOutlineRoomService, to: '/admin/front-office', cls: 'text-yellow-400' },
            { label: 'Maint.',   icon: FaWrench, to: '/admin/front-office', cls: 'text-red-400' },
          ].map(({ label, icon: Icon, to, cls }) => (
            <Link key={label} to={to}
              className="flex flex-col items-center gap-1.5 py-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <Icon className={`${cls} text-sm`} />
              <span className="text-[9px] font-tertiary uppercase tracking-[1px] text-white/40">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── What's included strip data (plain strings — no icons at module level) ─────
const INCLUSIONS = [
  { icon: 'FaWifi',      label: 'Free Wi-Fi',         sub: '500 Mbps fibre' },
  { icon: 'FaCoffee',    label: 'Coffee & Tea',        sub: 'Daily replenish' },
  { icon: 'FaBath',      label: 'Luxury Toiletries',   sub: 'Organic products' },
  { icon: 'FaShieldAlt', label: 'Safe & Security',     sub: '24-hr CCTV' },
  { icon: 'FaTv',        label: 'Smart TV',            sub: '55" 4K streaming' },
  { icon: 'FaSnowflake', label: 'Climate Control',     sub: 'Dual-zone A/C' },
];

const POLICIES = [
  { icon: 'FaCalendarAlt', text: 'Check-in 3:00 PM  ·  Check-out 12:00 Noon' },
  { icon: 'FaCheck',       text: 'Free cancellation up to 48 hours before arrival' },
  { icon: 'FaLock',        text: 'No credit card required to reserve' },
  { icon: 'FaBell',        text: 'Instant confirmation by email' },
  { icon: 'FaWrench',      text: '24-hour maintenance & room service' },
  { icon: 'FaPhone',       text: 'Dedicated guest services line' },
];

// Use FaCalendarAlt in the POLICIES — extend ICON_MAP at render with these extras
const EXTRA_ICONS: Record<string, React.ElementType> = {
  FaCalendarAlt, FaCheck, FaLock, FaBell, FaWrench, FaPhone, FaEnvelope,
};

// ── Main component ────────────────────────────────────────────────────────────
export default function RoomDetails() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { rooms } = useRoomContext();

  const ctxRoom  = rooms.find(r => r.id === Number(id));
  const [detail,  setDetail]  = useState<ApiRoom | null>(null);
  const [loading, setLoading] = useState(!ctxRoom);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchRoom(Number(id))
      .then(d => { setDetail(d); setLoading(false); })
      .catch(() => { setLoading(false); if (!ctxRoom) setError('Room not found.'); });
  }, [id]); // eslint-disable-line

  const room: Room | ApiRoom | null = detail ?? ctxRoom ?? null;

  // Images
  const heroSrc   = detail?.image_lg || detail?.image || (ctxRoom as Room | undefined)?.imageLg || (ctxRoom as Room | undefined)?.image || '';
  const apiImages = detail?.images?.map(i => i.image) ?? [];
  const allImages = heroSrc ? [heroSrc, ...apiImages.filter(s => s !== heroSrc)] : apiImages;
  const [lbIdx, setLbIdx] = useState<number | null>(null);

  // Gallery strip ref for scroll
  const galleryRef = useRef<HTMLDivElement>(null);

  // Availability — allow today as the earliest check-in
  const [checkIn,  setCheckIn]  = useState(() => todayStr());
  const [checkOut, setCheckOut] = useState(() => addDays(todayStr(), 1));
  const [avail,    setAvail]    = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  const doCheck = async () => {
    if (!id) return;
    setChecking(true); setAvail(null);
    try {
      const res = await checkRoomAvailability(Number(id), checkIn, checkOut);
      setAvail(res.available);
    } catch { setAvail(null); }
    finally { setChecking(false); }
  };

  const nights  = nightsBetween(checkIn, checkOut);
  const related = rooms.filter(r => r.id !== Number(id)).slice(0, 3);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading && !ctxRoom) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <FaSpinner className="text-accent text-3xl animate-spin" />
    </div>
  );

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !room) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-4">
      <FaExclamationTriangle className="text-accent text-3xl" />
      <h2 className="font-primary text-3xl">Room Not Found</h2>
      <p className="text-gray-400 text-sm max-w-xs">This room may no longer be available.</p>
      <Link to="/rooms" className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 hover:bg-accent-hover transition-colors">
        View All Rooms <FaArrowRight className="text-[9px]" />
      </Link>
    </div>
  );

  // Normalise fields
  const name        = room.name;
  const description = room.description || '';
  const size        = room.size;
  const maxPerson   = 'max_person' in room ? room.max_person : (room as Room).maxPerson;
  const price       = typeof room.price === 'string' ? parseFloat(room.price) : (room as Room).price;
  const isAvailable = 'is_available' in room ? room.is_available : (room as Room).isAvailable;
  const tier        = 'tier' in room ? room.tier : (price >= 300 ? 'premium' : 'standard');

  type FacilityItem = { name: string; icon: string };
  const facilities: FacilityItem[] = detail
    ? detail.facilities.map(f => ({ name: f.name, icon: f.icon_name }))
    : ((room as Room).facilities ?? []);

  const AllIcons = { ...ICON_MAP, ...EXTRA_ICONS };

  return (
    <div className="bg-white min-h-screen">
      <ScrollToTop />

      {/* ══ 1. SPLIT HERO ════════════════════════════════════════════════════ */}
      <div className="relative h-[55vh] lg:h-[75vh] overflow-hidden">
        {/* Full-bleed hero image */}
        {heroSrc ? (
          <img src={heroSrc} alt={name} className="w-full h-full object-cover" loading="eager" />
        ) : (
          <div className="w-full h-full bg-gray-900 flex items-center justify-center">
            <FaBed className="text-white/10 text-8xl" />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />

        {/* Back + breadcrumb */}
        <div className="absolute top-6 left-6 flex items-center gap-3">
          <button onClick={() => navigate(-1)}
            className="w-9 h-9 bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors group rounded-full">
            <FaArrowLeft className="text-xs group-hover:-translate-x-0.5 transition-transform" />
          </button>
          <div className="hidden sm:flex items-center gap-2 text-white/50 font-tertiary text-[10px] uppercase tracking-[2px]">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to="/rooms" className="hover:text-white transition-colors">Rooms</Link>
            <span>/</span>
            <span className="text-white/80">{name}</span>
          </div>
        </div>

        {/* Room title + tier badge */}
        <div className="absolute bottom-0 left-0 right-0 px-6 lg:px-16 pb-10">
          <div className="flex items-center gap-3 mb-3">
            <span className={`text-[9px] font-tertiary uppercase tracking-[3px] px-3 py-1 border
              ${tier === 'premium' ? 'border-accent text-accent bg-accent/10' : 'border-white/30 text-white/60'}`}>
              {tier === 'premium' ? '★ Premium Suite' : 'Standard Room'}
            </span>
            {isAvailable
              ? <span className="text-[9px] font-tertiary uppercase tracking-[2px] text-green-400 flex items-center gap-1"><FaCheckCircle className="text-[8px]" /> Available</span>
              : <span className="text-[9px] font-tertiary uppercase tracking-[2px] text-red-400 flex items-center gap-1"><FaTimesCircle className="text-[8px]" /> Unavailable</span>}
          </div>
          <h1 className="font-primary text-4xl lg:text-6xl text-white leading-none mb-1">{name}</h1>
          <p className="text-white/50 font-tertiary uppercase tracking-[4px] text-xs">Bloom Addis Hotel · Addis Ababa</p>
        </div>

        {/* Photo count badge */}
        {allImages.length > 1 && (
          <button onClick={() => setLbIdx(0)}
            className="absolute bottom-10 right-6 lg:right-16 flex items-center gap-2
              bg-black/40 backdrop-blur-sm border border-white/20 text-white
              font-tertiary uppercase tracking-[2px] text-[10px] px-4 py-2.5
              hover:bg-black/60 transition-all rounded-full">
            <FaExpand className="text-[9px]" /> {allImages.length} Photos
          </button>
        )}
      </div>

      {/* ══ 2. STATS BAR ═════════════════════════════════════════════════════ */}
      <div className="bg-[#0f0c09] text-white">
        <div className="container mx-auto max-w-7xl px-4 lg:px-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-white/10">
            {[
              { Icon: BsArrowsFullscreen, val: `${size} m²`,     sub: 'Room Size' },
              { Icon: BsPeople,           val: `Max ${maxPerson}`,sub: 'Guests'    },
              { Icon: FaStar,             val: '4-Star',          sub: 'Category'  },
              { Icon: FaCalendarAlt,      val: `$${price}`,       sub: 'Per Night' },
            ].map(({ Icon, val, sub }) => (
              <div key={sub} className="flex items-center gap-3 px-6 py-5">
                <Icon className="text-accent text-lg shrink-0" />
                <div>
                  <p className="font-primary text-xl text-white">{val}</p>
                  <p className="font-tertiary uppercase tracking-[2px] text-[9px] text-white/30">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ 3. GALLERY STRIP ═════════════════════════════════════════════════ */}
      {allImages.length > 1 && (
        <div className="border-b border-gray-100 bg-gray-50">
          <div ref={galleryRef}
            className="flex gap-2 overflow-x-auto px-4 lg:px-16 py-4 scrollbar-none"
            style={{ scrollbarWidth: 'none' }}>
            {allImages.slice(0, 8).map((src, i) => (
              <button key={src + i} onClick={() => setLbIdx(i)}
                className={`relative shrink-0 h-20 rounded-lg overflow-hidden group focus:outline-none
                  ${i === 0 ? 'w-36' : 'w-24'}`}>
                <img src={src} alt={`Photo ${i + 1}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                {i === 7 && allImages.length > 8 && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <span className="text-white font-primary text-base">+{allImages.length - 8}</span>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ══ 4. MAIN BODY ═════════════════════════════════════════════════════ */}
      <div className="container mx-auto max-w-7xl px-4 lg:px-0 py-16">
        <div className="grid lg:grid-cols-12 gap-10">

          {/* ── Col 1: Description + Facilities ─────────────────────────── */}
          <div className="lg:col-span-5 space-y-10">

            {/* Description */}
            {description && (
              <div>
                <span className="section-label">Overview</span>
                <h2 className="font-primary text-3xl mb-5">{name}</h2>
                <p className="text-gray-500 leading-relaxed">{description}</p>
              </div>
            )}

            {/* Facilities */}
            {facilities.length > 0 ? (
              <div>
                <span className="section-label">Amenities</span>
                <h3 className="font-primary text-2xl mb-5">Room Features</h3>
                <div className="grid grid-cols-2 gap-2">
                  {facilities.map(f => {
                    const Icon = AllIcons[f.icon] ?? FaBed;
                    return (
                      <div key={f.name}
                        className="flex items-center gap-3 px-4 py-3 border border-gray-100 hover:border-accent/40 hover:bg-accent/5 transition-all group">
                        <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-white transition-all">
                          <Icon className="text-accent group-hover:text-white text-sm transition-colors" />
                        </div>
                        <span className="text-[11px] font-tertiary uppercase tracking-[1px] text-gray-500 group-hover:text-gray-700 transition-colors">
                          {f.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Fallback facilities when API has none */
              <div>
                <span className="section-label">Amenities</span>
                <h3 className="font-primary text-2xl mb-5">Room Features</h3>
                <div className="grid grid-cols-2 gap-2">
                  {INCLUSIONS.map(f => {
                    const Icon = AllIcons[f.icon] ?? FaBed;
                    return (
                      <div key={f.label}
                        className="flex items-center gap-3 px-4 py-3 border border-gray-100 hover:border-accent/40 hover:bg-accent/5 transition-all group">
                        <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-accent transition-all">
                          <Icon className="text-accent group-hover:text-white text-sm transition-colors" />
                        </div>
                        <span className="text-[11px] font-tertiary uppercase tracking-[1px] text-gray-500">{f.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Policies */}
            <div>
              <span className="section-label">Policies</span>
              <h3 className="font-primary text-2xl mb-5">Hotel Policies</h3>
              <div className="space-y-3">
                {POLICIES.map(p => {
                  const Icon = AllIcons[p.icon] ?? FaCheck;
                  return (
                    <div key={p.text} className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-accent/10 rounded flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="text-accent text-[10px]" />
                      </div>
                      <p className="text-sm text-gray-500 leading-relaxed">{p.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Col 2: Booking panel ─────────────────────────────────────── */}
          <div className="lg:col-span-4 space-y-4">
            <div className="sticky top-6 space-y-4">

              {/* Price card */}
              <div className="bg-[#faf8f5] border border-[#ede8e0] p-6">
                <div className="flex items-end justify-between mb-3">
                  <div>
                    <span className="font-primary text-5xl text-accent">${price}</span>
                    <span className="font-tertiary text-xs uppercase tracking-[2px] text-gray-400 ml-1">/night</span>
                  </div>
                  {isAvailable
                    ? <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-green-600 bg-green-100 px-2 py-1">Available</span>
                    : <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-red-500 bg-red-50 px-2 py-1">Unavailable</span>}
                </div>
                <p className="text-xs text-gray-400 font-tertiary">All taxes & service charges included</p>
                {nights > 1 && (
                  <div className="mt-3 pt-3 border-t border-[#ede8e0] flex items-center justify-between">
                    <span className="text-xs text-gray-400 font-tertiary">{nights} nights total</span>
                    <span className="font-primary text-xl text-gray-700">${price * nights}</span>
                  </div>
                )}
              </div>

              {/* Date picker */}
              <div className="bg-white border border-gray-200 p-5 space-y-3">
                <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-gray-400">Select Dates</p>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Check-in</label>
                    <div className="relative">
                      <FaCalendarAlt className="absolute left-2.5 top-1/2 -translate-y-1/2 text-accent text-[10px]" />
                      <input type="date" value={checkIn} min={todayStr()}
                        onChange={e => { setCheckIn(e.target.value); setAvail(null); if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }}
                        className="w-full pl-7 pr-2 py-2.5 border border-gray-200 text-xs focus:outline-none focus:border-accent bg-white" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Check-out</label>
                    <div className="relative">
                      <FaCalendarAlt className="absolute left-2.5 top-1/2 -translate-y-1/2 text-accent text-[10px]" />
                      <input type="date" value={checkOut} min={addDays(checkIn, 1)}
                        onChange={e => { setCheckOut(e.target.value); setAvail(null); }}
                        className="w-full pl-7 pr-2 py-2.5 border border-gray-200 text-xs focus:outline-none focus:border-accent bg-white" />
                    </div>
                  </div>
                </div>

                <button onClick={doCheck} disabled={checking || !isAvailable}
                  className="w-full py-2.5 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-[10px] hover:border-accent hover:text-accent transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                  {checking ? <FaSpinner className="animate-spin text-[9px]" /> : <FaCalendarAlt className="text-[9px]" />}
                  {checking ? 'Checking…' : 'Check Availability'}
                </button>

                {avail === true && (
                  <div className="flex items-center gap-2 bg-green-50 border border-green-200 px-3 py-2 text-green-700 text-[10px] font-tertiary uppercase tracking-[1px]">
                    <FaCheckCircle className="text-green-500 shrink-0" /> Available — {nights} night{nights !== 1 ? 's' : ''}
                  </div>
                )}
                {avail === false && (
                  <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-2 text-red-600 text-[10px] font-tertiary uppercase tracking-[1px]">
                    <FaTimesCircle className="text-red-400 shrink-0" /> Not available for those dates
                  </div>
                )}
              </div>

              {/* Book CTA */}
              {isAvailable ? (
                <Link
                  to={`/book/${id}?checkIn=${checkIn}&checkOut=${checkOut}`}
                  className="w-full flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[4px] text-xs py-4 hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20">
                  Reserve Now <FaArrowRight className="text-[9px]" />
                </Link>
              ) : (
                <div className="w-full flex items-center justify-center bg-gray-200 text-gray-400 font-tertiary uppercase tracking-[3px] text-xs py-4 cursor-not-allowed">
                  Currently Unavailable
                </div>
              )}

              {/* Trust badges */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: FaLock,   label: 'Secure Booking' },
                  { Icon: FaCheck,  label: 'Instant Confirm' },
                  { Icon: FaPhone,  label: '24/7 Support' },
                ].map(({ Icon, label }) => (
                  <div key={label} className="flex flex-col items-center gap-1.5 py-3 bg-gray-50 border border-gray-100 rounded-lg">
                    <Icon className="text-accent text-sm" />
                    <span className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 text-center leading-tight">{label}</span>
                  </div>
                ))}
              </div>

              {/* Contact */}
              <div className="border border-gray-100 p-4 space-y-2">
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">Need help?</p>
                <a href="tel:+251115517777" className="flex items-center gap-2 text-sm text-gray-600 hover:text-accent transition-colors">
                  <FaPhone className="text-accent text-xs" /> +251 11 551 7777
                </a>
                <a href="mailto:reservations@addisbloomhotel.com" className="flex items-center gap-2 text-sm text-gray-600 hover:text-accent transition-colors">
                  <FaEnvelope className="text-accent text-xs" /> reservations@addisbloomhotel.com
                </a>
              </div>
            </div>
          </div>

          {/* ── Col 3: Front Office panel ──────────────────────────────── */}
          <div className="lg:col-span-3">
            <div className="sticky top-6">
              <FrontOfficePanel roomId={Number(id)} roomName={name} />
            </div>
          </div>

        </div>
      </div>

      {/* ══ 5. WHAT'S INCLUDED STRIP ══════════════════════════════════════════ */}
      <div className="bg-[#0f0c09] py-14">
        <div className="container mx-auto max-w-7xl px-4 lg:px-0">
          <div className="text-center mb-10">
            <span className="font-tertiary uppercase tracking-[5px] text-accent text-xs">Every Room</span>
            <h3 className="font-primary text-3xl text-white mt-1">What's Included</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {INCLUSIONS.map(({ icon, label, sub }) => {
              const Icon = AllIcons[icon] ?? FaBed;
              return (
                <div key={label} className="flex flex-col items-center text-center gap-3 p-5 border border-white/10 hover:border-accent/40 hover:bg-white/5 transition-all group">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center group-hover:bg-accent transition-all">
                    <Icon className="text-accent group-hover:text-white text-lg transition-colors" />
                  </div>
                  <div>
                    <p className="text-white text-xs font-tertiary uppercase tracking-[1px]">{label}</p>
                    <p className="text-white/30 text-[10px] mt-0.5">{sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ══ 5. GUEST REVIEWS ══════════════════════════════════════════════════ */}
      <div className="py-16 bg-gray-50">
        <div className="container mx-auto max-w-7xl px-4 lg:px-0">
          <div className="mb-10">
            <span className="section-label">Guest Experiences</span>
            <h3 className="font-primary text-3xl">Reviews for {name}</h3>
          </div>
          <div className="bg-white shadow-sm border border-gray-100 p-8">
            <RoomReviews roomId={Number(id)} roomName={name} />
          </div>
        </div>
      </div>

      {/* ══ 7. RELATED ROOMS ══════════════════════════════════════════════════ */}
      {related.length > 0 && (
        <div className="py-16 bg-white">
          <div className="container mx-auto max-w-7xl px-4 lg:px-0">
            <div className="flex items-end justify-between mb-10">
              <div>
                <span className="section-label">Explore More</span>
                <h3 className="font-primary text-3xl">Other Rooms &amp; Suites</h3>
              </div>
              <Link to="/rooms" className="hidden sm:flex items-center gap-2 text-xs font-tertiary uppercase tracking-[3px] text-accent hover:underline">
                View All <FaArrowRight className="text-[9px]" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map(r => {
                const rPrice = typeof r.price === 'string' ? parseFloat(r.price) : (r as Room).price;
                const rImg   = (r as Room).imageLg || (r as Room).image || '';
                const rMax   = (r as Room).maxPerson ?? maxPerson;
                return (
                  <Link key={r.id} to={`/room/${r.id}`}
                    className="group bg-white border border-gray-100 hover:border-accent/30 hover:shadow-xl transition-all overflow-hidden">
                    <div className="h-52 overflow-hidden relative">
                      <img src={rImg} alt={r.name} loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                      <div className="absolute top-3 right-3 bg-accent text-white font-primary text-sm px-2 py-0.5">
                        ${rPrice}
                      </div>
                    </div>
                    <div className="p-5">
                      <h4 className="font-primary text-xl mb-1">{r.name}</h4>
                      <div className="flex items-center gap-4 text-xs text-gray-400 font-tertiary uppercase tracking-[1px]">
                        <span className="flex items-center gap-1"><BsArrowsFullscreen className="text-accent" />{r.size}m²</span>
                        <span className="flex items-center gap-1"><BsPeople className="text-accent" />Max {rMax}</span>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">/night</span>
                        <span className="flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[2px] text-accent group-hover:gap-2 transition-all">
                          View Details <FaArrowRight className="text-[8px]" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══ LIGHTBOX ══════════════════════════════════════════════════════════ */}
      {lbIdx !== null && allImages.length > 0 && (
        <Lightbox
          images={allImages}
          index={lbIdx}
          onClose={() => setLbIdx(null)}
          onPrev={() => setLbIdx(i => (i! - 1 + allImages.length) % allImages.length)}
          onNext={() => setLbIdx(i => (i! + 1) % allImages.length)}
        />
      )}
    </div>
  );
}
