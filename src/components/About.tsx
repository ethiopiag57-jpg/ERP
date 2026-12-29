import { FaStar, FaMedal, FaGlobeAfrica, FaSpa } from 'react-icons/fa';
import { MdOutlineLocationOn } from 'react-icons/md';
import { Link } from 'react-router-dom';
import images from '../assets';
import { useReveal } from '../hooks/useReveal';

const stats = [
  { value: '80',  label: 'Rooms & Suites' },
  { value: '3',   label: 'Dining Venues'  },
  { value: '2',   label: 'Meeting Rooms'  },
  { value: '4+',  label: 'Years of Excellence' },
];

const features = [
  { icon: FaMedal,             title: '4-Star Excellence',   desc: 'World-class service, refined suites, and unforgettable guest care.' },
  { icon: FaGlobeAfrica,       title: 'Authentic Ethiopian', desc: 'Rooted in Ethiopian warmth, heritage, and modern architectural charm.' },
  { icon: MdOutlineLocationOn, title: 'Prime Bole Location', desc: 'Minutes from Bole International Airport and diplomatic & business hubs.' },
  { icon: FaSpa,               title: 'Award-Winning Spa',   desc: 'Bloom Spa — a sanctuary inspired by Ethiopian botanical wellness.' },
];

export default function About() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-10 sm:py-14 lg:py-20 bg-white overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">

          {/* ── Desktop Luxury Architectural Collage (5 cols) ── */}
          <div className="reveal-left lg:col-span-5 relative hidden lg:block">
            <div className="relative h-[520px] w-full">
              {/* Decorative gold hairline border */}
              <div className="absolute top-4 left-4 right-8 bottom-12 border border-accent/25 pointer-events-none" />

              {/* Primary showcase photo */}
              <div className="absolute top-0 left-0 w-[84%] h-[78%] overflow-hidden shadow-2xl bg-[#1a1208]">
                <img
                  src={images.Room1ImgLg}
                  alt="Bloom Addis Luxury Suite"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
              </div>

              {/* Overlapping secondary suite frame */}
              <div className="absolute bottom-0 right-0 w-[56%] h-[44%] overflow-hidden shadow-2xl border-4 border-white bg-[#1a1208]">
                <img
                  src={images.Room5ImgLg}
                  alt="Bloom Addis Executive Suite"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Clean corner heritage badge */}
              <div className="absolute top-5 right-3 z-20 bg-[#0f0c09]/92 backdrop-blur-md border border-accent/40 px-5 py-4 text-center shadow-2xl">
                <span className="font-primary text-3xl leading-none text-accent block">4+</span>
                <span className="font-tertiary uppercase tracking-[2.5px] text-[9px] text-white/85 block mt-1 leading-snug">
                  Years of<br/>Excellence
                </span>
              </div>

              {/* Subtle dot accent */}
              <div
                className="absolute -bottom-5 left-2 w-28 h-28 opacity-20 pointer-events-none"
                style={{ backgroundImage: 'radial-gradient(#a37d4c 1.5px, transparent 1.5px)', backgroundSize: '11px 11px' }}
              />
            </div>
          </div>

          {/* ── Mobile & Tablet Luxury Media Strip ── */}
          <div className="lg:hidden grid grid-cols-12 gap-2.5 items-stretch">
            <div className="col-span-8 rounded-2xl overflow-hidden shadow-lg relative min-h-[170px] sm:min-h-[230px]">
              <img src={images.Room1ImgLg} alt="Bloom Addis Hotel"
                className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <div className="absolute bottom-2.5 left-2.5 bg-[#0f0c09]/90 border border-accent/40 text-white px-3 py-1.5 rounded-xl shadow-lg">
                <span className="font-primary text-lg text-accent leading-none">4+</span>
                <span className="font-tertiary uppercase tracking-[1.5px] text-[8px] text-white/80 ml-1.5">Years Legacy</span>
              </div>
            </div>
            <div className="col-span-4 rounded-2xl overflow-hidden shadow-lg min-h-[170px] sm:min-h-[230px]">
              <img src={images.Room5ImgLg} alt="Bloom Addis Suite"
                className="w-full h-full object-cover" />
            </div>
          </div>

          {/* ── Editorial Legacy Content (7 cols) ── */}
          <div className="reveal-right lg:col-span-7">
            <div className="flex items-center gap-3 mb-2">
              <span className="section-label">About Bloom Addis Hotel</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[2px] text-accent bg-accent/10 px-2.5 py-1 rounded-full">
                {[...Array(4)].map((_, i) => <FaStar key={i} className="text-[9px]" />)}
                <span className="ml-1">4-Star Luxury</span>
              </span>
            </div>

            <h2 className="font-primary text-3xl sm:text-4xl lg:text-[42px] leading-[1.15] text-primary">
              A 4-Star Legacy of{' '}
              <span className="text-gold">Ethiopian Luxury</span>
            </h2>

            {/* Location divider */}
            <div className="flex items-center gap-3 my-4">
              <div className="h-px w-8 sm:w-10 bg-accent/40 shrink-0" />
              <span className="font-tertiary uppercase tracking-[2px] sm:tracking-[4px] text-[10px] text-accent">
                Bole Road · Addis Ababa · Ethiopia
              </span>
              <div className="h-px flex-1 bg-gray-100" />
            </div>

            <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-3">
              Bloom Addis Hotel is Addis Ababa's premier 4-star destination — where the warmth of
              Ethiopian hospitality meets world-class luxury on Bole Road, the city's vibrant
              business and cultural spine.
            </p>
            <p className="text-gray-500 text-sm sm:text-base leading-relaxed mb-6">
              Our 80 elegantly appointed rooms and suites are complemented by an award-winning
              restaurant, a serene wellness spa, two executive meeting rooms, and a rooftop terrace
              with panoramic views of the Entoto Mountains.
            </p>

            {/* Warm luxury stat tiles — 2×2 on mobile, 4×1 on sm+ */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
              {stats.map(({ value, label }) => (
                <div key={label} className="bg-[#faf7f2] border border-accent/15 rounded-xl px-3 py-2.5 sm:py-3 text-center hover:border-accent/40 transition-colors">
                  <p className="font-primary text-2xl sm:text-3xl text-accent leading-none">{value}</p>
                  <p className="font-tertiary uppercase tracking-[1.2px] text-[9px] text-gray-500 mt-1.5 leading-tight">{label}</p>
                </div>
              ))}
            </div>

            {/* Feature cards — 1 col on mobile, 2 on sm+ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
              {features.map(({ icon: Icon, title, desc }) => (
                <div key={title}
                  className="flex gap-3.5 p-3.5 sm:p-4 border border-gray-100 rounded-xl bg-white
                    hover:border-accent/40 hover:shadow-md transition-all group">
                  <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center shrink-0
                    group-hover:bg-accent transition-colors">
                    <Icon className="text-accent text-base group-hover:text-white transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-primary text-sm text-gray-900 mb-0.5">{title}</h4>
                    <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <Link to="/rooms"
                className="inline-flex items-center justify-center rounded-full bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2.5px] text-[11px] px-7 py-4 shadow-md transition-colors">
                Explore Rooms &amp; Suites
              </Link>
              <Link to="/meetings"
                className="inline-flex items-center justify-center rounded-full border-2 border-accent text-accent hover:bg-accent hover:text-white font-tertiary uppercase tracking-[2.5px] text-[11px] px-7 py-3.5 transition-colors">
                Meetings &amp; Events
              </Link>
              <Link to="/contact"
                className="inline-flex items-center justify-center rounded-full border border-gray-200 text-gray-600 hover:border-accent hover:text-accent font-tertiary uppercase tracking-[2.5px] text-[11px] px-7 py-3.5 transition-colors">
                Contact Us
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
