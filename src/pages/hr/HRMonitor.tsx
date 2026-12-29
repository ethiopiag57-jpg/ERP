/**
 * HRMonitor — Live Attendance Monitor
 * Dedicated full-page view of today's real-time attendance.
 * Auto-refreshes every 60 seconds. Filter by department or status.
 */
import { useState, useEffect, useMemo } from 'react';
import { useHR } from '../../context/HRContext';
import { Link } from 'react-router-dom';
import {
  FaUserCheck, FaRegClock, FaCheck, FaTimes,
  FaSyncAlt, FaFilter, FaChevronDown, FaCalendarAlt,
  FaFingerprint, FaArrowRight,
} from 'react-icons/fa';

// ── helpers ───────────────────────────────────────────────────────────────────
function toMin(t: string | null | undefined): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return isNaN(h) || isNaN(m) ? null : h * 60 + m;
}
function todayStr() { return new Date().toISOString().split('T')[0]; }
function elapsedLabel(checkIn: string, nowMins: number): string {
  const ci = toMin(checkIn);
  if (ci === null) return '';
  const diff = nowMins - ci;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const str = h > 0 ? `${h}h ${m}m` : `${m}m`;
  return diff >= 0 ? `${str} in` : 'arriving';
}

type MonitorStatus = 'all' | 'in' | 'done' | 'pending' | 'absent' | 'on_leave';

