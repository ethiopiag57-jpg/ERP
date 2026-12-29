import { FaStar, FaMedal, FaGlobeAfrica, FaSpa } from 'react-icons/fa';
import { MdOutlineLocationOn } from 'react-icons/md';
import { Link } from 'react-router-dom';
import images from '../assets';
import { useReveal } from '../hooks/useReveal';

const stats = [
  { value: '80',  label: 'Rooms & Suites' },
  { value: '3',   label: 'Dining Venues'  },
  { value: '1',   label: 'Meeting Room'  },
  { value: '4+',  label: 'Years of Excellence' },
];

const features = [
  { icon: FaMedal,             title: '4-Star Excellence',  desc: 'Outstanding service, world-class facilities, and exceptional guest experience.' },
  { icon: FaGlobeAfrica,       title: 'Authentic Ethiopian', desc: 'Deeply rooted in Ethiopian tradition, art, and the warmth of African hospitality.' },
  { icon: MdOutlineLocationOn, title: 'Prime Location',     desc: 'Minutes from Bole International Airport and Addis Ababa\'s top business hubs.' },
  { icon: FaSpa,               title: 'Award-Winning Spa',  desc: 'Bloom Spa — a wellness sanctuary inspired by ancient Ethiopian botanical traditions.' },
];

export default function About() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-16 sm:py-20 lg:py-28 bg-white overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 lg:px-8 xl:px-0">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">

          {/* ── Image mosaic — desktop only ── */}
          <div className="reveal-left relative h-[480px] hidden lg:block">
            <div className="absolute top-0 left-0 w-[68%] h-[72%] overflow-hidden shadow-2xl">
              <img src={images.Room1ImgLg} alt="Bloom Addis Hotel Room"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
            </div>
            <div className="absolute bottom-0 right-0 w-[52%] h-[52%] overflow-hidden shadow-2xl border-4 border-white">
              <img src={images.Room5ImgLg} alt="Bloom Addis Hotel Suite"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
            </div>
            {/* Gold badge */}
            <div className="absolute bottom-[52%] right-[52%] translate-x-1/2 translate-y-1/2 z-10
              w-28 h-28 flex flex-col items-center justify-center text-center shadow-xl overflow-hidden">
              {/* Background image */}
              <img src={images.Room4ImgLg} alt=""
                className="absolute inset-0 w-full h-full object-cover" aria-hidden="true" />
              {/* Dark overlay to keep text readable */}
              <div className="absolute inset-0 bg-accent/75" />
              {/* Text */}
              <span className="relative font-primary text-3xl leading-none text-white">4+</span>
              <span className="relative font-tertiary uppercase tracking-[2px] text-[10px] mt-1 text-white">Years of<br/>Excellence</span>
            </div>
            {/* Dot pattern */}
            <div className="absolute -bottom-6 -left-6 w-32 h-32 opacity-20 pointer-events-none"
              style={{ backgroundImage: 'radial-gradient(#a37d4c 1.5px, transparent 1.5px)', backgroundSize: '12px 12px' }} />
          </div>

          {/* ── Mobile hero image ── */}
          <div className="lg:hidden rounded-2xl overflow-hidden shadow-xl relative">
            <img src={images.Room1ImgLg} alt="Bloom Addis Hotel"
              className="w-full h-52 sm:h-64 object-cover" />
            <div className="absolute bottom-3 right-3 bg-accent text-white px-3 py-1.5 rounded-xl text-center shadow-lg">
              <span className="font-primary text-xl leading-none block">4+</span>
              <span className="font-tertiary uppercase tracking-[1px] text-[8px]">Years</span>
            </div>
          </div>

          {/* ── Text content ── */}
          <div className="reveal-right">

            {/* Label */}
            <span className="section-label">About Bloom Addis Hotel</span>

            {/* Heading */}
            <h2 className="font-primary text-3xl sm:text-4xl lg:text-[42px] leading-tight mt-2">
              A 4-Star Legacy of{' '}
              <span className="text-gold">Ethiopian Luxury</span>
            </h2>

            {/* Divider */}
            <div className="flex items-center gap-3 my-4">
              <div className="h-px flex-1 bg-gray-100" />
              <span className="font-tertiary uppercase tracking-[4px] text-[9px] text-accent whitespace-nowrap">
                Addis Ababa · Ethiopia
              </span>
              <div className="h-px flex-1 bg-gray-100" />
            </div>

            {/* Body text */}
            <p className="text-gray-500 text-sm sm:text-base leading-relaxed mb-3">
              Bloom Addis Hotel is Addis Ababa's premier 4-star destination — where the warmth of
              Ethiopian hospitality meets world-class luxury on Bole Road, the city's vibrant
              business and cultural spine.
            </p>
            <p className="text-gray-500 text-sm sm:text-base leading-relaxed mb-5">
              Our 80 elegantly appointed rooms and suites are complemented by an award-winning
              restaurant, a world-class spa, a fully equipped meeting room, and a rooftop terrace
              with breathtaking views of the Entoto Mountains.
            </p>

            {/* Star rating */}
            <div className="flex items-center gap-2 mb-6">
              <span className="font-tertiary uppercase tracking-[3px] text-[10px] text-gray-400 mr-1">4-Star Rated</span>
              {[...Array(4)].map((_, i) => <FaStar key={i} className="text-accent text-sm" />)}
            </div>

            {/* Stats — 2 cols on mobile, 4 on md+ */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-b border-gray-100 py-6 mb-6">
              {stats.map(({ value, label }) => (
                <div key={label} className="text-center">
                  <p className="font-primary text-2xl sm:text-3xl text-accent">{value}</p>
                  <p className="font-tertiary uppercase tracking-[1px] text-[9px] text-gray-400 mt-1 leading-tight">{label}</p>
                </div>
              ))}
            </div>

            {/* Feature cards — 1 col on mobile, 2 on sm+ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
              {features.map(({ icon: Icon, title, desc }) => (
                <div key={title}
                  className="flex gap-3 p-3 sm:p-4 border border-gray-100 rounded-xl
                    hover:border-accent/40 hover:shadow-md transition-all group">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 bg-accent/10 rounded-lg flex items-center justify-center shrink-0
                    group-hover:bg-accent transition-colors">
                    <Icon className="text-accent text-base group-hover:text-white transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-primary text-sm mb-0.5">{title}</h4>
                    <p className="text-gray-400 text-[11px] sm:text-xs leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/rooms"
                className="btn btn-primary btn-lg px-8 text-center">
                Explore Rooms
              </Link>
              <Link to="/contact"
                className="btn btn-outline btn-lg px-8 text-center text-accent border-accent hover:bg-accent hover:text-white">
                Contact Us
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
