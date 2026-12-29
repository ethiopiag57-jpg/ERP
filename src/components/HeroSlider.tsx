import { useState, useRef, useEffect, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import { sliderData } from '../data';
import { EffectFade, Autoplay } from 'swiper/modules';
import { useNavigate } from 'react-router-dom';
import { FaChevronLeft, FaChevronRight, FaStar, FaArrowDown } from 'react-icons/fa';
import 'swiper/css';
import 'swiper/css/effect-fade';

const SLIDE_DURATION = 5500; // ms — must match Swiper autoplay delay

/**
 * Modern editorial hero carousel.
 *
 * Layout:
 *  - Left-aligned content panel (not centered) for editorial look
 *  - Animated per-slide staggered text entrance
 *  - Vertical progress bar (left edge) counts down until next slide
 *  - Numbered slide tabs (right edge) act as navigation
 *  - Prev/Next arrows (bottom-right cluster)
 *  - Dot indicators + slide counter
 *  - Scroll-down cue at bottom-center
 */
export default function HeroSlider() {
  const navigate  = useNavigate();
  const swiperRef = useRef<SwiperType | null>(null);
  const [active, setActive]     = useState(0);
  const [progress, setProgress] = useState(0);     // 0–100 for progress bar
  const [animate, setAnimate]   = useState(true);  // re-triggers text animation on slide change
  const rafRef  = useRef<number | null>(null);
  const startTs = useRef<number>(Date.now());

  // Tick the progress bar
  const tick = useCallback(() => {
    const elapsed = Date.now() - startTs.current;
    const pct = Math.min((elapsed / SLIDE_DURATION) * 100, 100);
    setProgress(pct);
    if (pct < 100) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, []);

  const resetProgress = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startTs.current = Date.now();
    setProgress(0);
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    resetProgress();
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [resetProgress]);

  const handleSlideChange = (sw: SwiperType) => {
    setActive(sw.realIndex);
    setAnimate(false);
    // Brief timeout so React re-mounts animated elements
    setTimeout(() => setAnimate(true), 30);
    resetProgress();
  };

  const goTo = (i: number) => {
    swiperRef.current?.slideToLoop(i);
  };

  return (
    <section
      aria-label="Hero slider"
      className="relative h-[600px] lg:h-[860px] overflow-hidden"
    >
      {/* ── Swiper ──────────────────────────────────────────────────────── */}
      <Swiper
        modules={[EffectFade, Autoplay]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        loop
        autoplay={{ delay: SLIDE_DURATION, disableOnInteraction: false }}
        speed={1000}
        onSwiper={sw => { swiperRef.current = sw; }}
        onSlideChange={handleSlideChange}
        className="h-full w-full"
      >
        {sliderData.map(({ id, title, description, bg, btnNext }, index) => (
          <SwiperSlide key={id} className="relative h-full w-full overflow-hidden">
            {/* Background */}
            <img
              src={bg}
              alt={title}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding={index === 0 ? 'sync' : 'async'}
              fetchPriority={index === 0 ? 'high' : 'low'}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ zIndex: 0 }}
            />

            {/* Multi-layer cinematic overlay */}
            <div className="absolute inset-0 hero-overlay" />
            {/* Extra left-side vignette to frame the content panel */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />

            {/* ── Content panel — left-aligned ── */}
            <div className="absolute inset-0 z-20 flex items-center">
              <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-20">
                <div className="max-w-2xl">

                  {/* Star badge */}
                  <div
                    className={`flex items-center gap-2 mb-6 transition-all duration-700
                      ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                    style={{ transitionDelay: '0ms' }}
                  >
                    <div className="flex gap-0.5">
                      {[1,2,3,4].map(s => (
                        <FaStar key={s} className="text-accent text-[10px]" />
                      ))}
                    </div>
                    <span className="font-tertiary tracking-[5px] text-[10px] uppercase text-accent/90">
                      Bloom Addis Hotel · Addis Ababa
                    </span>
                  </div>

                  {/* Thin accent rule above title */}
                  <div
                    className={`w-12 h-[2px] bg-accent mb-6 transition-all duration-700
                      ${animate ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'}`}
                    style={{ transformOrigin: 'left', transitionDelay: '80ms' }}
                  />

                  {/* Title */}
                  <h1
                    className={`text-fluid-hero font-primary uppercase tracking-[1px] leading-[1.1]
                      text-white mb-6 transition-all duration-700
                      ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                    style={{ transitionDelay: '150ms' }}
                  >
                    {title}
                  </h1>

                  {/* Description */}
                  <p
                    className={`font-tertiary text-white/65 text-sm sm:text-[15px] leading-relaxed
                      tracking-wide mb-10 max-w-xl transition-all duration-700
                      ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                    style={{ transitionDelay: '250ms' }}
                  >
                    {description}
                  </p>

                  {/* CTAs */}
                  <div
                    className={`flex flex-wrap items-center gap-4 transition-all duration-700
                      ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                    style={{ transitionDelay: '350ms' }}
                  >
                    <button
                      type="button"
                      className="btn btn-lg btn-primary min-w-[180px] flex-none"
                      onClick={() => navigate('/rooms')}
                    >
                      {btnNext}
                    </button>
                    <button
                      type="button"
                      className="font-tertiary uppercase tracking-[3px] text-[11px] text-white/60
                        hover:text-accent transition-colors duration-200 flex items-center gap-2
                        border border-white/20 hover:border-accent/60 px-6 py-[18px] flex-none"
                      onClick={() => navigate('/contact')}
                    >
                      Contact Us
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* ── Left edge: vertical progress bar ───────────────────────────── */}
      <div className="absolute left-0 top-0 bottom-0 z-30 w-[3px] bg-white/10">
        <div
          className="w-full bg-accent transition-none origin-top"
          style={{ height: `${progress}%` }}
        />
      </div>

      {/* ── Right edge: numbered slide tabs ────────────────────────────── */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col gap-0">
        {sliderData.map((slide, i) => (
          <button
            key={slide.id}
            onClick={() => goTo(i)}
            aria-label={`Go to slide ${i + 1}: ${slide.title}`}
            className={`group relative w-14 h-14 flex items-center justify-center
              font-tertiary text-xs tracking-[2px] transition-all duration-300
              ${active === i
                ? 'bg-accent text-white'
                : 'bg-black/30 text-white/40 hover:bg-black/50 hover:text-white/70'
              }`}
          >
            {String(i + 1).padStart(2, '0')}
          </button>
        ))}
      </div>

      {/* ── Prev / Next arrows — bottom-right cluster ──────────────────── */}
      <div className="absolute bottom-8 right-6 lg:right-20 z-30 flex items-center gap-0">
        <button
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label="Previous slide"
          className="w-11 h-11 flex items-center justify-center
            border border-white/20 bg-black/25 text-white/60
            hover:bg-accent hover:border-accent hover:text-white
            transition-all duration-200"
        >
          <FaChevronLeft className="text-xs" />
        </button>
        <button
          onClick={() => swiperRef.current?.slideNext()}
          aria-label="Next slide"
          className="w-11 h-11 flex items-center justify-center
            border border-white/20 bg-black/25 text-white/60
            hover:bg-accent hover:border-accent hover:text-white
            transition-all duration-200 border-l-0"
        >
          <FaChevronRight className="text-xs" />
        </button>
      </div>

      {/* ── Dot indicators — bottom-center ─────────────────────────────── */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
        {sliderData.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={`transition-all duration-400 rounded-full ${
              active === i
                ? 'w-7 h-[5px] bg-accent rounded-sm'
                : 'w-[5px] h-[5px] bg-white/35 hover:bg-white/60'
            }`}
          />
        ))}
      </div>

      {/* ── Slide counter — bottom-left ─────────────────────────────────── */}
      <div className="absolute bottom-8 left-6 lg:left-8 z-30
        font-tertiary text-white/40 text-[10px] tracking-[4px] uppercase">
        <span className="text-accent text-sm font-medium">{String(active + 1).padStart(2, '0')}</span>
        <span className="mx-1">/</span>
        {String(sliderData.length).padStart(2, '0')}
      </div>

      {/* ── Scroll-down cue ─────────────────────────────────────────────── */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30
        hidden sm:flex flex-col items-center gap-2 pointer-events-none">
        {/* animated line */}
        <div className="w-[1px] h-10 overflow-hidden bg-white/15">
          <div className="w-full h-1/2 bg-accent/70 animate-[scrollLine_1.8s_ease-in-out_infinite]" />
        </div>
        <FaArrowDown className="text-white/30 text-[9px] animate-bounce" />
      </div>
    </section>
  );
}
