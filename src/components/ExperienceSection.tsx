import { Link } from 'react-router-dom';
import { FaArrowRight, FaPlay, FaTimes, FaExpand, FaCompress, FaVolumeMute, FaVolumeUp } from 'react-icons/fa';
import { useState, useEffect, useRef } from 'react';
import images from '../assets';
import hotelVideo from '../assets/5124578_Beach_Beds_3840x2160.mp4';
import { useReveal } from '../hooks/useReveal';

const EXPERIENCES = [
  {
    title: 'Ethiopian Dining',
    subtitle: 'Taste of Africa',
    desc: 'Embark on a culinary journey through Ethiopia\'s legendary flavours — from the bold spices of Doro Wat to the delicate art of a traditional coffee ceremony performed at your table.',
    img: images.Room3ImgLg,
    to: '/restaurant',
    cta: 'Explore Dining',
    tag: 'Restaurant & Bar',
  },
  {
    title: 'Holistic Wellness',
    subtitle: 'Body & Soul',
    desc: 'Surrender to the Bloom Spa — where ancient Ethiopian botanical wisdom meets modern wellness science. From volcanic stone massages to Jacuzzi therapy, every treatment restores balance.',
    img: images.Room5ImgLg,
    to: '/spa',
    cta: 'Discover the Spa',
    tag: 'Bloom Spa',
  },
  {
    title: 'Elite Conferencing',
    subtitle: 'Business Class',
    desc: 'Six world-class meeting venues equipped with 4K conferencing, professional AV, and a dedicated events team. From intimate boardrooms to the Grand Ballroom for 300 delegates.',
    img: images.Room7ImgLg,
    to: '/meetings',
    cta: 'View Venues',
    tag: 'Meetings & Events',
  },
];

