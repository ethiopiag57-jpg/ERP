/**
 * TimePicker12 — 12-hour AM/PM time picker
 * Internal value is always "HH:MM" 24-hour so backend is unaffected.
 * UI shows: hour (1–12) : minute (00,05…55) + AM/PM toggle.
 * Designed to fit inside narrow form columns.
 */

interface TimePicker12Props {
  value: string;                   // "HH:MM" 24-hour
  onChange: (v: string) => void;   // emits "HH:MM" 24-hour
  className?: string;
}

/** Parse "HH:MM" or "HH:MM:SS" 24-hr → { h12, minute, period } */
function parse24(t: string) {
  const parts = (t || '08:00').split(':').map(Number);
  const h = isNaN(parts[0]) ? 8 : parts[0];
  const m = isNaN(parts[1]) ? 0 : parts[1];
  return {
    h12:    h % 12 === 0 ? 12 : h % 12,
    minute: m,
    period: h >= 12 ? 'PM' : 'AM',
  };
}

/** Convert h12 + minute + period → "HH:MM" 24-hr */
function to24(h12: number, minute: number, period: string): string {
  let h = h12 % 12;
  if (period === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

const HOURS   = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5); // 0,5,10…55

export default function TimePicker12({ value, onChange }: TimePicker12Props) {
  const { h12, minute, period } = parse24(value);

  const setHour = (h: number) => onChange(to24(h, minute, period));
  const setMin  = (m: number) => onChange(to24(h12, m, period));
  const setPer  = (p: string) => onChange(to24(h12, minute, p));

  // Include the current minute even if it's not a multiple of 5 (loaded from DB)
  const minuteOptions = MINUTES.includes(minute)
    ? MINUTES
    : [...MINUTES, minute].sort((a, b) => a - b);

  const selCls =
    'border border-gray-200 rounded-lg px-2 py-2 text-sm font-medium ' +
    'focus:outline-none focus:border-accent bg-white text-gray-800 ' +
    'cursor-pointer appearance-none text-center';

  return (
    <div className="flex items-center gap-1 w-full">
      {/* Hour */}
      <select
        value={h12}
        onChange={e => setHour(Number(e.target.value))}
        className={selCls}
        style={{ flex: '1 1 0', minWidth: 0 }}
      >
        {HOURS.map(h => (
          <option key={h} value={h}>{String(h).padStart(2, '0')}</option>
        ))}
      </select>

      <span className="text-gray-400 font-bold text-base select-none shrink-0">:</span>

      {/* Minute */}
      <select
        value={minute}
        onChange={e => setMin(Number(e.target.value))}
        className={selCls}
        style={{ flex: '1 1 0', minWidth: 0 }}
      >
        {minuteOptions.map(m => (
          <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
        ))}
      </select>

      {/* AM / PM — two separate pill buttons */}
      <div className="flex shrink-0 rounded-lg overflow-hidden border border-gray-200 ml-1">
        {(['AM', 'PM'] as const).map(p => (
          <button
            key={p}
            type="button"
            onClick={() => setPer(p)}
            className={`px-2.5 py-2 text-xs font-bold uppercase tracking-wide transition-colors leading-none ${
              period === p
                ? 'bg-accent text-white'
                : 'bg-white text-gray-400 hover:bg-gray-50'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
