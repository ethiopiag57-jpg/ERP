import { FaStar, FaQuoteLeft } from 'react-icons/fa';
import { useReveal } from '../hooks/useReveal';

const testimonials = [
  { name: 'Ambassador David Okonkwo', role: 'Diplomatic Mission, Nairobi',     initials: 'DO', rating: 5, quote: 'Bloom Addis Hotel set a new standard for what I expect from a hotel. The warmth and professionalism of the staff were exceptional, and the traditional Ethiopian breakfast was unforgettable. An absolute gem in the heart of Addis.' },
  { name: 'Dr. Aisha Mensah',         role: 'African Union Summit Delegate',     initials: 'AM', rating: 5, quote: 'The conference facilities are world-class. Every technical requirement was handled flawlessly, and the Bloom Spa was the perfect way to unwind after long meetings. Bloom Addis rivals any 5-star hotel on the continent.' },
  { name: 'James & Priya Thornton',   role: 'Honeymoon Guests, London',          initials: 'JT', rating: 5, quote: 'We chose Bloom Addis for our honeymoon and it exceeded every expectation. The Presidential Suite was breathtaking, the rooftop dinner was magical, and the spa ritual was unlike anything we have experienced anywhere.' },
  { name: 'Thomas Beaumont',          role: 'Business Traveller, Paris',          initials: 'TB', rating: 5, quote: 'I travel to Addis Ababa several times a year for work, and Bloom Addis is now my permanent choice. Ideal location, genuinely fast Wi-Fi, and the Executive Suite is everything a frequent traveller could need.' },
  { name: 'Fatima Al-Rashid',         role: 'Family Holiday, Dubai',              initials: 'FA', rating: 5, quote: 'Our family of five had a wonderful stay. The Family Suite was spacious and thoughtful. The hotel arranged a wonderful city tour and the traditional coffee ceremony was the highlight our children still talk about.' },
  { name: 'Prof. Lena Fischer',        role: 'Academic Conference, Berlin',        initials: 'LF', rating: 4, quote: 'The facilities, service, and cuisine are genuinely impressive. The Beyaynetu vegetarian platter was a revelation, and the staff went out of their way for every guest. A truly special hotel experience.' },
];

const STAGGER = ['stagger-1','stagger-2','stagger-3','stagger-4','stagger-5','stagger-6'];

export default function Testimonials() {
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-[#faf7f2] overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="reveal text-center mb-8 sm:mb-10">
          <span className="section-label">Guest Reviews</span>
          <h2 className="font-primary text-3xl sm:text-4xl lg:text-[45px]">What Our Guests Say</h2>
          <div className="title-divider" />
          <div className="flex items-center justify-center gap-3 -mt-4">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => <FaStar key={i} className="text-accent text-lg" />)}
            </div>
            <span className="font-primary text-2xl text-accent">4.9</span>
            <span className="font-tertiary uppercase tracking-[3px] text-xs text-gray-400">/ 5.0 · 480+ Reviews</span>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map(({ name, role, initials, rating, quote }, i) => (
            <div key={name}
              className={`reveal ${STAGGER[i]} bg-white p-8 rounded-2xl relative flex flex-col border border-[#ede8e0]
                hover:border-accent/40 hover:shadow-xl transition-all duration-400 group card-shimmer`}>
              <FaQuoteLeft className="absolute top-5 right-5 text-5xl text-accent/6 group-hover:text-accent/12 transition-colors" />
              <div className="flex gap-1 mb-5">
                {[...Array(rating)].map((_, i) => <FaStar key={i} className="text-accent text-sm" />)}
                {[...Array(5 - rating)].map((_, i) => <FaStar key={i} className="text-gray-200 text-sm" />)}
              </div>
              <p className="text-gray-600 leading-relaxed text-sm mb-7 flex-1 italic">&ldquo;{quote}&rdquo;</p>
              <div className="flex items-center gap-4 pt-4 border-t border-[#ede8e0]">
                <div className="w-11 h-11 rounded-full bg-accent flex items-center justify-center shrink-0 group-hover:animate-pulse-glow transition-all">
                  <span className="font-tertiary text-white text-sm font-bold">{initials}</span>
                </div>
                <div>
                  <p className="font-primary text-base leading-tight">{name}</p>
                  <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mt-0.5">{role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="reveal text-center mt-10">
          <p className="text-gray-400 font-tertiary uppercase tracking-[3px] text-xs">
            Join 10,000+ satisfied guests who have experienced the Bloom Addis difference
          </p>
        </div>
      </div>
    </section>
  );
}
