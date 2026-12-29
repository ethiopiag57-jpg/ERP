import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FaClock, FaUserClock, FaCalendarTimes, FaMoneyBillWave, FaSave, FaCheck,
  FaExclamationTriangle, FaChartLine, FaBuilding, FaBriefcase, FaGraduationCap,
  FaUsers, FaFingerprint, FaCalendarCheck, FaFileAlt, FaPlus, FaEdit, FaTrash,
  FaTimes, FaSync, FaArrowRight, FaStar, FaUserCheck, FaBell, FaChartBar,
  FaShieldAlt, FaLayerGroup, FaDollarSign, FaUmbrellaBeach, FaWrench,
  FaUserTimes, FaRegClock, FaBolt, FaExternalLinkAlt, FaCalendarDay,
  FaShareAlt, FaDownload, FaCopy, FaPrint, FaFileCsv, FaFilePdf,
  FaThLarge, FaTh, FaList, FaMinus,
} from 'react-icons/fa';

// ── Types ──────────────────────────────────────────────────────────────────────
interface Department    { id:number; name:string; description:string; manager:string; head_count?:number; }
interface Position      { id:number; title:string; department:number; department_name?:string; level:string; }
interface AllowanceType { id:number; name:string; type:string; is_taxable:boolean; description:string; }
interface ShiftItem     { id:number; name:string; shift_type:string; start_time:string; end_time:string; is_active:boolean; }

interface LiveAttendanceRecord {
  id: number;
  employee_name: string;
  department: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: 'present' | 'late' | 'absent' | 'on_leave' | 'half_day';
  late_minutes: number;
  overtime: number;
  working_hours: number;
  source: string;
}

// ── Default configs ────────────────────────────────────────────────────────────
const INIT = {
  lateGracePeriod:'15', lateDeductionStart:'16', lateDeductionPerMinute:'5',
  lateWarningThreshold:'3', lateSuspensionThreshold:'5',
  absenceDeductionPerDay:'200', unpaidLeaveDeduction:'100',
  absenceWarningThreshold:'2', absenceSuspensionThreshold:'3',
  absenceLateToAbsentEnabled:'false', absenceLateToAbsentMinutes:'60',
  requireMedicalCertificate:'true', medicalCertificateDays:'3',
  earlyLeaveGracePeriod:'10', earlyLeaveDeduction:'50', earlyLeaveWarningThreshold:'3',
  overtimeEnabled:'true', overtimeRate:'150', overtimeMinMinutes:'30',
  weekendOvertimeRate:'200', holidayOvertimeRate:'250', overtimeApprovalRequired:'true',
  standardWorkHours:'8', standardWorkDays:'6', monthlyWorkHours:'192',
  breakDuration:'60', breakPaid:'true', breakDeductionIfMissed:'false',
  checkInTolerance:'5', checkOutTolerance:'5',
  payrollDay:'30', payrollCurrency:'ETB', minimumWage:'2500',
  taxDeductionEnabled:'true', pensionDeductionEnabled:'true', pensionRate:'7', employerPensionRate:'11',
  // Tax brackets — limit (0=unlimited), rate%, deductible ETB
  taxBracket1Limit:'2000',  taxBracket1Rate:'0',  taxBracket1Deductible:'0',
  taxBracket2Limit:'4000',  taxBracket2Rate:'15', taxBracket2Deductible:'300',
  taxBracket3Limit:'7000',  taxBracket3Rate:'20', taxBracket3Deductible:'500',
  taxBracket4Limit:'10000', taxBracket4Rate:'25', taxBracket4Deductible:'850',
  taxBracket5Limit:'14000', taxBracket5Rate:'30', taxBracket5Deductible:'1350',
  taxBracket6Limit:'0',     taxBracket6Rate:'35', taxBracket6Deductible:'2050',
  annualLeaveDays:'16', sickLeaveDays:'15', maternityLeaveDays:'120',
  paternityLeaveDays:'5', carryOverLeave:'true', maxCarryOverDays:'5',
  // Annual leave accrual (16 base + 1 day per 2 years)
  annualLeaveBaseDays:'16', annualLeaveAccrualDays:'1', annualLeaveAccrualYears:'2',
  // Extended leave policy
  bereavementLeaveDays:'3', marriageLeaveDays:'3', studyLeaveDays:'5',
  unpaidLeaveEnabled:'true', maxUnpaidLeaveDays:'30',
  leaveExpiryEnabled:'true', leaveExpiryMonths:'12',
  leaveAdvanceEnabled:'false', maxAdvanceLeaveDays:'5',
  requireLeaveApproval:'true', minLeaveNoticeDays:'3',
  halfDayLeaveEnabled:'true',
  // Seniority accrual
  seniorityAccrualEnabled:'false',
  seniorityUnder6mDays:'0',
  seniority6mTo1yDays:'7',
  // ── Split-session (two-session shift) rules ──────────────────────────────
  splitSessionEnabled:'true',
  splitSessionMissedRule:'half_day',   // 'half_day' | 'full_absent' | 'deduction_only'
  splitSessionMissedDeduction:'50',    // ETB per missed session (when rule='deduction_only')
  splitSessionGraceMinutes:'10',       // grace window for late lunch return before penalty
  splitSessionLunchMaxMinutes:'90',    // max allowed lunch duration before overtime lunching penalty
  splitSessionLunchOverDeduction:'20', // ETB per extra minute over max lunch duration
};
const INIT_PAY = {
  standard_working_days:'26', daily_rate_basis:'basic', absent_deduction_mode:'full_day',
  late_deduction_enabled:'false', late_minutes_threshold:'30', late_deduction_percent:'0.5',
  overtime_rate_standard:'1.5', overtime_rate_night:'1.75',
  overtime_rate_weekend:'2.0', overtime_rate_holiday:'2.5',
};
type CK  = keyof typeof INIT;
type PK  = keyof typeof INIT_PAY;
type Tab = 'overview'|'departments'|'positions'|'allowances'|'shifts'
          |'late'|'absence'|'overtime'|'work'|'payroll'|'leave'|'training';

// ── Navigation groups ──────────────────────────────────────────────────────────
const NAV_GROUPS = [
  { label:'Organization', items:[
    { id:'overview'    as Tab, label:'Overview',    icon:FaChartBar   },
    { id:'departments' as Tab, label:'Departments', icon:FaBuilding   },
    { id:'positions'   as Tab, label:'Positions',   icon:FaBriefcase  },
    { id:'allowances'  as Tab, label:'Allowances',  icon:FaDollarSign },
    { id:'shifts'      as Tab, label:'Shifts',      icon:FaLayerGroup },
  ]},
  { label:'Attendance Policy', items:[
    { id:'late'     as Tab, label:'Late Policy', icon:FaUserClock     },
    { id:'absence'  as Tab, label:'Absence',     icon:FaCalendarTimes },
    { id:'overtime' as Tab, label:'Overtime',    icon:FaChartLine     },
    { id:'work'     as Tab, label:'Work Hours',  icon:FaClock         },
  ]},
  { label:'Compensation', items:[
    { id:'payroll' as Tab, label:'Payroll',      icon:FaMoneyBillWave },
    { id:'leave'   as Tab, label:'Leave Policy', icon:FaUmbrellaBeach },
  ]},
  { label:'Development', items:[
    { id:'training' as Tab, label:'Training & Dev', icon:FaGraduationCap },
  ]},
];

// ══════════════════════════════════════════════════════════════════════════════
//  LiveAttendancePanel — fetches today's attendance and shows it inline
//  inside the Attendance Policy tabs so policy settings map to live data.
// ══════════════════════════════════════════════════════════════════════════════
type AttendanceFocus = 'late' | 'absent' | 'overtime' | 'all';

interface LiveAttendancePanelProps {
  focus: AttendanceFocus;
  gracePeriod?: number;    // late grace (min) — for late tab
  overtimeMin?:  number;   // min OT minutes — for overtime tab
}

