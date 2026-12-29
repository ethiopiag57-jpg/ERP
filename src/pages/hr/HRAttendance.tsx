import { useState, useMemo, useEffect, useCallback } from 'react';
import React from 'react';
import { Link } from 'react-router-dom';
import { useHR } from '../../context/HRContext';
import TimePicker12 from '../../components/TimePicker12';
import {
  FaEdit, FaSearch, FaPlus, FaCheck, FaTimes, FaDownload,
  FaClock, FaCalendarAlt, FaFilter, FaUserCheck, FaUserTimes,
  FaRegClock, FaBolt, FaChevronDown, FaTrash, FaSyncAlt,
  FaExclamationTriangle, FaInfoCircle, FaSave,
  FaThLarge, FaList, FaChevronLeft, FaChevronRight,
  FaUsers, FaAdjust, FaShieldAlt, FaWrench, FaCalendarCheck, FaLayerGroup,
  FaMagic,
} from 'react-icons/fa';
import { autoRecordExemptAttendance } from '../../api';
import type { AttendanceRecord } from '../../types/hr';

// ── HR Policy Config (loaded from /api/v1/hr/configuration/) ─────────────────
interface HRConfig {
  lateGracePeriod:        number;
  lateDeductionPerMinute: number;
  lateDeductionStart:     number;
  lateWarningThreshold:   number;
  lateSuspensionThreshold:number;
  absenceDeductionPerDay: number;
  unpaidLeaveDeduction:   number;
  absenceWarningThreshold:number;
  absenceSuspensionThreshold: number;
  overtimeEnabled:        boolean;
  overtimeMinMinutes:     number;
  overtimeRate:           number;
  weekendOvertimeRate:    number;
  holidayOvertimeRate:    number;
  standardWorkHours:      number;
  standardWorkDays:       number;
  checkInTolerance:       number;
  earlyLeaveGracePeriod:  number;
  earlyLeaveDeduction:    number;
  // ── Split session rules ──────────────────────────────────────────────────
  splitSessionEnabled:            boolean;
  splitSessionMissedRule:         'half_day' | 'full_absent' | 'deduction_only';
  splitSessionMissedDeduction:    number;   // ETB per missed session
  splitSessionGraceMinutes:       number;   // lunch return grace
  splitSessionLunchMaxMinutes:    number;   // max lunch duration
  splitSessionLunchOverDeduction: number;   // ETB/min over max lunch
}

const DEFAULT_CONFIG: HRConfig = {
  lateGracePeriod: 15, lateDeductionPerMinute: 5, lateDeductionStart: 16,
  lateWarningThreshold: 3, lateSuspensionThreshold: 5,
  absenceDeductionPerDay: 200, unpaidLeaveDeduction: 100,
  absenceWarningThreshold: 2, absenceSuspensionThreshold: 3,
  overtimeEnabled: true, overtimeMinMinutes: 30, overtimeRate: 150,
  weekendOvertimeRate: 200, holidayOvertimeRate: 250,
  standardWorkHours: 8, standardWorkDays: 6,
  checkInTolerance: 5, earlyLeaveGracePeriod: 10, earlyLeaveDeduction: 50,
  // Split session defaults
  splitSessionEnabled: true,
  splitSessionMissedRule: 'half_day',
  splitSessionMissedDeduction: 50,
  splitSessionGraceMinutes: 10,
  splitSessionLunchMaxMinutes: 90,
  splitSessionLunchOverDeduction: 20,
};

// ── Status colours ────────────────────────────────────────────────────────────
const STATUS_COLOR: Record<string, string> = {
  present:  'bg-emerald-100 text-emerald-700',
  late:     'bg-orange-100 text-orange-700',
  absent:   'bg-red-100 text-red-600',
  on_leave: 'bg-purple-100 text-purple-700',
  half_day: 'bg-yellow-100 text-yellow-700',
};

// ── Time helpers ──────────────────────────────────────────────────────────────
/** Convert "HH:MM" or "HH:MM:SS" 24-hr → "H:MM AM/PM" */
function fmt12(t: string | null | undefined): string {
  if (!t) return '—';
  const [hRaw, mRaw] = t.split(':').map(Number);
  if (isNaN(hRaw)) return t;
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12    = hRaw % 12 || 12;
  return `${h12}:${String(isNaN(mRaw) ? 0 : mRaw).padStart(2, '0')} ${period}`;
}

function toMinutes(t: string | null | undefined): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

/** Shift scheduled hours = (end − start − break) using shift definition */
function shiftHours(startTime: string, endTime: string, breakMinutes = 0): number {
  const s = toMinutes(startTime);
  const e = toMinutes(endTime);
  if (s === null || e === null) return 0;
  // Handle overnight shifts (e.g. 22:00 – 06:00)
  const rawMins = e < s ? (e + 1440 - s) : (e - s);
  const netMins = Math.max(0, rawMins - breakMinutes);
  return Math.round((netMins / 60) * 100) / 100;
}

/**
 * Working hours earned based on status + shift:
 *  - present / late   → full shift hours (shift start→end − break)
 *  - half_day         → half shift hours
 *  - absent / on_leave→ 0
 *  Falls back to actual check-in/check-out when no shift is assigned.
 */
function calcWorkingHours(
  status: AttendanceRecord['status'],
  shift: { startTime: string; endTime: string; breakMinutes?: number } | undefined,
  checkIn: string | null,
  checkOut: string | null,
): number {
  if (status === 'absent' || status === 'on_leave') return 0;
  if (shift) {
    const full = shiftHours(shift.startTime, shift.endTime, shift.breakMinutes ?? 0);
    return status === 'half_day' ? Math.round((full / 2) * 100) / 100 : full;
  }
  // Fallback: actual punch times
  if (!checkIn || !checkOut) return 0;
  const ci = toMinutes(checkIn)!;
  const co = toMinutes(checkOut)!;
  const diff = co < ci ? (co + 1440 - ci) : (co - ci);
  return status === 'half_day'
    ? Math.round((diff / 60 / 2) * 100) / 100
    : Math.round((diff / 60) * 100) / 100;
}

/**
 * Overtime = actual check-out − shift end.
 * Only positive if employee stayed PAST the scheduled shift end.
 */
function calcOvertime(
  checkOut: string | null,
  shift: { endTime: string } | undefined,
): number {
  if (!checkOut || !shift) return 0;
  const co = toMinutes(checkOut);
  const se = toMinutes(shift.endTime);
  if (co === null || se === null) return 0;
  // Handle overnight: if shift ends at e.g. 06:00 and checkout is 06:30
  // We need to account for the day boundary
  let diff = co - se;
  if (diff < -720) diff += 1440;   // crossed midnight, adjust
  if (diff > 720)  diff -= 1440;
  return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
}

/** Late minutes = check-in minus shift start (clamped to 0) */
function calcLateMinutes(checkIn: string | null, shiftStart: string): number {
  const ci = toMinutes(checkIn);
  const ss = toMinutes(shiftStart);
  if (ci === null || ss === null) return 0;
  return Math.max(0, ci - ss);
}

/** Label shown next to check-in time */
function shiftDiffLabel(checkIn: string | null, shiftStart: string): { label: string; cls: string } | null {
  const ci = toMinutes(checkIn);
  const ss = toMinutes(shiftStart);
  if (ci === null || ss === null) return null;
  const diff = ci - ss;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const str = h > 0 ? `${h}h ${m}m` : `${m}m`;
  if (diff > 2)  return { label: `+${str} late`,  cls: 'text-red-500'     };
  if (diff < -2) return { label: `−${str} early`, cls: 'text-emerald-600' };
  return { label: 'on time', cls: 'text-gray-400' };
}

// ── Date range helpers ────────────────────────────────────────────────────────
function todayStr() { return new Date().toISOString().split('T')[0]; }
function weekRange(): [string, string] {
  const d = new Date();
  const day = d.getDay();
  const mon = new Date(d); mon.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  return [mon.toISOString().split('T')[0], sun.toISOString().split('T')[0]];
}
function monthRange(): [string, string] {
  const d = new Date();
  const first = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  const last  = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  return [first, last];
}
function currentMonth() { return new Date().toISOString().slice(0, 7); }

type DateMode    = 'today' | 'week' | 'month' | 'custom';
type StatusFilter = 'all' | 'present' | 'late' | 'absent' | 'on_leave' | 'half_day';
type ViewMode    = 'table' | 'calendar' | 'profile';

// ── Inline edit form shape ────────────────────────────────────────────────────
interface EditForm {
  checkIn:  string;
  lunchOut: string;   // Session 1 check-out / lunch start
  lunchIn:  string;   // Session 2 check-in / lunch end
  checkOut: string;
  status:   AttendanceRecord['status'];
  note:     string;
}

// ── Manual entry form shape ───────────────────────────────────────────────────
interface ManualForm {
  employeeId: number;
  date:       string;
  checkIn:    string;
  lunchOut:   string;
  lunchIn:    string;
  checkOut:   string;
  status:     AttendanceRecord['status'];
  source:     AttendanceRecord['source'];
  note:       string;
}

