/**
 * HRCalendar — Work Calendar
 * Shows holidays, weekends, leave requests, and attendance summary.
 * Tabs: Calendar | Holidays & Weekends | Attendance Summary
 */
import { useState, useEffect, useCallback } from 'react';
import { useHR, DEFAULT_HOLIDAYS } from '../../context/HRContext';
import type { ApiPublicHoliday } from '../../api';
import {
  FaChevronLeft, FaChevronRight, FaCalendarAlt, FaUmbrellaBeach,
  FaSync, FaPlus, FaTrash, FaCog, FaCheck, FaExclamationTriangle,
  FaUserCheck, FaUserTimes, FaRegClock,
} from 'react-icons/fa';

function daysInMonth(y: number, m: number) { return new Date(y, m, 0).getDate(); }
function firstDay(y: number, m: number)    { return new Date(y, m - 1, 1).getDay(); }
function p2(n: number)                     { return String(n).padStart(2, '0'); }
function hKey(h: ApiPublicHoliday)         { return h.recurring ? h.date.slice(5) : h.date; }

type Tab = 'calendar' | 'holidays' | 'attendance';

interface DayInfo {
  date: string;
  holiday: string | null;
  isWeekend: boolean;
  leaves: { name: string; type: string; status: string }[];
  present: number; late: number; absent: number; onLeave: number;
}

