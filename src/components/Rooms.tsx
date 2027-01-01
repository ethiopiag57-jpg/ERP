/**
 * Clean White Rooms Showcase — Horizontal auto & manual Swiper carousel
 * (2 rooms on mobile, 3 on tablet, 4 on desktop) with play/pause control,
 * prev/next arrows, touch/drag swipe, and optional Grid view toggle.
 */
import { useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import { Autoplay, Navigation } from 'swiper/modules';
import 'swiper/css';
import { useRoomContext } from '../context/RoomContext';
import Room from './Room';
import RoomSkeleton from './RoomSkeleton';
import {
  FaStar, FaHotel, FaArrowRight,
  FaChevronLeft, FaChevronRight,
  FaPause, FaPlay, FaThLarge, FaSlidersH,
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

export default function Rooms() {
  const { rooms, loading } = useRoomContext();
  const swiperRef = useRef<SwiperType | null>(null);
  const [autoPlayOn, setAutoPlayOn] = useState(true);
  const [viewMode, setViewMode] = useState<'slide' | 'grid'>('slide');
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  const toggleAutoPlay = () => {
    const sw = swiperRef.current;
    if (!sw) return;
    if (autoPlayOn) {
      sw.autoplay?.stop();
      setAutoPlayOn(false);
    } else {
      sw.autoplay?.start();
      setAutoPlayOn(true);
    }
  };

  return (
    <section className="py-10 sm:py-14 lg:py-16 bg-white border-t border-[#f0ebe3] overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Crisp White Header + Slide Controls */}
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

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {!loading && rooms.length > 0 && (
              <span className="inline-flex items-center gap-2 bg-[#faf7f2] border border-[#ede8e0] rounded-full px-3.5 py-1.5 text-xs font-tertiary text-gray-600">
                <span className="font-primary text-base text-accent leading-none">{rooms.length}</span>
                <span className="uppercase tracking-[2px] text-[9px]">Room Types</span>
              </span>
            )}

            {/* Slide / Grid toggle */}
            {!loading && rooms.length > 1 && (
              <div className="inline-flex items-center bg-[#faf7f2] border border-[#ede8e0] rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('slide')}
                  aria-label="Horizontal slide view"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-tertiary uppercase tracking-[1.5px] text-[9px] transition-colors ${
                    viewMode === 'slide' ? 'bg-accent text-white' : 'text-gray-500 hover:text-accent'
                  }`}
                >
                  <FaSlidersH className="text-[9px]" /> Slide
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-tertiary uppercase tracking-[1.5px] text-[9px] transition-colors ${
                    viewMode === 'grid' ? 'bg-accent text-white' : 'text-gray-500 hover:text-accent'
                  }`}
                >
                  <FaThLarge className="text-[9px]" /> All
                </button>
              </div>
            )}

            {/* Manual Prev/Next & Auto-Slide Toggle */}
            {!loading && rooms.length > 1 && viewMode === 'slide' && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleAutoPlay}
                  aria-label={autoPlayOn ? 'Pause auto slide' : 'Start auto slide'}
                  title={autoPlayOn ? 'Pause auto slide' : 'Start auto slide'}
                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                    autoPlayOn
                      ? 'border-accent/40 bg-accent/10 text-accent hover:bg-accent hover:text-white'
                      : 'border-[#e5dfd6] bg-white text-gray-500 hover:border-accent hover:text-accent'
                  }`}
                >
                  {autoPlayOn ? <FaPause className="text-[9px]" /> : <FaPlay className="text-[9px] ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slidePrev()}
                  aria-label="Previous rooms"
                  className="w-8 h-8 rounded-full border border-[#e5dfd6] bg-white text-gray-600 hover:bg-accent hover:border-accent hover:text-white flex items-center justify-center transition-colors"
                >
                  <FaChevronLeft className="text-[10px]" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slideNext()}
                  aria-label="Next rooms"
                  className="w-8 h-8 rounded-full border border-[#e5dfd6] bg-white text-gray-600 hover:bg-accent hover:border-accent hover:text-white flex items-center justify-center transition-colors"
                >
                  <FaChevronRight className="text-[10px]" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/rooms')}
              className="hidden sm:inline-flex items-center gap-2 text-accent hover:text-accent-hover font-tertiary uppercase tracking-[2.5px] text-[10px] font-semibold transition-colors"
            >
              View Full Catalog <FaArrowRight className="text-[9px]" />
            </button>
          </div>
        </div>

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => <RoomSkeleton key={i} />)}
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-14">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <FaHotel className="text-gray-300 text-2xl" />
            </div>
            <h3 className="font-primary text-xl text-gray-800 mb-1">No Rooms Available</h3>
            <p className="text-gray-400 font-tertiary uppercase tracking-[2.5px] text-[10px]">
              Please adjust your search criteria or check back later
            </p>
          </div>
        ) : viewMode === 'slide' ? (
          /* Horizontal Auto & Manual Carousel */
          <div>
            <Swiper
              modules={[Autoplay, Navigation]}
              spaceBetween={12}
              slidesPerView={2}
              loop={rooms.length > 4}
              grabCursor
              speed={650}
              autoplay={autoPlayOn ? { delay: 3800, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
              breakpoints={{
                640:  { slidesPerView: 2, spaceBetween: 20 },
                768:  { slidesPerView: 3, spaceBetween: 20 },
                1140: { slidesPerView: 4, spaceBetween: 24 },
              }}
              onSwiper={sw => { swiperRef.current = sw; }}
              onSlideChange={sw => setActiveIndex(sw.realIndex)}
              className="!pb-2"
            >
              {rooms.map(room => (
                <SwiperSlide key={room.id} className="h-auto">
                  <Room room={room} />
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Pagination Dots */}
            {rooms.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 mt-4">
                {rooms.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-label={`Slide to ${r.name}`}
                    onClick={() => {
                      const sw = swiperRef.current;
                      if (!sw) return;
                      if (rooms.length > 4) sw.slideToLoop(i);
                      else sw.slideTo(i);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      activeIndex === i ? 'w-6 bg-accent' : 'w-1.5 bg-gray-300 hover:bg-accent/60'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Full Grid View */
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {rooms.map((room, index) => (
              <div
                key={room.id}
                className="animate-fadeIn"
                style={{
                  animationDelay: `${index * 50}ms`,
                  animationFillMode: 'both',
                }}
              >
                <Room room={room} />
              </div>
            ))}
          </div>
        )}

        {/* Bottom CTA */}
        {!loading && rooms.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 mt-7 sm:mt-9">
            <button
              type="button"
              onClick={() => setViewMode(m => (m === 'slide' ? 'grid' : 'slide'))}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#e5dfd6] bg-white text-gray-700
                hover:border-accent hover:text-accent font-tertiary uppercase tracking-[2px] text-[10px] transition-colors"
            >
              {viewMode === 'slide' ? (
                <>Show All {rooms.length} Rooms <FaThLarge className="text-[9px]" /></>
              ) : (
                <>Back to Slide View <FaSlidersH className="text-[9px]" /></>
              )}
            </button>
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
