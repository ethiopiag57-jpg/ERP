/**
 * Shift Management — full premium design
 * Tabs: Shift Types | Weekly Schedule | Assignments
 * ── Changes ──
 *   • All times displayed in 12-hour AM/PM format
 *   • Default shift badges (weekday + Saturday)
 *   • Shifts seeded with hotel defaults on first load
 */
import { useState, useMemo, useEffect } from 'react';
import { useHR } from '../../context/HRContext';
import type { Shift, ShiftAssignment } from '../../types/hr';
import TimePicker12 from '../../components/TimePicker12';
import {
  FaPlus, FaEdit, FaTrash, FaCheck, FaTimes,
  FaSun, FaMoon, FaCloudSun, FaRandom, FaClock,
  FaChevronLeft, FaChevronRight, FaUsers, FaSearch,
  FaCalendarAlt, FaLayerGroup, FaStar,
} from 'react-icons/fa';

// ── Helpers ────────────────────────────────────────────────────────────────────
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
// Store component references (not JSX elements) at module level.
// Rendering JSX elements here would create plain objects with Symbol(react.element)
// which crashes React's dev-mode warning formatter during lazy chunk loading.
type ShiftMeta = { Icon: React.ElementType; color: string; bg: string; border: string };
const SHIFT_TYPE_META: Record<string, ShiftMeta> = {
  morning:    { Icon: FaSun,      color:'text-amber-600',   bg:'bg-amber-50',   border:'border-amber-200'  },
  evening:    { Icon: FaCloudSun, color:'text-blue-600',    bg:'bg-blue-50',    border:'border-blue-200'   },
  night:      { Icon: FaMoon,     color:'text-indigo-700',  bg:'bg-indigo-50',  border:'border-indigo-200' },
  rotational: { Icon: FaRandom,   color:'text-purple-600',  bg:'bg-purple-50',  border:'border-purple-200' },
  flexible:   { Icon: FaClock,    color:'text-emerald-600', bg:'bg-emerald-50', border:'border-emerald-200'},
};

function getWeekDates(weekStart: string): string[] {
  return Array.from({length:7}, (_,i) => { const d=new Date(weekStart); d.setDate(d.getDate()+i); return d.toISOString().split('T')[0]; });
}
function getWeekStart(date: Date): string {
  const d=new Date(date); const day=d.getDay(); const diff=d.getDate()-day+(day===0?-6:1);
  return new Date(d.setDate(diff)).toISOString().split('T')[0];
}
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
}

