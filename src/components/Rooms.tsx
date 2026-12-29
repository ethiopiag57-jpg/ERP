/**
 * Premium Rooms Section — Luxury hotel design with enhanced header and grid layout
 */
import { useRoomContext } from '../context/RoomContext';
import Room from './Room';
import RoomSkeleton from './RoomSkeleton';
import { FaStar, FaHotel, FaArrowRight } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

export default function Rooms() {
  const { rooms, loading } = useRoomContext();
  const navigate = useNavigate();

  return (
    <section className="py-10 sm:py-14 lg:py-20 bg-[#faf7f2]">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Enhanced Header */}
        <div className="text-center mb-6 sm:mb-10">
          {/* Decorative top element */}
          <div className="flex items-center justify-center gap-3 mb-2.5">
            <div className="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-accent/40" />
            <FaHotel className="text-accent text-base sm:text-lg" />
            <div className="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-accent/40" />
          </div>

          {/* Subtitle */}
          <p className="font-tertiary uppercase text-[10px] sm:text-[12px] tracking-[4px] sm:tracking-[6px] text-gray-400 mb-2">
            Bloom Addis Hotel · Addis Ababa
          </p>

          {/* Main title with decorative underline */}
          <div className="relative inline-block">
            <h2 className="font-primary text-3xl sm:text-4xl lg:text-[52px] text-gray-900 mb-1 relative z-10">
              Rooms &amp; Suites
            </h2>
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-24 h-1 bg-accent/30" />
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-12 h-1 bg-accent" />
          </div>

          {/* 4-Star Badge */}
          <div className="flex items-center justify-center gap-2 mt-4">
            <div className="flex items-center gap-1">
              {[...Array(4)].map((_, i) => (
                <FaStar key={i} className="text-accent text-xs sm:text-sm" />
              ))}
            </div>
            <span className="font-tertiary text-[10px] uppercase tracking-[3px] text-gray-400">
              4-Star Accommodation
            </span>
          </div>

          {/* Description */}
          <p className="mt-3.5 max-w-2xl mx-auto text-gray-500 text-sm sm:text-base leading-relaxed">
            Discover our thoughtfully designed rooms and suites, each offering a unique blend of 
            modern luxury, authentic Ethiopian hospitality, and world-class amenities.
          </p>
        </div>

        {/* Room Count Badge (when loaded) */}
        {!loading && rooms.length > 0 && (
          <div className="flex items-center justify-center mb-6 sm:mb-8">
            <div className="backdrop-blur-sm bg-white border border-accent/25 rounded-full px-5 py-1.5 shadow-sm inline-flex items-center gap-3">
              <span className="font-primary text-xl sm:text-2xl text-accent">{rooms.length}</span>
              <div className="w-px h-4 bg-accent/30" />
              <span className="font-tertiary text-[10px] uppercase tracking-[2.5px] text-gray-600">
                Available Room Types
              </span>
            </div>
          </div>
        )}

        {/* Responsive grid: 1 col → 2 col (sm) → 3 col (lg) with stagger animation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <RoomSkeleton key={i} />)
            : rooms.map((room, index) => (
                <div 
                  key={room.id}
                  className="animate-fadeIn"
                  style={{ 
                    animationDelay: `${index * 100}ms`,
                    animationFillMode: 'both'
                  }}
                >
                  <Room room={room} />
                </div>
              ))
          }
        </div>

        {/* Empty State */}
        {!loading && rooms.length === 0 && (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-6">
              <FaHotel className="text-gray-300 text-3xl" />
            </div>
            <h3 className="font-primary text-2xl text-gray-800 mb-2">No Rooms Available</h3>
            <p className="text-gray-400 font-tertiary uppercase tracking-[3px] text-xs">
              Please adjust your search criteria or check back later
            </p>
          </div>
        )}

        {/* Check Now CTA */}
        {!loading && rooms.length > 0 && (
          <div className="flex justify-center mt-12">
            <button
              type="button"
              onClick={() => navigate('/rooms')}
              className="group flex items-center gap-3 px-10 py-4 rounded-full bg-accent text-white
                font-tertiary uppercase tracking-[3px] text-[12px] shadow-lg shadow-accent/20
                hover:bg-accent-hover transition-all duration-300"
            >
              View All Rooms
              <FaArrowRight className="text-[10px] group-hover:translate-x-1 transition-transform duration-200" />
            </button>
          </div>
        )}

        {/* Bottom decorative element */}
        <div className="flex items-center justify-center gap-3 mt-16">
          <div className="w-24 h-[1px] bg-gradient-to-r from-transparent to-accent/20" />
          <div className="w-2 h-2 rounded-full bg-accent/20" />
          <div className="w-24 h-[1px] bg-gradient-to-l from-transparent to-accent/20" />
        </div>
      </div>
    </section>
  );
}
