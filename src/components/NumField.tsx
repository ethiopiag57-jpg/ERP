interface NumFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSave?: () => void;
  suffix?: string;
  min?: number;
  step?: number;
}

export default function NumField({
  id, label, value, onChange, onSave, suffix = '', min = 0, step = 1,
}: NumFieldProps) {
  const num = parseFloat(value) || 0;
  const dec = step < 1 ? (String(step).split('.')[1]?.length ?? 0) : 0;
  const fmt = (n: number) => {
    const clamped = Math.max(min, n);
    return dec > 0 ? clamped.toFixed(dec) : String(Math.round(clamped));
  };
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer"
      >
        {label}
      </label>
      <div className="flex items-center gap-2">
        <div
          className="flex-1 flex items-stretch rounded-xl border border-gray-200 bg-white overflow-hidden
            transition-all hover:border-gray-300 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25"
        >
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={e => { e.preventDefault(); onChange(fmt(num - step)); }}
            className="w-10 flex items-center justify-center text-xl font-light text-gray-400
              hover:text-accent hover:bg-gray-50 border-r border-gray-100 transition-colors select-none shrink-0"
            aria-label={`Decrease ${label}`}
          >
            −
          </button>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))}
            onFocus={e => e.target.select()}
            onBlur={e => {
              const n = parseFloat(e.target.value);
              onChange(!isNaN(n) ? fmt(n) : fmt(min));
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && onSave)  { e.preventDefault(); onSave(); }
              if (e.key === 'ArrowUp')           { e.preventDefault(); onChange(fmt(num + step)); }
              if (e.key === 'ArrowDown')         { e.preventDefault(); onChange(fmt(Math.max(min, num - step))); }
            }}
            className="flex-1 min-w-0 px-3 py-2.5 text-sm text-center font-semibold
              text-gray-800 bg-transparent focus:outline-none"
            aria-label={label}
          />
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={e => { e.preventDefault(); onChange(fmt(num + step)); }}
            className="w-10 flex items-center justify-center text-xl font-light text-gray-400
              hover:text-accent hover:bg-gray-50 border-l border-gray-100 transition-colors select-none shrink-0"
            aria-label={`Increase ${label}`}
          >
            +
          </button>
        </div>
        {suffix && (
          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}