function LiveAttendancePanel({ focus, gracePeriod = 0, overtimeMin = 0 }: LiveAttendancePanelProps) {
  const [records,  setRecords]  = useState<LiveAttendanceRecord[]>([]);
  const [loading,  setLoading]  = useState(false);
  const [fetched,  setFetched]  = useState(false);
  const [expanded, setExpanded] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const tok  = () => localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
  const hdrs = (): Record<string,string> => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/v1/hr/attendance/?date=${todayStr}&page_size=200`, { headers: hdrs() });
      if (r.ok) {
        const data = await r.json();
        setRecords(Array.isArray(data) ? data : (data.results ?? []));
        setFetched(true);
        setExpanded(true);
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [todayStr]);

  // Derive focused subset
  const focused = records.filter(rec => {
    if (focus === 'late')     return rec.status === 'late' || (rec.late_minutes > gracePeriod && rec.late_minutes > 0);
    if (focus === 'absent')   return rec.status === 'absent';
    if (focus === 'overtime') return rec.overtime > 0 && (rec.overtime * 60) >= overtimeMin;
    return true;
  });

  const present  = records.filter(r => r.status === 'present').length;
  const late     = records.filter(r => r.status === 'late').length;
  const absent   = records.filter(r => r.status === 'absent').length;
  const onLeave  = records.filter(r => r.status === 'on_leave').length;
  const otCount  = records.filter(r => r.overtime > 0).length;
  const avgLate  = late > 0
    ? Math.round(records.filter(r => r.status === 'late').reduce((s, r) => s + r.late_minutes, 0) / late)
    : 0;
  const totalOT  = records.reduce((s, r) => s + (r.overtime ?? 0), 0);

  const STATUS_COLOR: Record<string,string> = {
    present:  'bg-emerald-100 text-emerald-700',
    late:     'bg-orange-100 text-orange-700',
    absent:   'bg-red-100 text-red-600',
    on_leave: 'bg-purple-100 text-purple-700',
    half_day: 'bg-yellow-100 text-yellow-700',
  };

  const focusLabel: Record<AttendanceFocus,string> = {
    late:     'Late Arrivals Today',
    absent:   'Absent Today',
    overtime: 'Overtime Today',
    all:      "All Today's Records",
  };

  const focusColor: Record<AttendanceFocus,string> = {
    late:     'from-orange-500 to-amber-500',
    absent:   'from-red-500 to-rose-500',
    overtime: 'from-green-600 to-emerald-500',
    all:      'from-blue-600 to-blue-500',
  };

  const focusIcon: Record<AttendanceFocus, React.ElementType> = {
    late:     FaRegClock,
    absent:   FaUserTimes,
    overtime: FaBolt,
    all:      FaCalendarDay,
  };
  const FocusIcon = focusIcon[focus];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className={`bg-gradient-to-r ${focusColor[focus]} px-6 py-4 flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
            <FocusIcon className="text-white text-sm" />
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm">Live Attendance · {todayStr}</h3>
            <p className="text-white/65 text-xs mt-0.5">{focusLabel[focus]}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {fetched && (
            <Link to="/admin/hr-attendance"
              className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors">
              Full View <FaExternalLinkAlt className="text-[8px]" />
            </Link>
          )}
          <button
            onClick={fetched ? () => setExpanded(v => !v) : load}
            disabled={loading}
            className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60">
            {loading
              ? <><FaSync className="animate-spin text-[9px]" /> Loading…</>
              : fetched
                ? expanded ? 'Collapse' : 'Expand'
                : <><FaSync className="text-[9px]" /> Load Data</>
            }
          </button>
        </div>
      </div>

      {/* KPI strip — always visible once fetched */}
      {fetched && (
        <div className="grid grid-cols-5 divide-x divide-gray-100 border-b border-gray-100">
          {[
            { label:'Present',  value:present,                icon:FaUserCheck,  color:'text-emerald-600' },
            { label:'Late',     value:late,                   icon:FaRegClock,   color:'text-orange-600'  },
            { label:'Absent',   value:absent,                 icon:FaUserTimes,  color:'text-red-600'     },
            { label:'On Leave', value:onLeave,                icon:FaCalendarDay,color:'text-purple-600'  },
            { label:'OT Staff', value:otCount,                icon:FaBolt,       color:'text-green-600'   },
          ].map(k => (
            <div key={k.label} className="flex flex-col items-center py-3 px-2">
              <k.icon className={`${k.color} text-base mb-1`} />
              <p className={`font-primary text-xl font-bold ${k.color}`}>{k.value}</p>
              <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-0.5">{k.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Expanded table */}
      {fetched && expanded && (
        <div className="p-5">
          {/* Context strip */}
          {focus === 'late' && avgLate > 0 && (
            <div className="mb-4 bg-orange-50 border border-orange-100 rounded-xl px-4 py-3 flex items-center gap-3 text-sm">
              <FaRegClock className="text-orange-500 shrink-0" />
              <span className="text-orange-800">
                Average lateness today: <strong>{avgLate} min</strong>.
                {avgLate > gracePeriod
                  ? <> Exceeds grace period of <strong>{gracePeriod} min</strong> → deductions apply.</>
                  : <> Within grace period of <strong>{gracePeriod} min</strong> → no deductions yet.</>
                }
              </span>
            </div>
          )}
          {focus === 'overtime' && totalOT > 0 && (
            <div className="mb-4 bg-green-50 border border-green-100 rounded-xl px-4 py-3 flex items-center gap-3 text-sm">
              <FaBolt className="text-green-500 shrink-0" />
              <span className="text-green-800">
                Total overtime today: <strong>{totalOT.toFixed(1)} hrs</strong> across <strong>{otCount} employees</strong>.
                Min qualifying: <strong>{overtimeMin} min</strong>.
              </span>
            </div>
          )}
          {focus === 'absent' && absent > 0 && (
            <div className="mb-4 bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex items-center gap-3 text-sm">
              <FaUserTimes className="text-red-400 shrink-0" />
              <span className="text-red-800">
                <strong>{absent} absent</strong> today. Based on current policy, potential deductions: <strong>{absent} × day-rate ETB</strong>.
              </span>
            </div>
          )}

          {focused.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-400">
              <FaUserCheck className="text-3xl text-gray-200" />
              <p className="text-sm">No {focusLabel[focus].toLowerCase()} to show.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-100">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="text-left px-4 py-2.5">Employee</th>
                    <th className="text-left px-4 py-2.5">Department</th>
                    <th className="text-left px-4 py-2.5">Check-In</th>
                    <th className="text-left px-4 py-2.5">Check-Out</th>
                    {(focus === 'late' || focus === 'all') && <th className="text-right px-4 py-2.5">Late (min)</th>}
                    {(focus === 'overtime' || focus === 'all') && <th className="text-right px-4 py-2.5">OT (hrs)</th>}
                    <th className="text-left px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {focused.slice(0, 15).map(rec => (
                    <tr key={rec.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-gray-800 whitespace-nowrap">{rec.employee_name}</td>
                      <td className="px-4 py-2.5 text-gray-500 text-xs">{rec.department || '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-600">{rec.check_in ?? '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-600">{rec.check_out ?? '—'}</td>
                      {(focus === 'late' || focus === 'all') && (
                        <td className="px-4 py-2.5 text-right">
                          {rec.late_minutes > 0
                            ? <span className={`font-bold text-xs ${rec.late_minutes > gracePeriod ? 'text-red-600' : 'text-orange-500'}`}>{rec.late_minutes}</span>
                            : <span className="text-gray-300 text-xs">—</span>
                          }
                        </td>
                      )}
                      {(focus === 'overtime' || focus === 'all') && (
                        <td className="px-4 py-2.5 text-right">
                          {rec.overtime > 0
                            ? <span className="font-bold text-xs text-green-600">{rec.overtime.toFixed(2)}</span>
                            : <span className="text-gray-300 text-xs">—</span>
                          }
                        </td>
                      )}
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${STATUS_COLOR[rec.status] ?? 'bg-gray-100 text-gray-500'}`}>
                          {rec.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {focused.length > 15 && (
                <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400 text-center">
                  Showing 15 of {focused.length} records.{' '}
                  <Link to="/admin/hr-attendance" className="text-accent font-semibold hover:underline">
                    View all in Attendance <FaExternalLinkAlt className="inline text-[9px] ml-0.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
            <span>Last loaded: {new Date().toLocaleTimeString()}</span>
            <button onClick={load} disabled={loading}
              className="flex items-center gap-1.5 text-accent font-semibold hover:underline disabled:opacity-50">
              <FaSync className={`text-[9px] ${loading?'animate-spin':''}`} /> Refresh
            </button>
          </div>
        </div>
      )}

      {/* Not yet fetched state */}
      {!fetched && !loading && (
        <div className="flex flex-col items-center justify-center py-10 gap-3 text-gray-400">
          <FaCalendarDay className="text-3xl text-gray-200" />
          <p className="text-sm">Click "Load Data" to see today's live attendance for this policy.</p>
          <button onClick={load}
            className="flex items-center gap-2 bg-accent text-white text-xs font-semibold px-5 py-2.5 rounded-xl hover:bg-accent/90 transition-colors">
            <FaSync className="text-[10px]" /> Load Today's Attendance
          </button>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  NumField — STABLE top-level component (NEVER defined inside another component)
//  Single click activates. Type multi-digit numbers freely. +/- buttons work.
//  Arrow Up/Down steps. Enter saves. Blur normalises value.
// ══════════════════════════════════════════════════════════════════════════════
interface NumFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  suffix?: string;
  min?: number;
  step?: number;
}
function NumField({ id, label, value, onChange, onSave, suffix='', min=0, step=1 }: NumFieldProps) {
  const num = parseFloat(value) || 0;
  const dec = step < 1 ? (String(step).split('.')[1]?.length ?? 0) : 0;
  const fmt = (n: number) => {
    const clamped = Math.max(min, n);
    return dec > 0 ? clamped.toFixed(dec) : String(Math.round(clamped));
  };
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer">
        {label}
      </label>
      <div className="flex items-center gap-2">
        {/* [ − ] [ value ] [ + ]  all in one border box */}
        <div className="flex-1 flex items-stretch rounded-xl border border-gray-200 bg-white overflow-hidden
          transition-all hover:border-gray-300 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
          <button type="button" tabIndex={-1}
            onMouseDown={e => { e.preventDefault(); onChange(fmt(num - step)); }}
            className="w-10 flex items-center justify-center text-xl font-light text-gray-400
              hover:text-accent hover:bg-gray-50 border-r border-gray-100 transition-colors select-none shrink-0"
            aria-label={`Decrease ${label}`}>−</button>

          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={value}
            /* ── The key fix: allow any digit sequence while typing, normalise on blur ── */
            onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))}
            onFocus={e => e.target.select()}
            onBlur={e => {
              const n = parseFloat(e.target.value);
              onChange(!isNaN(n) ? fmt(n) : fmt(min));
            }}
            onKeyDown={e => {
              if (e.key === 'Enter')     { e.preventDefault(); onSave(); }
              if (e.key === 'ArrowUp')   { e.preventDefault(); onChange(fmt(num + step)); }
              if (e.key === 'ArrowDown') { e.preventDefault(); onChange(fmt(Math.max(min, num - step))); }
            }}
            className="flex-1 min-w-0 px-3 py-2.5 text-sm text-center font-semibold
              text-gray-800 bg-transparent focus:outline-none"
            aria-label={label}
          />

          <button type="button" tabIndex={-1}
            onMouseDown={e => { e.preventDefault(); onChange(fmt(num + step)); }}
            className="w-10 flex items-center justify-center text-xl font-light text-gray-400
              hover:text-accent hover:bg-gray-50 border-l border-gray-100 transition-colors select-none shrink-0"
            aria-label={`Increase ${label}`}>+</button>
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

// ── Small shared UI helpers ────────────────────────────────────────────────────
function Card({ title, sub, grad, children }: { title:string; sub?:string; grad:string; children:React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className={`bg-gradient-to-r ${grad} px-6 py-4`}>
        <h3 className="text-white font-semibold text-sm">{title}</h3>
        {sub && <p className="text-white/65 text-xs mt-0.5">{sub}</p>}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}
function InfoBox({ color, children }: { color:'blue'|'amber'|'green'|'red'|'purple'|'indigo'; children:React.ReactNode }) {
  const s: Record<string,string> = {
    blue:'bg-blue-50 border-blue-200 text-blue-800', amber:'bg-amber-50 border-amber-200 text-amber-800',
    green:'bg-green-50 border-green-200 text-green-800', red:'bg-red-50 border-red-200 text-red-800',
    purple:'bg-purple-50 border-purple-200 text-purple-800', indigo:'bg-indigo-50 border-indigo-200 text-indigo-800',
  };
  return <div className={`border rounded-xl px-4 py-3 text-sm mt-4 ${s[color]}`}>{children}</div>;
}
function QuickLink({ icon:Icon, label, to, bg }: { icon:React.ElementType; label:string; to:string; bg:string }) {
  return (
    <Link to={to} className="group flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3 hover:shadow-md transition-all hover:border-gray-200">
      <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform`}>
        <Icon className="text-sm" />
      </div>
      <span className="text-sm font-medium text-gray-700 flex-1 truncate">{label}</span>
      <FaArrowRight className="text-[10px] text-gray-300 group-hover:text-accent transition-colors shrink-0" />
    </Link>
  );
}
function Modal({ title, onClose, children }: { title:string; onClose:()=>void; children:React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background:'rgba(15,23,42,0.6)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h3 id="modal-title" className="font-semibold text-lg text-gray-900">{title}</h3>
          <button onClick={onClose} aria-label="Close"
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300">
            <FaTimes className="text-xs" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
function KpiBlock({ label, value, bg }: { label:string; value:string; bg:string }) {
  return (
    <div className={`${bg} rounded-2xl p-5 text-white`}>
      <p className="font-primary text-3xl font-bold leading-none">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-[3px] text-white/65 mt-2">{label}</p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  GridControl — column density picker (1 → 2 → 3 → 4 cols)
// ══════════════════════════════════════════════════════════════════════════════
interface GridControlProps {
  cols: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label?: string;
}
function GridControl({ cols, onChange, min = 1, max = 4, label }: GridControlProps) {
  const icons: Record<number, React.ElementType> = { 1: FaList, 2: FaTh, 3: FaThLarge, 4: FaThLarge };
  const colLabels: Record<number, string> = { 1: '1 col', 2: '2 cols', 3: '3 cols', 4: '4 cols' };
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider hidden sm:block">{label}</span>}
      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, cols - 1))}
          disabled={cols <= min}
          title="Fewer columns"
          aria-label="Decrease columns"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:bg-white hover:text-gray-800 hover:shadow-sm disabled:opacity-30 disabled:cursor-not-allowed transition-all">
          <FaMinus className="text-[9px]" />
        </button>
        {Array.from({ length: max - min + 1 }, (_, i) => i + min).map(n => {
          const Icon = icons[n] ?? FaTh;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              title={colLabels[n]}
              aria-label={colLabels[n]}
              aria-pressed={cols === n}
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] transition-all
                ${cols === n
                  ? 'bg-white shadow-sm text-accent font-bold'
                  : 'text-gray-400 hover:bg-white/70 hover:text-gray-700'}`}>
              <Icon />
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onChange(Math.min(max, cols + 1))}
          disabled={cols >= max}
          title="More columns"
          aria-label="Increase columns"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:bg-white hover:text-gray-800 hover:shadow-sm disabled:opacity-30 disabled:cursor-not-allowed transition-all">
          <span className="text-base font-light leading-none" style={{ marginTop: '-1px' }}>+</span>
        </button>
      </div>
      <span className="text-[10px] text-gray-400 font-semibold tabular-nums w-10 hidden sm:block">{colLabels[cols]}</span>
    </div>
  );
}

// ── colsClass helper ──────────────────────────────────────────────────────────
function colsClass(n: number): string {
  return { 1: 'grid-cols-1', 2: 'grid-cols-1 sm:grid-cols-2', 3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', 4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' }[n] ?? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
}

// ══════════════════════════════════════════════════════════════════════════════
//  ShareModal — export HR config as PDF / CSV / copy link / print
// ══════════════════════════════════════════════════════════════════════════════
interface ShareModalProps {
  onClose: () => void;
  cfg: Record<string, string>;
  depts: { id: number; name: string; head_count?: number }[];
  positions: { id: number; title: string; level: string }[];
  shifts: { id: number; name: string; start_time: string; end_time: string; is_active: boolean }[];
  allowances: { id: number; name: string; type: string; is_taxable: boolean }[];
}
function ShareModal({ onClose, cfg, depts, positions, shifts, allowances }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [exported, setExported] = useState<string | null>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  function buildCSV(): string {
    const rows: string[][] = [
      ['HR Configuration Export'],
      ['Generated', new Date().toLocaleString()],
      [],
      ['=== ATTENDANCE POLICY ==='],
      ['Setting', 'Value'],
      ['Late Grace Period (min)', cfg.lateGracePeriod],
      ['Late Deduction Per Minute (ETB)', cfg.lateDeductionPerMinute],
      ['Late Warning Threshold', cfg.lateWarningThreshold],
      ['Absence Deduction Per Day (ETB)', cfg.absenceDeductionPerDay],
      ['Overtime Rate (%)', cfg.overtimeRate],
      ['Standard Work Hours / Day', cfg.standardWorkHours],
      ['Standard Work Days / Week', cfg.standardWorkDays],
      ['Break Duration (min)', cfg.breakDuration],
      [],
      ['=== LEAVE POLICY ==='],
      ['Setting', 'Value'],
      ['Annual Leave Days', cfg.annualLeaveDays],
      ['Sick Leave Days', cfg.sickLeaveDays],
      ['Maternity Leave Days', cfg.maternityLeaveDays],
      ['Paternity Leave Days', cfg.paternityLeaveDays],
      ['Bereavement Leave Days', cfg.bereavementLeaveDays],
      ['Max Carry-Over Days', cfg.maxCarryOverDays],
      [],
      ['=== PAYROLL ==='],
      ['Setting', 'Value'],
      ['Payroll Day', cfg.payrollDay],
      ['Currency', cfg.payrollCurrency],
      ['Minimum Wage (ETB)', cfg.minimumWage],
      ['Pension Rate (%)', cfg.pensionRate],
      ['Employer Pension Rate (%)', cfg.employerPensionRate],
      [],
      ['=== DEPARTMENTS ==='],
      ['Name', 'Head Count'],
      ...depts.map(d => [d.name, String(d.head_count ?? 0)]),
      [],
      ['=== POSITIONS ==='],
      ['Title', 'Level'],
      ...positions.map(p => [p.title, p.level]),
      [],
      ['=== SHIFTS ==='],
      ['Name', 'Start', 'End', 'Active'],
      ...shifts.map(s => [s.name, s.start_time, s.end_time, s.is_active ? 'Yes' : 'No']),
      [],
      ['=== ALLOWANCE TYPES ==='],
      ['Name', 'Type', 'Taxable'],
      ...allowances.map(a => [a.name, a.type, a.is_taxable ? 'Taxable' : 'Tax-Free']),
    ];
    return rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  }

  function downloadCSV() {
    const csv = buildCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hr-config-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExported('csv');
    setTimeout(() => setExported(null), 2500);
  }

  function printConfig() {
    window.print();
    setExported('print');
    setTimeout(() => setExported(null), 2500);
  }

  function copyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }).catch(() => {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  function downloadJSON() {
    const data = {
      exported_at: new Date().toISOString(),
      config: cfg,
      departments: depts,
      positions,
      shifts,
      allowances,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hr-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported('json');
    setTimeout(() => setExported(null), 2500);
  }

  const actions = [
    {
      id: 'csv',
      icon: FaFileCsv,
      label: 'Export CSV',
      desc: 'All settings, departments, shifts & allowances',
      color: 'bg-green-600',
      ring: 'ring-green-200',
      hover: 'hover:bg-green-700',
      action: downloadCSV,
    },
    {
      id: 'json',
      icon: FaDownload,
      label: 'Export JSON',
      desc: 'Full structured data for integration',
      color: 'bg-blue-600',
      ring: 'ring-blue-200',
      hover: 'hover:bg-blue-700',
      action: downloadJSON,
    },
    {
      id: 'print',
      icon: FaPrint,
      label: 'Print / Save PDF',
      desc: 'Print this page or save as PDF via browser',
      color: 'bg-slate-600',
      ring: 'ring-slate-200',
      hover: 'hover:bg-slate-700',
      action: printConfig,
    },
    {
      id: 'copy',
      icon: FaCopy,
      label: copied ? 'Link Copied!' : 'Copy Page Link',
      desc: 'Share a direct link to this configuration page',
      color: copied ? 'bg-emerald-600' : 'bg-purple-600',
      ring: copied ? 'ring-emerald-200' : 'ring-purple-200',
      hover: copied ? '' : 'hover:bg-purple-700',
      action: copyLink,
    },
  ] as const;

  const summaryItems = [
    { label: 'Departments', value: depts.length },
    { label: 'Positions', value: positions.length },
    { label: 'Shifts', value: shifts.length },
    { label: 'Allowance Types', value: allowances.length },
    { label: 'Leave Types', value: 6 },
    { label: 'Tax Brackets', value: 6 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog" aria-modal="true" aria-labelledby="share-modal-title">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
              <FaShareAlt className="text-white text-sm" />
            </div>
            <div>
              <h3 id="share-modal-title" className="text-white font-semibold">Share / Export HR Config</h3>
              <p className="text-white/55 text-xs mt-0.5">Download, print or copy a link</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors">
            <FaTimes className="text-xs" />
          </button>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-3 border-b border-gray-100 divide-x divide-gray-100">
          {summaryItems.slice(0, 3).map(s => (
            <div key={s.label} className="flex flex-col items-center py-3">
              <p className="text-lg font-bold text-gray-800">{s.value}</p>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 border-b border-gray-100 divide-x divide-gray-100">
          {summaryItems.slice(3).map(s => (
            <div key={s.label} className="flex flex-col items-center py-3">
              <p className="text-lg font-bold text-gray-800">{s.value}</p>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="p-6 space-y-3">
          {actions.map(a => {
            const Icon = a.icon;
            const done = (a.id === 'copy' && copied) || (exported === a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={a.action}
                className={`w-full flex items-center gap-4 ${a.color} ${a.hover} text-white px-5 py-3.5 rounded-xl transition-all
                  ${done ? `ring-2 ${a.ring}` : ''}`}>
                <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                  {done ? <FaCheck className="text-sm" /> : <Icon className="text-sm" />}
                </div>
                <div className="text-left">
                  <p className="font-semibold text-sm">{a.label}</p>
                  <p className="text-white/65 text-xs mt-0.5">{a.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-6 pb-5">
          <button onClick={onClose}
            className="w-full border border-gray-200 text-gray-500 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  Main component
// ══════════════════════════════════════════════════════════════════════════════
export default function AdminHRConfig() {
  const [cfg,  setCfg]  = useState<typeof INIT>(() => {
    try { const s = localStorage.getItem('hr_config'); return s ? { ...INIT, ...JSON.parse(s) } : INIT; }
    catch { return INIT; }
  });
  const [pay,  setPay]  = useState(INIT_PAY);
  const [tab,  setTab]  = useState<Tab>('overview');
  const [loading,setLD] = useState(true);
  const [saving, setSV] = useState(false);
  const [saved,  setSD] = useState(false);
  const [err,    setErr]= useState('');

  const [depts,    setDepts]   = useState<Department[]>([]);
  const [positions,setPoss]    = useState<Position[]>([]);
  const [allowances,setAllows] = useState<AllowanceType[]>([]);
  const [shifts,   setShifts]  = useState<ShiftItem[]>([]);
  const [eLoad,    setELoad]   = useState(false);

  const [dModal, setDModal] = useState(false);
  const [dForm,  setDForm]  = useState({ name:'', description:'', manager:'' });
  const [dEditId,setDEId]   = useState<number|null>(null);

  const [pModal, setPModal] = useState(false);
  const [pForm,  setPForm]  = useState({ title:'', department:'', level:'staff' });
  const [pEditId,setPEId]   = useState<number|null>(null);

  const [aModal, setAModal] = useState(false);
  const [aForm,  setAForm]  = useState({ name:'', type:'other', is_taxable:true, description:'' });
  const [aEditId,setAEId]   = useState<number|null>(null);

  const [sModal, setSModal] = useState(false);
  const [sForm,  setSForm]  = useState({ name:'', shift_type:'morning', start_time:'08:00', end_time:'16:00', is_active:true });
  const [sEditId,setSEId]   = useState<number|null>(null);
  const [formErr, setFormErr] = useState('');

  // ── Grid column density (per section) ────────────────────────────────────
  const [deptCols,  setDeptCols]  = useState(3);  // departments
  const [posCols,   setPosCols]   = useState(3);  // positions (card view)
  const [allowCols, setAllowCols] = useState(3);  // allowances
  const [shiftCols, setShiftCols] = useState(3);  // shifts

  // ── Share modal ───────────────────────────────────────────────────────────
  const [shareOpen, setShareOpen] = useState(false);

  // ── Live leave balance state ───────────────────────────────────────────────
  interface LiveBalance { id:number; employee_name:string; employee_id_no:string; department:string; leave_type_name:string; allocated_days:string; used_days:string; remaining_days:string; year:number; }
  const [liveBalances,   setLiveBalances]   = useState<LiveBalance[]>([]);
  const [liveBalLoading, setLiveBalLoading] = useState(false);
  const [liveBalYear,    setLiveBalYear]    = useState(new Date().getFullYear());
  const [liveBalFetched, setLiveBalFetched] = useState(false);

  async function fetchLiveBalances(year?: number) {
    setLiveBalLoading(true);
    try {
      const y = year ?? liveBalYear;
      const r = await fetch(`/api/v1/hr/leave-balances/?year=${y}&page_size=500`, { headers: hdrs() });
      if (r.ok) {
        const data = await r.json();
        const items: LiveBalance[] = Array.isArray(data) ? data : (data.results ?? []);
        setLiveBalances(items);
        setLiveBalFetched(true);
      }
    } catch { /* ignore */ }
    finally { setLiveBalLoading(false); }
  }

  const tok  = () => localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
  const hdrs = (): Record<string,string> => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });
  const sc   = (k:CK, v:string) => setCfg(x => ({ ...x, [k]:v }));
  const sp   = (k:PK, v:string) => setPay(x => ({ ...x, [k]:v }));
  const togC = (k:CK) => setCfg(x => ({ ...x, [k]: x[k]==='true'?'false':'true' }));
  const togP = (k:PK) => setPay(x => ({ ...x, [k]: x[k]==='true'?'false':'true' }));

  // prev/next tab helpers — declared early so keyboard shortcut useEffect can use them
  const allTabs = NAV_GROUPS.flatMap(g => g.items);
  const tabIdx  = allTabs.findIndex(i => i.id === tab);
  const prevTab = allTabs[tabIdx - 1];
  const nextTab = allTabs[tabIdx + 1];

  // ── Ctrl+S / Alt+Arrow keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); }
      if (e.altKey && e.key === 'ArrowRight' && nextTab) { e.preventDefault(); setTab(nextTab.id); }
      if (e.altKey && e.key === 'ArrowLeft'  && prevTab) { e.preventDefault(); setTab(prevTab.id); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, prevTab, nextTab]);

  // ── Auto-load live balances when leave tab is opened ─────────────────────────
  useEffect(() => {
    if (tab === 'leave' && !liveBalFetched) {
      fetchLiveBalances(liveBalYear);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // ── Load HR config ────────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch('/api/v1/hr/configuration/', { headers:hdrs() });
        if (r.ok) {
          const d = await r.json();
          const m: any = {};
          const MAP: Record<string,string> = {
            lateGracePeriod:'late_grace_period', lateDeductionStart:'late_deduction_start',
            lateDeductionPerMinute:'late_deduction_per_minute', lateWarningThreshold:'late_warning_threshold',
            lateSuspensionThreshold:'late_suspension_threshold', absenceDeductionPerDay:'absence_deduction_per_day',
            unpaidLeaveDeduction:'unpaid_leave_deduction', absenceWarningThreshold:'absence_warning_threshold',
            absenceSuspensionThreshold:'absence_suspension_threshold',
            absenceLateToAbsentEnabled:'absence_late_to_absent_enabled',
            absenceLateToAbsentMinutes:'absence_late_to_absent_minutes',
            requireMedicalCertificate:'require_medical_certificate', medicalCertificateDays:'medical_certificate_days',
            overtimeEnabled:'overtime_enabled', overtimeRate:'overtime_rate', overtimeMinMinutes:'overtime_min_minutes',
            weekendOvertimeRate:'weekend_overtime_rate', holidayOvertimeRate:'holiday_overtime_rate',
            overtimeApprovalRequired:'overtime_approval_required', standardWorkHours:'standard_work_hours',
            standardWorkDays:'standard_work_days', monthlyWorkHours:'monthly_work_hours',
            breakDuration:'break_duration', breakPaid:'break_paid', payrollDay:'payroll_day',
            breakDeductionIfMissed:'break_deduction_if_missed',
            checkInTolerance:'check_in_tolerance', checkOutTolerance:'check_out_tolerance',
            earlyLeaveGracePeriod:'early_leave_grace_period',
            earlyLeaveDeduction:'early_leave_deduction',
            earlyLeaveWarningThreshold:'early_leave_warning_threshold',
            minimumWage:'minimum_wage', taxDeductionEnabled:'tax_deduction_enabled',
            pensionDeductionEnabled:'pension_deduction_enabled', pensionRate:'pension_rate',
            employerPensionRate:'employer_pension_rate',
            taxBracket1Limit:'tax_bracket1_limit', taxBracket1Rate:'tax_bracket1_rate', taxBracket1Deductible:'tax_bracket1_deductible',
            taxBracket2Limit:'tax_bracket2_limit', taxBracket2Rate:'tax_bracket2_rate', taxBracket2Deductible:'tax_bracket2_deductible',
            taxBracket3Limit:'tax_bracket3_limit', taxBracket3Rate:'tax_bracket3_rate', taxBracket3Deductible:'tax_bracket3_deductible',
            taxBracket4Limit:'tax_bracket4_limit', taxBracket4Rate:'tax_bracket4_rate', taxBracket4Deductible:'tax_bracket4_deductible',
            taxBracket5Limit:'tax_bracket5_limit', taxBracket5Rate:'tax_bracket5_rate', taxBracket5Deductible:'tax_bracket5_deductible',
            taxBracket6Limit:'tax_bracket6_limit', taxBracket6Rate:'tax_bracket6_rate', taxBracket6Deductible:'tax_bracket6_deductible',
            annualLeaveDays:'annual_leave_days', sickLeaveDays:'sick_leave_days',
            annualLeaveBaseDays:'annual_leave_base_days',
            annualLeaveAccrualDays:'annual_leave_accrual_days',
            annualLeaveAccrualYears:'annual_leave_accrual_years',

            maternityLeaveDays:'maternity_leave_days', paternityLeaveDays:'paternity_leave_days',
            carryOverLeave:'carry_over_leave', maxCarryOverDays:'max_carry_over_days',
            bereavementLeaveDays:'bereavement_leave_days', marriageLeaveDays:'marriage_leave_days',
            studyLeaveDays:'study_leave_days',
            unpaidLeaveEnabled:'unpaid_leave_enabled', maxUnpaidLeaveDays:'max_unpaid_leave_days',
            leaveExpiryEnabled:'leave_expiry_enabled', leaveExpiryMonths:'leave_expiry_months',
            leaveAdvanceEnabled:'leave_advance_enabled', maxAdvanceLeaveDays:'max_advance_leave_days',
            requireLeaveApproval:'require_leave_approval', minLeaveNoticeDays:'min_leave_notice_days',
            halfDayLeaveEnabled:'half_day_leave_enabled',
            seniorityAccrualEnabled:'seniority_accrual_enabled',
            seniorityUnder6mDays:'seniority_under_6m_days',
            seniority6mTo1yDays:'seniority_6m_to_1y_days',
            // Split session rules
            splitSessionEnabled:'split_session_enabled',
            splitSessionMissedRule:'split_session_missed_rule',
            splitSessionMissedDeduction:'split_session_missed_deduction',
            splitSessionGraceMinutes:'split_session_grace_minutes',
            splitSessionLunchMaxMinutes:'split_session_lunch_max_minutes',
            splitSessionLunchOverDeduction:'split_session_lunch_over_deduction',
          };
          for (const [fk, bk] of Object.entries(MAP)) m[fk] = String(d[bk] ?? (INIT as any)[fk]);
          m.payrollCurrency = d.payroll_currency ?? 'ETB';
          const merged = { ...INIT, ...m };
          setCfg(merged);
          localStorage.setItem('hr_config', JSON.stringify(merged));
        }
      } catch (e: any) { setErr(e.message); }
      finally { setLD(false); }
    };
    load();
    fetch('/api/v1/hr/payroll-config/', { headers:hdrs() }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return;
      setPay({
        standard_working_days: String(d.standard_working_days ?? 26),
        daily_rate_basis:      d.daily_rate_basis ?? 'basic',
        absent_deduction_mode: d.absent_deduction_mode ?? 'full_day',
        late_deduction_enabled:String(d.late_deduction_enabled ?? false),
        late_minutes_threshold:String(d.late_minutes_threshold ?? 30),
        late_deduction_percent:String(d.late_deduction_percent ?? '0.5'),
        overtime_rate_standard:String(d.overtime_rate_standard ?? '1.5'),
        overtime_rate_night:   String(d.overtime_rate_night ?? '1.75'),
        overtime_rate_weekend: String(d.overtime_rate_weekend ?? '2.0'),
        overtime_rate_holiday: String(d.overtime_rate_holiday ?? '2.5'),
      });
    }).catch(() => {});
  }, []);

  // ── Load entities ─────────────────────────────────────────────────────────────
  const loadEnt = async () => {
    setELoad(true);
    try {
      const [dr,pr,ar,sr] = await Promise.all([
        fetch('/api/v1/hr/departments/',    { headers:hdrs() }),
        fetch('/api/v1/hr/positions/',      { headers:hdrs() }),
        fetch('/api/v1/hr/allowance-types/',{ headers:hdrs() }),
        fetch('/api/v1/hr/shifts/',         { headers:hdrs() }),
      ]);
      if (dr.ok) { const d = await dr.json(); setDepts(d.results ?? d); }
      if (pr.ok) { const d = await pr.json(); setPoss(d.results  ?? d); }
      if (ar.ok) { const d = await ar.json(); setAllows(d.results ?? d); }
      if (sr.ok) { const d = await sr.json(); setShifts(d.results ?? d); }
    } finally { setELoad(false); }
  };
  useEffect(() => { loadEnt(); }, []);

  // ── Save ──────────────────────────────────────────────────────────────────────
  const save = async () => {
    setSV(true); setSD(false); setErr('');
    try {
      const body = {
        late_grace_period:parseInt(cfg.lateGracePeriod),
        late_deduction_start:parseInt(cfg.lateDeductionStart),
        late_deduction_per_minute:parseFloat(cfg.lateDeductionPerMinute),
        late_warning_threshold:parseInt(cfg.lateWarningThreshold),
        late_suspension_threshold:parseInt(cfg.lateSuspensionThreshold),
        absence_deduction_per_day:parseFloat(cfg.absenceDeductionPerDay),
        unpaid_leave_deduction:parseInt(cfg.unpaidLeaveDeduction),
        absence_warning_threshold:parseInt(cfg.absenceWarningThreshold),
        absence_suspension_threshold:parseInt(cfg.absenceSuspensionThreshold),
        absence_late_to_absent_enabled:cfg.absenceLateToAbsentEnabled==='true',
        absence_late_to_absent_minutes:parseInt(cfg.absenceLateToAbsentMinutes),
        require_medical_certificate:cfg.requireMedicalCertificate==='true',
        medical_certificate_days:parseInt(cfg.medicalCertificateDays),
        overtime_enabled:cfg.overtimeEnabled==='true',
        overtime_rate:parseInt(cfg.overtimeRate),
        overtime_min_minutes:parseInt(cfg.overtimeMinMinutes),
        weekend_overtime_rate:parseInt(cfg.weekendOvertimeRate),
        holiday_overtime_rate:parseInt(cfg.holidayOvertimeRate),
        overtime_approval_required:cfg.overtimeApprovalRequired==='true',
        standard_work_hours:parseInt(cfg.standardWorkHours),
        standard_work_days:parseInt(cfg.standardWorkDays),
        monthly_work_hours:parseInt(cfg.monthlyWorkHours),
        break_duration:parseInt(cfg.breakDuration),
        break_paid:cfg.breakPaid==='true',
        break_deduction_if_missed:cfg.breakDeductionIfMissed==='true',
        check_in_tolerance:parseInt(cfg.checkInTolerance),
        check_out_tolerance:parseInt(cfg.checkOutTolerance),
        early_leave_grace_period:parseInt(cfg.earlyLeaveGracePeriod),
        early_leave_deduction:parseFloat(cfg.earlyLeaveDeduction),
        early_leave_warning_threshold:parseInt(cfg.earlyLeaveWarningThreshold),
        payroll_day:parseInt(cfg.payrollDay),
        payroll_currency:cfg.payrollCurrency,
        minimum_wage:parseFloat(cfg.minimumWage),
        tax_deduction_enabled:cfg.taxDeductionEnabled==='true',
        pension_deduction_enabled:cfg.pensionDeductionEnabled==='true',
        pension_rate:parseInt(cfg.pensionRate),
        employer_pension_rate:parseInt(cfg.employerPensionRate),
        tax_bracket1_limit:parseInt(cfg.taxBracket1Limit),  tax_bracket1_rate:parseFloat(cfg.taxBracket1Rate),  tax_bracket1_deductible:parseFloat(cfg.taxBracket1Deductible),
        tax_bracket2_limit:parseInt(cfg.taxBracket2Limit),  tax_bracket2_rate:parseFloat(cfg.taxBracket2Rate),  tax_bracket2_deductible:parseFloat(cfg.taxBracket2Deductible),
        tax_bracket3_limit:parseInt(cfg.taxBracket3Limit),  tax_bracket3_rate:parseFloat(cfg.taxBracket3Rate),  tax_bracket3_deductible:parseFloat(cfg.taxBracket3Deductible),
        tax_bracket4_limit:parseInt(cfg.taxBracket4Limit),  tax_bracket4_rate:parseFloat(cfg.taxBracket4Rate),  tax_bracket4_deductible:parseFloat(cfg.taxBracket4Deductible),
        tax_bracket5_limit:parseInt(cfg.taxBracket5Limit),  tax_bracket5_rate:parseFloat(cfg.taxBracket5Rate),  tax_bracket5_deductible:parseFloat(cfg.taxBracket5Deductible),
        tax_bracket6_limit:parseInt(cfg.taxBracket6Limit),  tax_bracket6_rate:parseFloat(cfg.taxBracket6Rate),  tax_bracket6_deductible:parseFloat(cfg.taxBracket6Deductible),
        annual_leave_days:parseInt(cfg.annualLeaveDays),
        annual_leave_base_days:parseInt(cfg.annualLeaveBaseDays || cfg.annualLeaveDays),
        annual_leave_accrual_days:parseInt(cfg.annualLeaveAccrualDays || '1'),
        annual_leave_accrual_years:parseInt(cfg.annualLeaveAccrualYears || '2'),
        sick_leave_days:parseInt(cfg.sickLeaveDays),
        maternity_leave_days:parseInt(cfg.maternityLeaveDays),
        paternity_leave_days:parseInt(cfg.paternityLeaveDays),
        carry_over_leave:cfg.carryOverLeave==='true',
        max_carry_over_days:parseInt(cfg.maxCarryOverDays),
        bereavement_leave_days:parseInt(cfg.bereavementLeaveDays),
        marriage_leave_days:parseInt(cfg.marriageLeaveDays),
        study_leave_days:parseInt(cfg.studyLeaveDays),
        unpaid_leave_enabled:cfg.unpaidLeaveEnabled==='true',
        max_unpaid_leave_days:parseInt(cfg.maxUnpaidLeaveDays),
        leave_expiry_enabled:cfg.leaveExpiryEnabled==='true',
        leave_expiry_months:parseInt(cfg.leaveExpiryMonths),
        leave_advance_enabled:cfg.leaveAdvanceEnabled==='true',
        max_advance_leave_days:parseInt(cfg.maxAdvanceLeaveDays),
        require_leave_approval:cfg.requireLeaveApproval==='true',
        min_leave_notice_days:parseInt(cfg.minLeaveNoticeDays),
        half_day_leave_enabled:cfg.halfDayLeaveEnabled==='true',
        seniority_accrual_enabled:cfg.seniorityAccrualEnabled==='true',
        seniority_under_6m_days:parseInt(cfg.seniorityUnder6mDays)||0,
        seniority_6m_to_1y_days:parseInt(cfg.seniority6mTo1yDays)||0,
        // Split session rules
        split_session_enabled:cfg.splitSessionEnabled==='true',
        split_session_missed_rule:cfg.splitSessionMissedRule,
        split_session_missed_deduction:parseFloat(cfg.splitSessionMissedDeduction)||0,
        split_session_grace_minutes:parseInt(cfg.splitSessionGraceMinutes)||0,
        split_session_lunch_max_minutes:parseInt(cfg.splitSessionLunchMaxMinutes)||90,
        split_session_lunch_over_deduction:parseFloat(cfg.splitSessionLunchOverDeduction)||0,
      };
      const r = await fetch('/api/v1/hr/configuration/', { method:'POST', headers:hdrs(), body:JSON.stringify(body) });
      if (r.ok) {
        await fetch('/api/v1/hr/payroll-config/', { method:'PUT', headers:hdrs(), body:JSON.stringify({
          standard_working_days:parseInt(pay.standard_working_days),
          daily_rate_basis:pay.daily_rate_basis,
          absent_deduction_mode:pay.absent_deduction_mode,
          late_deduction_enabled:pay.late_deduction_enabled==='true',
          late_minutes_threshold:parseInt(pay.late_minutes_threshold),
          late_deduction_percent:parseFloat(pay.late_deduction_percent),
          overtime_rate_standard:parseFloat(pay.overtime_rate_standard),
          overtime_rate_night:parseFloat(pay.overtime_rate_night),
          overtime_rate_weekend:parseFloat(pay.overtime_rate_weekend),
          overtime_rate_holiday:parseFloat(pay.overtime_rate_holiday),
        })});
        localStorage.setItem('hr_config', JSON.stringify(cfg));
        setSD(true); setTimeout(() => setSD(false), 3000);
      } else { const e = await r.json(); setErr(JSON.stringify(e)); }
    } catch(e:any) { setErr(e.message); }
    finally { setSV(false); }
  };

  // ── Entity CRUD ───────────────────────────────────────────────────────────────
  const saveDept = async () => {
    if (!dForm.name.trim()) return;
    setFormErr('');
    const url = dEditId ? `/api/v1/hr/departments/${dEditId}/` : '/api/v1/hr/departments/';
    const r = await fetch(url, { method:dEditId?'PUT':'POST', headers:hdrs(), body:JSON.stringify(dForm) });
    if (r.ok) { loadEnt(); setDModal(false); setDForm({name:'',description:'',manager:''}); setDEId(null); }
    else { const e = await r.json().catch(()=>null); setFormErr(e ? JSON.stringify(e) : 'Save failed.'); }
  };
  const delDept = async (id:number) => {
    if (!confirm('Delete this department? Employees assigned to it will need reassigning.')) return;
    await fetch(`/api/v1/hr/departments/${id}/`, { method:'DELETE', headers:hdrs() }); loadEnt();
  };
  const savePos = async () => {
    if (!pForm.title.trim() || !pForm.department) return;
    setFormErr('');
    const url = pEditId ? `/api/v1/hr/positions/${pEditId}/` : '/api/v1/hr/positions/';
    const r = await fetch(url, { method:pEditId?'PUT':'POST', headers:hdrs(), body:JSON.stringify({ ...pForm, department:parseInt(pForm.department) }) });
    if (r.ok) { loadEnt(); setPModal(false); setPForm({title:'',department:'',level:'staff'}); setPEId(null); }
    else { const e = await r.json().catch(()=>null); setFormErr(e ? JSON.stringify(e) : 'Save failed.'); }
  };
  const delPos = async (id:number) => {
    if (!confirm('Delete this position?')) return;
    await fetch(`/api/v1/hr/positions/${id}/`, { method:'DELETE', headers:hdrs() }); loadEnt();
  };
  const saveAllow = async () => {
    if (!aForm.name.trim()) return;
    setFormErr('');
    const url = aEditId ? `/api/v1/hr/allowance-types/${aEditId}/` : '/api/v1/hr/allowance-types/';
    const r = await fetch(url, { method:aEditId?'PUT':'POST', headers:hdrs(), body:JSON.stringify(aForm) });
    if (r.ok) { loadEnt(); setAModal(false); setAForm({name:'',type:'other',is_taxable:true,description:''}); setAEId(null); }
    else { const e = await r.json().catch(()=>null); setFormErr(e ? JSON.stringify(e) : 'Save failed.'); }
  };
  const delAllow = async (id:number) => {
    if (!confirm('Delete this allowance type?')) return;
    await fetch(`/api/v1/hr/allowance-types/${id}/`, { method:'DELETE', headers:hdrs() }); loadEnt();
  };
  const saveShift = async () => {
    if (!sForm.name.trim()) return;
    setFormErr('');
    const url = sEditId ? `/api/v1/hr/shifts/${sEditId}/` : '/api/v1/hr/shifts/';
    const r = await fetch(url, { method:sEditId?'PUT':'POST', headers:hdrs(), body:JSON.stringify(sForm) });
    if (r.ok) { loadEnt(); setSModal(false); setSForm({name:'',shift_type:'morning',start_time:'08:00',end_time:'16:00',is_active:true}); setSEId(null); }
    else { const e = await r.json().catch(()=>null); setFormErr(e ? JSON.stringify(e) : 'Save failed.'); }
  };
  const delShift = async (id:number) => {
    if (!confirm('Delete this shift?')) return;
    await fetch(`/api/v1/hr/shifts/${id}/`, { method:'DELETE', headers:hdrs() }); loadEnt();
  };

  // ── Toggle component — inline is OK since it contains no input ────────────────
  const Tog = ({ label, desc, k }: { label:string; desc?:string; k:CK }) => {
    const on = cfg[k]==='true';
    return (
      <div className="flex items-center justify-between gap-4 py-3 border-b border-gray-50 last:border-0">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-800">{label}</p>
          {desc && <p className="text-xs text-gray-400 mt-0.5">{desc}</p>}
        </div>
        <button type="button" role="switch" aria-checked={on}
          onClick={() => togC(k)}
          onKeyDown={e => { if (e.key===' '||e.key==='Enter') { e.preventDefault(); togC(k); } }}
          className={`relative flex-shrink-0 w-12 h-6 rounded-full transition-all
            focus:outline-none focus:ring-2 focus:ring-accent/40 focus:ring-offset-1
            ${on?'bg-accent':'bg-gray-200 hover:bg-gray-300'}`}>
          <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${on?'translate-x-6':''}`} />
        </button>
      </div>
    );
  };
  const TogP = ({ label, desc, k }: { label:string; desc?:string; k:PK }) => {
    const on = pay[k]==='true';
    return (
      <div className="flex items-center justify-between gap-4 py-3 border-b border-gray-50 last:border-0">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-800">{label}</p>
          {desc && <p className="text-xs text-gray-400 mt-0.5">{desc}</p>}
        </div>
        <button type="button" role="switch" aria-checked={on}
          onClick={() => togP(k)}
          onKeyDown={e => { if (e.key===' '||e.key==='Enter') { e.preventDefault(); togP(k); } }}
          className={`relative flex-shrink-0 w-12 h-6 rounded-full transition-all
            focus:outline-none focus:ring-2 focus:ring-accent/40 focus:ring-offset-1
            ${on?'bg-accent':'bg-gray-200 hover:bg-gray-300'}`}>
          <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${on?'translate-x-6':''}`} />
        </button>
      </div>
    );
  };

  // ── Loading screen ────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex flex-col items-center justify-center h-80 gap-4">
      <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center">
        <FaSync className="animate-spin text-accent text-2xl" />
      </div>
      <p className="text-gray-500 text-sm">Loading HR configuration...</p>
    </div>
  );

  // ── Group/tab helpers ─────────────────────────────────────────────────────────
  const activeGroup = NAV_GROUPS.find(g => g.items.some(i => i.id === tab));
  const GA: Record<string,{ bar:string; pill:string; label:string; ring:string; dot:string }> = {
    'Organization':      { bar:'bg-blue-500',   pill:'bg-blue-500 text-white shadow-blue-200',    label:'text-blue-600',   ring:'ring-blue-200',   dot:'bg-blue-500'   },
    'Attendance Policy': { bar:'bg-orange-500', pill:'bg-orange-500 text-white shadow-orange-200',label:'text-orange-600', ring:'ring-orange-200', dot:'bg-orange-500' },
    'Compensation':      { bar:'bg-green-600',  pill:'bg-green-600 text-white shadow-green-200',  label:'text-green-700',  ring:'ring-green-200',  dot:'bg-green-600'  },
    'Development':       { bar:'bg-purple-600', pill:'bg-purple-600 text-white shadow-purple-200',label:'text-purple-700', ring:'ring-purple-200', dot:'bg-purple-600' },
  };
  const curAc = GA[activeGroup?.label ?? NAV_GROUPS[0].label];
  const grpIcons: Record<string, React.ElementType> = {
    'Organization':FaBuilding,'Attendance Policy':FaUserClock,'Compensation':FaMoneyBillWave,'Development':FaGraduationCap,
  };

  return (
    <div className="space-y-0 pb-24">

      {/* ── SHARE MODAL ─────────────────────────────────────────────────── */}
      {shareOpen && (
        <ShareModal
          onClose={() => setShareOpen(false)}
          cfg={cfg}
          depts={depts}
          positions={positions}
          shifts={shifts}
          allowances={allowances}
        />
      )}

      {/* ── TOP NAV CARD ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-5">

        {/* Row 1 — title + status */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-primary text-2xl text-gray-900">HR Configuration</h2>
            <p className="text-gray-400 text-xs mt-0.5">Organization &middot; Attendance &middot; Payroll &middot; Development</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              title="Share or export HR configuration"
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors shadow-sm">
              <FaShareAlt className="text-[11px]" />
              <span className="hidden sm:inline">Share / Export</span>
            </button>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${saved?'bg-green-100 text-green-700':'bg-gray-100 text-gray-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${saved?'bg-green-500':'bg-gray-300'}`} />
              {saved?'Saved':'Unsaved'}
            </span>
          </div>
        </div>

        {/* Row 2 — group tabs */}
        <div className="flex overflow-x-auto border-b border-gray-100" style={{ background:'#f9fafb' }}>
          {NAV_GROUPS.map(grp => {
            const ga = grp.items.some(i => i.id === tab);
            const ac = GA[grp.label];
            const GI = grpIcons[grp.label] ?? FaChartBar;
            return (
              <button key={grp.label} onClick={() => setTab(grp.items[0].id)}
                className={`relative flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-widest whitespace-nowrap transition-all border-r border-gray-100 last:border-0 ${ga?`bg-white ${ac.label}`:'text-gray-400 hover:text-gray-600 hover:bg-white/80'}`}>
                {ga && <span className={`absolute bottom-0 left-5 right-5 h-[3px] rounded-t-full ${ac.bar}`} />}
                <GI className={`text-xs shrink-0 ${ga?ac.label:'text-gray-300'}`} />
                {grp.label}
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${ga?`${ac.bar} text-white`:'bg-gray-200 text-gray-500'}`}>
                  {grp.items.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 3 — item pills */}
        <div className="flex flex-wrap items-center gap-2 px-5 py-3.5 bg-white">
          {(activeGroup ?? NAV_GROUPS[0]).items.map(item => {
            const active = tab===item.id;
            return (
              <button key={item.id} onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${active?`${curAc.pill} shadow-md ring-2 ${curAc.ring}`:'text-gray-500 bg-gray-50 border border-gray-100 hover:bg-gray-100 hover:text-gray-800 hover:border-gray-200'}`}>
                <item.icon className="text-[11px] shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>

        {err && (
          <div className="mx-5 mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <FaExclamationTriangle className="text-red-400 shrink-0 text-xs" />
            <span className="flex-1 text-xs text-red-700">{err}</span>
            <button onClick={() => setErr('')} className="text-red-300 hover:text-red-500 transition-colors"><FaTimes className="text-xs" /></button>
          </div>
        )}

        {/* ── CONTENT ──────────────────────────────────────────────────── */}
        <main className="p-6 lg:p-8 space-y-6" style={{ background:'#f8fafc' }}>

          {/* ═══ OVERVIEW ═══════════════════════════════════════════════════ */}
          {tab==='overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <KpiBlock label="Departments"    value={String(depts.length)}                         bg="bg-blue-600"   />
                <KpiBlock label="Positions"      value={String(positions.length)}                     bg="bg-indigo-600" />
                <KpiBlock label="Active Shifts"  value={String(shifts.filter(s=>s.is_active).length)} bg="bg-orange-500" />
                <KpiBlock label="Allowance Types"value={String(allowances.length)}                    bg="bg-green-600"  />
              </div>

              {/* ── Organization Chart ─────────────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className={`bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-4 flex items-center justify-between`}>
                  <div>
                    <h3 className="text-white font-semibold text-sm">Organization Chart</h3>
                    <p className="text-white/60 text-xs mt-0.5">{depts.length} departments · {positions.length} positions</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-white/70">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> Active</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-400 inline-block" /> No manager</span>
                  </div>
                </div>
                <div className="p-6 overflow-x-auto">
                  {depts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400">
                      <FaBuilding className="text-4xl text-blue-200" />
                      <p className="text-sm">No departments yet. Add departments to build your org chart.</p>
                      <button onClick={() => setTab('departments')} className="text-xs text-accent font-semibold hover:underline flex items-center gap-1">
                        Add Department <FaArrowRight className="text-[9px]" />
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-max">
                      {/* ── Root node — Hotel ── */}
                      <div className="flex justify-center mb-2">
                        <div className="flex flex-col items-center">
                          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-lg border-4 border-white ring-2 ring-blue-300">
                            <FaBuilding className="text-white text-2xl" />
                          </div>
                          <div className="mt-2 text-center">
                            <p className="text-xs font-bold text-gray-900">Hotel</p>
                            <p className="text-[10px] text-gray-400">Organization</p>
                          </div>
                        </div>
                      </div>

                      {/* ── Vertical connector from root ── */}
                      <div className="flex justify-center">
                        <div className="w-px h-6 bg-gray-300" />
                      </div>

                      {/* ── Horizontal bar across departments ── */}
                      <div className="relative flex justify-center">
                        {depts.length > 1 && (
                          <div
                            className="absolute top-0 bg-gray-300"
                            style={{ height: '1px', left: `calc(50% - (${depts.length - 1} * 88px))`, width: `${(depts.length - 1) * 176}px` }}
                          />
                        )}
                        <div className="flex gap-8 relative">
                          {depts.map((dept, di) => {
                            const deptPositions = positions.filter(p => p.department === dept.id);
                            const hasManager = !!dept.manager;
                            return (
                              <div key={dept.id} className="flex flex-col items-center">
                                {/* Drop line from horizontal bar to dept node */}
                                <div className="w-px h-6 bg-gray-300" />

                                {/* Department node */}
                                <div
                                  className={`w-36 border-2 rounded-xl p-2.5 bg-white shadow-sm cursor-pointer hover:shadow-md transition-all group
                                    ${hasManager ? 'border-blue-200 hover:border-blue-400' : 'border-gray-200 hover:border-gray-400'}`}
                                  onClick={() => setTab('departments')}
                                  title={`Click to manage ${dept.name}`}
                                >
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0
                                      ${['bg-blue-500','bg-indigo-500','bg-purple-500','bg-teal-500','bg-orange-500','bg-pink-500','bg-green-500','bg-rose-500'][di % 8]}`}>
                                      {dept.name.charAt(0).toUpperCase()}
                                    </div>
                                    <p className="text-[11px] font-bold text-gray-800 leading-tight truncate">{dept.name}</p>
                                  </div>
                                  {dept.manager ? (
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 block" />
                                      </div>
                                      <p className="text-[10px] text-gray-500 truncate">{dept.manager}</p>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-gray-300 block shrink-0" />
                                      <p className="text-[10px] text-gray-400 italic">No manager</p>
                                    </div>
                                  )}
                                  <div className="mt-1.5 pt-1.5 border-t border-gray-50 flex items-center justify-between">
                                    <span className="text-[9px] text-gray-400 uppercase tracking-wide">Staff</span>
                                    <span className="text-[10px] font-bold text-blue-600">{dept.head_count ?? 0}</span>
                                  </div>
                                </div>

                                {/* Positions under this department */}
                                {deptPositions.length > 0 && (
                                  <>
                                    <div className="w-px h-4 bg-gray-200" />
                                    {/* Small horizontal bar for positions */}
                                    <div className="relative flex justify-center">
                                      {deptPositions.length > 1 && (
                                        <div
                                          className="absolute top-0 bg-gray-200"
                                          style={{ height: '1px', left: `calc(50% - (${deptPositions.length - 1} * 38px))`, width: `${(deptPositions.length - 1) * 76}px` }}
                                        />
                                      )}
                                      <div className="flex gap-2">
                                        {deptPositions.slice(0, 4).map((pos, pi) => (
                                          <div key={pos.id} className="flex flex-col items-center">
                                            <div className="w-px h-3 bg-gray-200" />
                                            <div
                                              className="w-[70px] border border-gray-100 rounded-lg p-1.5 bg-gray-50 text-center cursor-pointer hover:bg-blue-50 hover:border-blue-200 transition-all"
                                              onClick={() => setTab('positions')}
                                              title={pos.title}
                                            >
                                              <div className={`w-5 h-5 rounded-full mx-auto mb-1 flex items-center justify-center text-[9px] font-bold text-white
                                                ${['bg-blue-400','bg-purple-400','bg-teal-400','bg-rose-400'][pi % 4]}`}>
                                                {pos.title.charAt(0)}
                                              </div>
                                              <p className="text-[9px] font-medium text-gray-700 leading-tight truncate">{pos.title}</p>
                                              <p className="text-[8px] text-gray-400 capitalize mt-0.5">{pos.level}</p>
                                            </div>
                                          </div>
                                        ))}
                                        {deptPositions.length > 4 && (
                                          <div className="flex flex-col items-center">
                                            <div className="w-px h-3 bg-gray-200" />
                                            <div
                                              className="w-[70px] border border-dashed border-gray-200 rounded-lg p-1.5 bg-white text-center cursor-pointer hover:bg-blue-50 hover:border-blue-200 transition-all"
                                              onClick={() => setTab('positions')}
                                            >
                                              <p className="text-[10px] font-bold text-gray-400">+{deptPositions.length - 4}</p>
                                              <p className="text-[8px] text-gray-300">more</p>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* ── Legend & actions ── */}
                      <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-4 text-xs text-gray-400">
                          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded border-2 border-blue-300 inline-block" /> Department</span>
                          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded border border-gray-200 bg-gray-50 inline-block" /> Position</span>
                          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> Has manager</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setTab('departments')} className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1">
                            Manage Depts <FaArrowRight className="text-[9px]" />
                          </button>
                          <span className="text-gray-200">|</span>
                          <button onClick={() => setTab('positions')} className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1">
                            Manage Positions <FaArrowRight className="text-[9px]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Card title="Policy Snapshot" sub="Current HR rules at a glance" grad="from-slate-700 to-slate-600">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label:'Late Grace',       value:`${cfg.lateGracePeriod} min`,       c:'text-orange-600', bg:'bg-orange-50' },
                    { label:'Work Hrs/Day',     value:`${cfg.standardWorkHours} hrs`,     c:'text-blue-600',   bg:'bg-blue-50'   },
                    { label:'Annual Leave',     value:`${cfg.annualLeaveDays} days`,      c:'text-green-600',  bg:'bg-green-50'  },
                    { label:'Pension Rate',     value:`${cfg.pensionRate}%`,              c:'text-purple-600', bg:'bg-purple-50' },
                    { label:'Payroll Day',      value:`Day ${cfg.payrollDay}`,            c:'text-accent',     bg:'bg-accent/10' },
                    { label:'Absence Deduction',value:`${cfg.absenceDeductionPerDay} ETB`,c:'text-red-600',    bg:'bg-red-50'    },
                    { label:'Overtime Rate',    value:`${cfg.overtimeRate}%`,             c:'text-indigo-600', bg:'bg-indigo-50' },
                    { label:'Sick Leave',       value:`${cfg.sickLeaveDays} days`,        c:'text-teal-600',   bg:'bg-teal-50'   },
                  ].map(({ label, value, c, bg }) => (
                    <div key={label} className={`rounded-xl p-3 ${bg}`}>
                      <p className={`font-primary text-xl font-bold ${c}`}>{value}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>
              </Card>
              <Card title="HR Module Quick Access" sub="Navigate to any HR section" grad="from-blue-600 to-blue-500">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <QuickLink icon={FaUsers}         label="Employees"          to="/admin/hr-employees"   bg="bg-blue-500"   />
                  <QuickLink icon={FaCalendarCheck} label="Attendance"         to="/admin/hr-attendance"  bg="bg-emerald-500"/>
                  <QuickLink icon={FaFingerprint}   label="Fingerprint Devices"to="/admin/hr-devices"     bg="bg-accent"     />
                  <QuickLink icon={FaUmbrellaBeach} label="Leave Requests"     to="/admin/hr-leaves"      bg="bg-purple-500" />
                  <QuickLink icon={FaLayerGroup}    label="Shifts"             to="/admin/hr-shifts"      bg="bg-orange-500" />
                  <QuickLink icon={FaMoneyBillWave} label="Payroll Runs"       to="/admin/hr-payroll"     bg="bg-green-600"  />
                  <QuickLink icon={FaGraduationCap} label="Training Programs"  to="/admin/hr-training"    bg="bg-indigo-600" />
                  <QuickLink icon={FaStar}          label="Performance Reviews"to="/admin/hr-performance" bg="bg-yellow-500" />
                  <QuickLink icon={FaUserCheck}     label="Onboarding"         to="/admin/hr-onboarding"  bg="bg-pink-500"   />
                  <QuickLink icon={FaChartBar}      label="HR Analytics"       to="/admin/hr-analytics"   bg="bg-teal-600"   />
                  <QuickLink icon={FaFileAlt}       label="Documents"          to="/admin/hr-documents"   bg="bg-gray-500"   />
                  <QuickLink icon={FaBell}          label="HR Reports"         to="/admin/hr-reports"     bg="bg-red-500"    />
                  <QuickLink icon={FaWrench}        label="Custom Attributes"  to="/admin/employee-attributes" bg="bg-slate-600" />
                  <QuickLink icon={FaShieldAlt}     label="Deployment Checklist" to="/admin/deployment-confirm" bg="bg-emerald-700" />
                </div>
              </Card>
              <div className="grid sm:grid-cols-2 gap-6">
                <Card title={`Departments (${depts.length})`} grad="from-blue-600 to-blue-500">
                  <div className="space-y-1">
                    {depts.slice(0,6).map(d => (
                      <div key={d.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-xs font-bold">{d.name.charAt(0)}</div>
                          <span className="text-sm font-medium text-gray-800">{d.name}</span>
                        </div>
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{d.head_count??0} staff</span>
                      </div>
                    ))}
                    {depts.length===0 && <p className="text-sm text-gray-400 text-center py-4">No departments yet</p>}
                  </div>
                  <button onClick={() => setTab('departments')} className="mt-4 text-xs text-accent font-semibold hover:underline flex items-center gap-1">
                    Manage <FaArrowRight className="text-[9px]" />
                  </button>
                </Card>
                <Card title={`Shifts (${shifts.length})`} grad="from-orange-500 to-amber-500">
                  <div className="space-y-1">
                    {shifts.map(s => (
                      <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{s.name}</p>
                          <p className="text-xs text-gray-400">{s.start_time} to {s.end_time}</p>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${s.is_active?'bg-green-100 text-green-700':'bg-gray-100 text-gray-400'}`}>{s.is_active?'Active':'Off'}</span>
                      </div>
                    ))}
                    {shifts.length===0 && <p className="text-sm text-gray-400 text-center py-4">No shifts defined</p>}
                  </div>
                  <button onClick={() => setTab('shifts')} className="mt-4 text-xs text-accent font-semibold hover:underline flex items-center gap-1">
                    View All <FaArrowRight className="text-[9px]" />
                  </button>
                </Card>
              </div>
            </div>
          )}

          {/* ═══ DEPARTMENTS ════════════════════════════════════════════════ */}
          {tab==='departments' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-primary text-2xl text-gray-900">Departments</h2>
                  <p className="text-sm text-gray-400 mt-0.5">Organizational units that group employees</p>
                </div>
                <div className="flex items-center gap-3">
                  <GridControl cols={deptCols} onChange={setDeptCols} min={1} max={4} label="Grid" />
                  <button onClick={() => { setDForm({name:'',description:'',manager:''}); setDEId(null); setFormErr(''); setDModal(true); }}
                    className="flex items-center gap-2 bg-accent text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-accent/90 transition-colors shadow-sm">
                    <FaPlus /> Add Department
                  </button>
                </div>
              </div>
              {eLoad ? (
                <div className="flex items-center justify-center py-16 gap-3 text-gray-400"><FaSync className="animate-spin" /> Loading...</div>
              ) : depts.length===0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                  <FaBuilding className="text-blue-400 text-4xl" />
                  <p className="text-gray-500 font-medium">No departments yet</p>
                </div>
              ) : (
                <div className={`grid ${colsClass(deptCols)} gap-4`}>
                  {depts.map(d => (
                    <div key={d.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow group">
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-sm">{d.name.charAt(0)}</div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setDForm({name:d.name,description:d.description,manager:d.manager}); setDEId(d.id); setFormErr(''); setDModal(true); }}
                            className="w-8 h-8 bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center justify-center text-blue-500 transition-colors"><FaEdit className="text-xs" /></button>
                          <button onClick={() => delDept(d.id)}
                            className="w-8 h-8 bg-red-50 hover:bg-red-100 rounded-lg flex items-center justify-center text-red-400 transition-colors"><FaTrash className="text-xs" /></button>
                        </div>
                      </div>
                      <h4 className="font-semibold text-gray-900 text-base mb-1">{d.name}</h4>
                      {d.manager && <p className="text-xs text-gray-500 mb-2">{d.manager}</p>}
                      {d.description && <p className="text-xs text-gray-400 line-clamp-2 mb-3">{d.description}</p>}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Head Count</span>
                        <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full">{d.head_count??0} staff</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {dModal && (
                <Modal title={dEditId?'Edit Department':'New Department'} onClose={() => { setDModal(false); setFormErr(''); }}>
                  <form onSubmit={e => { e.preventDefault(); saveDept(); }} className="space-y-4">
                    {formErr && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{formErr}</p>}
                    <div>
                      <label htmlFor="dn" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Name *</label>
                      <input id="dn" autoFocus value={dForm.name} onChange={e => setDForm(f => ({...f,name:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent hover:border-gray-300 transition-all"
                        placeholder="e.g. Front Office" />
                    </div>
                    <div>
                      <label htmlFor="dm" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Manager</label>
                      <input id="dm" value={dForm.manager} onChange={e => setDForm(f => ({...f,manager:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent hover:border-gray-300 transition-all"
                        placeholder="Manager name" />
                    </div>
                    <div>
                      <label htmlFor="dd" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Description</label>
                      <textarea id="dd" rows={2} value={dForm.description} onChange={e => setDForm(f => ({...f,description:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent hover:border-gray-300 transition-all resize-none" />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={!dForm.name.trim()}
                        className="flex-1 bg-accent text-white py-3 rounded-xl text-sm font-semibold hover:bg-accent/90 disabled:opacity-40 transition-colors">
                        {dEditId?'Update':'Create'} Department
                      </button>
                      <button type="button" onClick={() => setDModal(false)} className="flex-1 border border-gray-200 text-gray-600 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50">Cancel</button>
                    </div>
                  </form>
                </Modal>
              )}
            </div>
          )}

          {/* ═══ POSITIONS ══════════════════════════════════════════════════ */}
          {tab==='positions' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-primary text-2xl text-gray-900">Job Positions</h2>
                  <p className="text-sm text-gray-400 mt-0.5">Titles within each department</p>
                </div>
                <div className="flex items-center gap-3">
                  <GridControl cols={posCols} onChange={setPosCols} min={1} max={3} label="View" />
                  <button onClick={() => { setPForm({title:'',department:'',level:'staff'}); setPEId(null); setFormErr(''); setPModal(true); }}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm">
                    <FaPlus /> Add Position
                  </button>
                </div>
              </div>
              {positions.length===0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                  <FaBriefcase className="text-indigo-400 text-4xl" />
                  <p className="text-gray-500 font-medium">No positions yet</p>
                </div>
              ) : posCols === 1 ? (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>{['Position','Department','Level','Actions'].map(h => (
                        <th key={h} className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-[2px] text-gray-400">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {positions.map(pos => {
                        const lc: Record<string,string> = { manager:'bg-purple-100 text-purple-700', director:'bg-red-100 text-red-700', supervisor:'bg-blue-100 text-blue-700', specialist:'bg-teal-100 text-teal-700', staff:'bg-gray-100 text-gray-600' };
                        const dn = pos.department_name ?? depts.find(d=>d.id===pos.department)?.name ?? '—';
                        return (
                          <tr key={pos.id} className="hover:bg-gray-50/60 group">
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 text-xs font-bold shrink-0">{pos.title.charAt(0)}</div>
                                <span className="font-medium text-gray-900">{pos.title}</span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-gray-500">{dn}</td>
                            <td className="px-5 py-3.5">
                              <span className={`text-[10px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full ${lc[pos.level]??'bg-gray-100 text-gray-600'}`}>{pos.level}</span>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setPForm({title:pos.title,department:String(pos.department),level:pos.level}); setPEId(pos.id); setFormErr(''); setPModal(true); }}
                                  className="w-8 h-8 bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center justify-center text-blue-500 transition-colors"><FaEdit className="text-xs" /></button>
                                <button onClick={() => delPos(pos.id)} className="w-8 h-8 bg-red-50 hover:bg-red-100 rounded-lg flex items-center justify-center text-red-400 transition-colors"><FaTrash className="text-xs" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={`grid ${colsClass(posCols)} gap-4`}>
                  {positions.map(pos => {
                    const lc: Record<string,string> = { manager:'bg-purple-100 text-purple-700', director:'bg-red-100 text-red-700', supervisor:'bg-blue-100 text-blue-700', specialist:'bg-teal-100 text-teal-700', staff:'bg-gray-100 text-gray-600' };
                    const dn = pos.department_name ?? depts.find(d=>d.id===pos.department)?.name ?? '—';
                    return (
                      <div key={pos.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow group">
                        <div className="flex items-start justify-between mb-3">
                          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 font-bold shrink-0">{pos.title.charAt(0)}</div>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setPForm({title:pos.title,department:String(pos.department),level:pos.level}); setPEId(pos.id); setFormErr(''); setPModal(true); }}
                              className="w-7 h-7 bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center justify-center text-blue-500 transition-colors"><FaEdit className="text-[10px]" /></button>
                            <button onClick={() => delPos(pos.id)} className="w-7 h-7 bg-red-50 hover:bg-red-100 rounded-lg flex items-center justify-center text-red-400 transition-colors"><FaTrash className="text-[10px]" /></button>
                          </div>
                        </div>
                        <h4 className="font-semibold text-gray-900 mb-1">{pos.title}</h4>
                        <p className="text-xs text-gray-400 mb-3">{dn}</p>
                        <span className={`text-[10px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full ${lc[pos.level]??'bg-gray-100 text-gray-600'}`}>{pos.level}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {pModal && (
                <Modal title={pEditId?'Edit Position':'New Position'} onClose={() => { setPModal(false); setFormErr(''); }}>
                  <form onSubmit={e => { e.preventDefault(); savePos(); }} className="space-y-4">
                    {formErr && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{formErr}</p>}
                    <div>
                      <label htmlFor="pt" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Job Title *</label>
                      <input id="pt" autoFocus value={pForm.title} onChange={e => setPForm(f => ({...f,title:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 hover:border-gray-300 transition-all"
                        placeholder="e.g. Front Desk Officer" />
                    </div>
                    <div>
                      <label htmlFor="pd" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Department *</label>
                      <select id="pd" value={pForm.department} onChange={e => setPForm(f => ({...f,department:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 hover:border-gray-300 transition-all bg-white">
                        <option value="">Select department...</option>
                        {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Level</p>
                      <div className="grid grid-cols-5 gap-2">
                        {['staff','supervisor','manager','specialist','director'].map(lv => (
                          <button key={lv} type="button" onClick={() => setPForm(f => ({...f,level:lv}))} aria-pressed={pForm.level===lv}
                            className={`py-2 rounded-xl text-xs font-semibold capitalize transition-all ${pForm.level===lv?'bg-indigo-600 text-white shadow-sm':'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{lv}</button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={!pForm.title.trim()||!pForm.department}
                        className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40 transition-colors">{pEditId?'Update':'Create'} Position</button>
                      <button type="button" onClick={() => setPModal(false)} className="flex-1 border border-gray-200 text-gray-600 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50">Cancel</button>
                    </div>
                  </form>
                </Modal>
              )}
            </div>
          )}

          {/* ═══ ALLOWANCES ═════════════════════════════════════════════════ */}
          {tab==='allowances' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-primary text-2xl text-gray-900">Allowance Types</h2>
                  <p className="text-sm text-gray-400 mt-0.5">Define categories, then assign amounts per employee</p>
                </div>
                <div className="flex items-center gap-3">
                  <GridControl cols={allowCols} onChange={setAllowCols} min={1} max={4} label="Grid" />
                  <button onClick={() => { setAForm({name:'',type:'other',is_taxable:true,description:''}); setAEId(null); setFormErr(''); setAModal(true); }}
                    className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-green-700 transition-colors shadow-sm">
                    <FaPlus /> Add Allowance
                  </button>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-3 text-sm text-blue-800">
                Create allowance types here, then assign ETB amounts per employee from the Employees section.
              </div>
              {allowances.length===0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                  <FaDollarSign className="text-green-400 text-4xl" />
                  <p className="text-gray-500 font-medium">No allowance types yet</p>
                </div>
              ) : (
                <div className={`grid ${colsClass(allowCols)} gap-4`}>
                  {allowances.map(a => {
                    const tb: Record<string,string> = { housing:'bg-blue-100 text-blue-700', transport:'bg-orange-100 text-orange-700', meals:'bg-green-100 text-green-700', phone:'bg-purple-100 text-purple-700', clothing:'bg-pink-100 text-pink-700', other:'bg-gray-100 text-gray-600' };
                    return (
                      <div key={a.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md group">
                        <div className="flex items-start justify-between mb-3">
                          <span className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${tb[a.type]??'bg-gray-100 text-gray-600'}`}>{a.type}</span>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setAForm({name:a.name,type:a.type,is_taxable:a.is_taxable,description:a.description}); setAEId(a.id); setFormErr(''); setAModal(true); }}
                              className="w-7 h-7 bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center justify-center text-blue-500 transition-colors"><FaEdit className="text-[10px]" /></button>
                            <button onClick={() => delAllow(a.id)} className="w-7 h-7 bg-red-50 hover:bg-red-100 rounded-lg flex items-center justify-center text-red-400 transition-colors"><FaTrash className="text-[10px]" /></button>
                          </div>
                        </div>
                        <h4 className="font-semibold text-gray-900 mb-3">{a.name}</h4>
                        <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Tax status</span>
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${a.is_taxable?'bg-orange-100 text-orange-700':'bg-green-100 text-green-700'}`}>{a.is_taxable?'Taxable':'Tax-Free'}</span>
                        </div>
                        {a.description && <p className="text-xs text-gray-400 mt-2 line-clamp-2">{a.description}</p>}
                      </div>
                    );
                  })}
                </div>
              )}
              {aModal && (
                <Modal title={aEditId?'Edit Allowance':'New Allowance Type'} onClose={() => { setAModal(false); setFormErr(''); }}>
                  <form onSubmit={e => { e.preventDefault(); saveAllow(); }} className="space-y-4">
                    {formErr && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{formErr}</p>}
                    <div>
                      <label htmlFor="an" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Name *</label>
                      <input id="an" autoFocus value={aForm.name} onChange={e => setAForm(f => ({...f,name:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-200 focus:border-green-400 hover:border-gray-300 transition-all"
                        placeholder="e.g. Housing Allowance" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Type</p>
                      <div className="grid grid-cols-3 gap-2">
                        {['housing','transport','meals','phone','clothing','other'].map(t => (
                          <button key={t} type="button" onClick={() => setAForm(f => ({...f,type:t}))} aria-pressed={aForm.type===t}
                            className={`py-2.5 rounded-xl text-xs font-semibold capitalize transition-all ${aForm.type===t?'bg-green-600 text-white shadow-sm':'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{t}</button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-gray-800">Taxable</p>
                        <p className="text-xs text-gray-400 mt-0.5">Subject to income tax</p>
                      </div>
                      <button type="button" role="switch" aria-checked={aForm.is_taxable}
                        onClick={() => setAForm(f => ({...f,is_taxable:!f.is_taxable}))}
                        className={`relative w-12 h-6 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-accent/40 ${aForm.is_taxable?'bg-accent':'bg-gray-200 hover:bg-gray-300'}`}>
                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${aForm.is_taxable?'translate-x-6':''}`} />
                      </button>
                    </div>
                    <div>
                      <label htmlFor="ad" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Description</label>
                      <textarea id="ad" rows={2} value={aForm.description} onChange={e => setAForm(f => ({...f,description:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-200 focus:border-green-400 hover:border-gray-300 transition-all resize-none" />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={!aForm.name.trim()}
                        className="flex-1 bg-green-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-40 transition-colors">{aEditId?'Update':'Create'} Allowance</button>
                      <button type="button" onClick={() => setAModal(false)} className="flex-1 border border-gray-200 text-gray-600 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50">Cancel</button>
                    </div>
                  </form>
                </Modal>
              )}
            </div>
          )}

          {/* ═══ SHIFTS ═════════════════════════════════════════════════════ */}
          {tab==='shifts' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-primary text-2xl text-gray-900">Work Shifts</h2>
                  <p className="text-sm text-gray-400 mt-0.5">Create and manage shift schedules</p>
                </div>
                <div className="flex items-center gap-3">
                  <GridControl cols={shiftCols} onChange={setShiftCols} min={1} max={4} label="Grid" />
                  <button onClick={() => { setFormErr(''); setSForm({name:'',shift_type:'morning',start_time:'08:00',end_time:'16:00',is_active:true}); setSEId(null); setSModal(true); }}
                    className="flex items-center gap-2 bg-orange-500 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-orange-600 transition-colors shadow-sm">
                    <FaPlus /> Add Shift
                  </button>
                </div>
              </div>
              {eLoad ? (
                <div className="flex items-center justify-center py-16 gap-3 text-gray-400"><FaSync className="animate-spin" /> Loading...</div>
              ) : shifts.length===0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                  <FaLayerGroup className="text-orange-400 text-4xl" />
                  <p className="text-gray-500 font-medium">No shifts yet</p>
                  <button onClick={() => { setFormErr(''); setSForm({name:'',shift_type:'morning',start_time:'08:00',end_time:'16:00',is_active:true}); setSEId(null); setSModal(true); }}
                    className="text-accent text-sm font-semibold hover:underline">Add your first shift</button>
                </div>
              ) : (
                <div className={`grid ${colsClass(shiftCols)} gap-4`}>
                  {shifts.map(s => {
                    const tc: Record<string,string> = { morning:'bg-yellow-100 text-yellow-700', evening:'bg-orange-100 text-orange-700', night:'bg-indigo-100 text-indigo-700', rotational:'bg-purple-100 text-purple-700', flexible:'bg-green-100 text-green-700' };
                    return (
                      <div key={s.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow group">
                        <div className="flex items-center justify-between mb-3">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${tc[s.shift_type]??'bg-gray-100 text-gray-500'}`}>{s.shift_type}</span>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${s.is_active?'bg-green-100 text-green-700':'bg-gray-100 text-gray-400'}`}>{s.is_active?'Active':'Inactive'}</span>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setFormErr(''); setSForm({name:s.name,shift_type:s.shift_type,start_time:s.start_time,end_time:s.end_time,is_active:s.is_active}); setSEId(s.id); setSModal(true); }}
                                className="w-7 h-7 bg-orange-50 hover:bg-orange-100 rounded-lg flex items-center justify-center text-orange-500 transition-colors" aria-label="Edit">
                                <FaEdit className="text-xs" /></button>
                              <button onClick={() => delShift(s.id)}
                                className="w-7 h-7 bg-red-50 hover:bg-red-100 rounded-lg flex items-center justify-center text-red-400 transition-colors" aria-label="Delete">
                                <FaTrash className="text-xs" /></button>
                            </div>
                          </div>
                        </div>
                        <h4 className="font-semibold text-gray-900 text-base mb-2">{s.name}</h4>
                        <div className="flex items-center gap-2 text-gray-500">
                          <FaClock className="text-xs text-gray-300" />
                          <span className="text-sm font-medium">{s.start_time}</span>
                          <span className="text-gray-300 text-xs">→</span>
                          <span className="text-sm font-medium">{s.end_time}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <Card title="Shift Tolerance Settings" sub="Configured in Work Hours tab" grad="from-orange-500 to-amber-500">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label:'Check-In Tolerance',  value:`${cfg.checkInTolerance} min before` },
                    { label:'Check-Out Tolerance', value:`${cfg.checkOutTolerance} min after`  },
                    { label:'Break Duration',       value:`${cfg.breakDuration} minutes`       },
                    { label:'Standard Hours / Day', value:`${cfg.standardWorkHours} hours`     },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-orange-50 rounded-xl p-3">
                      <p className="font-semibold text-orange-700 text-sm">{value}</p>
                      <p className="text-[10px] text-orange-500 mt-0.5 uppercase tracking-wide font-semibold">{label}</p>
                    </div>
                  ))}
                </div>
                <button onClick={() => setTab('work')} className="mt-4 text-xs text-accent font-semibold hover:underline flex items-center gap-1">
                  Edit Work Hours Settings <FaArrowRight className="text-[9px]" />
                </button>
              </Card>

              {/* Shift Modal */}
              {sModal && (
                <Modal title={sEditId ? 'Edit Shift' : 'New Shift'} onClose={() => setSModal(false)}>
                  <form onSubmit={e => { e.preventDefault(); saveShift(); }} className="space-y-4">
                    {formErr && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{formErr}</p>}
                    <div>
                      <label htmlFor="sn" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Shift Name *</label>
                      <input id="sn" autoFocus value={sForm.name} onChange={e => setSForm(f => ({...f,name:e.target.value}))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400 hover:border-gray-300 transition-all"
                        placeholder="e.g. Morning Shift" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Shift Type</p>
                      <div className="grid grid-cols-5 gap-2">
                        {['morning','evening','night','rotational','flexible'].map(t => (
                          <button key={t} type="button" onClick={() => setSForm(f => ({...f,shift_type:t}))} aria-pressed={sForm.shift_type===t}
                            className={`py-2 rounded-xl text-xs font-semibold capitalize transition-all ${sForm.shift_type===t?'bg-orange-500 text-white shadow-sm':'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{t}</button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="sst" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Start Time</label>
                        <input id="sst" type="time" value={sForm.start_time} onChange={e => setSForm(f => ({...f,start_time:e.target.value}))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400 hover:border-gray-300 transition-all bg-white" />
                      </div>
                      <div>
                        <label htmlFor="set" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">End Time</label>
                        <input id="set" type="time" value={sForm.end_time} onChange={e => setSForm(f => ({...f,end_time:e.target.value}))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400 hover:border-gray-300 transition-all bg-white" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-gray-800">Active</p>
                        <p className="text-xs text-gray-400 mt-0.5">Shift is available for assignment</p>
                      </div>
                      <button type="button" role="switch" aria-checked={sForm.is_active}
                        onClick={() => setSForm(f => ({...f,is_active:!f.is_active}))}
                        className={`relative w-12 h-6 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-orange-300 ${sForm.is_active?'bg-orange-500':'bg-gray-200 hover:bg-gray-300'}`}>
                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${sForm.is_active?'translate-x-6':''}`} />
                      </button>
                    </div>
                    {sForm.start_time && sForm.end_time && (
                      <div className="bg-orange-50 border border-orange-100 rounded-xl px-4 py-3 text-xs text-orange-700">
                        Shift hours: <strong>{sForm.start_time}</strong> → <strong>{sForm.end_time}</strong>
                        {' · '}
                        {(() => {
                          const [sh,sm] = sForm.start_time.split(':').map(Number);
                          const [eh,em] = sForm.end_time.split(':').map(Number);
                          let mins = (eh*60+em) - (sh*60+sm);
                          if (mins < 0) mins += 24*60;
                          return `${Math.floor(mins/60)}h ${mins%60}m`;
                        })()}
                      </div>
                    )}
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={!sForm.name.trim()}
                        className="flex-1 bg-orange-500 text-white py-3 rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-40 transition-colors">
                        {sEditId ? 'Update' : 'Create'} Shift
                      </button>
                      <button type="button" onClick={() => setSModal(false)} className="flex-1 border border-gray-200 text-gray-600 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50">Cancel</button>
                    </div>
                  </form>
                </Modal>
              )}
            </div>
          )}
          {/* ═══ LATE POLICY ════════════════════════════════════════════════ */}
          {tab==='late' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-primary text-2xl text-gray-900">Late Arrival Policy</h2>
                  <p className="text-sm text-gray-400 mt-0.5">Grace period, per-minute deductions, disciplinary thresholds</p>
                </div>
                <span className="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                  <FaExclamationTriangle className="text-[10px]" /> Attendance Policy
                </span>
              </div>
              <div className="grid lg:grid-cols-3 gap-5">
                <Card title="Grace Period" sub="No-penalty window" grad="from-amber-500 to-yellow-500">
                  <div className="space-y-4">
                    <NumField id="f-lateGracePeriod"  label="Late Grace Period"  value={cfg.lateGracePeriod}  onChange={v=>sc('lateGracePeriod',v)}  onSave={save} suffix="min" />
                    <NumField id="f-checkInTolerance"  label="Check-In Tolerance" value={cfg.checkInTolerance}  onChange={v=>sc('checkInTolerance',v)}  onSave={save} suffix="min before shift" />
                  </div>
                  <InfoBox color="amber">
                    Employees can arrive up to <strong>{cfg.lateGracePeriod} minutes</strong> late with no penalty.
                  </InfoBox>
                </Card>

                <Card title="Deduction Rules" sub="ETB charged per late minute" grad="from-red-500 to-rose-500">
                  <div className="space-y-4">
                    <NumField id="f-lateDeductionStart"      label="Deduction Starts After" value={cfg.lateDeductionStart}      onChange={v=>sc('lateDeductionStart',v)}      onSave={save} suffix="min" />
                    <NumField id="f-lateDeductionPerMinute"  label="Deduction Per Minute"   value={cfg.lateDeductionPerMinute}  onChange={v=>sc('lateDeductionPerMinute',v)}  onSave={save} suffix="ETB" />
                  </div>
                  <div className="mt-4 bg-red-50 border border-red-100 rounded-xl p-4">
                    <p className="text-xs font-bold text-red-600 uppercase tracking-wide mb-2">Live Example — 30 min late</p>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between text-gray-600"><span>Grace covered:</span><strong>{cfg.lateGracePeriod} min</strong></div>
                      <div className="flex justify-between text-gray-600"><span>Chargeable:</span><strong>{Math.max(0,30-parseInt(cfg.lateGracePeriod))} min</strong></div>
                      <div className="flex justify-between text-red-700 border-t border-red-200 pt-1 mt-1">
                        <span>Total deduction:</span>
                        <strong>{Math.max(0,30-parseInt(cfg.lateGracePeriod))*parseFloat(cfg.lateDeductionPerMinute)} ETB</strong>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card title="Disciplinary Actions" sub="Thresholds per calendar month" grad="from-slate-700 to-slate-600">
                  <div className="space-y-4">
                    <NumField id="f-lateWarningThreshold"    label="Warning Threshold"    value={cfg.lateWarningThreshold}    onChange={v=>sc('lateWarningThreshold',v)}    onSave={save} suffix="times / month" />
                    <NumField id="f-lateSuspensionThreshold" label="Suspension Threshold" value={cfg.lateSuspensionThreshold} onChange={v=>sc('lateSuspensionThreshold',v)} onSave={save} suffix="times / month" />
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-3">
                      <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center text-amber-700 font-bold text-sm shrink-0">{cfg.lateWarningThreshold}x</div>
                      <div><p className="text-xs font-semibold text-amber-800">Written Warning</p><p className="text-[10px] text-amber-600">late arrivals in a month</p></div>
                    </div>
                    <div className="flex items-center gap-3 bg-red-50 rounded-xl p-3">
                      <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center text-red-700 font-bold text-sm shrink-0">{cfg.lateSuspensionThreshold}x</div>
                      <div><p className="text-xs font-semibold text-red-800">Suspension Review</p><p className="text-[10px] text-red-600">late arrivals in a month</p></div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Live Attendance: Late focus */}
              <LiveAttendancePanel focus="late" gracePeriod={parseInt(cfg.lateGracePeriod) || 0} />
            </div>
          )}

          {/* ═══ ABSENCE ════════════════════════════════════════════════════ */}
          {tab==='absence' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-primary text-2xl text-gray-900">Absence Policy</h2>
                <span className="bg-red-100 text-red-700 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                  <FaExclamationTriangle className="text-[10px]" /> Attendance Policy
                </span>
              </div>
              <div className="grid lg:grid-cols-4 gap-5">

                {/* — Deductions — */}
                <Card title="Deductions" sub="ETB or % per absent day" grad="from-red-500 to-rose-500">
                  <div className="space-y-4">
                    {/* Deduction Per Day */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-absenceDeductionPerDay" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Deduction Per Day (Unexcused)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="f-absenceDeductionPerDay"
                          type="number" inputMode="numeric" min={0}
                          value={cfg.absenceDeductionPerDay}
                          onChange={e => sc('absenceDeductionPerDay', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('absenceDeductionPerDay', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 200"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">ETB</span>
                      </div>
                    </div>
                    {/* Unpaid Leave Deduction */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-unpaidLeaveDeduction" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Unpaid Leave Deduction
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="f-unpaidLeaveDeduction"
                          type="number" inputMode="numeric" min={0}
                          value={cfg.unpaidLeaveDeduction}
                          onChange={e => sc('unpaidLeaveDeduction', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('unpaidLeaveDeduction', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 100"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">% of daily</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="red">
                    Each unexcused absent day deducts <strong>{cfg.absenceDeductionPerDay} ETB</strong> from the employee's salary. Unpaid leave days are charged at <strong>{cfg.unpaidLeaveDeduction}%</strong> of the daily rate.
                  </InfoBox>
                </Card>

                {/* — Late → Absent Shift — */}
                <Card title="Late → Absent Shift" sub="Auto-mark shift absent after late threshold" grad="from-orange-500 to-amber-500">
                  <div className="space-y-4">
                    <Tog label="Enable Auto-Absent" desc="Automatically mark shift as absent when late beyond threshold" k="absenceLateToAbsentEnabled" />
                    {cfg.absenceLateToAbsentEnabled==='true' && (
                      <div className="space-y-1.5">
                        <label htmlFor="f-absenceLateToAbsentMinutes" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                          Mark as Absent After Late
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id="f-absenceLateToAbsentMinutes"
                            type="number" inputMode="numeric" min={1}
                            value={cfg.absenceLateToAbsentMinutes}
                            onChange={e => sc('absenceLateToAbsentMinutes', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('absenceLateToAbsentMinutes', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                            placeholder="e.g. 60, 150, 260"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">min late</span>
                        </div>
                      </div>
                    )}
                  </div>
                  {cfg.absenceLateToAbsentEnabled==='true' ? (
                    <InfoBox color="amber">
                      Employees who arrive more than <strong>{cfg.absenceLateToAbsentMinutes} minutes</strong> late will have that shift automatically counted as an <strong>absence</strong>.
                    </InfoBox>
                  ) : (
                    <InfoBox color="blue">
                      Auto-absent is <strong>disabled</strong>. Late arrivals will not be escalated to absences automatically.
                    </InfoBox>
                  )}
                </Card>

                {/* — Medical Certificate — */}
                <Card title="Medical Certificate" sub="Sick leave documentation rules" grad="from-blue-600 to-blue-500">
                  <div className="divide-y divide-gray-50">
                    <Tog label="Require Medical Certificate" desc="For sick leave beyond threshold" k="requireMedicalCertificate" />
                  </div>
                  {cfg.requireMedicalCertificate==='true' && (
                    <div className="mt-4 space-y-1.5">
                      <label htmlFor="f-medicalCertificateDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Required After Consecutive Days
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="f-medicalCertificateDays"
                          type="number" inputMode="numeric" min={1}
                          value={cfg.medicalCertificateDays}
                          onChange={e => sc('medicalCertificateDays', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('medicalCertificateDays', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 3"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">sick days</span>
                      </div>
                    </div>
                  )}
                  {cfg.requireMedicalCertificate==='true' ? (
                    <InfoBox color="blue">
                      Employees must submit a valid medical certificate after <strong>{cfg.medicalCertificateDays} consecutive sick days</strong>. Without it, sick leave may be treated as unexcused absence.
                    </InfoBox>
                  ) : (
                    <InfoBox color="blue">
                      Medical certificates are <strong>not required</strong>. Employees can take sick leave without documentation.
                    </InfoBox>
                  )}
                </Card>

                {/* — Disciplinary Actions — */}
                <Card title="Disciplinary Actions" sub="Unexcused absences per month" grad="from-slate-700 to-slate-600">
                  <div className="space-y-4">
                    {/* Warning Threshold */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-absenceWarningThreshold" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Warning Threshold
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="f-absenceWarningThreshold"
                          type="number" inputMode="numeric" min={1}
                          value={cfg.absenceWarningThreshold}
                          onChange={e => sc('absenceWarningThreshold', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('absenceWarningThreshold', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 2"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">times / month</span>
                      </div>
                    </div>
                    {/* Suspension Threshold */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-absenceSuspensionThreshold" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Suspension Threshold
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="f-absenceSuspensionThreshold"
                          type="number" inputMode="numeric" min={1}
                          value={cfg.absenceSuspensionThreshold}
                          onChange={e => sc('absenceSuspensionThreshold', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('absenceSuspensionThreshold', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 3"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">times / month</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-3">
                      <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center text-amber-700 font-bold text-sm shrink-0">{cfg.absenceWarningThreshold}x</div>
                      <p className="text-xs font-semibold text-amber-800">Written Warning</p>
                    </div>
                    <div className="flex items-center gap-3 bg-red-50 rounded-xl p-3">
                      <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center text-red-700 font-bold text-sm shrink-0">{cfg.absenceSuspensionThreshold}x</div>
                      <p className="text-xs font-semibold text-red-800">Immediate Suspension</p>
                    </div>
                  </div>
                  <InfoBox color="red">
                    An employee who is absent <strong>{cfg.absenceWarningThreshold} times</strong> in a month will receive a written warning. Reaching <strong>{cfg.absenceSuspensionThreshold} absences</strong> in the same month triggers immediate suspension.
                  </InfoBox>
                </Card>
              </div>

              {/* Live Attendance: Absent focus */}
              <LiveAttendancePanel focus="absent" />
            </div>
          )}

          {/* ═══ OVERTIME ═══════════════════════════════════════════════════ */}
          {tab==='overtime' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-primary text-2xl text-gray-900">Overtime Configuration</h2>
                <span className="bg-green-100 text-green-700 px-3 py-1.5 rounded-xl text-xs font-semibold">Attendance Policy</span>
              </div>
              <div className="grid lg:grid-cols-2 gap-5">

                {/* — Overtime Eligibility — */}
                <Card title="Overtime Eligibility" sub="Enable and control overtime" grad="from-green-600 to-emerald-500">
                  <div className="divide-y divide-gray-50">
                    <Tog label="Enable Overtime" desc="Allow employees to log overtime hours" k="overtimeEnabled" />
                    {cfg.overtimeEnabled==='true' && <Tog label="Require Manager Approval" desc="Approve before adding to payslip" k="overtimeApprovalRequired" />}
                  </div>
                  {cfg.overtimeEnabled==='true' && (
                    <div className="mt-4 space-y-1.5">
                      <label htmlFor="f-overtimeMinMinutes" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Minimum Overtime Duration</label>
                      <div className="flex items-center gap-2">
                        <input id="f-overtimeMinMinutes" type="number" inputMode="numeric" min={1}
                          value={cfg.overtimeMinMinutes}
                          onChange={e => sc('overtimeMinMinutes', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('overtimeMinMinutes', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 30"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">minutes</span>
                      </div>
                    </div>
                  )}
                  {cfg.overtimeEnabled==='true' ? (
                    <InfoBox color="green">
                      Overtime is <strong>enabled</strong>. Employees must work at least <strong>{cfg.overtimeMinMinutes} minutes</strong> beyond their shift to qualify.{cfg.overtimeApprovalRequired==='true' ? ' Manager approval is required before overtime is added to the payslip.' : ' No manager approval required.'}
                    </InfoBox>
                  ) : (
                    <InfoBox color="blue">
                      Overtime is <strong>disabled</strong>. No overtime hours will be recorded or compensated.
                    </InfoBox>
                  )}
                </Card>

                {/* — HR Policy Rates — */}
                <Card title="HR Policy Rates" sub="Percentage of hourly base rate" grad="from-blue-600 to-blue-500">
                  <div className="space-y-4">
                    {/* Regular Overtime */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-overtimeRate" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Regular Overtime</label>
                      <div className="flex items-center gap-2">
                        <input id="f-overtimeRate" type="number" inputMode="numeric" min={0}
                          value={cfg.overtimeRate}
                          onChange={e => sc('overtimeRate', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('overtimeRate', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 150"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">%</span>
                      </div>
                    </div>
                    {/* Weekend Overtime */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-weekendOvertimeRate" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Weekend Overtime</label>
                      <div className="flex items-center gap-2">
                        <input id="f-weekendOvertimeRate" type="number" inputMode="numeric" min={0}
                          value={cfg.weekendOvertimeRate}
                          onChange={e => sc('weekendOvertimeRate', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('weekendOvertimeRate', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 200"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">%</span>
                      </div>
                    </div>
                    {/* Holiday Overtime */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-holidayOvertimeRate" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Holiday Overtime</label>
                      <div className="flex items-center gap-2">
                        <input id="f-holidayOvertimeRate" type="number" inputMode="numeric" min={0}
                          value={cfg.holidayOvertimeRate}
                          onChange={e => sc('holidayOvertimeRate', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('holidayOvertimeRate', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 250"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">%</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="blue">
                    Regular overtime pays <strong>{cfg.overtimeRate}%</strong> of the hourly rate. Weekends pay <strong>{cfg.weekendOvertimeRate}%</strong> and public holidays pay <strong>{cfg.holidayOvertimeRate}%</strong>.
                  </InfoBox>
                </Card>

                {/* — Payroll Multipliers — */}
                <Card title="Payroll Multipliers" sub="Used in payslip calculation" grad="from-purple-600 to-indigo-600">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Standard Day */}
                    <div className="space-y-1.5">
                      <label htmlFor="pf-ors" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Standard Day</label>
                      <div className="flex items-center gap-2">
                        <input id="pf-ors" type="number" inputMode="decimal" min={0} step={0.25}
                          value={pay.overtime_rate_standard}
                          onChange={e => sp('overtime_rate_standard', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sp('overtime_rate_standard', !isNaN(n) && n >= 0 ? n.toFixed(2) : '1.50'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="1.50"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-2 py-2.5 rounded-xl select-none">x</span>
                      </div>
                    </div>
                    {/* Night Shift */}
                    <div className="space-y-1.5">
                      <label htmlFor="pf-orn" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Night Shift</label>
                      <div className="flex items-center gap-2">
                        <input id="pf-orn" type="number" inputMode="decimal" min={0} step={0.25}
                          value={pay.overtime_rate_night}
                          onChange={e => sp('overtime_rate_night', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sp('overtime_rate_night', !isNaN(n) && n >= 0 ? n.toFixed(2) : '1.75'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="1.75"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-2 py-2.5 rounded-xl select-none">x</span>
                      </div>
                    </div>
                    {/* Weekend */}
                    <div className="space-y-1.5">
                      <label htmlFor="pf-orw" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Weekend</label>
                      <div className="flex items-center gap-2">
                        <input id="pf-orw" type="number" inputMode="decimal" min={0} step={0.25}
                          value={pay.overtime_rate_weekend}
                          onChange={e => sp('overtime_rate_weekend', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sp('overtime_rate_weekend', !isNaN(n) && n >= 0 ? n.toFixed(2) : '2.00'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="2.00"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-2 py-2.5 rounded-xl select-none">x</span>
                      </div>
                    </div>
                    {/* Holiday */}
                    <div className="space-y-1.5">
                      <label htmlFor="pf-orh" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Holiday</label>
                      <div className="flex items-center gap-2">
                        <input id="pf-orh" type="number" inputMode="decimal" min={0} step={0.25}
                          value={pay.overtime_rate_holiday}
                          onChange={e => sp('overtime_rate_holiday', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sp('overtime_rate_holiday', !isNaN(n) && n >= 0 ? n.toFixed(2) : '2.50'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="2.50"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-2 py-2.5 rounded-xl select-none">x</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="purple">
                    Standard OT = <strong>{pay.overtime_rate_standard}x</strong> base · Night = <strong>{pay.overtime_rate_night}x</strong> · Weekend = <strong>{pay.overtime_rate_weekend}x</strong> · Holiday = <strong>{pay.overtime_rate_holiday}x</strong> of the employee's hourly rate.
                  </InfoBox>
                </Card>

                {/* — Live Calculation Preview — */}
                <Card title="Live Calculation Preview" sub="Based on 100 ETB/hr base" grad="from-slate-700 to-slate-600">
                  <div className="space-y-2">
                    {[
                      { label:'Standard Day OT', rate:pay.overtime_rate_standard, bg:'bg-blue-50',   tc:'text-blue-700'   },
                      { label:'Night Shift OT',  rate:pay.overtime_rate_night,    bg:'bg-indigo-50', tc:'text-indigo-700' },
                      { label:'Weekend OT',      rate:pay.overtime_rate_weekend,  bg:'bg-purple-50', tc:'text-purple-700' },
                      { label:'Holiday OT',      rate:pay.overtime_rate_holiday,  bg:'bg-red-50',    tc:'text-red-700'    },
                    ].map(({ label, rate, bg, tc }) => (
                      <div key={label} className={`flex items-center justify-between rounded-xl px-4 py-3 ${bg}`}>
                        <span className={`text-sm font-medium ${tc}`}>{label}</span>
                        <div className="text-right">
                          <span className={`font-bold text-base ${tc}`}>{(parseFloat(rate)*100).toFixed(0)} ETB/hr</span>
                          <p className="text-[10px] text-gray-400">{rate}x base</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <InfoBox color="indigo">
                    Preview uses a 100 ETB/hr base rate. Actual payslip amounts scale with each employee's real hourly rate.
                  </InfoBox>
                </Card>
              </div>

              {/* Live Attendance: Overtime focus */}
              <LiveAttendancePanel focus="overtime" overtimeMin={parseInt(cfg.overtimeMinMinutes) || 0} />
            </div>
          )}

          {/* ═══ WORK HOURS ═════════════════════════════════════════════════ */}
          {tab==='work' && (
            <div className="space-y-5">
              <h2 className="font-primary text-2xl text-gray-900">Work Hours &amp; Schedule</h2>
              <div className="grid lg:grid-cols-3 gap-5">

                {/* — Standard Schedule — */}
                <Card title="Standard Schedule" sub="Daily and weekly expectations" grad="from-blue-600 to-blue-500">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="f-standardWorkHours" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Hours Per Day</label>
                      <div className="flex items-center gap-2">
                        <input id="f-standardWorkHours" type="number" inputMode="numeric" min={1}
                          value={cfg.standardWorkHours}
                          onChange={e => sc('standardWorkHours', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('standardWorkHours', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 8"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">hours</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="f-standardWorkDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Days Per Week</label>
                      <div className="flex items-center gap-2">
                        <input id="f-standardWorkDays" type="number" inputMode="numeric" min={1} max={7}
                          value={cfg.standardWorkDays}
                          onChange={e => sc('standardWorkDays', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('standardWorkDays', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 6"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="f-monthlyWorkHours" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Monthly Work Hours</label>
                      <div className="flex items-center gap-2">
                        <input id="f-monthlyWorkHours" type="number" inputMode="numeric" min={1}
                          value={cfg.monthlyWorkHours}
                          onChange={e => sc('monthlyWorkHours', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('monthlyWorkHours', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 192"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">hours</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 bg-blue-50 rounded-xl p-4 text-center">
                    <p className="text-3xl font-primary font-bold text-blue-700">{parseInt(cfg.standardWorkHours)*parseInt(cfg.standardWorkDays)} hrs</p>
                    <p className="text-xs text-blue-500 font-semibold uppercase tracking-wide mt-0.5">Per Week</p>
                  </div>
                  <InfoBox color="blue">
                    Employees are expected to work <strong>{cfg.standardWorkHours} hours/day</strong> for <strong>{cfg.standardWorkDays} days/week</strong>, totalling <strong>{parseInt(cfg.standardWorkHours)*parseInt(cfg.standardWorkDays)} hours per week</strong> and <strong>{cfg.monthlyWorkHours} hours per month</strong>.
                  </InfoBox>
                </Card>

                {/* — Break Time — */}
                <Card title="Break Time" sub="Paid / unpaid break" grad="from-teal-500 to-cyan-500">
                  <div className="mb-4 space-y-1.5">
                    <label htmlFor="f-breakDuration" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Break Duration</label>
                    <div className="flex items-center gap-2">
                      <input id="f-breakDuration" type="number" inputMode="numeric" min={0}
                        value={cfg.breakDuration}
                        onChange={e => sc('breakDuration', e.target.value)}
                        onBlur={e => { const n = parseInt(e.target.value); sc('breakDuration', (!isNaN(n) && n >= 0) ? String(n) : '0'); }}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                        placeholder="e.g. 60"
                        className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                      />
                      <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">minutes</span>
                    </div>
                  </div>
                  <div className="divide-y divide-gray-50">
                    <Tog label="Break is Paid" desc="Count break towards working hours" k="breakPaid" />
                    <Tog label="Deduct if Break Skipped" desc="Apply deduction for missed breaks" k="breakDeductionIfMissed" />
                  </div>
                  <InfoBox color="green">
                    Each shift includes a <strong>{cfg.breakDuration}-minute break</strong> that is <strong>{cfg.breakPaid==='true' ? 'paid (counted as work time)' : 'unpaid (not counted as work time)'}</strong>.{cfg.breakDeductionIfMissed==='true' ? ' A deduction applies if the break is skipped.' : ''}
                  </InfoBox>
                </Card>

                {/* — Clock Tolerance — */}
                <Card title="Clock Tolerance" sub="Flex window around shift times" grad="from-orange-500 to-amber-500">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="f-checkInTolerance2" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Check-In Tolerance</label>
                      <div className="flex items-center gap-2">
                        <input id="f-checkInTolerance2" type="number" inputMode="numeric" min={0}
                          value={cfg.checkInTolerance}
                          onChange={e => sc('checkInTolerance', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('checkInTolerance', (!isNaN(n) && n >= 0) ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 5"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">min before shift</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="f-checkOutTolerance" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Check-Out Tolerance</label>
                      <div className="flex items-center gap-2">
                        <input id="f-checkOutTolerance" type="number" inputMode="numeric" min={0}
                          value={cfg.checkOutTolerance}
                          onChange={e => sc('checkOutTolerance', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('checkOutTolerance', (!isNaN(n) && n >= 0) ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 5"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">min after shift</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="amber">
                    Check-in opens <strong>{cfg.checkInTolerance} min early</strong>. Check-out up to <strong>{cfg.checkOutTolerance} min late</strong> without triggering overtime.
                  </InfoBox>
                </Card>

                {/* — Payroll Working Days — */}
                <Card title="Payroll Working Days" sub="For daily rate calculation" grad="from-green-600 to-emerald-500">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="pf-std" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Standard Days / Month</label>
                      <div className="flex items-center gap-2">
                        <input id="pf-std" type="number" inputMode="numeric" min={1}
                          value={pay.standard_working_days}
                          onChange={e => sp('standard_working_days', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sp('standard_working_days', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 26"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="drb" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Daily Rate Basis</label>
                      <select id="drb" value={pay.daily_rate_basis} onChange={e=>sp('daily_rate_basis',e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent bg-white hover:border-gray-300 transition-all">
                        <option value="basic">Basic Salary divided by Working Days</option>
                        <option value="gross">Gross Salary divided by Working Days</option>
                      </select>
                    </div>
                  </div>
                  <InfoBox color="green">
                    Daily rate = <strong>{pay.daily_rate_basis === 'basic' ? 'Basic' : 'Gross'} salary ÷ {pay.standard_working_days} working days</strong>. This rate is used for absence deductions and overtime calculations.
                  </InfoBox>
                </Card>

                {/* — Early Leave — */}
                <Card title="Early Leave" sub="Penalty for leaving before shift end" grad="from-rose-500 to-pink-500">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="f-earlyLeaveGracePeriod" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Grace Period</label>
                      <div className="flex items-center gap-2">
                        <input id="f-earlyLeaveGracePeriod" type="number" inputMode="numeric" min={0}
                          value={cfg.earlyLeaveGracePeriod}
                          onChange={e => sc('earlyLeaveGracePeriod', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('earlyLeaveGracePeriod', (!isNaN(n) && n >= 0) ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 10"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">minutes</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="f-earlyLeaveDeduction" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Deduction Per Occurrence</label>
                      <div className="flex items-center gap-2">
                        <input id="f-earlyLeaveDeduction" type="number" inputMode="numeric" min={0}
                          value={cfg.earlyLeaveDeduction}
                          onChange={e => sc('earlyLeaveDeduction', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('earlyLeaveDeduction', (!isNaN(n) && n >= 0) ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 50"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">ETB</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="f-earlyLeaveWarningThreshold" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Warning Threshold</label>
                      <div className="flex items-center gap-2">
                        <input id="f-earlyLeaveWarningThreshold" type="number" inputMode="numeric" min={1}
                          value={cfg.earlyLeaveWarningThreshold}
                          onChange={e => sc('earlyLeaveWarningThreshold', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('earlyLeaveWarningThreshold', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 3"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">times / month</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="red">
                    Employees may leave up to <strong>{cfg.earlyLeaveGracePeriod} minutes early</strong> without penalty. Beyond that, each early departure deducts <strong>{cfg.earlyLeaveDeduction} ETB</strong>. A warning is issued after <strong>{cfg.earlyLeaveWarningThreshold} occurrences</strong> per month.
                  </InfoBox>
                </Card>
              </div>

              {/* ── Split Session (Two-Session Shift) Rules ─────────────────── */}
              <Card
                title="Split Session (Two-Session Shift) Rules"
                sub="Configure penalties when an employee misses one session of a split shift"
                grad="from-violet-600 to-purple-500"
              >
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

                  {/* Enable / disable */}
                  <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between bg-purple-50 border border-purple-200 rounded-xl px-5 py-4">
                    <div>
                      <p className="text-sm font-semibold text-purple-900">Enable Split Session Rules</p>
                      <p className="text-xs text-purple-500 mt-0.5">Apply penalties when an employee misses Session 1 (morning) or Session 2 (afternoon) of a split shift</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togC('splitSessionEnabled')}
                      className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${cfg.splitSessionEnabled==='true' ? 'bg-violet-600' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${cfg.splitSessionEnabled==='true' ? 'translate-x-6' : ''}`} />
                    </button>
                  </div>

                  {cfg.splitSessionEnabled==='true' && (<>

                    {/* Rule for missed session */}
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Rule for Incomplete Shift (Missed One Session)
                      </label>
                      <div className="grid sm:grid-cols-3 gap-3">
                        {[
                          { val:'half_day',       label:'Count as Half Day',     desc:'Employee gets paid for half the shift only',                   color:'bg-yellow-50 border-yellow-300 text-yellow-800' },
                          { val:'full_absent',    label:'Count as Full Absent',  desc:'Full absence deduction applies — strictest penalty',           color:'bg-red-50 border-red-300 text-red-800'          },
                          { val:'deduction_only', label:'Fixed Deduction Only',  desc:'Keep half-day pay but apply a fixed ETB fine per missed session', color:'bg-orange-50 border-orange-300 text-orange-800' },
                        ].map(opt => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => sc('splitSessionMissedRule', opt.val)}
                            className={`text-left p-4 rounded-xl border-2 transition-all ${cfg.splitSessionMissedRule===opt.val ? opt.color + ' border-current shadow-sm scale-[1.01]' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <div className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 ${cfg.splitSessionMissedRule===opt.val ? 'bg-current border-current' : 'border-gray-300'}`} />
                              <p className="text-sm font-semibold text-gray-800">{opt.label}</p>
                            </div>
                            <p className="text-[10px] text-gray-500 leading-relaxed pl-5">{opt.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Fixed deduction per missed session — only if deduction_only */}
                    {cfg.splitSessionMissedRule==='deduction_only' && (
                      <div>
                        <NumField
                          id="f-splitSessionMissedDeduction"
                          label="Deduction per Missed Session"
                          value={cfg.splitSessionMissedDeduction}
                          onChange={v => sc('splitSessionMissedDeduction', v)}
                          onSave={save}
                          suffix="ETB"
                          min={0}
                        />
                        <p className="text-[10px] text-gray-400 mt-1.5">Applied per session missed (e.g. left before lunch = 1 missed session)</p>
                      </div>
                    )}

                    {/* Lunch return grace */}
                    <div>
                      <NumField
                        id="f-splitSessionGraceMinutes"
                        label="Lunch Return Grace Window"
                        value={cfg.splitSessionGraceMinutes}
                        onChange={v => sc('splitSessionGraceMinutes', v)}
                        onSave={save}
                        suffix="min"
                        min={0}
                      />
                      <p className="text-[10px] text-gray-400 mt-1.5">Employee may return up to this many minutes late from lunch without penalty</p>
                    </div>

                    {/* Max lunch duration */}
                    <div>
                      <NumField
                        id="f-splitSessionLunchMaxMinutes"
                        label="Maximum Lunch Duration"
                        value={cfg.splitSessionLunchMaxMinutes}
                        onChange={v => sc('splitSessionLunchMaxMinutes', v)}
                        onSave={save}
                        suffix="min"
                        min={0}
                      />
                      <p className="text-[10px] text-gray-400 mt-1.5">Lunch breaks exceeding this duration trigger an over-lunch deduction</p>
                    </div>

                    {/* Over-lunch deduction per minute */}
                    <div>
                      <NumField
                        id="f-splitSessionLunchOverDeduction"
                        label="Over-Lunch Deduction"
                        value={cfg.splitSessionLunchOverDeduction}
                        onChange={v => sc('splitSessionLunchOverDeduction', v)}
                        onSave={save}
                        suffix="ETB/min"
                        min={0}
                      />
                      <p className="text-[10px] text-gray-400 mt-1.5">Fine per extra minute over the max lunch duration</p>
                    </div>

                    {/* Summary info box */}
                    <div className="sm:col-span-2 lg:col-span-3">
                      <InfoBox color="purple">
                        <strong>Summary:</strong> For employees on split-session shifts —
                        if a session is missed, the system applies{' '}
                        {cfg.splitSessionMissedRule==='half_day'
                          ? <strong>half-day status (50% of shift hours paid)</strong>
                          : cfg.splitSessionMissedRule==='full_absent'
                          ? <strong>full absence deduction ({cfg.absenceDeductionPerDay} ETB)</strong>
                          : <><strong>a fixed {cfg.splitSessionMissedDeduction} ETB deduction</strong> per missed session</>
                        }.
                        {' '}Employees may return up to <strong>{cfg.splitSessionGraceMinutes} min late</strong> from lunch.
                        {' '}Lunch longer than <strong>{cfg.splitSessionLunchMaxMinutes} min</strong> incurs{' '}
                        <strong>{cfg.splitSessionLunchOverDeduction} ETB/min</strong> over-lunch charge.
                      </InfoBox>
                    </div>

                  </>)}

                  {cfg.splitSessionEnabled!=='true' && (
                    <div className="sm:col-span-2 lg:col-span-3 text-center py-6 text-gray-400 text-sm">
                      Split session rules are <strong>disabled</strong>. Enable above to configure penalties for missed sessions.
                    </div>
                  )}
                </div>
              </Card>

              {/* Live Attendance: All records focus — useful for reviewing working hours compliance */}
              <LiveAttendancePanel focus="all" />
            </div>
          )}

          {/* ═══ PAYROLL ════════════════════════════════════════════════════ */}
          {tab==='payroll' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-primary text-2xl text-gray-900">Payroll Configuration</h2>
                <Link to="/admin/hr-payroll" className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-green-700 transition-colors shadow-sm">
                  Open Payroll Manager <FaArrowRight className="text-[10px]" />
                </Link>
              </div>
              <div className="grid lg:grid-cols-3 gap-5">

                {/* — Schedule & Currency — */}
                <Card title="Schedule & Currency" sub="When and in what currency to pay" grad="from-green-600 to-emerald-500">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="f-payrollDay" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Payroll Day of Month</label>
                      <div className="flex items-center gap-2">
                        <input id="f-payrollDay" type="number" inputMode="numeric" min={1} max={31}
                          value={cfg.payrollDay}
                          onChange={e => sc('payrollDay', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('payrollDay', (n >= 1 && n <= 31) ? String(n) : '30'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 30"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">1-31</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="pc" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Currency</label>
                      <select id="pc" value={cfg.payrollCurrency} onChange={e=>sc('payrollCurrency',e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent bg-white hover:border-gray-300 transition-all">
                        <option value="ETB">ETB - Ethiopian Birr</option>
                        <option value="USD">USD - US Dollar</option>
                        <option value="EUR">EUR - Euro</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="f-minimumWage" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Minimum Monthly Wage</label>
                      <div className="flex items-center gap-2">
                        <input id="f-minimumWage" type="number" inputMode="numeric" min={0}
                          value={cfg.minimumWage}
                          onChange={e => sc('minimumWage', e.target.value)}
                          onBlur={e => { const n = parseFloat(e.target.value); sc('minimumWage', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                          placeholder="e.g. 2500"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">{cfg.payrollCurrency}</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="green">
                    Payroll is processed on day <strong>{cfg.payrollDay}</strong> of each month in <strong>{cfg.payrollCurrency}</strong>. Minimum wage floor is <strong>{cfg.minimumWage} {cfg.payrollCurrency}</strong>/month.
                  </InfoBox>
                </Card>

                {/* — Absence Deduction Mode — */}
                <Card title="Absence Deduction Mode" sub="How absent days reduce gross pay" grad="from-orange-500 to-amber-500">
                  <div className="space-y-2 mb-4">
                    {[
                      { v:'full_day', label:'Full Day Deduction',  desc:'100% of daily rate per absent day',   sel:'border-red-300 bg-red-50 text-red-700'       },
                      { v:'half_day', label:'Half Day Deduction',  desc:'50% of daily rate per absent day',    sel:'border-orange-300 bg-orange-50 text-orange-700'},
                      { v:'none',     label:'No Deduction',        desc:'Fixed salary regardless of absences', sel:'border-green-300 bg-green-50 text-green-700'  },
                    ].map(({ v, label, desc, sel }) => (
                      <button key={v} type="button" onClick={() => sp('absent_deduction_mode', v)}
                        className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all ${pay.absent_deduction_mode===v?sel:'bg-gray-50 border-transparent hover:border-gray-200 text-gray-600'}`}>
                        <p className="text-sm font-semibold">{label}</p>
                        <p className="text-[11px] mt-0.5 opacity-70">{desc}</p>
                      </button>
                    ))}
                  </div>
                  <div className="divide-y divide-gray-50">
                    <TogP label="Late Deduction in Payroll" desc="Apply late penalty on payslip" k="late_deduction_enabled" />
                  </div>
                  {pay.late_deduction_enabled==='true' && (
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label htmlFor="pf-lmt" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Threshold</label>
                        <div className="flex items-center gap-1.5">
                          <input id="pf-lmt" type="number" inputMode="numeric" min={1}
                            value={pay.late_minutes_threshold}
                            onChange={e => sp('late_minutes_threshold', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sp('late_minutes_threshold', (!isNaN(n) && n > 0) ? String(n) : '1'); }}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-2 rounded-lg whitespace-nowrap">min</span>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="pf-ldp" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Deduction</label>
                        <div className="flex items-center gap-1.5">
                          <input id="pf-ldp" type="number" inputMode="decimal" min={0} step={0.5}
                            value={pay.late_deduction_percent}
                            onChange={e => sp('late_deduction_percent', e.target.value)}
                            onBlur={e => { const n = parseFloat(e.target.value); sp('late_deduction_percent', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-2 rounded-lg whitespace-nowrap">% daily</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <InfoBox color="amber">
                    {pay.absent_deduction_mode === 'full_day' && 'Each absent day deducts the full daily rate from gross pay.'}
                    {pay.absent_deduction_mode === 'half_day' && 'Each absent day deducts 50% of the daily rate from gross pay.'}
                    {pay.absent_deduction_mode === 'none' && 'Absences have no effect on salary — employees receive fixed pay regardless.'}
                    {pay.late_deduction_enabled === 'true' && ` Late arrivals beyond ${pay.late_minutes_threshold} min will also deduct ${pay.late_deduction_percent}% of the daily rate per occurrence.`}
                  </InfoBox>
                </Card>

                {/* — Statutory Deductions — */}
                <Card title="Statutory Deductions" sub="Ethiopian Labour Law compliance" grad="from-purple-600 to-indigo-600">
                  <div className="divide-y divide-gray-50 mb-4">
                    <Tog label="Income Tax Deduction" desc="Progressive 0–35% applied on taxable income" k="taxDeductionEnabled" />
                    <Tog label="Pension Deduction" desc="Employee contribution deducted from gross" k="pensionDeductionEnabled" />
                  </div>
                  <div className="space-y-4">
                    {cfg.pensionDeductionEnabled==='true' && (
                      <>
                        <div className="space-y-1.5">
                          <label htmlFor="f-pensionRate" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Employee Pension Rate</label>
                          <div className="flex items-center gap-2">
                            <input id="f-pensionRate" type="number" inputMode="numeric" min={0} max={100}
                              value={cfg.pensionRate}
                              onChange={e => sc('pensionRate', e.target.value)}
                              onBlur={e => { const n = parseInt(e.target.value); sc('pensionRate', (!isNaN(n) && n >= 0 && n <= 100) ? String(n) : '7'); }}
                              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                              placeholder="7"
                              className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                            />
                            <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">% of basic</span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label htmlFor="f-employerPensionRate" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Employer Pension Rate</label>
                          <div className="flex items-center gap-2">
                            <input id="f-employerPensionRate" type="number" inputMode="numeric" min={0} max={100}
                              value={cfg.employerPensionRate}
                              onChange={e => sc('employerPensionRate', e.target.value)}
                              onBlur={e => { const n = parseInt(e.target.value); sc('employerPensionRate', (!isNaN(n) && n >= 0 && n <= 100) ? String(n) : '11'); }}
                              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
                              placeholder="11"
                              className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                            />
                            <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">% of basic</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 space-y-2 text-sm mt-4">
                    <div className="flex justify-between text-purple-700">
                      <span>Income Tax</span>
                      <strong>{cfg.taxDeductionEnabled==='true' ? '0% – 35% (progressive)' : 'Disabled'}</strong>
                    </div>
                    <div className="flex justify-between text-purple-700">
                      <span>Employee Pension</span>
                      <strong>{cfg.pensionDeductionEnabled==='true' ? `${cfg.pensionRate}% of basic` : 'Disabled'}</strong>
                    </div>
                    <div className="flex justify-between text-purple-700 border-t border-purple-200 pt-2">
                      <span>Employer Pension</span>
                      <strong>{cfg.pensionDeductionEnabled==='true' ? `${cfg.employerPensionRate}% (hotel pays)` : 'Disabled'}</strong>
                    </div>
                  </div>
                  <InfoBox color="purple">
                    {cfg.taxDeductionEnabled==='true' && cfg.pensionDeductionEnabled==='true'
                      ? `Taxable income = Gross − ${cfg.pensionRate}% pension. Tax calculated on taxable income using progressive brackets. Employer contributes an additional ${cfg.employerPensionRate}% directly.`
                      : cfg.taxDeductionEnabled==='true'
                        ? 'Income tax applied on gross pay. Pension deduction is disabled.'
                        : cfg.pensionDeductionEnabled==='true'
                          ? `Pension of ${cfg.pensionRate}% deducted from gross. Income tax is disabled.`
                          : 'Both income tax and pension deductions are currently disabled.'}
                  </InfoBox>
                </Card>

                {/* — Tax Rate Configuration — */}
                <Card title="Tax Rate Configuration" sub="Edit income tax brackets — affects all payslips" grad="from-slate-700 to-slate-600">
                  <div className="space-y-2 text-xs">
                    {/* Header */}
                    <div className="grid grid-cols-12 gap-1 px-1 pb-1 text-gray-400 font-semibold uppercase tracking-wide border-b border-gray-100">
                      <span className="col-span-1 text-center">#</span>
                      <span className="col-span-4">Up to (ETB) <span className="normal-case text-gray-300">0=top</span></span>
                      <span className="col-span-3 text-center">Rate %</span>
                      <span className="col-span-4 text-center">Deductible</span>
                    </div>
                    {([
                      { n:1, limitK:'taxBracket1Limit' as CK, rateK:'taxBracket1Rate' as CK, dedK:'taxBracket1Deductible' as CK },
                      { n:2, limitK:'taxBracket2Limit' as CK, rateK:'taxBracket2Rate' as CK, dedK:'taxBracket2Deductible' as CK },
                      { n:3, limitK:'taxBracket3Limit' as CK, rateK:'taxBracket3Rate' as CK, dedK:'taxBracket3Deductible' as CK },
                      { n:4, limitK:'taxBracket4Limit' as CK, rateK:'taxBracket4Rate' as CK, dedK:'taxBracket4Deductible' as CK },
                      { n:5, limitK:'taxBracket5Limit' as CK, rateK:'taxBracket5Rate' as CK, dedK:'taxBracket5Deductible' as CK },
                      { n:6, limitK:'taxBracket6Limit' as CK, rateK:'taxBracket6Rate' as CK, dedK:'taxBracket6Deductible' as CK },
                    ] as { n:number; limitK:CK; rateK:CK; dedK:CK }[]).map(({ n, limitK, rateK, dedK }) => (
                      <div key={n} className={`grid grid-cols-12 gap-1 px-1 py-1.5 rounded-lg ${n % 2 === 1 ? 'bg-gray-50' : ''}`}>
                        <span className="col-span-1 flex items-center justify-center font-bold text-gray-400">{n}</span>
                        <div className="col-span-4">
                          <input type="number" inputMode="numeric" min={0}
                            value={cfg[limitK]}
                            onChange={e => sc(limitK, e.target.value)}
                            onBlur={e => { const v = parseInt(e.target.value); sc(limitK, !isNaN(v) && v >= 0 ? String(v) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/25 hover:border-gray-300 transition-all"
                            placeholder={n===6?'∞':'limit'}
                          />
                        </div>
                        <div className="col-span-3">
                          <input type="number" inputMode="decimal" min={0} max={100}
                            value={cfg[rateK]}
                            onChange={e => sc(rateK, e.target.value)}
                            onBlur={e => { const v = parseFloat(e.target.value); sc(rateK, !isNaN(v) && v >= 0 && v <= 100 ? String(v) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-indigo-700 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/25 hover:border-gray-300 transition-all text-center"
                            placeholder="%"
                          />
                        </div>
                        <div className="col-span-4">
                          <input type="number" inputMode="numeric" min={0}
                            value={cfg[dedK]}
                            onChange={e => sc(dedK, e.target.value)}
                            onBlur={e => { const v = parseFloat(e.target.value); sc(dedK, !isNaN(v) && v >= 0 ? String(v) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/25 hover:border-gray-300 transition-all text-center"
                            placeholder="ded."
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <InfoBox color="indigo">
                    Tax = <em>Income × Rate% − Deductible</em>. Bracket 6 limit 0 means "unlimited" (top bracket).{' '}
                    {cfg.taxDeductionEnabled==='true' ? 'Changes here affect every payslip immediately after saving.' : 'Tax deduction is currently disabled.'}
                  </InfoBox>
                </Card>

                {/* — Live Payroll Impact Preview — */}
                <Card title="Live Payroll Impact" sub="Effect on a sample 5,000 ETB basic salary" grad="from-green-700 to-teal-600">
                  {(() => {
                    const basic = 5000;
                    const pensionEmp = cfg.pensionDeductionEnabled==='true' ? Math.round(basic * parseInt(cfg.pensionRate||'0') / 100) : 0;
                    const pensionEr  = cfg.pensionDeductionEnabled==='true' ? Math.round(basic * parseInt(cfg.employerPensionRate||'0') / 100) : 0;
                    const taxable    = Math.max(0, basic - pensionEmp);
                    // Use the configured brackets for the live preview
                    let tax = 0;
                    if (cfg.taxDeductionEnabled==='true') {
                      const brackets = [
                        { limit:parseInt(cfg.taxBracket1Limit||'2000'),  rate:parseFloat(cfg.taxBracket1Rate||'0')/100,  ded:parseFloat(cfg.taxBracket1Deductible||'0')   },
                        { limit:parseInt(cfg.taxBracket2Limit||'4000'),  rate:parseFloat(cfg.taxBracket2Rate||'15')/100, ded:parseFloat(cfg.taxBracket2Deductible||'300') },
                        { limit:parseInt(cfg.taxBracket3Limit||'7000'),  rate:parseFloat(cfg.taxBracket3Rate||'20')/100, ded:parseFloat(cfg.taxBracket3Deductible||'500') },
                        { limit:parseInt(cfg.taxBracket4Limit||'10000'), rate:parseFloat(cfg.taxBracket4Rate||'25')/100, ded:parseFloat(cfg.taxBracket4Deductible||'850') },
                        { limit:parseInt(cfg.taxBracket5Limit||'14000'), rate:parseFloat(cfg.taxBracket5Rate||'30')/100, ded:parseFloat(cfg.taxBracket5Deductible||'1350')},
                        { limit:0,                                        rate:parseFloat(cfg.taxBracket6Rate||'35')/100, ded:parseFloat(cfg.taxBracket6Deductible||'2050')},
                      ];
                      for (const b of brackets) {
                        if (b.limit === 0 || taxable <= b.limit) {
                          tax = Math.max(0, Math.round(taxable * b.rate - b.ded));
                          break;
                        }
                      }
                    }
                    const net = basic - pensionEmp - tax;
                    const rows = [
                      { label:'Gross Basic',                              val:`${basic.toLocaleString()} ETB`,      color:'text-gray-800'                      },
                      { label:`Employee Pension (${cfg.pensionRate}%)`,   val:`− ${pensionEmp.toLocaleString()} ETB`, color:'text-red-600'                    },
                      { label:'Taxable Income',                           val:`${taxable.toLocaleString()} ETB`,    color:'text-gray-500'                      },
                      { label:'Income Tax',                               val:`− ${tax.toLocaleString()} ETB`,      color:'text-red-600'                       },
                      { label:'Net Pay',                                  val:`${net.toLocaleString()} ETB`,        color:'text-green-700 font-bold text-base' },
                      { label:`Employer Pension (${cfg.employerPensionRate}%)`, val:`${pensionEr.toLocaleString()} ETB (hotel)`, color:'text-blue-600'         },
                    ];
                    return (
                      <div className="space-y-1.5">
                        {rows.map(({ label, val, color }, i) => (
                          <div key={label} className={`flex items-center justify-between py-2 ${i < rows.length-1 ? 'border-b border-gray-50' : ''}`}>
                            <span className="text-xs text-gray-500">{label}</span>
                            <span className={`text-sm ${color}`}>{val}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                  <InfoBox color="green">
                    Preview uses 5,000 ETB basic. Toggle tax/pension or edit brackets above — preview updates instantly.
                  </InfoBox>
                </Card>

              </div>
            </div>
          )}

          {/* ═══ LEAVE POLICY ═══════════════════════════════════════════════ */}
          {tab==='leave' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-primary text-2xl text-gray-900">Leave Policy</h2>
                <Link to="/admin/hr-leaves" className="flex items-center gap-2 bg-purple-600 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-purple-700 transition-colors shadow-sm">
                  Open Leave Manager <FaArrowRight className="text-[10px]" />
                </Link>
              </div>

              {/* KPI strip — live values */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <KpiBlock label="Annual"      value={`${cfg.annualLeaveDays}d`}      bg="bg-green-600"  />
                <KpiBlock label="Sick"        value={`${cfg.sickLeaveDays}d`}        bg="bg-blue-600"   />
                <KpiBlock label="Maternity"   value={`${cfg.maternityLeaveDays}d`}   bg="bg-pink-500"   />
                <KpiBlock label="Paternity"   value={`${cfg.paternityLeaveDays}d`}   bg="bg-indigo-600" />
                <KpiBlock label="Bereavement" value={`${cfg.bereavementLeaveDays}d`} bg="bg-slate-600"  />
                <KpiBlock label="Marriage"    value={`${cfg.marriageLeaveDays}d`}    bg="bg-rose-500"   />
                <KpiBlock label="Study"       value={`${cfg.studyLeaveDays}d`}       bg="bg-teal-600"   />
              </div>

              <div className="grid lg:grid-cols-3 gap-5">

                {/* — Annual & Sick Leave — */}
                <Card title="Annual & Sick Leave" sub="Standard entitlements per year" grad="from-green-600 to-emerald-500">
                  <div className="space-y-4">
                    {/* Base Annual Leave */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-annualLeaveDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Base Annual Leave Days</label>
                      <div className="flex items-center gap-2">
                        <input id="f-annualLeaveDays" type="number" inputMode="numeric" min={0}
                          value={cfg.annualLeaveDays}
                          onChange={e => { sc('annualLeaveDays', e.target.value); sc('annualLeaveBaseDays', e.target.value); }}
                          onBlur={e => { const n = parseInt(e.target.value); sc('annualLeaveDays', !isNaN(n) && n >= 0 ? String(n) : '16'); sc('annualLeaveBaseDays', !isNaN(n) && n >= 0 ? String(n) : '16'); }}
                          onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                          placeholder="16"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                      </div>
                      <p className="text-[10px] text-gray-400">Starting annual leave for all employees regardless of seniority.</p>
                    </div>

                    {/* Accrual: +N days per X years */}
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 space-y-3">
                      <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Seniority Accrual Rule</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Extra Days</label>
                          <div className="flex items-center gap-1.5">
                            <input type="number" inputMode="numeric" min={0} max={10}
                              value={cfg.annualLeaveAccrualDays ?? '1'}
                              onChange={e => sc('annualLeaveAccrualDays', e.target.value)}
                              onBlur={e => { const n = parseInt(e.target.value); sc('annualLeaveAccrualDays', !isNaN(n) && n >= 0 ? String(n) : '1'); }}
                              className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
                            />
                            <span className="shrink-0 text-[10px] text-gray-400">day(s)</span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Every N Years</label>
                          <div className="flex items-center gap-1.5">
                            <input type="number" inputMode="numeric" min={1} max={10}
                              value={cfg.annualLeaveAccrualYears ?? '2'}
                              onChange={e => sc('annualLeaveAccrualYears', e.target.value)}
                              onBlur={e => { const n = parseInt(e.target.value); sc('annualLeaveAccrualYears', !isNaN(n) && n >= 1 ? String(n) : '2'); }}
                              className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
                            />
                            <span className="shrink-0 text-[10px] text-gray-400">year(s)</span>
                          </div>
                        </div>
                      </div>
                      <div className="bg-white rounded-lg px-3 py-2 text-xs text-emerald-700 border border-emerald-100">
                        <strong>Formula:</strong> {cfg.annualLeaveDays || 16} base + {cfg.annualLeaveAccrualDays || 1} day per {cfg.annualLeaveAccrualYears || 2} years of service
                        <div className="mt-1 text-[10px] text-gray-400 space-y-0.5">
                          <div>0–{(parseInt(String(cfg.annualLeaveAccrualYears)) || 2) - 1} yrs: <strong>{cfg.annualLeaveDays || 16} days</strong></div>
                          <div>{cfg.annualLeaveAccrualYears || 2}–{((parseInt(String(cfg.annualLeaveAccrualYears)) || 2) * 2) - 1} yrs: <strong>{(parseInt(String(cfg.annualLeaveDays)) || 16) + (parseInt(String(cfg.annualLeaveAccrualDays)) || 1)} days</strong></div>
                          <div>{(parseInt(String(cfg.annualLeaveAccrualYears)) || 2) * 2}+ yrs: <strong>{(parseInt(String(cfg.annualLeaveDays)) || 16) + (parseInt(String(cfg.annualLeaveAccrualDays)) || 1) * 2} days</strong></div>
                        </div>
                      </div>
                    </div>

                    {/* Sick Leave */}
                    <div className="space-y-1.5">
                      <label htmlFor="f-sickLeaveDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Sick Leave Days / Year</label>
                      <div className="flex items-center gap-2">
                        <input id="f-sickLeaveDays" type="number" inputMode="numeric" min={0}
                          value={cfg.sickLeaveDays}
                          onChange={e => sc('sickLeaveDays', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('sickLeaveDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                          placeholder="15"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="green">
                    Base <strong>{cfg.annualLeaveDays || 16} days</strong> annual leave + <strong>1 day per {cfg.annualLeaveAccrualYears || 2} years</strong> of service. Ethiopian Labour Law minimum is 16 days.
                    {' '}After saving, go to <strong>HR → Leave Management → Balances</strong> tab and click <strong>"Fix Balances"</strong> to apply changes to all employees automatically.
                  </InfoBox>
                </Card>

                {/* — Special Leave — */}
                <Card title="Special Leave" sub="Ethiopian Labour Law minimums" grad="from-pink-500 to-rose-500">
                  <div className="space-y-4">
                    {[
                      { id:'f-maternityLeaveDays', label:'Maternity Leave', k:'maternityLeaveDays' as CK, placeholder:'120', min:0 },
                      { id:'f-paternityLeaveDays', label:'Paternity Leave', k:'paternityLeaveDays' as CK, placeholder:'5',   min:0 },
                      { id:'f-bereavementLeaveDays',label:'Bereavement Leave',k:'bereavementLeaveDays' as CK,placeholder:'3',min:0 },
                      { id:'f-marriageLeaveDays',  label:'Marriage Leave',  k:'marriageLeaveDays'  as CK, placeholder:'3',  min:0 },
                    ].map(({ id, label, k, placeholder, min }) => (
                      <div key={id} className="space-y-1.5">
                        <label htmlFor={id} className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</label>
                        <div className="flex items-center gap-2">
                          <input id={id} type="number" inputMode="numeric" min={min}
                            value={cfg[k]}
                            onChange={e => sc(k, e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc(k, !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder={placeholder}
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <InfoBox color="purple">
                    Law minimums: <strong>120d</strong> maternity · <strong>5d</strong> paternity · <strong>3d</strong> bereavement · <strong>3d</strong> marriage. Values below legal minimums will be flagged.
                  </InfoBox>
                </Card>

                {/* — Study & Unpaid Leave — */}
                <Card title="Study & Unpaid Leave" sub="Education leave and no-pay policy" grad="from-teal-600 to-cyan-500">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="f-studyLeaveDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Study / Exam Leave Days / Year</label>
                      <div className="flex items-center gap-2">
                        <input id="f-studyLeaveDays" type="number" inputMode="numeric" min={0}
                          value={cfg.studyLeaveDays}
                          onChange={e => sc('studyLeaveDays', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('studyLeaveDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                          placeholder="5"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                      </div>
                    </div>
                    <div className="divide-y divide-gray-50">
                      <Tog label="Allow Unpaid Leave" desc="Employees can request leave without pay" k="unpaidLeaveEnabled" />
                    </div>
                    {cfg.unpaidLeaveEnabled==='true' && (
                      <div className="space-y-1.5">
                        <label htmlFor="f-maxUnpaidLeaveDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Max Unpaid Leave Days / Year</label>
                        <div className="flex items-center gap-2">
                          <input id="f-maxUnpaidLeaveDays" type="number" inputMode="numeric" min={0}
                            value={cfg.maxUnpaidLeaveDays}
                            onChange={e => sc('maxUnpaidLeaveDays', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('maxUnpaidLeaveDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder="30"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <InfoBox color="blue">
                    {cfg.unpaidLeaveEnabled==='true'
                      ? `Employees may take up to ${cfg.maxUnpaidLeaveDays} unpaid days per year. Salary is deducted at the configured daily rate for each unpaid day.`
                      : 'Unpaid leave is disabled. All approved leave must be covered by an available leave balance.'}
                    {parseInt(cfg.studyLeaveDays) > 0 && ` Study/exam leave: ${cfg.studyLeaveDays} paid days per year.`}
                  </InfoBox>
                </Card>

                {/* — Carry-Over & Expiry — */}
                <Card title="Carry-Over & Expiry" sub="Unused leave rollover and expiration rules" grad="from-indigo-600 to-purple-600">
                  <div className="divide-y divide-gray-50 mb-4">
                    <Tog label="Allow Leave Carry-Over" desc="Unused leave rolls into next year" k="carryOverLeave" />
                    <Tog label="Leave Balance Expiry"   desc="Balances expire if unused past deadline" k="leaveExpiryEnabled" />
                  </div>
                  <div className="space-y-4">
                    {cfg.carryOverLeave==='true' && (
                      <div className="space-y-1.5">
                        <label htmlFor="f-maxCarryOverDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Max Carry-Over Days</label>
                        <div className="flex items-center gap-2">
                          <input id="f-maxCarryOverDays" type="number" inputMode="numeric" min={0}
                            value={cfg.maxCarryOverDays}
                            onChange={e => sc('maxCarryOverDays', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('maxCarryOverDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder="5"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                        </div>
                      </div>
                    )}
                    {cfg.leaveExpiryEnabled==='true' && (
                      <div className="space-y-1.5">
                        <label htmlFor="f-leaveExpiryMonths" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Leave Balance Expires After</label>
                        <div className="flex items-center gap-2">
                          <input id="f-leaveExpiryMonths" type="number" inputMode="numeric" min={1}
                            value={cfg.leaveExpiryMonths}
                            onChange={e => sc('leaveExpiryMonths', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('leaveExpiryMonths', !isNaN(n) && n > 0 ? String(n) : '1'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder="12"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">months</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <InfoBox color="indigo">
                    {cfg.carryOverLeave==='true'
                      ? `Up to ${cfg.maxCarryOverDays} unused annual leave days carry forward to the next year. Excess is forfeited.`
                      : 'Carry-over is disabled — all unused leave is forfeited at year end.'}
                    {cfg.leaveExpiryEnabled==='true' && ` Carried-over balance expires after ${cfg.leaveExpiryMonths} months if not used.`}
                  </InfoBox>
                </Card>

                {/* — Leave Advance — */}
                <Card title="Leave Advance & Approval" sub="Borrow future leave and request rules" grad="from-amber-500 to-orange-500">
                  <div className="divide-y divide-gray-50 mb-4">
                    <Tog label="Allow Leave in Advance" desc="Employees can borrow future entitlement" k="leaveAdvanceEnabled" />
                    <Tog label="Require Manager Approval" desc="All requests need manager sign-off" k="requireLeaveApproval" />
                    <Tog label="Allow Half-Day Leave" desc="Employees can take half-day leave" k="halfDayLeaveEnabled" />
                  </div>
                  <div className="space-y-4">
                    {cfg.leaveAdvanceEnabled==='true' && (
                      <div className="space-y-1.5">
                        <label htmlFor="f-maxAdvanceLeaveDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Max Advance Days Allowed</label>
                        <div className="flex items-center gap-2">
                          <input id="f-maxAdvanceLeaveDays" type="number" inputMode="numeric" min={0}
                            value={cfg.maxAdvanceLeaveDays}
                            onChange={e => sc('maxAdvanceLeaveDays', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('maxAdvanceLeaveDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder="5"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days</span>
                        </div>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label htmlFor="f-minLeaveNoticeDays" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Minimum Notice Period</label>
                      <div className="flex items-center gap-2">
                        <input id="f-minLeaveNoticeDays" type="number" inputMode="numeric" min={0}
                          value={cfg.minLeaveNoticeDays}
                          onChange={e => sc('minLeaveNoticeDays', e.target.value)}
                          onBlur={e => { const n = parseInt(e.target.value); sc('minLeaveNoticeDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                          onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                          placeholder="3"
                          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                        />
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl whitespace-nowrap select-none">days before</span>
                      </div>
                    </div>
                  </div>
                  <InfoBox color="amber">
                    {cfg.requireLeaveApproval==='true' ? 'All leave requests require manager approval.' : 'Leave requests are auto-approved.'}
                    {' '}Employees must submit requests at least <strong>{cfg.minLeaveNoticeDays} days</strong> in advance.
                    {cfg.leaveAdvanceEnabled==='true' && ` Advance leave up to ${cfg.maxAdvanceLeaveDays} days is allowed.`}
                    {cfg.halfDayLeaveEnabled==='true' && ' Half-day leave is permitted.'}
                  </InfoBox>
                </Card>

                {/* — Leave Entitlement Summary — */}
                <Card title="Entitlement Summary" sub="Total leave days available per employee" grad="from-slate-700 to-slate-600">
                  <div className="space-y-2 text-sm">
                    {[
                      { label:'Annual Leave',    days:cfg.annualLeaveDays,       color:'bg-green-100 text-green-800'  },
                      { label:'Sick Leave',      days:cfg.sickLeaveDays,         color:'bg-blue-100 text-blue-800'    },
                      { label:'Maternity',       days:cfg.maternityLeaveDays,    color:'bg-pink-100 text-pink-800'    },
                      { label:'Paternity',       days:cfg.paternityLeaveDays,    color:'bg-indigo-100 text-indigo-800'},
                      { label:'Bereavement',     days:cfg.bereavementLeaveDays,  color:'bg-slate-100 text-slate-700'  },
                      { label:'Marriage',        days:cfg.marriageLeaveDays,     color:'bg-rose-100 text-rose-800'    },
                      { label:'Study / Exam',    days:cfg.studyLeaveDays,        color:'bg-teal-100 text-teal-800'    },
                      ...(cfg.unpaidLeaveEnabled==='true' ? [{ label:'Unpaid (max)', days:cfg.maxUnpaidLeaveDays, color:'bg-gray-100 text-gray-600' }] : []),
                    ].map(({ label, days, color }) => (
                      <div key={label} className="flex items-center justify-between">
                        <span className="text-gray-600">{label}</span>
                        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${color}`}>{days} days</span>
                      </div>
                    ))}
                    <div className="border-t border-gray-100 pt-2 flex items-center justify-between font-semibold">
                      <span className="text-gray-700">Paid Total</span>
                      <span className="text-green-700 text-base font-bold">
                        {[cfg.annualLeaveDays, cfg.sickLeaveDays, cfg.bereavementLeaveDays, cfg.marriageLeaveDays, cfg.studyLeaveDays]
                          .reduce((a, v) => a + (parseInt(v)||0), 0)} days / year
                      </span>
                    </div>
                  </div>
                  <InfoBox color="green">
                    Maternity and paternity leave are listed separately and do not count toward the paid total above. Carry-over adds up to <strong>{cfg.carryOverLeave==='true' ? cfg.maxCarryOverDays : 0} days</strong> on top.
                  </InfoBox>
                </Card>

                {/* — Seniority-Based Accrual — */}
                <Card title="Seniority Leave Accrual" sub="Tiered entitlement based on tenure" grad="from-violet-600 to-purple-600">
                  <div className="divide-y divide-gray-50 mb-4">
                    <Tog label="Enable Seniority Accrual" desc="Different leave days based on tenure tier" k="seniorityAccrualEnabled" />
                  </div>
                  {cfg.seniorityAccrualEnabled === 'true' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2 mb-2">
                        {[
                          { label:'< 6 months', days: cfg.seniorityUnder6mDays, color:'bg-gray-100 text-gray-700', badge:'Probation' },
                          { label:'6m – 1 year', days: cfg.seniority6mTo1yDays, color:'bg-violet-100 text-violet-800', badge:'Junior' },
                          { label:'≥ 1 year',    days: cfg.annualLeaveDays,     color:'bg-green-100 text-green-800',  badge:'Standard' },
                        ].map(t => (
                          <div key={t.label} className={`rounded-xl p-3 text-center ${t.color}`}>
                            <p className="text-2xl font-primary font-bold">{t.days}</p>
                            <p className="text-[9px] font-tertiary uppercase tracking-wide mt-0.5">days / yr</p>
                            <p className="text-[10px] font-semibold mt-1">{t.label}</p>
                            <span className="text-[8px] opacity-60">{t.badge}</span>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Days for &lt; 6 Months Tenure</label>
                        <div className="flex items-center gap-2">
                          <input type="number" inputMode="numeric" min={0}
                            value={cfg.seniorityUnder6mDays}
                            onChange={e => sc('seniorityUnder6mDays', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('seniorityUnder6mDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder="0"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl">days</span>
                        </div>
                        <p className="text-[10px] text-gray-400">Set to 0 to give no leave during probation period.</p>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Days for 6 Months – 1 Year Tenure</label>
                        <div className="flex items-center gap-2">
                          <input type="number" inputMode="numeric" min={0}
                            value={cfg.seniority6mTo1yDays}
                            onChange={e => sc('seniority6mTo1yDays', e.target.value)}
                            onBlur={e => { const n = parseInt(e.target.value); sc('seniority6mTo1yDays', !isNaN(n) && n >= 0 ? String(n) : '0'); }}
                            onKeyDown={e => { if (e.key==='Enter') { e.preventDefault(); save(); } }}
                            placeholder="7"
                            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 hover:border-gray-300 transition-all"
                          />
                          <span className="shrink-0 text-xs text-gray-400 bg-gray-100 px-3 py-2.5 rounded-xl">days</span>
                        </div>
                        <p className="text-[10px] text-gray-400">After 1 year they receive the full {cfg.annualLeaveDays} annual leave days.</p>
                      </div>
                    </div>
                  )}
                  <InfoBox color="purple">
                    {cfg.seniorityAccrualEnabled === 'true'
                      ? `Probation (< 6m): ${cfg.seniorityUnder6mDays}d · Junior (6m–1yr): ${cfg.seniority6mTo1yDays}d · Standard (≥ 1yr): ${cfg.annualLeaveDays}d.`
                      : 'Seniority accrual is off — all employees receive the same annual leave regardless of tenure.'}
                  </InfoBox>
                </Card>

              </div>

              {/* ── Live Leave Balance Panel ──────────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-primary text-lg text-gray-800">Live Leave Balances</h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">Real-time cross-check — policy vs actual usage across all employees</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={liveBalYear}
                      onChange={e => { setLiveBalYear(Number(e.target.value)); fetchLiveBalances(Number(e.target.value)); }}
                      className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-accent bg-white text-gray-700"
                    >
                      {[2024,2025,2026,2027].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <button onClick={() => fetchLiveBalances(liveBalYear)} disabled={liveBalLoading}
                      className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-semibold px-4 py-2 rounded-xl hover:border-accent/40 hover:text-accent transition-colors disabled:opacity-50">
                      <FaSync className={`text-[10px] ${liveBalLoading ? 'animate-spin' : ''}`} />
                      {liveBalLoading ? 'Loading…' : 'Refresh'}
                    </button>
                    <Link to="/admin/hr-leaves"
                      className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-purple-700 transition-colors">
                      Leave Manager <FaArrowRight className="text-[10px]" />
                    </Link>
                  </div>
                </div>

                {!liveBalFetched ? (
                  <div className="p-10 text-center text-gray-400">
                    <FaUmbrellaBeach className="text-3xl mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Click Refresh to load live balances.</p>
                  </div>
                ) : liveBalances.length === 0 ? (
                  <div className="p-10 text-center text-gray-400">
                    <FaUmbrellaBeach className="text-3xl mx-auto mb-2 opacity-30" />
                    <p className="text-sm mb-1">No balance records for {liveBalYear}.</p>
                    <p className="text-xs">Go to Leave Manager → Balances → Init Balances to generate them.</p>
                  </div>
                ) : (
                  <>
                    {(() => {
                      const totalAlloc  = liveBalances.reduce((s, b) => s + parseFloat(b.allocated_days || '0'), 0);
                      const totalUsed   = liveBalances.reduce((s, b) => s + parseFloat(b.used_days      || '0'), 0);
                      const totalRemain = liveBalances.reduce((s, b) => s + parseFloat(b.remaining_days || '0'), 0);
                      const critical    = liveBalances.filter(b => parseFloat(b.remaining_days || '0') <= 2);
                      const pct = totalAlloc > 0 ? Math.round((totalUsed / totalAlloc) * 100) : 0;
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-5 py-4 border-b border-gray-50">
                          <div className="bg-gray-50 rounded-xl p-3">
                            <p className="font-primary text-2xl text-gray-800">{liveBalances.length}</p>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mt-0.5">Records</p>
                          </div>
                          <div className="bg-green-50 rounded-xl p-3">
                            <p className="font-primary text-2xl text-green-700">{totalRemain.toFixed(0)}d</p>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-green-500 mt-0.5">Days Remaining</p>
                          </div>
                          <div className="bg-orange-50 rounded-xl p-3">
                            <p className="font-primary text-xl text-orange-700">{totalUsed.toFixed(0)}<span className="text-sm font-normal text-orange-400"> / {totalAlloc.toFixed(0)}d  ({pct}%)</span></p>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-orange-400 mt-0.5">Used / Allocated</p>
                          </div>
                          <div className={`rounded-xl p-3 ${critical.length > 0 ? 'bg-red-50' : 'bg-emerald-50'}`}>
                            <p className={`font-primary text-2xl ${critical.length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{critical.length}</p>
                            <p className={`text-[10px] font-semibold uppercase tracking-wide mt-0.5 ${critical.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>≤ 2 days left</p>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="overflow-x-auto max-h-96">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-gray-50/95 backdrop-blur-sm z-10">
                          <tr className="border-b border-gray-100">
                            {['Employee','ID','Dept','Leave Type','Allocated','Used','Remaining','Status'].map(h => (
                              <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {liveBalances.map(b => {
                            const alloc   = parseFloat(b.allocated_days  || '0');
                            const used    = parseFloat(b.used_days        || '0');
                            const remain  = parseFloat(b.remaining_days   || '0');
                            const pct2    = alloc > 0 ? Math.min(100, Math.round((used / alloc) * 100)) : 0;
                            const isCrit  = remain <= 2;
                            const barClr  = pct2 >= 90 ? 'bg-red-400' : pct2 >= 65 ? 'bg-orange-400' : 'bg-emerald-400';
                            return (
                              <tr key={b.id} className={`border-t border-gray-50 hover:bg-gray-50/50 transition-colors ${isCrit ? 'bg-red-50/40' : ''}`}>
                                <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-accent/15 text-accent text-[10px] flex items-center justify-center font-bold shrink-0">
                                      {b.employee_name?.charAt(0) ?? '?'}
                                    </div>
                                    <span className="text-sm">{b.employee_name}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 text-xs text-gray-400 font-mono">{b.employee_id_no}</td>
                                <td className="px-4 py-2.5 text-xs text-gray-500">{b.department}</td>
                                <td className="px-4 py-2.5 text-xs">{b.leave_type_name}</td>
                                <td className="px-4 py-2.5 text-xs font-medium text-center">{alloc}d</td>
                                <td className="px-4 py-2.5 text-xs text-center">{used}d</td>
                                <td className="px-4 py-2.5 min-w-[110px]">
                                  <div className="flex items-baseline gap-1 mb-0.5">
                                    <span className={`font-semibold text-sm ${isCrit ? 'text-red-500' : 'text-gray-800'}`}>{remain}d</span>
                                    <span className="text-[10px] text-gray-400">/ {alloc}d</span>
                                  </div>
                                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${barClr}`} style={{ width:`${pct2}%` }} />
                                  </div>
                                </td>
                                <td className="px-4 py-2.5">
                                  {isCrit ? (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-red-100 text-red-600">⚠ Low</span>
                                  ) : used === 0 ? (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-gray-100 text-gray-500">Unused</span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">✓ OK</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

            </div>
          )}

          {/* ═══ TRAINING & DEVELOPMENT ═════════════════════════════════════ */}
          {tab==='training' && (
            <div className="space-y-6">
              <h2 className="font-primary text-2xl text-gray-900">Training &amp; Development</h2>
              <div className="grid lg:grid-cols-3 gap-5">
                <Link to="/admin/hr-training"
                  className="group bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl p-6 text-white hover:shadow-xl hover:-translate-y-0.5 transition-all">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-white/30 transition-colors">
                    <FaGraduationCap className="text-xl" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Training Programs</h3>
                  <p className="text-sm text-white/70 leading-relaxed">Create programs, assign departments, enroll employees, track completion and certificates.</p>
                  <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-white/80 group-hover:text-white">
                    Open Manager <FaArrowRight className="text-[10px]" />
                  </div>
                </Link>
                <Link to="/admin/hr-performance"
                  className="group bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl p-6 text-white hover:shadow-xl hover:-translate-y-0.5 transition-all">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-white/30 transition-colors">
                    <FaStar className="text-xl" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Performance Reviews</h3>
                  <p className="text-sm text-white/70 leading-relaxed">Rate employees across 5 dimensions: performance, communication, teamwork, attendance, and technical skills.</p>
                  <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-white/80 group-hover:text-white">
                    Open Reviews <FaArrowRight className="text-[10px]" />
                  </div>
                </Link>
                <Link to="/admin/hr-onboarding"
                  className="group bg-gradient-to-br from-pink-500 to-rose-600 rounded-2xl p-6 text-white hover:shadow-xl hover:-translate-y-0.5 transition-all">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-white/30 transition-colors">
                    <FaUserCheck className="text-xl" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Employee Onboarding</h3>
                  <p className="text-sm text-white/70 leading-relaxed">Define task templates by category, assign buddy, track progress from day 1 to full integration.</p>
                  <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-white/80 group-hover:text-white">
                    Open Onboarding <FaArrowRight className="text-[10px]" />
                  </div>
                </Link>
              </div>
              <div className="grid lg:grid-cols-2 gap-5">
                <Card title="Onboarding Task Categories" sub="Pre-built category types" grad="from-pink-500 to-rose-500">
                  <div className="space-y-2">
                    {[
                      { cat:'Documentation', desc:'Contracts, ID copies, tax forms', color:'bg-blue-50 border-blue-100 text-blue-700'    },
                      { cat:'Training',      desc:'Role briefing, safety, standards',color:'bg-indigo-50 border-indigo-100 text-indigo-700'},
                      { cat:'Equipment',     desc:'Laptop, uniform, access card',   color:'bg-orange-50 border-orange-100 text-orange-700'},
                      { cat:'System Access', desc:'Email, portal, fingerprint',     color:'bg-green-50 border-green-100 text-green-700'  },
                      { cat:'Introduction',  desc:'Team tour, buddy assignment',    color:'bg-purple-50 border-purple-100 text-purple-700'},
                    ].map(({ cat, desc, color }) => (
                      <div key={cat} className={`flex items-start gap-3 border rounded-xl px-4 py-3 ${color}`}>
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide">{cat}</p>
                          <p className="text-xs opacity-70 mt-0.5">{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card title="Analytics &amp; Reporting" sub="Data-driven HR management" grad="from-teal-600 to-cyan-600">
                  <p className="text-sm text-gray-600 mb-5 leading-relaxed">
                    The analytics dashboard aggregates data across all HR modules — attendance rates, overtime trends, leave utilisation, training completion, and department KPIs.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label:'HR Analytics', to:'/admin/hr-analytics', icon:FaChartBar  },
                      { label:'HR Reports',   to:'/admin/hr-reports',   icon:FaFileAlt   },
                      { label:'Documents',    to:'/admin/hr-documents', icon:FaShieldAlt },
                      { label:'HR Access',    to:'/admin/hr-access',    icon:FaWrench    },
                    ].map(({ label, to, icon:Icon }) => (
                      <Link key={to} to={to}
                        className="flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-xl px-4 py-3 text-teal-700 hover:bg-teal-100 transition-colors group">
                        <Icon className="text-teal-500 shrink-0" />
                        <span className="text-sm font-medium truncate">{label}</span>
                        <FaArrowRight className="ml-auto text-[10px] text-teal-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                      </Link>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ════ STICKY BOTTOM BAR ════════════════════════════════════════════ */}
      <div className="fixed bottom-0 left-0 lg:left-64 right-0 z-50 pointer-events-none">
        <div className="pointer-events-auto">
          <div className={`border-t transition-all duration-300 backdrop-blur-sm ${saved?'bg-green-50/95 border-green-200':'bg-white/95 border-gray-200'}`}
            style={{ boxShadow:'0 -8px 32px rgba(0,0,0,0.08)' }}>
            <div className="max-w-screen-2xl mx-auto flex items-center justify-between gap-4 px-6 lg:px-8 py-3">
              {/* breadcrumb */}
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${saved?'bg-green-100':'bg-gray-100'}`}>
                  {saved ? <FaCheck className="text-green-600 text-xs" /> : <FaSave className="text-gray-400 text-xs" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                    <span className={`${curAc.label} font-bold`}>{activeGroup?.label ?? 'Organization'}</span>
                    <span className="text-gray-300 text-[10px]">/</span>
                    <span className="text-gray-600 truncate">{(activeGroup??NAV_GROUPS[0]).items.find(i=>i.id===tab)?.label}</span>
                  </div>
                  <p className={`text-[10px] mt-0.5 ${saved?'text-green-600':'text-gray-400'}`}>
                    {saved?'All changes saved successfully':'Changes not saved yet'}
                  </p>
                </div>
              </div>
              {/* prev/next dots */}
              <div className="hidden sm:flex items-center gap-1 bg-gray-100 rounded-xl p-1">
                <button disabled={!prevTab} onClick={() => prevTab && setTab(prevTab.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold text-gray-500 hover:bg-white hover:text-gray-800 hover:shadow-sm disabled:opacity-30 transition-all">
                  &#9664; Prev
                </button>
                <div className="flex items-center gap-0.5 px-2">
                  {allTabs.map(t => (
                    <button key={t.id} onClick={() => setTab(t.id)}
                      className={`h-1.5 rounded-full transition-all ${t.id===tab?`w-4 ${curAc.dot}`:'w-1.5 bg-gray-300 hover:bg-gray-400'}`} />
                  ))}
                </div>
                <button disabled={!nextTab} onClick={() => nextTab && setTab(nextTab.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold text-gray-500 hover:bg-white hover:text-gray-800 hover:shadow-sm disabled:opacity-30 transition-all">
                  Next &#9654;
                </button>
              </div>
              {/* actions */}
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={loadEnt} disabled={eLoad}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-tertiary uppercase tracking-[2px] text-gray-500 hover:text-accent hover:border-accent/40 transition-all disabled:opacity-40">
                  <FaSync className={`text-[10px] ${eLoad?'animate-spin':''}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
                <button onClick={save} disabled={saving}
                  className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[2px] text-white shadow-lg transition-all disabled:opacity-60 ${saved?'bg-green-500 shadow-green-200':'bg-accent hover:bg-accent/90 shadow-accent/25'}`}>
                  {saving?<FaSync className="animate-spin text-[10px]"/>:saved?<FaCheck className="text-[10px]"/>:<FaSave className="text-[10px]"/>}
                  {saving?'Saving...':saved?'Saved!':'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
