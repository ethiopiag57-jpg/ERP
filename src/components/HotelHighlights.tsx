import { Link } from 'react-router-dom';
import { FaUtensils, FaUsers, FaSpa, FaArrowRight } from 'react-icons/fa';
import images from '../assets';
import { useReveal } from '../hooks/useReveal';

const highlights = [
  { icon: FaUtensils, title: 'Dining & Restaurant', subtitle: 'Ethiopian & International Cuisine', desc: 'Four distinct dining venues — from rooftop terrace dinners under the Addis sky to intimate Ethiopian coffee ceremonies and award-winning cuisine.', to: '/restaurant', cta: 'Explore Dining',  img: images.Room3ImgLg },
  { icon: FaUsers,    title: 'Meetings & Events',   subtitle: 'World-Class Conference Venues',     desc: 'Six professionally equipped venues from intimate boardrooms to our Grand Ballroom for 300 guests. Full AV, events coordination, and gala dinner capabilities.', to: '/meetings', cta: 'View Venues', img: images.Room7ImgLg },
  { icon: FaSpa,      title: 'Bloom Spa & Wellness',subtitle: 'Ethiopian Wellness Traditions',     desc: 'Eight private treatment suites, Jacuzzi pools, a steam room, and a rooftop yoga pavilion offering panoramic Entoto Mountain views.', to: '/spa', cta: 'Discover Spa', img: images.Room5ImgLg },
];

const STAGGER = ['stagger-1','stagger-2','stagger-3'];

export default function HotelHighlights() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-28 bg-white">
      <div className="container mx-auto max-w-7xl px-4 lg:px-0">

        <div className="reveal text-center mb-14">
          <span className="section-label">Complete Experience</span>
          <h2 className="font-primary text-[45px]">More Than Just a Hotel</h2>
          <div className="title-divider" />
          <p className="text-gray-500 max-w-2xl mx-auto -mt-4 text-sm">
            Bloom Addis Hotel is a complete destination — world-class cuisine, corporate events, holistic wellness, and authentic cultural experiences.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-0 border border-[#ede8e0] shadow-xl overflow-hidden">
          {highlights.map(({ icon: Icon, title, subtitle, desc, to, cta, img }, i) => (
            <div key={title}
              className={`reveal ${STAGGER[i]} group relative flex flex-col overflow-hidden
                ${i === 1 ? 'md:border-x border-[#ede8e0]' : ''}`}>
              {/* Background image with warm overlay */}
              <div className="relative h-56 overflow-hidden">
                <img src={img} alt={title}
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-600" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f05]/55 to-transparent" />
                {/* Icon badge */}
                <div className="absolute bottom-4 left-6 w-12 h-12 bg-accent flex items-center justify-center
                  group-hover:scale-110 transition-transform duration-300">
                  <Icon className="text-white text-lg" />
                </div>
              </div>

              {/* Content */}
              <div className="flex flex-col flex-1 p-8 bg-white group-hover:bg-[#faf8f5] transition-colors duration-300">
                <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-2">{subtitle}</p>
                <h3 className="font-primary text-2xl mb-3">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed flex-1 mb-6">{desc}</p>
                <Link to={to}
                  className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-xs text-accent hover:gap-4 transition-all group/link">
                  {cta}
                  <FaArrowRight className="text-[10px] group-hover/link:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
