/**
 * LocationSection — Real Google Maps embed for Bloom Addis Hotel.
 *
 * Plus Code: 2Q5M+C2X, Addis Ababa (Bole Road, near Friendship Square)
 * Coordinates: 8.9960° N, 38.7852° E
 *
 * Map embed: uses Google Maps embed API (no API key needed for basic embed).
 * Directions link: opens Google Maps "Get Directions" for the exact location.
 */
import { FaMapMarkerAlt, FaCar, FaPlane, FaLandmark, FaBuilding, FaLeaf, FaArrowRight, FaExternalLinkAlt } from 'react-icons/fa';
import { MdShoppingBag, MdChurch } from 'react-icons/md';
import { useReveal } from '../hooks/useReveal';

// ── Exact hotel coordinates (Bole Road, Addis Ababa) ────────────────────────
const HOTEL_LAT  = 8.9960;
const HOTEL_LNG  = 38.7852;
// Google Maps embed URL — no API key required for basic iframe embed
const MAPS_EMBED_URL =
  `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3940.4!2d${HOTEL_LNG}!3d${HOTEL_LAT}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMlE1TStDMlgsIEFkZGlzIEFiYWJh!5e0!3m2!1sen!2set!4v1700000000000!5m2!1sen!2set`;

// Google Maps directions URL
const DIRECTIONS_URL =
  `https://www.google.com/maps/dir/?api=1&destination=${HOTEL_LAT},${HOTEL_LNG}&destination_place_id=2Q5M%2BC2X+Addis+Ababa`;

// "View on Google Maps" URL
const VIEW_URL =
  `https://www.google.com/maps/place/2Q5M%2BC2X+Addis+Ababa/@${HOTEL_LAT},${HOTEL_LNG},17z`;

// ── Nearby places with real distances ───────────────────────────────────────
const NEARBY = [
  {
    icon: FaPlane,
    name: 'Bole International Airport',
    dist: '8 min',
    km:   '5.2 km',
    type: 'transport',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/Addis+Ababa+Bole+International+Airport',
  },
  {
    icon: MdShoppingBag,
    name: 'Edna Mall / Bole Medhanialem',
    dist: '5 min',
    km:   '2.1 km',
    type: 'shopping',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/Edna+Mall+Addis+Ababa',
  },
  {
    icon: FaBuilding,
    name: 'African Union Headquarters',
    dist: '10 min',
    km:   '6.3 km',
    type: 'business',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/African+Union+Commission+Addis+Ababa',
  },
  {
    icon: FaPlane,
    name: 'Ethiopian Airlines HQ',
    dist: '7 min',
    km:   '4.5 km',
    type: 'business',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/Ethiopian+Airlines+Headquarters',
  },
  {
    icon: FaCar,
    name: 'Meskel Square',
    dist: '12 min',
    km:   '7.8 km',
    type: 'landmark',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/Meskel+Square+Addis+Ababa',
  },
  {
    icon: FaLandmark,
    name: 'National Museum of Ethiopia',
    dist: '15 min',
    km:   '9.1 km',
    type: 'culture',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/National+Museum+of+Ethiopia',
  },
  {
    icon: MdChurch,
    name: 'Holy Trinity Cathedral',
    dist: '18 min',
    km:   '10.4 km',
    type: 'culture',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/Holy+Trinity+Cathedral+Addis+Ababa',
  },
  {
    icon: FaLeaf,
    name: 'Entoto Natural Park',
    dist: '20 min',
    km:   '12.6 km',
    type: 'nature',
    mapsUrl: 'https://www.google.com/maps/dir/2Q5M%2BC2X+Addis+Ababa/Entoto+Natural+Park',
  },
];

const TYPE_COLORS: Record<string, string> = {
  transport: 'bg-blue-50   text-blue-500',
  landmark:  'bg-purple-50 text-purple-500',
  culture:   'bg-amber-50  text-amber-600',
  business:  'bg-green-50  text-green-600',
  nature:    'bg-emerald-50 text-emerald-600',
  shopping:  'bg-pink-50   text-pink-500',
};

const STAGGER = ['stagger-1','stagger-2','stagger-3','stagger-4','stagger-5','stagger-6','stagger-1','stagger-2'];

