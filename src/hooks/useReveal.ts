import { useEffect, useRef } from 'react';

/**
 * Adds .in-view class to matching children when they enter the viewport.
 * Usage: const ref = useReveal(); <section ref={ref}>
 *
 * @param selector  CSS selector for animatable children (default: '.reveal, .reveal-left, .reveal-right, .reveal-scale')
 * @param threshold IntersectionObserver threshold (default: 0.12)
 */
export function useReveal<T extends HTMLElement>(
  selector = '.reveal, .reveal-left, .reveal-right, .reveal-scale',
  threshold = 0.12
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const targets = Array.from(el.querySelectorAll<HTMLElement>(selector));
    if (targets.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            obs.unobserve(entry.target); // fire once
          }
        });
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach((t) => obs.observe(t));
    return () => obs.disconnect();
  }, [selector, threshold]);

  return ref;
}
