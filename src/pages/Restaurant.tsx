import { ScrollToTop } from '../components';
import { FaUtensils, FaWineGlass, FaLeaf,
  FaClock, FaPhoneAlt, FaMapMarkerAlt, FaAward, FaCoffee,
} from 'react-icons/fa';
import { MdOutdoorGrill } from 'react-icons/md';

const diningSpaces = [
  {
    name: 'Main Restaurant',
    desc: 'Our signature all-day dining restaurant serving traditional Ethiopian cuisine alongside international favourites. Open for breakfast, lunch, and dinner with live traditional music on Friday and Saturday evenings.',
    icon: FaUtensils,
    hours: '6:30 AM – 10:30 PM',
    seats: 120,
  },
  {
    name: 'Bloom Rooftop Terrace',
    desc: 'Dine under the open Addis sky with panoramic views of the Entoto Mountains. Specialising in grilled meats, mezze platters, and artisan cocktails. Ideal for sunset dining and private celebrations.',
    icon: MdOutdoorGrill,
    hours: '12:00 PM – 11:00 PM',
    seats: 60,
  },
];

export default function Restaurant() {
  return (
    <section>
      <ScrollToTop />

      {/* Hero */}
      <div className="bg-room h-[420px] relative flex justify-center items-center bg-cover bg-center">
        <div className="absolute w-full h-full hero-overlay" />
        <div className="z-20 text-center text-white">
          <p className="font-tertiary uppercase tracking-[6px] text-sm mb-3">Fine Dining &amp; Cuisine</p>
          <h1 className="font-primary text-5xl lg:text-6xl">Restaurant &amp; Bar</h1>
        </div>
      </div>

      <div className="container mx-auto max-w-6xl py-16 px-4 lg:px-0">

        {/* Intro */}
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
          <div>
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-3">Bloom Addis Hotel</p>
            <h2 className="font-primary text-4xl mb-5">A Journey Through Ethiopian Flavour</h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              At Bloom Addis Hotel, dining is a celebration of Ethiopia's extraordinary culinary heritage.
              Our chefs combine centuries-old recipes with contemporary technique, using the freshest
              locally sourced ingredients from Ethiopia's fertile highlands.
            </p>
            <div className="flex flex-wrap gap-5">
              {[
                { icon: FaAward,     label: 'Award-Winning Chefs' },
                { icon: FaLeaf,      label: 'Locally Sourced'     },
                { icon: FaWineGlass, label: 'Ethiopian Wines'     },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 text-accent font-tertiary uppercase tracking-[2px] text-xs">
                  <Icon /> {label}
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: FaUtensils,  value: '2',   label: 'Dining Venues'    },
              { icon: FaAward,     value: '18+',  label: 'Years Experience'  },
              { icon: FaLeaf,      value: '80%',  label: 'Local Ingredients' },
              { icon: FaWineGlass, value: '60+',  label: 'Wine Selections'   },
            ].map(({ icon: Icon, value, label }) => (
              <div key={label} className="bg-accent/8 p-6 flex flex-col items-center text-center">
                <Icon className="text-2xl text-accent mb-2" />
                <p className="font-primary text-3xl">{value}</p>
                <p className="font-tertiary uppercase tracking-[2px] text-xs text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Dining Spaces — 2 venues only */}
        <div className="mb-16">
          <div className="text-center mb-10">
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-2">Our Venues</p>
            <h2 className="font-primary text-4xl">Two Unique Dining Experiences</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {diningSpaces.map(({ name, desc, icon: Icon, hours, seats }) => (
              <div key={name} className="border border-gray-100 shadow-sm p-7 hover:shadow-lg transition-shadow flex flex-col">
                <Icon className="text-3xl text-accent mb-4" />
                <h3 className="font-primary text-xl mb-3">{name}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-5 flex-1">{desc}</p>
                <div className="flex flex-col gap-1.5 text-xs font-tertiary uppercase tracking-[1px] text-gray-400 border-t border-gray-50 pt-4">
                  <span className="flex items-center gap-2"><FaClock className="text-accent" /> {hours}</span>
                  <span className="flex items-center gap-2"><FaUtensils className="text-accent" /> {seats} seats</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Traditional Ethiopian Coffee Ceremony */}
        <div className="mb-16 bg-gradient-to-r from-accent/5 to-accent/10 p-10">
          <div className="flex flex-col lg:flex-row items-center gap-8">
            <div className="lg:w-1/3 flex items-center justify-center">
              <div className="w-32 h-32 rounded-full bg-accent/20 flex items-center justify-center">
                <FaCoffee className="text-6xl text-accent" />
              </div>
            </div>
            <div className="lg:w-2/3">
              <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-2">Cultural Experience</p>
              <h3 className="font-primary text-3xl mb-4">Traditional Ethiopian Coffee Ceremony</h3>
              <p className="text-gray-600 leading-relaxed mb-5">
                Experience the ancient art of Ethiopian coffee preparation — a sacred tradition passed down through
                generations. Our coffee ceremony is performed with care, roasting fresh beans over charcoal, grinding
                them by hand, and brewing in a traditional jebena clay pot. Served with popcorn and incense, this
                is more than coffee — it's a journey into Ethiopia's rich cultural heritage.
              </p>
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <FaClock className="text-accent" />
                  <span className="text-gray-600">Daily: 9:00 AM – 11:00 AM & 3:00 PM – 5:00 PM</span>
                </div>
                <div className="flex items-center gap-2">
                  <FaMapMarkerAlt className="text-accent" />
                  <span className="text-gray-600">Main Restaurant Lobby</span>
                </div>
              </div>
              <p className="mt-4 text-xs text-gray-500 italic">
                Complimentary for hotel guests · Reservations not required
              </p>
            </div>
          </div>
        </div>

        {/* Contact info only — no public menu link */}
        <div className="bg-primary text-white p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-primary text-2xl mb-1">Dining Reservations</h3>
            <p className="text-white/60 text-sm">Advance reservations recommended for dinner.</p>
            <div className="flex flex-col sm:flex-row gap-4 mt-3 text-sm text-white/70">
              <a href="tel:+251115517777" className="flex items-center gap-2 hover:text-accent transition-colors">
                <FaPhoneAlt className="text-accent" /> +251 11 551 7777
              </a>
              <span className="flex items-center gap-2">
                <FaMapMarkerAlt className="text-accent" /> Bole Road, Addis Ababa
              </span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
