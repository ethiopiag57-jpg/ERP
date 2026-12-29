/**
 * Clean White Rooms Showcase — 2-column grid on mobile & multi-column on desktop
 * with an expandable preview (4 rooms initially) so visitors never face endless scrolling.
 */
import { useState } from 'react';
import { useRoomContext } from '../context/RoomContext';
import Room from './Room';
import RoomSkeleton from './RoomSkeleton';
import { FaStar, FaHotel, FaArrowRight, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

export default function Rooms() {
  const { rooms, loading } = useRoomContext();
  const [showAll, setShowAll] = useState(false);
  const navigate = useNavigate();

  const INITIAL_COUNT = 4; // 2 clean rows of 2 on mobile, 1 clean row of 4 on desktop
  const visibleRooms = showAll ? rooms : rooms.slice(0, INITIAL_COUNT);
  const hasMore = rooms.length > INITIAL_COUNT;

  return (
    <section className="py-10 sm:py-14 lg:py-16 bg-white border-t border-[#f0ebe3]">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Crisp White Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8 pb-5 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="flex items-center gap-0.5 text-accent text-[10px]">
                {[...Array(4)].map((_, i) => <FaStar key={i} />)}
              </div>
              <span className="font-tertiary uppercase text-[10px] tracking-[3px] text-gray-400">
                4-Star Suites &amp; Rooms
              </span>
            </div>
            <h2 className="font-primary text-3xl sm:text-4xl lg:text-[44px] text-gray-900 leading-tight">
              Rooms &amp; <span className="text-gold">Suites</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!loading && rooms.length > 0 && (
              <span className="inline-flex items-center gap-2 bg-[#faf7f2] border border-[#ede8e0] rounded-full px-4 py-1.5 text-xs font-tertiary text-gray-600">
                <span className="font-primary text-base text-accent leading-none">{rooms.length}</span>
                <span className="uppercase tracking-[2px] text-[9px]">Room Types</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate('/rooms')}
              className="inline-flex items-center gap-2 text-accent hover:text-accent-hover font-tertiary uppercase tracking-[2.5px] text-[10px] font-semibold transition-colors"
            >
              View Full Catalog <FaArrowRight className="text-[9px]" />
            </button>
          </div>
        </div>

        {/* 2-up mobile → 3-up md → 4-up xl grid (compact, zero endless scroll) */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <RoomSkeleton key={i} />)
            : visibleRooms.map((room, index) => (
                <div
                  key={room.id}
                  className="animate-fadeIn"
                  style={{
                    animationDelay: `${index * 60}ms`,
                    animationFillMode: 'both',
                  }}
                >
                  <Room room={room} />
                </div>
              ))
          }
        </div>

        {/* Empty State */}
        {!loading && rooms.length === 0 && (
          <div className="text-center py-14">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <FaHotel className="text-gray-300 text-2xl" />
            </div>
            <h3 className="font-primary text-xl text-gray-800 mb-1">No Rooms Available</h3>
            <p className="text-gray-400 font-tertiary uppercase tracking-[2.5px] text-[10px]">
              Please adjust your search criteria or check back later
            </p>
          </div>
        )}

        {/* Expand / Full Catalog Controls */}
        {!loading && rooms.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 mt-7 sm:mt-10">
            {hasMore && (
              <button
                type="button"
                onClick={() => setShowAll(prev => !prev)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#e5dfd6] bg-white text-gray-700
                  hover:border-accent hover:text-accent font-tertiary uppercase tracking-[2px] text-[10px] transition-colors"
              >
                {showAll ? (
                  <>Show Less <FaChevronUp className="text-[9px]" /></>
                ) : (
                  <>Show All {rooms.length} Rooms <FaChevronDown className="text-[9px]" /></>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/rooms')}
              className="group inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-accent text-white
                font-tertiary uppercase tracking-[2.5px] text-[10px] shadow-md shadow-accent/20
                hover:bg-accent-hover transition-all duration-300"
            >
              <span>Check Availability</span>
              <FaArrowRight className="text-[9px] group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
