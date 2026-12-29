import { ScrollToTop } from '../components';
import {
  FaSpa,
  FaLeaf,
  FaPhoneAlt,
  FaHeartbeat,
  FaWater,
  FaYinYang,
} from 'react-icons/fa';
import { MdOutlinePool, MdHotTub, MdSelfImprovement } from 'react-icons/md';
import { Link } from 'react-router-dom';

const facilities = [
  { icon: MdHotTub, name: 'Jacuzzi & Hot Pools', desc: 'Heated hydrotherapy pools with mineral-infused water and jet massage systems.' },
  { icon: MdOutlinePool, name: 'Indoor Swimming Pool', desc: '25m temperature-controlled heated indoor pool, open 6:00 AM – 10:00 PM.' },
  { icon: FaWater, name: 'Steam Room & Sauna', desc: 'Finnish dry sauna and a traditional steam room infused with eucalyptus and lavender oils.' },
  { icon: FaYinYang, name: 'Meditation Garden', desc: 'An open-air garden sanctuary designed for quiet reflection, meditation, and gentle stretching.' },
  { icon: MdSelfImprovement, name: 'Rooftop Yoga Pavilion', desc: 'An elevated open-air pavilion offering daily sunrise and sunset yoga classes with panoramic city views.' },
  { icon: FaSpa, name: 'Treatment Suites', desc: '8 private treatment rooms including 2 couples suites, each with heated tables and in-room shower facilities.' },
];

export default function Spa() {
  return (
    <section>
      <ScrollToTop />

      {/* Hero */}
      <div className="bg-room h-[480px] relative flex justify-center items-center bg-cover bg-center">
        <div className="absolute w-full h-full hero-overlay" />
        <div className="z-20 text-center text-white">
          <p className="font-tertiary uppercase tracking-[6px] text-sm mb-4">Wellness & Relaxation</p>
          <h1 className="font-primary text-5xl lg:text-6xl">Bloom Spa & Wellness</h1>
        </div>
      </div>

      <div className="container mx-auto max-w-7xl py-20 px-4 lg:px-0">

        {/* Intro */}
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
          <div>
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-sm mb-3">Massage</p>
            <h2 className="font-primary text-4xl lg:text-[45px] mb-6">Relax. Restore. Reconnect.</h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              Experience a peaceful massage at Bloom Spa & Wellness, designed to release tension, calm the mind, and restore your body.
            </p>
            <p className="text-gray-600 leading-relaxed mb-6">
              Choose from relaxing Swedish massage, deep tissue therapy, hot stone treatments, aromatherapy, or a private couples massage. Each treatment is delivered by our professional therapists in a calm and comfortable environment.
            </p>
            <div className="flex flex-wrap gap-6">
              {[
                { icon: FaHeartbeat, label: 'Ethiopian Botanicals' },
                { icon: FaLeaf, label: 'Organic Products' },
                { icon: FaYinYang, label: 'Holistic Wellness' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 text-accent font-tertiary uppercase tracking-[2px] text-sm">
                  <Icon className="text-xl" /> {label}
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { value: '8', label: 'Treatment Rooms' },
              { value: '20+', label: 'Treatments' },
              { value: '6', label: 'Spa Facilities' },
              { value: '5★', label: 'Guest Rating' },
            ].map(({ value, label }) => (
              <div key={label} className="bg-accent/10 p-8 text-center">
                <p className="font-primary text-4xl mb-1">{value}</p>
                <p className="font-tertiary uppercase tracking-[2px] text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Spa & Massage Experience */}
        <div className="mb-20 bg-gray-50 p-12">
          <div className="text-center mb-8">
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-sm mb-3">Spa & Massage Experience</p>
            <h2 className="font-primary text-3xl mb-4">Complete Wellness Experience</h2>
            <p className="text-gray-600 leading-relaxed max-w-3xl mx-auto">
              Relax in our wellness facilities before or after your treatment, including the sauna, steam room, jacuzzi, swimming pool, and quiet relaxation areas.
            </p>
          </div>
        </div>

        {/* Facilities */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-sm mb-3">Our Facilities</p>
            <h2 className="font-primary text-4xl">Wellness Facilities</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {facilities.map(({ icon: Icon, name, desc }) => (
              <div key={name} className="p-8 border border-gray-100 shadow-md hover:shadow-lg transition-shadow">
                <Icon className="text-4xl text-accent mb-4" />
                <h3 className="font-primary text-xl mb-2">{name}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Booking CTA */}
        <div className="bg-primary text-white p-12 text-center">
          <h3 className="font-primary text-3xl mb-4">Book Your Massage</h3>
          <p className="text-white/70 mb-6 max-w-2xl mx-auto">
            Reserve your preferred treatment and time in advance for the best experience.
          </p>
          <p className="flex items-center justify-center gap-2 text-lg text-white mb-8">
            <FaPhoneAlt className="text-accent" /> +251 11 551 7777 | Ext. 3
          </p>
          <Link to="/contact" className="btn btn-primary btn-lg px-12">
            Book Now
          </Link>
        </div>
      </div>
    </section>
  );
}
