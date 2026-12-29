import { useEffect, useRef, useState } from 'react';
import { FaStar, FaGlobe, FaAward } from 'react-icons/fa';
import { MdSentimentVerySatisfied } from 'react-icons/md';

const STATS = [
  { icon: FaStar,                   end: 4.9, decimals: 1, suffix: '/5', label: 'Guest Rating' },
  { icon: FaGlobe,                  end: 48,  decimals: 0, suffix: '+',  label: 'Countries' },
  { icon: FaAward,                  end: 12,  decimals: 0, suffix: '',   label: 'Awards' },
  { icon: MdSentimentVerySatisfied, end: 98,  decimals: 0, suffix: '%',  label: 'Satisfaction' },
];

function useCounter(end: number, decimals: number, duration = 1600, start = false) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    let t0: number | null = null;
    const step = (ts: number) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / duration, 1);
      setVal(parseFloat(((1 - Math.pow(1 - p, 3)) * end).toFixed(decimals)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [start, end, decimals, duration]);
  return val;
}

function Stat({ icon: Icon, end, decimals, suffix, label }: typeof STATS[0]) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const val = useCounter(end, decimals, 1600, on);

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setOn(true); }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="group flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-6 py-4 lg:py-5
        relative after:absolute after:right-0 after:top-[20%] after:h-[60%]
        after:w-px after:bg-white/[0.07] last:after:hidden"
    >
      {/* Icon — rounded luxury tile */}
      <div className="shrink-0 w-9 h-9 rounded-xl border border-accent/35 bg-accent/10 flex items-center justify-center
        group-hover:bg-accent group-hover:border-accent transition-all duration-300">
        <Icon className="text-accent text-xs group-hover:text-white transition-colors duration-300" />
      </div>

      {/* Text */}
      <div className="min-w-0">
        <div className="flex items-baseline gap-0.5 leading-none">
          <span className="font-primary text-xl lg:text-2xl text-white">{val.toFixed(decimals)}</span>
          <span className="font-primary text-base text-accent">{suffix}</span>
        </div>
        <p className="font-tertiary uppercase tracking-[2px] text-[9px] text-white/35 mt-0.5 truncate">{label}</p>
      </div>
    </div>
  );
}

export default function StatsStrip() {
  return (
    <section aria-label="Hotel statistics" className="bg-[#0f0c09]">
      <div className="h-[2px] bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-white/[0.06]">
          {STATS.map(s => <Stat key={s.label} {...s} />)}
        </div>
      </div>
      <div className="h-px bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
    </section>
  );
}
