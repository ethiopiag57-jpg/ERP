import {
  FaWifi, FaSwimmingPool, FaParking, FaCar,
  FaConciergeBell, FaSpa, FaTshirt, FaShieldAlt,
  FaBriefcase, FaCoffee, FaHeartbeat, FaUsers,
} from 'react-icons/fa';
import { MdRestaurant, MdMeetingRoom, MdFitnessCenter, MdOutlineRoomService, MdLocalBar } from 'react-icons/md';
import { useReveal } from '../hooks/useReveal';

const amenities = [
  { icon: MdRestaurant,         title: 'Multi-Cuisine Restaurant',  desc: '4 dining venues · 6:30 AM – 10:30 PM' },
  { icon: FaSpa,                title: 'Bloom Spa & Wellness',      desc: '8 treatment rooms · organic therapies' },
  { icon: MdMeetingRoom,        title: 'Meeting & Event Spaces',    desc: '6 venues · up to 300 delegates' },
  { icon: FaSwimmingPool,       title: 'Heated Indoor Pool',        desc: '25m lap pool · 6:00 AM – 10:00 PM' },
  { icon: MdFitnessCenter,      title: 'Fitness Centre',            desc: 'Full gym · personal training available' },
  { icon: FaWifi,               title: 'Free High-Speed Wi-Fi',     desc: 'Fibre-optic · all areas covered' },
  { icon: MdOutlineRoomService, title: '24-Hour Room Service',      desc: 'Full menu · around the clock' },
  { icon: FaConciergeBell,      title: 'Concierge Services',        desc: '24/7 · tours, transfers & reservations' },
  { icon: MdRestaurant,         title: 'Restaurant & Rooftop',      desc: 'Ethiopian & international cuisine' },
  { icon: FaParking,            title: 'Free Secure Parking',       desc: 'Underground · 24-hr CCTV security' },
  { icon: FaCar,                title: 'Airport Transfers',         desc: 'Bole International · luxury vehicles' },
  { icon: FaCoffee,             title: 'Ethiopian Coffee Ceremony', desc: 'Daily · Yirgacheffe & Sidama origin' },
  { icon: FaBriefcase,          title: 'Business Centre',           desc: 'Printing, scanning & secretarial services' },
  { icon: FaShieldAlt,          title: '24-Hour Security',          desc: 'CCTV · professional security team' },
  { icon: FaTshirt,             title: 'Laundry & Dry Cleaning',    desc: 'Same-day · express options available' },
  { icon: FaHeartbeat,          title: 'Medical Assistance',        desc: 'On-call doctor · first aid on site' },
  { icon: FaUsers,              title: "Kids' Activity Club",       desc: 'Supervised play · ages 4–12' },
  { icon: MdFitnessCenter,      title: 'Yoga & Meditation',         desc: 'Rooftop pavilion · all levels welcome' },
];

const STAGGER = ['stagger-1','stagger-2','stagger-3','stagger-4','stagger-5','stagger-6'];

export default function Amenities() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-28 bg-[#0f0c09] text-white relative overflow-hidden">
      {/* Warm dot pattern */}
      <div className="absolute top-0 right-0 w-72 h-72 opacity-5"
        style={{ backgroundImage: 'radial-gradient(#c9a86c 1.5px, transparent 1.5px)', backgroundSize: '14px 14px' }} />
      <div className="absolute bottom-0 left-0 w-72 h-72 opacity-5"
        style={{ backgroundImage: 'radial-gradient(#c9a86c 1.5px, transparent 1.5px)', backgroundSize: '14px 14px' }} />

      <div className="container mx-auto max-w-7xl px-4 lg:px-0 relative z-10">
        <div className="reveal text-center mb-14">
          <span className="section-label">Hotel Facilities</span>
          <h2 className="font-primary text-[32px] sm:text-[38px] lg:text-[45px] text-white">Everything Included</h2>
          <div className="title-divider" />
          <p className="text-white/40 max-w-xl mx-auto -mt-4 text-sm">
            From arrival to departure, every comfort and convenience is taken care of.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/5">
          {amenities.map(({ icon: Icon, title, desc }, i) => (
            <div key={title + desc}
              className={`reveal ${STAGGER[i % 6]} flex items-center gap-5 p-6 bg-[#0f0c09]
                hover:bg-accent/15 transition-colors duration-300 group cursor-default`}>
              <div className="w-12 h-12 border border-white/10 flex items-center justify-center shrink-0
                group-hover:border-accent/50 group-hover:bg-accent/10 transition-all duration-300">
                <Icon className="text-accent text-xl group-hover:scale-110 transition-transform" />
              </div>
              <div>
                <h4 className="font-tertiary uppercase tracking-[2px] text-sm text-white mb-0.5">{title}</h4>
                <p className="text-white/35 text-xs">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
