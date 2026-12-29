import { useState, useRef, useEffect, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import { sliderData } from '../data';
import hotelVideo from '../assets/5124578_Beach_Beds_3840x2160.mp4';
import { EffectFade, Autoplay } from 'swiper/modules';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaChevronLeft, FaChevronRight, FaStar,
  FaPlay, FaPause, FaVolumeMute, FaVolumeUp,
  FaFilm, FaImages, FaArrowRight,
} from 'react-icons/fa';
import 'swiper/css';
import 'swiper/css/effect-fade';

const SLIDE_DURATION = 5500;

/**
 * Quiet-luxury editorial Hero section.
 * Shows the high-res Photo Slider immediately on initial load while preloading
 * the ambient hero video in the background, then smoothly crossfades into Video
 * playback once buffered (unless the visitor manually locks Photo mode).
 */
export default function HeroSlider() {
  const navigate        = useNavigate();
  const swiperRef       = useRef<SwiperType | null>(null);
  const videoRef        = useRef<HTMLVideoElement | null>(null);
  const manualPhotoRef  = useRef(false);

  // Start immediately with instant crisp Photos, then auto-transition once video finishes buffering
  const [heroMode,   setHeroMode]   = useState<'video' | 'slides'>('slides');
  const [videoReady, setVideoReady] = useState(false);
  const [playing,    setPlaying]    = useState(false);
  const [muted,      setMuted]      = useState(true);
  const [active,     setActive]     = useState(0);
  const [progress,   setProgress]   = useState(0);
  const [animate,    setAnimate]    = useState(true);

  const rafRef  = useRef<number | null>(null);
  const startTs = useRef<number>(Date.now());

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
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [resetProgress]);

  // Play or pause background video whenever heroMode or videoReady changes
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (heroMode === 'video' && videoReady) {
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else if (heroMode === 'slides') {
      v.pause();
      setPlaying(false);
    }
  }, [heroMode, videoReady]);

  const handleVideoReady = () => {
    setVideoReady(true);
    if (!manualPhotoRef.current) {
      setHeroMode('video');
    }
  };

  const handleSlideChange = (sw: SwiperType) => {
    setActive(sw.realIndex);
    setAnimate(false);
    setTimeout(() => setAnimate(true), 30);
    resetProgress();
  };

  const selectSlide = (i: number) => {
    manualPhotoRef.current = true;
    setHeroMode('slides');
    setActive(i);
    setTimeout(() => swiperRef.current?.slideToLoop(i), 30);
  };

  const choosePhotoMode = () => {
    manualPhotoRef.current = true;
    setHeroMode('slides');
  };

  const chooseVideoMode = () => {
    manualPhotoRef.current = false;
    setHeroMode('video');
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => {});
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
  const showVideoLayer = heroMode === 'video' && videoReady;

  return (
    <section
      aria-label="Bloom Addis Hotel showcase"
      className="relative flex flex-col justify-between min-h-[540px] sm:min-h-[600px] lg:min-h-[680px] lg:h-[84vh] lg:max-h-[840px] overflow-hidden bg-[#0f0c09]"
    >
      {/* ── Background Media Layer ───────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Layer A: Instant Photo Carousel (always ready on first paint & fallback while video loads) */}
        <Swiper
          modules={[EffectFade, Autoplay]}
          effect="fade"
          fadeEffect={{ crossFade: true }}
          loop
          initialSlide={active}
          autoplay={{ delay: SLIDE_DURATION, disableOnInteraction: false }}
          speed={1200}
          onSwiper={sw => { swiperRef.current = sw; }}
          onSlideChange={handleSlideChange}
          className="!h-full !w-full"
        >
          {sliderData.map(({ id, title, bg }, index) => (
            <SwiperSlide key={id} className="relative h-full w-full overflow-hidden">
              <img
                src={bg}
                alt={title}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding={index === 0 ? 'sync' : 'async'}
                fetchPriority={index === 0 ? 'high' : 'low'}
                className="w-full h-full object-cover scale-[1.04] brightness-[0.78] transition-transform duration-[7000ms] ease-out"
              />
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Layer B: Preloaded Video (smoothly fades over photos once buffered and ready) */}
        <video
          ref={videoRef}
          src={hotelVideo}
          poster={sliderData[0].bg}
          loop
          muted={muted}
          playsInline
          preload="auto"
          onCanPlayThrough={handleVideoReady}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className={`absolute inset-0 w-full h-full object-cover scale-[1.02] brightness-[0.78] transition-opacity duration-1000 pointer-events-none ${
            showVideoLayer ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* ── Balanced Atmospheric Vignettes ──────────────────────────────── */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at center, rgba(12,9,6,0.38) 0%, rgba(12,9,6,0.72) 100%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-10" />
      <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0f0c09]/90 via-[#0f0c09]/40 to-transparent pointer-events-none z-10" />

      {/* ── Top edge progress hairline (Slides mode) ────────────────────── */}
      {!showVideoLayer && (
        <div className="absolute left-0 top-0 right-0 z-30 h-[2px] bg-white/10 pointer-events-none">
          <div
            className="h-full bg-accent transition-none origin-left"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* ── Centered Editorial Showcase ─────────────────────────────────── */}
      <div className="relative z-20 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-4 sm:pb-6 flex items-center justify-center text-center">
        <div className="w-full max-w-3xl">

          {/* 4-Star & Location Crest */}
          <div
            className={`inline-flex items-center justify-center gap-2 sm:gap-3 mb-3.5 sm:mb-5 transition-all duration-700 ${
              showVideoLayer || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <span className="hidden sm:block w-8 h-px bg-accent/60" />
            <div className="flex items-center gap-1 text-accent text-[9px] sm:text-[10px]">
              {[1, 2, 3, 4].map(s => <FaStar key={s} />)}
            </div>
            <span className="font-tertiary tracking-[3px] sm:tracking-[4px] text-[9px] sm:text-[11px] uppercase text-white/90">
              Bloom Addis · Bole Road
            </span>
            <span className="hidden sm:block w-8 h-px bg-accent/60" />
          </div>

          {/* Monumental Display Headline */}
          <h1
            className={`font-primary text-[32px] sm:text-5xl lg:text-[64px] leading-[1.08] tracking-[-0.01em] text-white mb-3.5 sm:mb-5 drop-shadow-sm transition-all duration-700 ${
              showVideoLayer || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
            style={{ transitionDelay: '90ms' }}
          >
            {activeSlide.title}
          </h1>

          {/* Concise Editorial Subtitle */}
          <p
            className={`font-secondary text-white/85 text-[13px] sm:text-base lg:text-[17px] leading-relaxed mb-6 sm:mb-8 max-w-xl sm:max-w-2xl mx-auto transition-all duration-700 ${
              showVideoLayer || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
            style={{ transitionDelay: '160ms' }}
          >
            {activeSlide.description}
          </p>

          {/* Clean Dual CTA Row */}
          <div
            className={`flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 transition-all duration-700 ${
              showVideoLayer || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
            style={{ transitionDelay: '230ms' }}
          >
            <button
              type="button"
              onClick={() => navigate('/rooms')}
              className="group inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2px] sm:tracking-[2.5px] text-[10px] sm:text-[11px] px-5 sm:px-8 py-3 sm:py-4 rounded-full shadow-2xl shadow-black/40 transition-all duration-300"
            >
              <span>{activeSlide.btnNext}</span>
              <FaArrowRight className="text-[9px] sm:text-[10px] group-hover:translate-x-1 transition-transform" />
            </button>

            <Link
              to="/contact"
              className="inline-flex items-center justify-center bg-white/10 hover:bg-white hover:text-primary backdrop-blur-md border border-white/30 text-white font-tertiary uppercase tracking-[2px] sm:tracking-[2.5px] text-[10px] sm:text-[11px] px-5 sm:px-7 py-3 sm:py-4 rounded-full transition-all duration-300"
            >
              Concierge
            </Link>
          </div>

          {/* Subtle Metadata Strip */}
          <p className="hidden sm:block mt-8 font-tertiary uppercase tracking-[3px] text-[10px] text-white/55">
            80 Luxury Suites · Rooftop Dining · Bloom Wellness Spa · 8 Min from Airport
          </p>
        </div>
      </div>

      {/* ── Sleek Single-Row Bottom Bar (Sits cleanly above BookForm) ────── */}
      <div className="hero-dock relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-5 lg:pb-14">
        <div className="flex items-center justify-between gap-2">

          {/* Left: Compact Scene Selectors + Video Ready Cue */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 sm:gap-1 bg-black/45 backdrop-blur-md border border-white/15 rounded-full p-0.5 sm:p-1">
              {sliderData.map((slide, idx) => {
                const isSelected = !showVideoLayer && active === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => selectSlide(idx)}
                    aria-label={`View scene ${idx + 1}: ${slide.title}`}
                    className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-full font-tertiary text-[9px] sm:text-[10px] tracking-[1.5px] sm:tracking-[2px] transition-colors ${
                      isSelected
                        ? 'bg-accent text-white'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            {!videoReady && (
              <span className="hidden md:inline-flex items-center gap-1.5 bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-3 py-1.5 font-tertiary uppercase tracking-[2px] text-[9px] text-white/60">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                Preparing Video…
              </span>
            )}
          </div>

          {/* Right: Photos / Video Switcher + Playback / Arrows */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex items-center bg-black/45 backdrop-blur-md border border-white/15 rounded-full p-0.5 sm:p-1">
              <button
                type="button"
                onClick={choosePhotoMode}
                aria-label="Hero photo slider background"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] font-tertiary uppercase tracking-[1.5px] sm:tracking-[2px] transition-colors ${
                  heroMode === 'slides' ? 'bg-accent text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <FaImages className="text-[9px] sm:text-[10px]" />
                <span>Photos</span>
              </button>
              <button
                type="button"
                onClick={chooseVideoMode}
                aria-label="Hero cinema video background"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] font-tertiary uppercase tracking-[1.5px] sm:tracking-[2px] transition-colors ${
                  heroMode === 'video' ? 'bg-accent text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <FaFilm className="text-[9px] sm:text-[10px]" />
                <span>{videoReady ? 'Video' : 'Video'}</span>
              </button>
            </div>

            {showVideoLayer ? (
              <div className="flex items-center bg-black/45 backdrop-blur-md border border-white/15 rounded-full p-0.5 sm:p-1 gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause hero video' : 'Play hero video'}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  {playing ? <FaPause className="text-[9px] sm:text-[10px]" /> : <FaPlay className="text-[9px] sm:text-[10px]" />}
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute hero video' : 'Mute hero video'}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  {muted ? <FaVolumeMute className="text-[11px] sm:text-xs" /> : <FaVolumeUp className="text-[11px] sm:text-xs" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center bg-black/45 backdrop-blur-md border border-white/15 rounded-full p-0.5 sm:p-1 gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slidePrev()}
                  aria-label="Previous slide"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  <FaChevronLeft className="text-[9px] sm:text-[10px]" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slideNext()}
                  aria-label="Next slide"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  <FaChevronRight className="text-[9px] sm:text-[10px]" />
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
