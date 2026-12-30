import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaStar, FaQuoteLeft, FaPen, FaCheckCircle } from 'react-icons/fa';
import { useReveal } from '../hooks/useReveal';
import { useBooking } from '../context/BookingContext';
import * as api from '../api';

interface DisplayTestimonial {
  id: string;
  name: string;
  role: string;
  initials: string;
  rating: number;
  title?: string;
  quote: string;
  verified?: boolean;
}

const FALLBACK_TESTIMONIALS: DisplayTestimonial[] = [
  { id: 'f1', name: 'Ambassador David Okonkwo', role: 'Diplomatic Mission, Nairobi',   initials: 'DO', rating: 5, quote: 'Bloom Addis Hotel set a new standard for what I expect from a hotel. The warmth and professionalism of the staff were exceptional, and the traditional Ethiopian breakfast was unforgettable. An absolute gem in the heart of Addis.' },
  { id: 'f2', name: 'Dr. Aisha Mensah',         role: 'African Union Summit Delegate',   initials: 'AM', rating: 5, quote: 'The conference facilities are world-class. Every technical requirement was handled flawlessly, and the Bloom Spa was the perfect way to unwind after long meetings. Bloom Addis rivals any 5-star hotel on the continent.' },
  { id: 'f3', name: 'James & Priya Thornton',   role: 'Honeymoon Guests, London',        initials: 'JT', rating: 5, quote: 'We chose Bloom Addis for our honeymoon and it exceeded every expectation. The Presidential Suite was breathtaking, the rooftop dinner was magical, and the spa ritual was unlike anything we have experienced anywhere.' },
  { id: 'f4', name: 'Thomas Beaumont',          role: 'Business Traveller, Paris',       initials: 'TB', rating: 5, quote: 'I travel to Addis Ababa several times a year for work, and Bloom Addis is now my permanent choice. Ideal location, genuinely fast Wi-Fi, and the Executive Suite is everything a frequent traveller could need.' },
  { id: 'f5', name: 'Fatima Al-Rashid',         role: 'Family Holiday, Dubai',           initials: 'FA', rating: 5, quote: 'Our family of five had a wonderful stay. The Family Suite was spacious and thoughtful. The hotel arranged a wonderful city tour and the traditional coffee ceremony was the highlight our children still talk about.' },
  { id: 'f6', name: 'Prof. Lena Fischer',       role: 'Academic Conference, Berlin',     initials: 'LF', rating: 4, quote: 'The facilities, service, and cuisine are genuinely impressive. The Beyaynetu vegetarian platter was a revelation, and the staff went out of their way for every guest. A truly special hotel experience.' },
];

const STAGGER = ['stagger-1', 'stagger-2', 'stagger-3', 'stagger-4', 'stagger-5', 'stagger-6'];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('') || 'G';
}

export default function Testimonials() {
  const ref = useReveal<HTMLElement>();
  const { currentGuest } = useBooking();
  const [liveReviews, setLiveReviews] = useState<DisplayTestimonial[]>([]);

  useEffect(() => {
    api.fetchPublicReviews()
      .then(data => {
        if (!Array.isArray(data) || data.length === 0) return;
        const mapped: DisplayTestimonial[] = data.slice(0, 6).map(r => ({
          id: `db-${r.id}`,
          name: r.guest_name,
          role: r.room_name ? `Stayed in ${r.room_name}` : 'Verified Guest',
          initials: getInitials(r.guest_name),
          rating: Math.max(1, Math.min(5, Math.round(parseFloat(r.overall_rating || '5')))),
          title: r.title,
          quote: r.body,
          verified: true,
        }));
        setLiveReviews(mapped);
      })
      .catch(() => { /* keep fallback highlights silently */ });
  }, []);

  const hasLive = liveReviews.length > 0;
  const items = hasLive ? liveReviews : FALLBACK_TESTIMONIALS;
  const avgScore = hasLive
    ? (liveReviews.reduce((sum, r) => sum + r.rating, 0) / liveReviews.length).toFixed(1)
    : '4.9';
  const countLabel = hasLive
    ? `/ 5.0 · ${liveReviews.length} Verified Review${liveReviews.length !== 1 ? 's' : ''}`
    : '/ 5.0 · 480+ Reviews';

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-[#faf7f2] overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="reveal text-center mb-8 sm:mb-10">
          <span className="section-label">Guest Reviews</span>
          <h2 className="font-primary text-3xl sm:text-4xl lg:text-[45px]">What Our Guests Say</h2>
          <div className="title-divider" />
          <div className="flex flex-wrap items-center justify-center gap-3 -mt-2 mb-5">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <FaStar
                  key={i}
                  className={`text-base sm:text-lg ${
                    i < Math.round(parseFloat(avgScore)) ? 'text-accent' : 'text-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className="font-primary text-2xl text-accent">{avgScore}</span>
            <span className="font-tertiary uppercase tracking-[2.5px] text-[10px] sm:text-xs text-gray-500">
              {countLabel}
            </span>
          </div>

          <Link
            to={currentGuest ? '/guest/review' : '/guest/login'}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-accent/40 text-accent hover:bg-accent hover:text-white font-tertiary uppercase tracking-[2px] text-[10px] font-semibold shadow-sm transition-colors"
          >
            <FaPen className="text-[9px]" />
            <span>Write a Review</span>
          </Link>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {items.map(({ id, name, role, initials, rating, title, quote, verified }, i) => (
            <div
              key={id}
              className={`reveal ${STAGGER[i % STAGGER.length]} bg-white p-6 sm:p-7 rounded-2xl relative flex flex-col border border-[#ede8e0]
                hover:border-accent/40 hover:shadow-xl transition-all duration-300 group card-shimmer`}
            >
              <FaQuoteLeft className="absolute top-5 right-5 text-4xl text-accent/10 group-hover:text-accent/20 transition-colors pointer-events-none" />
              <div className="flex items-center gap-1 mb-3">
                {[...Array(rating)].map((_, idx) => <FaStar key={idx} className="text-accent text-xs sm:text-sm" />)}
                {[...Array(5 - rating)].map((_, idx) => <FaStar key={idx} className="text-gray-200 text-xs sm:text-sm" />)}
                {verified && (
                  <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1.5px] text-emerald-600">
                    <FaCheckCircle className="text-[9px]" /> Verified
                  </span>
                )}
              </div>
              {title && (
                <h3 className="font-primary text-base text-gray-900 mb-1.5 pr-8">{title}</h3>
              )}
              <p className="text-gray-600 leading-relaxed text-sm mb-6 flex-1 italic">&ldquo;{quote}&rdquo;</p>
              <div className="flex items-center gap-3.5 pt-4 border-t border-[#ede8e0]">
                <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center shrink-0">
                  <span className="font-tertiary text-white text-xs font-bold">{initials}</span>
                </div>
                <div className="min-w-0">
                  <p className="font-primary text-sm sm:text-base leading-tight text-gray-900 truncate">{name}</p>
                  <p className="font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400 mt-0.5 truncate">{role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="reveal text-center mt-8">
          <p className="text-gray-400 font-tertiary uppercase tracking-[2.5px] text-[10px] sm:text-xs">
            {currentGuest
              ? 'Completed a stay? Click "Write a Review" above to share your feedback.'
              : 'Sign in to your guest account after checkout to post a verified review.'}
          </p>
        </div>
      </div>
    </section>
  );
}
