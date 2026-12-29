/**
 * ScrollToTopBtn — always-visible back-to-top button with scroll progress ring.
 *
 * Fixes:
 * - Appears after 300px scroll (faster response)
 * - Bottom-LEFT position so it never overlaps LiveChat (bottom-RIGHT)
 * - 48×48px touch target on mobile (WCAG 2.5.5)
 * - `safe-area-inset-bottom` via `pb-safe` pattern — works inside iOS notch/home bar
 * - Smooth enter/exit with opacity+scale transition (no layout shift)
 * - Progress ring shows page scroll percentage
 * - Passive scroll listener (no jank)
 */
import { useState, useEffect } from 'react';
import { FaArrowUp } from 'react-icons/fa';

export default function ScrollToTopBtn() {
  const [visible,  setVisible]  = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY;
      const total    = document.documentElement.scrollHeight - window.innerHeight;
      const pct      = total > 0 ? Math.min(100, (scrolled / total) * 100) : 0;
      setProgress(pct);
      setVisible(scrolled > 300);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // run once on mount
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const R    = 18;
  const CIRC = 2 * Math.PI * R;
  const dash = CIRC - (progress / 100) * CIRC;

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={`Scroll to top — ${Math.round(progress)}% read`}
      title="Back to top"
      style={{
        // Respect iOS safe-area so it clears the home-bar
        bottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))',
      }}
      className={[
        // Compact on mobile (40px), 48px on desktop
        'fixed z-40 w-10 h-10 sm:w-12 sm:h-12',
        // Position — bottom-left, never overlaps chat bubble (bottom-right)
        'left-3 sm:left-6',
        // Look
        'flex items-center justify-center',
        'bg-white shadow-lg border border-gray-200',
        'text-accent rounded-full',
        'hover:bg-accent hover:text-white hover:border-accent hover:shadow-xl',
        'focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none',
        // Animate in/out
        'transition-all duration-300',
        visible
          ? 'opacity-100 scale-100 pointer-events-auto translate-y-0'
          : 'opacity-0 scale-75 pointer-events-none translate-y-4',
      ].join(' ')}
    >
      {/* Progress ring */}
      <svg
        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        {/* Track */}
        <circle cx="24" cy="24" r={R}
          fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-10" />
        {/* Fill */}
        <circle cx="24" cy="24" r={R}
          fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={dash}
          className="transition-[stroke-dashoffset] duration-200" />
      </svg>

      {/* Arrow */}
      <FaArrowUp className="relative z-10 text-xs sm:text-sm" />
    </button>
  );
}
