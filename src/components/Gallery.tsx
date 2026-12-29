import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FaArrowRight, FaExpand, FaTimes, FaChevronLeft,
  FaChevronRight, FaCamera, FaHotel, FaSpa,
  FaUtensils, FaBed,
} from 'react-icons/fa';
import images from '../assets';
import { useReveal } from '../hooks/useReveal';

// ── Gallery data with categories ─────────────────────────────────────────────
type Category = 'All' | 'Rooms' | 'Suites' | 'Dining' | 'Wellness';

interface GalleryItem {
  img:      string;
  label:    string;
  sub:      string;
  category: Category;
  span:     string;
}

// Static fallback — used when the DB returns nothing
const STATIC_ITEMS: GalleryItem[] = [
  { img: images.Room1ImgLg, label: 'Standard Room',     sub: 'Comfort & Elegance',  category: 'Rooms',    span: 'lg:col-span-1 lg:row-span-1' },
  { img: images.Room2ImgLg, label: 'Twin Room',          sub: 'Light & Space',       category: 'Rooms',    span: 'lg:col-span-1 lg:row-span-2' },
  { img: images.Room3ImgLg, label: 'Deluxe Room',        sub: 'Premium Sanctuary',   category: 'Rooms',    span: 'lg:col-span-2 lg:row-span-1' },
  { img: images.Room4ImgLg, label: 'Family Room',        sub: 'Space for Everyone',  category: 'Rooms',    span: 'lg:col-span-1 lg:row-span-1' },
  { img: images.Room5ImgLg, label: 'Family Suite',       sub: 'Together in Luxury',  category: 'Suites',   span: 'lg:col-span-1 lg:row-span-1' },
  { img: images.Room6ImgLg, label: 'Junior Suite',       sub: 'City Panorama',       category: 'Suites',   span: 'lg:col-span-2 lg:row-span-1' },
  { img: images.Room7ImgLg, label: 'Executive Suite',    sub: 'Mountain View',       category: 'Suites',   span: 'lg:col-span-1 lg:row-span-2' },
  { img: images.Room8ImgLg, label: 'Presidential Suite', sub: 'Crown Jewel',         category: 'Suites',   span: 'lg:col-span-1 lg:row-span-1' },
  { img: images.Slider1,    label: 'Fine Dining',        sub: 'Ethiopian Cuisine',   category: 'Dining',   span: 'lg:col-span-2 lg:row-span-1' },
  { img: images.Slider2,    label: 'Bloom Spa',          sub: 'Organic Wellness',    category: 'Wellness', span: 'lg:col-span-1 lg:row-span-1' },
  { img: images.Slider3,    label: 'Rooftop Lounge',     sub: 'Sunset Experience',   category: 'Dining',   span: 'lg:col-span-1 lg:row-span-1' },
];

// Span rotation for DB posts (no fixed span stored in DB)
const SPAN_CYCLE = [
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-1 lg:row-span-2',
  'lg:col-span-2 lg:row-span-1',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-2 lg:row-span-1',
  'lg:col-span-1 lg:row-span-2',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-2 lg:row-span-1',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-1 lg:row-span-1',
  'lg:col-span-2 lg:row-span-1',
];

interface StoryPost {
  id:             number;
  image_file_url: string | null;
  image_url:      string;
  caption:        string;
  hashtag:        string;
  category:       string;
  is_active:      boolean;
  order:          number;
}

const CATEGORY_ICONS: Record<Category, React.ElementType> = {
  All: FaCamera, Rooms: FaBed, Suites: FaHotel, Dining: FaUtensils, Wellness: FaSpa,
};

const CATEGORIES: Category[] = ['All', 'Rooms', 'Suites', 'Dining', 'Wellness'];

