import { Link } from 'react-router-dom';
import { ScrollToTop } from '../components';
import {
  FaSpa,
  FaLeaf,
  FaClock,
  FaPhoneAlt,
  FaArrowRight,
  FaWater,
  FaYinYang,
} from 'react-icons/fa';
import { MdHotTub, MdSelfImprovement } from 'react-icons/md';

const UPCOMING_EXPERIENCES = [
  {
    icon: FaSpa,
    title: 'Signature Massages',
    desc: 'Swedish, deep tissue, hot stone, aromatherapy, and private couples suites.',
  },
  {
    icon: MdHotTub,
    title: 'Hydrotherapy & Sauna',
    desc: 'Heated mineral pools, Finnish dry sauna, and eucalyptus steam rooms.',
  },
  {
    icon: MdSelfImprovement,
    title: 'Yoga & Meditation',
    desc: 'Peaceful rooftop pavilion and open-air garden sanctuary for daily mindfulness.',
  },
  {
    icon: FaLeaf,
    title: 'Ethiopian Botanicals',
    desc: 'Holistic treatments crafted with natural, locally sourced organic oils.',
  },
];

export default function Spa() {
  return (
    <section className="bg-[#f9f7f4] min-h-screen">
      <ScrollToTop />

      {/* ── Luxury Hero Banner ── */}
      <div className="bg-room min-h-[300px] sm:min-h-[340px] relative flex items-center justify-center bg-cover bg-center pt-20 pb-10">
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-[#0f0c09]" />
        <div className="relative z-10 text-center text-white px-4 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/20 border border-accent/40 text-accent font-tertiary uppercase tracking-[3px] text-[10px] font-semibold mb-4">
            <FaClock className="text-[10px]" /> Coming Soon
          </span>
          <p className="font-tertiary uppercase tracking-[6px] text-white/60 text-xs mb-2">
            Wellness &amp; Relaxation
          </p>
          <h1 className="font-primary text-4xl sm:text-5xl lg:text-6xl leading-tight mb-3">
            Bloom Spa &amp; Wellness
          </h1>
          <p className="text-white/70 text-sm sm:text-base leading-relaxed max-w-lg mx-auto">
            Our sanctuary of calm and holistic renewal is currently in preparation and will welcome guests soon.
          </p>
        </div>
      </div>

      {/* ── Coming Soon Content ── */}
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Status Card */}
        <div className="bg-white rounded-2xl border border-[#ede8e0] shadow-sm p-7 sm:p-10 text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-5">
            <FaYinYang className="text-2xl text-accent" />
          </div>
          <p className="font-tertiary uppercase tracking-[5px] text-[10px] text-accent mb-2">
            Bloom Addis Hotel
          </p>
          <h2 className="font-primary text-3xl sm:text-4xl text-gray-900 mb-3">
            Opening Soon
          </h2>
          <p className="text-gray-500 text-sm sm:text-base leading-relaxed max-w-xl mx-auto mb-7">
            We are putting the finishing touches on our spa suites, thermal relaxation areas, and botanical treatment menu to deliver an unforgettable wellness experience.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/rooms"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2.5px] text-xs transition-colors shadow-md shadow-accent/20"
            >
              <span>Explore Rooms &amp; Suites</span>
              <FaArrowRight className="text-[10px]" />
            </Link>
            <Link
              to="/contact"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-gray-200 hover:border-accent text-gray-700 hover:text-accent font-tertiary uppercase tracking-[2.5px] text-xs transition-colors bg-white"
            >
              <FaPhoneAlt className="text-[10px] text-accent" />
              <span>Contact Concierge</span>
            </Link>
          </div>
        </div>

        {/* Upcoming Highlights Preview */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="h-px w-12 bg-accent/30" />
            <span className="font-tertiary uppercase tracking-[4px] text-[10px] text-gray-400 flex items-center gap-1.5">
              <FaWater className="text-accent" /> What&apos;s Coming
            </span>
            <div className="h-px w-12 bg-accent/30" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {UPCOMING_EXPERIENCES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="bg-white rounded-2xl border border-[#ede8e0] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                      <Icon className="text-lg" />
                    </div>
                    <span className="text-[9px] font-tertiary uppercase tracking-[1.5px] px-2.5 py-1 rounded-full bg-[#faf7f2] border border-[#ede8e0] text-gray-500">
                      Soon
                    </span>
                  </div>
                  <h3 className="font-primary text-lg text-gray-900 mb-1.5">{title}</h3>
                  <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
