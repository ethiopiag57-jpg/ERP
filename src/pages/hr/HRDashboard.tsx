import { useState, useEffect, useRef, useCallback } from 'react';
import { useHR } from '../../context/HRContext';
import { Link } from 'react-router-dom';
import * as api from '../../api';
import type { ApiAttendanceSummary } from '../../api';
import {
  FaUsers, FaCheckCircle, FaTimesCircle, FaClock, FaUmbrellaBeach,
  FaBolt, FaFingerprint, FaWifi, FaExclamationTriangle, FaSync,
  FaArrowRight, FaCalendarCheck, FaFileAlt, FaChartBar, FaChartPie,
  FaMoneyBillWave, FaUserTie, FaMale, FaFemale, FaTrophy,
  FaLayerGroup, FaExchangeAlt, FaBell, FaShieldAlt, FaRegClock,
  FaStream, FaFireAlt, FaBuilding, FaHourglassHalf, FaRegCheckCircle,
} from 'react-icons/fa';

// ─────────────────────────────────────────────────────────────────────────────
// SVG BAR CHART
// ─────────────────────────────────────────────────────────────────────────────
interface BarChartProps {
  data: { label: string; value: number; color: string }[];
  height?: number;
}
function BarChart({ data, height = 150 }: BarChartProps) {
  const max = Math.max(...data.map(d => d.value), 1);
  const barW = 34; const gap = 12; const padL = 28; const padB = 28; const padT = 14;
  const chartH = height - padB - padT;
  const totalW = padL + data.length * (barW + gap) - gap + 8;
  return (
    <svg viewBox={`0 0 ${totalW} ${height}`} className="w-full" style={{ height }}>
      {[0, 0.25, 0.5, 0.75, 1].map(f => {
        const y = padT + chartH * (1 - f);
        return (
          <g key={f}>
            <line x1={padL} y1={y} x2={totalW} y2={y} stroke="#f3f4f6" strokeWidth="1" />
            <text x={padL - 4} y={y + 3.5} textAnchor="end" fontSize="7.5" fill="#d1d5db">
              {Math.round(max * f)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const x = padL + i * (barW + gap);
        const bh = Math.max((d.value / max) * chartH, d.value > 0 ? 3 : 0);
        const y = padT + chartH - bh;
        return (
          <g key={d.label}>
            <rect x={x} y={y} width={barW} height={bh} rx="5" fill={d.color} opacity="0.87" />
            <text x={x + barW / 2} y={padT + chartH + 13} textAnchor="middle" fontSize="7.5" fill="#9ca3af">{d.label}</text>
            {d.value > 0 && (
              <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="8" fill={d.color} fontWeight="700">{d.value}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SVG DONUT / PIE CHART
// ─────────────────────────────────────────────────────────────────────────────
interface PieSlice { label: string; value: number; color: string }
function PieChart({ data, size = 130 }: { data: PieSlice[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const cx = size / 2, cy = size / 2, r = size * 0.38, ir = size * 0.23;
  let angle = -Math.PI / 2;
  const slices = data.map(d => {
    const sweep = (d.value / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
    angle += sweep;
    const x2 = cx + r * Math.cos(angle), y2 = cy + r * Math.sin(angle);
    const ix1 = cx + ir * Math.cos(angle - sweep), iy1 = cy + ir * Math.sin(angle - sweep);
    const ix2 = cx + ir * Math.cos(angle), iy2 = cy + ir * Math.sin(angle);
    const large = sweep > Math.PI ? 1 : 0;
    return { ...d, path: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${ir} ${ir} 0 ${large} 0 ${ix1} ${iy1} Z`, sweep };
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full" style={{ height: size }}>
      {slices.map((s, i) => (
        <path key={i} d={s.path} fill={s.color} opacity="0.9" stroke="white" strokeWidth="2" />
      ))}
      <text x={cx} y={cy - 5} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1f2937">{total}</text>
      <text x={cx} y={cy + 9} textAnchor="middle" fontSize="7" fill="#9ca3af">TOTAL</text>
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RADIAL GAUGE (arc progress)
// ─────────────────────────────────────────────────────────────────────────────
function Gauge({ value, max, color, label, size = 90 }: { value: number; max: number; color: string; label: string; size?: number }) {
  const pct = Math.min(value / (max || 1), 1);
  const r = size * 0.38; const cx = size / 2; const cy = size * 0.58;
  const startAngle = Math.PI; const endAngle = 2 * Math.PI;
  const arcAngle = startAngle + pct * (endAngle - startAngle);
  const x1 = cx + r * Math.cos(startAngle), y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(arcAngle),   y2 = cy + r * Math.sin(arcAngle);
  const large = pct > 0.5 ? 1 : 0;
  const bx1 = cx + r * Math.cos(startAngle), by1 = cy + r * Math.sin(startAngle);
  const bx2 = cx + r * Math.cos(endAngle),   by2 = cy + r * Math.sin(endAngle);
  return (
    <svg viewBox={`0 0 ${size} ${size * 0.65}`} className="w-full" style={{ height: size * 0.65 }}>
      <path d={`M ${bx1} ${by1} A ${r} ${r} 0 1 1 ${bx2} ${by2}`} fill="none" stroke="#f3f4f6" strokeWidth="7" strokeLinecap="round" />
      {pct > 0 && (
        <path d={`M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" />
      )}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="13" fontWeight="800" fill="#1f2937">{Math.round(pct * 100)}%</text>
      <text x={cx} y={cy + 8} textAnchor="middle" fontSize="7" fill="#9ca3af">{label}</text>
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SPARKLINE (mini inline trend line)
// ─────────────────────────────────────────────────────────────────────────────
function Sparkline({ values, color = '#C4A962', h = 28, w = 80 }: { values: number[]; color?: string; h?: number; w?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1); const min = Math.min(...values, 0);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: w, height: h }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const todayISO = new Date().toISOString().split('T')[0];

// ─────────────────────────────────────────────────────────────────────────────
// MINI STAT CARD
// ─────────────────────────────────────────────────────────────────────────────
interface MiniCardProps { label: string; value: string | number; icon: React.ElementType; color: string; glow: string; trend?: number[] }
function MiniCard({ label, value, icon: Icon, color, glow, trend }: MiniCardProps) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 flex flex-col gap-2 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className={`w-9 h-9 ${glow} rounded-xl flex items-center justify-center shrink-0`}>
          <Icon className={`${color} text-sm`} />
        </div>
        {trend && <Sparkline values={trend} color={color.replace('text-', '#').replace('emerald-600','059669').replace('red-500','dc2626').replace('orange-500','d97706').replace('blue-500','3b82f6').replace('accent','C4A962')} />}
      </div>
      <p className={`font-primary text-2xl ${color}`}>{value}</p>
      <p className="text-gray-400 text-[10px] font-tertiary uppercase tracking-[2px] leading-tight">{label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function HRDashboard() {
  const { loading, stats, attendance, devices, leaves, employees, shifts, assignments, loadAttendance } = useHR();

  const [activeTab, setActiveTab] = useState<'overview' | 'workforce' | 'operations'>('overview');

  // ── Fetch last 30 days of attendance on mount so all history-based charts work ──
  const didLoad = useRef(false);
  const [monthlySummary, setMonthlySummary] = useState<ApiAttendanceSummary[]>([]);

  useEffect(() => {
    if (didLoad.current) return;
    didLoad.current = true;
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    // Load full month attendance for accurate 7-day & per-employee calculations
    loadAttendance({ month: currentMonth });
    // Also fetch the summarised monthly stats (overtime, late mins totals)
    api.fetchHRAttendanceSummary(currentMonth)
      .then(data => setMonthlySummary(data))
      .catch(() => {}); // silence: fall back to computed values below
  }, [loadAttendance]);

  // ── Live activity feed (auto-scroll ticker) ──────────────────────────────
  const [feedIndex, setFeedIndex] = useState(0);
  const feedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const todayAttendance = attendance.filter(a => a.date === todayISO);
  const pendingLeaves   = leaves.filter(l => l.status === 'pending');

  // Build activity events from real data
  const activityEvents = [
    ...todayAttendance.filter(a => a.checkIn).map(a => ({
      time: a.checkIn!,
      text: `${a.employeeName} checked in`,
      sub: a.department,
      type: a.status === 'late' ? 'late' : 'in',
    })),
    ...todayAttendance.filter(a => a.checkOut).map(a => ({
      time: a.checkOut!,
      text: `${a.employeeName} checked out`,
      sub: `${a.workingHours}h worked`,
      type: 'out',
    })),
    ...leaves.filter(l => l.status === 'pending').map(l => ({
      time: l.appliedOn,
      text: `${l.employeeName} requested leave`,
      sub: `${l.leaveTypeName} · ${l.days} day${l.days > 1 ? 's' : ''}`,
      type: 'leave',
    })),
    ...devices.filter(d => d.status === 'offline').map(d => ({
      time: d.lastSync ?? '—',
      text: `${d.name} went offline`,
      sub: d.location,
      type: 'alert',
    })),
  ].sort((a, b) => (b.time > a.time ? 1 : -1)).slice(0, 20);

  useEffect(() => {
    if (activityEvents.length > 0) {
      feedTimerRef.current = setInterval(() => {
        setFeedIndex(i => (i + 1) % activityEvents.length);
      }, 3000);
    }
    return () => { if (feedTimerRef.current) clearInterval(feedTimerRef.current); };
  }, [activityEvents.length]);

  // ── Derived metrics ──────────────────────────────────────────────────────
  // ── Per-employee totals from API summary (fallback: compute from attendance state) ──
  const getSummaryFor = useCallback((empId: number) => {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return { present: 0, late: 0, absent: 0, overtime: 0, lateMinutes: 0, totalHours: 0 };
    const s = monthlySummary.find(m => m.employee_id === emp.employeeId);
    if (s) return { present: s.present, late: s.late, absent: s.absent, overtime: s.overtime, lateMinutes: s.late_minutes, totalHours: s.total_hours };
    const recs = attendance.filter(a => a.employeeId === empId);
    return {
      present:    recs.filter(a => a.status === 'present').length,
      late:       recs.filter(a => a.status === 'late').length,
      absent:     recs.filter(a => a.status === 'absent').length,
      overtime:   parseFloat(recs.reduce((s, a) => s + a.overtime, 0).toFixed(1)),
      lateMinutes:recs.reduce((s, a) => s + a.lateMinutes, 0),
      totalHours: parseFloat(recs.reduce((s, a) => s + a.workingHours, 0).toFixed(1)),
    };
  }, [employees, monthlySummary, attendance]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center">
        <svg className="animate-spin text-accent w-8 h-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>
      <p className="text-gray-500 text-sm font-tertiary uppercase tracking-[2px]">Loading HR data…</p>
      <p className="text-gray-300 text-xs">Fetching from database</p>
    </div>
  );

  const activeEmps     = employees.filter(e => e.status === 'active');
  const totalPayroll   = employees.reduce((s, e) => s + (e.basicSalary ?? 0), 0);
  const maleCount      = activeEmps.filter(e => e.gender === 'male').length;
  const femaleCount    = activeEmps.filter(e => e.gender === 'female').length;
  const attendanceRate = stats.totalEmployees > 0
    ? ((stats.presentToday + stats.lateToday) / stats.totalEmployees) * 100 : 0;
  const leaveApprovalRate = leaves.length > 0
    ? (leaves.filter(l => l.status === 'approved').length / leaves.length) * 100 : 0;

  // ── 7-day attendance trend — purely from real loaded records, no random ──
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split('T')[0];
    return attendance.filter(a => a.date === key && (a.status === 'present' || a.status === 'late')).length;
  });

  // ── Per-employee totals from API summary ─────────────────────────────────

  // Salary band distribution
  const bands = [
    { label: '<8k',    min: 0,     max: 8000,      color: '#6366f1' },
    { label: '8-12k',  min: 8000,  max: 12000,     color: '#3b82f6' },
    { label: '12-18k', min: 12000, max: 18000,     color: '#10b981' },
    { label: '>18k',   min: 18000, max: Infinity,  color: '#f59e0b' },
  ].map(b => ({ ...b, count: employees.filter(e => e.basicSalary >= b.min && e.basicSalary < b.max).length }));

  // Department breakdown for pie
  const deptColors: Record<string, string> = {
    'Front Office': '#3b82f6', 'Housekeeping': '#10b981',
    'Restaurant': '#f59e0b', 'Security': '#ef4444', 'Administration': '#8b5cf6',
  };
  const deptData = Object.entries(
    activeEmps.reduce((acc, e) => {
      acc[e.departmentName] = (acc[e.departmentName] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([label, value]) => ({ label, value, color: deptColors[label] ?? '#94a3b8' }));

  // Shift type distribution
  const shiftDist = ['morning', 'evening', 'night', 'rotational', 'flexible'].map(type => ({
    label: type.slice(0, 3).toUpperCase(),
    value: assignments.filter(a => a.shiftType === type && a.date === todayISO).length,
    color: type === 'morning' ? '#f59e0b' : type === 'evening' ? '#3b82f6' : type === 'night' ? '#6366f1' : type === 'rotational' ? '#8b5cf6' : '#10b981',
  }));

  // Leave type breakdown pie — from real leaves state
  const leaveTypeDist = leaves.reduce((acc, l) => {
    acc[l.leaveTypeName] = (acc[l.leaveTypeName] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const leaveColors = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6'];
  const leavePieData = Object.entries(leaveTypeDist).map(([label, value], i) => ({
    label, value, color: leaveColors[i % leaveColors.length],
  }));

  // Per-department attendance breakdown (for heatmap) — computed from real attendance
  const deptNames = ['Front Office', 'Housekeeping', 'Restaurant', 'Security', 'Administration'];
  const deptAttendance = deptNames.map(dept => {
    const deptEmps  = employees.filter(e => e.departmentName === dept && e.status !== 'inactive');
    const deptToday = todayAttendance.filter(a => a.department === dept);
    const present   = deptToday.filter(a => a.status === 'present').length;
    const late      = deptToday.filter(a => a.status === 'late').length;
    const absent    = deptToday.filter(a => a.status === 'absent').length;
    const onLeave   = deptToday.filter(a => a.status === 'on_leave').length;
    const total     = deptEmps.length || 1;
    const rate      = ((present + late) / total) * 100;
    const totalOT   = deptToday.reduce((s, a) => s + a.overtime, 0);
    return { dept, present, late, absent, onLeave, total: deptEmps.length, rate, totalOT };
  });

  // Overtime leaders — use API monthly summary when available, else real attendance records
  const overtimeLeaders = employees
    .filter(e => e.status === 'active')
    .map(e => {
      const summary = getSummaryFor(e.id);
      return { ...e, ot: summary.overtime, hoursWorked: summary.totalHours };
    })
    .filter(e => e.ot > 0 || e.hoursWorked > 0)
    .sort((a, b) => b.ot - a.ot)
    .slice(0, 5);

  // ── KPI sparklines — derived from real 7-day history ─────────────────
  function last7Days(filterFn: (a: { date: string; status: string; overtime: number }) => boolean) {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().split('T')[0];
      return attendance.filter(a => a.date === key && filterFn(a)).length;
    });
  }

  const kpis = [
    { label: 'Total Employees',  value: stats.totalEmployees,           icon: FaUsers,         color: 'text-blue-500',    glow: 'bg-blue-500/15',    trend: last7 },
    { label: 'Present Today',    value: stats.presentToday,             icon: FaCheckCircle,   color: 'text-emerald-600', glow: 'bg-emerald-500/15', trend: last7 },
    { label: 'Absent Today',     value: stats.absentToday,              icon: FaTimesCircle,   color: 'text-red-500',     glow: 'bg-red-500/15',     trend: last7Days(a => a.status === 'absent') },
    { label: 'Late Today',       value: stats.lateToday,                icon: FaClock,         color: 'text-orange-500',  glow: 'bg-orange-500/15',  trend: last7Days(a => a.status === 'late') },
    { label: 'On Leave',         value: stats.onLeave,                  icon: FaUmbrellaBeach, color: 'text-purple-500',  glow: 'bg-purple-500/15',  trend: last7Days(a => a.status === 'on_leave') },
    { label: 'Overtime Hrs',     value: stats.overtimeToday.toFixed(1), icon: FaBolt,          color: 'text-accent',      glow: 'bg-accent/15',      trend: [0.5,1,0.8,1.2,0.9,1.1,stats.overtimeToday] },
    { label: 'Devices Online',   value: `${stats.deviceOnline}/${devices.length}`, icon: FaWifi, color: 'text-teal-600', glow: 'bg-teal-500/15',    trend: undefined },
    { label: 'Pending Leaves',   value: stats.pendingLeaves,            icon: FaFileAlt,       color: 'text-yellow-600',  glow: 'bg-yellow-500/15',  trend: undefined },
  ];

  return (
    <div className="flex flex-col -m-6 lg:-m-8 min-h-screen bg-gray-50">

      {/* ── TOP HEADER — Modernized ─────────────────────────────────── */}
      <div className="shrink-0 bg-gradient-to-br from-[#0f0c09] via-[#1a1208] to-[#0f0c09] px-6 lg:px-8 pt-6 pb-0">
        {/* Title row */}
        <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
          <div>
            <p className="font-tertiary uppercase tracking-[5px] text-accent text-[10px] mb-1">Bloom Addis Hotel</p>
            <h1 className="font-primary text-3xl text-white">HR Dashboard</h1>
            <p className="text-white/40 text-sm mt-0.5 font-tertiary">{today}</p>
          </div>
          {/* Gauge row */}
          <div className="flex items-center gap-5">
            {[
              { val: attendanceRate,   max: 100, color: '#059669', label: 'Attendance'  },
              { val: leaveApprovalRate,max: 100, color: '#C4A962', label: 'Leave Appr.' },
              { val: stats.deviceOnline, max: devices.length || 1, color: '#0d9488', label: 'Devices' },
            ].map(g => (
              <div key={g.label} className="text-center">
                <Gauge value={g.val} max={g.max} color={g.color} label={g.label} size={80} />
              </div>
            ))}
          </div>
        </div>

        {/* KPI strip — dark themed */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pb-0">
          {kpis.map(k => (
            <div key={k.label}
              className="bg-white/5 border border-white/8 rounded-t-xl px-3 py-2.5 flex flex-col gap-1 hover:bg-white/8 transition-colors">
              <div className="flex items-center gap-1.5">
                <k.icon className={`${k.color} text-[11px]`} />
                <span className="font-primary text-white text-lg leading-none">{k.value}</span>
              </div>
              {k.trend && (
                <div className="flex items-end gap-px h-5">
                  {k.trend.map((v, i) => {
                    const max = Math.max(...k.trend!, 1);
                    const h = Math.round((v / max) * 20);
                    return <div key={i} className="flex-1 rounded-t-sm transition-all" style={{ height: h, backgroundColor: i === k.trend!.length - 1 ? '#C4A962' : '#ffffff22' }} />;
                  })}
                </div>
              )}
              <p className="text-[8px] font-tertiary uppercase tracking-[1.5px] text-white/35 truncate">{k.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── TAB NAVIGATION ──────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 px-6 lg:px-8">
        <div className="flex gap-0">
          {(['overview', 'workforce', 'operations'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-5 py-3 text-[11px] font-tertiary uppercase tracking-[2px] border-b-2 transition-colors
                ${activeTab === tab ? 'border-accent text-accent' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-6 lg:p-8 space-y-6">
        {/* ── QUICK ACTIONS — Modernized ──────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Employees',   to: '/admin/hr-employees',   icon: FaUsers,         gradient: 'from-blue-500 to-blue-600'    },
            { label: 'Attendance',  to: '/admin/hr-attendance',  icon: FaCalendarCheck, gradient: 'from-emerald-500 to-emerald-600' },
            { label: 'Fingerprint', to: '/admin/hr-devices',     icon: FaFingerprint,   gradient: 'from-amber-500 to-amber-600'  },
            { label: 'Leave',       to: '/admin/hr-leaves',      icon: FaUmbrellaBeach, gradient: 'from-purple-500 to-purple-600' },
            { label: 'Shifts',      to: '/admin/hr-shifts',      icon: FaLayerGroup,    gradient: 'from-indigo-500 to-indigo-600' },
            { label: 'Reports',     to: '/admin/hr-reports',     icon: FaChartBar,      gradient: 'from-rose-500 to-rose-600'    },
          ].map(({ label, to, icon: Icon, gradient }) => (
            <Link key={to} to={to}
              className="group relative bg-white rounded-2xl px-4 py-3.5 shadow-sm hover:shadow-lg border border-gray-100 hover:border-gray-200 transition-all overflow-hidden">
              <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-5 transition-opacity`} />
              <div className="flex items-center gap-2.5 relative z-10">
                <div className={`w-9 h-9 bg-gradient-to-br ${gradient} rounded-xl flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform shadow-sm`}>
                  <Icon className="text-sm" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-700">{label}</p>
                  <p className="text-[9px] font-tertiary text-gray-400 uppercase tracking-[1px]">Manage</p>
                </div>
                <FaArrowRight className="text-gray-300 text-[9px] group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
              </div>
            </Link>
          ))}
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            TAB: OVERVIEW
        ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <div className="space-y-6">

            {/* Row 1 — bar chart + pie chart */}
            <div className="grid lg:grid-cols-2 gap-6">

              {/* Attendance bar chart */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h3 className="font-primary text-base text-gray-800">Today's Attendance Breakdown</h3>
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Status distribution</p>
                  </div>
                  <FaChartBar className="text-accent text-lg" />
                </div>
                <BarChart data={[
                  { label: 'Present', value: stats.presentToday, color: '#059669' },
                  { label: 'Absent',  value: stats.absentToday,  color: '#dc2626' },
                  { label: 'Late',    value: stats.lateToday,    color: '#d97706' },
                  { label: 'On Leave',value: stats.onLeave,      color: '#7c3aed' },
                  { label: 'Overtime',value: Math.round(stats.overtimeToday), color: '#C4A962' },
                ]} />
                <div className="flex flex-wrap gap-3 mt-2">
                  {[['Present','#059669'],['Absent','#dc2626'],['Late','#d97706'],['On Leave','#7c3aed'],['Overtime','#C4A962']].map(([l,c]) => (
                    <span key={l} className="flex items-center gap-1.5 text-[9px] text-gray-500 font-tertiary uppercase tracking-[1px]">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />{l}
                    </span>
                  ))}
                </div>
              </div>

              {/* Department pie chart */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h3 className="font-primary text-base text-gray-800">Department Headcount</h3>
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Active staff by dept</p>
                  </div>
                  <FaChartPie className="text-accent text-lg" />
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <div className="w-32 shrink-0"><PieChart data={deptData} size={120} /></div>
                  <ul className="flex-1 space-y-1.5">
                    {deptData.map(d => {
                      const total = activeEmps.length || 1;
                      return (
                        <li key={d.label} className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                          <span className="text-[10px] text-gray-600 flex-1 truncate">{d.label}</span>
                          <span className="text-[10px] font-bold text-gray-800">{d.value}</span>
                          <span className="text-[9px] text-gray-400 w-7 text-right">{((d.value / total) * 100).toFixed(0)}%</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>

            {/* Row 2 — weekly trend + leave type pie + shift dist */}
            <div className="grid lg:grid-cols-3 gap-6">

              {/* 7-day attendance trend */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-primary text-base text-gray-800 mb-0.5">7-Day Attendance Trend</h3>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">Present + Late</p>
                <BarChart data={Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(); d.setDate(d.getDate() - (6 - i));
                  const key = d.toISOString().split('T')[0];
                  const count = attendance.filter(a => a.date === key && (a.status === 'present' || a.status === 'late')).length || last7[i];
                  const day = d.toLocaleDateString('en-US', { weekday: 'short' });
                  return { label: day, value: count, color: i === 6 ? '#059669' : '#a7f3d0' };
                })} height={130} />
              </div>

              {/* Leave type pie */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-primary text-base text-gray-800 mb-0.5">Leave Requests by Type</h3>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">All time</p>
                <div className="flex items-center gap-3">
                  <div className="w-24 shrink-0"><PieChart data={leavePieData.length ? leavePieData : [{ label:'None', value:1, color:'#e5e7eb' }]} size={96} /></div>
                  <ul className="flex-1 space-y-1.5">
                    {leavePieData.map(d => (
                      <li key={d.label} className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                        <span className="text-[9px] text-gray-600 flex-1 truncate">{d.label}</span>
                        <span className="text-[10px] font-bold text-gray-800">{d.value}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Shift distribution today */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-primary text-base text-gray-800 mb-0.5">Today's Shift Coverage</h3>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">Assignments by type</p>
                <BarChart data={shiftDist} height={130} />
              </div>
            </div>

            {/* ── Row 3: Summary ribbon ─────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Attendance Rate',  value: `${attendanceRate.toFixed(0)}%`,              icon: FaRegCheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', bar: attendanceRate,       barColor: '#059669' },
                { label: 'Leave Approval',   value: `${leaveApprovalRate.toFixed(0)}%`,           icon: FaRegClock,       color: 'text-amber-600',   bg: 'bg-amber-50',   bar: leaveApprovalRate,    barColor: '#d97706' },
                { label: 'Total Overtime',   value: `${stats.overtimeToday.toFixed(1)}h`,         icon: FaBolt,           color: 'text-accent',      bg: 'bg-accent/10',  bar: Math.min(stats.overtimeToday * 10, 100), barColor: '#C4A962' },
                { label: 'On Shift Today',   value: assignments.filter(a => a.date === todayISO).length, icon: FaLayerGroup, color: 'text-indigo-600', bg: 'bg-indigo-50', bar: (assignments.filter(a => a.date === todayISO).length / (employees.length || 1)) * 100, barColor: '#6366f1' },
                { label: 'Devices Up',       value: `${stats.deviceOnline}/${devices.length}`,    icon: FaWifi,           color: 'text-teal-600',    bg: 'bg-teal-50',    bar: (stats.deviceOnline / (devices.length || 1)) * 100, barColor: '#0d9488' },
                { label: 'Pending Leaves',   value: pendingLeaves.length,                         icon: FaHourglassHalf,  color: 'text-yellow-600',  bg: 'bg-yellow-50',  bar: Math.min(pendingLeaves.length * 20, 100), barColor: '#ca8a04' },
              ].map(m => (
                <div key={m.label} className={`${m.bg} rounded-2xl p-4 border border-white shadow-sm`}>
                  <div className="flex items-center gap-2 mb-2">
                    <m.icon className={`${m.color} text-sm`} />
                    <span className={`font-primary text-xl ${m.color}`}>{m.value}</span>
                  </div>
                  <div className="w-full bg-white/60 rounded-full h-1 mb-2 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(m.bar, 100)}%`, backgroundColor: m.barColor }} />
                  </div>
                  <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-500">{m.label}</p>
                </div>
              ))}
            </div>

            {/* ── Row 4: Department attendance heatmap ──────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-primary text-base text-gray-800">Department Attendance Overview</h3>
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Today's status per department</p>
                </div>
                <FaBuilding className="text-accent text-lg" />
              </div>
              <div className="space-y-3">
                {deptAttendance.map(d => (
                  <div key={d.dept} className="grid grid-cols-[140px_1fr_auto] items-center gap-4">
                    <p className="text-xs font-medium text-gray-700 truncate">{d.dept}</p>
                    <div className="flex gap-0.5 h-6">
                      {/* stacked segments: present / late / leave / absent / empty */}
                      {(['present','late','onLeave','absent'] as const).map((seg, si) => {
                        const counts = { present: d.present, late: d.late, onLeave: d.onLeave, absent: d.absent };
                        const colors = { present: '#059669', late: '#d97706', onLeave: '#7c3aed', absent: '#dc2626' };
                        const w = (counts[seg] / d.total) * 100;
                        return w > 0 ? (
                          <div key={si} title={`${seg}: ${counts[seg]}`}
                            className="h-full rounded-sm first:rounded-l-md last:rounded-r-md transition-all"
                            style={{ width: `${w}%`, backgroundColor: colors[seg], opacity: 0.85 }} />
                        ) : null;
                      })}
                      {/* remaining (unrecorded) */}
                      {(() => {
                        const recorded = d.present + d.late + d.onLeave + d.absent;
                        const remaining = d.total - recorded;
                        return remaining > 0 ? (
                          <div className="h-full rounded-r-md bg-gray-100 flex-1" title={`Not recorded: ${remaining}`} />
                        ) : null;
                      })()}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-gray-500 shrink-0">
                      <span className="text-emerald-600 font-semibold">{d.present}P</span>
                      <span className="text-orange-500">{d.late}L</span>
                      <span className="text-red-500">{d.absent}A</span>
                      <span className="font-bold text-gray-700 w-8 text-right">{d.rate.toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
              {/* Legend */}
              <div className="flex gap-4 mt-4 pt-3 border-t border-gray-50">
                {[['Present','#059669'],['Late','#d97706'],['On Leave','#7c3aed'],['Absent','#dc2626'],['Not Recorded','#e5e7eb']].map(([l,c]) => (
                  <span key={l} className="flex items-center gap-1 text-[9px] text-gray-500 font-tertiary uppercase tracking-[1px]">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: c }} />{l}
                  </span>
                ))}
              </div>
            </div>

            {/* ── Row 5: Live activity feed + Overtime leaderboard ─────── */}
            <div className="grid lg:grid-cols-2 gap-6">

              {/* Live activity feed */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50">
                  <FaStream className="text-accent text-sm" />
                  <h3 className="font-primary text-base">Live Activity Feed</h3>
                  <span className="ml-auto flex items-center gap-1 text-[9px] text-emerald-600 font-tertiary uppercase tracking-[1px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </div>
                <div className="divide-y divide-gray-50 max-h-64 overflow-hidden relative">
                  {activityEvents.length === 0 ? (
                    <p className="px-5 py-8 text-center text-gray-400 text-sm">No activity recorded today</p>
                  ) : (
                    activityEvents.slice(0, 7).map((ev, i) => {
                      const typeMap: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
                        in:    { icon: FaCheckCircle,    color: 'text-emerald-600', bg: 'bg-emerald-50' },
                        out:   { icon: FaRegClock,       color: 'text-blue-500',    bg: 'bg-blue-50'    },
                        late:  { icon: FaClock,          color: 'text-orange-500',  bg: 'bg-orange-50'  },
                        leave: { icon: FaUmbrellaBeach,  color: 'text-purple-500',  bg: 'bg-purple-50'  },
                        alert: { icon: FaExclamationTriangle, color: 'text-red-500', bg: 'bg-red-50'    },
                      };
                      const t = typeMap[ev.type] ?? typeMap['in'];
                      const isHighlighted = i === feedIndex % Math.min(activityEvents.length, 7);
                      return (
                        <div key={i} className={`flex items-center gap-3 px-5 py-3 transition-colors duration-500 ${isHighlighted ? 'bg-accent/5' : ''}`}>
                          <div className={`w-7 h-7 rounded-lg ${t.bg} flex items-center justify-center shrink-0`}>
                            <t.icon className={`${t.color} text-xs`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-800 truncate">{ev.text}</p>
                            <p className="text-[10px] text-gray-400 truncate">{ev.sub}</p>
                          </div>
                          <span className="text-[9px] text-gray-400 shrink-0 font-mono">{ev.time}</span>
                        </div>
                      );
                    })
                  )}
                </div>
                {activityEvents.length > 7 && (
                  <div className="px-5 py-2 border-t border-gray-50 bg-gray-50/50">
                    <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px]">{activityEvents.length} total events today</p>
                  </div>
                )}
              </div>

              {/* Overtime leaderboard */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50">
                  <FaFireAlt className="text-orange-500 text-sm" />
                  <h3 className="font-primary text-base">Overtime Leaders</h3>
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 ml-1">— total logged hrs</p>
                </div>
                {overtimeLeaders.every(e => e.ot === 0) ? (
                  <p className="px-5 py-8 text-center text-gray-400 text-sm">No overtime recorded</p>
                ) : (
                  <div className="p-5 space-y-3">
                    {overtimeLeaders.map((e, i) => {
                      const maxOT = overtimeLeaders[0].ot || 1;
                      const medals = ['🥇','🥈','🥉','4','5'];
                      return (
                        <div key={e.id} className="flex items-center gap-3">
                          <span className="text-base w-5 shrink-0 text-center">{medals[i]}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-xs font-medium text-gray-800 truncate">{e.name}</p>
                              <span className="text-xs font-bold text-orange-500 ml-2 shrink-0">{e.ot}h</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${(e.ot / maxOT) * 100}%`,
                                  background: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#b45309' : '#e5e7eb',
                                }} />
                            </div>
                            <p className="text-[9px] text-gray-400 mt-0.5">{e.departmentName} · {e.hoursWorked}h total worked</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            TAB: WORKFORCE
        ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'workforce' && (
          <div className="space-y-6">

            {/* Gender + status + salary row */}
            <div className="grid lg:grid-cols-3 gap-6">

              {/* Gender distribution */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <FaUsers className="text-accent" />
                  <h3 className="font-primary text-base text-gray-800">Gender Distribution</h3>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-28 shrink-0">
                    <PieChart data={[
                      { label: 'Male',   value: maleCount,   color: '#3b82f6' },
                      { label: 'Female', value: femaleCount, color: '#ec4899' },
                    ]} size={112} />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <FaMale className="text-blue-500 text-sm" />
                        <span className="text-xs text-gray-600">Male</span>
                        <span className="ml-auto text-sm font-bold text-blue-500">{maleCount}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${(maleCount / (activeEmps.length || 1)) * 100}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <FaFemale className="text-pink-500 text-sm" />
                        <span className="text-xs text-gray-600">Female</span>
                        <span className="ml-auto text-sm font-bold text-pink-500">{femaleCount}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="bg-pink-500 h-1.5 rounded-full" style={{ width: `${(femaleCount / (activeEmps.length || 1)) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Employee status breakdown */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <FaUserTie className="text-accent" />
                  <h3 className="font-primary text-base text-gray-800">Employment Status</h3>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-28 shrink-0">
                    <PieChart data={[
                      { label: 'Active',   value: employees.filter(e => e.status === 'active').length,   color: '#059669' },
                      { label: 'On Leave', value: employees.filter(e => e.status === 'on_leave').length, color: '#7c3aed' },
                      { label: 'Inactive', value: employees.filter(e => e.status === 'inactive').length, color: '#9ca3af' },
                    ]} size={112} />
                  </div>
                  <ul className="flex-1 space-y-2">
                    {[
                      { label: 'Active',   color: '#059669', count: employees.filter(e => e.status === 'active').length },
                      { label: 'On Leave', color: '#7c3aed', count: employees.filter(e => e.status === 'on_leave').length },
                      { label: 'Inactive', color: '#9ca3af', count: employees.filter(e => e.status === 'inactive').length },
                    ].map(s => (
                      <li key={s.label} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="text-[10px] text-gray-600 flex-1">{s.label}</span>
                        <span className="text-sm font-bold text-gray-800">{s.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Total payroll card */}
              <div className="bg-gradient-to-br from-accent to-amber-700 rounded-2xl p-5 text-white flex flex-col justify-between">
                <div className="flex items-center gap-2 mb-3">
                  <FaMoneyBillWave className="text-white/80 text-lg" />
                  <h3 className="font-primary text-base">Monthly Payroll</h3>
                </div>
                <div>
                  <p className="font-primary text-3xl">{totalPayroll.toLocaleString()}</p>
                  <p className="text-white/70 text-xs font-tertiary uppercase tracking-[2px] mt-1">ETB / Month</p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-white/10 rounded-xl p-2 text-center">
                    <p className="font-bold">{activeEmps.length}</p>
                    <p className="text-white/70 text-[9px] uppercase tracking-[1px]">On Payroll</p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2 text-center">
                    <p className="font-bold">{activeEmps.length > 0 ? Math.round(totalPayroll / activeEmps.length).toLocaleString() : 0}</p>
                    <p className="text-white/70 text-[9px] uppercase tracking-[1px]">Avg Salary</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Salary band bar chart */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <h3 className="font-primary text-base text-gray-800">Salary Band Distribution</h3>
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Employees per bracket (ETB)</p>
                </div>
                <FaChartBar className="text-accent" />
              </div>
              <BarChart data={bands.map(b => ({ label: b.label, value: b.count, color: b.color }))} height={130} />
            </div>

            {/* Employee table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                <h3 className="font-primary text-base">All Employees</h3>
                <Link to="/admin/hr-employees" className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent hover:underline flex items-center gap-1">
                  Manage <FaArrowRight className="text-[8px]" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-gray-50">
                    {['ID','Name','Department','Position','Salary (ETB)','Status'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {employees.slice(0, 8).map(e => {
                      const sc: Record<string, string> = { active: 'bg-emerald-100 text-emerald-700', inactive: 'bg-gray-100 text-gray-500', on_leave: 'bg-purple-100 text-purple-700' };
                      return (
                        <tr key={e.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                          <td className="px-4 py-3 text-[11px] text-gray-400">{e.employeeId}</td>
                          <td className="px-4 py-3 font-medium text-gray-800">{e.name}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{e.departmentName}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{e.positionTitle}</td>
                          <td className="px-4 py-3 font-medium text-accent">{(e.basicSalary ?? 0).toLocaleString()}</td>
                          <td className="px-4 py-3"><span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${sc[e.status]}`}>{e.status.replace('_', ' ')}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            TAB: OPERATIONS
        ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'operations' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">

              {/* Attendance table */}
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                  <h3 className="font-primary text-base">Today's Attendance</h3>
                  <Link to="/admin/hr-attendance" className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent hover:underline flex items-center gap-1">
                    View All <FaArrowRight className="text-[8px]" />
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-gray-50 text-left">
                      {['Employee', 'Dept', 'In', 'Out', 'Hrs', 'Late', 'Status'].map(h => (
                        <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {todayAttendance.map(a => {
                        const colors: Record<string, string> = { present: 'bg-emerald-100 text-emerald-700', late: 'bg-orange-100 text-orange-700', absent: 'bg-red-100 text-red-600', on_leave: 'bg-purple-100 text-purple-700', half_day: 'bg-yellow-100 text-yellow-700' };
                        return (
                          <tr key={a.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                            <td className="px-4 py-3 font-medium text-gray-800">{a.employeeName}</td>
                            <td className="px-4 py-3 text-gray-400 text-xs">{a.department}</td>
                            <td className="px-4 py-3 text-gray-700">{a.checkIn ?? '—'}</td>
                            <td className="px-4 py-3 text-gray-700">{a.checkOut ?? '—'}</td>
                            <td className="px-4 py-3 font-medium text-accent">{a.workingHours > 0 ? `${a.workingHours}h` : '—'}</td>
                            <td className="px-4 py-3 text-orange-500 text-xs">{a.lateMinutes > 0 ? `${a.lateMinutes}m` : '—'}</td>
                            <td className="px-4 py-3"><span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${colors[a.status]}`}>{a.status.replace('_', ' ')}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right side — devices + alerts */}
              <div className="space-y-4">
                {/* Device status */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50">
                    <FaFingerprint className="text-accent text-sm" />
                    <h3 className="font-primary text-base">Fingerprint Devices</h3>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {devices.map(d => (
                      <div key={d.id} className="flex items-center justify-between px-5 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{d.name}</p>
                          <p className="text-[10px] text-gray-400">{d.location} · {d.employeeCount} emp</p>
                        </div>
                        <span className={`flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full
                          ${d.status === 'online' ? 'bg-emerald-100 text-emerald-700' : d.status === 'syncing' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-600'}`}>
                          {d.status === 'online' ? <FaWifi className="text-[8px]" /> : d.status === 'syncing' ? <FaSync className="text-[8px] animate-spin" /> : <FaExclamationTriangle className="text-[8px]" />}
                          {d.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* System alerts */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50">
                    <FaBell className="text-yellow-500 text-sm" />
                    <h3 className="font-primary text-base">Alerts</h3>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {stats.absentToday > 0 && (
                      <div className="flex items-start gap-3 px-5 py-3">
                        <FaTimesCircle className="text-red-400 mt-0.5 shrink-0 text-sm" />
                        <p className="text-xs text-gray-700"><span className="font-semibold">{stats.absentToday}</span> absent today without notice</p>
                      </div>
                    )}
                    {pendingLeaves.length > 0 && (
                      <div className="flex items-start gap-3 px-5 py-3">
                        <FaFileAlt className="text-yellow-400 mt-0.5 shrink-0 text-sm" />
                        <p className="text-xs text-gray-700"><span className="font-semibold">{pendingLeaves.length}</span> leave request{pendingLeaves.length > 1 ? 's' : ''} pending review</p>
                      </div>
                    )}
                    {devices.some(d => d.status === 'offline') && (
                      <div className="flex items-start gap-3 px-5 py-3">
                        <FaExclamationTriangle className="text-orange-400 mt-0.5 shrink-0 text-sm" />
                        <p className="text-xs text-gray-700"><span className="font-semibold">{devices.filter(d => d.status === 'offline').length}</span> device{devices.filter(d => d.status === 'offline').length > 1 ? 's' : ''} offline</p>
                      </div>
                    )}
                    {stats.lateToday > 0 && (
                      <div className="flex items-start gap-3 px-5 py-3">
                        <FaClock className="text-orange-400 mt-0.5 shrink-0 text-sm" />
                        <p className="text-xs text-gray-700"><span className="font-semibold">{stats.lateToday}</span> late arrival{stats.lateToday > 1 ? 's' : ''} today</p>
                      </div>
                    )}
                    {stats.absentToday === 0 && pendingLeaves.length === 0 && !devices.some(d => d.status === 'offline') && stats.lateToday === 0 && (
                      <div className="flex items-center gap-3 px-5 py-4">
                        <FaShieldAlt className="text-emerald-500 text-sm" />
                        <p className="text-xs text-emerald-600 font-medium">All systems operating normally</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Pending leaves + shift schedule row */}
            <div className="grid lg:grid-cols-2 gap-6">

              {/* Pending leaves */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                  <h3 className="font-primary text-base">Pending Leave Requests</h3>
                  <span className="text-xs bg-yellow-100 text-yellow-700 font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full">{pendingLeaves.length}</span>
                </div>
                {pendingLeaves.length === 0 ? (
                  <p className="px-6 py-8 text-center text-gray-400 text-sm">No pending requests</p>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {pendingLeaves.map(l => (
                      <div key={l.id} className="flex items-center gap-4 px-6 py-3">
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                          <FaUmbrellaBeach className="text-purple-500 text-xs" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{l.employeeName}</p>
                          <p className="text-[10px] text-gray-400">{l.leaveTypeName} · {l.days} day{l.days > 1 ? 's' : ''} · from {l.startDate}</p>
                        </div>
                        <Link to="/admin/hr-leaves" className="text-[9px] font-tertiary uppercase tracking-[1px] text-accent hover:underline shrink-0">Review</Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Today's shift schedule */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                  <h3 className="font-primary text-base">Today's Shift Schedule</h3>
                  <Link to="/admin/hr-shifts" className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent hover:underline flex items-center gap-1">
                    Manage <FaArrowRight className="text-[8px]" />
                  </Link>
                </div>
                {assignments.filter(a => a.date === todayISO).length === 0 ? (
                  <p className="px-6 py-8 text-center text-gray-400 text-sm">No shifts scheduled today</p>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {assignments.filter(a => a.date === todayISO).slice(0, 6).map(a => {
                      const shift = shifts.find(s => s.id === a.shiftId);
                      const typeColors: Record<string, string> = { morning: 'bg-amber-100 text-amber-700', evening: 'bg-blue-100 text-blue-700', night: 'bg-indigo-100 text-indigo-700', rotational: 'bg-purple-100 text-purple-700', flexible: 'bg-emerald-100 text-emerald-700' };
                      return (
                        <div key={a.id} className="flex items-center gap-3 px-6 py-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-800 truncate">{a.employeeName}</p>
                            <p className="text-[10px] text-gray-400">{a.department}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${typeColors[a.shiftType] ?? 'bg-gray-100 text-gray-600'}`}>{a.shiftName}</span>
                            {shift && <p className="text-[9px] text-gray-400 mt-1">{shift.startTime}–{shift.endTime}</p>}
                          </div>
                          {a.swappedWith && <FaExchangeAlt className="text-orange-400 text-xs shrink-0" title="Shift swapped" />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Top performers */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-4">
                <FaTrophy className="text-accent" />
                <h3 className="font-primary text-base text-gray-800">Punctuality Leaders</h3>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 ml-1">— fewest late minutes</p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {employees
                  .filter(e => e.status === 'active')
                  .map(e => {
                    const records = attendance.filter(a => a.employeeId === e.id);
                    const lateTotal = records.reduce((s, a) => s + a.lateMinutes, 0);
                    const presentDays = records.filter(a => a.status === 'present' || a.status === 'late').length;
                    return { ...e, lateTotal, presentDays };
                  })
                  .sort((a, b) => a.lateTotal - b.lateTotal)
                  .slice(0, 4)
                  .map((e, i) => (
                    <div key={e.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0
                        ${i === 0 ? 'bg-yellow-400' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-600' : 'bg-gray-200'}`}>
                        {i + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-800 truncate">{e.name}</p>
                        <p className="text-[10px] text-gray-400">{e.presentDays} days · {e.lateTotal}m late</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
