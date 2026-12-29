import { useEffect, useRef } from 'react';

/**
 * Adds .in-view class to matching children when they enter the viewport.
 * Includes an immediate viewport check on mount and a safety timer so lazy-loaded
 * or fast-scrolled sections never stay stuck hidden at opacity: 0.
 */
export function useReveal<T extends HTMLElement>(
  selector = '.reveal, .reveal-left, .reveal-right, .reveal-scale',
  threshold = 0.02
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const targets = Array.from(el.querySelectorAll<HTMLElement>(selector));
    if (targets.length === 0) return;

    const revealTarget = (t: HTMLElement) => {
      t.classList.add('in-view');
    };

    // Immediately reveal elements already within or near the viewport
    const vh = window.innerHeight || document.documentElement.clientHeight;
    targets.forEach((t) => {
      const rect = t.getBoundingClientRect();
      if (rect.top <= vh + 120) {
        revealTarget(t);
      }
    });

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealTarget(entry.target as HTMLElement);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin: '120px 0px 120px 0px' }
    );

    targets.forEach((t) => {
      if (!t.classList.contains('in-view')) obs.observe(t);
    });

    // Fallback safety timer in case an observer misses a dynamically mounted element
    const timer = window.setTimeout(() => {
      targets.forEach(revealTarget);
    }, 900);

    return () => {
      obs.disconnect();
      window.clearTimeout(timer);
    };
  }, [selector, threshold]);

  return ref;
}
