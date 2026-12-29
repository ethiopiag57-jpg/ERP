/**
 * Clean white luxury Room card — engineered to look sharp both 2-up on mobile
 * and in multi-column desktop grids without overlapping badges or tall text bloat.
 */
import { BsArrowsFullscreen, BsPeople } from 'react-icons/bs';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaBan, FaStar, FaEye } from 'react-icons/fa';
import type { Room as RoomType } from '../types';
import images from '../assets';

const LOCAL_IMAGES: Record<number, string> = {
  1: images.Room1ImgLg, 2: images.Room2ImgLg, 3: images.Room3ImgLg, 4: images.Room4ImgLg,
  5: images.Room5ImgLg, 6: images.Room6ImgLg, 7: images.Room7ImgLg, 8: images.Room8ImgLg,
};
function roomFallback(id: number) { return LOCAL_IMAGES[id] ?? images.Room1ImgLg; }

interface RoomProps { room: RoomType; }

export default function Room({ room }: RoomProps) {
  const { id, name, image, imageLg, size, maxPerson, description, price, isAvailable } = room;
  const unavailable = isAvailable === false;

  return (
    <article className={`group relative bg-white rounded-2xl overflow-hidden flex flex-col
      border border-[#ede8e0] hover:border-accent/40
      shadow-sm hover:shadow-xl
      transition-all duration-300
      ${unavailable ? 'opacity-70' : ''}`}>

      {/* ── Image ──────────────────────────────────────────────────── */}
      <div className="relative h-[135px] sm:h-[210px] lg:h-[230px] overflow-hidden shrink-0 bg-gray-100">
        <img
          src={imageLg || image || roomFallback(id)}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={e => { (e.currentTarget as HTMLImageElement).src = roomFallback(id); }}
          className={`w-full h-full object-cover transition-transform duration-700 ease-out
            ${unavailable ? 'grayscale' : 'group-hover:scale-105'}`}
        />

        {/* Soft bottom gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

        {/* Desktop-only top-left quick spec pill */}
        <div className="hidden sm:flex absolute top-3 left-3 items-center gap-2
          bg-black/55 backdrop-blur-md border border-white/15 rounded-full px-3 py-1 text-white">
          <BsArrowsFullscreen className="text-accent text-[9px]" />
          <span className="font-tertiary text-[10px] tracking-[1px]">{size} m²</span>
          <span className="w-px h-2.5 bg-white/20" />
          <BsPeople className="text-accent text-[10px]" />
          <span className="font-tertiary text-[10px] tracking-[1px]">{maxPerson}</span>
        </div>

        {/* Compact floating price badge */}
        <div className={`absolute top-2 right-2 sm:top-3 sm:right-3 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl shadow-lg backdrop-blur-md border
          ${unavailable ? 'bg-gray-700/90 border-white/10' : 'bg-[#0f0c09]/85 border-accent/40'}`}>
          <p className="font-primary text-accent text-sm sm:text-lg leading-none">${price}</p>
          <p className="font-tertiary text-white/75 text-[7px] sm:text-[8px] uppercase tracking-[1.5px]">/ night</p>
        </div>

        {/* 4-star mini indicator on image bottom-left */}
        <div className="absolute bottom-2 left-2.5 sm:bottom-3 sm:left-4 flex gap-0.5">
          {[...Array(4)].map((_, i) => <FaStar key={i} className="text-accent text-[8px] sm:text-[9px]" />)}
        </div>

        {/* Unavailable overlay */}
        {unavailable && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <div className="bg-white/95 px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-xl">
              <FaBan className="text-red-500 text-[10px]" />
              <span className="font-tertiary text-[9px] uppercase tracking-[2px] text-gray-700">Unavailable</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Crisp White Card Body ──────────────────────────────────── */}
      <div className="flex flex-col flex-1 p-3 sm:p-5">
        <Link to={`/room/${id}`} className="mb-1 sm:mb-2 block group/title">
          <h3 className="font-primary text-[15px] sm:text-[20px] leading-snug text-gray-900 line-clamp-1
            group-hover/title:text-accent transition-colors duration-200">
            {name}
          </h3>
        </Link>

        <p className="hidden sm:line-clamp-2 text-gray-500 text-[13px] leading-relaxed mb-4 flex-1">
          {description
            ? (description.length > 105 ? description.slice(0, 105) + '…' : description)
            : 'Experience luxury and comfort in this elegantly designed room.'}
        </p>

        {/* Compact spec row */}
        <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 sm:mb-4 sm:pb-3.5 border-b border-gray-100 mt-auto">
          <div className="flex items-center gap-1.5 text-[10px] font-tertiary text-gray-500">
            <BsArrowsFullscreen className="text-accent text-[9px] shrink-0" />
            <span>{size} m²</span>
            <span className="text-gray-300">·</span>
            <BsPeople className="text-accent text-[10px] shrink-0" />
            <span>{maxPerson}</span>
          </div>
          <span className="font-tertiary text-[9px] uppercase tracking-[1.5px] text-accent font-semibold">
            {unavailable ? 'Full' : 'Available'}
          </span>
        </div>

        {/* Action buttons — fits cleanly in 2-up mobile columns */}
        <div className="flex gap-1.5 sm:gap-2.5">
          <Link to={`/room/${id}`}
            className="flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl
              border border-[#e5dfd6] text-gray-600
              font-tertiary uppercase tracking-[1.5px] text-[9px] sm:text-[10px]
              hover:border-accent hover:text-accent hover:bg-accent/5
              transition-all duration-200">
            <FaEye className="text-[9px] sm:text-[10px]" />
            <span className="hidden sm:inline">Details</span>
          </Link>

          {unavailable ? (
            <div className="flex-1 flex items-center justify-center gap-1 py-2 sm:py-2.5 rounded-lg sm:rounded-xl
              bg-gray-100 text-gray-400 font-tertiary uppercase tracking-[1.5px] text-[9px] sm:text-[10px] cursor-not-allowed">
              <FaBan className="text-[8px]" /> Full
            </div>
          ) : (
            <Link to={`/book/${id}`}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl
                bg-accent text-white font-tertiary uppercase tracking-[1.5px] sm:tracking-[2px] text-[9px] sm:text-[10px]
                hover:bg-accent-hover transition-colors duration-200">
              <span>Book</span>
              <FaArrowRight className="text-[8px]" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
