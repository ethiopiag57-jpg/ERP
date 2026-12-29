import { useEffect, useState } from 'react';
import { FaAward, FaStar, FaRegNewspaper, FaMedal, FaCertificate } from 'react-icons/fa';
import { useReveal } from '../hooks/useReveal';
import type { ApiPressAward } from '../api';

// ── Icon map ──────────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  FaAward:        FaAward,
  FaStar:         FaStar,
  FaRegNewspaper: FaRegNewspaper,
  FaMedal:        FaMedal,
  FaCertificate:  FaCertificate,
};

// ── Static fallback data (shown while loading or if backend returns empty) ───
const FALLBACK_AWARDS: ApiPressAward[] = [
  { id: 1, item_type: 'award', year: '2024', title: 'Best Luxury Hotel',         body: 'Ethiopian Hospitality Awards',       quote: '', icon: 'FaAward', color: 'text-yellow-500',  is_active: true, order: 0, created_at: '', updated_at: '' },
  { id: 2, item_type: 'award', year: '2024', title: 'Top Rated Hotel',           body: 'East Africa Travel Excellence',      quote: '', icon: 'FaStar',  color: 'text-accent',      is_active: true, order: 1, created_at: '', updated_at: '' },
  { id: 3, item_type: 'award', year: '2023', title: 'Best Business Hotel',       body: 'African Business Travel Awards',     quote: '', icon: 'FaAward', color: 'text-blue-500',    is_active: true, order: 2, created_at: '', updated_at: '' },
  { id: 4, item_type: 'award', year: '2023', title: "Travellers' Choice Award",  body: 'Continental Travel Guide',           quote: '', icon: 'FaStar',  color: 'text-green-500',   is_active: true, order: 3, created_at: '', updated_at: '' },
  { id: 5, item_type: 'award', year: '2022', title: 'Sustainable Tourism Award', body: 'Green Hotel Initiative Ethiopia',    quote: '', icon: 'FaAward', color: 'text-emerald-500', is_active: true, order: 4, created_at: '', updated_at: '' },
  { id: 6, item_type: 'award', year: '2022', title: 'Best Hotel Restaurant',     body: 'Addis Ababa Food & Wine Festival',  quote: '', icon: 'FaStar',  color: 'text-red-400',     is_active: true, order: 5, created_at: '', updated_at: '' },
];

const FALLBACK_PRESS: ApiPressAward[] = [
  { id: 7, item_type: 'press', year: '', title: 'CNN Travel',           body: 'CNN Travel',           quote: '"One of Africa\'s finest 4-star properties — a masterclass in Ethiopian luxury."',                      icon: 'FaRegNewspaper', color: 'text-accent', is_active: true, order: 0, created_at: '', updated_at: '' },
  { id: 8, item_type: 'press', year: '', title: 'Forbes Africa',        body: 'Forbes Africa',        quote: '"Bloom Addis sets the gold standard for business hospitality in East Africa."',                          icon: 'FaRegNewspaper', color: 'text-accent', is_active: true, order: 1, created_at: '', updated_at: '' },
  { id: 9, item_type: 'press', year: '', title: 'Condé Nast Traveller', body: 'Condé Nast Traveller', quote: '"Impeccable service, stunning cuisine, and an authentic Ethiopian soul."',                               icon: 'FaRegNewspaper', color: 'text-accent', is_active: true, order: 2, created_at: '', updated_at: '' },
  { id: 10,item_type: 'press', year: '', title: 'The Guardian',         body: 'The Guardian',         quote: '"A rare hotel that genuinely makes you feel at home — only far more luxurious."',                        icon: 'FaRegNewspaper', color: 'text-accent', is_active: true, order: 3, created_at: '', updated_at: '' },
];

const STAGGER = ['stagger-1','stagger-2','stagger-3','stagger-4','stagger-5','stagger-6'];

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export default function PressAwards() {
  const ref = useReveal<HTMLElement>();
  const [items,   setItems]   = useState<ApiPressAward[]>([]);
  const [apiOk,   setApiOk]   = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/config/press-awards/`)
      .then(r => r.ok ? r.json() : null)
      .then((data: ApiPressAward[] | { results?: ApiPressAward[] } | null) => {
        if (!data) return;
        const list = Array.isArray(data) ? data : (data.results ?? []);
        if (list.length > 0) { setItems(list); setApiOk(true); }
      })
      .catch(() => {}); // silent — static fallback stays
  }, []);

  // Each type independently decides: use DB if it has records, else static fallback
  const dbAwards = items.filter(i => i.item_type === 'award');
  const dbPress  = items.filter(i => i.item_type === 'press');

  const awards = apiOk && dbAwards.length > 0 ? dbAwards : FALLBACK_AWARDS;
  const press  = apiOk && dbPress.length  > 0 ? dbPress  : FALLBACK_PRESS;

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-[#faf7f2]">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="reveal text-center mb-8 sm:mb-10">
          <span className="section-label">Recognition</span>
          <h2 className="font-primary text-[32px] sm:text-[38px] lg:text-[45px]">Awards &amp; Press</h2>
          <div className="title-divider" />
          <p className="text-gray-500 max-w-xl mx-auto -mt-4 text-sm">
            Recognised by the world's leading travel authorities for exceptional service, cuisine, and guest experience.
          </p>
        </div>

        {/* Awards grid */}
        {awards.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
            {awards.map(({ year, title, body, icon, color }, i) => {
              const Icon = ICON_MAP[icon] ?? FaAward;
              return (
                <div key={title + year + i}
                  className={`reveal ${STAGGER[i % STAGGER.length]} flex gap-5 p-6 rounded-2xl bg-white border border-[#ede8e0]
                    hover:border-accent/40 hover:shadow-md transition-all duration-300 group`}>
                  <div className={`w-12 h-12 rounded-xl border border-[#ede8e0] flex items-center justify-center shrink-0
                    group-hover:border-accent group-hover:bg-accent/5 transition-all ${color}`}>
                    <Icon className="text-xl group-hover:scale-110 transition-transform" />
                  </div>
                  <div>
                    {year && (
                      <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-accent mb-1">{year}</p>
                    )}
                    <p className="font-primary text-base leading-tight mb-0.5">{title}</p>
                    <p className="text-gray-400 text-xs">{body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Press strip */}
        {press.length > 0 && (
          <div className="reveal border-t border-b border-[#ede8e0] py-10">
            <p className="font-tertiary uppercase tracking-[5px] text-xs text-gray-300 text-center mb-8">
              As Featured In
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {press.map(({ title, body, quote }, i) => (
                <div key={title + i}
                  className={`reveal ${STAGGER[i % STAGGER.length]} text-center px-4 group`}>
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <FaRegNewspaper className="text-accent group-hover:scale-110 transition-transform" />
                    <p className="font-primary text-base">{title || body}</p>
                  </div>
                  {quote && (
                    <p className="text-gray-400 text-xs leading-relaxed italic">{quote}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