export default function HRAttendance() {
  const {
    attendance, employees, departments, assignments, shifts,
    holidays, weekendDays,
    editAttendance, addManualAttendance, deleteAttendance, loadAttendance,
  } = useHR();

  // ── HR Policy Config ──────────────────────────────────────────────────────
  const [hrConfig, setHrConfig] = useState<HRConfig>(DEFAULT_CONFIG);
  const [configVisible, setConfigVisible] = useState(false);

  useEffect(() => {
    const tok = localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
    fetch('/api/v1/hr/configuration/', {
      headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
    })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) return;
        setHrConfig({
          lateGracePeriod:         Number(d.late_grace_period         ?? DEFAULT_CONFIG.lateGracePeriod),
          lateDeductionPerMinute:  Number(d.late_deduction_per_minute  ?? DEFAULT_CONFIG.lateDeductionPerMinute),
          lateDeductionStart:      Number(d.late_deduction_start       ?? DEFAULT_CONFIG.lateDeductionStart),
          lateWarningThreshold:    Number(d.late_warning_threshold     ?? DEFAULT_CONFIG.lateWarningThreshold),
          lateSuspensionThreshold: Number(d.late_suspension_threshold  ?? DEFAULT_CONFIG.lateSuspensionThreshold),
          absenceDeductionPerDay:  Number(d.absence_deduction_per_day  ?? DEFAULT_CONFIG.absenceDeductionPerDay),
          unpaidLeaveDeduction:    Number(d.unpaid_leave_deduction     ?? DEFAULT_CONFIG.unpaidLeaveDeduction),
          absenceWarningThreshold: Number(d.absence_warning_threshold  ?? DEFAULT_CONFIG.absenceWarningThreshold),
          absenceSuspensionThreshold: Number(d.absence_suspension_threshold ?? DEFAULT_CONFIG.absenceSuspensionThreshold),
          overtimeEnabled:         Boolean(d.overtime_enabled          ?? DEFAULT_CONFIG.overtimeEnabled),
          overtimeMinMinutes:      Number(d.overtime_min_minutes       ?? DEFAULT_CONFIG.overtimeMinMinutes),
          overtimeRate:            Number(d.overtime_rate              ?? DEFAULT_CONFIG.overtimeRate),
          weekendOvertimeRate:     Number(d.weekend_overtime_rate      ?? DEFAULT_CONFIG.weekendOvertimeRate),
          holidayOvertimeRate:     Number(d.holiday_overtime_rate      ?? DEFAULT_CONFIG.holidayOvertimeRate),
          standardWorkHours:       Number(d.standard_work_hours        ?? DEFAULT_CONFIG.standardWorkHours),
          standardWorkDays:        Number(d.standard_work_days         ?? DEFAULT_CONFIG.standardWorkDays),
          checkInTolerance:        Number(d.check_in_tolerance         ?? DEFAULT_CONFIG.checkInTolerance),
          earlyLeaveGracePeriod:   Number(d.early_leave_grace_period   ?? DEFAULT_CONFIG.earlyLeaveGracePeriod),
          earlyLeaveDeduction:     Number(d.early_leave_deduction      ?? DEFAULT_CONFIG.earlyLeaveDeduction),
          // Split session rules
          splitSessionEnabled:            Boolean(d.split_session_enabled             ?? DEFAULT_CONFIG.splitSessionEnabled),
          splitSessionMissedRule:         (d.split_session_missed_rule               ?? DEFAULT_CONFIG.splitSessionMissedRule) as HRConfig['splitSessionMissedRule'],
          splitSessionMissedDeduction:    Number(d.split_session_missed_deduction     ?? DEFAULT_CONFIG.splitSessionMissedDeduction),
          splitSessionGraceMinutes:       Number(d.split_session_grace_minutes        ?? DEFAULT_CONFIG.splitSessionGraceMinutes),
          splitSessionLunchMaxMinutes:    Number(d.split_session_lunch_max_minutes    ?? DEFAULT_CONFIG.splitSessionLunchMaxMinutes),
          splitSessionLunchOverDeduction: Number(d.split_session_lunch_over_deduction ?? DEFAULT_CONFIG.splitSessionLunchOverDeduction),
        });
      })
      .catch(() => {/* use defaults */});
  }, []);

  // ── Policy helpers ────────────────────────────────────────────────────────
  /** Chargeable late minutes after grace/deduction-start period */
  const chargeableLate = (lateMin: number) =>
    Math.max(0, lateMin - hrConfig.lateGracePeriod);
  /** ETB deduction for a late record */
  const lateDeduction = (lateMin: number) =>
    chargeableLate(lateMin) > 0
      ? chargeableLate(lateMin) * hrConfig.lateDeductionPerMinute
      : 0;
  /** Whether OT qualifies under current policy */
  const otQualifies = (otHrs: number) =>
    hrConfig.overtimeEnabled && (otHrs * 60) >= hrConfig.overtimeMinMinutes;

  /**
   * Deduction for a missed split session.
   * - half_day       → half the absence deduction (half day pay lost)
   * - full_absent    → full absence deduction
   * - deduction_only → fixed ETB per missed session
   */
  const splitSessionDeduction = (): number => {
    if (!hrConfig.splitSessionEnabled) return 0;
    switch (hrConfig.splitSessionMissedRule) {
      case 'half_day':       return hrConfig.absenceDeductionPerDay / 2;
      case 'full_absent':    return hrConfig.absenceDeductionPerDay;
      case 'deduction_only': return hrConfig.splitSessionMissedDeduction;
      default:               return 0;
    }
  };

  /**
   * Lunch over-duration deduction.
   * Returns ETB to deduct if lunch time exceeded the configured maximum.
   */
  const lunchOverDeduction = (lunchOutStr: string | null, lunchInStr: string | null): number => {
    if (!hrConfig.splitSessionEnabled || !lunchOutStr || !lunchInStr) return 0;
    const lo = toMinutes(lunchOutStr);
    const li = toMinutes(lunchInStr);
    if (lo === null || li === null) return 0;
    let actual = li - lo;
    if (actual < 0) actual += 1440; // overnight
    const over = actual - hrConfig.splitSessionLunchMaxMinutes;
    if (over <= hrConfig.splitSessionGraceMinutes) return 0; // within grace
    const chargeableMin = Math.max(0, over - hrConfig.splitSessionGraceMinutes);
    return chargeableMin * hrConfig.splitSessionLunchOverDeduction;
  };

  // ── Day-type helper ───────────────────────────────────────────────────────
  type DayType = 'workday' | 'weekend' | 'holiday' | 'break';

  /**
   * Returns the type of a given date string (YYYY-MM-DD):
   *  - 'weekend'  — day-of-week is in weekendDays (0=Sun, 1=Mon… default [0])
   *  - 'holiday'  — date matches an active public holiday (recurring checks MM-DD)
   *  - 'workday'  — normal working day
   * 'break' reserved for future use (e.g. company shutdown periods)
   */
  const getDayType = (dateStr: string): { type: DayType; name?: string } => {
    const d   = new Date(dateStr + 'T12:00:00');
    const dow = d.getDay(); // 0=Sun, 1=Mon … 6=Sat

    // Weekend check
    if (weekendDays.includes(dow)) {
      const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
      return { type: 'weekend', name: dayNames[dow] };
    }

    // Holiday check — supports both exact dates and recurring (MM-DD match)
    const mmdd = dateStr.slice(5); // MM-DD
    const yyyy = dateStr.slice(0, 4);
    for (const h of holidays) {
      if (!h.is_active) continue;
      if (h.recurring) {
        if (h.date.slice(5) === mmdd) return { type: 'holiday', name: h.name };
      } else {
        // Replace year in stored date for exact match
        const hDate = h.date.slice(0, 4) === '2000' ? `${yyyy}-${h.date.slice(5)}` : h.date;
        if (hDate === dateStr) return { type: 'holiday', name: h.name };
      }
    }

    return { type: 'workday' };
  };

  /** True if the given date is a working day (not weekend/holiday) */
  const isWorkingDay = (dateStr: string) => getDayType(dateStr).type === 'workday';

  // ── Filter state ──────────────────────────────────────────────────────────
  const [dateMode,   setDateMode]   = useState<DateMode>('today');
  const [customFrom, setCustomFrom] = useState(todayStr());
  const [customTo,   setCustomTo]   = useState(todayStr());
  const [search,     setSearch]     = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFlt,  setStatusFlt]  = useState<StatusFilter>('all');
  const [loading,    setLoading]    = useState(false);

  // ── Edit state ────────────────────────────────────────────────────────────
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm,  setEditForm]  = useState<EditForm>({ checkIn:'', lunchOut:'', lunchIn:'', checkOut:'', status:'present', note:'' });

  // ── Manual entry state ────────────────────────────────────────────────────
  const [showManual, setShowManual] = useState(false);

  // ── Auto-Record Exempt Shifts state ──────────────────────────────────────
  const [autoRecording,   setAutoRecording]   = useState(false);
  const [autoRecordResult, setAutoRecordResult] = useState<{
    created: number; skipped: number; message?: string;
  } | null>(null);
  const [manual, setManual] = useState<ManualForm>({
    employeeId: 0, date: todayStr(), checkIn: '08:00', lunchOut: '12:00', lunchIn: '13:00', checkOut: '17:00',
    status: 'present', source: 'manual', note: '',
  });
  const [manualError, setManualError] = useState('');

  // ── Delete confirm ────────────────────────────────────────────────────────
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  // ── View mode: table or calendar ──────────────────────────────────────────
  const [viewMode,      setViewMode]      = useState<ViewMode>('table');
  const [calMonth,      setCalMonth]      = useState<string>(currentMonth());   // YYYY-MM
  const [calDayDetail,  setCalDayDetail]  = useState<string | null>(null);      // selected date
  const [profileMonth,  setProfileMonth]  = useState<string>(currentMonth());   // YYYY-MM for profile view
  const [profileEmpId,  setProfileEmpId]  = useState<number | null>(null);      // selected employee in profile

  // ── Computed date range ───────────────────────────────────────────────────
  const [rangeFrom, rangeTo] = useMemo<[string, string]>(() => {
    if (dateMode === 'today')  return [todayStr(), todayStr()];
    if (dateMode === 'week')   return weekRange();
    if (dateMode === 'month')  return monthRange();
    return [customFrom, customTo];
  }, [dateMode, customFrom, customTo]);

  // ── Load from API when date mode changes ──────────────────────────────────
  useEffect(() => {
    setLoading(true);
    const run = async () => {
      if (dateMode === 'today') {
        await loadAttendance({ date: todayStr() });
      } else if (dateMode === 'month') {
        await loadAttendance({ month: currentMonth() });
      } else if (dateMode === 'week') {
        await loadAttendance({ month: rangeFrom.slice(0, 7) });
      } else {
        // custom — load by month of start date
        await loadAttendance({ month: customFrom.slice(0, 7) });
      }
      setLoading(false);
    };
    run();
  }, [dateMode, customFrom]); // eslint-disable-line

  // ── Shift map — available for ALL dates (not just today) ────────────────
  // Shift map keyed by "employeeId:date" so week/month modes get the correct
  // shift per day (handles rotational/variable schedules)
  const shiftMap = useMemo(() => {
    const map = new Map<string, { shiftName: string; startTime: string; endTime: string; color: string; breakMinutes: number; splitSession: boolean; lunchStart: string; lunchEnd: string }>();
    assignments.forEach(a => {
      if (a.date < rangeFrom || a.date > rangeTo) return;
      const shift = shifts.find(s => s.id === a.shiftId);
      if (shift) {
        map.set(`${a.employeeId}:${a.date}`, {
          shiftName: shift.name, startTime: shift.startTime,
          endTime: shift.endTime, color: shift.color,
          breakMinutes: shift.breakMinutes ?? 0,
          splitSession: shift.splitSession ?? false,
          lunchStart:   shift.lunchStart  ?? '12:00',
          lunchEnd:     shift.lunchEnd    ?? '13:00',
        });
      }
    });
    return map;
  }, [assignments, shifts, rangeFrom, rangeTo]);

  // ── Unique department names from attendance ───────────────────────────────
  const allDepts = useMemo(() =>
    [...new Set([
      ...attendance.map(a => a.department),
      ...departments.map(d => d.name),
    ])].filter(Boolean).sort()
  , [attendance, departments]);

  // ── Filtered records ──────────────────────────────────────────────────────
  const filtered = useMemo(() =>
    attendance.filter(a => {
      if (a.date < rangeFrom || a.date > rangeTo)        return false;
      if (deptFilter && a.department !== deptFilter)     return false;
      if (statusFlt !== 'all' && a.status !== statusFlt) return false;
      if (search && !a.employeeName.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date) || a.employeeName.localeCompare(b.employeeName))
  , [attendance, rangeFrom, rangeTo, deptFilter, statusFlt, search]);

  // ── Set of employee IDs who have an exempt-from-sign shift today ─────────
  // These employees are NEVER shown as absent — their attendance is auto-recorded.
  const exemptEmpIdsToday = useMemo(() => {
    const today = todayStr();
    const ids = new Set<number>();
    assignments.forEach(a => {
      if (a.date !== today) return;
      const shift = shifts.find(s => s.id === a.shiftId);
      if (shift?.exemptFromSign) ids.add(a.employeeId);
    });
    return ids;
  }, [assignments, shifts]);

  // ── Active employees with NO record today ─────────────────────────────────
  const missingEmployees = useMemo(() => {
    if (dateMode !== 'today') return [];
    const presentIds = new Set(filtered.map(a => a.employeeId));
    return employees
      .filter(e =>
        e.status === 'active' &&
        !presentIds.has(e.id) &&
        !exemptEmpIdsToday.has(e.id) &&   // ← exclude exempt-shift employees
        (!deptFilter || e.departmentName === deptFilter) &&
        (statusFlt === 'all' || statusFlt === 'absent') &&
        (!search || e.name.toLowerCase().includes(search.toLowerCase()))
      );
  }, [employees, filtered, exemptEmpIdsToday, deptFilter, statusFlt, search, dateMode]);

  // ── Summary counts ────────────────────────────────────────────────────────
  const counts = useMemo(() => {
    let scheduledHours = 0;
    let workedHours    = 0;
    let overtimeHours  = 0;
    let lostHours      = 0;   // absent deduction

    filtered.forEach(a => {
      const shift = shiftMap.get(`${a.employeeId}:${a.date}`);
      const scheduled = shift ? shiftHours(shift.startTime, shift.endTime, shift.breakMinutes) : 0;
      scheduledHours += scheduled;

      const worked = calcWorkingHours(a.status, shift, a.checkIn, a.checkOut);
      workedHours += worked;

      if (a.status === 'absent') lostHours += scheduled;

      const ot = calcOvertime(a.checkOut, shift);
      overtimeHours += ot;
    });

    // Missing employees holiday payment policy:
    // 1. Holiday + No Shift = Get standard day pay (e.g., 8h base holiday pay)
    // 2. Holiday + Has Shift = Get standard day pay + shift hours at holiday OT rate (e.g., 8h + 8h @ 2.5x)
    // 3. Working day + No Shift = No obligation, no pay, no deduction
    // 4. Working day + Has Shift + Missing = Absence deduction applies
    missingEmployees.forEach(emp => {
      const td    = todayStr();
      const shift = shiftMap.get(`${emp.id}:${td}`);
      
      if (!isWorkingDay(td)) {
        // Holiday or weekend → EVERYONE gets base holiday pay (standard work hours)
        const baseHolidayHours = hrConfig.standardWorkHours;  // e.g., 8 hours
        scheduledHours += baseHolidayHours;
        workedHours    += baseHolidayHours;  // Base holiday pay
        
        if (shift) {
          // If they have a shift on holiday → ALSO get OT pay for working the holiday
          const shiftScheduled = shiftHours(shift.startTime, shift.endTime, shift.breakMinutes);
          const holidayOT = shiftScheduled * (hrConfig.holidayOvertimeRate / 100);  // e.g., 8h * 2.5 = 20h equivalent
          overtimeHours += holidayOT;  // Holiday premium pay
        }
        return;
      }
      
      if (!shift) return;  // Working day + no shift → skip entirely
      
      // Working day with shift but missing → deduction applies
      const scheduled = shiftHours(shift.startTime, shift.endTime, shift.breakMinutes);
      scheduledHours += scheduled;
      lostHours      += scheduled;
    });

    return {
      present:        filtered.filter(a => a.status === 'present').length,
      late:           filtered.filter(a => a.status === 'late').length,
      absent:         filtered.filter(a => a.status === 'absent').length
                    + (dateMode === 'today'
                        ? missingEmployees.filter(emp => {
                            if (!isWorkingDay(todayStr())) return false;
                            return !!shiftMap.get(`${emp.id}:${todayStr()}`); // only if has shift
                          }).length
                        : 0),
      on_leave:       filtered.filter(a => a.status === 'on_leave').length,
      half_day:       filtered.filter(a => a.status === 'half_day').length,
      scheduledHours,
      workedHours,
      overtimeHours,
      lostHours,
    };
  }, [filtered, missingEmployees, shiftMap]);

  // Only count missing employees who actually have a shift today on a working day
  const missingWithShift = missingEmployees.filter(emp =>
    isWorkingDay(todayStr()) && !!shiftMap.get(`${emp.id}:${todayStr()}`)
  );
  const totalRecords = filtered.length + (dateMode === 'today' ? missingWithShift.length : 0);

  // ── CSV export ────────────────────────────────────────────────────────────
  const exportCSV = useCallback(() => {
    const rows = [
      ['Employee', 'Department', 'Date', 'S1 Check-In', 'Lunch Out', 'Lunch In', 'S2 Check-Out', 'Hours', 'Late (min)', 'Overtime (h)', 'Status', 'Source', 'Note'],
      ...filtered.map(a => [
        a.employeeName, a.department, a.date,
        a.checkIn ?? '', a.lunchOut ?? '', a.lunchIn ?? '', a.checkOut ?? '',
        a.workingHours, a.lateMinutes, a.overtime.toFixed(2),
        a.status, a.source, a.note,
      ]),
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    el.download = `attendance-${rangeFrom}-to-${rangeTo}.csv`;
    el.click();
  }, [filtered, rangeFrom, rangeTo]);

  // ── Start editing a record ────────────────────────────────────────────────
  const startEdit = useCallback((a: AttendanceRecord) => {
    setEditingId(a.id);
    setEditForm({
      checkIn:  a.checkIn  ?? '',
      lunchOut: a.lunchOut ?? '',
      lunchIn:  a.lunchIn  ?? '',
      checkOut: a.checkOut ?? '',
      status:   a.status,
      note:     a.note,
    });
  }, []);

  // ── Save inline edit (shift-based hours) ─────────────────────────────────
  const saveEdit = useCallback((a: AttendanceRecord) => {
    const noTime = editForm.status === 'absent' || editForm.status === 'on_leave';
    const ci  = noTime ? null : (editForm.checkIn  || null);
    const co  = noTime ? null : (editForm.checkOut || null);
    const lo  = noTime ? null : (editForm.lunchOut || null);
    const li  = noTime ? null : (editForm.lunchIn  || null);
    const shift = shiftMap.get(`${a.employeeId}:${a.date}`);
    const hrs  = calcWorkingHours(editForm.status, shift, ci, co);
    const late = ci && shift ? calcLateMinutes(ci, shift.startTime) : 0;
    const ot   = calcOvertime(co, shift);
    editAttendance(a.id, {
      checkIn: ci, checkOut: co,
      ...(lo !== undefined ? { lunchOut: lo } : {}),
      ...(li !== undefined ? { lunchIn:  li } : {}),
      workingHours: hrs, lateMinutes: late, overtime: ot,
      status: editForm.status, note: editForm.note,
    } as Partial<AttendanceRecord>);
    setEditingId(null);
  }, [editForm, shiftMap, editAttendance]);

  // ── Submit manual entry (shift-based hours) ─────────────────────────────
  const submitManual = useCallback(() => {
    setManualError('');
    if (!manual.employeeId) { setManualError('Please select an employee.'); return; }
    if (!manual.date)       { setManualError('Please select a date.');      return; }
    const emp = employees.find(e => e.id === manual.employeeId);
    if (!emp) return;
    const noTime = manual.status === 'absent' || manual.status === 'on_leave';
    const ci = noTime ? null : manual.checkIn;
    const co = noTime ? null : manual.checkOut;
    const lo = noTime ? null : (manual.lunchOut || null);
    const li = noTime ? null : (manual.lunchIn  || null);
    const shift = shiftMap.get(`${manual.employeeId}:${manual.date}`);
    const hrs  = calcWorkingHours(manual.status, shift, ci, co);
    const late = ci && shift ? calcLateMinutes(ci, shift.startTime) : 0;
    const ot   = calcOvertime(co, shift);
    addManualAttendance({
      employeeId: emp.id, employeeName: emp.name, department: emp.departmentName,
      date: manual.date, checkIn: ci, checkOut: co,
      lunchOut: lo, lunchIn: li,
      workingHours: hrs, lateMinutes: late, earlyDepartureMinutes: 0,
      overtime: ot, status: manual.status, source: manual.source,
      note: manual.note, edited: false,
    });
    setShowManual(false);
    setManual({ employeeId: 0, date: todayStr(), checkIn: '08:00', lunchOut: '12:00', lunchIn: '13:00', checkOut: '17:00', status: 'present', source: 'manual', note: '' });
  }, [manual, employees, shiftMap, addManualAttendance]);

  // ── Auto-record exempt shifts (Boss Shift / No Sign-In) ──────────────────
  const runAutoRecord = useCallback(async () => {
    setAutoRecording(true);
    setAutoRecordResult(null);
    try {
      const res = await autoRecordExemptAttendance(); // always records for today
      setAutoRecordResult({ created: res.created, skipped: res.skipped, message: res.message });
      // Refresh attendance list to show newly recorded entries
      if (res.created > 0) {
        await loadAttendance({ date: todayStr() });
        setDateMode('today');
      }
    } catch (err: any) {
      setAutoRecordResult({ created: 0, skipped: 0, message: err?.body?.detail ?? err?.message ?? 'Failed to auto-record.' });
    } finally {
      setAutoRecording(false);
    }
  }, [loadAttendance, dateMode]);

  // ── Pre-fill manual from a missing row ───────────────────────────────────
  const logMissing = useCallback((empId: number) => {
    const shift = shiftMap.get(`${empId}:${todayStr()}`);
    setManual({
      employeeId: empId, date: todayStr(),
      checkIn:  shift?.startTime ?? '08:00',
      lunchOut: shift?.lunchStart ?? '12:00',
      lunchIn:  shift?.lunchEnd   ?? '13:00',
      checkOut: shift?.endTime   ?? '17:00',
      status: 'absent', source: 'manual', note: '',
    });
    setShowManual(true);
  }, [shiftMap]);

  const DATE_MODES: { id: DateMode; label: string }[] = [
    { id: 'today',  label: 'Today'      },
    { id: 'week',   label: 'This Week'  },
    { id: 'month',  label: 'This Month' },
    { id: 'custom', label: 'Custom'     },
  ];
  const STATUS_CHIPS = [
    { id: 'all'      as StatusFilter, label: 'All',      color: 'bg-gray-100 text-gray-600',       count: totalRecords         },
    { id: 'present'  as StatusFilter, label: 'Present',  color: 'bg-emerald-100 text-emerald-700', count: counts.present       },
    { id: 'late'     as StatusFilter, label: 'Late',     color: 'bg-orange-100 text-orange-600',   count: counts.late          },
    { id: 'absent'   as StatusFilter, label: 'Absent',   color: 'bg-red-100 text-red-600',         count: counts.absent        },
    { id: 'on_leave' as StatusFilter, label: 'On Leave', color: 'bg-purple-100 text-purple-600',   count: counts.on_leave      },
    { id: 'half_day' as StatusFilter, label: 'Half Day', color: 'bg-yellow-100 text-yellow-700',   count: counts.half_day      },
  ];

  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ══ HEADER ══════════════════════════════════════════════════════════ */}
      <div className="shrink-0 px-6 lg:px-8 pt-6 pb-0 bg-white border-b border-gray-100">

        {/* Title + actions */}
        <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-1">HR Module</p>
            <h1 className="font-primary text-3xl text-gray-900 leading-none">Attendance</h1>
            <p className="text-gray-400 text-sm mt-1">
              {dateMode === 'today'  ? `Today — ${todayStr()}` :
               dateMode === 'week'   ? `Week ${rangeFrom} → ${rangeTo}` :
               dateMode === 'month'  ? `Month: ${rangeFrom.slice(0, 7)}` :
               `${rangeFrom} → ${rangeTo}`}
              {' · '}{totalRecords} records
              {loading && <span className="ml-2 text-accent text-xs animate-pulse">loading…</span>}
            </p>
          </div>
          <div className="flex gap-2 shrink-0 flex-wrap">
            {/* Auto-Record Exempt Shifts (Boss / Manager) */}
            <button
              onClick={runAutoRecord}
              disabled={autoRecording}
              title="Auto-record attendance for employees in exempt-from-sign shifts (bosses, managers)"
              className="flex items-center gap-1.5 border border-purple-200 bg-purple-50 text-purple-700 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-purple-100 hover:border-purple-400 transition-colors disabled:opacity-50"
            >
              {autoRecording
                ? <span className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                : <FaMagic className="text-[10px]" />
              }
              {autoRecording ? 'Recording…' : '👑 Auto-Record'}
            </button>
            <button onClick={() => setShowManual(v => !v)}
              className="flex items-center gap-1.5 border border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:border-accent hover:text-accent transition-colors">
              <FaPlus className="text-[10px]" /> Add Record
            </button>
            <button onClick={exportCSV}
              className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
              <FaDownload className="text-[10px]" /> Export CSV
            </button>
          </div>
        </div>

        {/* Auto-record result banner */}
        {autoRecordResult && (
          <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3 mb-4 text-sm ${
            autoRecordResult.message && autoRecordResult.created === 0
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-purple-50 border-purple-200 text-purple-800'
          }`}>
            <span className="text-lg shrink-0">
              {autoRecordResult.created > 0 ? '👑' : '⚠️'}
            </span>
            <div className="flex-1">
              {autoRecordResult.message ? (
                <p className="font-medium">{autoRecordResult.message}</p>
              ) : (
                <>
                  <p className="font-semibold">
                    Auto-record complete — {autoRecordResult.created} record{autoRecordResult.created !== 1 ? 's' : ''} created
                    {autoRecordResult.skipped > 0 && `, ${autoRecordResult.skipped} skipped (already existed)`}
                  </p>
                  <p className="text-xs opacity-75 mt-0.5">
                    Employees in exempt-from-sign shifts are now marked as present for today.
                  </p>
                </>
              )}
            </div>
            <button onClick={() => setAutoRecordResult(null)} className="text-current opacity-40 hover:opacity-70 transition-opacity shrink-0">
              <FaTimes className="text-xs" />
            </button>
          </div>
        )}

        {/* Date-mode tabs */}
        <div className="flex items-center gap-3 flex-wrap mb-5">
          <div className="flex gap-0.5 bg-gray-100 p-1 rounded-2xl">
            {DATE_MODES.map(m => (
              <button key={m.id} onClick={() => setDateMode(m.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1.5px] transition-all whitespace-nowrap ${
                  dateMode === m.id ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'
                }`}>
                {m.id === 'custom' ? <FaFilter className="text-[9px]" /> : <FaCalendarAlt className="text-[9px]" />}
                {m.label}
              </button>
            ))}
          </div>
          {dateMode === 'custom' && (
            <div className="flex items-center gap-2">
              <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent bg-white" />
              <span className="text-gray-400 text-xs">→</span>
              <input type="date" value={customTo} min={customFrom} onChange={e => setCustomTo(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent bg-white" />
            </div>
          )}
        </div>

        {/* KPI cards */}
        {(() => {
          const total = totalRecords || 1;
          const kpis = [
            { label:'Present',    value: counts.present,                       pct: counts.present/total,    color:'bg-emerald-500', text:'text-emerald-600', bg:'bg-emerald-50',  border:'border-emerald-200', icon: FaUserCheck  },
            { label:'Late',       value: counts.late,                          pct: counts.late/total,       color:'bg-orange-400',  text:'text-orange-600',  bg:'bg-orange-50',   border:'border-orange-200',  icon: FaRegClock   },
            { label:'Absent',     value: counts.absent,                        pct: counts.absent/total,     color:'bg-red-500',     text:'text-red-600',     bg:'bg-red-50',      border:'border-red-200',     icon: FaUserTimes  },
            { label:'On Leave',   value: counts.on_leave,                      pct: counts.on_leave/total,   color:'bg-purple-400',  text:'text-purple-600',  bg:'bg-purple-50',   border:'border-purple-200',  icon: FaCalendarAlt},
            { label:'Shift Hrs',  value: `${counts.scheduledHours.toFixed(1)}h`, pct: 1,                     color:'bg-blue-400',    text:'text-blue-600',    bg:'bg-blue-50',     border:'border-blue-200',    icon: FaClock      },
            { label:'Worked Hrs', value: `${counts.workedHours.toFixed(1)}h`,  pct: counts.scheduledHours > 0 ? counts.workedHours/counts.scheduledHours : 0, color:'bg-accent', text:'text-accent', bg:'bg-accent/5', border:'border-accent/20', icon: FaBolt },
          ];
          // Disciplinary threshold badges — only relevant in today/daily mode
          const lateWarn    = dateMode === 'today' && counts.late >= hrConfig.lateWarningThreshold;
          const lateSuspend = dateMode === 'today' && counts.late >= hrConfig.lateSuspensionThreshold;
          const absWarn     = dateMode === 'today' && counts.absent >= hrConfig.absenceWarningThreshold;
          const absSuspend  = dateMode === 'today' && counts.absent >= hrConfig.absenceSuspensionThreshold;
          return (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-0">
              {kpis.map(k => {
                const isLate   = k.label === 'Late';
                const isAbsent = k.label === 'Absent';
                const badge =
                  isLate   && lateSuspend ? { text: `Suspend threshold (${hrConfig.lateSuspensionThreshold}×)`, cls: 'bg-red-600 text-white' } :
                  isLate   && lateWarn    ? { text: `Warning threshold (${hrConfig.lateWarningThreshold}×)`,    cls: 'bg-orange-500 text-white' } :
                  isAbsent && absSuspend  ? { text: `Suspend threshold (${hrConfig.absenceSuspensionThreshold}×)`, cls: 'bg-red-600 text-white' } :
                  isAbsent && absWarn     ? { text: `Warning threshold (${hrConfig.absenceWarningThreshold}×)`,    cls: 'bg-orange-500 text-white' } :
                  null;
                return (
                  <div key={k.label} className={`${k.bg} border ${k.border} rounded-t-2xl px-4 py-3 relative`}>
                    <div className="flex items-center justify-between mb-2">
                      <k.icon className={`${k.text} text-base`} />
                      <p className={`font-primary text-2xl ${k.text}`}>{k.value}</p>
                    </div>
                    <p className="text-gray-400 text-[9px] font-tertiary uppercase tracking-[1px] mb-2">{k.label}</p>
                    <div className="h-1 bg-white/60 rounded-full overflow-hidden">
                      <div className={`h-full ${k.color} rounded-full transition-all duration-700`}
                        style={{ width: `${Math.round(k.pct * 100)}%` }} />
                    </div>
                    <p className="text-[9px] text-gray-400 mt-0.5">{Math.round(k.pct * 100)}%</p>
                    {badge && (
                      <div className={`mt-1.5 px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide text-center truncate ${badge.cls}`}>
                        {badge.text}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* ══ BODY ════════════════════════════════════════════════════════════ */}
      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-4">

        {/* ── Active Policy Bar ──────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Header row */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <FaShieldAlt className="text-accent text-xs" />
              <span className="text-xs font-semibold text-gray-700">Active Attendance Policy</span>
              <span className="text-[9px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide">from HR Config</span>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/admin/hr-config" className="flex items-center gap-1 text-[10px] text-accent font-semibold hover:underline">
                <FaWrench className="text-[9px]" /> Edit Policy
              </Link>
              <button
                onClick={() => setConfigVisible(v => !v)}
                className="text-[10px] text-gray-400 hover:text-gray-600 px-2 py-1 rounded-lg hover:bg-gray-50 transition-colors font-tertiary uppercase tracking-wide">
                {configVisible ? 'Hide' : 'Show All'}
              </button>
            </div>
          </div>

          {/* Always-visible compact strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 divide-x divide-gray-50">
            {[
              { label: 'Late Grace',       value: `${hrConfig.lateGracePeriod} min`,    color: 'text-amber-600',   bg: 'bg-amber-50',   icon: FaRegClock },
              { label: 'Late Deduction',   value: `${hrConfig.lateDeductionPerMinute} ETB/min`, color: 'text-red-600', bg: 'bg-red-50', icon: FaExclamationTriangle },
              { label: 'Absence/Day',      value: `${hrConfig.absenceDeductionPerDay} ETB`, color: 'text-red-700', bg: 'bg-red-50', icon: FaUserTimes },
              { label: 'OT Min',           value: hrConfig.overtimeEnabled ? `${hrConfig.overtimeMinMinutes} min` : 'Off', color: hrConfig.overtimeEnabled ? 'text-emerald-600' : 'text-gray-400', bg: hrConfig.overtimeEnabled ? 'bg-emerald-50' : 'bg-gray-50', icon: FaBolt },
              { label: 'OT Rate',          value: `${hrConfig.overtimeRate}%`,           color: 'text-emerald-700', bg: 'bg-emerald-50',  icon: FaBolt },
              { label: 'Work Hrs/Day',     value: `${hrConfig.standardWorkHours} h`,     color: 'text-blue-600',    bg: 'bg-blue-50',    icon: FaClock },
              { label: 'Warn @ Late',      value: `${hrConfig.lateWarningThreshold}×/mo`, color: 'text-orange-600', bg: 'bg-orange-50', icon: FaExclamationTriangle },
              { label: 'Suspend @ Late',   value: `${hrConfig.lateSuspensionThreshold}×/mo`, color: 'text-red-700', bg: 'bg-red-50',   icon: FaShieldAlt },
              { label: 'Split Miss Rule',  value: hrConfig.splitSessionEnabled ? (hrConfig.splitSessionMissedRule === 'half_day' ? 'Half Day' : hrConfig.splitSessionMissedRule === 'full_absent' ? 'Full Absent' : `${hrConfig.splitSessionMissedDeduction} ETB`) : 'Off', color: hrConfig.splitSessionEnabled ? 'text-violet-700' : 'text-gray-400', bg: hrConfig.splitSessionEnabled ? 'bg-violet-50' : 'bg-gray-50', icon: FaLayerGroup },
            ].map(k => (
              <div key={k.label} className={`flex flex-col items-center py-3 px-2 ${k.bg}`}>
                <k.icon className={`${k.color} text-sm mb-1`} />
                <p className={`font-semibold text-sm ${k.color}`}>{k.value}</p>
                <p className="text-[8px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-0.5 text-center leading-tight">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Expanded detail panel */}
          {configVisible && (
            <div className="px-5 py-4 border-t border-gray-50 grid sm:grid-cols-3 gap-4 text-xs">
              {/* Late Policy */}
              <div className="space-y-2">
                <p className="font-bold text-orange-600 uppercase tracking-wide text-[10px] flex items-center gap-1.5">
                  <FaRegClock className="text-[9px]" /> Late Arrival Rules
                </p>
                <div className="space-y-1 text-gray-600">
                  <div className="flex justify-between"><span>Grace period</span><strong className="text-amber-600">{hrConfig.lateGracePeriod} min</strong></div>
                  <div className="flex justify-between"><span>Deduction starts at</span><strong>{hrConfig.lateDeductionStart} min</strong></div>
                  <div className="flex justify-between"><span>Per-minute charge</span><strong className="text-red-600">{hrConfig.lateDeductionPerMinute} ETB</strong></div>
                  <div className="flex justify-between"><span>Warning threshold</span><strong>{hrConfig.lateWarningThreshold}× / month</strong></div>
                  <div className="flex justify-between"><span>Suspension threshold</span><strong>{hrConfig.lateSuspensionThreshold}× / month</strong></div>
                  <div className="flex justify-between border-t border-orange-100 pt-1 mt-1">
                    <span>Example: 30 min late →</span>
                    <strong className="text-red-600">{Math.max(0, 30 - hrConfig.lateGracePeriod) * hrConfig.lateDeductionPerMinute} ETB</strong>
                  </div>
                </div>
              </div>
              {/* Absence Policy */}
              <div className="space-y-2">
                <p className="font-bold text-red-600 uppercase tracking-wide text-[10px] flex items-center gap-1.5">
                  <FaUserTimes className="text-[9px]" /> Absence Rules
                </p>
                <div className="space-y-1 text-gray-600">
                  <div className="flex justify-between"><span>Per absent day</span><strong className="text-red-600">{hrConfig.absenceDeductionPerDay} ETB</strong></div>
                  <div className="flex justify-between"><span>Unpaid leave rate</span><strong>{hrConfig.unpaidLeaveDeduction}% of daily</strong></div>
                  <div className="flex justify-between"><span>Warning threshold</span><strong>{hrConfig.absenceWarningThreshold}× / month</strong></div>
                  <div className="flex justify-between"><span>Suspension threshold</span><strong>{hrConfig.absenceSuspensionThreshold}× / month</strong></div>
                  <div className="flex justify-between border-t border-red-100 pt-1 mt-1">
                    <span>Today's absent cost →</span>
                    <strong className="text-red-600">{counts.absent} × {hrConfig.absenceDeductionPerDay} = {counts.absent * hrConfig.absenceDeductionPerDay} ETB</strong>
                  </div>
                </div>
              </div>
              {/* Overtime Policy */}
              <div className="space-y-2">
                <p className="font-bold text-emerald-600 uppercase tracking-wide text-[10px] flex items-center gap-1.5">
                  <FaBolt className="text-[9px]" /> Overtime Rules
                </p>
                <div className="space-y-1 text-gray-600">
                  <div className="flex justify-between"><span>Overtime enabled</span><strong className={hrConfig.overtimeEnabled ? 'text-emerald-600' : 'text-red-500'}>{hrConfig.overtimeEnabled ? 'Yes' : 'No'}</strong></div>
                  <div className="flex justify-between"><span>Minimum duration</span><strong>{hrConfig.overtimeMinMinutes} min</strong></div>
                  <div className="flex justify-between"><span>Standard rate</span><strong>{hrConfig.overtimeRate}%</strong></div>
                  <div className="flex justify-between"><span>Weekend rate</span><strong>{hrConfig.weekendOvertimeRate}%</strong></div>
                  <div className="flex justify-between"><span>Holiday rate</span><strong>{hrConfig.holidayOvertimeRate}%</strong></div>
                  <div className="flex justify-between border-t border-emerald-100 pt-1 mt-1">
                    <span>Work hrs / day</span>
                    <strong className="text-blue-600">{hrConfig.standardWorkHours} h</strong>
                  </div>
                </div>
              </div>
              {/* Split Session Policy */}
              <div className="space-y-2">
                <p className="font-bold text-violet-600 uppercase tracking-wide text-[10px] flex items-center gap-1.5">
                  <FaLayerGroup className="text-[9px]" /> Split Session Rules
                </p>
                <div className="space-y-1 text-gray-600">
                  <div className="flex justify-between"><span>Rules enabled</span><strong className={hrConfig.splitSessionEnabled ? 'text-violet-600' : 'text-red-500'}>{hrConfig.splitSessionEnabled ? 'Yes' : 'No'}</strong></div>
                  <div className="flex justify-between"><span>Missed session rule</span><strong className="text-violet-700 capitalize">{hrConfig.splitSessionMissedRule.replace('_', ' ')}</strong></div>
                  {hrConfig.splitSessionMissedRule === 'deduction_only' && (
                    <div className="flex justify-between"><span>Fixed deduction</span><strong className="text-red-600">{hrConfig.splitSessionMissedDeduction} ETB</strong></div>
                  )}
                  <div className="flex justify-between"><span>Lunch return grace</span><strong>{hrConfig.splitSessionGraceMinutes} min</strong></div>
                  <div className="flex justify-between"><span>Max lunch duration</span><strong>{hrConfig.splitSessionLunchMaxMinutes} min</strong></div>
                  <div className="flex justify-between border-t border-violet-100 pt-1 mt-1">
                    <span>Over-lunch charge</span>
                    <strong className="text-orange-600">{hrConfig.splitSessionLunchOverDeduction} ETB/min</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Filter bar */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex flex-wrap gap-3 items-center">
          <FaFilter className="text-gray-300 text-sm shrink-0" />
          <div className="relative flex-1 min-w-[200px]">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name…"
              className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-accent bg-gray-50" />
          </div>
          <div className="relative">
            <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
              className="appearance-none border border-gray-200 rounded-xl pl-3 pr-8 py-2 text-sm bg-gray-50 focus:outline-none focus:border-accent">
              <option value="">All Departments</option>
              {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <FaChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none" />
          </div>
          {(search || deptFilter || statusFlt !== 'all') && (
            <button onClick={() => { setSearch(''); setDeptFilter(''); setStatusFlt('all'); }}
              className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] text-red-400 hover:text-red-600 border border-red-200 px-3 py-2 rounded-xl hover:bg-red-50 transition-colors">
              <FaTimes className="text-[9px]" /> Clear
            </button>
          )}
          <span className="text-xs text-gray-400 ml-auto font-tertiary uppercase tracking-[1px]">
            {totalRecords} result{totalRecords !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Status chips */}
        <div className="flex flex-wrap gap-2">
          {STATUS_CHIPS.map(chip => (
            <button key={chip.id} onClick={() => setStatusFlt(chip.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all ${
                statusFlt === chip.id
                  ? `${chip.color} border-current shadow-sm`
                  : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'
              }`}>
              {chip.label}
              <span className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] rounded-full font-bold ${
                statusFlt === chip.id ? 'bg-white/70 text-current' : 'bg-gray-100 text-gray-500'
              }`}>{chip.count}</span>
            </button>
          ))}
        </div>

        {/* Manual entry form */}
        {showManual && (
          <div className="bg-white rounded-2xl border border-accent/30 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-primary text-lg text-gray-800 flex items-center gap-2">
                <FaPlus className="text-accent text-sm" /> Add Attendance Record
              </p>
              <button onClick={() => { setShowManual(false); setManualError(''); }}
                className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100">
                <FaTimes className="text-xs" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {/* Employee — auto-fills shift times on selection */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Employee *</label>
                <select value={manual.employeeId}
                  onChange={e => {
                    const id = Number(e.target.value);
                    const shift = shiftMap.get(`${id}:${manual.date || todayStr()}`);
                    setManual(m => ({
                      ...m,
                      employeeId: id,
                      checkIn:  shift?.startTime  ?? '08:00',
                      lunchOut: (shift as any)?.lunchStart ?? '12:00',
                      lunchIn:  (shift as any)?.lunchEnd   ?? '13:00',
                      checkOut: shift?.endTime    ?? '17:00',
                    }));
                  }}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                  <option value={0}>Select employee…</option>
                  {employees.filter(e => e.status !== 'inactive').map(e => {
                    const s = shiftMap.get(`${e.id}:${manual.date || todayStr()}`);
                    return (
                      <option key={e.id} value={e.id}>
                        {e.name} — {e.departmentName}{s ? ` (${s.shiftName} ${fmt12(s.startTime)}–${fmt12(s.endTime)})` : ''}
                      </option>
                    );
                  })}
                </select>
                {/* Shift info pill */}
                {manual.employeeId > 0 && (() => {
                  const shift = shiftMap.get(`${manual.employeeId}:${manual.date || todayStr()}`);
                  if (!shift) return (
                    <p className="text-[10px] text-orange-400 mt-1 flex items-center gap-1">
                      <FaExclamationTriangle className="text-[8px]" /> No shift assigned for today
                    </p>
                  );
                  return (
                    <p className="text-[10px] text-accent mt-1 flex items-center gap-1">
                      <FaClock className="text-[8px]" />
                      <span className={`inline-block px-1.5 py-0.5 rounded-full text-white text-[9px] ${shift.color}`}>{shift.shiftName}</span>
                      {fmt12(shift.startTime)} → {fmt12(shift.endTime)}
                    </p>
                  );
                })()}
              </div>
              {/* Date */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Date *</label>
                <input type="date" value={manual.date} onChange={e => setManual(m => ({ ...m, date: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
              </div>
              {/* Status */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Status *</label>
                <select value={manual.status} onChange={e => setManual(m => ({ ...m, status: e.target.value as AttendanceRecord['status'] }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                  <option value="half_day">Half Day</option>
                  <option value="on_leave">On Leave</option>
                </select>
                {/* Quick half-day shortcut */}
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {(['present','late','absent','half_day','on_leave'] as AttendanceRecord['status'][]).map(s => (
                    <button key={s} type="button"
                      onClick={() => setManual(m => ({ ...m, status: s }))}
                      className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-lg border-2 transition-all
                        ${manual.status === s
                          ? s === 'half_day' ? 'border-yellow-400 bg-yellow-50 text-yellow-700'
                          : s === 'absent'   ? 'border-red-400 bg-red-50 text-red-600'
                          : s === 'late'     ? 'border-orange-400 bg-orange-50 text-orange-600'
                          : s === 'on_leave' ? 'border-purple-400 bg-purple-50 text-purple-600'
                          : 'border-emerald-400 bg-emerald-50 text-emerald-700'
                          : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                      {s === 'half_day' ? '½ Half Day' : s === 'on_leave' ? 'Leave' : s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              {/* Check in / Check out — shift-aware time pickers */}
              {manual.status !== 'absent' && manual.status !== 'on_leave' && (() => {
                const shift = shiftMap.get(`${manual.employeeId}:${manual.date || todayStr()}`);
                const lateMin = manual.checkIn && shift
                  ? calcLateMinutes(manual.checkIn, shift.startTime) : 0;
                const earlyCheckOut = manual.checkOut && shift
                  ? (() => {
                      const co = toMinutes(manual.checkOut);
                      const se = toMinutes(shift.endTime);
                      if (!co || !se) return 0;
                      let diff = se - co;
                      if (diff < -720) diff += 1440;
                      if (diff > 720) diff -= 1440;
                      return Math.max(0, diff);
                    })() : 0;
                const otMin = manual.checkOut && shift
                  ? (() => {
                      const co = toMinutes(manual.checkOut);
                      const se = toMinutes(shift.endTime);
                      if (!co || !se) return 0;
                      let diff = co - se;
                      if (diff < -720) diff += 1440;
                      if (diff > 720) diff -= 1440;
                      return Math.max(0, diff);
                    })() : 0;

                return (
                  <>
                    {/* Check In */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-tertiary uppercase tracking-[2px] text-emerald-600 font-bold">
                          S1 Check-In
                        </label>
                        {shift && (
                          <button type="button"
                            onClick={() => setManual(m => ({ ...m, checkIn: shift.startTime, status: 'present' }))}
                            className="text-[9px] font-tertiary uppercase tracking-[1px] text-accent hover:underline flex items-center gap-1">
                            <FaClock className="text-[8px]" /> Use {fmt12(shift.startTime)}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <TimePicker12 value={manual.checkIn}
                          onChange={val => {
                            setManual(m => {
                              const autoStatus = shift && calcLateMinutes(val, shift.startTime) > 0 ? 'late' : 'present';
                              return { ...m, checkIn: val, status: m.status === 'late' || m.status === 'present' ? autoStatus : m.status };
                            });
                          }}
                        />
                        {shift && <span className="text-[9px] font-tertiary text-gray-400 mt-0.5 block">shift: {fmt12(shift.startTime)}</span>}
                      </div>
                      {lateMin > 0 && <p className="text-[10px] text-red-500 mt-1 flex items-center gap-1"><FaExclamationTriangle className="text-[8px]" /> {lateMin}m late</p>}
                      {manual.checkIn && shift && lateMin === 0 && <p className="text-[10px] text-emerald-600 mt-1 flex items-center gap-1"><FaCheck className="text-[8px]" /> On time</p>}
                    </div>

                    {/* Lunch Out (S1 Check-Out) — only for split-session shifts */}
                    {shift?.splitSession && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-tertiary uppercase tracking-[2px] text-orange-600 font-bold">
                          Lunch Out 🍽️
                        </label>
                        {(shift as any)?.lunchStart && (
                          <button type="button" onClick={() => setManual(m => ({ ...m, lunchOut: (shift as any).lunchStart }))}
                            className="text-[9px] font-tertiary uppercase tracking-[1px] text-accent hover:underline flex items-center gap-1">
                            <FaClock className="text-[8px]" /> Use {fmt12((shift as any).lunchStart)}
                          </button>
                        )}
                      </div>
                      <TimePicker12 value={manual.lunchOut}
                        onChange={v => setManual(m => ({ ...m, lunchOut: v }))} />
                    </div>
                    )}

                    {/* Lunch In (S2 Check-In) — only for split-session shifts */}
                    {shift?.splitSession && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-tertiary uppercase tracking-[2px] text-blue-600 font-bold">
                          Lunch In 🍽️
                        </label>
                        {(shift as any)?.lunchEnd && (
                          <button type="button" onClick={() => setManual(m => ({ ...m, lunchIn: (shift as any).lunchEnd }))}
                            className="text-[9px] font-tertiary uppercase tracking-[1px] text-accent hover:underline flex items-center gap-1">
                            <FaClock className="text-[8px]" /> Use {fmt12((shift as any).lunchEnd)}
                          </button>
                        )}
                      </div>
                      <TimePicker12 value={manual.lunchIn}
                        onChange={v => setManual(m => ({ ...m, lunchIn: v }))} />
                    </div>
                    )}

                    {/* Check Out */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-tertiary uppercase tracking-[2px] text-red-600 font-bold">
                          S2 Check-Out
                        </label>
                        {shift && (
                          <button type="button"
                            onClick={() => setManual(m => ({ ...m, checkOut: shift.endTime }))}
                            className="text-[9px] font-tertiary uppercase tracking-[1px] text-accent hover:underline flex items-center gap-1">
                            <FaClock className="text-[8px]" /> Use {fmt12(shift.endTime)}
                          </button>
                        )}
                      </div>
                      <div>
                        <TimePicker12 value={manual.checkOut}
                          onChange={v => setManual(m => ({ ...m, checkOut: v }))} />
                        {shift && <span className="text-[9px] font-tertiary text-gray-400 mt-0.5 block">shift: {fmt12(shift.endTime)}</span>}
                      </div>
                      {otMin > 0 && <p className="text-[10px] text-emerald-600 mt-1 flex items-center gap-1"><FaBolt className="text-[8px]" /> +{otMin}m overtime</p>}
                      {earlyCheckOut > 0 && <p className="text-[10px] text-orange-500 mt-1 flex items-center gap-1"><FaExclamationTriangle className="text-[8px]" /> {earlyCheckOut}m early departure</p>}
                    </div>
                  </>
                );
              })()}
              {/* Source */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Source</label>
                <select value={manual.source} onChange={e => setManual(m => ({ ...m, source: e.target.value as AttendanceRecord['source'] }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                  <option value="manual">Manual</option>
                  <option value="fingerprint">Fingerprint</option>
                  <option value="rfid">RFID</option>
                </select>
              </div>
              {/* Note */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Note</label>
                <input value={manual.note} onChange={e => setManual(m => ({ ...m, note: e.target.value }))}
                  placeholder="Optional reason or comment…"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
              </div>
            </div>

            {/* Preview calculated hours (shift-based) */}
            {manual.status !== 'absent' && manual.status !== 'on_leave' && (
              <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
                <FaInfoCircle className="text-accent text-sm shrink-0" />
                <span>
                  {(() => {
                    const shift = shiftMap.get(`${manual.employeeId}:${manual.date || todayStr()}`);
                    const hrs = calcWorkingHours(manual.status, shift, manual.checkIn || null, manual.checkOut || null);
                    const late = manual.checkIn && shift ? calcLateMinutes(manual.checkIn, shift.startTime) : 0;
                    const ot   = calcOvertime(manual.checkOut || null, shift);
                    const fullHrs = shift ? shiftHours(shift.startTime, shift.endTime, shift.breakMinutes ?? 0) : 0;
                    return (
                      <>
                        {shift
                          ? <>Shift <b>{shift.shiftName ?? ''}</b> ({fmt12(shift.startTime)}→{fmt12(shift.endTime)}) · Full shift: <b>{fullHrs}h</b> · Earned: <b>{hrs}h</b>
                            {manual.status === 'half_day' && <span className="ml-1 text-yellow-600 font-bold">½ of {fullHrs}h = {hrs}h</span>}
                          </>
                          : <>Earned: <b>{hrs}h</b> (punch-based — no shift assigned)</>
                        }
                        {late > 0 && <> · <b className="text-red-500">{late}m late</b></>}
                        {ot  > 0 && <> · <b className="text-emerald-600">{ot}h OT</b></>}
                      </>
                    );
                  })()}
                </span>
              </div>
            )}

            {/* ── Live policy impact on this record ────────────────────────── */}
            {(() => {
              const shift    = shiftMap.get(`${manual.employeeId}:${manual.date || todayStr()}`);
              const lateMin  = (manual.status === 'late' || manual.status === 'present') && manual.checkIn && shift
                ? calcLateMinutes(manual.checkIn, shift.startTime) : 0;
              const otHrs    = manual.checkOut && shift ? calcOvertime(manual.checkOut, shift) : 0;
              const dedLate  = lateDeduction(lateMin);
              const dedAbs   = manual.status === 'absent' ? hrConfig.absenceDeductionPerDay : 0;
              const inGrace  = lateMin > 0 && lateMin <= hrConfig.lateGracePeriod;
              const overGrace = lateMin > hrConfig.lateGracePeriod;
              const otOk     = otQualifies(otHrs);
              if (lateMin === 0 && dedAbs === 0 && !otOk) return null;
              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {inGrace && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 text-xs">
                      <FaRegClock className="text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-amber-800">Within Grace Period</p>
                        <p className="text-amber-600 mt-0.5">{lateMin}m late — within {hrConfig.lateGracePeriod}m grace. <strong>No deduction.</strong></p>
                      </div>
                    </div>
                  )}
                  {overGrace && (
                    <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs">
                      <FaExclamationTriangle className="text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-red-700">Late Deduction Applies</p>
                        <p className="text-red-600 mt-0.5">{lateMin}m late · {chargeableLate(lateMin)}m chargeable × {hrConfig.lateDeductionPerMinute} ETB = <strong>{dedLate} ETB</strong></p>
                      </div>
                    </div>
                  )}
                  {dedAbs > 0 && (
                    <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs">
                      <FaUserTimes className="text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-red-700">Absence Deduction</p>
                        <p className="text-red-600 mt-0.5">1 absent day = <strong>{hrConfig.absenceDeductionPerDay} ETB</strong> deducted from salary.</p>
                      </div>
                    </div>
                  )}
                  {otOk && (
                    <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 text-xs">
                      <FaBolt className="text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-emerald-700">Overtime Qualifies</p>
                        <p className="text-emerald-600 mt-0.5">{otHrs.toFixed(1)}h OT (≥{hrConfig.overtimeMinMinutes}m min) will be paid at <strong>{hrConfig.overtimeRate}%</strong> rate.</p>
                      </div>
                    </div>
                  )}
                  {/* ── Split session: missed session deduction ── */}
                  {(() => {
                    const shift = shiftMap.get(`${manual.employeeId}:${manual.date || todayStr()}`);
                    if (!shift?.splitSession || !hrConfig.splitSessionEnabled) return null;
                    // Detect missing session: has check-in but no lunch-out, or has lunch-in but no check-out
                    const missedS1 = manual.checkIn && !manual.lunchOut && manual.status !== 'absent';
                    const missedS2 = manual.lunchIn && !manual.checkOut && manual.status !== 'absent';
                    if (!missedS1 && !missedS2) {
                      // Check lunch over-duration
                      const overDed = lunchOverDeduction(manual.lunchOut || null, manual.lunchIn || null);
                      if (overDed > 0) {
                        const lo = toMinutes(manual.lunchOut);
                        const li = toMinutes(manual.lunchIn);
                        const actual = li !== null && lo !== null ? (li >= lo ? li - lo : li + 1440 - lo) : 0;
                        return (
                          <div className="flex items-start gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2.5 text-xs">
                            <FaLayerGroup className="text-orange-500 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-orange-800">Over-Lunch Deduction</p>
                              <p className="text-orange-700 mt-0.5">
                                Lunch was <strong>{actual}m</strong> (max {hrConfig.splitSessionLunchMaxMinutes}m + {hrConfig.splitSessionGraceMinutes}m grace).
                                {' '}Deduction: <strong>{overDed} ETB</strong>.
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }
                    const ded = splitSessionDeduction();
                    const ruleLabel = hrConfig.splitSessionMissedRule === 'half_day' ? 'Half Day'
                      : hrConfig.splitSessionMissedRule === 'full_absent' ? 'Full Absent'
                      : `${hrConfig.splitSessionMissedDeduction} ETB fixed fine`;
                    return (
                      <div className="flex items-start gap-2 bg-violet-50 border border-violet-200 rounded-xl px-3 py-2.5 text-xs">
                        <FaLayerGroup className="text-violet-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-violet-800">Incomplete Split Session</p>
                          <p className="text-violet-700 mt-0.5">
                            {missedS1 ? 'Session 1 (morning) incomplete — no lunch-out recorded.' : 'Session 2 (afternoon) incomplete — no check-out recorded.'}
                            {' '}Rule: <strong>{ruleLabel}</strong>
                            {ded > 0 && <> · Deduction: <strong>{ded} ETB</strong></>}.
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}

            {manualError && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-xs px-4 py-2.5 rounded-xl">
                <FaExclamationTriangle className="shrink-0" /> {manualError}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={submitManual}
                className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
                <FaCheck /> Save Record
              </button>
              <button onClick={() => { setShowManual(false); setManualError(''); }}
                className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-5 py-2.5 rounded-xl hover:border-gray-400 transition-colors">
                <FaTimes /> Cancel
              </button>
            </div>
          </div>
        )}

        {confirmDelete !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                  <FaExclamationTriangle className="text-red-500" />
                </div>
                <div>
                  <p className="font-primary text-lg">Delete Record?</p>
                  <p className="text-sm text-gray-400">This action cannot be undone.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => { deleteAttendance(confirmDelete); setConfirmDelete(null); }}
                  className="flex-1 bg-red-500 text-white text-xs font-tertiary uppercase tracking-[2px] py-2.5 rounded-xl hover:bg-red-600 transition-colors">
                  Yes, Delete
                </button>
                <button onClick={() => setConfirmDelete(null)}
                  className="flex-1 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] py-2.5 rounded-xl hover:border-gray-400 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Attendance table / calendar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-50 flex items-center justify-between bg-gray-50/80">
            <div className="flex items-center gap-2">
              <FaCalendarAlt className="text-accent text-xs" />
              <p className="text-xs text-gray-600 font-medium">
                {dateMode === 'today'  ? `Today — ${todayStr()}` :
                 dateMode === 'week'   ? `This Week · ${rangeFrom} to ${rangeTo}` :
                 dateMode === 'month'  ? `This Month · ${rangeFrom.slice(0, 7)}` :
                 `Custom Range · ${rangeFrom} → ${rangeTo}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* View toggle: table / calendar / profile */}
              <div className="flex bg-gray-100 rounded-xl p-0.5">
                <button onClick={() => setViewMode('table')}
                  title="Table view"
                  className={`p-2 rounded-lg transition-colors ${viewMode==='table'?'bg-white shadow-sm text-accent':'text-gray-400 hover:text-gray-600'}`}>
                  <FaList className="text-xs" />
                </button>
                <button onClick={() => { setViewMode('calendar'); setCalMonth(currentMonth()); loadAttendance({ month: currentMonth() }); }}
                  title="Calendar view"
                  className={`p-2 rounded-lg transition-colors ${viewMode==='calendar'?'bg-white shadow-sm text-accent':'text-gray-400 hover:text-gray-600'}`}>
                  <FaThLarge className="text-xs" />
                </button>
                <button onClick={() => { setViewMode('profile'); setProfileMonth(currentMonth()); loadAttendance({ month: currentMonth() }); }}
                  title="Monthly profile per employee"
                  className={`p-2 rounded-lg transition-colors ${viewMode==='profile'?'bg-white shadow-sm text-accent':'text-gray-400 hover:text-gray-600'}`}>
                  <FaUsers className="text-xs" />
                </button>
              </div>
              {loading && <FaSyncAlt className="text-accent text-xs animate-spin" />}
              {statusFlt !== 'all' && (
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-tertiary uppercase ${STATUS_COLOR[statusFlt] || 'bg-gray-100 text-gray-500'}`}>
                  {statusFlt.replace('_', ' ')}
                </span>
              )}
              <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">{totalRecords} records</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            {/* ── CALENDAR VIEW ──────────────────────────────────────────── */}
            {viewMode === 'calendar' && (() => {
              const [calYear, calMonthNum] = calMonth.split('-').map(Number);
              const firstDay = new Date(calYear, calMonthNum - 1, 1).getDay(); // 0=Sun
              const daysInMonth = new Date(calYear, calMonthNum, 0).getDate();
              const startOffset = firstDay === 0 ? 6 : firstDay - 1; // make Mon=0
              const todayDate = todayStr();
              const dayNames = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
              const statusDot: Record<string,string> = {
                present:'bg-emerald-500', late:'bg-orange-400',
                absent:'bg-red-500', on_leave:'bg-purple-500', half_day:'bg-yellow-400',
              };
              // Build lookup: date → list of records
              const byDate = new Map<string, typeof attendance>();
              attendance.forEach(a => {
                if (!byDate.has(a.date)) byDate.set(a.date, []);
                byDate.get(a.date)!.push(a);
              });
              // Prev/next month
              const prevMonth = () => {
                const d = new Date(calYear, calMonthNum - 2, 1);
                const m = d.toISOString().slice(0, 7);
                setCalMonth(m);
                loadAttendance({ month: m });
              };
              const nextMonth = () => {
                const d = new Date(calYear, calMonthNum, 1);
                const m = d.toISOString().slice(0, 7);
                setCalMonth(m);
                loadAttendance({ month: m });
              };
              const monthLabel = new Date(calYear, calMonthNum - 1, 1)
                .toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
              return (
                <div className="p-4">
                  {/* Calendar header */}
                  <div className="flex items-center justify-between mb-4">
                    <button onClick={prevMonth}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors">
                      <FaChevronLeft className="text-xs" />
                    </button>
                    <div className="text-center">
                      <p className="font-primary text-lg text-gray-900">{monthLabel}</p>
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                        {employees.filter(e=>!deptFilter||e.departmentName===deptFilter).length} employees · click a day to see details
                      </p>
                    </div>
                    <button onClick={nextMonth}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors">
                      <FaChevronRight className="text-xs" />
                    </button>
                  </div>

                  {/* Day-name header */}
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {dayNames.map(d => (
                      <div key={d} className={`text-center text-[10px] font-tertiary uppercase tracking-[1.5px] py-1.5 rounded-lg ${d==='Sat'||d==='Sun'?'text-red-400':'text-gray-400'}`}>{d}</div>
                    ))}
                  </div>

                  {/* Day cells */}
                  <div className="grid grid-cols-7 gap-1">
                    {/* Empty leading cells */}
                    {Array.from({ length: startOffset }).map((_, i) => (
                      <div key={`e${i}`} className="aspect-square" />
                    ))}
                    {/* Day cells */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const day = i + 1;
                      const dateStr = `${calMonth}-${String(day).padStart(2,'0')}`;
                      const recs = (byDate.get(dateStr) ?? []).filter(a =>
                        !deptFilter || a.department === deptFilter
                      );
                      const isToday = dateStr === todayDate;
                      const isSelected = dateStr === calDayDetail;
                      const dow = (startOffset + i) % 7; // 0=Mon…6=Sun
                      const isWeekend = dow >= 5;
                      // Status summary for this day
                      const present  = recs.filter(r => r.status === 'present').length;
                      const late     = recs.filter(r => r.status === 'late').length;
                      const absent   = recs.filter(r => r.status === 'absent').length;
                      const onLeave  = recs.filter(r => r.status === 'on_leave').length;
                      const total    = recs.length;
                      // Dominant status color for cell background
                      const dominantBg =
                        total === 0 ? (isWeekend ? 'bg-gray-50' : 'bg-white') :
                        absent > total / 2 ? 'bg-red-50' :
                        late > 0 ? 'bg-orange-50' :
                        present === total ? 'bg-emerald-50' : 'bg-blue-50';

                      return (
                        <button key={day} onClick={() => setCalDayDetail(isSelected ? null : dateStr)}
                          className={`relative rounded-xl border transition-all p-1.5 aspect-square flex flex-col items-center gap-0.5 text-left
                            ${isSelected ? 'border-accent ring-2 ring-accent/30 shadow-md' :
                              isToday ? 'border-accent/60 shadow-sm' :
                              'border-gray-100 hover:border-gray-200 hover:shadow-sm'}
                            ${dominantBg}`}>
                          {/* Day number */}
                          <span className={`text-[11px] font-bold leading-none self-start px-0.5 ${isToday ? 'text-accent' : isWeekend ? 'text-red-400' : 'text-gray-700'}`}>
                            {day}
                            {isToday && <span className="ml-0.5 w-1.5 h-1.5 rounded-full bg-accent inline-block align-middle" />}
                          </span>
                          {/* Status dots */}
                          {total > 0 && (
                            <div className="flex flex-wrap gap-0.5 justify-center mt-0.5">
                              {recs.slice(0, 6).map((r, ri) => (
                                <span key={ri} className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDot[r.status] ?? 'bg-gray-300'}`} title={`${r.employeeName}: ${r.status}`} />
                              ))}
                              {recs.length > 6 && <span className="text-[8px] text-gray-400">+{recs.length-6}</span>}
                            </div>
                          )}
                          {/* Mini count bar */}
                          {total > 0 && (
                            <div className="w-full mt-auto">
                              <div className="flex rounded-full overflow-hidden h-1">
                                {present > 0 && <div className="bg-emerald-400" style={{width:`${(present/total)*100}%`}} />}
                                {late    > 0 && <div className="bg-orange-400" style={{width:`${(late/total)*100}%`}} />}
                                {absent  > 0 && <div className="bg-red-400"    style={{width:`${(absent/total)*100}%`}} />}
                                {onLeave > 0 && <div className="bg-purple-400" style={{width:`${(onLeave/total)*100}%`}} />}
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100 flex-wrap">
                    {[
                      { label:'Present',  color:'bg-emerald-500' },
                      { label:'Late',     color:'bg-orange-400'  },
                      { label:'Absent',   color:'bg-red-500'     },
                      { label:'On Leave', color:'bg-purple-500'  },
                      { label:'Half Day', color:'bg-yellow-400'  },
                    ].map(s => (
                      <span key={s.label} className="flex items-center gap-1.5 text-xs text-gray-500">
                        <span className={`w-2.5 h-2.5 rounded-full ${s.color}`} />
                        {s.label}
                      </span>
                    ))}
                    <span className="ml-auto text-[10px] text-gray-300 font-tertiary">Hover dots for employee details</span>
                  </div>

                  {/* Day detail panel — appears below calendar when a day is clicked */}
                  {calDayDetail && (() => {
                    const dayRecs = (byDate.get(calDayDetail) ?? []).filter(a =>
                      !deptFilter || a.department === deptFilter
                    );
                    const [, , dd] = calDayDetail.split('-');
                    const dayLabel = new Date(calDayDetail + 'T12:00:00').toLocaleDateString('en-US', {
                      weekday:'long', day:'numeric', month:'long'
                    });
                    return (
                      <div className="mt-4 border border-accent/20 rounded-2xl overflow-hidden bg-accent/5">
                        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-accent/10">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-accent text-white flex items-center justify-center font-primary text-base">{dd}</div>
                            <div>
                              <p className="font-semibold text-gray-800 text-sm">{dayLabel}</p>
                              <p className="text-[10px] text-gray-400">{dayRecs.length} record{dayRecs.length!==1?'s':''}</p>
                            </div>
                          </div>
                          <button onClick={() => setCalDayDetail(null)} className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors">
                            <FaTimes className="text-xs" />
                          </button>
                        </div>
                        {dayRecs.length === 0 ? (
                          <div className="py-8 text-center text-gray-400 text-sm">No records for this day</div>
                        ) : (
                          <div className="divide-y divide-accent/10">
                            {dayRecs.map(a => {
                              const shift = shiftMap.get(`${a.employeeId}:${a.date}`);
                              const emp = employees.find(e => e.id === a.employeeId);
                              return (
                                <div key={a.id} className="flex items-center gap-3 px-4 py-3 bg-white/60 hover:bg-white transition-colors">
                                  <div className="w-8 h-8 rounded-full bg-accent/20 text-accent text-sm font-bold flex items-center justify-center overflow-hidden shrink-0">
                                    {emp?.photo ? <img src={emp.photo} alt="" className="w-full h-full object-cover" /> : a.employeeName.charAt(0)}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-800 truncate">{a.employeeName}</p>
                                    <p className="text-[10px] text-gray-400">{a.department}{shift ? ` · ${shift.shiftName}` : ''}</p>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${STATUS_COLOR[a.status]}`}>{a.status.replace('_',' ')}</span>
                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                      {a.checkIn ? fmt12(a.checkIn) : '--:--'} → {a.checkOut ? fmt12(a.checkOut) : '--:--'}
                                      {a.workingHours > 0 ? ` · ${a.workingHours.toFixed(1)}h` : ''}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <div className="px-4 py-3 bg-white border-t border-accent/10 flex gap-4 text-xs text-gray-500 flex-wrap items-center">
                          {[
                            { s:'present', c:'text-emerald-600', label:'Present' },
                            { s:'late',    c:'text-orange-500',  label:'Late'    },
                            { s:'absent',  c:'text-red-500',     label:'Absent'  },
                            { s:'on_leave',c:'text-purple-500',  label:'Leave'   },
                          ].map(({ s, c, label }) => {
                            const n = dayRecs.filter(r => r.status === s).length;
                            return n > 0 ? (
                              <span key={s} className={`font-semibold ${c}`}>{n} {label}</span>
                            ) : null;
                          })}
                          {/* Policy impact for this day */}
                          {(() => {
                            const dayLateDed  = dayRecs.reduce((s, a) => s + lateDeduction(a.lateMinutes), 0);
                            const dayAbsDed   = dayRecs.filter(a => a.status === 'absent').length * hrConfig.absenceDeductionPerDay;
                            const dayTotal    = dayLateDed + dayAbsDed;
                            const dayOtHrs    = dayRecs.filter(a => otQualifies(a.overtime)).reduce((s, a) => s + a.overtime, 0);
                            return (
                              <>
                                {dayTotal > 0 && (
                                  <span className="flex items-center gap-1 text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded-full text-[10px]">
                                    <FaExclamationTriangle className="text-[8px]" />
                                    −{dayTotal.toLocaleString()} ETB deducted
                                  </span>
                                )}
                                {dayOtHrs > 0 && hrConfig.overtimeEnabled && (
                                  <span className="flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full text-[10px]">
                                    <FaBolt className="text-[8px]" />
                                    {dayOtHrs.toFixed(1)}h OT @ {hrConfig.overtimeRate}%
                                  </span>
                                )}
                              </>
                            );
                          })()}
                          <button onClick={() => { setCalDayDetail(null); setManual(p => ({...p, date: calDayDetail!})); setShowManual(true); }}
                            className="ml-auto flex items-center gap-1 text-accent hover:underline font-tertiary uppercase tracking-[1.5px] text-[10px]">
                            <FaPlus className="text-[9px]" /> Add record
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}

            {/* ── MONTHLY PROFILE VIEW ────────────────────────────────────── */}
            {viewMode === 'profile' && (() => {
              const [profYear, profMonthNum] = profileMonth.split('-').map(Number);
              const daysInProfMonth = new Date(profYear, profMonthNum, 0).getDate();
              const monthLabel = new Date(profYear, profMonthNum - 1, 1)
                .toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

              // Build per-employee stats from attendance records for profileMonth
              const profRecords = attendance.filter(a => a.date.startsWith(profileMonth));

              // All active employees (optionally filtered by dept)
              const profEmps = employees.filter(e =>
                e.status === 'active' &&
                (!deptFilter || e.departmentName === deptFilter) &&
                (!search || e.name.toLowerCase().includes(search.toLowerCase()))
              );

              // Per-employee stats
              const empStats = profEmps.map(emp => {
                const recs = profRecords.filter(r => r.employeeId === emp.id);
                const present  = recs.filter(r => r.status === 'present').length;
                const late     = recs.filter(r => r.status === 'late').length;
                const absent   = recs.filter(r => r.status === 'absent').length;
                const halfDay  = recs.filter(r => r.status === 'half_day').length;
                const onLeave  = recs.filter(r => r.status === 'on_leave').length;
                const totalLateMin = recs.reduce((s, r) => s + (r.lateMinutes || 0), 0);
                const totalOT  = recs.reduce((s, r) => s + (r.overtime || 0), 0);

                // Shift-based scheduled hours for the month
                let scheduledHours = 0;
                let workedHours    = 0;
                for (let d = 1; d <= daysInProfMonth; d++) {
                  const dateStr = `${profileMonth}-${String(d).padStart(2, '0')}`;
                  const shift   = shiftMap.get(`${emp.id}:${dateStr}`);
                  if (shift) {
                    const sh = shiftHours(shift.startTime, shift.endTime, shift.breakMinutes);
                    scheduledHours += sh;
                  }
                }
                recs.forEach(r => {
                  const shift = shiftMap.get(`${r.employeeId}:${r.date}`);
                  workedHours += calcWorkingHours(r.status, shift, r.checkIn, r.checkOut);
                });

                const workingDays = present + late + halfDay;
                const attendanceRate = (present + late + halfDay) /
                  Math.max(1, present + late + absent + halfDay + onLeave);

                // Build per-day strip (for sparkline)
                const dayStrip = Array.from({ length: daysInProfMonth }, (_, i) => {
                  const dateStr = `${profileMonth}-${String(i + 1).padStart(2, '0')}`;
                  const rec = recs.find(r => r.date === dateStr);
                  if (!rec) return 'none';
                  return rec.status;
                });

                return { emp, present, late, absent, halfDay, onLeave,
                  totalLateMin, totalOT, scheduledHours, workedHours,
                  workingDays, attendanceRate, dayStrip };
              });

              // Sort: worst attendance first by default
              const sorted = [...empStats].sort((a, b) => a.attendanceRate - b.attendanceRate);

              const DOT: Record<string, string> = {
                present: 'bg-emerald-400', late: 'bg-orange-400',
                absent: 'bg-red-400', half_day: 'bg-yellow-400',
                on_leave: 'bg-purple-400', none: 'bg-gray-100',
              };

              const prevProfMonth = () => {
                const d = new Date(profYear, profMonthNum - 2, 1);
                const m = d.toISOString().slice(0, 7);
                setProfileMonth(m);
                loadAttendance({ month: m });
              };
              const nextProfMonth = () => {
                const d = new Date(profYear, profMonthNum, 1);
                const m = d.toISOString().slice(0, 7);
                setProfileMonth(m);
                loadAttendance({ month: m });
              };

              return (
                <div className="p-4 space-y-4">
                  {/* Profile month nav */}
                  <div className="flex items-center justify-between">
                    <button onClick={prevProfMonth}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors">
                      <FaChevronLeft className="text-xs" />
                    </button>
                    <div className="text-center">
                      <p className="font-primary text-lg text-gray-900">{monthLabel}</p>
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                        Monthly Attendance Profile · {profEmps.length} employees
                      </p>
                    </div>
                    <button onClick={nextProfMonth}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors">
                      <FaChevronRight className="text-xs" />
                    </button>
                  </div>

                  {/* Day-number header strip */}
                  <div className="flex gap-[2px] px-[200px]">
                    {Array.from({ length: daysInProfMonth }, (_, i) => {
                      const dow = new Date(profYear, profMonthNum - 1, i + 1).getDay();
                      const isWE = dow === 0 || dow === 6;
                      return (
                        <div key={i} className={`flex-1 text-center text-[8px] font-tertiary ${isWE ? 'text-red-400' : 'text-gray-300'}`}>
                          {i + 1}
                        </div>
                      );
                    })}
                  </div>

                  {/* Employee rows */}
                  {sorted.length === 0 ? (
                    <div className="py-12 text-center text-gray-300">
                      <FaUsers className="text-4xl mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No employees match filters</p>
                    </div>
                  ) : sorted.map(s => (
                    <div key={s.emp.id}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition-all cursor-pointer
                        ${profileEmpId === s.emp.id ? 'border-accent bg-accent/5 shadow-md' : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'}`}
                      onClick={() => setProfileEmpId(profileEmpId === s.emp.id ? null : s.emp.id)}>

                      {/* Employee name */}
                      <div className="w-[180px] shrink-0 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-accent/20 text-accent text-xs font-bold flex items-center justify-center shrink-0">
                          {s.emp.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-800 truncate">{s.emp.name}</p>
                          <p className="text-[9px] text-gray-400 truncate">{s.emp.departmentName}</p>
                        </div>
                      </div>

                      {/* Day-by-day sparkline strip */}
                      <div className="flex gap-[2px] flex-1 min-w-0">
                        {s.dayStrip.map((status, i) => (
                          <div key={i} title={`Day ${i + 1}: ${status}`}
                            className={`flex-1 h-5 rounded-sm ${DOT[status] ?? 'bg-gray-100'}`} />
                        ))}
                      </div>

                      {/* Stats pills */}
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="text-[9px] font-tertiary px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 whitespace-nowrap">
                          ✓ {s.present + s.late}
                        </span>
                        {s.absent > 0 && (
                          <span className="text-[9px] font-tertiary px-2 py-0.5 rounded-full bg-red-100 text-red-600 whitespace-nowrap">
                            ✕ {s.absent}
                          </span>
                        )}
                        {s.halfDay > 0 && (
                          <span className="text-[9px] font-tertiary px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 whitespace-nowrap">
                            ½ {s.halfDay}
                          </span>
                        )}
                        {s.late > 0 && (
                          <span className="text-[9px] font-tertiary px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 whitespace-nowrap">
                            ⏰ {s.totalLateMin}m
                          </span>
                        )}
                        {/* Policy deduction pill */}
                        {(() => {
                          const lateDed = s.totalLateMin > hrConfig.lateGracePeriod
                            ? Math.max(0, s.totalLateMin - hrConfig.lateGracePeriod) * hrConfig.lateDeductionPerMinute : 0;
                          const absDed  = s.absent * hrConfig.absenceDeductionPerDay;
                          const total   = lateDed + absDed;
                          return total > 0 ? (
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 whitespace-nowrap">
                              −{total.toLocaleString()} ETB
                            </span>
                          ) : null;
                        })()}
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap
                          ${s.attendanceRate >= 0.9 ? 'bg-emerald-100 text-emerald-700' :
                            s.attendanceRate >= 0.7 ? 'bg-amber-100 text-amber-700' :
                            'bg-red-100 text-red-600'}`}>
                          {Math.round(s.attendanceRate * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Expanded employee detail */}
                  {profileEmpId !== null && (() => {
                    const s = empStats.find(e => e.emp.id === profileEmpId);
                    if (!s) return null;
                    const empRecs = profRecords
                      .filter(r => r.employeeId === profileEmpId)
                      .sort((a, b) => a.date.localeCompare(b.date));
                    return (
                      <div className="border border-accent/20 rounded-2xl overflow-hidden bg-accent/5 mt-2">
                        <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-accent/10">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-accent/20 text-accent font-bold text-sm flex items-center justify-center">
                              {s.emp.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-primary text-base text-gray-900">{s.emp.name}</p>
                              <p className="text-xs text-gray-400">{s.emp.departmentName} · {s.emp.positionTitle}</p>
                            </div>
                          </div>
                          <button onClick={() => setProfileEmpId(null)}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100">
                            <FaTimes className="text-xs" />
                          </button>
                        </div>

                        {/* Stats grid */}
                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 p-4">
                          {[
                            { label:'Present',     value: s.present,                        color:'text-emerald-600', bg:'bg-emerald-50' },
                            { label:'Late',        value: s.late,                           color:'text-orange-500',  bg:'bg-orange-50'  },
                            { label:'Absent',      value: s.absent,                         color:'text-red-600',     bg:'bg-red-50'     },
                            { label:'Half Day',    value: s.halfDay,                        color:'text-yellow-600',  bg:'bg-yellow-50'  },
                            { label:'On Leave',    value: s.onLeave,                        color:'text-purple-600',  bg:'bg-purple-50'  },
                            { label:'Late Mins',   value: `${s.totalLateMin}m`,             color:'text-orange-500',  bg:'bg-orange-50'  },
                            { label:'Overtime',    value: `${s.totalOT.toFixed(1)}h`,       color:'text-emerald-600', bg:'bg-emerald-50' },
                            { label:'Worked Hrs',  value: `${s.workedHours.toFixed(1)}h`,   color:'text-accent',      bg:'bg-accent/10'  },
                            { label:'Late Deduct', value: `${s.totalLateMin > hrConfig.lateGracePeriod ? Math.max(0, s.totalLateMin - hrConfig.lateGracePeriod) * hrConfig.lateDeductionPerMinute : 0} ETB`, color:'text-red-600', bg:'bg-red-50' },
                            { label:'Abs Deduct',  value: `${s.absent * hrConfig.absenceDeductionPerDay} ETB`,  color:'text-red-700', bg:'bg-red-50'  },
                          ].map(k => (
                            <div key={k.label} className={`${k.bg} rounded-xl px-3 py-2.5 text-center`}>
                              <p className={`font-primary text-xl ${k.color}`}>{k.value}</p>
                              <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-500 mt-0.5">{k.label}</p>
                            </div>
                          ))}
                        </div>

                        {/* Attendance rate bar */}
                        <div className="px-4 pb-2">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-500">Attendance Rate</span>
                            <span className={`text-xs font-bold ${s.attendanceRate >= 0.9 ? 'text-emerald-600' : s.attendanceRate >= 0.7 ? 'text-amber-600' : 'text-red-500'}`}>
                              {Math.round(s.attendanceRate * 100)}%
                            </span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-700
                              ${s.attendanceRate >= 0.9 ? 'bg-emerald-500' : s.attendanceRate >= 0.7 ? 'bg-amber-400' : 'bg-red-500'}`}
                              style={{ width: `${Math.round(s.attendanceRate * 100)}%` }} />
                          </div>
                        </div>

                        {/* Daily records */}
                        <div className="divide-y divide-accent/10 max-h-64 overflow-y-auto">
                          {empRecs.length === 0 ? (
                            <p className="text-center text-gray-400 text-sm py-6">No records for this month</p>
                          ) : empRecs.map(r => {
                            const shift = shiftMap.get(`${r.employeeId}:${r.date}`);
                            const dLabel = new Date(r.date + 'T12:00:00').toLocaleDateString('en-US', { weekday:'short', day:'numeric', month:'short' });
                            return (
                              <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 bg-white/60 hover:bg-white transition-colors">
                                <p className="text-xs text-gray-500 w-28 shrink-0">{dLabel}</p>
                                {shift && (
                                  <span className={`text-[9px] text-white font-tertiary px-2 py-0.5 rounded-full ${shift.color} shrink-0`}>
                                    {shift.shiftName}
                                  </span>
                                )}
                                <span className={`text-[9px] font-tertiary uppercase px-2 py-0.5 rounded-full ${STATUS_COLOR[r.status] ?? 'bg-gray-100 text-gray-500'} shrink-0`}>
                                  {r.status.replace('_', ' ')}
                                </span>
                                <p className="text-xs text-gray-400 ml-auto shrink-0">
                                  {r.checkIn ? fmt12(r.checkIn) : '--:--'} → {r.checkOut ? fmt12(r.checkOut) : '--:--'}
                                  {r.workingHours > 0 ? ` · ${r.workingHours.toFixed(1)}h` : ''}
                                  {r.lateMinutes > 0 ? <span className="text-red-500 ml-1">+{r.lateMinutes}m late</span> : null}
                                  {r.overtime > 0 ? <span className="text-emerald-600 ml-1">+{r.overtime.toFixed(1)}h OT</span> : null}
                                </p>
                                {/* Quick half-day toggle */}
                                {r.status !== 'half_day' && (r.status === 'present' || r.status === 'late') && (
                                  <button
                                    title="Mark as half-day"
                                    onClick={e => {
                                      e.stopPropagation();
                                      const shift2 = shiftMap.get(`${r.employeeId}:${r.date}`);
                                      const hrs = calcWorkingHours('half_day', shift2, r.checkIn, r.checkOut);
                                      editAttendance(r.id, { status: 'half_day', workingHours: hrs });
                                    }}
                                    className="ml-2 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 border border-yellow-300 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors shrink-0 flex items-center gap-1">
                                    <FaAdjust className="text-[8px]" /> ½ day
                                  </button>
                                )}
                                {r.status === 'half_day' && (
                                  <button
                                    title="Restore to present"
                                    onClick={e => {
                                      e.stopPropagation();
                                      const shift2 = shiftMap.get(`${r.employeeId}:${r.date}`);
                                      const hrs = calcWorkingHours('present', shift2, r.checkIn, r.checkOut);
                                      editAttendance(r.id, { status: 'present', workingHours: hrs });
                                    }}
                                    className="ml-2 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 border border-emerald-300 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors shrink-0 flex items-center gap-1">
                                    <FaCheck className="text-[8px]" /> full
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Legend */}
                        <div className="flex items-center gap-4 px-4 py-3 bg-white border-t border-accent/10 text-[10px] text-gray-400 font-tertiary flex-wrap">
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" /> Present</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-orange-400 inline-block" /> Late</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block" /> Absent</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-yellow-400 inline-block" /> Half Day</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-purple-400 inline-block" /> Leave</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-gray-100 inline-block border border-gray-200" /> No record</span>
                          <span className="ml-auto">Click ½ day to toggle half-shift for any record</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Summary row */}
                  {sorted.length > 0 && (
                    <div className="flex flex-wrap gap-6 bg-gray-50 border border-gray-100 rounded-2xl px-5 py-3 text-center">
                      {[
                        { label:'Avg Attendance', value:`${Math.round(sorted.reduce((s,e)=>s+e.attendanceRate,0)/sorted.length*100)}%`, color:'text-accent' },
                        { label:'Total Present',  value: sorted.reduce((s,e)=>s+e.present+e.late,0),            color:'text-emerald-600' },
                        { label:'Total Absent',   value: sorted.reduce((s,e)=>s+e.absent,0),                    color:'text-red-500'     },
                        { label:'Total Half-Day', value: sorted.reduce((s,e)=>s+e.halfDay,0),                   color:'text-yellow-600'  },
                        { label:'Total OT hrs',   value:`${sorted.reduce((s,e)=>s+e.totalOT,0).toFixed(1)}h`,   color:'text-emerald-600' },
                        { label:'Total Late mins', value:`${sorted.reduce((s,e)=>s+e.totalLateMin,0)}m`,        color:'text-orange-500'  },
                        {
                          label:'Late Deductions',
                          value:`${sorted.reduce((s,e) => {
                            const chargeable = Math.max(0, e.totalLateMin - hrConfig.lateGracePeriod);
                            return s + chargeable * hrConfig.lateDeductionPerMinute;
                          }, 0).toLocaleString()} ETB`,
                          color:'text-red-600',
                        },
                        {
                          label:'Absent Deductions',
                          value:`${(sorted.reduce((s,e)=>s+e.absent,0) * hrConfig.absenceDeductionPerDay).toLocaleString()} ETB`,
                          color:'text-red-700',
                        },
                      ].map(k => (
                        <div key={k.label}>
                          <p className={`font-primary text-xl ${k.color}`}>{k.value}</p>
                          <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{k.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ── TABLE VIEW ──────────────────────────────────────────────── */}
            {viewMode === 'table' && <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Employee', 'Dept',
                    ...(dateMode !== 'today' ? ['Date'] : ['Shift', 'Sched.']),
                    'Check-In', 'Lunch Out 🍽', 'Lunch In 🍽', 'Check-Out', 'Hrs', 'Late', 'OT', 'Status', 'Source', 'Note', ''
                  ].map(h => (
                    <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap sticky top-0 bg-gray-50 z-10 border-b border-gray-100">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && missingEmployees.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={14} className="text-center py-16 text-gray-300">
                      <FaCalendarAlt className="text-4xl mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No attendance records match the selected filters.</p>
                    </td>
                  </tr>
                ) : loading && filtered.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="text-center py-16 text-gray-300">
                      <FaSyncAlt className="text-3xl mx-auto mb-2 opacity-40 animate-spin" />
                      <p className="text-sm">Loading records…</p>
                    </td>
                  </tr>
                ) : (
                  <>
                    {/* ── Date-grouped section headers (week/month/custom mode) ── */}
                    {dateMode !== 'today' ? (() => {
                      // Group filtered records by date
                      const dateGroups = new Map<string, typeof filtered>();
                      filtered.forEach(a => {
                        if (!dateGroups.has(a.date)) dateGroups.set(a.date, []);
                        dateGroups.get(a.date)!.push(a);
                      });
                      const sortedDates = [...dateGroups.keys()].sort((a, b) => b.localeCompare(a));
                      const todayDate  = todayStr();

                      return sortedDates.map(date => {
                        const dayRecs = dateGroups.get(date)!;
                        const dObj    = new Date(date + 'T12:00:00');
                        const dayName = dObj.toLocaleDateString('en-US', { weekday:'long' });
                        const dayNum  = dObj.toLocaleDateString('en-US', { day:'numeric', month:'short' });
                        const isToday = date === todayDate;
                        const isWeekend = [0, 6].includes(dObj.getDay());
                        const pCount  = dayRecs.filter(r => r.status === 'present').length;
                        const lCount  = dayRecs.filter(r => r.status === 'late').length;
                        const aCount  = dayRecs.filter(r => r.status === 'absent').length;
                        const oCount  = dayRecs.filter(r => r.status === 'on_leave').length;
                        const totalHrs = dayRecs.reduce((s, r) => s + r.workingHours, 0);
                        const totalOt  = dayRecs.reduce((s, r) => s + r.overtime, 0);

                        return (
                          <React.Fragment key={date}>
                            {/* ── Date section header ───────────────────────── */}
                            <tr className={`border-t-2 ${isToday ? 'border-accent' : 'border-gray-200'}`}>
                              <td colSpan={14} className={`px-4 py-2.5 ${isToday ? 'bg-accent/5' : isWeekend ? 'bg-red-50/40' : 'bg-gray-50/80'}`}>
                                <div className="flex items-center gap-3 flex-wrap">
                                  {/* Day pill */}
                                  <div className={`flex items-center gap-2 ${isToday ? 'text-accent' : isWeekend ? 'text-red-500' : 'text-gray-700'}`}>
                                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-primary text-sm font-bold shrink-0 ${isToday ? 'bg-accent text-white' : isWeekend ? 'bg-red-100 text-red-500' : 'bg-gray-200 text-gray-600'}`}>
                                      {dObj.getDate()}
                                    </span>
                                    <div>
                                      <span className="font-semibold text-sm">{dayName}</span>
                                      <span className="text-gray-400 text-xs ml-2">{dayNum}</span>
                                      {isToday && <span className="ml-2 text-[9px] font-tertiary uppercase tracking-[2px] bg-accent text-white px-2 py-0.5 rounded-full">Today</span>}
                                      {isWeekend && !isToday && <span className="ml-2 text-[9px] font-tertiary uppercase tracking-[2px] bg-red-100 text-red-500 px-2 py-0.5 rounded-full">Weekend</span>}
                                      {/* Holiday badge */}
                                      {(() => {
                                        const di = getDayType(date);
                                        return di.type === 'holiday' ? (
                                          <span className="ml-2 text-[9px] font-tertiary uppercase tracking-[2px] bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full">
                                            🎉 {di.name ?? 'Holiday'}
                                          </span>
                                        ) : null;
                                      })()}
                                    </div>
                                  </div>
                                  {/* Daily summary chips */}
                                  <div className="flex items-center gap-2 ml-auto flex-wrap">
                                    <span className="text-[10px] text-gray-400">{dayRecs.length} record{dayRecs.length!==1?'s':''}</span>
                                    {pCount > 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-100 text-emerald-700">{pCount} Present</span>}
                                    {lCount > 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-orange-100 text-orange-600">{lCount} Late</span>}
                                    {aCount > 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-red-100 text-red-600">{aCount} Absent</span>}
                                    {oCount > 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-purple-100 text-purple-600">{oCount} Leave</span>}
                                    {totalHrs > 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-blue-100 text-blue-600">{totalHrs.toFixed(1)}h worked</span>}
                                    {totalOt > 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-accent/10 text-accent">{totalOt.toFixed(1)}h OT</span>}
                                  </div>
                                </div>
                              </td>
                            </tr>
                            {/* ── Records for this date ─────────────────────── */}
                            {dayRecs.map(a => {
                              const shiftInfo  = shiftMap.get(`${a.employeeId}:${a.date}`);
                              const diffInfo   = shiftInfo ? shiftDiffLabel(a.checkIn, shiftInfo.startTime) : null;
                              const isEditing  = editingId === a.id;
                              const dayInfo    = getDayType(a.date);
                              const isDayOff   = dayInfo.type !== 'workday';
                              return (
                                <tr key={a.id} className={`border-t border-gray-50/80 transition-colors ${
                                  isDayOff && a.status === 'absent'  ? 'bg-blue-50/20' :
                                  a.status === 'absent'              ? 'bg-red-50/30' :
                                  a.status === 'late' && a.lateMinutes > hrConfig.lateGracePeriod ? 'bg-orange-50/30' :
                                  a.status === 'late'                ? 'bg-amber-50/20' :
                                  'hover:bg-gray-50/50'}`}>
                                  {/* Employee */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <div className="w-7 h-7 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0 overflow-hidden">
                                        {employees.find(e=>e.id===a.employeeId)?.photo
                                          ? <img src={employees.find(e=>e.id===a.employeeId)!.photo!} alt="" className="w-full h-full object-cover" />
                                          : a.employeeName.charAt(0)}
                                      </div>
                                      <span className="font-medium text-gray-800 text-xs">{a.employeeName}</span>
                                    </div>
                                  </td>
                                  {/* Dept */}
                                  <td className="px-4 py-2.5 text-xs text-gray-400 whitespace-nowrap">{a.department}</td>
                                  {/* Date — hidden in today mode, shown in week/month */}
                                  <td className="px-4 py-2.5 text-xs text-gray-400 whitespace-nowrap">{a.date}</td>
                                  {/* Check-In (always shown) */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    {isEditing ? (
                                      <TimePicker12 value={editForm.checkIn} onChange={v=>setEditForm(f=>({...f,checkIn:v}))} />
                                    ) : (
                                      <span className="text-xs font-mono font-semibold text-emerald-700">{a.checkIn ? fmt12(a.checkIn) : '—'}</span>
                                    )}
                                    {!isEditing && diffInfo && <span className={`ml-1 text-[9px] font-semibold ${diffInfo.cls}`}>{diffInfo.label}</span>}
                                  </td>
                                  {/* Lunch Out — only for split-session shifts */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    {shiftInfo?.splitSession ? (
                                      isEditing ? (
                                        <TimePicker12 value={editForm.lunchOut} onChange={v=>setEditForm(f=>({...f,lunchOut:v}))} />
                                      ) : (
                                        <span className="text-xs font-mono text-orange-500">{a.lunchOut ? fmt12(a.lunchOut) : '—'}</span>
                                      )
                                    ) : (
                                      isEditing
                                        ? <span className="text-gray-200 text-xs px-2">—</span>
                                        : <span className="text-gray-200 text-xs">—</span>
                                    )}
                                  </td>
                                  {/* Lunch In — only for split-session shifts */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    {shiftInfo?.splitSession ? (
                                      isEditing ? (
                                        <TimePicker12 value={editForm.lunchIn} onChange={v=>setEditForm(f=>({...f,lunchIn:v}))} />
                                      ) : (
                                        <span className="text-xs font-mono text-blue-500">{a.lunchIn ? fmt12(a.lunchIn) : '—'}</span>
                                      )
                                    ) : (
                                      isEditing
                                        ? <span className="text-gray-200 text-xs px-2">—</span>
                                        : <span className="text-gray-200 text-xs">—</span>
                                    )}
                                  </td>
                                  {/* Check-Out (always shown) */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    {isEditing ? (
                                      <TimePicker12 value={editForm.checkOut} onChange={v=>setEditForm(f=>({...f,checkOut:v}))} />
                                    ) : (
                                      <span className={`text-xs font-mono font-semibold ${shiftInfo?.splitSession ? 'text-red-600' : 'text-gray-700'}`}>{a.checkOut ? fmt12(a.checkOut) : '—'}</span>
                                    )}
                                  </td>
                                  {/* Hrs */}
                                  <td className="px-4 py-2.5 text-xs text-gray-600 whitespace-nowrap">{a.workingHours > 0 ? `${a.workingHours.toFixed(1)}h` : '—'}</td>
                                  {/* Late */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    {a.lateMinutes > 0 ? (
                                      <div className="flex flex-col gap-0.5">
                                        <span className={`text-[10px] font-semibold ${a.lateMinutes > hrConfig.lateGracePeriod ? 'text-red-500' : 'text-orange-400'}`}>
                                          {a.lateMinutes}m
                                        </span>
                                        {lateDeduction(a.lateMinutes) > 0 && (
                                          <span className="text-[9px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                            −{lateDeduction(a.lateMinutes)} ETB
                                          </span>
                                        )}
                                        {a.lateMinutes <= hrConfig.lateGracePeriod && (
                                          <span className="text-[9px] text-amber-500 bg-amber-50 px-1.5 py-0.5 rounded-full">grace</span>
                                        )}
                                      </div>
                                    ) : <span className="text-gray-300 text-xs">—</span>}
                                  </td>
                                  {/* OT */}
                                  <td className="px-4 py-2.5 whitespace-nowrap">
                                    {a.overtime > 0 ? (
                                      <div className="flex flex-col gap-0.5">
                                        <span className={`text-[10px] font-semibold ${otQualifies(a.overtime) ? 'text-emerald-600' : 'text-gray-400'}`}>
                                          {a.overtime.toFixed(1)}h
                                        </span>
                                        {otQualifies(a.overtime) ? (
                                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                            +{hrConfig.overtimeRate}%
                                          </span>
                                        ) : (
                                          <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                            &lt;{hrConfig.overtimeMinMinutes}m
                                          </span>
                                        )}
                                      </div>
                                    ) : <span className="text-gray-300 text-xs">—</span>}
                                  </td>
                                  {/* Status */}
                                  <td className="px-4 py-2.5">
                                    {isEditing ? (
                                      <select value={editForm.status} onChange={e=>setEditForm(f=>({...f,status:e.target.value as any}))} className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent bg-white">
                                        {['present','late','absent','on_leave','half_day'].map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
                                      </select>
                                    ) : (
                                      <div className="flex flex-col gap-0.5">
                                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${STATUS_COLOR[a.status]||'bg-gray-100 text-gray-500'}`}>
                                          {a.status.replace('_',' ')}
                                        </span>
                                        {/* Day-off badge on absent records — suppresses deduction */}
                                        {a.status === 'absent' && isDayOff && (
                                          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
                                            dayInfo.type === 'weekend' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'
                                          }`}>
                                            {dayInfo.type === 'weekend' ? 'Weekend' : dayInfo.name ?? 'Holiday'} · no deduct
                                          </span>
                                        )}
                                        {/* Absent deduction on working days */}
                                        {a.status === 'absent' && !isDayOff && (
                                          <span className="text-[9px] font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                            −{hrConfig.absenceDeductionPerDay} ETB
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                  {/* Source */}
                                  <td className="px-4 py-2.5">
                                    {a.note?.startsWith('Auto-recorded:') ? (
                                      <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">👑 Auto</span>
                                    ) : (
                                      <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${a.source==='fingerprint'?'bg-blue-100 text-blue-600':a.source==='rfid'?'bg-purple-100 text-purple-600':'bg-gray-100 text-gray-500'}`}>{a.source}</span>
                                    )}
                                    {a.edited && <span className="ml-1 text-[8px] bg-yellow-100 text-yellow-600 px-1 py-0.5 rounded font-tertiary uppercase">edited</span>}
                                  </td>
                                  {/* Note */}
                                  <td className="px-4 py-2.5 text-xs text-gray-400 max-w-[120px] truncate">
                                    {isEditing ? (
                                      <input value={editForm.note} onChange={e=>setEditForm(f=>({...f,note:e.target.value}))} className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent w-full" placeholder="Note..." />
                                    ) : a.note || '—'}
                                  </td>
                                  {/* Actions */}
                                  <td className="px-4 py-2.5">
                                    <div className="flex gap-1">
                                      {isEditing ? (
                                        <>
                                          <button onClick={() => saveEdit(a)} className="w-6 h-6 rounded-lg flex items-center justify-center text-emerald-500 hover:bg-emerald-50 transition-colors"><FaSave className="text-[10px]" /></button>
                                          <button onClick={() => setEditingId(null)} className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors"><FaTimes className="text-[10px]" /></button>
                                        </>
                                      ) : (
                                        <>
                                          <button onClick={() => startEdit(a)} className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-300 hover:text-accent hover:bg-accent/10 transition-colors"><FaEdit className="text-[10px]" /></button>
                                          <button onClick={() => setConfirmDelete(a.id)} className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"><FaTrash className="text-[10px]" /></button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        );
                      });
                    })() : (
                      /* ── TODAY mode: no date grouping, existing rows ── */
                      <>
                    {/* Existing records */}
                    {filtered.map(a => {
                      const shiftInfo = shiftMap.get(`${a.employeeId}:${a.date}`);
                      const diffInfo  = shiftInfo ? shiftDiffLabel(a.checkIn, shiftInfo.startTime) : null;
                      const isEditing = editingId === a.id;

                      return (
                        <tr key={a.id} className={`border-t border-gray-50 transition-colors ${
                          a.status === 'absent' ? 'bg-red-50/30' :
                          a.status === 'late' && a.lateMinutes > hrConfig.lateGracePeriod ? 'bg-orange-50/30' :
                          a.status === 'late' ? 'bg-amber-50/20' :
                          'hover:bg-gray-50/50'
                        }`}>
                          {/* Name */}
                          <td className="px-4 py-3 font-medium whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0">
                                {a.employeeName.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-800">{a.employeeName}</p>
                                {a.edited && <span className="text-[9px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">edited</span>}
                              </div>
                            </div>
                          </td>
                          {/* Dept */}
                          <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{a.department}</td>
                          {/* Date (range modes) */}
                          {dateMode !== 'today' && (
                            <td className="px-4 py-3 text-xs text-gray-500">{a.date}</td>
                          )}
                          {/* Shift / scheduled (today mode) */}
                          {dateMode === 'today' && (<>
                            <td className="px-4 py-3">
                              {shiftInfo
                                ? <span className={`text-[9px] font-tertiary uppercase px-2 py-1 rounded-full text-white ${shiftInfo.color}`}>{shiftInfo.shiftName}</span>
                                : <span className="text-gray-300 text-xs">—</span>}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500">
                              {shiftInfo ? <span className="flex items-center gap-1"><FaClock className="text-[9px] text-gray-400" />{fmt12(shiftInfo.startTime)}</span> : '—'}
                            </td>
                          </>)}

                          {/* Editing row */}
                          {isEditing ? (
                            <>
                              <td className="px-2 py-2">
                                <TimePicker12 value={editForm.checkIn}
                                  onChange={v => setEditForm(f => ({ ...f, checkIn: v }))} />
                              </td>
                              <td className="px-2 py-2">
                                <TimePicker12 value={editForm.checkOut}
                                  onChange={v => setEditForm(f => ({ ...f, checkOut: v }))} />
                              </td>
                              {/* Live hours preview — shift-based */}
                              <td className="px-2 py-2 text-xs text-accent font-medium whitespace-nowrap">
                                {(() => {
                                  const shift = shiftMap.get(`${a.employeeId}:${a.date}`);
                                  const hrs = calcWorkingHours(editForm.status, shift, editForm.checkIn || null, editForm.checkOut || null);
                                  return hrs > 0 ? `${hrs}h` : '—';
                                })()}
                              </td>
                              <td className="px-2 py-2 text-xs text-red-400">
                                {editForm.checkIn && shiftMap.get(`${a.employeeId}:${a.date}`)
                                  ? `${calcLateMinutes(editForm.checkIn, shiftMap.get(`${a.employeeId}:${a.date}`)!.startTime)}m`
                                  : '—'}
                              </td>
                              <td className="px-2 py-2 text-xs text-emerald-600">
                                {(() => {
                                  const shift = shiftMap.get(`${a.employeeId}:${a.date}`);
                                  const ot = calcOvertime(editForm.checkOut || null, shift);
                                  return ot > 0 ? `${ot.toFixed(1)}h` : '—';
                                })()}
                              </td>
                              <td className="px-2 py-2">
                                <select value={editForm.status}
                                  onChange={e => setEditForm(f => ({ ...f, status: e.target.value as AttendanceRecord['status'] }))}
                                  className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent">
                                  <option value="present">Present</option>
                                  <option value="late">Late</option>
                                  <option value="absent">Absent</option>
                                  <option value="on_leave">On Leave</option>
                                  <option value="half_day">½ Half Day</option>
                                </select>
                                {/* Quick half-day shortcut pill */}
                                {editForm.status !== 'half_day' && (editForm.status === 'present' || editForm.status === 'late') && (
                                  <button type="button"
                                    onClick={() => setEditForm(f => ({ ...f, status: 'half_day' }))}
                                    className="mt-1 flex items-center gap-1 text-[9px] font-tertiary uppercase px-2 py-0.5 border border-yellow-300 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors">
                                    <FaAdjust className="text-[8px]" /> ½ day
                                  </button>
                                )}
                                {editForm.status === 'half_day' && (
                                  <button type="button"
                                    onClick={() => setEditForm(f => ({ ...f, status: 'present' }))}
                                    className="mt-1 flex items-center gap-1 text-[9px] font-tertiary uppercase px-2 py-0.5 border border-emerald-300 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                                    <FaCheck className="text-[8px]" /> full
                                  </button>
                                )}
                              </td>
                              <td className="px-2 py-2 text-xs text-gray-400">{a.source}</td>
                              <td className="px-2 py-2">
                                <input value={editForm.note}
                                  onChange={e => setEditForm(f => ({ ...f, note: e.target.value }))}
                                  placeholder="Note…"
                                  className="border border-gray-200 rounded-lg px-2 py-1 text-xs w-28 focus:outline-none focus:border-accent" />
                              </td>
                              <td className="px-2 py-2">
                                <div className="flex gap-1">
                                  <button onClick={() => saveEdit(a)} title="Save"
                                    className="w-7 h-7 bg-emerald-500 text-white rounded-lg flex items-center justify-center hover:bg-emerald-600 transition-colors">
                                    <FaSave className="text-xs" />
                                  </button>
                                  <button onClick={() => setEditingId(null)} title="Cancel"
                                    className="w-7 h-7 bg-gray-200 text-gray-600 rounded-lg flex items-center justify-center hover:bg-gray-300 transition-colors">
                                    <FaTimes className="text-xs" />
                                  </button>
                                </div>
                              </td>
                            </>
                          ) : (
                            /* Normal row */
                            <>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="font-mono font-semibold text-emerald-700 text-xs">{a.checkIn ? fmt12(a.checkIn) : '—'}</span>
                                {diffInfo && a.checkIn && (
                                  <span className={`ml-1.5 text-[9px] font-medium ${diffInfo.cls}`}>({diffInfo.label})</span>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {shiftInfo?.splitSession
                                  ? <span className="font-mono text-orange-500 text-xs">{a.lunchOut ? fmt12(a.lunchOut) : '—'}</span>
                                  : <span className="text-gray-200 text-xs">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {shiftInfo?.splitSession
                                  ? <span className="font-mono text-blue-500 text-xs">{a.lunchIn ? fmt12(a.lunchIn) : '—'}</span>
                                  : <span className="text-gray-200 text-xs">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`font-mono font-semibold text-xs ${shiftInfo?.splitSession ? 'text-red-600' : 'text-gray-700'}`}>{a.checkOut ? fmt12(a.checkOut) : '—'}</span>
                              </td>
                              <td className="px-4 py-3 text-accent font-medium">{a.workingHours > 0 ? `${a.workingHours}h` : '—'}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {a.lateMinutes > 0 ? (
                                  <div className="flex flex-col gap-0.5">
                                    <span className={`text-xs font-semibold ${a.lateMinutes > hrConfig.lateGracePeriod ? 'text-red-500' : 'text-orange-400'}`}>
                                      {a.lateMinutes}m
                                    </span>
                                    {lateDeduction(a.lateMinutes) > 0 && (
                                      <span className="text-[9px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                        −{lateDeduction(a.lateMinutes)} ETB
                                      </span>
                                    )}
                                    {a.lateMinutes <= hrConfig.lateGracePeriod && (
                                      <span className="text-[9px] text-amber-500 bg-amber-50 px-1.5 py-0.5 rounded-full">grace</span>
                                    )}
                                  </div>
                                ) : <span className="text-gray-300 text-xs">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {a.overtime > 0 ? (
                                  <div className="flex flex-col gap-0.5">
                                    <span className={`text-xs font-semibold ${otQualifies(a.overtime) ? 'text-emerald-600' : 'text-gray-400'}`}>
                                      {a.overtime.toFixed(1)}h
                                    </span>
                                    {otQualifies(a.overtime) ? (
                                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                        +{hrConfig.overtimeRate}% rate
                                      </span>
                                    ) : (
                                      <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                        &lt;{hrConfig.overtimeMinMinutes}m min
                                      </span>
                                    )}
                                  </div>
                                ) : <span className="text-gray-300 text-xs">—</span>}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${STATUS_COLOR[a.status]}`}>
                                  {a.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-400 capitalize">{a.source}</td>
                              <td className="px-4 py-3 text-xs text-gray-500 max-w-[120px] truncate" title={a.note}>{a.note || '—'}</td>
                              <td className="px-4 py-3">
                                <div className="flex gap-1">
                                  <button onClick={() => startEdit(a)} title="Edit"
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
                                    <FaEdit className="text-xs" />
                                  </button>
                                  <button onClick={() => setConfirmDelete(a.id)} title="Delete"
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                                    <FaTrash className="text-xs" />
                                  </button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}

                    {/* Missing employees — today only */}
                    {missingEmployees.map(emp => {
                      const shiftInfo = shiftMap.get(`${emp.id}:${todayStr()}`);
                      const today      = todayStr();
                      const dayInfo    = getDayType(today);
                      const isWorking  = dayInfo.type === 'workday';

                      // (rowBg computed below via rowBgFinal)

                      // Day-type badge
                      const dayBadge =
                        dayInfo.type === 'weekend' ? (
                          <span className="text-[9px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full font-tertiary uppercase">
                            Weekend
                          </span>
                        ) : dayInfo.type === 'holiday' ? (
                          <span className="text-[9px] bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded-full font-tertiary uppercase" title={dayInfo.name}>
                            Holiday{dayInfo.name ? ` · ${dayInfo.name}` : ''}
                          </span>
                        ) : (
                          <span className="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-tertiary uppercase">
                            No record
                          </span>
                        );

                      // Shift badge or "no shift" with day-aware context
                      const hasShift = !!shiftInfo;
                      const shiftBadge = hasShift ? (
                        <span className={`text-[9px] font-tertiary uppercase px-2 py-1 rounded-full text-white ${shiftInfo!.color}`}>
                          {shiftInfo!.shiftName}
                        </span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <span className="text-gray-400 text-xs">No shift</span>
                          <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
                            No deduction
                          </span>
                        </div>
                      );

                      // Row bg: holidays = everyone gets paid (green tones), those with shift get extra green
                      const rowBgFinal =
                        !isWorking && dayInfo.type === 'weekend' && hasShift ? 'bg-emerald-50/40' :   // Weekend + shift = OT pay
                        !isWorking && dayInfo.type === 'weekend' && !hasShift ? 'bg-blue-50/30' :     // Weekend + no shift = base pay
                        !isWorking && dayInfo.type === 'holiday' && hasShift ? 'bg-emerald-100/50' :  // Holiday + shift = base + OT!
                        !isWorking && dayInfo.type === 'holiday' && !hasShift ? 'bg-emerald-50/30' :  // Holiday + no shift = base pay
                        !hasShift  ? 'bg-gray-50/40' :           // Working day + no shift → neutral gray
                        'bg-red-50/40';                           // Working day + shift = truly absent

                      // Status + payment cell with new policy:
                      // Holiday: Everyone gets paid, those with shift get OT bonus
                      const statusCell = !isWorking ? (
                        // Weekend or holiday
                        dayInfo.type === 'weekend' ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[9px] font-tertiary uppercase px-2 py-1 rounded-full bg-blue-100 text-blue-600">weekend</span>
                            <span className="text-[9px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-full whitespace-nowrap font-semibold">
                              {hasShift ? `✓ paid + ${hrConfig.holidayOvertimeRate}% OT` : '✓ base pay'}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[9px] font-tertiary uppercase px-2 py-1 rounded-full bg-purple-100 text-purple-600">holiday</span>
                            <span className="text-[9px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full whitespace-nowrap font-bold">
                              {hasShift ? `✓ paid + ${hrConfig.holidayOvertimeRate}% OT` : '✓ base pay'}
                            </span>
                          </div>
                        )
                      ) : !hasShift ? (
                        // Working day but no shift assigned → no deduction
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] font-tertiary uppercase px-2 py-1 rounded-full bg-gray-100 text-gray-500">no shift</span>
                          <span className="text-[9px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">no deduction</span>
                        </div>
                      ) : (
                        // Working day + has shift → deduction applies
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] font-tertiary uppercase px-2 py-1 rounded-full bg-red-100 text-red-600">absent</span>
                          <span className="text-[9px] font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                            −{hrConfig.absenceDeductionPerDay} ETB
                          </span>
                        </div>
                      );

                      return (
                        <tr key={`missing-${emp.id}`} className={`border-t border-gray-100 ${rowBgFinal}`}>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className={`w-7 h-7 rounded-full text-xs flex items-center justify-center font-bold shrink-0 ${
                                !isWorking && dayInfo.type === 'weekend'  ? 'bg-blue-100 text-blue-600' :
                                !isWorking && dayInfo.type === 'holiday' && hasShift ? 'bg-emerald-100 text-emerald-600' :
                                !isWorking && dayInfo.type === 'holiday' && !hasShift ? 'bg-emerald-100 text-emerald-500' :
                                !hasShift                                 ? 'bg-gray-100 text-gray-500' :
                                'bg-red-100 text-red-500'
                              }`}>
                                {!isWorking && dayInfo.type === 'holiday' && hasShift ? '✓+' : 
                                 !isWorking && dayInfo.type === 'holiday' && !hasShift ? '✓' :
                                 emp.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-700">{emp.name}</p>
                                {dayBadge}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">{emp.departmentName}</td>
                          {/* Shift */}
                          <td className="px-4 py-3">{shiftBadge}</td>
                          {/* Scheduled start */}
                          <td className="px-4 py-3 text-xs text-gray-500">
                            {hasShift
                              ? <span className="flex items-center gap-1"><FaClock className="text-[9px] text-gray-400" />{fmt12(shiftInfo!.startTime)}</span>
                              : <span className="text-gray-300">—</span>
                            }
                          </td>
                          {/* Empty time cells */}
                          <td className="px-4 py-3 text-gray-300">—</td>
                          <td className="px-4 py-3 text-gray-300">—</td>
                          <td className="px-4 py-3 text-gray-300">—</td>
                          <td className="px-4 py-3 text-gray-300">—</td>
                          <td className="px-4 py-3 text-gray-300">—</td>
                          {/* Status + conditional deduction */}
                          <td className="px-4 py-3">{statusCell}</td>
                          <td className="px-4 py-3 text-gray-300 text-xs">—</td>
                          <td className="px-4 py-3 text-gray-300 text-xs">—</td>
                          <td className="px-4 py-3">
                            {isWorking && hasShift && (
                              <button onClick={() => logMissing(emp.id)}
                                className="text-[9px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 border border-accent/30 text-accent hover:bg-accent/10 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1">
                                <FaPlus className="text-[8px]" /> Log
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                  )}
                </>
                )}
              </tbody>
            </table>}
          </div>

          {/* Legend */}
          <div className="px-5 py-3 border-t border-gray-50 bg-gray-50/60 flex flex-wrap gap-x-6 gap-y-1.5 text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" /> Red row = absent on working day</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-300 inline-block" /> Blue row = absent on weekend (no deduction)</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-300 inline-block" /> Purple row = absent on public holiday (no deduction)</span>
            <span className="flex items-center gap-1.5"><span className="text-red-500 font-bold">+Xm late</span> = arrived after shift start</span>
            <span className="flex items-center gap-1.5"><span className="text-emerald-600 font-bold">−Xm early</span> = arrived before shift start</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded bg-yellow-400 inline-block" /> Yellow badge = manually edited</span>
            <span className="flex items-center gap-1.5 text-red-500"><span className="bg-red-50 border border-red-200 rounded-full px-1.5 font-bold">−X ETB</span> = policy deduction applied</span>
            <span className="flex items-center gap-1.5 text-amber-500"><span className="bg-amber-50 border border-amber-200 rounded-full px-1.5">grace</span> = within {hrConfig.lateGracePeriod}min grace period</span>
            <span className="flex items-center gap-1.5 text-emerald-600"><span className="bg-emerald-50 border border-emerald-200 rounded-full px-1.5 font-bold">+{hrConfig.overtimeRate}%</span> = OT qualifies (≥{hrConfig.overtimeMinMinutes}min)</span>
          </div>
        </div>

        {/* Summary footer */}
        {filtered.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-4">
            <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-3">Period Summary</p>
            <div className="flex flex-wrap gap-6">
              <div className="text-center">
                <p className="font-primary text-xl text-blue-600">{counts.scheduledHours.toFixed(1)}h</p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Scheduled</p>
              </div>
              <div className="text-center">
                <p className="font-primary text-xl text-accent">{counts.workedHours.toFixed(1)}h</p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Worked</p>
              </div>
              <div className="text-center">
                <p className="font-primary text-xl text-red-500">−{counts.lostHours.toFixed(1)}h</p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Lost (Absent)</p>
              </div>
              <div className="text-center">
                <p className="font-primary text-xl text-emerald-600">+{counts.overtimeHours.toFixed(1)}h</p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Overtime</p>
              </div>
              <div className="text-center">
                <p className="font-primary text-xl text-orange-500">
                  {filtered.filter(a => a.lateMinutes > 0).reduce((s, a) => s + a.lateMinutes, 0)}m
                </p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Late Mins</p>
              </div>
              {/* Policy ETB totals inline in summary */}
              <div className="text-center border-l border-orange-100 pl-5">
                <p className="font-primary text-xl text-red-600">
                  −{filtered.reduce((s, a) => s + lateDeduction(a.lateMinutes), 0).toLocaleString()}
                </p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Late Deduct ETB</p>
              </div>
              <div className="text-center">
                <p className="font-primary text-xl text-red-700">
                  −{((filtered.filter(a => a.status === 'absent').length + (isWorkingDay(todayStr()) ? missingWithShift.length : 0)) * hrConfig.absenceDeductionPerDay).toLocaleString()}
                </p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Absent Deduct ETB</p>
              </div>
              <div className="text-center border-l border-gray-100 pl-6 ml-auto">
                <p className="font-primary text-xl text-gray-700">
                  {counts.scheduledHours > 0
                    ? `${Math.round((counts.workedHours / counts.scheduledHours) * 100)}%`
                    : '—'}
                </p>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Attendance Rate</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Policy Impact Cost Summary ──────────────────────────────────── */}
        {filtered.length > 0 && (() => {
          const totalLateDeduction   = filtered.reduce((s, a) => s + lateDeduction(a.lateMinutes), 0);
          const missingOnWorkdays    = missingEmployees.filter(emp =>
            isWorkingDay(todayStr()) && !!shiftMap.get(`${emp.id}:${todayStr()}`)
          ).length;
          const totalAbsentDeduction = filtered.filter(a => a.status === 'absent').length * hrConfig.absenceDeductionPerDay
                                     + missingOnWorkdays * hrConfig.absenceDeductionPerDay;
          const totalOtQualified     = filtered.filter(a => otQualifies(a.overtime));
          const totalOtHrs           = totalOtQualified.reduce((s, a) => s + a.overtime, 0);
          const totalDeduction       = totalLateDeduction + totalAbsentDeduction;
          const lateOverGrace        = filtered.filter(a => a.lateMinutes > hrConfig.lateGracePeriod).length;
          const lateInGrace          = filtered.filter(a => a.lateMinutes > 0 && a.lateMinutes <= hrConfig.lateGracePeriod).length;

          return (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-50 bg-gradient-to-r from-slate-700 to-slate-600">
                <div className="flex items-center gap-2">
                  <FaShieldAlt className="text-white/70 text-xs" />
                  <span className="text-white font-semibold text-sm">Policy Impact — Current Period</span>
                  <span className="text-white/50 text-[10px]">based on active HR config rules</span>
                </div>
                <Link to="/admin/hr-config" className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-[10px] font-semibold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors">
                  <FaWrench className="text-[9px]" /> Adjust Rules
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-gray-50">
                {[
                  {
                    label: 'Late Deductions',
                    value: `${totalLateDeduction.toLocaleString()} ETB`,
                    sub: `${lateOverGrace} over grace${lateInGrace > 0 ? ` · ${lateInGrace} in grace` : ''}`,
                    color: 'text-red-600', bg: 'bg-red-50', icon: FaRegClock,
                  },
                  {
                    label: 'Absence Deductions',
                    value: `${totalAbsentDeduction.toLocaleString()} ETB`,
                    sub: `${filtered.filter(a=>a.status==='absent').length + (isWorkingDay(todayStr()) ? missingWithShift.length : 0)} × ${hrConfig.absenceDeductionPerDay} ETB`,
                    color: 'text-red-700', bg: 'bg-red-50', icon: FaUserTimes,
                  },
                  {
                    label: 'Total Deductions',
                    value: `${totalDeduction.toLocaleString()} ETB`,
                    sub: 'Late + Absent combined',
                    color: 'text-red-800', bg: 'bg-red-100', icon: FaExclamationTriangle,
                  },
                  {
                    label: 'OT Eligible',
                    value: `${totalOtQualified.length} staff`,
                    sub: `≥${hrConfig.overtimeMinMinutes} min threshold`,
                    color: hrConfig.overtimeEnabled ? 'text-emerald-700' : 'text-gray-400',
                    bg: hrConfig.overtimeEnabled ? 'bg-emerald-50' : 'bg-gray-50',
                    icon: FaBolt,
                  },
                  {
                    label: 'Total OT Hours',
                    value: `${totalOtHrs.toFixed(1)} h`,
                    sub: `at ${hrConfig.overtimeRate}% rate`,
                    color: hrConfig.overtimeEnabled ? 'text-emerald-600' : 'text-gray-400',
                    bg: hrConfig.overtimeEnabled ? 'bg-emerald-50' : 'bg-gray-50',
                    icon: FaClock,
                  },
                  {
                    label: 'Policy Health',
                    value: `${counts.present + counts.late > 0 ? Math.round(((counts.present + counts.late) / Math.max(1, totalRecords)) * 100) : 0}%`,
                    sub: `${counts.present} present · ${counts.late} late`,
                    color: counts.absent > 3 ? 'text-red-600' : counts.late > 5 ? 'text-orange-600' : 'text-emerald-600',
                    bg: counts.absent > 3 ? 'bg-red-50' : counts.late > 5 ? 'bg-orange-50' : 'bg-emerald-50',
                    icon: FaShieldAlt,
                  },
                ].map(k => (
                  <div key={k.label} className={`flex flex-col items-center py-4 px-3 ${k.bg}`}>
                    <k.icon className={`${k.color} text-base mb-1.5`} />
                    <p className={`font-semibold text-base ${k.color}`}>{k.value}</p>
                    <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-0.5 text-center leading-tight">{k.label}</p>
                    <p className="text-[9px] text-gray-400 mt-1 text-center leading-tight">{k.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ── Holiday Payment Policy Info ──────────────────────────────────── */}
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <FaCalendarCheck className="text-emerald-600 text-lg" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-emerald-900 mb-1">Enhanced Holiday Payment Policy</h4>
              <p className="text-xs text-emerald-700 leading-relaxed mb-2">
                <strong>All employees</strong> receive <strong>base holiday pay</strong> ({hrConfig.standardWorkHours}h) on holidays and weekends, 
                regardless of shift assignment. Employees who work holidays with assigned shifts receive an <strong>additional 
                {hrConfig.holidayOvertimeRate}% overtime bonus</strong> on top of base pay.
              </p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="flex items-center gap-2 bg-emerald-100/50 px-2 py-1.5 rounded">
                  <span className="text-[9px] font-tertiary uppercase px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800">
                    ✓ no shift
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    Base pay ({hrConfig.standardWorkHours}h)
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-emerald-100 px-2 py-1.5 rounded">
                  <span className="text-[9px] font-tertiary uppercase px-2 py-0.5 rounded-full bg-emerald-300 text-emerald-900">
                    ✓+ has shift
                  </span>
                  <span className="text-[10px] text-emerald-800 font-bold">
                    Base + {hrConfig.holidayOvertimeRate}% OT
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