// ── 12-hour format (always on) ────────────────────────────────────────────────
/** Convert "14:30" → "2:30 PM" */
function fmt12(time24: string): string {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12    = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white';
const F = ({label,children}:{label:string;children:React.ReactNode}) => (
  <div><label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>{children}</div>
);

// ── Shift Type Form ────────────────────────────────────────────────────────────
function ShiftForm({ initial, onSave, onCancel, saving }: {
  initial?: Partial<Shift>;
  onSave: (d: any) => void;
  onCancel: () => void;
  saving?: boolean;
}) {
  const { departments } = useHR();
  const [form, setForm] = useState({
    name:         initial?.name         ?? '',
    type:         initial?.type         ?? 'morning',
    startTime:    initial?.startTime    ?? '06:00',
    endTime:      initial?.endTime      ?? '14:00',
    breakMinutes: initial?.breakMinutes ?? 30,
    lunchStart:   initial?.lunchStart   ?? '12:00',
    lunchEnd:     initial?.lunchEnd     ?? '13:00',
    splitSession: initial?.splitSession ?? false,
    color:        initial?.color        ?? 'bg-amber-400',
    departments:  initial?.departments  ?? [],
    description:  initial?.description  ?? '',
    daysOfWeek:   initial?.daysOfWeek   ?? [1,2,3,4,5],
    isActive:       initial?.isActive       ?? true,
    isDefault:      initial?.isDefault      ?? false,
    exemptFromSign: (initial as any)?.exemptFromSign ?? false,
  });
  const set = (k:string,v:any) => setForm(p=>({...p,[k]:v}));
  const toggleDept = (id:number) => set('departments', form.departments.includes(id) ? form.departments.filter((d:number)=>d!==id) : [...form.departments,id]);
  const toggleDay  = (d:number) => set('daysOfWeek',  form.daysOfWeek.includes(d)   ? form.daysOfWeek.filter((x:number)=>x!==d)   : [...form.daysOfWeek,d]);

  const COLORS = ['bg-amber-400','bg-blue-500','bg-indigo-700','bg-purple-500','bg-emerald-500','bg-rose-500','bg-teal-500','bg-orange-500'];

  // ── Calculate session hours ──────────────────────────────────────────────
  const toMins = (t: string) => { const [h,m] = t.split(':').map(Number); return h*60+m; };
  const fmtH   = (m: number) => `${(m/60).toFixed(1)}h`;
  const s1Mins = form.splitSession ? Math.max(0, toMins(form.lunchStart) - toMins(form.startTime)) : 0;
  const s2Mins = form.splitSession ? Math.max(0, toMins(form.endTime) - toMins(form.lunchEnd)) : 0;
  const breakM = form.splitSession ? Math.max(0, toMins(form.lunchEnd) - toMins(form.lunchStart)) : form.breakMinutes;
  const totalWorkMins = form.splitSession
    ? s1Mins + s2Mins
    : (() => { let m = toMins(form.endTime) - toMins(form.startTime); if (m<0) m+=1440; return m - form.breakMinutes; })();

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <F label="Shift Name *"><input value={form.name} onChange={e=>set('name',e.target.value)} className={inputCls} placeholder="e.g. Morning Shift" /></F>
        <F label="Shift Type">
          <select value={form.type} onChange={e=>set('type',e.target.value)} className={inputCls}>
            <option value="morning">🌅 Morning</option>
            <option value="evening">🌇 Evening</option>
            <option value="night">🌙 Night</option>
            <option value="rotational">🔄 Rotational</option>
            <option value="flexible">⏰ Flexible</option>
          </select>
        </F>
      </div>

      {/* Split session toggle */}
      <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-blue-900">Split into Two Sessions</p>
          <p className="text-xs text-blue-500 mt-0.5">Session 1 (Morning) + Lunch Break + Session 2 (Afternoon)</p>
        </div>
        <button type="button" onClick={() => set('splitSession', !form.splitSession)}
          className={`relative w-12 h-6 rounded-full transition-colors ${form.splitSession ? 'bg-blue-500' : 'bg-gray-300'}`}>
          <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform shadow ${form.splitSession ? 'translate-x-6' : ''}`} />
        </button>
      </div>

      {form.splitSession ? (
        /* ── Two-session layout ── */
        <div className="space-y-4">
          {/* Visual timeline */}
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-1 text-xs mb-2">
              <span className="font-tertiary uppercase tracking-[1px] text-gray-400 text-[9px]">Shift Timeline</span>
            </div>
            <div className="flex items-stretch gap-0 rounded-lg overflow-hidden text-[10px] font-bold text-white text-center">
              <div className="flex-1 bg-emerald-500 px-2 py-2 min-w-0">
                <div className="text-[8px] opacity-80 uppercase tracking-wide">Session 1</div>
                <div>{fmt12(form.startTime)}</div>
                <div className="text-[8px] opacity-70">{fmtH(s1Mins)}</div>
              </div>
              <div className="w-1 bg-white/30" />
              <div className="bg-orange-400 px-2 py-2 min-w-fit">
                <div className="text-[8px] opacity-80 uppercase tracking-wide">Lunch</div>
                <div>{form.lunchStart}–{form.lunchEnd}</div>
                <div className="text-[8px] opacity-70">{fmtH(breakM)}</div>
              </div>
              <div className="w-1 bg-white/30" />
              <div className="flex-1 bg-blue-500 px-2 py-2 min-w-0">
                <div className="text-[8px] opacity-80 uppercase tracking-wide">Session 2</div>
                <div>{fmt12(form.endTime)}</div>
                <div className="text-[8px] opacity-70">{fmtH(s2Mins)}</div>
              </div>
            </div>
            <div className="flex justify-between text-[9px] text-gray-400 mt-1.5 font-tertiary uppercase tracking-[1px]">
              <span>Check-In</span>
              <span>Lunch Out / In</span>
              <span>Check-Out</span>
            </div>
          </div>

          {/* Session 1 */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-emerald-700 mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[9px] flex items-center justify-center font-bold">1</span>
              Morning Session
            </p>
            <div className="space-y-3">
              <F label="Check-In Time"><TimePicker12 value={form.startTime} onChange={v=>set('startTime',v)} /></F>
              <F label="Lunch Break Out"><TimePicker12 value={form.lunchStart} onChange={v=>set('lunchStart',v)} /></F>
            </div>
            <p className="text-[10px] text-emerald-600 mt-2">Duration: <strong>{fmtH(s1Mins)}</strong></p>
          </div>

          {/* Lunch break */}
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-orange-700 mb-3 flex items-center gap-2">
              <span className="text-base">🍽️</span>
              Lunch Break
            </p>
            <div className="space-y-3">
              <F label="Lunch Start"><TimePicker12 value={form.lunchStart} onChange={v=>set('lunchStart',v)} /></F>
              <F label="Lunch End"><TimePicker12 value={form.lunchEnd} onChange={v=>set('lunchEnd',v)} /></F>
            </div>
            <p className="text-[10px] text-orange-600 mt-2">Break duration: <strong>{fmtH(breakM)}</strong></p>
          </div>

          {/* Session 2 */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-blue-700 mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-bold">2</span>
              Afternoon Session
            </p>
            <div className="space-y-3">
              <F label="Lunch Check-In"><TimePicker12 value={form.lunchEnd} onChange={v=>set('lunchEnd',v)} /></F>
              <F label="Check-Out Time"><TimePicker12 value={form.endTime} onChange={v=>set('endTime',v)} /></F>
            </div>
            <p className="text-[10px] text-blue-600 mt-2">Duration: <strong>{fmtH(s2Mins)}</strong></p>
          </div>

          {/* Total */}
          <div className="bg-gray-900 text-white rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400">Total Working Hours</span>
            <span className="text-xl font-bold text-accent">{fmtH(totalWorkMins)}</span>
          </div>
        </div>
      ) : (
        /* ── Standard single session ── */
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <F label="Check-In Time"><TimePicker12 value={form.startTime} onChange={v=>set('startTime',v)} /></F>
            <F label="Check-Out Time"><TimePicker12 value={form.endTime} onChange={v=>set('endTime',v)} /></F>
          </div>
          <div className="w-40">
            <F label="Break (min)"><input type="number" min={0} max={120} value={form.breakMinutes} onChange={e=>set('breakMinutes',Number(e.target.value))} className={inputCls} /></F>
          </div>
        </div>
      )}

      <F label="Description"><textarea value={form.description} onChange={e=>set('description',e.target.value)} rows={2} className={`${inputCls} resize-none`} /></F>

      {/* Color picker */}
      <F label="Calendar Color">
        <div className="flex gap-2 flex-wrap">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={()=>set('color',c)}
              className={`w-8 h-8 rounded-xl ${c} border-4 transition-all ${form.color===c ? 'border-gray-800 scale-110' : 'border-transparent'}`} />
          ))}
        </div>
      </F>

      {/* Days of week */}
      <F label="Active Days">
        <div className="flex gap-2 flex-wrap">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i) => (
            <button key={i} type="button" onClick={()=>toggleDay(i)}
              className={`px-3 py-1.5 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all
                ${form.daysOfWeek.includes(i) ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent/40'}`}>
              {d}
            </button>
          ))}
        </div>
      </F>

      {/* Departments */}
      <F label="Departments">
        <div className="flex gap-2 flex-wrap">
          {departments.map(d => (
            <button key={d.id} type="button" onClick={()=>toggleDept(d.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all
                ${form.departments.includes(d.id) ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent/40'}`}>
              {d.name}
            </button>
          ))}
        </div>
      </F>

      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={form.isActive} onChange={e=>set('isActive',e.target.checked)} className="rounded" />
        <span className="text-sm text-gray-700">Active Shift</span>
      </label>

      {/* ── Default Shift toggle ── */}
      <div className={`rounded-xl border-2 px-4 py-3 transition-all ${form.isDefault ? 'border-accent bg-accent/5' : 'border-gray-200 bg-white'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm font-semibold flex items-center gap-1.5 ${form.isDefault ? 'text-accent' : 'text-gray-700'}`}>
              <FaStar className={`text-xs ${form.isDefault ? 'text-accent' : 'text-gray-300'}`} />
              Default Shift
            </p>
            <p className="text-[10px] text-gray-400 mt-0.5">
              {form.isDefault
                ? '✅ This shift is automatically assigned to ALL employees for the next 365 days (1 year)'
                : 'Enable to auto-assign this shift to all active employees'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => set('isDefault', !form.isDefault)}
            className={`relative w-12 h-6 rounded-full transition-colors ${form.isDefault ? 'bg-accent' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform shadow ${form.isDefault ? 'translate-x-6' : ''}`} />
          </button>
        </div>
        {form.isDefault && (
          <div className="mt-3 flex items-start gap-2 bg-accent/10 rounded-lg px-3 py-2">
            <span className="text-accent text-sm shrink-0">ℹ</span>
            <p className="text-[10px] text-accent leading-relaxed">
              Saving this shift will <strong>automatically create assignments for every active employee</strong> for the next 365 days (1 full year) on the selected active days above.
              You can still manually edit or remove individual assignments.
            </p>
          </div>
        )}
      </div>

      {/* ── Exempt from Sign-In toggle ── */}
      <div className={`rounded-xl border-2 px-4 py-3 transition-all ${form.exemptFromSign ? 'border-purple-500 bg-purple-50' : 'border-gray-200 bg-white'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm font-semibold flex items-center gap-1.5 ${form.exemptFromSign ? 'text-purple-700' : 'text-gray-700'}`}>
              <span className="text-base">👑</span>
              Exempt from Sign-In (Boss Shift)
            </p>
            <p className="text-[10px] text-gray-400 mt-0.5">
              {form.exemptFromSign
                ? '✅ Employees in this shift are automatically recorded as Present — no sign-in needed'
                : 'Enable for managers, bosses, and executives who don\'t need to sign in/out'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => set('exemptFromSign', !form.exemptFromSign)}
            className={`relative w-12 h-6 rounded-full transition-colors ${form.exemptFromSign ? 'bg-purple-500' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform shadow ${form.exemptFromSign ? 'translate-x-6' : ''}`} />
          </button>
        </div>
        {form.exemptFromSign && (
          <div className="mt-3 flex items-start gap-2 bg-purple-100 rounded-lg px-3 py-2">
            <span className="text-purple-600 text-sm shrink-0">ℹ</span>
            <p className="text-[10px] text-purple-700 leading-relaxed">
              The <strong>auto_record_exempt_shifts</strong> command (run daily via cron) will create
              a <strong>"present"</strong> attendance record for every employee assigned to this shift.
              Their check-in time is set to the shift start time automatically.
              You can still manually edit individual records.
            </p>
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={() => onSave(form)} disabled={!form.name.trim() || saving}
          className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
          {saving ? (
            <>
              <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {form.isDefault ? 'Assigning to all…' : 'Saving…'}
            </>
          ) : (
            <>
              <FaCheck /> {initial?.id ? 'Update Shift' : 'Create Shift'}
              {form.isDefault && <span className="text-[9px] opacity-80">· Auto-assign all</span>}
            </>
          )}
        </button>
        <button onClick={onCancel} disabled={saving}
          className="px-5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors disabled:opacity-40">
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Shift Type Card ────────────────────────────────────────────────────────────
function ShiftCard({ shift, isDefault, onEdit, onDelete }: {
  shift: Shift; isDefault?: boolean; onEdit:()=>void; onDelete:()=>void
}) {
  const meta = SHIFT_TYPE_META[shift.type];
  const toMins = (t: string) => { const [h,m] = t.split(':').map(Number); return h*60+m; };
  const fmtH   = (m: number) => `${(m/60).toFixed(1)}h`;

  const totalMins = shift.splitSession
    ? Math.max(0, toMins(shift.lunchStart ?? '12:00') - toMins(shift.startTime))
      + Math.max(0, toMins(shift.endTime) - toMins(shift.lunchEnd ?? '13:00'))
    : (() => { let m = toMins(shift.endTime) - toMins(shift.startTime); if (m<0) m+=1440; return m - shift.breakMinutes; })();

  const s1Mins = shift.splitSession ? Math.max(0, toMins(shift.lunchStart ?? '12:00') - toMins(shift.startTime)) : 0;
  const s2Mins = shift.splitSession ? Math.max(0, toMins(shift.endTime) - toMins(shift.lunchEnd ?? '13:00')) : 0;

  // isDefault is true if either the flag from DB or detected by name
  const showDefault = isDefault || shift.isDefault;

  return (
    <div className={`group bg-white rounded-2xl border-2 ${showDefault ? 'border-accent shadow-md' : meta.border + ' shadow-sm'} hover:shadow-md transition-all overflow-hidden`}>
      <div className={`h-1.5 ${shift.color} w-full`} />
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${meta.bg} rounded-xl flex items-center justify-center ${meta.color} text-base`}>
              <meta.Icon />
            </div>
            <div>
              <p className="font-primary text-base text-gray-800">{shift.name}</p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${meta.bg} ${meta.color}`}>{shift.type}</span>
                {shift.splitSession && <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-600">2 Sessions</span>}
                {showDefault && (
                  <span className="flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/30">
                    <FaStar className="text-[7px]" /> Default · All Employees
                  </span>
                )}
                {(shift as any).exemptFromSign && (
                  <span className="flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-300">
                    👑 No Sign-In Required
                  </span>
                )}
              </div>
            </div>
          </div>
          {!shift.isActive && <span className="text-[9px] font-tertiary uppercase tracking-[1px] bg-gray-100 text-gray-400 px-2 py-1 rounded-full">Inactive</span>}
        </div>
        {shift.splitSession ? (
          /* ── Two-session view ── */
          <div className="mb-3 space-y-1.5">
            {/* Timeline bar */}
            <div className="flex items-stretch rounded-xl overflow-hidden text-[9px] font-bold text-white text-center">
              <div className="flex-1 bg-emerald-500 px-2 py-1.5">
                <div className="text-[8px] opacity-75">Session 1</div>
                <div>{fmt12(shift.startTime)} → {fmt12(shift.lunchStart ?? '12:00')}</div>
                <div className="opacity-70">{fmtH(s1Mins)}</div>
              </div>
              <div className="bg-orange-400 px-2 py-1.5 flex-shrink-0">
                <div className="text-[8px] opacity-75">Lunch</div>
                <div>{fmt12(shift.lunchStart ?? '12:00')}</div>
                <div className="opacity-70">→{fmt12(shift.lunchEnd ?? '13:00')}</div>
              </div>
              <div className="flex-1 bg-blue-500 px-2 py-1.5">
                <div className="text-[8px] opacity-75">Session 2</div>
                <div>{fmt12(shift.lunchEnd ?? '13:00')} → {fmt12(shift.endTime)}</div>
                <div className="opacity-70">{fmtH(s2Mins)}</div>
              </div>
            </div>
            <div className="flex justify-between text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px] px-0.5">
              <span>Check-In</span>
              <span>Lunch</span>
              <span>Check-Out</span>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px]">Total work</span>
              <span className="font-bold text-accent text-sm">{fmtH(totalMins)}</span>
            </div>
          </div>
        ) : (
          /* ── Standard single-session view ── */
          <div className="grid grid-cols-3 gap-3 mb-3 text-center">
            <div className="bg-gray-50 rounded-xl py-2">
              <p className="font-semibold text-sm text-gray-800">{fmt12(shift.startTime)}</p>
              <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px]">Check-In</p>
            </div>
            <div className="bg-gray-50 rounded-xl py-2">
              <p className="font-semibold text-sm text-gray-800">{fmt12(shift.endTime)}</p>
              <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px]">Check-Out</p>
            </div>
            <div className="bg-gray-50 rounded-xl py-2">
              <p className="font-semibold text-sm text-accent">{fmtH(totalMins)}</p>
              <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px]">Net hrs</p>
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400 line-clamp-2 mb-3">{shift.description}</p>

        {/* Days */}
        <div className="flex gap-1 mb-3">
          {['S','M','T','W','T','F','S'].map((d,i) => (
            <div key={i} className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-bold
              ${shift.daysOfWeek.includes(i) ? `${shift.color} text-white` : 'bg-gray-100 text-gray-300'}`}>
              {d}
            </div>
          ))}
        </div>

        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="flex-1 flex items-center justify-center gap-1.5 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[1px] py-2 rounded-xl hover:border-accent hover:text-accent transition-colors">
            <FaEdit className="text-[10px]" /> Edit
          </button>
          <button onClick={onDelete} className="flex-1 flex items-center justify-center gap-1.5 border border-red-100 text-red-400 text-xs font-tertiary uppercase tracking-[1px] py-2 rounded-xl hover:bg-red-50 transition-colors">
            <FaTrash className="text-[10px]" /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Weekly Schedule Grid ───────────────────────────────────────────────────────
function WeeklySchedule({ assignments: globalAssignments, shifts, employees, attendance, weekStart, onWeekChange, onAdd, onRemove }: {
  assignments: ShiftAssignment[]; shifts: Shift[]; employees: any[];
  attendance: import('../../types/hr').AttendanceRecord[];
  weekStart: string; onWeekChange:(dir:number)=>void;
  onAdd:(empId:number,date:string,shiftId:number)=>void;
  onRemove:(id:number)=>void;
}) {
  const weekDates = getWeekDates(weekStart);
  const weekEnd   = weekDates[6];
  const [addCell,    setAddCell]    = useState<{empId:number;date:string}|null>(null);
  // Default shiftPick to the first default shift, then first shift overall
  const [shiftPick,  setShiftPick]  = useState<number>(() => {
    const def = shifts.find(s => s.isDefault || s.name === 'Standard Work Shift');
    return def?.id ?? shifts[0]?.id ?? 0;
  });
  const [empSearch,  setEmpSearch]  = useState('');
  const [weekAssignments, setWeekAssignments] = useState<ShiftAssignment[]>([]);
  const [loadingWeek,     setLoadingWeek]     = useState(false);
  // Fresh shifts from API — ensures new/updated shifts always show
  const [liveShifts, setLiveShifts] = useState<Shift[]>(shifts);

  // ── On mount: load fresh shifts from API so newly created shifts show ───────
  useEffect(() => {
    import('../../api').then(api =>
      api.fetchHRShifts()
    ).then((data: any[]) => {
      const mapped: Shift[] = data.map((s: any) => ({
        id:           s.id,
        name:         s.name,
        type:         s.shift_type,
        startTime:    s.start_time?.slice(0, 5) ?? '00:00',
        endTime:      s.end_time?.slice(0, 5)   ?? '00:00',
        breakMinutes: s.break_minutes ?? 30,
        lunchStart:   s.lunch_start ?? '12:00',
        lunchEnd:     s.lunch_end   ?? '13:00',
        splitSession: s.split_session ?? false,
        color:        s.color ?? 'bg-gray-400',
        departments:  s.departments ?? [],
        description:  s.description ?? '',
        daysOfWeek:   s.days_of_week ?? [],
        isActive:       s.is_active ?? true,
        isDefault:      s.is_default ?? false,
        exemptFromSign: s.exempt_from_sign ?? false,
      }));
      setLiveShifts(mapped);
      // Also update shiftPick to a default shift if available
      const def = mapped.find(s => s.isDefault);
      if (def) setShiftPick(prev => prev === 0 ? def.id : prev);
    }).catch(() => {
      // Keep context shifts as fallback
      setLiveShifts(shifts);
    });
  }, []); // run once on mount — eslint-disable-line

  // ── Fetch assignments for the visible week from API directly ────────────────
  // This avoids the global page_size limit and always shows fresh data.
  useEffect(() => {
    let cancelled = false;
    setLoadingWeek(true);
    import('../../api').then(api =>
      api.fetchHRAssignments({ week_start: weekStart, week_end: weekEnd })
    ).then(data => {
      if (cancelled) return;
      setWeekAssignments(data.map((a: any) => ({
        id:           a.id,
        employeeId:   a.employee,
        employeeName: a.employee_name,
        department:   a.department,
        shiftId:      a.shift,
        shiftName:    a.shift_name,
        shiftType:    a.shift_type,
        date:         a.date,
        status:       a.status,
        note:         a.note,
        swappedWith:  a.swapped_with,
      })));
    }).catch(() => {
      // API unavailable — fall back to global context assignments for this week
      if (!cancelled) setWeekAssignments(globalAssignments.filter(a => weekDates.includes(a.date)));
    }).finally(() => {
      if (!cancelled) setLoadingWeek(false);
    });
    return () => { cancelled = true; };
  }, [weekStart, weekEnd]);

  // Merge: week-loaded assignments + any new optimistic adds from global state
  const assignments = [
    ...weekAssignments,
    // Add any local optimistic assignments not yet in backend (temp IDs are large numbers)
    ...globalAssignments.filter(a =>
      weekDates.includes(a.date) &&
      a.id > 1_000_000_000 &&  // temp ID = Date.now()
      !weekAssignments.some(w => w.employeeId === a.employeeId && w.date === a.date && w.shiftId === a.shiftId)
    ),
  ];

  // Keep shiftPick valid if shifts load after initial render
  const defaultShiftId = liveShifts[0]?.id ?? 0;
  const resolvedShiftPick = liveShifts.some(s => s.id === shiftPick) ? shiftPick : defaultShiftId;

  // When an assignment is removed, also pull it from weekAssignments so UI updates instantly
  const handleRemove = (id: number) => {
    setWeekAssignments(prev => prev.filter(a => a.id !== id));
    onRemove(id);
  };

  // When an assignment is added, optimistically add it to weekAssignments
  const handleAdd = (empId: number, date: string, shiftId: number) => {
    const emp   = employees.find((e: any) => e.id === empId);
    const shift = liveShifts.find(s => s.id === shiftId);
    if (emp && shift) {
      const optimistic: ShiftAssignment = {
        id: Date.now(),
        employeeId:   empId,
        employeeName: emp.name,
        department:   emp.departmentName,
        shiftId,
        shiftName:    shift.name,
        shiftType:    shift.type,
        date,
        status:       'scheduled',
        note:         '',
        swappedWith:  null,
      };
      setWeekAssignments(prev => [...prev, optimistic]);
    }
    onAdd(empId, date, shiftId);
  };

  // Employees that have at least one assignment this week, PLUS a search filter
  const weekEmpIds = new Set(assignments.filter(a => weekDates.includes(a.date)).map(a => a.employeeId));
  const weekEmps = employees
    .filter(e => e.status === 'active')
    .filter(e =>
      !empSearch ||
      e.name.toLowerCase().includes(empSearch.toLowerCase()) ||
      e.departmentName.toLowerCase().includes(empSearch.toLowerCase())
    );

  const getCells = (empId: number, date: string) => assignments.filter(a => a.employeeId === empId && a.date === date);

  // Attendance lookup
  const getAtt = (empId:number, date:string) => attendance.find(a=>a.employeeId===empId && a.date===date);

  const ATT_DOTS: Record<string, { color: string; label: string }> = {
    present:  { color: 'bg-emerald-400', label: 'Present'  },
    late:     { color: 'bg-orange-400',  label: 'Late'     },
    absent:   { color: 'bg-red-500',     label: 'Absent'   },
    on_leave: { color: 'bg-purple-400',  label: 'On Leave' },
    half_day: { color: 'bg-yellow-400',  label: 'Half Day' },
  };

  const STATUS_STYLE: Record<string,string> = {
    scheduled: 'opacity-100', completed: 'opacity-80 ring-2 ring-emerald-400',
    missed: 'opacity-60 ring-2 ring-red-400', swapped: 'opacity-90 ring-2 ring-purple-400',
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Week nav */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50 flex-wrap gap-3">
        <button onClick={()=>onWeekChange(-7)} className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-accent hover:border-accent transition-colors">
          <FaChevronLeft className="text-xs" />
        </button>
        <div className="text-center">
          <p className="font-primary text-base text-gray-800 flex items-center gap-2">
            Week of {formatDate(weekStart)}
            {loadingWeek && <span className="w-3.5 h-3.5 border-2 border-accent border-t-transparent rounded-full animate-spin inline-block" />}
          </p>
          <p className="text-xs text-gray-400">{formatDate(weekStart)} — {formatDate(weekDates[6])}</p>
        </div>
        <button onClick={()=>onWeekChange(7)} className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-accent hover:border-accent transition-colors">
          <FaChevronRight className="text-xs" />
        </button>
        {/* Employee search */}
        <div className="relative ml-auto">
          <input value={empSearch} onChange={e => setEmpSearch(e.target.value)}
            placeholder="Filter employees…"
            className="border border-gray-200 rounded-xl pl-3 pr-8 py-1.5 text-xs focus:outline-none focus:border-accent bg-white w-44" />
          {empSearch && (
            <button onClick={() => setEmpSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
              <FaTimes className="text-[9px]" />
            </button>
          )}
        </div>
        <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">
          {weekEmps.length} employees · {weekEmpIds.size} with shifts this week
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="px-4 py-3 text-left text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 w-36">Employee</th>
              {weekDates.map((d,i) => {
                const isToday = d === new Date().toISOString().split('T')[0];
                return (
                  <th key={d} className={`px-2 py-3 text-center text-[10px] font-tertiary uppercase tracking-[1px] whitespace-nowrap ${isToday ? 'text-accent' : 'text-gray-400'}`}>
                    <div className={`${isToday ? 'bg-accent text-white' : ''} rounded-lg px-2 py-1 inline-block`}>
                      {DAYS[i]}<br/><span className="text-[9px]">{formatDate(d)}</span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {weekEmps.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-16 text-gray-300">
                  <FaUsers className="text-4xl mx-auto mb-2 text-gray-200" />
                  <p className="text-sm text-gray-400">No active employees found{empSearch ? ` matching "${empSearch}"` : ''}.</p>
                </td>
              </tr>
            ) : (
            weekEmps.map(emp => (
              <tr key={emp.id} className="border-t border-gray-50 hover:bg-gray-50/30">
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0">{emp.name.charAt(0)}</div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{emp.name.split(' ')[0]}</p>
                      <p className="text-[9px] text-gray-400 truncate">{emp.departmentName}</p>
                    </div>
                  </div>
                </td>
                {weekDates.map(date => {
                  const cells = getCells(emp.id, date);  // may have multiple shifts per day
                  const cell  = cells[0];                // primary cell for display
                  const shift = liveShifts.find(s => s.id === cell?.shiftId);
                  const att   = getAtt(emp.id, date);
                  const dot   = att ? ATT_DOTS[att.status] : null;

                  return (
                    <td key={date} className="px-1 py-2 text-center align-top">
                      {cells.length > 0 ? (
                        /* ── Cell(s) HAS shift(s) ── */
                        <div className="flex flex-col gap-0.5">
                          {cells.map(c => {
                            const s = liveShifts.find(sh => sh.id === c.shiftId);
                            // Fallback: build a minimal shift object from assignment data if shift not in liveShifts
                            const displayShift = s ?? {
                              id:           c.shiftId,
                              name:         c.shiftName,
                              type:         c.shiftType,
                              startTime:    '',
                              endTime:      '',
                              color:        'bg-gray-400',
                              isDefault:    false,
                              splitSession: false,
                            };
                            const colorClass = displayShift.color || 'bg-gray-400';
                            return (
                              <div key={c.id}
                                className={`group relative rounded-xl px-2 py-1.5 cursor-pointer ${colorClass} text-white text-[9px] ${STATUS_STYLE[c.status]}`}
                                title={`${c.shiftName}${displayShift.startTime ? ' · ' + fmt12(displayShift.startTime) : ''} — Click to remove`}
                                onClick={() => handleRemove(c.id)}>
                                <p className="font-bold truncate leading-tight capitalize">{c.shiftName}</p>
                                {displayShift.startTime && (
                                  <p className="opacity-80 text-[8px] leading-tight">{fmt12(displayShift.startTime)}</p>
                                )}
                                {/* Exempt from sign-in indicator */}
                                {(s as any)?.exemptFromSign && (
                                  <p className="text-[7px] opacity-90 leading-tight">👑 Auto</p>
                                )}
                                {/* Remove X on hover */}
                                <span className="absolute inset-0 bg-red-500/80 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <FaTimes className="text-white text-xs" />
                                </span>
                                {c.status === 'swapped' && <span className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full text-white text-[6px] flex items-center justify-center">S</span>}
                              </div>
                            );
                          })}
                          {/* Attendance dot on last shift */}
                          {dot && shift && (
                            <div className="flex justify-end pr-0.5">
                              <span className={`w-2.5 h-2.5 rounded-full ${dot.color} border border-white`} title={dot.label} />
                            </div>
                          )}
                          {/* + add another shift */}
                          <button onClick={() => setAddCell({empId: emp.id, date})}
                            className="w-full h-5 rounded-lg border border-dashed border-gray-200 text-gray-300 hover:border-accent hover:text-accent transition-colors text-[10px] leading-none">
                            +
                          </button>
                        </div>
                      ) : addCell?.empId === emp.id && addCell?.date === date ? (
                        /* ── Quick-assign picker open ── */
                        <div className="flex flex-col gap-1">
                          <select value={resolvedShiftPick} onChange={e => setShiftPick(Number(e.target.value))}
                            className="w-full text-[9px] border border-gray-200 rounded-lg px-1 py-1 focus:outline-none focus:border-accent">
                            {/* Filter shifts by day of week, then sort: default shifts first */}
                            {(() => {
                              const dateObj = new Date(date);
                              const dayOfWeek = dateObj.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
                              return [...liveShifts]
                                .filter(s => s.exemptFromSign || s.daysOfWeek.includes(dayOfWeek))
                                .sort((a,b) => {
                                  const aD = a.isDefault ? 0 : 1;
                                  const bD = b.isDefault ? 0 : 1;
                                  return aD - bD || a.name.localeCompare(b.name);
                                });
                            })().map(s => (
                              <option key={s.id} value={s.id}>
                                {s.isDefault ? '⭐ ' : ''}{s.exemptFromSign ? '👑 ' : ''}{s.name} {fmt12(s.startTime)}–{fmt12(s.endTime)}
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-1">
                            <button onClick={() => { handleAdd(emp.id, date, resolvedShiftPick); setAddCell(null); }}
                              disabled={resolvedShiftPick === 0}
                              className="flex-1 bg-emerald-500 text-white text-[9px] rounded-lg py-1 disabled:opacity-40"><FaCheck className="inline" /></button>
                            <button onClick={() => setAddCell(null)} className="flex-1 bg-gray-200 text-gray-500 text-[9px] rounded-lg py-1"><FaTimes className="inline" /></button>
                          </div>
                        </div>
                      ) : (
                        /* ── No shift — show attendance status OR + button ── */
                        <div className="relative group">
                          {att ? (
                            <div
                              className={`rounded-xl px-2 py-1.5 text-[9px] font-tertiary uppercase tracking-[1px] border-2 border-dashed cursor-pointer
                                ${att.status === 'present'  ? 'bg-emerald-50 border-emerald-300 text-emerald-700' :
                                  att.status === 'late'     ? 'bg-orange-50  border-orange-300  text-orange-700'  :
                                  att.status === 'absent'   ? 'bg-red-50     border-red-300     text-red-600'     :
                                  att.status === 'on_leave' ? 'bg-purple-50  border-purple-300  text-purple-700'  :
                                                              'bg-gray-50    border-gray-300    text-gray-500'    }`}
                              title={`${dot?.label} — no shift assigned. Click to assign.`}
                              onClick={() => setAddCell({empId: emp.id, date})}>
                              <div className={`w-2 h-2 rounded-full ${dot?.color ?? 'bg-gray-400'} mx-auto mb-0.5`} />
                              <p className="leading-tight">{dot?.label ?? att.status}</p>
                              <p className="opacity-60 text-[8px]">No shift</p>
                            </div>
                          ) : (
                            <button
                              onClick={() => setAddCell({empId: emp.id, date})}
                              className="w-full h-9 rounded-xl border-2 border-dashed border-gray-200 text-gray-300 hover:border-accent hover:text-accent transition-colors text-sm">
                              +
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 px-5 py-3 border-t border-gray-50">
        {liveShifts.map(s => (
          <span key={s.id} className="flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-500">
            <span className={`w-3 h-3 rounded ${s.color} inline-block`} />{s.name}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-300 ml-1">|</span>
        {Object.entries(ATT_DOTS).map(([key, d]) => (
          <span key={key} className="flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">
            <span className={`w-2.5 h-2.5 rounded-full ${d.color} inline-block`} />{d.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 ml-auto">
          Click shift to remove · + to assign · dot = attendance · dashed = no shift assigned
        </span>
      </div>
    </div>
  );
}

// ── Bulk Assign Panel ─────────────────────────────────────────────────────────
function BulkAssign({ shifts, employees, departments, assignments, onAdd, onRemove }: {
  shifts: Shift[];
  employees: any[];
  departments: any[];
  assignments: ShiftAssignment[];
  onAdd: (empId: number, date: string, shiftId: number) => void;
  onRemove: (id: number) => void;
}) {
  const today = new Date().toISOString().split('T')[0];

  // ── Bulk state ────────────────────────────────────────────────────────────
  // Default to the first default/active shift, else first active shift
  const defaultShift = shifts.find(s => s.isActive && s.isDefault) ?? shifts.find(s => s.isActive);
  const [selectedShiftId, setSelectedShiftId] = useState<number>(defaultShift?.id ?? 0);
  const [selectedEmpIds,  setSelectedEmpIds]  = useState<Set<number>>(new Set());
  const [dateFrom,        setDateFrom]        = useState(today);
  const [dateTo,          setDateTo]          = useState(today);
  const [existingMode,    setExistingMode]    = useState<'skip' | 'override' | 'add'>('skip');
  const [deptFilter,      setDeptFilter]      = useState(0);
  const [empSearch,       setEmpSearch]       = useState('');
  const [assigned,        setAssigned]        = useState<number>(0);
  const [done,            setDone]            = useState(false);

  const selectedShift = shifts.find(s => s.id === selectedShiftId);

  // Filtered employees
  const filteredEmps = useMemo(() =>
    employees
      .filter(e => e.status === 'active')
      .filter(e => !deptFilter || e.department === deptFilter)
      .filter(e => !empSearch || e.name.toLowerCase().includes(empSearch.toLowerCase()))
  , [employees, deptFilter, empSearch]);

  const toggleEmp = (id: number) => {
    setDone(false);
    setSelectedEmpIds(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };
  const selectAll  = () => { setDone(false); setSelectedEmpIds(new Set(filteredEmps.map(e => e.id))); };
  const clearAll   = () => { setDone(false); setSelectedEmpIds(new Set()); };

  // Build list of dates in range matching the shift's daysOfWeek
  const datesInRange = useMemo(() => {
    if (!selectedShift || !dateFrom || !dateTo) return [];
    const dates: string[] = [];
    const cursor = new Date(dateFrom);
    const end    = new Date(dateTo);
    while (cursor <= end) {
      const dow = cursor.getDay();
      if (selectedShift.daysOfWeek.includes(dow)) {
        dates.push(cursor.toISOString().split('T')[0]);
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return dates;
  }, [selectedShift, dateFrom, dateTo]);

  const assignmentCount = useMemo(() => {
    let count = 0;
    selectedEmpIds.forEach(empId => {
      datesInRange.forEach(date => {
        const hasExisting = assignments.some(a => a.employeeId === empId && a.date === date);
        if (existingMode === 'skip' && hasExisting) return;
        count++;
      });
    });
    return count;
  }, [selectedEmpIds, datesInRange, existingMode, assignments]);

  const handleAssign = () => {
    if (!selectedShiftId || selectedEmpIds.size === 0 || datesInRange.length === 0) return;
    let count = 0;
    selectedEmpIds.forEach(empId => {
      datesInRange.forEach(date => {
        const existingOnDate = assignments.filter(a => a.employeeId === empId && a.date === date);
        const hasExisting = existingOnDate.length > 0;

        if (existingMode === 'skip' && hasExisting) return;

        // Override: remove all existing assignments for this emp+date first
        if (existingMode === 'override' && hasExisting) {
          existingOnDate.forEach(a => onRemove(a.id));
        }

        // 'add' — just add alongside; skip & override handled above
        onAdd(empId, date, selectedShiftId);
        count++;
      });
    });
    setAssigned(count);
    setDone(true);
  };

  return (
    <div className="space-y-0">

      {/* ── Dark Header ── */}
      <div className="bg-gray-900 rounded-t-2xl px-6 py-5 flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Shift Management</p>
          <h2 className="font-primary text-2xl text-white">Bulk Assign Shifts</h2>
          <p className="text-gray-400 text-xs mt-1">Assign any shift to multiple employees across a date range in one operation.</p>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { n:1, label:'Shift',     done: !!selectedShiftId },
            { n:2, label:'Dates',     done: !!dateFrom && !!dateTo && datesInRange.length > 0 },
            { n:3, label:'Employees', done: selectedEmpIds.size > 0 },
            { n:4, label:'Confirm',   done: done },
          ].map((s, i, arr) => (
            <div key={s.n} className="flex items-center gap-1.5">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${s.done ? 'bg-accent text-white' : 'bg-white/10 text-gray-500'}`}>
                {s.done ? <FaCheck className="text-[9px]" /> : s.n}
              </div>
              <span className={`text-[9px] font-tertiary uppercase tracking-[1px] hidden sm:block ${s.done ? 'text-accent' : 'text-gray-500'}`}>{s.label}</span>
              {i < arr.length - 1 && <div className={`w-6 h-0.5 mx-0.5 ${s.done ? 'bg-accent/50' : 'bg-white/10'}`} />}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gray-50 rounded-b-2xl space-y-4 p-5">
        {/* ── Step 1 ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-50 flex-wrap gap-y-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${selectedShiftId?'bg-accent text-white':'bg-gray-100 text-gray-500'}`}>{selectedShiftId?<FaCheck className="text-[9px]"/>:'1'}</div>
            <div className="flex-1"><p className="text-sm font-semibold text-gray-800">Select a Shift</p><p className="text-[10px] text-gray-400">Choose which shift type to assign</p></div>
            {selectedShift&&<div className="flex items-center gap-2 bg-accent/10 text-accent text-xs font-semibold px-3 py-1.5 rounded-full"><span className={`w-2 h-2 rounded-full ${selectedShift.color} inline-block`}/>{selectedShift.name} · {fmt12(selectedShift.startTime)}–{fmt12(selectedShift.endTime)}</div>}
          </div>
          <div className="p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shifts.filter(s=>s.isActive).length===0
              ?<div className="col-span-3 text-center py-10 text-gray-300 text-sm">No active shifts. Create one in Shift Types first.</div>
              :[...shifts.filter(s=>s.isActive)].sort((a,b)=>(a.isDefault?0:1)-(b.isDefault?0:1)||a.name.localeCompare(b.name)).map(s=>{
                const meta=SHIFT_TYPE_META[s.type];const isSel=s.id===selectedShiftId;
                const toM=(t:string)=>{const[h,m]=t.split(':').map(Number);return h*60+m;};
                const totalH=s.splitSession?(Math.max(0,toM(s.lunchStart??'12:00')-toM(s.startTime))+Math.max(0,toM(s.endTime)-toM(s.lunchEnd??'13:00')))/60:(()=>{let m=toM(s.endTime)-toM(s.startTime);if(m<0)m+=1440;return(m-s.breakMinutes)/60;})();
                return(
                  <button key={s.id} onClick={()=>{setSelectedShiftId(s.id);setDone(false);}} className={`text-left rounded-2xl border-2 transition-all overflow-hidden ${isSel?'border-accent shadow-md shadow-accent/10 scale-[1.01]':'border-gray-100 hover:border-accent/40 bg-white'}`}>
                    <div className={`h-1.5 ${s.color} w-full`}/>
                    <div className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-9 h-9 ${isSel?s.color:meta.bg} rounded-xl flex items-center justify-center shrink-0`}><meta.Icon className={`text-sm ${isSel?'text-white':meta.color}`}/></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className={`text-sm font-bold truncate ${isSel?'text-accent':'text-gray-800'}`}>{s.name}</p>
                            {s.isDefault&&<span className="text-[8px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent shrink-0 flex items-center gap-0.5"><FaStar className="text-[6px]"/>Default</span>}
                            {s.exemptFromSign&&<span className="text-[8px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 shrink-0">👑 No Sign-In</span>}
                          </div>
                          <p className={`text-[10px] font-semibold mt-0.5 ${isSel?'text-accent/70':'text-gray-400'}`}>{fmt12(s.startTime)} → {fmt12(s.endTime)}</p>
                        </div>
                        {isSel&&<div className="w-5 h-5 bg-accent rounded-full flex items-center justify-center shrink-0"><FaCheck className="text-white text-[8px]"/></div>}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-0.5">{['S','M','T','W','T','F','S'].map((d,i)=><span key={i} className={`w-5 h-5 rounded-lg text-[8px] font-bold flex items-center justify-center ${s.daysOfWeek.includes(i)?(isSel?`${s.color} text-white`:'bg-gray-200 text-gray-600'):'bg-gray-50 text-gray-200'}`}>{d}</span>)}</div>
                        <span className={`text-xs font-bold ${isSel?'text-accent':'text-gray-400'}`}>{totalH.toFixed(1)}h</span>
                      </div>
                    </div>
                  </button>
                );
              })
            }
          </div>
        </div>

        {/* ── Step 2 ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-50">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${datesInRange.length>0?'bg-accent text-white':'bg-gray-100 text-gray-500'}`}>{datesInRange.length>0?<FaCheck className="text-[9px]"/>:'2'}</div>
            <div className="flex-1"><p className="text-sm font-semibold text-gray-800">Date Range</p><p className="text-[10px] text-gray-400">When to apply the shift</p></div>
            {datesInRange.length>0&&<span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full font-semibold">{datesInRange.length} day{datesInRange.length!==1?'s':''} matched</span>}
          </div>
          <div className="p-5 space-y-4">
            <div className="flex gap-2 flex-wrap">
              {(() => {
                const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
                const today = new Date();
                const day   = today.getDay();
                // This week: Mon–Sun
                const thisMonDate = new Date(today); thisMonDate.setDate(today.getDate()-(day===0?6:day-1));
                const thisSunDate = new Date(thisMonDate); thisSunDate.setDate(thisMonDate.getDate()+6);
                // Next week
                const nextMonDate = new Date(thisMonDate); nextMonDate.setDate(thisMonDate.getDate()+7);
                const nextSunDate = new Date(nextMonDate); nextSunDate.setDate(nextMonDate.getDate()+6);
                // This month
                const thisM1 = new Date(today.getFullYear(),today.getMonth(),1);
                const thisME = new Date(today.getFullYear(),today.getMonth()+1,0);
                // Next month
                const nextM1 = new Date(today.getFullYear(),today.getMonth()+1,1);
                const nextME = new Date(today.getFullYear(),today.getMonth()+2,0);
                return [
                  { label:'Today',      sub: fmt(today),                               fn:()=>{const t=today.toISOString().split('T')[0];setDateFrom(t);setDateTo(t);}},
                  { label:'This Week',  sub:`${fmt(thisMonDate)} – ${fmt(thisSunDate)}`, fn:()=>{setDateFrom(thisMonDate.toISOString().split('T')[0]);setDateTo(thisSunDate.toISOString().split('T')[0]);}},
                  { label:'Next Week',  sub:`${fmt(nextMonDate)} – ${fmt(nextSunDate)}`, fn:()=>{setDateFrom(nextMonDate.toISOString().split('T')[0]);setDateTo(nextSunDate.toISOString().split('T')[0]);}},
                  { label:'This Month', sub:`${fmt(thisM1)} – ${fmt(thisME)}`,           fn:()=>{setDateFrom(thisM1.toISOString().split('T')[0]);setDateTo(thisME.toISOString().split('T')[0]);}},
                  { label:'Next Month', sub:`${fmt(nextM1)} – ${fmt(nextME)}`,           fn:()=>{setDateFrom(nextM1.toISOString().split('T')[0]);setDateTo(nextME.toISOString().split('T')[0]);}},
                ].map(p => (
                  <button key={p.label} onClick={()=>{p.fn();setDone(false);}}
                    className="flex flex-col items-start px-3.5 py-2 bg-gray-100 hover:bg-accent hover:text-white rounded-xl text-gray-600 transition-all group">
                    <span className="text-xs font-semibold leading-tight">{p.label}</span>
                    <span className="text-[9px] opacity-60 group-hover:opacity-80 leading-tight">{p.sub}</span>
                  </button>
                ));
              })()}
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <div><label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">From</label><input type="date" value={dateFrom} onChange={e=>{setDateFrom(e.target.value);setDone(false);}} className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/></div>
              <span className="text-gray-300 text-xl font-light pb-2">→</span>
              <div><label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">To</label><input type="date" value={dateTo} min={dateFrom} onChange={e=>{setDateTo(e.target.value);setDone(false);}} className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/></div>
            </div>
            {selectedShift&&datesInRange.length>0&&(<div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-800"><FaCalendarAlt className="text-emerald-500 shrink-0 mt-0.5"/><span><b>{datesInRange.length}</b> working day{datesInRange.length!==1?'s':''} match <b>{selectedShift.name}</b>. <span className="text-emerald-600">{datesInRange.slice(0,3).map(d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'})).join(', ')}{datesInRange.length>3?` +${datesInRange.length-3} more`:''}</span></span></div>)}
            {selectedShift&&datesInRange.length===0&&dateFrom&&dateTo&&(<div className="flex items-start gap-3 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 text-xs text-orange-800"><FaTimes className="text-orange-500 shrink-0 mt-0.5"/>No matching days — shift runs on {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].filter((_,i)=>selectedShift.daysOfWeek.includes(i)).join(', ')}.</div>)}
            {/* ── Existing Shift Mode ── */}
            <div className="space-y-2 pt-1">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                If employee already has a shift on a date:
              </p>
              <div className="grid grid-cols-3 gap-2">

                {/* Skip */}
                <button type="button" onClick={()=>{setExistingMode('skip');setDone(false);}}
                  className={`flex flex-col gap-1.5 px-3 py-3 rounded-xl border-2 transition-all text-left ${existingMode==='skip'?'border-accent bg-accent/5 shadow-sm':'border-gray-200 bg-white hover:border-accent/40'}`}>
                  <div className="flex items-center gap-2 w-full">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${existingMode==='skip'?'border-accent':'border-gray-300'}`}>
                      {existingMode==='skip'&&<div className="w-2 h-2 rounded-full bg-accent"/>}
                    </div>
                    <span className={`text-xs font-bold flex-1 ${existingMode==='skip'?'text-accent':'text-gray-700'}`}>Skip</span>
                    <span className="text-base">⏭</span>
                  </div>
                  <p className="text-[9px] text-gray-400 leading-tight pl-6">Keep existing. Only assign to empty days.</p>
                </button>

                {/* Override */}
                <button type="button" onClick={()=>{setExistingMode('override');setDone(false);}}
                  className={`flex flex-col gap-1.5 px-3 py-3 rounded-xl border-2 transition-all text-left ${existingMode==='override'?'border-orange-500 bg-orange-50 shadow-sm':'border-gray-200 bg-white hover:border-orange-300'}`}>
                  <div className="flex items-center gap-2 w-full">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${existingMode==='override'?'border-orange-500':'border-gray-300'}`}>
                      {existingMode==='override'&&<div className="w-2 h-2 rounded-full bg-orange-500"/>}
                    </div>
                    <span className={`text-xs font-bold flex-1 ${existingMode==='override'?'text-orange-600':'text-gray-700'}`}>Override</span>
                    <span className="text-base">🔄</span>
                  </div>
                  <p className="text-[9px] text-gray-400 leading-tight pl-6">Remove existing shifts, assign the new one.</p>
                </button>

                {/* Add Alongside */}
                <button type="button" onClick={()=>{setExistingMode('add');setDone(false);}}
                  className={`flex flex-col gap-1.5 px-3 py-3 rounded-xl border-2 transition-all text-left ${existingMode==='add'?'border-emerald-500 bg-emerald-50 shadow-sm':'border-gray-200 bg-white hover:border-emerald-300'}`}>
                  <div className="flex items-center gap-2 w-full">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${existingMode==='add'?'border-emerald-500':'border-gray-300'}`}>
                      {existingMode==='add'&&<div className="w-2 h-2 rounded-full bg-emerald-500"/>}
                    </div>
                    <span className={`text-xs font-bold flex-1 ${existingMode==='add'?'text-emerald-700':'text-gray-700'}`}>Add Alongside</span>
                    <span className="text-base">➕</span>
                  </div>
                  <p className="text-[9px] text-gray-400 leading-tight pl-6">Keep existing and add this shift too.</p>
                </button>

              </div>

              {/* Override warning */}
              {existingMode==='override'&&(
                <div className="flex items-start gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2.5">
                  <span className="shrink-0 mt-0.5">⚠️</span>
                  <p className="text-[10px] text-orange-700 leading-relaxed">
                    <strong>Override removes all existing shift assignments</strong> for the selected employees on chosen dates, then assigns the new shift.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Step 3 ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-50 flex-wrap">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${selectedEmpIds.size>0?'bg-accent text-white':'bg-gray-100 text-gray-500'}`}>{selectedEmpIds.size>0?<FaCheck className="text-[9px]"/>:'3'}</div>
            <div className="flex-1"><p className="text-sm font-semibold text-gray-800">Select Employees</p><p className="text-[10px] text-gray-400">Who will receive this shift</p></div>
            <div className="flex items-center gap-2 ml-auto">
              {selectedEmpIds.size>0&&<span className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full font-bold">{selectedEmpIds.size} selected</span>}
              <button onClick={()=>{selectAll();setDone(false);}} className="text-xs font-semibold px-3 py-1.5 bg-gray-100 hover:bg-accent/10 hover:text-accent rounded-xl text-gray-600 transition-all">All ({filteredEmps.length})</button>
              <button onClick={()=>{clearAll();setDone(false);}} className="text-xs font-semibold px-3 py-1.5 bg-gray-100 hover:bg-red-50 hover:text-red-500 rounded-xl text-gray-500 transition-all">Clear</button>
            </div>
          </div>
          <div className="p-5 space-y-3">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[180px]"><FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-xs"/><input value={empSearch} onChange={e=>setEmpSearch(e.target.value)} placeholder="Search by name…" className="w-full border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-accent bg-gray-50"/></div>
              <select value={deptFilter} onChange={e=>setDeptFilter(Number(e.target.value))} className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:border-accent">
                <option value={0}>All Departments</option>
                {departments.map((d:any)=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
              {filteredEmps.map(emp=>{
                const isSel=selectedEmpIds.has(emp.id);
                const existingCount=datesInRange.filter(date=>assignments.some(a=>a.employeeId===emp.id&&a.date===date)).length;
                const willAssign=datesInRange.length-(existingMode==='skip'?existingCount:0);
                return(
                  <button key={emp.id} onClick={()=>{toggleEmp(emp.id);setDone(false);}} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 transition-all text-left ${isSel?'border-accent bg-accent/5 shadow-sm':'border-gray-100 hover:border-accent/30 bg-white'}`}>
                    <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${isSel?'bg-accent border-accent':'border-gray-300'}`}>{isSel&&<FaCheck className="text-white text-[7px]"/>}</div>
                    <div className={`w-8 h-8 rounded-full text-xs flex items-center justify-center font-bold shrink-0 overflow-hidden ${isSel?'bg-accent text-white':'bg-accent/10 text-accent'}`}>{emp.photo?<img src={emp.photo} alt="" className="w-full h-full object-cover rounded-full"/>:emp.name.charAt(0)}</div>
                    <div className="flex-1 min-w-0"><p className={`text-xs font-semibold truncate ${isSel?'text-accent':'text-gray-800'}`}>{emp.name}</p><p className="text-[9px] text-gray-400 truncate">{emp.departmentName}</p></div>
                    {isSel&&datesInRange.length>0&&<span className="text-[9px] font-bold text-white bg-accent rounded-full px-1.5 py-0.5 shrink-0">+{willAssign}</span>}
                  </button>
                );
              })}
              {filteredEmps.length===0&&<div className="col-span-3 flex flex-col items-center py-8 gap-2 text-gray-300"><FaUsers className="text-2xl text-gray-200"/><p className="text-sm">No active employees found.</p></div>}
            </div>
          </div>
        </div>

        {/* ── Step 4 ── */}
        {done?(
          <div className={`rounded-2xl p-6 flex items-center gap-5 bg-gradient-to-r ${
            existingMode==='override'?'from-orange-500 to-amber-500':
            existingMode==='add'?'from-emerald-600 to-teal-500':
            'from-emerald-500 to-green-500'
          }`}>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
              <span className="text-3xl">{existingMode==='override'?'🔄':existingMode==='add'?'➕':'✅'}</span>
            </div>
            <div className="flex-1">
              <p className="text-white font-primary text-xl font-bold">
                {assigned} Shift{assigned!==1?'s':''} {existingMode==='override'?'Overridden!':existingMode==='add'?'Added!':'Created!'}
              </p>
              <p className="text-white/80 text-sm mt-0.5">
                {selectedShift?.name} {existingMode==='override'?'replaced existing shifts for':'assigned to'} {selectedEmpIds.size} employee{selectedEmpIds.size!==1?'s':''} · Go to Weekly Schedule to view.
              </p>
            </div>
            <button onClick={()=>{setDone(false);setSelectedEmpIds(new Set());setAssigned(0);}} className="shrink-0 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors">Assign More</button>
          </div>
        ):(
          <div className={`rounded-2xl border-2 p-5 transition-all ${
            assignmentCount>0
              ? existingMode==='override' ? 'border-orange-400/60 bg-gradient-to-br from-orange-50 to-white'
              : existingMode==='add'      ? 'border-emerald-400/60 bg-gradient-to-br from-emerald-50 to-white'
              :                            'border-accent/40 bg-gradient-to-br from-accent/5 to-white'
              : 'border-gray-200 bg-gray-50'
          }`}>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${assignmentCount>0?'bg-accent text-white':'bg-gray-200 text-gray-400'}`}>4</div>
                  <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400">Summary</p>
                  {assignmentCount>0&&(
                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full font-bold ${
                      existingMode==='override'?'bg-orange-100 text-orange-600':
                      existingMode==='add'?'bg-emerald-100 text-emerald-700':
                      'bg-gray-100 text-gray-500'
                    }`}>
                      {existingMode==='override'?'🔄 Override mode':existingMode==='add'?'➕ Add alongside':'⏭ Skip existing'}
                    </span>
                  )}
                </div>
                {assignmentCount>0?(
                  <div>
                    <p className="text-sm text-gray-700">
                      {existingMode==='override'&&<span className="text-orange-600 font-semibold">Replace shifts for </span>}
                      {existingMode==='add'&&<span className="text-emerald-700 font-semibold">Add alongside shifts for </span>}
                      {existingMode==='skip'&&'Assign '}
                      <span className="font-bold text-accent">{selectedShift?.name}</span>
                      {' to '}<span className="font-bold text-accent">{selectedEmpIds.size}</span> employee{selectedEmpIds.size!==1?'s':''}
                      {' across '}<span className="font-bold text-accent">{datesInRange.length}</span> day{datesInRange.length!==1?'s':''}
                    </p>
                    <p className={`text-xl font-primary font-bold mt-1 ${
                      existingMode==='override'?'text-orange-500':
                      existingMode==='add'?'text-emerald-600':
                      'text-accent'
                    }`}>{assignmentCount} total assignment{assignmentCount!==1?'s':''}</p>
                  </div>
                ):(
                  <p className="text-sm text-gray-400">Select a shift, date range, and at least one employee to continue.</p>
                )}
              </div>
              <button onClick={handleAssign} disabled={assignmentCount===0}
                className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-sm transition-all ${
                  assignmentCount>0
                    ? existingMode==='override'
                      ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-lg shadow-orange-300/40 hover:scale-[1.02]'
                      : existingMode==='add'
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-300/40 hover:scale-[1.02]'
                        : 'bg-accent text-white hover:bg-accent-hover shadow-lg shadow-accent/30 hover:scale-[1.02]'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}>
                <FaLayerGroup className="text-base"/>
                <span>
                  {existingMode==='override'?'🔄 ':existingMode==='add'?'➕ ':''}
                  {assignmentCount>0?`${existingMode==='override'?'Override':'Assign'} ${assignmentCount} Record${assignmentCount!==1?'s':''}` : 'Assign'}
                </span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function HRShifts() {
  const { shifts, assignments, employees, departments, attendance, addShift, updateShift, removeShift, addAssignment, removeAssignment } = useHR();
  const [tab,        setTab]       = useState<'types'|'schedule'|'bulk'|'assignments'>('types');
  const [panel,      setPanel]     = useState(false);
  const [editing,    setEditing]   = useState<Shift|null>(null);
  const [saving,     setSaving]    = useState(false);   // tracks async save
  const [savingDefault, setSavingDefault] = useState(false); // tracks if saving a default shift
  const [deptFilter, setDeptFilter] = useState(0);
  const [weekStart,  setWeekStart]  = useState(getWeekStart(new Date()));

  // ── Default shift detection ──────────────────────────────────────────────
  // Only use database flag — no name-based fallback
  const isDefaultShift = (shift: Shift) => shift.isDefault;

  const shiftCounts = shifts.map(s => ({
    ...s, count: assignments.filter(a=>a.shiftId===s.id).length
  }));

  const handleAddAssignment = (empId:number, date:string, shiftId:number) => {
    const emp   = employees.find(e=>e.id===empId);
    const shift = shifts.find(s=>s.id===shiftId);
    if (!emp||!shift) return;
    addAssignment({ employeeId:empId, employeeName:emp.name, department:emp.departmentName,
      shiftId, shiftName:shift.name, shiftType:shift.type, date, status:'scheduled', note:'', swappedWith:null });
  };

  const filteredAssignments = assignments.filter(a => !deptFilter || employees.find(e=>e.id===a.employeeId)?.department===deptFilter);

  const STATUS_COLOR: Record<string,string> = { scheduled:'bg-blue-100 text-blue-700', completed:'bg-emerald-100 text-emerald-700', missed:'bg-red-100 text-red-600', swapped:'bg-purple-100 text-purple-700' };

  return (
    <div className="flex flex-col -m-6 lg:-m-8">
      {/* Dark header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
            <h1 className="font-primary text-3xl text-gray-900">Shift Management</h1>
          </div>
          {tab==='types' && (
            <button onClick={()=>{ setEditing(null); setPanel(true); }}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors shadow-lg">
              <FaPlus /> New Shift Type
            </button>
          )}
          {(tab==='schedule'||tab==='assignments') && (
            <button onClick={()=>setTab('bulk')}
              className="flex items-center gap-2 border border-accent text-accent font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent hover:text-white transition-colors">
              <FaUsers className="text-xs" /> Bulk Assign
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="flex gap-3 flex-wrap">
          {[
            { l:'Shift Types',  v: shifts.length,                                              c:'text-white'        },
            { l:'Morning',      v: shiftCounts.find(s=>s.type==='morning')?.count??0,          c:'text-amber-400'    },
            { l:'Evening',      v: shiftCounts.find(s=>s.type==='evening')?.count??0,          c:'text-blue-400'     },
            { l:'Night',        v: shiftCounts.find(s=>s.type==='night')?.count??0,            c:'text-indigo-400'   },
            { l:'Rotational',   v: shiftCounts.find(s=>s.type==='rotational')?.count??0,       c:'text-purple-400'   },
            { l:'Flexible',     v: shiftCounts.find(s=>s.type==='flexible')?.count??0,         c:'text-emerald-400'  },
          ].map(s => (
            <div key={s.l} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
              <p className={`font-primary text-xl ${s.c}`}>{s.v}</p>
              <p className="text-gray-400 text-[9px] font-tertiary uppercase tracking-[1px]">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-5">
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit">
          {([['types','Shift Types'],['schedule','Weekly Schedule'],['bulk','Bulk Assign'],['assignments','All Assignments']] as const).map(([t,l]) => (
            <button key={t} onClick={()=>setTab(t)}
              className={`px-5 py-2 rounded-xl font-tertiary uppercase tracking-[2px] text-xs transition-all ${tab===t ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
              {t === 'bulk' && <FaUsers className="inline mr-1.5 text-[10px]" />}
              {l}
            </button>
          ))}
        </div>

        {/* ── Shift Types Tab ── */}
        {tab === 'types' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {shifts.length === 0
              ? <div className="col-span-3 flex flex-col items-center justify-center py-20 gap-4">
                  <FaClock className="text-5xl text-gray-200" />
                  <p className="text-gray-400">No shift types defined yet.</p>
                  <button onClick={()=>setPanel(true)} className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors">
                    <FaPlus /> Create First Shift
                  </button>
                </div>
              : shifts.map(s => (
                <ShiftCard key={s.id} shift={s} isDefault={isDefaultShift(s)}
                  onEdit={()=>{ setEditing(s); setPanel(true); }}
                  onDelete={()=>{ if(confirm(`Delete "${s.name}"?`)) removeShift(s.id); }} />
              ))}
          </div>
        )}

        {/* ── Weekly Schedule Tab ── */}
        {tab === 'schedule' && (
          <WeeklySchedule
            assignments={assignments} shifts={shifts} employees={employees}
            attendance={attendance}
            weekStart={weekStart}
            onWeekChange={d=>{ const dt=new Date(weekStart); dt.setDate(dt.getDate()+d); setWeekStart(dt.toISOString().split('T')[0]); }}
            onAdd={handleAddAssignment}
            onRemove={removeAssignment} />
        )}

        {/* ── Bulk Assign Tab ── */}
        {tab === 'bulk' && (
          <BulkAssign
            shifts={shifts}
            employees={employees}
            departments={departments}
            assignments={assignments}
            onAdd={handleAddAssignment}
            onRemove={removeAssignment}
          />
        )}

        {/* ── All Assignments Tab ── */}
        {tab === 'assignments' && (
          <>
            <div className="flex flex-wrap gap-3">
              <select value={deptFilter} onChange={e=>setDeptFilter(Number(e.target.value))} className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                <option value={0}>All Departments</option>
                {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-gray-50 text-left">
                    {['Employee','Dept','Date','Shift','Time','Type','Status',''].map(h=>(
                      <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {filteredAssignments.length===0
                      ? <tr><td colSpan={8} className="text-center py-12 text-gray-300">No assignments found.</td></tr>
                      : filteredAssignments.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(a=>{
                        const shift = shifts.find(s=>s.id===a.shiftId);
                        const meta  = shift ? SHIFT_TYPE_META[shift.type] : null;
                        return (
                          <tr key={a.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                            <td className="px-4 py-3 font-medium">{a.employeeName}</td>
                            <td className="px-4 py-3 text-xs text-gray-500">{a.department}</td>
                            <td className="px-4 py-3 text-xs">{a.date}</td>
                            <td className="px-4 py-3">
                              {shift && <span className={`flex items-center gap-1.5 text-xs ${meta?.color}`}>
                                <span className={`w-2.5 h-2.5 rounded ${shift.color} inline-block`} />{shift.name}
                              </span>}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500">{shift ? `${fmt12(shift.startTime)} – ${fmt12(shift.endTime)}` : '—'}</td>
                            <td className="px-4 py-3">
                              {meta && <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${meta.bg} ${meta.color}`}>{a.shiftType}</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${STATUS_COLOR[a.status]}`}>{a.status}</span>
                            </td>
                            <td className="px-4 py-3">
                              <button onClick={()=>removeAssignment(a.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                                <FaTrash className="text-xs" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Shift Form Panel */}
      {panel && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={()=>{ if(!saving){ setPanel(false); }}} />
          <div className="relative ml-auto w-full max-w-lg h-full bg-white shadow-2xl flex flex-col">
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h3 className="font-primary text-xl">{editing ? `Edit: ${editing.name}` : 'New Shift Type'}</h3>
              {saving ? (
                <div className="flex items-center gap-2 text-accent text-xs font-tertiary uppercase tracking-[1px]">
                  <span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                  {editing?.isDefault || false ? 'Assigning to all employees…' : 'Saving…'}
                </div>
              ) : (
                <button onClick={()=>setPanel(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes /></button>
              )}
            </div>
            {/* Saving overlay — only shown for default shifts that auto-assign */}
            {saving && savingDefault && (
              <div className="absolute inset-0 bg-white/70 z-20 flex flex-col items-center justify-center gap-3">
                <span className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-medium text-gray-700">Auto-assigning shift…</p>
                <p className="text-xs text-gray-400">Assigning to all active employees for 365 days (1 year)</p>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              <ShiftForm
                initial={editing??undefined}
                saving={saving}
                onSave={async (data) => {
                  setSaving(true);
                  setSavingDefault(!!data.isDefault);
                  try {
                    if (editing) {
                      await updateShift(editing.id, data);
                    } else {
                      await addShift(data);
                    }
                    setPanel(false);
                    setEditing(null);
                  } catch (error) {
                    // Error already shown by addShift/updateShift
                    console.error('Save failed:', error);
                  } finally {
                    setSaving(false);
                    setSavingDefault(false);
                  }
                }}
                onCancel={()=>{ setPanel(false); setEditing(null); }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