export default function ExperienceSection() {
  const [active, setActive]         = useState(0);
  const [showVideo, setShowVideo]   = useState(false);
  const [muted, setMuted]           = useState(true);   // must start muted for browser autoplay
  const [fullscreen, setFullscreen] = useState(false);
  const videoRef  = useRef<HTMLVideoElement>(null);
  const wrapRef   = useRef<HTMLDivElement>(null);
  const ref = useReveal<HTMLElement>();

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = showVideo ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [showVideo]);

  // Close on Escape, sync fullscreen state
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setShowVideo(false); } };
    const onFs  = () => setFullscreen(!!document.fullscreenElement);
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('fullscreenchange', onFs); };
  }, []);

  // Auto-play when modal opens, pause when it closes
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (showVideo) { v.currentTime = 0; v.play().catch(() => {}); }
    else           { v.pause(); }
  }, [showVideo]);

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !muted;
    videoRef.current.muted = next;
    setMuted(next);
  };

  const toggleFullscreen = () => {
    if (!wrapRef.current) return;
    if (!document.fullscreenElement) {
      wrapRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-white overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="reveal flex flex-col lg:flex-row lg:items-end justify-between mb-8 sm:mb-10 gap-4 sm:gap-6">
          <div>
            <span className="section-label">Curated Experiences</span>
            <h2 className="font-primary text-[32px] sm:text-[38px] lg:text-[45px] leading-tight">
              Live the Bloom Addis<br />
              <span className="text-gold">Experience</span>
            </h2>
          </div>
          <p className="text-gray-500 max-w-sm text-sm leading-relaxed lg:mb-2">
            Beyond accommodation — we curate moments that become memories. Every detail at Bloom Addis Hotel is designed to be extraordinary.
          </p>
        </div>

        {/* Large feature panels */}
        <div className="reveal flex flex-col lg:flex-row h-auto lg:h-[520px] rounded-2xl overflow-hidden shadow-xl border border-[#ede8e0]">
          {EXPERIENCES.map((exp, i) => (
            <div
              key={exp.title}
              className="relative cursor-pointer overflow-hidden transition-all duration-700"
              style={{ flex: active === i ? 2.5 : 1, minHeight: 220 }}
              onClick={() => setActive(i)}
            >
              <img src={exp.img} alt={exp.title}
                className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700
                  ${active === i ? 'scale-105' : 'scale-100'}`} />
              <div className={`absolute inset-0 transition-all duration-500
                ${active === i
                  ? 'bg-gradient-to-t from-[#1a0f05]/85 via-[#2a1a08]/35 to-transparent'
                  : 'bg-gradient-to-t from-[#1a0f05]/70 via-[#2a1a08]/30 to-transparent hover:from-[#1a0f05]/60'}`} />
              <div className="absolute inset-0 flex flex-col justify-end p-8">
                <span className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-2 block">
                  {exp.tag}
                </span>
                <h3 className={`font-primary text-white transition-all duration-500
                  ${active === i ? 'text-3xl mb-3' : 'text-xl mb-1'}`}>
                  {exp.title}
                </h3>
                <div className={`overflow-hidden transition-all duration-500
                  ${active === i ? 'max-h-44 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <p className="text-white/80 text-sm leading-relaxed mb-5">{exp.desc}</p>
                  <Link to={exp.to}
                    className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent-hover transition-colors">
                    {exp.cta} <FaArrowRight className="text-[9px]" />
                  </Link>
                </div>
                {active !== i && (
                  <p className="text-white/50 text-xs font-tertiary uppercase tracking-[2px]">{exp.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Video CTA */}
        <div className="reveal mt-8 flex flex-col sm:flex-row items-center justify-between gap-6 bg-[#faf7f2] border border-[#e8e0d4] rounded-2xl p-6 sm:p-8">
          <div>
            <h3 className="font-primary text-2xl mb-1">See Bloom Addis in Action</h3>
            <p className="text-gray-500 text-sm">Take a virtual tour of our rooms, dining venues, and spa facilities.</p>
          </div>
          <button
            onClick={() => setShowVideo(true)}
            className="flex items-center gap-3 bg-primary text-white font-tertiary uppercase tracking-[3px] text-xs px-7 py-4 rounded-full hover:bg-accent transition-colors shrink-0 group"
          >
            <div className="w-8 h-8 rounded-full border border-white/30 flex items-center justify-center group-hover:border-white transition-colors">
              <FaPlay className="text-[10px] ml-0.5" />
            </div>
            Watch Hotel Tour
          </button>
        </div>
      </div>

      {/* ── Video Modal ─────────────────────────────────────────────────────── */}
      {showVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
          style={{ background: 'rgba(6,4,2,0.96)', backdropFilter: 'blur(12px)' }}
          onClick={() => setShowVideo(false)}
        >
          <div
            className="relative w-full max-w-4xl animate-fade-up"
            onClick={e => e.stopPropagation()}
          >

            {/* ── Outer decorative frame ── */}
            <div className="relative p-[1px]"
              style={{ background: 'linear-gradient(135deg, #a37d4c55, #ffffff15, #a37d4c55)' }}>

              {/* Corner accents — top-left */}
              <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-accent z-10" />
              {/* top-right */}
              <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-accent z-10" />
              {/* bottom-left */}
              <span className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-accent z-10" />
              {/* bottom-right */}
              <span className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-accent z-10" />

              {/* ── Inner content ── */}
              <div className="bg-[#0a0704]">

                {/* Header bar */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-white/8">
                  <div className="flex items-center gap-3">
                    {/* Traffic-light dots */}
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-400/70" />
                      <span className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
                    </div>
                    <div className="w-px h-4 bg-white/10" />
                    <span className="font-tertiary uppercase tracking-[4px] text-[9px] text-accent">
                      Bloom Addis Hotel
                    </span>
                    <span className="text-white/15">·</span>
                    <span className="font-tertiary uppercase tracking-[3px] text-[9px] text-white/30">
                      Virtual Tour
                    </span>
                  </div>
                  <button
                    onClick={() => setShowVideo(false)}
                    aria-label="Close video"
                    className="flex items-center gap-1.5 text-white/30 hover:text-white transition-colors font-tertiary uppercase tracking-[3px] text-[9px] group"
                  >
                    <span className="w-5 h-5 border border-white/15 group-hover:border-white/40 flex items-center justify-center transition-colors">
                      <FaTimes className="text-[8px]" />
                    </span>
                    Close
                  </button>
                </div>

                {/* Video — 16:9 */}
                <div
                  ref={wrapRef}
                  className="relative w-full bg-black group"
                  style={{ paddingBottom: '56.25%' }}
                >
                  <video
                    ref={videoRef}
                    src={hotelVideo}
                    muted={muted}
                    playsInline
                    loop
                    className="absolute inset-0 w-full h-full object-cover"
                  />

                  {/* Muted pill */}
                  {muted && (
                    <button
                      onClick={toggleMute}
                      aria-label="Unmute video"
                      className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-black/70 hover:bg-accent text-white/70 hover:text-white px-3 py-1.5 text-[9px] font-tertiary uppercase tracking-[2px] transition-all border border-white/10 hover:border-accent"
                    >
                      <FaVolumeMute className="text-[10px]" /> Tap to unmute
                    </button>
                  )}

                  {/* Hover controls */}
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="flex items-center justify-between px-4 py-3 gap-3">
                      <button
                        onClick={toggleMute}
                        aria-label={muted ? 'Unmute' : 'Mute'}
                        className="w-8 h-8 border border-white/20 hover:border-accent hover:bg-accent flex items-center justify-center text-white transition-all"
                      >
                        {muted ? <FaVolumeMute className="text-xs" /> : <FaVolumeUp className="text-xs" />}
                      </button>
                      <span className="font-tertiary uppercase tracking-[3px] text-[9px] text-white/40 flex-1 text-center truncate">
                        Bloom Addis Hotel · Hotel Tour
                      </span>
                      <button
                        onClick={toggleFullscreen}
                        aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        className="w-8 h-8 border border-white/20 hover:border-accent hover:bg-accent flex items-center justify-center text-white transition-all"
                      >
                        {fullscreen ? <FaCompress className="text-xs" /> : <FaExpand className="text-xs" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Footer bar */}
                <div className="flex items-center justify-between px-5 py-2.5 border-t border-white/8">
                  <span className="font-tertiary uppercase tracking-[3px] text-[8px] text-white/20">
                    4K · Looping · Local Playback
                  </span>
                  <div className="flex items-center gap-1">
                    {[0,1,2].map(i => (
                      <span key={i} className="w-1 h-1 rounded-full bg-accent/40" />
                    ))}
                  </div>
                  <span className="font-tertiary uppercase tracking-[3px] text-[8px] text-white/20">
                    Press Esc to close
                  </span>
                </div>

              </div>
            </div>
            {/* ── end outer frame ── */}

          </div>
        </div>
      )}
    </section>
  );
}