export default function HRCalendar() {
  const { employees, leaves, attendance, loadAttendance,
    holidays, weekendDays, loadHolidays, saveHoliday,
    deleteHoliday, bulkSaveHolidays, saveWeekendDays } = useHR();

  const today = new Date();
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [tab, setTab]     = useState<Tab>('calendar');
  const [sel, setSel]     = useState<string | null>(null);
  const [loadingAtt, setLoadingAtt] = useState(false);
  const [newDate, setNewDate]   = useState('');
  const [newName, setNewName]   = useState('');
  const [recur, setRecur]       = useState(true);
  const [saving, setSaving]     = useState(false);
  const [msg, setMsg]           = useState<'ok'|'err'|null>(null);

  const todayISO = today.toISOString().split('T')[0];
  const totalDays = daysInMonth(year, month);
  const fd        = firstDay(year, month);
  const monthStr  = `${year}-${p2(month)}`;

  const MONTHS  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DLBL    = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const DFULL   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  useEffect(() => { loadHolidays(); }, []); // eslint-disable-line
  useEffect(() => {
    setLoadingAtt(true);
    loadAttendance({ month: monthStr }).finally(() => setLoadingAtt(false));
  }, [monthStr]); // eslint-disable-line

  function flash(r: 'ok'|'err') { setMsg(r); setTimeout(() => setMsg(null), 2500); }

  async function addHol() {
    if (!newDate || !newName.trim()) return;
    setSaving(true);
    try { await saveHoliday({ name: newName.trim(), date: newDate, recurring: recur }); setNewDate(''); setNewName(''); flash('ok'); }
    catch { flash('err'); } finally { setSaving(false); }
  }
  async function delHol(id: number) {
    setSaving(true);
    try { await deleteHoliday(id); flash('ok'); } catch { flash('err'); } finally { setSaving(false); }
  }
  async function resetDef() {
    setSaving(true);
    try { await bulkSaveHolidays(DEFAULT_HOLIDAYS.map(h => ({ name: h.name, date: h.date, recurring: h.recurring }))); flash('ok'); }
    catch { flash('err'); } finally { setSaving(false); }
  }
  async function toggleWk(d: number) {
    const next = weekendDays.includes(d) ? weekendDays.filter(x => x !== d) : [...weekendDays, d];
    setSaving(true);
    try { await saveWeekendDays(next); flash('ok'); } catch { flash('err'); } finally { setSaving(false); }
  }

  const buildDayMap = useCallback((): Map<string, DayInfo> => {
    const map = new Map<string, DayInfo>();
    for (let d = 1; d <= totalDays; d++) {
      const date = `${year}-${p2(month)}-${p2(d)}`;
      const mmdd = `${p2(month)}-${p2(d)}`;
      const dow  = new Date(date + 'T00:00:00').getDay();
      const hol  = holidays.find(h => h.is_active !== false && (hKey(h) === mmdd || hKey(h) === date));
      map.set(date, { date, holiday: hol?.name ?? null, isWeekend: weekendDays.includes(dow), leaves: [], present: 0, late: 0, absent: 0, onLeave: 0 });
    }
    leaves.forEach(l => {
      if (l.status === 'rejected') return;
      const emp = employees.find(e => e.id === l.employeeId);
      if (!emp) return;
      for (let d = new Date(l.startDate); d <= new Date(l.endDate); d.setDate(d.getDate() + 1)) {
        map.get(d.toISOString().split('T')[0])?.leaves.push({ name: emp.name, type: l.leaveTypeName, status: l.status });
      }
    });
    attendance.forEach(a => {
      const dd = map.get(a.date);
      if (!dd) return;
      if (a.status === 'present') dd.present++;
      else if (a.status === 'late') dd.late++;
      else if (a.status === 'absent') dd.absent++;
      else if (a.status === 'on_leave') dd.onLeave++;
    });
    return map;
  }, [year, month, totalDays, leaves, employees, attendance, holidays, weekendDays]);

  const data = buildDayMap();

  let workDays = 0, wkndCount = 0, holCount = 0;
  let totPresent = 0, totLate = 0, totAbsent = 0, totLeave = 0;
  for (let d = 1; d <= totalDays; d++) {
    const dd = data.get(`${year}-${p2(month)}-${p2(d)}`)!;
    if (dd.holiday) holCount++;
    else if (dd.isWeekend) wkndCount++;
    else workDays++;
    totPresent += dd.present; totLate += dd.late; totAbsent += dd.absent;
    totLeave += dd.leaves.filter(l => l.status === 'approved').length;
  }

  const prevMo = () => { if (month === 1) { setYear(y => y - 1); setMonth(12); } else setMonth(m => m - 1); };
  const nextMo = () => { if (month === 12) { setYear(y => y + 1); setMonth(1); } else setMonth(m => m + 1); };
  const selDay = sel ? data.get(sel) : null;

  const lChip = (s: string) => s === 'approved' ? 'bg-blue-100 text-blue-700' : s === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500';

  return (
    <div className="flex flex-col -m-6 lg:-m-8">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
        <h1 className="font-primary text-3xl text-gray-900 flex items-center gap-3"><FaCalendarAlt className="text-accent text-2xl" /> Work Calendar</h1>
        <p className="text-gray-400 text-sm mt-1">Holidays · Weekends · Leave overview · Attendance summary</p>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit mt-4">
          {([['calendar','Calendar'],['holidays','Holidays & Weekends'],['attendance','Attendance Summary']] as [Tab,string][]).map(([t,l]) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-xl font-tertiary uppercase tracking-[2px] text-xs transition-all ${tab===t?'bg-white shadow text-accent':'text-gray-400 hover:text-gray-600'}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-5">
        {/* Monthly KPIs */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {[
            { label:'Total Days',      value:totalDays,  color:'text-gray-700',    bg:'bg-white border border-gray-100' },
            { label:'Working Days',    value:workDays,   color:'text-emerald-600', bg:'bg-emerald-50 border border-emerald-100' },
            { label:'Weekends',        value:wkndCount,  color:'text-red-400',     bg:'bg-red-50 border border-red-100' },
            { label:'Public Holidays', value:holCount,   color:'text-yellow-600',  bg:'bg-yellow-50 border border-yellow-100' },
            { label:'On Leave',        value:totLeave,   color:'text-blue-600',    bg:'bg-blue-50 border border-blue-100' },
            { label:'Payroll Days',    value:Math.max(0,workDays-holCount), color:'text-accent', bg:'bg-accent/5 border border-accent/20' },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl px-3 py-3 text-center`}>
              <p className={`font-primary text-2xl ${k.color}`}>{k.value}</p>
              <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mt-0.5 leading-tight">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Month nav */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <button onClick={prevMo} className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center hover:border-accent/40 hover:text-accent transition-colors"><FaChevronLeft className="text-xs"/></button>
            <h2 className="font-primary text-xl text-gray-800 min-w-[210px] text-center">{MONTHS[month-1]} {year}</h2>
            <button onClick={nextMo} className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center hover:border-accent/40 hover:text-accent transition-colors"><FaChevronRight className="text-xs"/></button>
            <button onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()+1); }} className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent hover:underline px-2">Today</button>
            {loadingAtt && <FaSync className="animate-spin text-accent text-xs"/>}
          </div>
          <div className="flex items-center gap-3 flex-wrap text-[10px] font-tertiary">
            {[{c:'bg-emerald-400',l:'Working'},{c:'bg-red-300',l:'Weekend'},{c:'bg-yellow-400',l:'Holiday'},{c:'bg-blue-400',l:'Leave'},{c:'bg-orange-300',l:'Late'},{c:'bg-red-400',l:'Absent'}].map(k=>(
              <span key={k.l} className="flex items-center gap-1.5 text-gray-500 uppercase tracking-[1px]"><span className={`w-2.5 h-2.5 rounded-full ${k.c}`}/>{k.l}</span>
            ))}
          </div>
        </div>

        {/* ── CALENDAR TAB ─────────────────────────────────────────────── */}
        {tab === 'calendar' && (
          <>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="grid grid-cols-7 border-b border-gray-100">
                {DLBL.map((d,i) => (
                  <div key={d} className={`py-3 text-center text-[10px] font-tertiary uppercase tracking-[2px] ${weekendDays.includes(i)?'text-red-400':'text-gray-400'}`}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {Array.from({length:fd}).map((_,i) => <div key={`e${i}`} className="min-h-[90px] border-b border-r border-gray-50 bg-gray-50/30"/>)}
                {Array.from({length:totalDays}).map((_,i) => {
                  const d   = i + 1;
                  const key = `${year}-${p2(month)}-${p2(d)}`;
                  const dd  = data.get(key)!;
                  const isToday = key === todayISO;
                  const isSel   = key === sel;
                  const bg = isSel?'bg-accent/5 ring-2 ring-inset ring-accent/20':isToday?'bg-blue-50/60':dd.holiday?'bg-yellow-50/50':dd.isWeekend?'bg-red-50/30':'hover:bg-emerald-50/20';
                  const total = dd.present + dd.late + dd.absent + dd.onLeave;
                  const pct   = total > 0 ? Math.round((dd.present+dd.late)/total*100) : null;
                  return (
                    <div key={key} onClick={() => setSel(isSel?null:key)}
                      className={`min-h-[90px] border-b border-r border-gray-100 p-1.5 cursor-pointer transition-colors ${bg}`}>
                      <div className="flex items-start justify-between mb-1">
                        <span className={`text-sm font-bold w-6 h-6 flex items-center justify-center rounded-full ${isToday?'bg-accent text-white':dd.holiday?'text-yellow-700':dd.isWeekend?'text-red-400':'text-gray-700'}`}>{d}</span>
                        {dd.holiday && <span className="text-[7px] bg-yellow-100 text-yellow-700 px-1 py-0.5 rounded truncate max-w-[60px]">🎉</span>}
                        {pct !== null && <span className={`text-[8px] font-bold ${pct>=80?'text-emerald-600':pct>=50?'text-orange-500':'text-red-500'}`}>{pct}%</span>}
                      </div>
                      {dd.holiday && <div className="text-[7px] text-yellow-700 truncate font-tertiary mb-0.5">{dd.holiday}</div>}
                      {dd.leaves.slice(0,1).map((l,idx) => <div key={idx} className={`text-[7px] px-1 py-0.5 rounded mb-0.5 truncate font-tertiary ${lChip(l.status)}`}><FaUmbrellaBeach className="inline mr-0.5 text-[6px]"/>{l.name}</div>)}
                      {dd.leaves.length>1 && <div className="text-[7px] text-blue-400 font-tertiary">+{dd.leaves.length-1}</div>}
                      {total > 0 && (
                        <div className="flex gap-0.5 mt-1 flex-wrap">
                          {dd.present>0 && <span className="text-[7px] bg-emerald-100 text-emerald-700 px-1 rounded font-bold">{dd.present}✓</span>}
                          {dd.late>0    && <span className="text-[7px] bg-orange-100 text-orange-600 px-1 rounded font-bold">{dd.late}⏰</span>}
                          {dd.absent>0  && <span className="text-[7px] bg-red-100 text-red-600 px-1 rounded font-bold">{dd.absent}✗</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Day detail */}
            {selDay && (
              <div className="bg-white rounded-2xl border border-accent/20 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-primary text-lg text-gray-800">{new Date(selDay.date+'T00:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h3>
                  <button onClick={() => setSel(null)} className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 text-xs">✕</button>
                </div>
                {selDay.holiday && <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-2 text-sm text-yellow-700">🎉 Public Holiday: <strong>{selDay.holiday}</strong></div>}
                {selDay.isWeekend && !selDay.holiday && <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-2 text-sm text-red-400">📅 Weekend — Day Off</div>}
                {!selDay.isWeekend && !selDay.holiday && <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2 text-sm text-emerald-700 flex items-center gap-2"><FaCheck className="text-xs"/> Working Day</div>}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2 flex items-center gap-1"><FaUmbrellaBeach className="text-blue-400"/> Leaves ({selDay.leaves.length})</p>
                    {selDay.leaves.length === 0 ? <p className="text-xs text-gray-300">No leaves</p> : selDay.leaves.map((l,i) => (
                      <div key={i} className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl mb-1 ${lChip(l.status)}`}><span className="font-medium">{l.name}</span><span className="ml-2 opacity-70">{l.type}</span></div>
                    ))}
                  </div>
                  <div>
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2 flex items-center gap-1"><FaCog className="text-accent"/> Attendance</p>
                    <div className="flex gap-2 flex-wrap">
                      {selDay.present>0 && <span className="text-xs bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-xl font-semibold">{selDay.present} Present</span>}
                      {selDay.late>0    && <span className="text-xs bg-orange-100 text-orange-600 px-3 py-1.5 rounded-xl font-semibold">{selDay.late} Late</span>}
                      {selDay.absent>0  && <span className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded-xl font-semibold">{selDay.absent} Absent</span>}
                      {selDay.present+selDay.late+selDay.absent === 0 && <p className="text-xs text-gray-300">No records</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── HOLIDAYS & WEEKENDS TAB ──────────────────────────────────── */}
        {tab === 'holidays' && (
          <div className="space-y-5">
            {/* Save status */}
            {saving && <div className="flex items-center gap-2 text-xs text-accent"><FaSync className="animate-spin"/> Saving…</div>}
            {msg === 'ok'  && <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl"><FaCheck/> Saved successfully</div>}
            {msg === 'err' && <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 px-4 py-2 rounded-xl"><FaExclamationTriangle/> Save failed — check connection</div>}

            <div className="grid md:grid-cols-2 gap-5">
              {/* Weekend / off days */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-primary text-base text-gray-800">Weekend / Off Days</h3>
                  <span className="text-[10px] font-tertiary bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{7-weekendDays.length} work days/week</span>
                </div>
                <p className="text-[10px] text-gray-400">Days your organisation does not work. Excluded from payroll calculations.</p>
                {DFULL.map((name, i) => {
                  const isOff = weekendDays.includes(i);
                  return (
                    <button key={name} onClick={() => toggleWk(i)} disabled={saving}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border transition-all ${isOff?'bg-red-50 border-red-200 text-red-700':'bg-gray-50 border-gray-200 text-gray-600 hover:bg-white'} disabled:opacity-50`}>
                      <div className="flex items-center gap-3">
                        <span className={`w-4 h-4 rounded border flex items-center justify-center text-[9px] ${isOff?'bg-red-500 border-red-500 text-white':'border-gray-300 bg-white'}`}>{isOff&&<FaCheck/>}</span>
                        <span className="text-sm font-medium">{name}</span>
                      </div>
                      <span className={`text-[10px] font-tertiary uppercase px-2 py-0.5 rounded-full ${isOff?'bg-red-100 text-red-600':'bg-emerald-100 text-emerald-600'}`}>{isOff?'Off':'Work'}</span>
                    </button>
                  );
                })}
              </div>

              {/* Add holiday */}
              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                  <h3 className="font-primary text-base text-gray-800">Add Public Holiday</h3>
                  <input type="date" value={newDate} onChange={e=>setNewDate(e.target.value)} className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-accent"/>
                  <input type="text" value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Holiday name (e.g. Ethiopian New Year)" className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-accent"/>
                  <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                    <input type="checkbox" checked={recur} onChange={e=>setRecur(e.target.checked)} className="w-4 h-4 rounded"/>
                    Recurring yearly (same date every year)
                  </label>
                  <button onClick={addHol} disabled={saving||!newDate||!newName.trim()} className="w-full flex items-center justify-center gap-2 bg-accent text-white text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 rounded-xl hover:bg-accent-hover disabled:opacity-40 transition-colors">
                    <FaPlus className="text-[10px]"/> Add Holiday
                  </button>
                </div>

                {/* Registered holidays */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-primary text-base text-gray-800">Registered Holidays ({holidays.filter(h=>h.is_active!==false).length})</h3>
                    <button onClick={resetDef} disabled={saving} className="text-[10px] font-tertiary uppercase text-gray-400 hover:text-accent transition-colors disabled:opacity-40">Reset to Ethiopian Defaults</button>
                  </div>
                  {holidays.length === 0 ? <p className="text-xs text-gray-300 italic">No holidays yet.</p> : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {holidays.map(h => (
                        <div key={h.id||h.date} className="flex items-center justify-between bg-yellow-50 border border-yellow-100 rounded-xl px-3 py-2">
                          <div>
                            <p className="text-xs font-semibold text-gray-800">{h.name}</p>
                            <p className="text-[10px] text-gray-400 font-mono">{h.recurring?`Every ${h.date.slice(5)}`:h.date}{h.recurring&&<span className="ml-1 text-yellow-600">· Yearly</span>}</p>
                          </div>
                          <button onClick={()=>delHol(h.id)} disabled={saving||!h.id} className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30">
                            <FaTrash className="text-[9px]"/>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── ATTENDANCE SUMMARY TAB ───────────────────────────────────── */}
        {tab === 'attendance' && (
          <div className="space-y-4">
            {/* Monthly attendance KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {icon:FaUserCheck, label:'Present',  value:totPresent, color:'text-emerald-600', bg:'bg-emerald-50 border border-emerald-100'},
                {icon:FaRegClock,  label:'Late',      value:totLate,    color:'text-orange-500',  bg:'bg-orange-50 border border-orange-100'},
                {icon:FaUserTimes, label:'Absent',    value:totAbsent,  color:'text-red-500',     bg:'bg-red-50 border border-red-100'},
                {icon:FaUmbrellaBeach, label:'On Leave',value:totLeave,  color:'text-blue-500',    bg:'bg-blue-50 border border-blue-100'},
              ].map(k => (
                <div key={k.label} className={`${k.bg} rounded-2xl px-4 py-3 flex items-center gap-3`}>
                  <k.icon className={`text-2xl ${k.color}`}/>
                  <div>
                    <p className={`font-primary text-2xl ${k.color}`}>{k.value}</p>
                    <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400">{k.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Day-by-day attendance list */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-700">Daily Breakdown — {MONTHS[month-1]} {year}</p>
                {loadingAtt && <FaSync className="animate-spin text-accent text-xs"/>}
              </div>
              <div className="divide-y divide-gray-50">
                {Array.from(data.entries()).filter(([,dd]) => dd.present+dd.late+dd.absent+dd.onLeave>0||dd.holiday||dd.leaves.length>0).map(([key,dd]) => {
                  const dateObj = new Date(key+'T00:00:00');
                  const total   = dd.present+dd.late+dd.absent+dd.onLeave;
                  const attPct  = total>0 ? Math.round((dd.present+dd.late)/total*100) : null;
                  return (
                    <div key={key} className={`px-5 py-3 hover:bg-gray-50 transition-colors ${key===todayISO?'bg-blue-50/40':''}`}>
                      <div className="flex items-start gap-4">
                        <div className="w-12 shrink-0 text-center">
                          <div className={`text-xl font-primary ${key===todayISO?'text-accent':'text-gray-700'}`}>{dateObj.getDate()}</div>
                          <div className="text-[9px] text-gray-400 font-tertiary uppercase">{dateObj.toLocaleDateString('en-GB',{weekday:'short'})}</div>
                        </div>
                        <div className="flex-1 flex flex-wrap items-center gap-1.5">
                          {dd.holiday && <span className="text-[10px] px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 font-tertiary">🎉 {dd.holiday}</span>}
                          {dd.isWeekend && !dd.holiday && <span className="text-[10px] px-2 py-1 rounded-full bg-gray-100 text-gray-400 font-tertiary">📅 Weekend</span>}
                          {dd.present>0 && <span className="text-[10px] px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 font-semibold">{dd.present} Present</span>}
                          {dd.late>0    && <span className="text-[10px] px-2 py-1 rounded-full bg-orange-100 text-orange-600 font-semibold">{dd.late} Late</span>}
                          {dd.absent>0  && <span className="text-[10px] px-2 py-1 rounded-full bg-red-100 text-red-600 font-semibold">{dd.absent} Absent</span>}
                          {dd.leaves.filter(l=>l.status==='approved').length>0 && <span className="text-[10px] px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-tertiary"><FaUmbrellaBeach className="inline mr-1 text-[8px]"/>{dd.leaves.filter(l=>l.status==='approved').length} Leave</span>}
                        </div>
                        {attPct !== null && (
                          <div className="shrink-0 text-right">
                            <span className={`text-sm font-bold ${attPct>=80?'text-emerald-600':attPct>=50?'text-orange-500':'text-red-500'}`}>{attPct}%</span>
                            <p className="text-[9px] text-gray-400 font-tertiary">att. rate</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {[...data.values()].every(dd => dd.present+dd.late+dd.absent+dd.onLeave===0 && !dd.holiday && !dd.leaves.length) && (
                  <div className="px-5 py-10 text-center text-gray-300">
                    <FaCalendarAlt className="text-4xl mx-auto mb-2 opacity-30"/>
                    <p className="text-sm">No attendance records for {MONTHS[month-1]} {year}</p>
                    <p className="text-xs mt-1">Use HR → Attendance to add records</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
