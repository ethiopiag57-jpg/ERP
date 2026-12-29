import { useState } from 'react';
import {
  FaSearch, FaTimes, FaUsers, FaRulerCombined,
  FaDollarSign, FaSlidersH, FaCheckCircle,
} from 'react-icons/fa';
import type { Room } from '../types';

interface Props {
  rooms: Room[];
  onFilter: (filtered: Room[] | null) => void;
}

export default function RoomFilter({ rooms, onFilter }: Props) {
  const [search,    setSearch]    = useState('');
  const [maxPrice,  setMaxPrice]  = useState(1000);
  const [minSize,   setMinSize]   = useState(0);
  const [minGuests, setMinGuests] = useState(1);

  const hasFilters = search !== '' || maxPrice < 1000 || minSize > 0 || minGuests > 1;

  const apply = (s = search, p = maxPrice, sz = minSize, g = minGuests) => {
    const result = rooms.filter(r =>
      r.name.toLowerCase().includes(s.toLowerCase()) &&
      r.price      <= p  &&
      r.size       >= sz &&
      r.maxPerson  >= g
    );
    onFilter(result);
  };

  const reset = () => {
    setSearch(''); setMaxPrice(1000); setMinSize(0); setMinGuests(1);
    onFilter(null);
  };

  return (
    <aside className="bg-white overflow-hidden shadow-lg border border-gray-100/80">

      {/* ── Dark header band ──────────────────────────────── */}
      <div className="bg-[#0f0c09] px-6 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-accent/20 border border-accent/30 flex items-center justify-center">
              <FaSlidersH className="text-accent text-xs" />
            </div>
            <div>
              <p className="font-tertiary uppercase tracking-[4px] text-[9px] text-white/40">Refine</p>
              <p className="font-primary text-white text-[17px] leading-tight">Your Search</p>
            </div>
          </div>
          {hasFilters && (
            <button
              onClick={reset}
              className="flex items-center gap-1.5 font-tertiary uppercase tracking-[2px] text-[9px]
                text-white/40 hover:text-accent transition-colors border border-white/10
                hover:border-accent/40 px-2.5 py-1.5"
            >
              <FaTimes className="text-[8px]" /> Reset
            </button>
          )}
        </div>

        {/* Active filter pills */}
        {hasFilters && (
          <div className="flex flex-wrap gap-1.5 mt-4">
            {search && (
              <span className="flex items-center gap-1 bg-accent/20 border border-accent/30 text-accent
                font-tertiary text-[9px] uppercase tracking-[1px] px-2.5 py-1">
                <FaCheckCircle className="text-[8px]" /> "{search}"
              </span>
            )}
            {maxPrice < 1000 && (
              <span className="flex items-center gap-1 bg-accent/20 border border-accent/30 text-accent
                font-tertiary text-[9px] uppercase tracking-[1px] px-2.5 py-1">
                <FaCheckCircle className="text-[8px]" /> ≤ ${maxPrice}
              </span>
            )}
            {minSize > 0 && (
              <span className="flex items-center gap-1 bg-accent/20 border border-accent/30 text-accent
                font-tertiary text-[9px] uppercase tracking-[1px] px-2.5 py-1">
                <FaCheckCircle className="text-[8px]" /> ≥ {minSize}m²
              </span>
            )}
            {minGuests > 1 && (
              <span className="flex items-center gap-1 bg-accent/20 border border-accent/30 text-accent
                font-tertiary text-[9px] uppercase tracking-[1px] px-2.5 py-1">
                <FaCheckCircle className="text-[8px]" /> {minGuests}+ guests
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Filter body ───────────────────────────────────── */}
      <div className="divide-y divide-gray-100">

        {/* Search */}
        <div className="px-6 py-5">
          <label className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-[9px]
            text-gray-400 mb-3">
            <FaSearch className="text-accent text-[9px]" /> Search
          </label>
          <div className="relative">
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); apply(e.target.value); }}
              placeholder="Room name…"
              className="w-full pl-4 pr-9 py-3 border border-gray-200 text-sm text-gray-700
                placeholder:text-gray-300 focus:outline-none focus:border-accent
                focus:ring-1 focus:ring-accent/20 transition-all bg-gray-50/50"
            />
            {search ? (
              <button
                onClick={() => { setSearch(''); apply(''); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full
                  bg-gray-200 hover:bg-accent hover:text-white text-gray-400
                  flex items-center justify-center transition-all"
              >
                <FaTimes className="text-[8px]" />
              </button>
            ) : (
              <FaSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs pointer-events-none" />
            )}
          </div>
        </div>

        {/* Price */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between mb-4">
            <label className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-[9px] text-gray-400">
              <FaDollarSign className="text-accent text-[9px]" /> Max Price / Night
            </label>
            <div className="bg-accent/10 border border-accent/20 px-3 py-1">
              <span className="font-primary text-accent text-base leading-none">${maxPrice}</span>
            </div>
          </div>
          {/* Custom range track */}
          <div className="relative">
            <input
              type="range" min={50} max={1000} step={10} value={maxPrice}
              onChange={e => { setMaxPrice(+e.target.value); apply(search, +e.target.value); }}
              className="w-full h-1 accent-[#a37d4c] cursor-pointer"
              style={{
                background: `linear-gradient(to right, #a37d4c ${((maxPrice - 50) / 950) * 100}%, #e5e7eb ${((maxPrice - 50) / 950) * 100}%)`,
              }}
            />
          </div>
          <div className="flex justify-between font-tertiary text-[9px] text-gray-300 mt-2">
            <span>$50</span><span>$1,000</span>
          </div>
        </div>

        {/* Room Size */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between mb-4">
            <label className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-[9px] text-gray-400">
              <FaRulerCombined className="text-accent text-[9px]" /> Min Size
            </label>
            <div className="bg-accent/10 border border-accent/20 px-3 py-1">
              <span className="font-primary text-accent text-base leading-none">{minSize} m²</span>
            </div>
          </div>
          <input
            type="range" min={0} max={200} step={10} value={minSize}
            onChange={e => { setMinSize(+e.target.value); apply(search, maxPrice, +e.target.value); }}
            className="w-full h-1 accent-[#a37d4c] cursor-pointer"
            style={{
              background: `linear-gradient(to right, #a37d4c ${(minSize / 200) * 100}%, #e5e7eb ${(minSize / 200) * 100}%)`,
            }}
          />
          <div className="flex justify-between font-tertiary text-[9px] text-gray-300 mt-2">
            <span>0 m²</span><span>200 m²</span>
          </div>
        </div>

        {/* Guests */}
        <div className="px-6 py-5">
          <label className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-[9px]
            text-gray-400 mb-4">
            <FaUsers className="text-accent text-[9px]" /> Min Guests
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                onClick={() => { setMinGuests(n); apply(search, maxPrice, minSize, n); }}
                className={`relative py-2.5 text-xs font-tertiary tracking-[1px] border transition-all duration-200
                  ${minGuests === n
                    ? 'bg-accent text-white border-accent shadow-lg shadow-accent/30'
                    : 'border-gray-200 text-gray-400 hover:border-accent/50 hover:text-accent bg-gray-50/50'
                  }`}
              >
                {n}+
                {minGuests === n && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-accent border-2 border-white rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Results count footer */}
        <div className="px-6 py-4 bg-gray-50/80">
          <p className="font-tertiary text-[9px] uppercase tracking-[2px] text-gray-400 text-center">
            {rooms.length} room types available
          </p>
        </div>

      </div>
    </aside>
  );
}