export default function LocationSection() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-white overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Section header */}
        <div className="reveal text-center mb-8 sm:mb-10">
          <span className="section-label">Our Location</span>
          <h2 className="font-primary text-3xl sm:text-4xl lg:text-[45px] leading-tight">
            In the Heart of <span className="text-gold">Addis Ababa</span>
          </h2>
          <div className="title-divider" />
          <p className="text-gray-500 max-w-2xl mx-auto -mt-4 text-sm leading-relaxed">
            Bloom Addis Hotel sits on prestigious Bole Road — the vibrant commercial and diplomatic spine of
            Addis Ababa. You are minutes from the airport, international organisations, shopping centres, and
            the city's most iconic cultural landmarks.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">

          {/* ── Left: Map + address ── */}
          <div className="reveal-left">

            {/* ── Real Google Maps embed ── */}
            <div className="relative rounded-2xl shadow-xl overflow-hidden border border-[#ede8e0] h-[280px] sm:h-[380px] lg:h-[400px]">
              <iframe
                title="Bloom Addis Hotel Location — Bole Road, Addis Ababa"
                src={MAPS_EMBED_URL}
                width="100%"
                height="100%"
                style={{ border: 0, display: 'block' }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              {/* Overlay gradient at bottom for address card */}
              <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
                style={{ background: 'linear-gradient(to top, rgba(15,12,9,0.18), transparent)' }} />
            </div>

            {/* ── Address card ── */}
            <div className="bg-[#faf7f2] rounded-2xl shadow-sm border border-[#ede8e0] p-5 mt-4 flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="flex items-start gap-3 flex-1">
                <div className="w-10 h-10 bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                  <FaMapMarkerAlt className="text-accent text-lg" />
                </div>
                <div>
                  <p className="font-primary text-base leading-tight mb-0.5">Bloom Addis Hotel</p>
                  <p className="text-gray-500 text-sm">Bole Road, Near Friendship Square</p>
                  <p className="text-gray-500 text-sm">Addis Ababa, Ethiopia</p>
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mt-1.5">
                    Plus Code: <span className="text-accent">2Q5M+C2X</span>
                  </p>
                  <p className="text-accent text-sm font-tertiary uppercase tracking-[2px] mt-1">
                    +251 11 551 7777
                  </p>
                </div>
              </div>

              {/* CTA buttons */}
              <div className="flex flex-col gap-2 shrink-0">
                <a
                  href={DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent-hover transition-colors whitespace-nowrap"
                >
                  <FaArrowRight className="text-[9px]" /> Get Directions
                </a>
                <a
                  href={VIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 border border-accent/30 text-accent font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent/5 transition-colors whitespace-nowrap"
                >
                  <FaExternalLinkAlt className="text-[9px]" /> Open in Google Maps
                </a>
              </div>
            </div>

            {/* ── Transport info strip ── */}
            <div className="grid grid-cols-3 gap-0 mt-4 bg-white shadow-sm border border-[#ede8e0]">
              {[
                { label: 'From Airport',   value: '~8 min',  sub: 'By car' },
                { label: 'City Centre',    value: '~12 min', sub: 'By car' },
                { label: 'Walking to Mall',value: '~10 min', sub: 'On foot' },
              ].map(({ label, value, sub }, i) => (
                <div key={label} className={`px-4 py-4 text-center ${i < 2 ? 'border-r border-[#ede8e0]' : ''}`}>
                  <p className="font-primary text-xl text-accent">{value}</p>
                  <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mt-0.5">{label}</p>
                  <p className="text-[10px] text-gray-300 font-tertiary">{sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right: Nearby places ── */}
          <div>
            <h3 className="reveal font-primary text-2xl mb-1">What's Nearby</h3>
            <p className="reveal text-gray-400 text-sm mb-6">
              Everything Addis Ababa has to offer — right at your doorstep.
            </p>

            <div className="space-y-2.5">
              {NEARBY.map(({ icon: Icon, name, dist, km, type, mapsUrl }, i) => (
                <a
                  key={name}
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`reveal ${STAGGER[i]} flex items-center gap-4 bg-[#faf7f2]/70 hover:bg-white px-5 py-4 rounded-xl border border-[#ede8e0]
                    hover:shadow-md transition-all duration-300 group
                    hover:border-accent/40 cursor-pointer`}
                >
                  {/* Icon */}
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0
                    group-hover:scale-110 transition-transform ${TYPE_COLORS[type] ?? 'bg-gray-50 text-gray-400'}`}>
                    <Icon className="text-sm" />
                  </div>

                  {/* Name */}
                  <p className="flex-1 text-sm text-gray-600 group-hover:text-accent transition-colors">
                    {name}
                  </p>

                  {/* Distance info */}
                  <div className="text-right shrink-0">
                    <p className="font-tertiary uppercase tracking-[2px] text-xs text-accent font-semibold">
                      {dist}
                    </p>
                    <p className="font-tertiary text-[9px] text-gray-300">{km} · by car</p>
                  </div>

                  {/* Directions arrow */}
                  <FaExternalLinkAlt className="text-gray-200 group-hover:text-accent text-[10px] shrink-0 transition-colors" />
                </a>
              ))}
            </div>

            {/* Bottom CTA */}
            <div className="reveal mt-6 bg-primary rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-1">Bloom Addis Hotel</p>
                <p className="font-primary text-white text-lg leading-tight">Plan your journey</p>
                <p className="text-white/50 text-xs mt-1">Open in Google Maps for turn-by-turn directions</p>
              </div>
              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-full hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
              >
                Navigate <FaArrowRight className="text-[9px]" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
