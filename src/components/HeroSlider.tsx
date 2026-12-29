import { useState, useRef, useEffect, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import { sliderData } from '../data';
import hotelVideo from '../assets/5124578_Beach_Beds_3840x2160.mp4';
import { EffectFade, Autoplay } from 'swiper/modules';
import { useNavigate } from 'react-router-dom';
import {
  FaChevronLeft, FaChevronRight, FaStar, FaArrowDown,
  FaPlay, FaPause, FaVolumeMute, FaVolumeUp, FaFilm, FaImages,
} from 'react-icons/fa';
import 'swiper/css';
import 'swiper/css/effect-fade';

const SLIDE_DURATION = 5500; // ms — must match Swiper autoplay delay

/**
 * Modern editorial hero section with ambient Cinema Video & Photo Slider modes.
 */
export default function HeroSlider() {
  const navigate  = useNavigate();
  const swiperRef = useRef<SwiperType | null>(null);
  const videoRef  = useRef<HTMLVideoElement | null>(null);
  const [heroMode, setHeroMode] = useState<'video' | 'slides'>('video');
  const [playing,  setPlaying]  = useState(true);
  const [muted,    setMuted]    = useState(true);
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
    setTimeout(() => setAnimate(true), 30);
    resetProgress();
  };

  const goTo = (i: number) => {
    setHeroMode('slides');
    setTimeout(() => swiperRef.current?.slideToLoop(i), 20);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !muted;
    setMuted(!muted);
  };

  const activeSlide = sliderData[active] ?? sliderData[0];

  return (
    <section
      aria-label="Hero showcase"
      className="relative min-h-[600px] h-[82vh] max-h-[880px] overflow-hidden bg-[#0f0c09]"
    >
      {/* ── Mode 1: Cinematic Ambient Video Hero ─────────────────────────── */}
      {heroMode === 'video' ? (
        <div className="relative h-full w-full overflow-hidden">
          <video
            ref={videoRef}
            src={hotelVideo}
            poster={sliderData[0].bg}
            autoPlay
            loop
            muted={muted}
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="absolute inset-0 w-full h-full object-cover scale-[1.02]"
          />
          {/* Multi-layer cinematic vignette */}
          <div className="absolute inset-0 hero-overlay" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-black/15" />

          {/* Content panel */}
          <div className="absolute inset-0 z-20 flex items-center pb-14 lg:pb-16">
            <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-20">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="flex gap-0.5">
                    {[1,2,3,4].map(s => <FaStar key={s} className="text-accent text-[10px]" />)}
                  </div>
                  <span className="font-tertiary tracking-[5px] text-[10px] uppercase text-accent/90">
                    Bloom Addis Hotel · Addis Ababa
                  </span>
                </div>
                <div className="w-12 h-[2px] bg-accent mb-5" />
                <h1 className="text-fluid-hero font-primary uppercase tracking-[1px] leading-[1.08] text-white mb-5">
                  {activeSlide.title}
                </h1>
                <p className="font-tertiary text-white/75 text-sm sm:text-[15px] leading-relaxed tracking-wide mb-8 max-w-xl">
                  {activeSlide.description}
                </p>
                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    className="btn btn-lg btn-primary min-w-[180px] flex-none"
                    onClick={() => navigate('/rooms')}
                  >
                    {activeSlide.btnNext}
                  </button>
                  <button
                    type="button"
                    className="font-tertiary uppercase tracking-[3px] text-[11px] text-white/75
                      hover:text-accent transition-colors duration-200 flex items-center gap-2
                      border border-white/25 hover:border-accent/60 bg-black/20 px-6 py-[18px] flex-none"
                    onClick={() => navigate('/contact')}
                  >
                    Contact Us
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Mode 2: Editorial Photo Carousel ─────────────────────────────── */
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
              <img
                src={bg}
                alt={title}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding={index === 0 ? 'sync' : 'async'}
                fetchPriority={index === 0 ? 'high' : 'low'}
                className="absolute inset-0 w-full h-full object-cover"
                style={{ zIndex: 0 }}
              />
              <div className="absolute inset-0 hero-overlay" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />

              <div className="absolute inset-0 z-20 flex items-center pb-14 lg:pb-16">
                <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-20">
                  <div className="max-w-2xl">
                    <div
                      className={`flex items-center gap-2 mb-5 transition-all duration-700
                        ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                      style={{ transitionDelay: '0ms' }}
                    >
                      <div className="flex gap-0.5">
                        {[1,2,3,4].map(s => <FaStar key={s} className="text-accent text-[10px]" />)}
                      </div>
                      <span className="font-tertiary tracking-[5px] text-[10px] uppercase text-accent/90">
                        Bloom Addis Hotel · Addis Ababa
                      </span>
                    </div>
                    <div
                      className={`w-12 h-[2px] bg-accent mb-5 transition-all duration-700
                        ${animate ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'}`}
                      style={{ transformOrigin: 'left', transitionDelay: '80ms' }}
                    />
                    <h1
                      className={`text-fluid-hero font-primary uppercase tracking-[1px] leading-[1.08]
                        text-white mb-5 transition-all duration-700
                        ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                      style={{ transitionDelay: '150ms' }}
                    >
                      {title}
                    </h1>
                    <p
                      className={`font-tertiary text-white/75 text-sm sm:text-[15px] leading-relaxed
                        tracking-wide mb-8 max-w-xl transition-all duration-700
                        ${animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                      style={{ transitionDelay: '250ms' }}
                    >
                      {description}
                    </p>
                    <div
                      className={`flex flex-wrap items-center gap-3.5 transition-all duration-700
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
                        className="font-tertiary uppercase tracking-[3px] text-[11px] text-white/75
                          hover:text-accent transition-colors duration-200 flex items-center gap-2
                          border border-white/25 hover:border-accent/60 bg-black/20 px-6 py-[18px] flex-none"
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
      )}

      {/* ── Left edge: vertical progress bar (slides mode) ──────────────── */}
      {heroMode === 'slides' && (
        <div className="absolute left-0 top-0 bottom-0 z-30 w-[3px] bg-white/10">
          <div
            className="w-full bg-accent transition-none origin-top"
            style={{ height: `${progress}%` }}
          />
        </div>
      )}

      {/* ── Right edge: numbered slide tabs ────────────────────────────── */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col gap-0">
        {sliderData.map((slide, i) => (
          <button
            key={slide.id}
            onClick={() => goTo(i)}
            aria-label={`Go to slide ${i + 1}: ${slide.title}`}
            className={`group relative w-12 h-12 flex items-center justify-center
              font-tertiary text-xs tracking-[2px] transition-all duration-300
              ${heroMode === 'slides' && active === i
                ? 'bg-accent text-white'
                : 'bg-black/35 text-white/45 hover:bg-black/60 hover:text-white/80'
              }`}
          >
            {String(i + 1).padStart(2, '0')}
          </button>
        ))}
      </div>

      {/* ── Bottom-right control cluster: Video/Photos switcher + arrows/playback ── */}
      <div className="absolute bottom-14 lg:bottom-16 right-4 sm:right-6 lg:right-20 z-30 flex items-center gap-2">
        {/* Video / Photos switcher */}
        <div className="flex border border-white/20 bg-black/45 backdrop-blur-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setHeroMode('video')}
            aria-label="Hero cinema video background"
            className={`flex items-center gap-1.5 px-3 py-2.5 text-[10px] font-tertiary uppercase tracking-[2px] transition-colors ${
              heroMode === 'video' ? 'bg-accent text-white' : 'text-white/65 hover:text-white'
            }`}
          >
            <FaFilm className="text-[10px]" /> Video
          </button>
          <button
            type="button"
            onClick={() => setHeroMode('slides')}
            aria-label="Hero photo slider background"
            className={`flex items-center gap-1.5 px-3 py-2.5 text-[10px] font-tertiary uppercase tracking-[2px] transition-colors ${
              heroMode === 'slides' ? 'bg-accent text-white' : 'text-white/65 hover:text-white'
            }`}
          >
            <FaImages className="text-[10px]" /> Photos
          </button>
        </div>

        {/* Video playback controls OR Slide arrows */}
        {heroMode === 'video' ? (
          <div className="flex">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause hero video' : 'Play hero video'}
              className="w-10 h-10 flex items-center justify-center border border-white/20 bg-black/45 text-white/75 hover:bg-accent hover:border-accent hover:text-white transition-all"
            >
              {playing ? <FaPause className="text-[10px]" /> : <FaPlay className="text-[10px]" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute hero video' : 'Mute hero video'}
              className="w-10 h-10 flex items-center justify-center border border-white/20 border-l-0 bg-black/45 text-white/75 hover:bg-accent hover:border-accent hover:text-white transition-all"
            >
              {muted ? <FaVolumeMute className="text-xs" /> : <FaVolumeUp className="text-xs" />}
            </button>
          </div>
        ) : (
          <div className="flex">
            <button
              type="button"
              onClick={() => swiperRef.current?.slidePrev()}
              aria-label="Previous slide"
              className="w-10 h-10 flex items-center justify-center border border-white/20 bg-black/45 text-white/70 hover:bg-accent hover:border-accent hover:text-white transition-all"
            >
              <FaChevronLeft className="text-xs" />
            </button>
            <button
              type="button"
              onClick={() => swiperRef.current?.slideNext()}
              aria-label="Next slide"
              className="w-10 h-10 flex items-center justify-center border border-white/20 border-l-0 bg-black/45 text-white/70 hover:bg-accent hover:border-accent hover:text-white transition-all"
            >
              <FaChevronRight className="text-xs" />
            </button>
          </div>
        )}
      </div>

      {/* ── Slide dots (when in slides mode) ────────────────────────────── */}
      {heroMode === 'slides' && (
        <div className="absolute bottom-14 lg:bottom-16 left-1/2 -translate-x-1/2 z-30 hidden sm:flex items-center gap-2">
          {sliderData.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`transition-all duration-400 rounded-full ${
                active === i ? 'w-7 h-[5px] bg-accent rounded-sm' : 'w-[5px] h-[5px] bg-white/35 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      )}

      {/* ── Bottom-left indicator ──────────────────────────────────────── */}
      <div className="absolute bottom-14 lg:bottom-16 left-6 lg:left-8 z-30
        font-tertiary text-white/50 text-[10px] tracking-[4px] uppercase hidden sm:block">
        {heroMode === 'video' ? (
          <span className="flex items-center gap-2 text-accent">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            Cinema Reel
          </span>
        ) : (
          <>
            <span className="text-accent text-sm font-medium">{String(active + 1).padStart(2, '0')}</span>
            <span className="mx-1">/</span>
            {String(sliderData.length).padStart(2, '0')}
          </>
        )}
      </div>

      {/* ── Scroll-down cue (kept safely above BookForm) ───────────────── */}
      <div className="absolute bottom-14 lg:bottom-16 left-1/2 -translate-x-1/2 z-30
        hidden md:flex flex-col items-center gap-1 pointer-events-none">
        {heroMode === 'video' && (
          <>
            <div className="w-[1px] h-7 overflow-hidden bg-white/20">
              <div className="w-full h-1/2 bg-accent/80 animate-[scrollLine_1.8s_ease-in-out_infinite]" />
            </div>
            <FaArrowDown className="text-white/40 text-[8px] animate-bounce" />
          </>
        )}
      </div>
    </section>
  );
}
