import { useState } from 'react';
import { FaPlus, FaMinus, FaArrowRight } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';

const FAQS = [
  { q: 'What time is check-in and check-out?',       a: 'Check-in is from 3:00 PM. Check-out is at 12:00 noon. Early check-in (from 1:00 PM) and late check-out (until 2:00 PM) can be arranged subject to availability at no additional charge for Gold and Platinum loyalty members.' },
  { q: 'Is breakfast included in the room rate?',    a: 'Breakfast is included in most room packages, including our Standard, Twin, Delux, and Family rooms. Our premium suites include a full à la carte breakfast. Please check the specific room details when booking.' },
  { q: 'Do you offer airport transfers?',            a: 'Yes. We provide private airport transfers to and from Bole International Airport in air-conditioned vehicles. Please request your transfer at least 24 hours in advance through our concierge team or by calling +251 11 551 7777.' },
  { q: 'Is free parking available?',                 a: 'Complimentary secure underground parking is available for all hotel guests, monitored by 24-hour CCTV. Valet parking is also available on request at no additional charge.' },
  { q: 'What is the cancellation policy?',           a: 'Reservations cancelled more than 48 hours before check-in receive a full refund. Cancellations within 48 hours are charged one night\'s room rate. No-shows are charged the full reservation amount.' },
  { q: 'Are pets allowed at Bloom Addis Hotel?',     a: 'We kindly ask that guests do not bring pets into the hotel. We are happy to recommend trusted local pet care facilities for the duration of your stay.' },
  { q: 'Is the hotel suitable for events and weddings?', a: 'Our Grand Ballroom accommodates up to 300 guests and is fully equipped for weddings, gala dinners, and corporate events. Our dedicated events team handles everything from décor to catering. Contact events@addisbloomhotel.com for a personalised proposal.' },
  { q: 'Do you have facilities for guests with accessibility needs?', a: 'Yes. Bloom Addis Hotel has wheelchair-accessible rooms, elevators to all floors, accessible bathrooms with grab rails, and trained staff to assist guests with accessibility requirements. Please notify us in advance.' },
  { q: 'What Wi-Fi speeds are available?',           a: 'We provide complimentary fibre-optic Wi-Fi with speeds up to 500 Mbps throughout all areas of the hotel, including guestrooms, meeting rooms, and public spaces.' },
  { q: 'Can I book a room for just one night?',      a: 'Yes, we accept single-night reservations for all room types. Minimum stay requirements may apply during peak seasons and special events.' },
];

export default function FAQSection() {
  const [open, setOpen] = useState<number | null>(0);
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-white">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-3 gap-10 lg:gap-16 items-start">

          {/* Left sticky header */}
          <div className="reveal-left lg:col-span-1 lg:sticky lg:top-24">
            <span className="section-label">FAQ</span>
            <h2 className="font-primary text-[28px] sm:text-[34px] lg:text-[40px] leading-tight mb-6">
              Frequently<br />Asked Questions
            </h2>
            <p className="text-gray-500 text-sm leading-relaxed mb-8">
              Everything you need to know about staying at Bloom Addis Hotel. Cannot find your answer?
            </p>
            <Link to="/contact"
              className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-full hover:bg-accent-hover transition-colors">
              Ask a Question <FaArrowRight className="text-[9px]" />
            </Link>

            <div className="mt-8 space-y-2 text-sm text-gray-500 border-t border-[#ede8e0] pt-6">
              <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-3">Or reach us directly</p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-accent rounded-full shrink-0" /> +251 11 551 7777
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-accent rounded-full shrink-0" /> info@addisbloomhotel.com
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-accent rounded-full shrink-0" /> Live chat available bottom-right
              </p>
            </div>
          </div>

          {/* Right accordions */}
          <div className="reveal lg:col-span-2 space-y-2">
            {FAQS.map(({ q, a }, i) => (
              <div key={i}
                className={`border rounded-2xl overflow-hidden transition-all duration-300
                  ${open === i ? 'border-accent/40 shadow-sm bg-[#faf7f2]/60' : 'border-[#ede8e0] bg-white hover:border-[#d4c4b0]'}`}>
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="w-full flex items-center justify-between px-6 py-5 text-left gap-4 group"
                  aria-expanded={open === i}
                >
                  <span className={`font-primary text-base transition-colors duration-200
                    ${open === i ? 'text-accent' : 'text-primary group-hover:text-accent'}`}>
                    {q}
                  </span>
                  <div className={`w-7 h-7 flex items-center justify-center shrink-0 border transition-all duration-300
                    ${open === i
                      ? 'bg-accent border-accent rotate-0'
                      : 'border-[#ede8e0] text-gray-400 group-hover:border-accent group-hover:text-accent'}`}>
                    {open === i
                      ? <FaMinus className="text-white text-[10px]" />
                      : <FaPlus className="text-[10px]" />}
                  </div>
                </button>

                {/* Answer */}
                <div className={`overflow-hidden transition-all duration-400 ease-in-out
                  ${open === i ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <div className="px-6 pb-6">
                    <div className="h-px bg-accent/15 mb-4" />
                    <p className="text-gray-500 text-sm leading-relaxed">{a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
