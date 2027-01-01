import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookForm, ScrollToTop, Room, RoomFilter, RoomSkeleton } from '../components';
import { useRoomContext } from '../context/RoomContext';
import { FaBalanceScale, FaArrowRight, FaConciergeBell, FaCalendarCheck, FaUsers, FaUndo } from 'react-icons/fa';
import type { Room as RoomType } from '../types';

// Stagger delay map for grid cards
const DELAYS = ['0ms','80ms','160ms','240ms','320ms','400ms','480ms','560ms'];

export default function RoomsPage() {
  const { rooms, loading, checkIn, checkOut, adults, kids, resetRoomFilterData } = useRoomContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtered, setFiltered] = useState<RoomType[] | null>(null);
  const displayRooms = filtered ?? rooms;
  const availCount   = rooms.filter(r => r.isAvailable !== false).length;

  const hasSearch = Boolean(searchParams.get('check_in') || searchParams.get('check_out') || searchParams.get('adults'));
  const nights = (() => {
    if (!checkIn || !checkOut) return 1;
    const diff = (new Date(checkOut + 'T00:00:00').getTime() - new Date(checkIn + 'T00:00:00').getTime()) / 86400000;
    return diff > 0 ? Math.round(diff) : 1;
  })();

  // Clear local sidebar filter whenever a new BookForm search updates rooms
  useEffect(() => {
    setFiltered(null);
  }, [rooms]);

  return (
    <div className="bg-white overflow-x-hidden">
      <ScrollToTop />

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div className="bg-room min-h-[280px] sm:min-h-[320px] lg:min-h-[350px] relative flex flex-col justify-end bg-cover bg-center pt-20">
        {/* Layered overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/35 to-transparent" />

        {/* Decorative floating orbs */}
        <div className="absolute top-12 right-16 w-56 h-56 rounded-full bg-accent/5 blur-3xl pointer-events-none animate-float" />
        <div className="absolute bottom-12 left-10 w-40 h-40 rounded-full bg-accent/8 blur-2xl pointer-events-none"
          style={{ animation: 'float 4.5s ease-in-out infinite', animationDelay: '1.2s' }} />

        <div className="relative z-10 container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-7 sm:pb-9">

          {/* Breadcrumb */}
          <nav className="animate-fade-in flex items-center gap-2 text-white/45 font-tertiary text-[10px] uppercase tracking-[2px] mb-3">
            <Link to="/" className="hover:text-accent transition-colors">Home</Link>
            <span className="text-white/20">/</span>
            <span className="text-white/70">Rooms &amp; Suites</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">

            {/* Title block */}
            <div>
              <p className="animate-slide-left-3d font-tertiary uppercase tracking-[6px] text-accent text-[10px] mb-1.5">
                Bloom Addis Hotel · Addis Ababa
              </p>
              <h1 className="animate-fade-up-3d font-primary leading-none text-white mb-2.5"
                style={{ fontSize: 'clamp(2.1rem, 4.8vw, 3.5rem)' }}>
                Rooms &amp; Suites
              </h1>
              <p className="animate-reveal-up font-tertiary text-white/60 text-xs sm:text-sm max-w-md leading-relaxed tracking-wide"
                style={{ animationDelay: '0.15s' }}>
                Discover our thoughtfully designed rooms — each a blend of modern luxury and authentic Ethiopian warmth.
              </p>
            </div>

            {/* Stats row */}
            <div className="animate-slide-right-3d inline-flex items-stretch shrink-0 rounded-xl overflow-hidden border border-white/10 self-start lg:self-auto">
              {[
                { value: rooms.length, label: 'Room Types',    gold: true  },
                { value: availCount,   label: 'Available',     gold: false },
                { value: '4★',         label: 'Star Category', gold: false },
              ].map(({ value, label, gold }, i) => (
                <div key={label}
                  className={`px-5 py-3 text-center border-r border-white/10 last:border-0
                    ${i === 0 ? 'bg-accent/15 backdrop-blur-sm' : 'bg-black/20 backdrop-blur-sm'}`}>
                  <p className={`font-primary text-2xl sm:text-3xl leading-none mb-1 ${gold ? 'text-accent' : 'text-white'}`}>
                    {value}
                  </p>
                  <p className="font-tertiary uppercase tracking-[2px] text-[8px] text-white/45">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Booking form ──────────────────────────────────────────────────── */}
      <div className="bg-[#0f0c09] py-2.5 sm:py-3 relative z-20">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <BookForm />
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-14">

        {/* Section header with 3D entrance */}
        <div className="text-center mb-7 sm:mb-8" style={{ perspective: '800px' }}>
          <div className="animate-fade-in flex items-center justify-center gap-3 mb-2">
            <div className="h-px w-16 bg-gradient-to-r from-transparent via-accent/50 to-accent/50" />
            <FaConciergeBell className="text-accent text-xs" />
            <div className="h-px w-16 bg-gradient-to-l from-transparent via-accent/50 to-accent/50" />
          </div>

          <p className="animate-reveal-up font-tertiary uppercase tracking-[5px] text-[10px] text-accent mb-1">
            Bloom Addis Hotel
          </p>
          <h2 className="animate-fade-up-3d font-primary text-gray-900 leading-none mb-2.5"
            style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.45rem)', animationDelay: '0.05s' }}>
            Rooms &amp; Suites
          </h2>

          <div className="animate-scale-pop flex items-center justify-center gap-2.5 mb-2.5"
            style={{ animationDelay: '0.15s' }}>
            <div className="h-px w-8 bg-accent/30" />
            <div className="w-1.5 h-1.5 bg-accent rotate-45 shadow-[0_0_8px_2px_rgba(163,125,76,0.4)]" />
            <div className="h-px w-8 bg-accent/30" />
          </div>

          <p className="animate-reveal-up font-tertiary text-xs sm:text-sm text-gray-400 max-w-lg mx-auto leading-relaxed tracking-wide"
            style={{ animationDelay: '0.2s' }}>
            Each room is a refined sanctuary — blending contemporary comfort with the warmth of Ethiopian hospitality.
          </p>
        </div>

        {/* ── Two-column layout: sidebar + grid ─────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* LEFT — animated sticky sidebar */}
          <div className="w-full lg:w-[268px] shrink-0 lg:sticky lg:top-[84px] animate-slide-left-3d"
            style={{ animationDelay: '0.1s' }}>
            <RoomFilter rooms={rooms} onFilter={setFiltered} />
          </div>

          {/* RIGHT — room grid */}
          <div className="flex-1 min-w-0">

            {/* Active Availability Search Banner */}
            {hasSearch && !loading && (
              <div className="mb-5 bg-[#faf7f2] border border-accent/30 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-gray-800 font-semibold">
                    <FaCalendarCheck className="text-accent text-[11px]" />
                    {checkIn} → {checkOut}
                    <span className="text-accent font-tertiary uppercase tracking-[1px] text-[10px]">
                      ({nights} night{nights !== 1 ? 's' : ''})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-gray-600">
                    <FaUsers className="text-accent text-[11px]" />
                    {adults}{kids && kids !== '0 Kid' ? `, ${kids}` : ''}
                  </span>
                  <span className="text-emerald-700 font-semibold">
                    {availCount} available
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchParams({});
                    resetRoomFilterData();
                    setFiltered(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-500 hover:text-accent transition-colors"
                >
                  <FaUndo className="text-[9px]" /> Reset Search
                </button>
              </div>
            )}

            {/* Result count bar */}
            {!loading && (
              <div className="animate-fade-in flex items-center justify-between mb-5 pb-3 border-b border-gray-100">
                <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400">
                  Showing{' '}
                  <span className="text-accent font-semibold text-sm">{displayRooms.length}</span>
                  {' '}of <span className="text-gray-600">{rooms.length}</span> rooms
                </p>
                {filtered !== null && (
                  <button
                    onClick={() => setFiltered(null)}
                    className="font-tertiary uppercase tracking-[2px] text-[9px] text-red-400
                      hover:text-red-600 transition-colors border border-red-200 hover:border-red-400
                      px-3 py-1.5"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {/* Loading skeletons */}
            {loading ? (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-reveal-up" style={{ animationDelay: `${i * 80}ms` }}>
                    <RoomSkeleton />
                  </div>
                ))}
              </div>

            /* Empty state */
            ) : displayRooms.length === 0 ? (
              <div className="animate-scale-pop text-center py-28 border border-dashed border-gray-200">
                <div className="w-16 h-16 bg-accent/8 border border-accent/20 flex items-center justify-center mx-auto mb-5">
                  <FaConciergeBell className="text-accent/50 text-2xl" />
                </div>
                <h3 className="font-primary text-2xl text-gray-600 mb-2">No Rooms Match</h3>
                <p className="text-gray-400 font-tertiary text-xs uppercase tracking-[3px] mb-7">
                  Try adjusting your filters
                </p>
                <button
                  onClick={() => setFiltered(null)}
                  className="font-tertiary uppercase tracking-[3px] text-xs px-8 py-3.5
                    bg-accent text-white hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20"
                >
                  Clear Filters
                </button>
              </div>

            /* Room cards with 3D flip-in stagger */
            ) : (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-6"
                style={{ perspective: '1200px' }}>
                {displayRooms.map((room, i) => (
                  <div
                    key={room.id}
                    className="animate-flip-in"
                    style={{
                      animationDelay: DELAYS[i % DELAYS.length],
                      animationFillMode: 'both',
                    }}
                  >
                    <Room room={room} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Bottom CTA ──────────────────────────────────────────────────── */}
        {!loading && displayRooms.length > 0 && (
          <div className="animate-reveal-up mt-12 relative overflow-hidden bg-[#0f0c09] rounded-2xl px-6 sm:px-8 py-8
            flex flex-col sm:flex-row items-center justify-between gap-6"
            style={{ animationDelay: '0.3s' }}>

            {/* Background glow orbs */}
            <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-accent/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-48 h-48 rounded-full bg-accent/8 blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <p className="font-tertiary uppercase tracking-[5px] text-[9px] text-accent mb-2">Need Help?</p>
              <h3 className="font-primary text-[28px] text-white leading-tight mb-1">
                Not sure which room to choose?
              </h3>
              <p className="text-white/35 font-tertiary text-xs tracking-wide">
                Our concierge team is available 24 / 7 to assist you.
              </p>
            </div>

            <div className="relative z-10 flex items-center gap-3 shrink-0">
              <Link to="/compare"
                className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-[10px]
                  px-6 py-3.5 border border-white/15 text-white
                  hover:border-accent hover:text-accent transition-all duration-300">
                <FaBalanceScale className="text-xs" /> Compare
              </Link>
              <Link to="/contact"
                className="group flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-[10px]
                  px-7 py-3.5 bg-accent text-white hover:bg-accent-hover transition-colors
                  shadow-lg shadow-accent/30 relative overflow-hidden">
                <span className="relative z-10">Contact Us</span>
                <FaArrowRight className="text-[9px] relative z-10 group-hover:translate-x-0.5 transition-transform" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent
                  -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
