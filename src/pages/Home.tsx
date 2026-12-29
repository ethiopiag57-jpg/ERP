import { lazy, Suspense } from 'react';
import {
  BookForm, HeroSlider, ScrollToTop, StatsStrip,
} from '../components';

// ── Above-the-fold: loaded immediately ────────────────────────────────────────
import About from '../components/About';

// ── Below-the-fold: lazy chunks (only downloaded when page scrolls) ───────────
const Rooms             = lazy(() => import('../components/Rooms'));
const RecommendedRooms  = lazy(() => import('../components/RecommendedRooms'));
const ExperienceSection = lazy(() => import('../components/ExperienceSection'));
const SpecialOffers     = lazy(() => import('../components/SpecialOffers'));
const Gallery           = lazy(() => import('../components/Gallery'));
const WhyChooseUs       = lazy(() => import('../components/WhyChooseUs'));
const PressAwards       = lazy(() => import('../components/PressAwards'));
const LocationSection   = lazy(() => import('../components/LocationSection'));
const Testimonials      = lazy(() => import('../components/Testimonials'));
const ReviewsSection    = lazy(() => import('../components/ReviewsSection'));
const FAQSection        = lazy(() => import('../components/FAQSection'));
const Newsletter        = lazy(() => import('../components/Newsletter'));

// ── Minimal inline fallback — compact to prevent layout jumps ─────────────────
function SectionFallback() {
  return (
    <div className="py-12 flex items-center justify-center">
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
 * Home page — cohesive, streamlined luxury hotel landing architecture.
 */
export default function Home() {
  return (
    <div className="bg-white">
      <ScrollToTop />

      {/* 1 — Hero showcase */}
      <HeroSlider />

      {/* 2 — Floating booking dock */}
      <div className="relative z-30 bg-[#0f0c09] py-4 lg:py-0">
        <div className="lg:-mt-[34px]">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <BookForm />
          </div>
        </div>
      </div>

      {/* 3 — Stats strip */}
      <StatsStrip />

      {/* 4 — About the hotel */}
      <About />

      {/* 5 — Signature Rooms & Suites */}
      <Suspense fallback={<SectionFallback />}>
        <Rooms />
      </Suspense>

      {/* 6 — Curated Top Picks (renders only when configured) */}
      <Suspense fallback={null}>
        <RecommendedRooms title="Top Picks for Your Stay" limit={3} />
      </Suspense>

      {/* 7 — Interactive Experiences & Virtual Tour */}
      <Suspense fallback={<SectionFallback />}>
        <ExperienceSection />
      </Suspense>

      {/* 8 — Special Offers */}
      <Suspense fallback={<SectionFallback />}>
        <SpecialOffers />
      </Suspense>

      {/* 9 — Architectural Gallery */}
      <Suspense fallback={<SectionFallback />}>
        <Gallery />
      </Suspense>

      {/* 10 — Why Choose Bloom Addis */}
      <Suspense fallback={<SectionFallback />}>
        <WhyChooseUs />
      </Suspense>

      {/* 11 — Press & Awards */}
      <Suspense fallback={<SectionFallback />}>
        <PressAwards />
      </Suspense>

      {/* 12 — Location & Nearby Landmarks */}
      <Suspense fallback={<SectionFallback />}>
        <LocationSection />
      </Suspense>

      {/* 13 — Guest Testimonials */}
      <Suspense fallback={<SectionFallback />}>
        <Testimonials />
      </Suspense>

      {/* 14 — Verified Guest Reviews (renders when DB reviews exist) */}
      <Suspense fallback={null}>
        <ReviewsSection />
      </Suspense>

      {/* 15 — FAQ */}
      <Suspense fallback={<SectionFallback />}>
        <FAQSection />
      </Suspense>

      {/* 16 — Newsletter */}
      <Suspense fallback={<SectionFallback />}>
        <Newsletter />
      </Suspense>
    </div>
  );
}
