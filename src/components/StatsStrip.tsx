import { FaCheckCircle } from 'react-icons/fa';

const ASSURANCES = [
  'Best Direct Rate Guarantee',
  'Free Cancellation (48h)',
  '8 Min to Bole Airport',
  '24/7 Private Concierge',
];

/**
 * Minimal architectural reassurance bar sitting cleanly beneath BookForm
 * without heavy grid boxes or duplicate metric counters.
 */
export default function StatsStrip() {
  return (
    <section aria-label="Hotel booking assurances" className="bg-[#0f0c09] border-t border-white/[0.06]">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 lg:py-5">
        <div className="flex flex-wrap items-center justify-center lg:justify-between gap-x-6 gap-y-2">
          {ASSURANCES.map(item => (
            <div key={item} className="flex items-center gap-2 text-white/65">
              <FaCheckCircle className="text-accent text-[10px] shrink-0" />
              <span className="font-tertiary uppercase tracking-[2px] text-[10px]">
                {item}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
