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
  FaFilm, FaImages, FaArrowRight, FaMapMarkerAlt,
  FaSpa, FaUtensils, FaConciergeBell,
} from 'react-icons/fa';
import 'swiper/css';
import 'swiper/css/effect-fade';

const SLIDE_DURATION = 5500;

const HERO_PILLARS = [
  { icon: FaConciergeBell, label: '24/7 Concierge' },
  { icon: FaUtensils,      label: 'Rooftop Dining' },
  { icon: FaSpa,           label: 'Wellness Spa' },
];

/**
 * Flagship editorial hero section with Cinema Video & Photo Slider modes,
 * non-overlapping flex layout, and floating glass concierge showcase.
 */
export default function HeroSlider() {
  const navigate  = useNavigate();
  const swiperRef = useRef<SwiperType | null>(null);
  const videoRef  = useRef<HTMLVideoElement | null>(null);

  const [heroMode, setHeroMode] = useState<'video' | 'slides'>('video');
  const [playing,  setPlaying]  = useState(true);
  const [muted,    setMuted]    = useState(true);
  const [active,   setActive]   = useState(0);
  const [progress, setProgress] = useState(0);
  const [animate,  setAnimate]  = useState(true);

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

  const handleSlideChange = (sw: SwiperType) => {
    setActive(sw.realIndex);
    setAnimate(false);
    setTimeout(() => setAnimate(true), 30);
    resetProgress();
  };

  const selectSlide = (i: number) => {
    setHeroMode('slides');
    setActive(i);
    setTimeout(() => swiperRef.current?.slideToLoop(i), 30);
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
      aria-label="Bloom Addis Hotel showcase"
      className="relative flex flex-col justify-between min-h-[600px] lg:min-h-[680px] lg:h-[86vh] lg:max-h-[860px] overflow-hidden bg-[#0f0c09]"
    >
      {/* ── Background Media Layer (Pinned absolute behind everything) ──── */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {heroMode === 'video' ? (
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
            className="w-full h-full object-cover scale-[1.03] brightness-[0.8]"
          />
        ) : (
          <Swiper
            modules={[EffectFade, Autoplay]}
            effect="fade"
            fadeEffect={{ crossFade: true }}
            loop
            initialSlide={active}
            autoplay={{ delay: SLIDE_DURATION, disableOnInteraction: false }}
            speed={1100}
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
                  className="w-full h-full object-cover scale-[1.04] brightness-[0.8] transition-transform duration-[6000ms] ease-out"
                />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>

      {/* ── Multi-layer Luxury Editorial Vignettes ──────────────────────── */}
      <div className="absolute inset-0 hero-overlay pointer-events-none z-10" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0c0906]/85 via-[#0c0906]/45 to-[#0c0906]/25 pointer-events-none z-10" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/65 to-transparent pointer-events-none z-10" />

      {/* ── Left edge progress bar (Slides mode) ────────────────────────── */}
      {heroMode === 'slides' && (
        <div className="absolute left-0 top-0 bottom-0 z-30 w-[3px] bg-white/10 pointer-events-none">
          <div
            className="w-full bg-accent transition-none origin-top"
            style={{ height: `${progress}%` }}
          />
        </div>
      )}

      {/* ── Main Foreground Content Grid ────────────────────────────────── */}
      <div className="relative z-20 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-6 flex items-center">
        <div className="w-full grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">

          {/* Left Editorial Column (7 cols on desktop) */}
          <div className="lg:col-span-7 max-w-2xl">
            {/* Location + 4-Star Crest */}
            <div
              className={`inline-flex flex-wrap items-center gap-2.5 bg-black/40 backdrop-blur-md border border-white/15 rounded-full px-3.5 py-1.5 mb-5 transition-all duration-700 ${
                heroMode === 'video' || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              }`}
            >
              <div className="flex items-center gap-0.5 text-accent text-[10px]">
                {[1, 2, 3, 4].map(s => <FaStar key={s} />)}
              </div>
              <span className="w-px h-3 bg-white/20" />
              <span className="flex items-center gap-1.5 font-tertiary tracking-[2.5px] text-[10px] uppercase text-white/90">
                <FaMapMarkerAlt className="text-accent text-[10px]" />
                Bole Road · Addis Ababa
              </span>
            </div>

            {/* Hero Display Title */}
            <h1
              className={`font-primary text-3xl sm:text-5xl lg:text-[52px] xl:text-[58px] leading-[1.08] tracking-[0.3px] text-white mb-4 transition-all duration-700 ${
                heroMode === 'video' || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
              }`}
              style={{ transitionDelay: '100ms' }}
            >
              {activeSlide.title}
            </h1>

            {/* Subtitle */}
            <p
              className={`font-secondary text-white/80 text-sm sm:text-base lg:text-[17px] leading-relaxed mb-7 max-w-xl transition-all duration-700 ${
                heroMode === 'video' || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
              }`}
              style={{ transitionDelay: '180ms' }}
            >
              {activeSlide.description}
            </p>

            {/* Primary & Secondary CTAs */}
            <div
              className={`flex flex-wrap items-center gap-3.5 mb-7 transition-all duration-700 ${
                heroMode === 'video' || animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
              }`}
              style={{ transitionDelay: '260ms' }}
            >
              <button
                type="button"
                onClick={() => navigate('/rooms')}
                className="group inline-flex items-center justify-center gap-2.5 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2.5px] text-[11px] px-7 py-4 rounded-full shadow-xl shadow-black/30 transition-all duration-300"
              >
                <span>{activeSlide.btnNext}</span>
                <FaArrowRight className="text-[10px] group-hover:translate-x-1 transition-transform" />
              </button>

              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 hover:border-accent/70 text-white font-tertiary uppercase tracking-[2.5px] text-[11px] px-6 py-4 rounded-full transition-all duration-300"
              >
                Contact Concierge
              </Link>
            </div>

            {/* Subtle Hospitality Pillars */}
            <div className="hidden sm:flex flex-wrap items-center gap-5 pt-3 border-t border-white/15">
              {HERO_PILLARS.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 text-white/80 text-xs font-secondary">
                  <Icon className="text-accent text-xs" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Floating Architectural Glass Card (Desktop only) */}
          <div className="hidden lg:flex lg:col-span-5 justify-end">
            <div className="w-full max-w-[360px] bg-[#0f0c09]/75 backdrop-blur-xl border border-white/15 rounded-2xl p-6 shadow-2xl text-white">
              {/* Top row: live indicator & rating */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                  <span className="font-tertiary uppercase tracking-[2.5px] text-[10px] text-accent">
                    {heroMode === 'video' ? 'Cinema Reel' : `Scene 0${active + 1}`}
                  </span>
                </div>
                <span className="font-tertiary text-[11px] text-white/80 flex items-center gap-1">
                  <FaStar className="text-accent text-[10px]" /> 4.9 / 5 Guest Score
                </span>
              </div>

              {/* Quick Scene Gallery Preview */}
              <div className="py-4">
                <p className="font-tertiary uppercase tracking-[2px] text-[9px] text-white/55 mb-3">
                  Select Atmosphere
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {sliderData.map((slide, idx) => {
                    const isSelected = heroMode === 'slides' && active === idx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => selectSlide(idx)}
                        aria-label={`View scene ${idx + 1}: ${slide.title}`}
                        className={`group relative h-16 rounded-lg overflow-hidden border transition-all duration-300 ${
                          isSelected
                            ? 'border-accent ring-2 ring-accent/40 scale-[1.03]'
                            : 'border-white/15 opacity-80 hover:opacity-100 hover:border-white/40'
                        }`}
                      >
                        <img
                          src={slide.bg}
                          alt={slide.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <span className="absolute bottom-1 right-1 bg-black/70 text-white font-tertiary text-[9px] px-1.5 py-0.5 rounded">
                          0{idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Direct Quick Links inside Card */}
              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10">
                <Link
                  to="/rooms"
                  className="bg-white/5 hover:bg-accent/20 border border-white/10 hover:border-accent/40 rounded-xl px-3.5 py-2.5 transition-colors"
                >
                  <p className="font-primary text-lg text-accent leading-none">80</p>
                  <p className="font-tertiary uppercase tracking-[1.5px] text-[9px] text-white/70 mt-1">
                    Suites &amp; Rooms
                  </p>
                </Link>
                <Link
                  to="/meetings"
                  className="bg-white/5 hover:bg-accent/20 border border-white/10 hover:border-accent/40 rounded-xl px-3.5 py-2.5 transition-colors"
                >
                  <p className="font-primary text-lg text-accent leading-none">Best Rate</p>
                  <p className="font-tertiary uppercase tracking-[1.5px] text-[9px] text-white/70 mt-1">
                    Direct Guarantee
                  </p>
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ── Bottom Control Dock (Normal flex row — never overlaps CTAs) ── */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 lg:pb-14">
        <div className="flex flex-wrap items-center justify-between gap-3">

          {/* Bottom-left: Mode Status or Slide Dots */}
          <div className="flex items-center gap-3">
            {heroMode === 'video' ? (
              <span className="inline-flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/15 rounded-full px-3.5 py-1.5 font-tertiary text-[10px] tracking-[2.5px] uppercase text-white/85">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                Ambient Film
              </span>
            ) : (
              <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/15 rounded-full px-3.5 py-2">
                {sliderData.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => selectSlide(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`transition-all duration-300 rounded-full ${
                      active === i ? 'w-6 h-1.5 bg-accent' : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Bottom-right: Video / Photos Switcher & Playback/Slide Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-black/50 backdrop-blur-md border border-white/15 rounded-full p-1">
              <button
                type="button"
                onClick={() => setHeroMode('video')}
                aria-label="Hero cinema video background"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-tertiary uppercase tracking-[2px] transition-colors ${
                  heroMode === 'video' ? 'bg-accent text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <FaFilm className="text-[10px]" />
                <span>Video</span>
              </button>
              <button
                type="button"
                onClick={() => setHeroMode('slides')}
                aria-label="Hero photo slider background"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-tertiary uppercase tracking-[2px] transition-colors ${
                  heroMode === 'slides' ? 'bg-accent text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <FaImages className="text-[10px]" />
                <span>Photos</span>
              </button>
            </div>

            {heroMode === 'video' ? (
              <div className="flex items-center bg-black/50 backdrop-blur-md border border-white/15 rounded-full p-1 gap-1">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause hero video' : 'Play hero video'}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  {playing ? <FaPause className="text-[10px]" /> : <FaPlay className="text-[10px]" />}
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute hero video' : 'Mute hero video'}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  {muted ? <FaVolumeMute className="text-xs" /> : <FaVolumeUp className="text-xs" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center bg-black/50 backdrop-blur-md border border-white/15 rounded-full p-1 gap-1">
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slidePrev()}
                  aria-label="Previous slide"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  <FaChevronLeft className="text-[10px]" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slideNext()}
                  aria-label="Next slide"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-accent hover:text-white transition-colors"
                >
                  <FaChevronRight className="text-[10px]" />
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
