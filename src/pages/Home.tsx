import { lazy, Suspense } from 'react';
import {
  BookForm, HeroSlider, ScrollToTop, StatsStrip,
} from '../components';

// ── Above-the-fold: loaded immediately ────────────────────────────────────────
import About           from '../components/About';
import HotelHighlights from '../components/HotelHighlights';

// ── Below-the-fold: lazy chunks (only downloaded when page scrolls) ───────────
const ExperienceSection = lazy(() => import('../components/ExperienceSection'));
const SpecialOffers     = lazy(() => import('../components/SpecialOffers'));
const Rooms             = lazy(() => import('../components/Rooms'));
const RecommendedRooms  = lazy(() => import('../components/RecommendedRooms'));
const Gallery           = lazy(() => import('../components/Gallery'));
const WhyChooseUs       = lazy(() => import('../components/WhyChooseUs'));
const PressAwards       = lazy(() => import('../components/PressAwards'));
const LocationSection   = lazy(() => import('../components/LocationSection'));
const Testimonials      = lazy(() => import('../components/Testimonials'));
const ReviewsSection    = lazy(() => import('../components/ReviewsSection'));
const InstagramFeed     = lazy(() => import('../components/InstagramFeed'));
const FAQSection        = lazy(() => import('../components/FAQSection'));
const Newsletter        = lazy(() => import('../components/Newsletter'));

// ── Minimal inline fallback — no layout shift ─────────────────────────────────
function SectionFallback() {
  return (
    <div className="py-24 flex items-center justify-center">
      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-accent/30 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Home page — full luxury hotel landing experience.
 * Above-the-fold sections (Hero, BookForm, Stats, About, Highlights) are
 * eagerly loaded. Everything below is lazy-loaded in its own chunk.
 *
 * Section order (scroll from top):
 *  1.  Hero Slider
 *  2.  Booking Form
 *  3.  Stats Strip
 *  4.  About
 *  5.  Hotel Highlights
 *  6.  Experience + Video
 *  7.  Special Offers
 *  8.  Rooms Grid
 *  9.  Gallery
 *  10. Why Choose Us
 *  11. Press & Awards
 *  12. Amenities
 *  13. Location
 *  14. Testimonials
 *  15. Guest Reviews
 *  16. Instagram Feed
 *  17. FAQ
 *  18. Newsletter
 */
export default function Home() {
  return (
    <div className="bg-white">
      <ScrollToTop />

      {/* 1 — Hero */}
      <HeroSlider />

      {/* 2 — Booking form: overlaps hero bottom on desktop via negative margin */}
      <div className="relative z-30 bg-[#0f0c09]">
        <div className="lg:-mt-[34px]">
          <div className="container mx-auto max-w-7xl px-4 lg:px-0">
            <BookForm />
          </div>
        </div>
      </div>

      {/* 3 — Stats: seamless continuation of dark band */}
      <StatsStrip />

      {/* 4 — About */}
      <About />

      {/* 5 — Hotel Highlights */}
      <HotelHighlights />

      {/* ── Everything below is lazy ─────────────────────────────── */}

      {/* 6 — Experience */}
      <Suspense fallback={<SectionFallback />}>
        <ExperienceSection />
      </Suspense>

      {/* 7 — Special Offers */}
      <Suspense fallback={<SectionFallback />}>
        <SpecialOffers />
      </Suspense>

      {/* 8 — Rooms */}
      <Suspense fallback={<SectionFallback />}>
        <Rooms />
      </Suspense>

      {/* 8b — Recommended Rooms (only renders if API returns data) */}
      <Suspense fallback={null}>
        <RecommendedRooms title="Top Picks for Your Stay" limit={3} />
      </Suspense>

      {/* 9 — Gallery */}
      <Suspense fallback={<SectionFallback />}>
        <Gallery />
      </Suspense>

      {/* 10 — Why Choose Us */}
      <Suspense fallback={<SectionFallback />}>
        <WhyChooseUs />
      </Suspense>

      {/* 11 — Press & Awards */}
      <Suspense fallback={<SectionFallback />}>
        <PressAwards />
      </Suspense>

      {/* 12 — Location */}
      <Suspense fallback={<SectionFallback />}>
        <LocationSection />
      </Suspense>

      {/* 13 — Testimonials */}
      <Suspense fallback={<SectionFallback />}>
        <Testimonials />
      </Suspense>

      {/* 14 — Guest Reviews */}
      <Suspense fallback={<SectionFallback />}>
        <ReviewsSection />
      </Suspense>

      {/* 15 — Instagram */}
      <Suspense fallback={<SectionFallback />}>
        <InstagramFeed />
      </Suspense>

      {/* 16 — FAQ */}
      <Suspense fallback={<SectionFallback />}>
        <FAQSection />
      </Suspense>

      {/* 17 — Newsletter */}
      <Suspense fallback={<SectionFallback />}>
        <Newsletter />
      </Suspense>
    </div>
  );
}
