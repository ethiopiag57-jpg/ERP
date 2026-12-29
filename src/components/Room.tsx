/**
 * Room card — clean flat design with smooth hover reveal.
 * No 3D tilt. On hover: image zooms, action strip slides up, price badge pops.
 */
import { BsArrowsFullscreen, BsPeople } from 'react-icons/bs';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaBan, FaStar, FaWifi, FaTv, FaBath, FaEye } from 'react-icons/fa';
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
    <article className={`group relative bg-white overflow-hidden flex flex-col
      border border-gray-100 hover:border-accent/30
      shadow-sm hover:shadow-xl
      transition-all duration-300
      ${unavailable ? 'opacity-70' : ''}`}>

      {/* ── Image ──────────────────────────────────────────────────── */}
      <div className="relative h-[260px] overflow-hidden shrink-0">
        <img
          src={imageLg || image || roomFallback(id)}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={e => { (e.currentTarget as HTMLImageElement).src = roomFallback(id); }}
          className={`w-full h-full object-cover
            transition-transform duration-700 ease-out
            ${unavailable ? 'grayscale' : 'group-hover:scale-105'}`}
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

        {/* Top-left stats */}
        <div className="absolute top-4 left-4 flex items-center gap-2.5
          bg-black/55 backdrop-blur-sm border border-white/15
          px-3 py-1.5 text-white">
          <BsArrowsFullscreen className="text-accent text-[9px]" />
          <span className="font-tertiary text-[10px] tracking-[1px]">{size} m²</span>
          <span className="w-px h-3 bg-white/20" />
          <BsPeople className="text-accent text-[10px]" />
          <span className="font-tertiary text-[10px] tracking-[1px]">{maxPerson}</span>
        </div>

        {/* Price badge — top right */}
        <div className={`absolute top-4 right-4 px-4 py-2.5 shadow-xl
          transition-transform duration-300 group-hover:-translate-y-0.5
          ${unavailable ? 'bg-gray-600' : 'bg-accent'}`}>
          <p className="font-primary text-white text-xl leading-none">${price}</p>
          <p className="font-tertiary text-white/70 text-[8px] uppercase tracking-[2px] mt-0.5">per night</p>
        </div>

        {/* Bottom overlay: name + amenities on hover */}
        <div className="absolute bottom-0 left-0 right-0 px-5 py-4">
          {/* Room name — always visible */}
          <div className="flex items-end justify-between gap-2">
            <h3 className="font-primary text-white text-lg leading-snug line-clamp-1">{name}</h3>
            <div className="flex gap-px shrink-0 mb-0.5">
              {[...Array(4)].map((_, i) => <FaStar key={i} className="text-accent text-[7px]" />)}
            </div>
          </div>

          {/* Amenities strip — slides up on hover */}
          <div className={`flex items-center gap-4 mt-2 overflow-hidden
            transition-all duration-400 ease-out
            max-h-0 opacity-0
            group-hover:max-h-10 group-hover:opacity-100`}>
            {[
              { icon: FaWifi,  label: 'Wi-Fi'   },
              { icon: FaTv,    label: 'Smart TV' },
              { icon: FaBath,  label: 'Luxury Bath' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <Icon className="text-accent text-[9px]" />
                <span className="font-tertiary text-[9px] text-white/70 tracking-[1px]">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Unavailable overlay */}
        {unavailable && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <div className="bg-white/95 px-5 py-2.5 flex items-center gap-2 shadow-xl">
              <FaBan className="text-red-500 text-xs" />
              <span className="font-tertiary text-[10px] uppercase tracking-[3px] text-gray-700">Unavailable</span>
            </div>
          </div>
        )}

        {/* Gold corner ribbon */}
        <div className="absolute top-0 left-0 w-0 h-0
          border-t-[40px] border-t-accent/70 border-r-[40px] border-r-transparent" />
        <div className="absolute top-1.5 left-1 flex flex-col gap-px">
          {[...Array(4)].map((_, i) => <FaStar key={i} className="text-white/80 text-[5px]" />)}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 px-6 pt-5 pb-6">

        {/* Thin accent top line */}
        <div className="absolute top-[260px] left-6 right-6 h-px
          bg-gradient-to-r from-transparent via-accent/40 to-transparent
          opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <p className="font-tertiary uppercase tracking-[3px] text-[9px] text-gray-400 mb-1">
          Bloom Addis · Addis Ababa
        </p>

        <Link to={`/room/${id}`} className="mb-3 block group/title">
          <h3 className="font-primary text-[22px] leading-snug text-gray-900
            group-hover/title:text-accent transition-colors duration-200">
            {name}
          </h3>
        </Link>

        <p className="text-gray-400 text-[13px] leading-relaxed mb-5 flex-1 line-clamp-2">
          {description
            ? (description.length > 110 ? description.slice(0, 110) + '…' : description)
            : 'Experience luxury and comfort in this elegantly designed room.'}
        </p>

        {/* Price + specs row */}
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
          <div className="flex items-baseline gap-1">
            <span className="font-primary text-2xl text-accent">${price}</span>
            <span className="font-tertiary text-[9px] uppercase tracking-[2px] text-gray-400">/ night</span>
          </div>
          <div className="flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">
            <BsArrowsFullscreen className="text-accent text-[9px]" />
            <span>{size} m²</span>
            <span className="text-gray-200 mx-0.5">·</span>
            <BsPeople className="text-accent text-[10px]" />
            <span>{maxPerson} guests</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2.5">
          <Link to={`/room/${id}`}
            className="flex items-center justify-center gap-2 px-4 py-3
              border border-gray-200 text-gray-500
              font-tertiary uppercase tracking-[2px] text-[10px]
              hover:border-accent hover:text-accent hover:bg-accent/5
              transition-all duration-200">
            <FaEye className="text-[10px]" />
            Details
          </Link>

          {unavailable ? (
            <div className="flex-1 flex items-center justify-center gap-2 py-3
              bg-gray-100 text-gray-400 font-tertiary uppercase tracking-[2px] text-[10px] cursor-not-allowed">
              <FaBan className="text-[9px]" /> Unavailable
            </div>
          ) : (
            <Link to={`/book/${id}`}
              className="flex-1 flex items-center justify-center gap-2 py-3
                bg-accent text-white font-tertiary uppercase tracking-[2px] text-[10px]
                hover:bg-accent-hover transition-colors duration-200
                group/book relative overflow-hidden">
              <span className="relative z-10">Reserve</span>
              <FaArrowRight className="text-[8px] relative z-10
                group-hover/book:translate-x-0.5 transition-transform duration-200" />
              {/* Shimmer */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent
                -translate-x-full group-hover/book:translate-x-full transition-transform duration-600" />
            </Link>
          )}
        </div>
      </div>

      {/* Bottom accent bar */}
      <div className="h-[2px] w-0 group-hover:w-full bg-accent
        transition-all duration-400 ease-out" />
    </article>
  );
}
