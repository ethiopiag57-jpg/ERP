import { FaLeaf, FaUserTie, FaStar, FaMapMarkerAlt, FaClock, FaShieldAlt, FaHeart, FaWifi } from 'react-icons/fa';
import { useReveal } from '../hooks/useReveal';

const reasons = [
  { icon: FaStar,          title: 'Uncompromising Quality',   desc: 'Every detail — from thread count to temperature — is curated to 4-star perfection. We do not do ordinary.' },
  { icon: FaUserTie,       title: 'Personalised Service',     desc: 'Our team studies your preferences before you arrive. By check-in, we already know your name and your coffee order.' },
  { icon: FaLeaf,          title: 'Authentic Ethiopian Soul', desc: 'We are not just a hotel in Ethiopia — we are an Ethiopian hotel. Every experience is rooted in our cultural heritage.' },
  { icon: FaMapMarkerAlt,  title: 'Unbeatable Location',      desc: 'Bole Road. 10 minutes from the airport. Walking distance from diplomatic missions, business towers, and cultural sites.' },
  { icon: FaClock,         title: '24/7 Attentive Care',      desc: 'Our front desk, concierge, room service, and security teams are available around the clock, every day of the year.' },
  { icon: FaShieldAlt,     title: 'Safe & Secure',            desc: 'Full CCTV coverage, 24-hour professional security, in-room safety deposit boxes, and secure underground parking.' },
  { icon: FaHeart,         title: 'Wellness at Heart',        desc: 'From our award-winning spa to the rooftop yoga pavilion and 25m heated pool — your wellbeing is our priority.' },
  { icon: FaWifi,          title: 'Seamless Connectivity',    desc: 'Fibre-optic Wi-Fi with speeds up to 500 Mbps. Because your work should never wait, even when you are on holiday.' },
];

const STAGGER = ['stagger-1','stagger-2','stagger-3','stagger-4','stagger-5','stagger-6','stagger-1','stagger-2'];

export default function WhyChooseUs() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-white">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">

          <div className="reveal-left">
            <span className="section-label">Why Bloom Addis</span>
            <h2 className="font-primary text-3xl sm:text-4xl lg:text-[45px] leading-tight mb-6">
              The Difference You Feel<br />
              <span className="text-gold">From the First Step</span>
            </h2>
            <p className="text-gray-500 leading-relaxed mb-6">
              Hundreds of hotels exist in Addis Ababa. Only one delivers the precise intersection of authentic Ethiopian warmth, international 4-star standards, and a genuine commitment to making every guest feel like the most important person in the building.
            </p>
            <p className="text-gray-500 leading-relaxed mb-10">
              That hotel is Bloom Addis. These are the eight reasons our guests keep coming back.
            </p>
            <div className="flex items-center gap-4">
              <div className="h-px bg-accent w-12" />
              <p className="font-tertiary uppercase tracking-[4px] text-xs text-accent">Est. 2006 · Addis Ababa</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {reasons.map(({ icon: Icon, title, desc }, i) => (
              <div key={title}
                className={`reveal ${STAGGER[i]} p-6 rounded-2xl border border-[#ede8e0] bg-[#faf7f2]/50
                  hover:bg-white hover:border-accent/40 hover:shadow-lg transition-all duration-300 group`}>
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-4
                  group-hover:bg-accent transition-colors duration-300">
                  <Icon className="text-accent text-base group-hover:text-white transition-colors" />
                </div>
                <h4 className="font-primary text-sm mb-2">{title}</h4>
                <p className="text-gray-400 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
