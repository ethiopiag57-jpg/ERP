import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookForm, ScrollToTop, Room, RoomFilter, RoomSkeleton } from '../components';
import { useRoomContext } from '../context/RoomContext';
import { FaBalanceScale, FaArrowRight, FaConciergeBell } from 'react-icons/fa';
import images from '../assets';
import type { Room as RoomType } from '../types';

// Local fallback images by room id
const LOCAL_IMAGES: Record<number, string> = {
  1: images.Room1ImgLg, 2: images.Room2ImgLg, 3: images.Room3ImgLg, 4: images.Room4ImgLg,
  5: images.Room5ImgLg, 6: images.Room6ImgLg, 7: images.Room7ImgLg, 8: images.Room8ImgLg,
};
function roomFallback(id: number) { return LOCAL_IMAGES[id] ?? images.Room1ImgLg; }

// Stagger delay map for grid cards
const DELAYS = ['0ms','80ms','160ms','240ms','320ms','400ms','480ms','560ms'];

export default function RoomsPage() {
  const { rooms, loading } = useRoomContext();
  const [filtered, setFiltered] = useState<RoomType[] | null>(null);
  const displayRooms = filtered ?? rooms;
  const availCount   = rooms.filter(r => r.isAvailable !== false).length;

  return (
    <div className="bg-white overflow-x-hidden">
      <ScrollToTop />

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div className="bg-room min-h-[480px] lg:min-h-[560px] relative flex flex-col justify-end bg-cover bg-center pt-24">
        {/* Layered overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />

        {/* Decorative floating orbs */}
        <div className="absolute top-20 right-20 w-64 h-64 rounded-full bg-accent/5 blur-3xl pointer-events-none animate-float" />
        <div className="absolute bottom-20 left-10 w-48 h-48 rounded-full bg-accent/8 blur-2xl pointer-events-none"
          style={{ animation: 'float 4.5s ease-in-out infinite', animationDelay: '1.2s' }} />

        <div className="relative z-10 container mx-auto max-w-7xl px-4 lg:px-0 pb-16">

          {/* Breadcrumb */}
          <nav className="animate-fade-in flex items-center gap-2 text-white/40 font-tertiary text-[10px] uppercase tracking-[2px] mb-6">
            <Link to="/" className="hover:text-accent transition-colors">Home</Link>
            <span className="text-white/20">/</span>
            <span className="text-white/60">Rooms &amp; Suites</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">

            {/* Title block */}
            <div>
              <p className="animate-slide-left-3d font-tertiary uppercase tracking-[7px] text-accent text-[11px] mb-3">
                Bloom Addis Hotel · Addis Ababa
              </p>
              <h1 className="animate-fade-up-3d font-primary leading-none text-white mb-5"
                style={{ fontSize: 'clamp(2.8rem, 7vw, 5rem)' }}>
                Rooms &amp;<br className="hidden sm:block" /> Suites
              </h1>
              <p className="animate-reveal-up font-tertiary text-white/50 text-sm max-w-md leading-relaxed tracking-wide"
                style={{ animationDelay: '0.15s' }}>
                Discover our thoughtfully designed rooms — each a blend of modern luxury and authentic Ethiopian warmth.
              </p>
            </div>

            {/* Stats row */}
            <div className="animate-slide-right-3d flex items-stretch gap-0 shrink-0">
              {[
                { value: rooms.length, label: 'Room Types',  gold: true  },
                { value: availCount,   label: 'Available',   gold: false },
                { value: '4★',         label: 'Star Category', gold: false },
              ].map(({ value, label, gold }, i) => (
                <div key={label}
                  className={`px-7 py-5 text-center border-r border-white/10 last:border-0
                    ${i === 0 ? 'bg-accent/15 backdrop-blur-sm' : ''}`}>
                  <p className={`font-primary text-4xl leading-none mb-1 ${gold ? 'text-accent' : 'text-white'}`}>
                    {value}
                  </p>
                  <p className="font-tertiary uppercase tracking-[2px] text-[8px] text-white/35">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Animated scroll cue */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 pointer-events-none">
            <div className="w-px h-10 overflow-hidden bg-white/10">
              <div className="w-full h-1/2 bg-accent/70"
                style={{ animation: 'scrollLine 1.8s ease-in-out infinite' }} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Booking form ──────────────────────────────────────────────────── */}
      <div className="bg-[#0f0c09] relative z-20">
        <div className="container mx-auto max-w-7xl px-4 lg:px-0">
          <BookForm />
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <div className="container mx-auto max-w-7xl px-4 lg:px-0 pt-20 pb-28">

        {/* Section header with 3D entrance */}
        <div className="text-center mb-14" style={{ perspective: '800px' }}>
          <div className="animate-fade-in flex items-center justify-center gap-4 mb-4">
            <div className="h-px w-20 bg-gradient-to-r from-transparent via-accent/50 to-accent/50" />
            <FaConciergeBell className="text-accent text-sm" />
            <div className="h-px w-20 bg-gradient-to-l from-transparent via-accent/50 to-accent/50" />
          </div>

          <p className="animate-reveal-up font-tertiary uppercase tracking-[6px] text-[10px] text-accent mb-2">
            Bloom Addis Hotel
          </p>
          <h2 className="animate-fade-up-3d font-primary text-gray-900 leading-none mb-5"
            style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', animationDelay: '0.05s' }}>
            Rooms &amp; Suites
          </h2>

          <div className="animate-scale-pop flex items-center justify-center gap-3 mb-5"
            style={{ animationDelay: '0.15s' }}>
            <div className="h-px w-10 bg-accent/30" />
            <div className="w-2 h-2 bg-accent rotate-45 shadow-[0_0_8px_2px_rgba(163,125,76,0.4)]" />
            <div className="h-px w-10 bg-accent/30" />
          </div>

          <p className="animate-reveal-up font-tertiary text-sm text-gray-400 max-w-lg mx-auto leading-relaxed tracking-wide"
            style={{ animationDelay: '0.2s' }}>
            Each room is a refined sanctuary — blending contemporary comfort with the warmth of Ethiopian hospitality.
          </p>
        </div>

        {/* ── Two-column layout: sidebar + grid ─────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* LEFT — animated sticky sidebar */}
          <div className="w-full lg:w-[268px] shrink-0 lg:sticky lg:top-[84px] animate-slide-left-3d"
            style={{ animationDelay: '0.1s' }}>
            <RoomFilter rooms={rooms} onFilter={setFiltered} />
          </div>

          {/* RIGHT — room grid */}
          <div className="flex-1 min-w-0">

            {/* Result count bar */}
            {!loading && (
              <div className="animate-fade-in flex items-center justify-between mb-7 pb-4 border-b border-gray-100">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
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
          <div className="animate-reveal-up mt-20 relative overflow-hidden bg-[#0f0c09] px-8 py-12
            flex flex-col sm:flex-row items-center justify-between gap-8"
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
