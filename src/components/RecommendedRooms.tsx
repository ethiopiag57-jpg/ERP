/**
 * RecommendedRooms — displays featured/recommended rooms.
 * Fetches from /api/v1/config/recommended-rooms/ (public, no auth).
 * Only renders if at least one room is returned.
 * Used on the Home page after the Rooms grid, and on GuestDashboard.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight } from 'react-icons/fa';
import { BsArrowsFullscreen, BsPeople } from 'react-icons/bs';

interface RecommendedRoom {
  id:           number;
  name:         string;
  price:        string;
  size:         number;
  max_person:   number;
  image:        string | null;
  image_lg:     string | null;
  is_available: boolean;
  tier:         string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export default function RecommendedRooms({ limit = 3, title = 'Recommended for You' }: {
  limit?: number;
  title?: string;
}) {
  const [rooms,   setRooms]   = useState<RecommendedRoom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/config/recommended-rooms/`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.rooms?.length) {
          setRooms(data.rooms.slice(0, limit));
        }
      })
      .catch(() => { /* silent */ })
      .finally(() => setLoading(false));
  }, [limit]);

  if (loading || rooms.length === 0) return null;

  return (
    <section className="py-10 sm:py-12 bg-white">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-1">
              Curated For You
            </p>
            <h2 className="font-primary text-3xl text-gray-900">{title}</h2>
          </div>
          <Link to="/rooms"
            className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] text-accent hover:gap-3 transition-all">
            View All <FaArrowRight className="text-[9px]" />
          </Link>
        </div>

        {/* Room cards — horizontal scroll on mobile (hidden scrollbar), 3-col on desktop */}
        <div className="flex gap-5 overflow-x-auto lg:grid lg:grid-cols-3 lg:overflow-visible
          [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
          snap-x snap-mandatory pb-2 lg:pb-0">
          {rooms.map((room, i) => {
            const imgSrc = room.image_lg || room.image || '';
            const price  = parseFloat(room.price);

            return (
              <div key={room.id}
                className="group bg-white rounded-2xl border border-[#ede8e0] overflow-hidden
                  hover:border-accent/40 hover:shadow-xl transition-all duration-300
                  snap-start shrink-0 w-[78vw] sm:w-[46vw] lg:w-auto"
                style={{ animationDelay: `${i * 80}ms` }}>
                <div className="relative h-44 sm:h-52 overflow-hidden bg-gray-100">
                  {imgSrc ? (
                    <img src={imgSrc} alt={room.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  ) : (
                    <div className="w-full h-full bg-gray-100" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

                  {/* Price */}
                  <div className="absolute top-3 right-3 bg-[#0f0c09]/85 backdrop-blur-md border border-accent/40 rounded-xl px-3 py-1.5">
                    <p className="font-primary text-accent text-lg leading-none">${price}</p>
                    <p className="font-tertiary text-white/70 text-[7px] uppercase tracking-[1.5px]">/ night</p>
                  </div>

                  {/* Room name on image */}
                  <div className="absolute bottom-3 left-4">
                    <h3 className="font-primary text-white text-base leading-snug">{room.name}</h3>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-[10px] font-tertiary text-gray-400 uppercase tracking-[1px]">
                    <span className="flex items-center gap-1">
                      <BsArrowsFullscreen className="text-accent text-[9px]" /> {room.size} m²
                    </span>
                    <span className="text-gray-200">·</span>
                    <span className="flex items-center gap-1">
                      <BsPeople className="text-accent text-[10px]" /> {room.max_person} guests
                    </span>
                  </div>
                  <Link to={`/book/${room.id}`}
                    className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-[9px] px-4 py-2 rounded-xl hover:bg-accent-hover transition-colors group/btn">
                    Reserve
                    <FaArrowRight className="text-[8px] group-hover/btn:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