export default function HRMonitor() {
  const { employees, attendance, assignments, shifts, departments, loadAttendance } = useHR();

  // ── live clock ────────────────────────────────────────────────────────────
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // ── auto-refresh attendance every 60s ────────────────────────────────────
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [refreshing,  setRefreshing]  = useState(false);
  useEffect(() => {
    const refresh = async () => {
      setRefreshing(true);
      await loadAttendance({ date: todayStr() });
      setLastRefresh(new Date());
      setRefreshing(false);
    };
    refresh(); // immediate on mount
    const t = setInterval(refresh, 60_000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line

  const manualRefresh = async () => {
    setRefreshing(true);
    await loadAttendance({ date: todayStr() });
    setLastRefresh(new Date());
    setRefreshing(false);
  };

  // ── filters ───────────────────────────────────────────────────────────────
  const [deptFilter,   setDeptFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState<MonitorStatus>('all');
  const [search,       setSearch]       = useState('');

  const nowMins = now.getHours() * 60 + now.getMinutes();
  const td      = todayStr();

  // ── shift map (today assignments) ────────────────────────────────────────
  const shiftMap = useMemo(() => {
    const map = new Map<number, { shiftName: string; startTime: string; endTime: string; color: string; breakMinutes: number }>();
    assignments.filter(a => a.date === td).forEach(a => {
      const shift = shifts.find(s => s.id === a.shiftId);
      if (shift && !map.has(a.employeeId)) {
        map.set(a.employeeId, {
          shiftName: shift.name, startTime: shift.startTime,
          endTime: shift.endTime, color: shift.color,
          breakMinutes: shift.breakMinutes ?? 0,
        });
      }
    });
    return map;
  }, [assignments, shifts, td]);

  // ── build monitor rows ────────────────────────────────────────────────────
  const allRows = useMemo(() => {
    const active = employees.filter(e => e.status === 'active');
    return active.map(emp => {
      const rec   = attendance.find(a => a.employeeId === emp.id && a.date === td);
      const shift = shiftMap.get(emp.id);

      const [sH = 8,  sM = 0] = shift ? shift.startTime.split(':').map(Number) : [];
      const [eH = 17, eM = 0] = shift ? shift.endTime.split(':').map(Number)   : [];
      const startMins = sH * 60 + sM;
      const endMins   = eH * 60 + eM;
      const dur       = endMins < startMins ? endMins + 1440 - startMins : endMins - startMins;
      const shiftActive = nowMins >= startMins && nowMins <= startMins + dur;

      const elapsed = nowMins - startMins;
      const pct     = shift && dur > 0 ? Math.min(100, Math.max(0, Math.round((elapsed / dur) * 100))) : 0;

      // Determine display status
      let monitorStatus: MonitorStatus;
      if (rec?.checkOut)                                            monitorStatus = 'done';
      else if (rec?.status === 'present' || rec?.status === 'late') monitorStatus = 'in';
      else if (rec?.status === 'absent')                            monitorStatus = 'absent';
      else if (rec?.status === 'on_leave')                          monitorStatus = 'on_leave';
      else                                                          monitorStatus = 'pending';

      return { emp, rec, shift, shiftActive, startMins, endMins, pct, monitorStatus };
    });
  }, [employees, attendance, shiftMap, nowMins, td]);

  // ── counts for chips ──────────────────────────────────────────────────────
  const counts = useMemo(() => ({
    in:       allRows.filter(r => r.monitorStatus === 'in').length,
    done:     allRows.filter(r => r.monitorStatus === 'done').length,
    pending:  allRows.filter(r => r.monitorStatus === 'pending').length,
    absent:   allRows.filter(r => r.monitorStatus === 'absent').length,
    on_leave: allRows.filter(r => r.monitorStatus === 'on_leave').length,
  }), [allRows]);

  // ── filter + sort ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const sortOrder: Record<MonitorStatus, number> = { in: 0, pending: 1, done: 2, absent: 3, on_leave: 4, all: 9 };
    return allRows
      .filter(r => !deptFilter || r.emp.departmentName === deptFilter)
      .filter(r => statusFilter === 'all' || r.monitorStatus === statusFilter)
      .filter(r => !search || r.emp.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => sortOrder[a.monitorStatus] - sortOrder[b.monitorStatus] || a.emp.name.localeCompare(b.emp.name));
  }, [allRows, deptFilter, statusFilter, search]);

  const allDepts = useMemo(() =>
    [...new Set(employees.map(e => e.departmentName))].filter(Boolean).sort()
  , [employees]);

  const STATUS_CHIPS: { id: MonitorStatus; label: string; color: string; count: number }[] = [
    { id: 'all',      label: 'All',      color: 'bg-gray-100 text-gray-600',       count: allRows.length },
    { id: 'in',       label: 'In Now',   color: 'bg-emerald-100 text-emerald-700', count: counts.in      },
    { id: 'pending',  label: 'Pending',  color: 'bg-orange-100 text-orange-600',   count: counts.pending },
    { id: 'done',     label: 'Done',     color: 'bg-blue-100 text-blue-700',       count: counts.done    },
    { id: 'absent',   label: 'Absent',   color: 'bg-red-100 text-red-600',         count: counts.absent  },
    { id: 'on_leave', label: 'On Leave', color: 'bg-purple-100 text-purple-700',   count: counts.on_leave},
  ];

  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <div className="shrink-0 px-6 lg:px-8 pt-6 pb-5 bg-white border-b border-gray-100">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-1">HR Module</p>
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <h1 className="font-primary text-3xl text-gray-900 leading-none">Live Monitor</h1>
            </div>
            <p className="text-gray-400 text-sm mt-1.5 flex items-center gap-2">
              <FaCalendarAlt className="text-xs" />
              {now.toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long' })}
              <span className="font-mono font-semibold text-accent ml-1">
                {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={manualRefresh} disabled={refreshing}
              className="flex items-center gap-1.5 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:border-accent hover:text-accent transition-colors disabled:opacity-40">
              <FaSyncAlt className={`text-[10px] ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link to="/admin/hr-attendance"
              className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
              Attendance <FaArrowRight className="text-[10px]" />
            </Link>
          </div>
        </div>

        {/* Last refresh */}
        <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-2">
          Last refresh: {lastRefresh.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit', second:'2-digit' })}
          {' · '}Auto-refreshes every 60s
        </p>

        {/* KPI strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-4">
          {[
            { label: 'In Now',    value: counts.in,       dot: 'bg-emerald-500 animate-pulse', text: 'text-emerald-600', bg: 'bg-emerald-50',  border: 'border-emerald-200' },
            { label: 'Pending',   value: counts.pending,  dot: 'bg-orange-400',                text: 'text-orange-500',  bg: 'bg-orange-50',   border: 'border-orange-200'  },
            { label: 'Done',      value: counts.done,     dot: 'bg-blue-400',                  text: 'text-blue-600',    bg: 'bg-blue-50',     border: 'border-blue-200'    },
            { label: 'Absent',    value: counts.absent,   dot: 'bg-red-500',                   text: 'text-red-600',     bg: 'bg-red-50',      border: 'border-red-200'     },
            { label: 'On Leave',  value: counts.on_leave, dot: 'bg-purple-400',                text: 'text-purple-600',  bg: 'bg-purple-50',   border: 'border-purple-200'  },
            { label: 'Total',     value: allRows.length,  dot: 'bg-gray-400',                  text: 'text-gray-700',    bg: 'bg-gray-50',     border: 'border-gray-200'    },
          ].map(k => (
            <div key={k.label} className={`${k.bg} border ${k.border} rounded-2xl px-4 py-3 flex items-center gap-3`}>
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${k.dot}`} />
              <div>
                <p className={`font-primary text-2xl leading-none ${k.text}`}>{k.value}</p>
                <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mt-0.5">{k.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── BODY ──────────────────────────────────────────────────────────── */}
      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-4">

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex flex-wrap gap-3 items-center">
          <FaFilter className="text-gray-300 text-sm shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search employee…"
            className="flex-1 min-w-[160px] border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent bg-gray-50" />
          <div className="relative">
            <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
              className="appearance-none border border-gray-200 rounded-xl pl-3 pr-8 py-2 text-sm bg-gray-50 focus:outline-none focus:border-accent">
              <option value="">All Departments</option>
              {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <FaChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none" />
          </div>
          {(search || deptFilter || statusFilter !== 'all') && (
            <button onClick={() => { setSearch(''); setDeptFilter(''); setStatusFilter('all'); }}
              className="text-[10px] font-tertiary uppercase tracking-[1px] text-red-400 hover:text-red-600 border border-red-200 px-3 py-2 rounded-xl hover:bg-red-50 transition-colors flex items-center gap-1">
              <FaTimes className="text-[9px]" /> Clear
            </button>
          )}
          <span className="text-xs text-gray-400 ml-auto">{filtered.length} employees</span>
        </div>

        {/* ── Visualizer ──────────────────────────────────────────────── */}
        {(() => {
          // ── Donut chart data ─────────────────────────────────────────────
          const total = allRows.length || 1;
          const slices = [
            { label: 'In Now',   value: counts.in,       color: '#10b981' },
            { label: 'Done',     value: counts.done,     color: '#3b82f6' },
            { label: 'Pending',  value: counts.pending,  color: '#f97316' },
            { label: 'Absent',   value: counts.absent,   color: '#ef4444' },
            { label: 'On Leave', value: counts.on_leave, color: '#a855f7' },
          ];
          // Build SVG donut arcs (cx=50 cy=50 r=38 strokeWidth=14)
          const R = 38; const CX = 50; const CY = 50; const SW = 14;
          const circ = 2 * Math.PI * R;
          let offset = 0;
          const arcs = slices.map(s => {
            const pct  = s.value / total;
            const dash = pct * circ;
            const arc  = { ...s, dash, offset: circ - offset, pct };
            offset += dash;
            return arc;
          });
          const attendanceRate = Math.round(((counts.in + counts.done) / total) * 100);

          // ── Department bar data ──────────────────────────────────────────
          const deptData = departments.map(dept => {
            const deptEmps = allRows.filter(r => r.emp.departmentName === dept.name);
            const present  = deptEmps.filter(r => r.monitorStatus === 'in' || r.monitorStatus === 'done').length;
            const total_d  = deptEmps.length || 1;
            return { name: dept.name, present, total: total_d, pct: Math.round((present / total_d) * 100) };
          }).filter(d => d.total > 0).sort((a, b) => b.pct - a.pct);

          // ── Hourly check-in data (06–22 → 17 buckets) ───────────────────
          const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06–22
          const hourBuckets = HOURS.map(h => ({
            h,
            label: `${String(h).padStart(2,'0')}:00`,
            count: attendance.filter(a => {
              const ci = toMin(a.checkIn);
              return a.date === todayStr() && ci !== null && Math.floor(ci / 60) === h;
            }).length,
          }));
          const maxBucket = Math.max(...hourBuckets.map(b => b.count), 1);

          // ── Shift timeline data ──────────────────────────────────────────
          // Show unique shifts active today, on a 00–24 h axis
          const timelineShifts = shifts.filter(s => s.isActive).map(s => {
            const start = toMin(s.startTime) ?? 0;
            const end   = toMin(s.endTime)   ?? 0;
            const dur   = end < start ? end + 1440 - start : end - start;
            return { ...s, startMins: start, endMins: end, durMins: dur };
          });
          const dayMins  = 1440;
          const nowPct   = (nowMins / dayMins) * 100;

          return (
            <div className="grid lg:grid-cols-3 gap-4">

              {/* ── 1. Donut + rate ─────────────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-4">Today's Breakdown</p>
                <div className="flex items-center gap-5">
                  {/* SVG Donut */}
                  <div className="relative shrink-0 w-24 h-24">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      {/* Background track */}
                      <circle cx={CX} cy={CY} r={R} fill="none" stroke="#f3f4f6" strokeWidth={SW} />
                      {/* Arcs */}
                      {arcs.map((arc, i) => arc.value > 0 && (
                        <circle key={i} cx={CX} cy={CY} r={R} fill="none"
                          stroke={arc.color} strokeWidth={SW}
                          strokeDasharray={`${arc.dash} ${circ}`}
                          strokeDashoffset={arc.offset}
                          strokeLinecap="butt"
                        />
                      ))}
                    </svg>
                    {/* Centre label */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <p className="font-primary text-xl text-gray-800 leading-none">{attendanceRate}%</p>
                      <p className="text-[8px] font-tertiary uppercase text-gray-400 tracking-[1px]">rate</p>
                    </div>
                  </div>
                  {/* Legend */}
                  <div className="flex flex-col gap-1.5 flex-1">
                    {slices.map(s => (
                      <div key={s.label} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                        <span className="text-xs text-gray-600 flex-1">{s.label}</span>
                        <span className="text-xs font-semibold text-gray-800">{s.value}</span>
                        <span className="text-[9px] text-gray-400 w-8 text-right">{Math.round((s.value/total)*100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── 2. Department bar chart ─────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-4">By Department</p>
                {deptData.length === 0 ? (
                  <p className="text-sm text-gray-300 text-center py-4">No department data</p>
                ) : (
                  <div className="space-y-2.5">
                    {deptData.map(d => (
                      <div key={d.name}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-gray-700 font-medium truncate max-w-[120px]" title={d.name}>{d.name}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-gray-400">{d.present}/{d.total}</span>
                            <span className={`text-xs font-semibold w-10 text-right ${
                              d.pct >= 90 ? 'text-emerald-600' : d.pct >= 70 ? 'text-orange-500' : 'text-red-500'
                            }`}>{d.pct}%</span>
                          </div>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${d.pct}%`,
                              background: d.pct >= 90 ? '#10b981' : d.pct >= 70 ? '#f97316' : '#ef4444',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ── 3. Right column: Hourly heatmap + Shift timeline ─────── */}
              <div className="flex flex-col gap-4">

                {/* Hourly check-in bars */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex-1">
                  <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-3">Check-In Activity</p>
                  <div className="flex items-end gap-px h-14">
                    {hourBuckets.map(b => {
                      const heightPct = (b.count / maxBucket) * 100;
                      const isCurrent = b.h === now.getHours();
                      return (
                        <div key={b.h} className="flex-1 flex flex-col items-center gap-0.5" title={`${b.label}: ${b.count} check-ins`}>
                          <div className="w-full rounded-t-sm transition-all duration-500 relative group"
                            style={{
                              height: `${Math.max(2, heightPct)}%`,
                              background: isCurrent ? '#f97316' : b.count > 0 ? '#10b981' : '#f3f4f6',
                              minHeight: '2px',
                            }}>
                            {b.count > 0 && (
                              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[8px] bg-gray-800 text-white px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                {b.count}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {/* Hour labels — show every 4h */}
                  <div className="flex items-end gap-px mt-1">
                    {hourBuckets.map(b => (
                      <div key={b.h} className="flex-1 text-center">
                        {b.h % 4 === 0 ? (
                          <span className="text-[7px] text-gray-400 font-mono">{String(b.h).padStart(2,'0')}</span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" />Check-ins</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-orange-400 inline-block" />Current hour</span>
                  </div>
                </div>

                {/* Shift timeline */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-3">Shift Timeline</p>
                  <div className="relative">
                    {/* Time axis — 00:00 to 24:00 */}
                    <div className="h-1 bg-gray-100 rounded-full mb-2 relative">
                      {/* Current time marker */}
                      <div
                        className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white shadow z-10"
                        style={{ left: `${nowPct}%` }}
                        title={`Now: ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`}
                      />
                    </div>
                    {/* Hour ticks */}
                    <div className="flex justify-between text-[7px] text-gray-300 font-mono mb-2">
                      {[0,3,6,9,12,15,18,21,24].map(h => (
                        <span key={h}>{String(h).padStart(2,'0')}</span>
                      ))}
                    </div>
                    {/* Shift bars */}
                    <div className="space-y-1.5">
                      {timelineShifts.map(s => {
                        const leftPct  = (s.startMins / dayMins) * 100;
                        const widthPct = Math.min((s.durMins / dayMins) * 100, 100 - leftPct);
                        // Active now?
                        const active = nowMins >= s.startMins && nowMins <= (s.startMins + s.durMins);
                        return (
                          <div key={s.id} className="relative h-5 bg-gray-50 rounded-lg overflow-hidden">
                            <div
                              className="absolute top-0 h-full rounded-lg flex items-center px-1.5 overflow-hidden"
                              style={{ left: `${leftPct}%`, width: `${widthPct}%`,
                                background: `${s.color.replace('bg-','').includes('-') ? '' : ''}`,
                              }}
                            >
                              {/* Use inline gradient matching the Tailwind color semantically */}
                              <div className={`absolute inset-0 ${s.color} opacity-80`} />
                              <span className="relative text-[8px] text-white font-tertiary uppercase tracking-[0.5px] truncate">
                                {s.name.split(' ')[0]}
                              </span>
                            </div>
                            {/* Now marker on bar */}
                            {active && (
                              <div
                                className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-10"
                                style={{ left: `${nowPct}%` }}
                              />
                            )}
                            <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[8px] text-gray-400 font-mono">
                              {s.startTime}–{s.endTime}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {timelineShifts.length === 0 && (
                      <p className="text-xs text-gray-300 text-center py-2">No active shifts defined</p>
                    )}
                    {/* Red now-line label */}
                    <div className="relative mt-1 h-3">
                      <div
                        className="absolute text-[8px] text-red-500 font-mono -translate-x-1/2"
                        style={{ left: `${nowPct}%` }}>
                        {String(now.getHours()).padStart(2,'0')}:{String(now.getMinutes()).padStart(2,'0')}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          );
        })()}

        {/* Status chips */}
        <div className="flex flex-wrap gap-2">
          {STATUS_CHIPS.map(chip => (
            <button key={chip.id} onClick={() => setStatusFilter(chip.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all ${
                statusFilter === chip.id
                  ? `${chip.color} border-current shadow-sm`
                  : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'
              }`}>
              {chip.label}
              <span className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] rounded-full font-bold ${
                statusFilter === chip.id ? 'bg-white/70 text-current' : 'bg-gray-100 text-gray-500'
              }`}>{chip.count}</span>
            </button>
          ))}
        </div>

        {/* Monitor table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-gray-600">Live — Today {td}</span>
            </div>
            <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">
              {filtered.length} / {allRows.length} employees
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-300">
              <FaUserCheck className="text-4xl mx-auto mb-2 opacity-30" />
              <p className="text-sm">No employees match the selected filter.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map(({ emp, rec, shift, pct, monitorStatus }) => {

                const statusDot =
                  monitorStatus === 'in'      ? 'bg-emerald-500 animate-pulse' :
                  monitorStatus === 'pending' ? 'bg-orange-400 animate-pulse'  :
                  monitorStatus === 'done'    ? 'bg-blue-400'                  :
                  monitorStatus === 'absent'  ? 'bg-red-500'                   :
                  monitorStatus === 'on_leave'? 'bg-purple-400'                :
                                               'bg-gray-300';

                const statusLabel =
                  monitorStatus === 'in'      ? (rec?.status === 'late' ? 'Late In' : 'In') :
                  monitorStatus === 'pending' ? 'Pending'  :
                  monitorStatus === 'done'    ? 'Done'     :
                  monitorStatus === 'absent'  ? 'Absent'   :
                  monitorStatus === 'on_leave'? 'On Leave' : '—';

                const badgeCls =
                  statusLabel === 'In'       ? 'bg-emerald-100 text-emerald-700' :
                  statusLabel === 'Late In'  ? 'bg-orange-100 text-orange-700'  :
                  statusLabel === 'Done'     ? 'bg-blue-100 text-blue-700'       :
                  statusLabel === 'Absent'   ? 'bg-red-100 text-red-600'         :
                  statusLabel === 'On Leave' ? 'bg-purple-100 text-purple-700'   :
                  statusLabel === 'Pending'  ? 'bg-orange-50 text-orange-500'    :
                                               'bg-gray-100 text-gray-500';

                const barColor =
                  monitorStatus === 'in'     ? 'bg-emerald-400' :
                  monitorStatus === 'done'   ? 'bg-blue-400'    :
                  monitorStatus === 'absent' ? 'bg-red-300'     :
                                              'bg-gray-200';

                const rowBg =
                  monitorStatus === 'in'     ? 'hover:bg-emerald-50/30' :
                  monitorStatus === 'absent' ? 'bg-red-50/20 hover:bg-red-50/40' :
                                              'hover:bg-gray-50/50';

                return (
                  <div key={emp.id} className={`flex items-center gap-3 px-5 py-3.5 transition-colors ${rowBg}`}>

                    {/* Avatar + dot */}
                    <div className="relative shrink-0">
                      <div className="w-9 h-9 rounded-full bg-accent/20 text-accent text-sm flex items-center justify-center font-bold overflow-hidden">
                        {emp.photo ? <img src={emp.photo} alt="" className="w-full h-full object-cover" /> : emp.name.charAt(0)}
                      </div>
                      <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${statusDot}`} />
                    </div>

                    {/* Name + dept */}
                    <div className="flex-1 min-w-[120px]">
                      <p className="text-sm font-semibold text-gray-800 leading-none">{emp.name}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{emp.departmentName}</p>
                    </div>

                    {/* Fingerprint badge */}
                    {emp.fingerprintId && (
                      <div className="hidden lg:flex items-center gap-1 shrink-0">
                        <FaFingerprint className="text-accent text-[10px]" />
                        <span className="text-[9px] text-gray-400">{emp.fingerprintId}</span>
                      </div>
                    )}

                    {/* Shift pill + times */}
                    <div className="hidden sm:flex flex-col items-end gap-0.5 shrink-0 min-w-[110px]">
                      {shift ? (
                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full text-white ${shift.color}`}>
                          {shift.shiftName}
                        </span>
                      ) : (
                        <span className="text-[9px] text-gray-300 font-tertiary uppercase">No shift</span>
                      )}
                      {shift && (
                        <span className="text-[10px] text-gray-400">{shift.startTime} → {shift.endTime}</span>
                      )}
                    </div>

                    {/* Shift progress bar */}
                    {shift && (
                      <div className="hidden md:block w-20 shrink-0">
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${barColor} rounded-full transition-all duration-500`}
                            style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-[9px] text-gray-400 mt-0.5 text-right">{pct}%</p>
                      </div>
                    )}

                    {/* Check-in / out + elapsed */}
                    <div className="text-right shrink-0 min-w-[110px]">
                      {rec?.checkIn ? (
                        <p className="text-xs font-medium text-gray-700 flex items-center justify-end gap-1">
                          <FaCheck className="text-emerald-500 text-[9px]" /> {rec.checkIn}
                        </p>
                      ) : (
                        <p className="text-[10px] text-gray-300">—</p>
                      )}
                      {rec?.checkOut ? (
                        <p className="text-xs text-gray-400 flex items-center justify-end gap-1">
                          <FaTimes className="text-[9px]" /> {rec.checkOut}
                        </p>
                      ) : rec?.checkIn ? (
                        <p className="text-[9px] text-emerald-600 flex items-center justify-end gap-1 mt-0.5">
                          <FaRegClock className="text-[8px] animate-pulse" />
                          {elapsedLabel(rec.checkIn, nowMins)}
                        </p>
                      ) : null}
                      {rec?.lateMinutes && rec.lateMinutes > 0 ? (
                        <p className="text-[9px] text-red-400">{rec.lateMinutes}m late</p>
                      ) : null}
                    </div>

                    {/* Status badge */}
                    <div className="shrink-0 w-20 text-right">
                      <span className={`inline-block text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full ${badgeCls}`}>
                        {statusLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="px-5 py-3 border-t border-gray-50 bg-gray-50/60 flex flex-wrap gap-x-5 gap-y-1 text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />In Now = checked in, no checkout</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-400 inline-block" />Pending = shift started, no punch yet</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />Done = checked out</span>
            <span className="ml-auto flex items-center gap-1">
              <FaSyncAlt className={`text-[8px] ${refreshing ? 'animate-spin text-accent' : 'text-gray-300'}`} />
              Auto-refresh every 60s
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