// ── Lightbox ──────────────────────────────────────────────────────────────────
function Lightbox({
  items, index, onClose, onPrev, onNext,
}: {
  items: GalleryItem[]; index: number;
  onClose: () => void; onPrev: () => void; onNext: () => void;
}) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     onClose();
      if (e.key === 'ArrowLeft')  onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    document.addEventListener('keydown', fn);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', fn);
      document.body.style.overflow = '';
    };
  }, [onClose, onPrev, onNext]);

  const item = items[index];

  return (
    <div
      className="fixed inset-0 z-[300] flex flex-col items-center justify-center"
      style={{ background: 'rgba(6,4,2,0.97)', backdropFilter: 'blur(16px)' }}
      onClick={onClose}
    >
      {/* Close */}
      <button
        onClick={onClose}
        aria-label="Close lightbox"
        className="absolute top-5 right-5 z-20 w-10 h-10 flex items-center justify-center
          border border-white/15 text-white/50 hover:bg-accent hover:border-accent hover:text-white transition-all"
      >
        <FaTimes className="text-sm" />
      </button>

      {/* Counter */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2 z-20
        font-tertiary text-[10px] uppercase tracking-[4px] flex items-center gap-2">
        <span className="text-accent text-base font-primary">{String(index + 1).padStart(2, '0')}</span>
        <span className="text-white/15">/</span>
        <span className="text-white/30">{String(items.length).padStart(2, '0')}</span>
      </div>

      {/* Prev */}
      <button
        onClick={e => { e.stopPropagation(); onPrev(); }}
        aria-label="Previous image"
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20
          w-12 h-12 border border-white/15 flex items-center justify-center
          text-white/50 hover:bg-accent hover:border-accent hover:text-white transition-all group"
      >
        <FaChevronLeft className="group-hover:-translate-x-0.5 transition-transform" />
      </button>

      {/* Main image — full screen feel */}
      <div
        className="relative w-full h-full flex items-center justify-center px-20 py-16"
        onClick={e => e.stopPropagation()}
      >
        <img
          key={item.img}
          src={item.img}
          alt={item.label}
          className="max-h-[82vh] max-w-full w-auto object-contain shadow-2xl"
          style={{ animation: 'fadeInScale 0.3s ease both' }}
        />

        {/* Caption bar — bottom of image */}
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-full max-w-2xl px-6">
          <div className="bg-black/70 backdrop-blur-sm border border-white/8 px-6 py-4">
            <p className="font-primary text-white text-xl leading-snug">{item.label}</p>
            {item.sub && (
              <p className="font-tertiary uppercase tracking-[3px] text-accent text-[10px] mt-1">{item.sub}</p>
            )}
          </div>
        </div>
      </div>

      {/* Next */}
      <button
        onClick={e => { e.stopPropagation(); onNext(); }}
        aria-label="Next image"
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20
          w-12 h-12 border border-white/15 flex items-center justify-center
          text-white/50 hover:bg-accent hover:border-accent hover:text-white transition-all group"
      >
        <FaChevronRight className="group-hover:translate-x-0.5 transition-transform" />
      </button>

      {/* Thumbnail strip */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20
        flex gap-2 max-w-[90vw] overflow-x-auto px-4
        [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {items.map((it, i) => (
          <button
            key={it.label + i}
            onClick={e => { e.stopPropagation(); onClose(); }}
            aria-label={`View ${it.label}`}
            className={`shrink-0 w-16 h-11 overflow-hidden border-2 transition-all duration-200
              ${i === index
                ? 'border-accent scale-110 opacity-100'
                : 'border-white/10 opacity-40 hover:opacity-70 hover:border-white/30'}`}
          >
            <img src={it.img} alt={it.label} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

// ── Main Gallery ──────────────────────────────────────────────────────────────
export default function Gallery() {
  const ref = useReveal<HTMLElement>();
  const [active,   setActive]   = useState<Category>('All');
  const [lbIndex,  setLbIndex]  = useState<number | null>(null);
  const [hovIdx,   setHovIdx]   = useState<number | null>(null);
  const [dbItems,  setDbItems]  = useState<GalleryItem[] | null>(null);

  // Fetch story posts from the DB
  useEffect(() => {
    fetch(`${API_BASE}/config/story-posts/`)
      .then(r => r.ok ? r.json() : null)
      .then((data: StoryPost[] | { results?: StoryPost[] } | null) => {
        if (!data) return;
        const list: StoryPost[] = Array.isArray(data) ? data : (data.results ?? []);
        const active = list.filter(p => p.is_active).sort((a, b) => a.order - b.order);
        if (active.length === 0) return;
        const mapped: GalleryItem[] = active.map((p, i) => {
          const cat = (['Rooms','Suites','Dining','Wellness'] as Category[])
            .find(c => c === p.category) ?? 'All' as Category;
          return {
            img:      p.image_file_url || p.image_url || '',
            label:    p.caption || p.hashtag || `Gallery ${i + 1}`,
            sub:      p.hashtag || '',
            category: cat,
            span:     SPAN_CYCLE[i % SPAN_CYCLE.length],
          };
        });
        setDbItems(mapped);
      })
      .catch(() => { /* silent — fallback to static */ });
  }, []);

  // Use DB items if loaded, else static fallback
  const ALL_ITEMS = dbItems ?? STATIC_ITEMS;

  const filtered = active === 'All' ? ALL_ITEMS : ALL_ITEMS.filter(i => i.category === active);

  const openLb  = (i: number)  => setLbIndex(i);
  const closeLb = ()           => setLbIndex(null);
  const prevLb  = useCallback(() => setLbIndex(p => p !== null ? (p - 1 + filtered.length) % filtered.length : 0), [filtered.length]);
  const nextLb  = useCallback(() => setLbIndex(p => p !== null ? (p + 1) % filtered.length : 0),                  [filtered.length]);

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-[#0f0c09] relative overflow-hidden">

      {/* ── Ambient glow orbs ──────────────────────────────────────────── */}
      <div className="absolute top-0 left-0 w-96 h-96 rounded-full bg-accent/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-accent/4 blur-[100px] pointer-events-none" />
      {/* Dot pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(#c9a86c 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">

        {/* ── Section header ─────────────────────────────────────────────── */}
        <div className="reveal flex flex-col lg:flex-row lg:items-end justify-between mb-8 sm:mb-10 gap-4 sm:gap-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-px bg-accent" />
              <FaCamera className="text-accent text-xs" />
            </div>
            <span className="font-tertiary uppercase tracking-[6px] text-accent text-[11px] block mb-2">
              Visual Journey
            </span>
            <h2 className="font-primary text-[40px] sm:text-[50px] text-white leading-none">
              Our Gallery
            </h2>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-4">
            <p className="text-white/35 font-tertiary text-sm max-w-xs leading-relaxed text-left lg:text-right">
              A curated view of Bloom Addis Hotel — rooms, dining, and wellness.
            </p>
            <Link
              to="/rooms"
              className="group flex items-center gap-2 font-tertiary uppercase tracking-[3px]
                text-[11px] text-accent hover:text-white transition-colors"
            >
              View All Rooms
              <FaArrowRight className="text-[9px] group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* ── Category filter tabs ────────────────────────────────────────── */}
        <div className="reveal flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map(cat => {
            const Icon = CATEGORY_ICONS[cat];
            const isActive = cat === active;
            return (
              <button
                key={cat}
                onClick={() => setActive(cat)}
                className={`flex items-center gap-2 px-5 py-2.5 font-tertiary uppercase
                  tracking-[2px] text-[10px] border transition-all duration-300
                  ${isActive
                    ? 'bg-accent text-white border-accent shadow-lg shadow-accent/25'
                    : 'border-white/10 text-white/40 hover:border-accent/50 hover:text-accent'
                  }`}
              >
                <Icon className="text-[10px]" />
                {cat}
                {cat !== 'All' && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full
                    ${isActive ? 'bg-white/20 text-white' : 'bg-white/5 text-white/30'}`}>
                    {ALL_ITEMS.filter(i => i.category === cat).length}
                  </span>
                )}
              </button>
            );
          })}
          <span className="ml-auto font-tertiary text-[9px] uppercase tracking-[2px] text-white/20
            self-center hidden sm:block">
            {filtered.length} photos
          </span>
        </div>

        {/* ── Masonry grid ────────────────────────────────────────────────── */}
        <div
          className="reveal grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 auto-rows-[140px] sm:auto-rows-[180px]"
        >
          {filtered.map(({ img, label, sub, span }, i) => (
            <div
              key={label + i}
              className={`${span} relative rounded-xl overflow-hidden group cursor-pointer`}
              style={{
                animation: `flipIn 0.65s cubic-bezier(0.22,1,0.36,1) ${i * 60}ms both`,
              }}
              onMouseEnter={() => setHovIdx(i)}
              onMouseLeave={() => setHovIdx(null)}
              onClick={() => openLb(i)}
            >
              {/* Image with 3D-feel scale */}
              <img
                src={img}
                alt={label}
                loading="lazy"
                style={{
                  transform: hovIdx === i ? 'scale(1.08)' : 'scale(1)',
                  transition: 'transform 0.65s cubic-bezier(0.22,1,0.36,1)',
                }}
                className="w-full h-full object-cover"
              />

              {/* Dark gradient base */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

              {/* Warm accent overlay on hover */}
              <div
                style={{
                  opacity: hovIdx === i ? 1 : 0,
                  transition: 'opacity 0.4s ease',
                  background: 'linear-gradient(to top, rgba(163,125,76,0.55) 0%, transparent 60%)',
                }}
                className="absolute inset-0"
              />

              {/* Top-right: expand icon */}
              <div
                style={{
                  opacity:   hovIdx === i ? 1 : 0,
                  transform: hovIdx === i ? 'translate(0,0) scale(1)' : 'translate(4px,-4px) scale(0.8)',
                  transition: 'opacity 0.35s ease, transform 0.35s ease',
                }}
                className="absolute top-3 right-3 w-8 h-8 bg-black/40 backdrop-blur-sm
                  border border-white/20 flex items-center justify-center"
              >
                <FaExpand className="text-white text-[9px]" />
              </div>

              {/* Bottom: label always visible on touch mobile, slides cleanly on desktop */}
              <div
                className="absolute bottom-0 left-0 right-0 px-3 sm:px-4 py-2.5 sm:py-3 transition-transform duration-300 lg:translate-y-full lg:group-hover:translate-y-0"
              >
                <p className="font-primary text-white text-xs sm:text-sm leading-tight truncate">{label}</p>
                <p className="font-tertiary uppercase tracking-[1.5px] sm:tracking-[2px] text-white/65 text-[8px] sm:text-[9px] mt-0.5 truncate">{sub}</p>
              </div>

              {/* Corner accent lines — top-left */}
              <div
                style={{
                  opacity:   hovIdx === i ? 1 : 0,
                  transform: hovIdx === i ? 'scale(1)' : 'scale(0.5)',
                  transition: 'opacity 0.4s ease 0.1s, transform 0.4s ease 0.1s',
                  transformOrigin: 'top left',
                }}
                className="absolute top-3 left-3"
              >
                <div className="w-5 h-[2px] bg-accent" />
                <div className="w-[2px] h-5 bg-accent mt-[-2px]" />
              </div>

              {/* Category badge */}
              <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-0">
                {/* hidden — corner lines take this spot */}
              </div>
            </div>
          ))}
        </div>

        {/* ── Bottom strip: count + CTA ───────────────────────────────────── */}
        <div className="reveal mt-12 flex flex-col sm:flex-row items-center justify-between
          gap-5 border-t border-white/8 pt-8">
          <div className="flex items-center gap-6">
            {[
              { n: '8',  label: 'Room Types'  },
              { n: '4',  label: 'Restaurants' },
              { n: '1',  label: 'Luxury Spa'  },
            ].map(({ n, label }) => (
              <div key={label} className="text-center">
                <p className="font-primary text-2xl text-accent">{n}</p>
                <p className="font-tertiary uppercase tracking-[2px] text-[9px] text-white/30 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
          <Link
            to="/rooms"
            className="group flex items-center gap-3 px-8 py-4 bg-accent text-white
              font-tertiary uppercase tracking-[3px] text-[11px]
              hover:bg-accent-hover transition-all duration-300
              shadow-lg shadow-accent/25 relative overflow-hidden"
          >
            <span className="relative z-10">Explore Rooms</span>
            <FaArrowRight className="text-[9px] relative z-10 group-hover:translate-x-1 transition-transform" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent
              -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
          </Link>
        </div>
      </div>

      {/* ── Lightbox ─────────────────────────────────────────────────────── */}
      {lbIndex !== null && (
        <Lightbox
          items={filtered}
          index={lbIndex}
          onClose={closeLb}
          onPrev={prevLb}
          onNext={nextLb}
        />
      )}
    </section>
  );
}
