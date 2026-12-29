import { useState, useMemo, useCallback, useEffect } from 'react';
import { useHR } from '../../context/HRContext';
import {
  FaPlus, FaCheck, FaTimes, FaUmbrellaBeach, FaSearch,
  FaEdit, FaSync, FaCalendarAlt, FaInfoCircle,
  FaExclamationTriangle, FaTrash, FaChevronLeft, FaChevronRight,
  FaCheckDouble, FaTimesCircle,
} from 'react-icons/fa';
import type { LeaveBalance, LeaveType, LeaveRequest } from '../../types/hr';

// ── Status colours ────────────────────────────────────────────────────────────
const STATUS_META: Record<string, { bg: string; text: string; dot: string }> = {
  pending:  { bg: 'bg-yellow-100',  text: 'text-yellow-700',  dot: 'bg-yellow-400'  },
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  rejected: { bg: 'bg-red-100',     text: 'text-red-600',     dot: 'bg-red-400'     },
};

function BalanceBar({ used, allocated }: { used: number; allocated: number }) {
  const pct = allocated > 0 ? Math.min(100, Math.round((used / allocated) * 100)) : 0;
  const colour = pct >= 90 ? 'bg-red-400' : pct >= 65 ? 'bg-orange-400' : 'bg-emerald-400';
  return (
    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${colour}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function calcDays(start: string, end: string) {
  return Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1);
}

type Tab = 'requests' | 'balances' | 'types' | 'calendar';

// ── Review Modal ──────────────────────────────────────────────────────────────
function ReviewModal({ leave, onClose, onReview }: {
  leave: LeaveRequest;
  onClose: () => void;
  onReview: (status: 'approved' | 'rejected', note: string) => void;
}) {
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-primary text-xl text-gray-800">Review Leave Request</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors">
            <FaTimes className="text-xs" />
          </button>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-gray-400">Employee</span><span className="font-medium">{leave.employeeName}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Department</span><span>{leave.department}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Leave Type</span><span>{leave.leaveTypeName}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Period</span><span>{leave.startDate} → {leave.endDate}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Days</span><span className="font-medium text-accent">{leave.days} day{leave.days !== 1 ? 's' : ''}</span></div>
          {leave.reason && <div className="flex justify-between"><span className="text-gray-400">Reason</span><span className="text-right max-w-[60%]">{leave.reason}</span></div>}
        </div>
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Review Note (optional)</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
            placeholder="Add a note for the employee…"
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />
        </div>
        <div className="flex gap-3">
          <button onClick={() => { onReview('approved', note); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-emerald-600 transition-colors">
            <FaCheck /> Approve
          </button>
          <button onClick={() => { onReview('rejected', note); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 bg-red-500 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-red-600 transition-colors">
            <FaTimes /> Reject
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Edit Leave Type Modal ──────────────────────────────────────────────────────
function EditLeaveTypeModal({ lt, onClose, onSave }: {
  lt: LeaveType;
  onClose: () => void;
  onSave: (data: Partial<LeaveType>) => void;
}) {
  const [form, setForm] = useState({ name: lt.name, daysAllowed: lt.daysAllowed, paid: lt.paid, description: lt.description });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-primary text-xl text-gray-800">Edit Leave Type</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors">
            <FaTimes className="text-xs" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
          </div>
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Days / Year</label>
            <input type="number" min={1} value={form.daysAllowed}
              onChange={e => setForm(f => ({ ...f, daysAllowed: Math.max(1, parseInt(e.target.value) || 1) }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
          </div>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.paid} onChange={e => setForm(f => ({ ...f, paid: e.target.checked }))} className="rounded" />
              <span className="text-sm text-gray-700">Paid Leave</span>
            </label>
          </div>
          <div className="col-span-2">
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
            <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => { onSave(form); onClose(); }} disabled={!form.name}
            className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
            <FaCheck /> Save Changes
          </button>
          <button onClick={onClose} className="px-5 py-2.5 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] rounded-xl hover:border-gray-400 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Calendar View helpers ─────────────────────────────────────────────────────
function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function isoDate(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function HRLeaves() {
  const {
    leaves, leaveTypes, employees,
    leaveBalances, refreshLeaveBalances, updateLeaveBalance, initLeaveBalances,
    reviewLeave, addLeaveType, updateLeaveType, deleteLeaveType,
    addLeaveRequest, deleteLeaveRequest,
  } = useHR();

  const [tab, setTab] = useState<Tab>('requests');

  // ── Auto-fix balances silently whenever the Balances tab is active ──────────
  const autoFixBalances = useCallback(async (year: number) => {
    setInitLoading(true);
    setInitMsg('');
    try {
      const token = localStorage.getItem('abh_access_token') ?? '';
      const base  = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';
      const hdrs  = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const body  = JSON.stringify({ year });
      // Run all three fixes in parallel
      const [initRes, accrualRes, syncRes] = await Promise.all([
        fetch(`${base}/hr/leave-balances/init/`,               { method:'POST', headers:hdrs, body }),
        fetch(`${base}/hr/leave-balances/recalculate-accrual/`,{ method:'POST', headers:hdrs, body }),
        fetch(`${base}/hr/leave-balances/sync/`,               { method:'POST', headers:hdrs, body }),
      ]);
      if (initRes.ok && accrualRes.ok && syncRes.ok) {
        await refreshLeaveBalances(undefined, year);
      }
    } catch { /* silent — best effort */ }
    finally { setInitLoading(false); }
  }, [refreshLeaveBalances]);

  // ── Refresh balances on mount so the Balances tab always shows fresh data ──
  useEffect(() => {
    autoFixBalances(balYearFilter);
  }, []); // eslint-disable-line

  // ── Request tab state ─────────────────────────────────────────────────────
  const [filter,      setFilter]      = useState('');
  const [search,      setSearch]      = useState('');
  const [deptFilter,  setDeptFilter]  = useState('');
  const [reviewLeave2, setReviewLeave2] = useState<LeaveRequest | null>(null);
  const [selected,    setSelected]    = useState<Set<number>>(new Set());
  const [bulkNote,    setBulkNote]    = useState('');
  const [showBulk,    setShowBulk]    = useState(false);

  const today = new Date().toISOString().split('T')[0];

  // ── New leave request form ────────────────────────────────────────────────
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [newReq, setNewReq] = useState({ employeeId: 0, leaveTypeId: 0, startDate: today, endDate: today, reason: '' });

  // ── Balance tab state ─────────────────────────────────────────────────────
  const [initYear,    setInitYear]    = useState(new Date().getFullYear());
  const [initLoading, setInitLoading] = useState(false);
  const [initMsg,     setInitMsg]     = useState('');
  const [balSearch,   setBalSearch]   = useState('');
  const [balTypeFilter, setBalTypeFilter] = useState('');
  const [balYearFilter, setBalYearFilter] = useState(new Date().getFullYear());
  const [editBalId,   setEditBalId]   = useState<number | null>(null);
  const [editAllocated, setEditAllocated] = useState('');
  const [editCarryOver, setEditCarryOver] = useState('');

  // ── Leave types tab state ─────────────────────────────────────────────────
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [newType, setNewType]           = useState({ name: '', daysAllowed: 10, paid: true, description: '' });
  const [editType, setEditType]         = useState<LeaveType | null>(null);
  const [confirmDeleteType, setConfirmDeleteType] = useState<number | null>(null);
  const [confirmDeleteReq,  setConfirmDeleteReq]  = useState<number | null>(null);

  // ── Calendar tab state ────────────────────────────────────────────────────
  const now = new Date();
  const [calYear,  setCalYear]  = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [calSearch, setCalSearch] = useState('');

  // ── Derived data ──────────────────────────────────────────────────────────
  const departments = useMemo(() => [...new Set(leaves.map(l => l.department))].sort(), [leaves]);
  const pending  = leaves.filter(l => l.status === 'pending');
  const approved = leaves.filter(l => l.status === 'approved');
  const rejected = leaves.filter(l => l.status === 'rejected');

  const filteredLeaves = useMemo(() => leaves.filter(l => {
    if (filter    && l.status !== filter)     return false;
    if (deptFilter && l.department !== deptFilter) return false;
    if (search) { const q = search.toLowerCase(); return l.employeeName.toLowerCase().includes(q) || l.leaveTypeName.toLowerCase().includes(q); }
    return true;
  }), [leaves, filter, deptFilter, search]);

  const filteredBalances = useMemo(() => leaveBalances.filter(b => {
    if (b.year !== balYearFilter)                                  return false;
    if (balTypeFilter && b.leaveTypeName !== balTypeFilter)        return false;
    if (balSearch) { const q = balSearch.toLowerCase(); return b.employeeName.toLowerCase().includes(q) || b.department.toLowerCase().includes(q); }
    return true;
  }), [leaveBalances, balSearch, balTypeFilter, balYearFilter]);

  // Build balance rows from the FULL employees list so everyone shows,
  // even if their balance records aren't loaded yet.
  const balByEmployee = useMemo(() => {
    const q = balSearch.toLowerCase();
    return employees
      .filter(e => e.status !== 'inactive' && e.status !== 'terminated')
      .filter(e => !balSearch || e.name.toLowerCase().includes(q) || e.departmentName.toLowerCase().includes(q))
      .map(e => ({
        name:     e.name,
        dept:     e.departmentName,
        idNo:     e.employeeId,
        empId:    e.id,
        balances: leaveBalances.filter(b => b.employeeId === e.id && b.year === balYearFilter),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [employees, leaveBalances, balSearch, balYearFilter]);

  function employeeBalanceForType(empId: number, ltId: number) {
    return leaveBalances.find(b => b.employeeId === empId && b.leaveTypeId === ltId);
  }
  const reqBal = newReq.employeeId && newReq.leaveTypeId ? employeeBalanceForType(newReq.employeeId, newReq.leaveTypeId) : null;
  const reqDays = newReq.startDate && newReq.endDate ? calcDays(newReq.startDate, newReq.endDate) : 0;
  const reqOverBudget = reqBal !== null && reqBal !== undefined && reqDays > reqBal.remainingDays;

  // ── Bulk helpers ──────────────────────────────────────────────────────────
  const pendingSelected = [...selected].filter(id => leaves.find(l => l.id === id)?.status === 'pending');
  const toggleSelect = useCallback((id: number) => setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; }), []);
  const selectAll = useCallback(() => setSelected(new Set(filteredLeaves.filter(l => l.status === 'pending').map(l => l.id))), [filteredLeaves]);
  const clearSel  = useCallback(() => setSelected(new Set()), []);

  function bulkAction(action: 'approved' | 'rejected') {
    pendingSelected.forEach(id => reviewLeave(id, action, bulkNote));
    setSelected(new Set()); setBulkNote(''); setShowBulk(false);
  }

  // ── Calendar data ─────────────────────────────────────────────────────────
  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const monthStr    = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;

  const calLeaves = useMemo(() => leaves.filter(l =>
    l.status === 'approved' &&
    l.startDate <= isoDate(calYear, calMonth, daysInMonth) &&
    l.endDate   >= isoDate(calYear, calMonth, 1)
  ), [leaves, calYear, calMonth, daysInMonth]);

  const calEmployees = useMemo(() => {
    const names = calSearch.toLowerCase();
    return [...new Set(calLeaves.map(l => l.employeeName))].filter(n => n.toLowerCase().includes(names)).sort();
  }, [calLeaves, calSearch]);

  function isOnLeave(empName: string, day: number) {
    const d = isoDate(calYear, calMonth, day);
    return calLeaves.find(l => l.employeeName === empName && l.startDate <= d && l.endDate >= d);
  }

  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ── Modals ── */}
      {reviewLeave2 && (
        <ReviewModal
          leave={reviewLeave2}
          onClose={() => setReviewLeave2(null)}
          onReview={(s, n) => {
              // Guard against temp IDs (leave not yet saved to backend)
              if (reviewLeave2.id > 1_000_000_000) {
                alert('This leave request is still being saved. Please wait a moment and try again.');
                return;
              }
              reviewLeave(reviewLeave2.id, s, n);
            }}
        />
      )}
      {editType && (
        <EditLeaveTypeModal
          lt={editType}
          onClose={() => setEditType(null)}
          onSave={data => updateLeaveType(editType.id, data)}
        />
      )}

      {/* ── Header ── */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
            <h1 className="font-primary text-3xl text-gray-900">Leave Management</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {tab === 'types' && (
              <button onClick={() => setShowTypeForm(true)}
                className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
                <FaPlus /> Add Leave Type
              </button>
            )}
            {tab === 'requests' && (
              <>
                {selected.size > 0 && (
                  <button onClick={() => setShowBulk(b => !b)}
                    className="flex items-center gap-2 border-2 border-accent text-accent font-tertiary uppercase tracking-[2px] text-xs px-4 py-2 rounded-xl hover:bg-accent/10 transition-colors">
                    <FaCheckDouble /> Bulk ({selected.size})
                  </button>
                )}
                <button onClick={() => setShowRequestForm(true)}
                  className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
                  <FaPlus /> New Request
                </button>
              </>
            )}
            {tab === 'balances' && (
              <>
                <button onClick={() => autoFixBalances(balYearFilter)}
                  disabled={initLoading}
                  className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 rounded-xl hover:border-accent/40 hover:text-accent transition-colors disabled:opacity-50">
                  <FaSync className={`text-[10px] ${initLoading ? 'animate-spin text-accent' : ''}`} />
                  {initLoading ? 'Updating…' : 'Refresh'}
                </button>

                {/* Year selector */}
                <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2">
                  <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">Year</span>
                  <select value={initYear} onChange={e => {
                    const y = Number(e.target.value);
                    setInitYear(y);
                    setBalYearFilter(y);
                    autoFixBalances(y);
                  }}
                    className="text-xs bg-transparent focus:outline-none text-gray-700">
                    {[2024,2025,2026,2027].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>

                {initMsg && (
                  <span className={`text-[10px] font-tertiary ${initMsg.startsWith('✅') ? 'text-emerald-600' : 'text-red-500'}`}>
                    {initMsg}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="flex gap-3 mt-4 flex-wrap">
          {[
            { l: 'Total',    v: leaves.length,        c: 'text-gray-700'    },
            { l: 'Pending',  v: pending.length,        c: 'text-yellow-500'  },
            { l: 'Approved', v: approved.length,       c: 'text-emerald-500' },
            { l: 'Rejected', v: rejected.length,       c: 'text-red-500'     },
            { l: 'Balances', v: leaveBalances.length,  c: 'text-blue-500'    },
          ].map(s => (
            <div key={s.l} className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 min-w-[72px]">
              <p className={`font-primary text-xl ${s.c}`}>{s.v}</p>
              <p className="text-gray-400 text-[9px] font-tertiary uppercase tracking-[1px]">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 p-5 lg:p-6 bg-gray-50/70 space-y-5">

        {/* Tab bar */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit">
          {([
            { id: 'requests' as Tab, label: 'Requests'     },
            { id: 'balances' as Tab, label: 'Balances'     },
            { id: 'types'    as Tab, label: 'Leave Types'  },
            { id: 'calendar' as Tab, label: 'Calendar'     },
          ]).map(t => (
            <button key={t.id} onClick={() => {
              setTab(t.id);
              // Auto-fix balances from API whenever that tab is opened
              if (t.id === 'balances') autoFixBalances(balYearFilter);
            }}
              className={`px-5 py-2 rounded-xl font-tertiary uppercase tracking-[2px] text-xs transition-all ${tab === t.id ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ════ BULK ACTION BAR ════ */}
        {tab === 'requests' && showBulk && selected.size > 0 && (
          <div className="bg-white rounded-2xl border border-accent/20 shadow-sm p-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-gray-700">{pendingSelected.length} pending selected</span>
            <input value={bulkNote} onChange={e => setBulkNote(e.target.value)} placeholder="Note for all…"
              className="border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent w-48" />
            <button onClick={() => bulkAction('approved')} disabled={pendingSelected.length === 0}
              className="flex items-center gap-2 bg-emerald-500 text-white text-xs font-tertiary uppercase tracking-[1px] px-4 py-2 rounded-xl hover:bg-emerald-600 disabled:opacity-40 transition-colors">
              <FaCheck /> Approve All
            </button>
            <button onClick={() => bulkAction('rejected')} disabled={pendingSelected.length === 0}
              className="flex items-center gap-2 bg-red-500 text-white text-xs font-tertiary uppercase tracking-[1px] px-4 py-2 rounded-xl hover:bg-red-600 disabled:opacity-40 transition-colors">
              <FaTimes /> Reject All
            </button>
            <button onClick={clearSel} className="text-xs text-gray-400 hover:text-gray-600 ml-auto">Clear</button>
          </div>
        )}

        {/* ════════════════ REQUESTS TAB ════════════════ */}
        {tab === 'requests' && (
          <>
            {/* New request form */}
            {showRequestForm && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
                <p className="font-primary text-lg text-gray-800">New Leave Request</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Employee *</label>
                    <select value={newReq.employeeId} onChange={e => setNewReq(r => ({ ...r, employeeId: Number(e.target.value) }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-accent">
                      <option value={0}>Select employee…</option>
                      {employees.filter(e => e.status === 'active').map(e => (
                        <option key={e.id} value={e.id}>{e.name} — {e.departmentName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Leave Type *</label>
                    <select value={newReq.leaveTypeId} onChange={e => setNewReq(r => ({ ...r, leaveTypeId: Number(e.target.value) }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-accent">
                      <option value={0}>Select type…</option>
                      {leaveTypes.map(lt => (
                        <option key={lt.id} value={lt.id}>{lt.name} ({lt.daysAllowed}d/yr)</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Start Date *</label>
                    <input type="date" value={newReq.startDate} onChange={e => setNewReq(r => ({ ...r, startDate: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">End Date *</label>
                    <input type="date" value={newReq.endDate} min={newReq.startDate} onChange={e => setNewReq(r => ({ ...r, endDate: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                  <div className="col-span-full">
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Reason</label>
                    <input value={newReq.reason} onChange={e => setNewReq(r => ({ ...r, reason: e.target.value }))} placeholder="Leave reason…"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                </div>
                {newReq.employeeId > 0 && newReq.leaveTypeId > 0 && (
                  <div className={`rounded-xl px-4 py-3 flex items-start gap-2 text-sm ${reqOverBudget ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
                    {reqOverBudget ? <FaExclamationTriangle className="mt-0.5 shrink-0" /> : <FaInfoCircle className="mt-0.5 shrink-0" />}
                    <span>
                      {reqDays} day{reqDays !== 1 ? 's' : ''} requested
                      {reqBal ? ` · ${reqBal.remainingDays} remaining (${reqBal.usedDays} used of ${reqBal.allocatedDays})` : ' · no balance found'}
                      {reqOverBudget ? ' ⚠ Exceeds balance' : ''}
                    </span>
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    onClick={() => { if (!newReq.employeeId || !newReq.leaveTypeId) return; addLeaveRequest({ ...newReq, days: calcDays(newReq.startDate, newReq.endDate) }); setNewReq({ employeeId: 0, leaveTypeId: 0, startDate: today, endDate: today, reason: '' }); setShowRequestForm(false); }}
                    disabled={!newReq.employeeId || !newReq.leaveTypeId}
                    className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                    <FaCheck /> Submit Request
                  </button>
                  <button onClick={() => setShowRequestForm(false)}
                    className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-5 py-2.5 rounded-xl hover:border-gray-400 transition-colors">
                    <FaTimes /> Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Filters */}
            <div className="flex flex-wrap gap-2 items-center">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employee or type…"
                  className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-accent w-52" />
              </div>
              {['', 'pending', 'approved', 'rejected'].map(s => (
                <button key={s} onClick={() => setFilter(s)}
                  className={`text-xs font-tertiary uppercase tracking-[1px] px-4 py-2 rounded-xl border-2 transition-all ${filter === s ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 bg-white hover:border-accent/40'}`}>
                  {s || 'All'} ({s ? leaves.filter(l => l.status === s).length : leaves.length})
                </button>
              ))}
              {departments.length > 1 && (
                <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
                  className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-accent bg-white text-gray-600">
                  <option value="">All Departments</option>
                  {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              )}
              {filteredLeaves.some(l => l.status === 'pending') && (
                <button onClick={selectAll} className="text-xs text-accent font-tertiary uppercase tracking-[1px] underline ml-auto">
                  Select Pending
                </button>
              )}
            </div>

            {/* Requests table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50/80 text-left border-b border-gray-100">
                      <th className="px-3 py-3 w-8"></th>
                      {['Employee', 'Dept', 'Type', 'From', 'To', 'Days', 'Balance Left', 'Status', 'Applied', 'Actions'].map(h => (
                        <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLeaves.length === 0 ? (
                      <tr><td colSpan={11} className="text-center py-14 text-gray-300">
                        <FaUmbrellaBeach className="text-4xl mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No leave requests found.</p>
                      </td></tr>
                    ) : filteredLeaves.map(l => {
                      const meta = STATUS_META[l.status];
                      const bal  = employeeBalanceForType(l.employeeId, l.leaveTypeId);
                      const isSel = selected.has(l.id);
                      return (
                        <tr key={l.id} className={`border-t border-gray-50 hover:bg-gray-50/40 transition-colors ${isSel ? 'bg-accent/5' : ''}`}>
                          <td className="px-3 py-3">
                            {l.status === 'pending' && (
                              <input type="checkbox" checked={isSel} onChange={() => toggleSelect(l.id)}
                                className="rounded border-gray-300 text-accent focus:ring-accent" />
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-accent/15 text-accent text-xs flex items-center justify-center font-bold shrink-0">
                                {l.employeeName.charAt(0)}
                              </div>
                              {l.employeeName}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">{l.department}</td>
                          <td className="px-4 py-3 text-xs">{l.leaveTypeName}</td>
                          <td className="px-4 py-3 text-xs">{l.startDate}</td>
                          <td className="px-4 py-3 text-xs">{l.endDate}</td>
                          <td className="px-4 py-3 text-center font-medium text-accent">{l.days}</td>
                          <td className="px-4 py-3 text-xs">
                            {bal ? (
                              <span className={`font-medium ${bal.remainingDays <= 3 ? 'text-red-500' : 'text-gray-700'}`}>
                                {bal.remainingDays}d <span className="text-gray-400 font-normal">/ {bal.allocatedDays}d</span>
                              </span>
                            ) : <span className="text-gray-300">—</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${meta.bg} ${meta.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                              {l.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                            {l.appliedOn ? l.appliedOn.split('T')[0] : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {l.status === 'pending' && (
                                <button onClick={() => setReviewLeave2(l)} title="Review"
                                  className="text-xs font-tertiary uppercase tracking-[1px] bg-accent text-white px-3 py-1.5 rounded-lg hover:bg-accent-hover transition-colors">
                                  Review
                                </button>
                              )}
                              {l.status !== 'pending' && (
                                <span className="text-xs text-gray-400">{l.reviewedBy ?? '—'}</span>
                              )}
                              {confirmDeleteReq === l.id ? (
                                <>
                                  <button onClick={() => { deleteLeaveRequest(l.id); setConfirmDeleteReq(null); }}
                                    className="w-6 h-6 bg-red-500 text-white rounded flex items-center justify-center hover:bg-red-600 transition-colors" title="Confirm delete">
                                    <FaCheck className="text-[9px]" />
                                  </button>
                                  <button onClick={() => setConfirmDeleteReq(null)}
                                    className="w-6 h-6 bg-gray-100 text-gray-500 rounded flex items-center justify-center hover:bg-gray-200 transition-colors" title="Cancel">
                                    <FaTimes className="text-[9px]" />
                                  </button>
                                </>
                              ) : (
                                <button onClick={() => setConfirmDeleteReq(l.id)} title="Delete request"
                                  className="w-6 h-6 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-colors">
                                  <FaTrash className="text-[9px]" />
                                </button>
                              )}
                            </div>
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

        {/* ════════════════ BALANCES TAB ════════════════ */}
        {tab === 'balances' && (
          <>
            <div className="flex flex-wrap gap-2 items-center">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
                <input value={balSearch} onChange={e => setBalSearch(e.target.value)} placeholder="Search employee or dept…"
                  className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-accent w-52" />
              </div>
              {/* Year selector — fixes the "—" issue by showing only one year at a time */}
              <select value={balYearFilter} onChange={e => {
                const y = Number(e.target.value);
                setBalYearFilter(y);
                setInitYear(y);
                autoFixBalances(y);
              }}
                className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-accent bg-white text-gray-700 font-medium">
                {[2024,2025,2026,2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <select value={balTypeFilter} onChange={e => setBalTypeFilter(e.target.value)}
                className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-accent bg-white text-gray-600">
                <option value="">All Leave Types</option>
                {leaveTypes.map(lt => <option key={lt.id} value={lt.name}>{lt.name}</option>)}
              </select>
              <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400 ml-auto">
                {balByEmployee.length} employee{balByEmployee.length !== 1 ? 's' : ''} · {balYearFilter}
              </span>
            </div>

            {leaveBalances.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <FaCalendarAlt className="text-4xl text-gray-200 mx-auto mb-3" />
                <p className="font-primary text-lg text-gray-500 mb-1">No balances yet</p>
                <p className="text-sm text-gray-400 mb-4">Use the "Init Balances" button to create records for all active employees.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-100 text-left">
                        <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Employee</th>
                        {leaveTypes.filter(lt => !balTypeFilter || lt.name === balTypeFilter).map(lt => (
                          <th key={lt.id} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap text-center">{lt.name}</th>
                        ))}
                        <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Edit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balByEmployee.map(row => {
                        const hasNoBalances = row.balances.length === 0;
                        return (
                        <tr key={row.idNo} className={`border-t border-gray-50 hover:bg-gray-50/40 ${hasNoBalances ? 'bg-amber-50/30' : ''}`}>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-accent/15 text-accent text-xs flex items-center justify-center font-bold shrink-0">
                                {row.name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium text-gray-800 text-sm">{row.name}</p>
                                <p className="text-[10px] text-gray-400">{row.dept}</p>
                                {hasNoBalances && (
                                  <span className="text-[9px] text-amber-600 font-tertiary uppercase tracking-[1px]">⚠ No {balYearFilter} records</span>
                                )}
                              </div>
                            </div>
                          </td>
                          {leaveTypes.filter(lt => !balTypeFilter || lt.name === balTypeFilter).map(lt => {
                            const b = row.balances.find(x => x.leaveTypeId === lt.id);
                            if (!b) return (
                              <td key={lt.id} className="px-4 py-3 text-center">
                                <button
                                  onClick={async () => {
                                    setInitLoading(true);
                                    await initLeaveBalances(balYearFilter);
                                    await refreshLeaveBalances(undefined, balYearFilter);
                                    setInitLoading(false);
                                  }}
                                  className="text-[9px] text-amber-600 hover:text-accent font-tertiary uppercase tracking-[1px] underline">
                                  Init {balYearFilter}
                                </button>
                              </td>
                            );
                            return (
                              <td key={lt.id} className="px-4 py-3 min-w-[130px]">
                                {editBalId === b.id ? (
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1">
                                      <span className="text-[9px] text-gray-400 w-12">Alloc</span>
                                      <input type="number" value={editAllocated} onChange={e => setEditAllocated(e.target.value)}
                                        className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent" />
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <span className="text-[9px] text-gray-400 w-12">Carry</span>
                                      <input type="number" value={editCarryOver} onChange={e => setEditCarryOver(e.target.value)}
                                        className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent" />
                                    </div>
                                    <div className="flex gap-1">
                                      <button onClick={() => { updateLeaveBalance(b.id, { allocatedDays: Number(editAllocated), carryOver: Number(editCarryOver) }); setEditBalId(null); }}
                                        className="px-2 py-1 bg-emerald-500 text-white text-[10px] rounded-lg hover:bg-emerald-600">Save</button>
                                      <button onClick={() => setEditBalId(null)}
                                        className="px-2 py-1 bg-gray-100 text-gray-500 text-[10px] rounded-lg">Cancel</button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="cursor-pointer" onClick={() => { setEditBalId(b.id); setEditAllocated(String(b.allocatedDays)); setEditCarryOver(String(b.carryOver)); }}>
                                    <div className="flex items-baseline gap-1 mb-0.5">
                                      <span className={`font-medium text-sm ${b.remainingDays <= 2 ? 'text-red-500' : 'text-gray-800'}`}>{b.remainingDays}d</span>
                                      <span className="text-[10px] text-gray-400">/ {b.allocatedDays}d</span>
                                    </div>
                                    <BalanceBar used={b.usedDays} allocated={b.allocatedDays} />
                                    <p className="text-[9px] text-gray-400 mt-0.5">{b.usedDays}d used{b.carryOver > 0 ? ` · +${b.carryOver}d carried` : ''}</p>
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="px-4 py-3">
                            {row.balances.length > 0 && (
                              <button
                                onClick={() => { const b = row.balances[0]; if (!b) return; setEditBalId(b.id); setEditAllocated(String(b.allocatedDays)); setEditCarryOver(String(b.carryOver)); }}
                                className="w-7 h-7 rounded-lg text-gray-400 hover:text-accent hover:bg-accent/10 flex items-center justify-center transition-colors" title="Edit first balance">
                                <FaEdit className="text-xs" />
                              </button>
                            )}
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* ════════════════ TYPES TAB ════════════════ */}
        {tab === 'types' && (
          <>
            {showTypeForm && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
                <p className="font-primary text-lg">New Leave Type</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Name</label>
                    <input value={newType.name} onChange={e => setNewType(t => ({ ...t, name: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Days / Year</label>
                    <input type="number" min={1} value={newType.daysAllowed}
                      onChange={e => setNewType(t => ({ ...t, daysAllowed: Math.max(1, parseInt(e.target.value) || 1) }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                  <div className="col-span-full">
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
                    <input value={newType.description} onChange={e => setNewType(t => ({ ...t, description: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newType.paid} onChange={e => setNewType(t => ({ ...t, paid: e.target.checked }))} className="rounded" />
                  <span className="text-sm text-gray-700">Paid Leave</span>
                </label>
                <div className="flex gap-3">
                  <button
                    onClick={() => { addLeaveType(newType); setNewType({ name: '', daysAllowed: 10, paid: true, description: '' }); setShowTypeForm(false); }}
                    disabled={!newType.name}
                    className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                    <FaCheck /> Save Type
                  </button>
                  <button onClick={() => setShowTypeForm(false)}
                    className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-5 py-2.5 rounded-xl">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {leaveTypes.map(lt => {
                const totalUsed  = leaveBalances.filter(b => b.leaveTypeId === lt.id).reduce((s, b) => s + b.usedDays, 0);
                const totalAlloc = leaveBalances.filter(b => b.leaveTypeId === lt.id).reduce((s, b) => s + b.allocatedDays, 0);
                const activeReqs  = leaves.filter(l => l.leaveTypeId === lt.id && l.status === 'approved').length;
                const pendingReqs = leaves.filter(l => l.leaveTypeId === lt.id && l.status === 'pending').length;
                return (
                  <div key={lt.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-primary text-lg text-gray-800 truncate">{lt.name}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">{lt.description}</p>
                      </div>
                      <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full shrink-0 ml-2 ${lt.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                        {lt.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                    <div>
                      <p className="text-3xl font-primary text-accent">{lt.daysAllowed}</p>
                      <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">days / year</p>
                    </div>
                    {totalAlloc > 0 && (
                      <div>
                        <BalanceBar used={totalUsed} allocated={totalAlloc} />
                        <p className="text-[10px] text-gray-400 mt-1">{totalUsed.toFixed(0)}d used of {totalAlloc.toFixed(0)}d allocated</p>
                      </div>
                    )}
                    <div className="flex gap-3 text-[10px] font-tertiary uppercase tracking-[1px]">
                      <span className="flex items-center gap-1 text-emerald-600"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />{activeReqs} approved</span>
                      {pendingReqs > 0 && <span className="flex items-center gap-1 text-yellow-600"><span className="w-1.5 h-1.5 rounded-full bg-yellow-400 inline-block" />{pendingReqs} pending</span>}
                    </div>
                    {/* Actions */}
                    <div className="flex gap-2 pt-1 border-t border-gray-50">
                      <button onClick={() => setEditType(lt)}
                        className="flex-1 flex items-center justify-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] text-accent border border-accent/30 px-3 py-1.5 rounded-lg hover:bg-accent/10 transition-colors">
                        <FaEdit className="text-[9px]" /> Edit
                      </button>
                      {confirmDeleteType === lt.id ? (
                        <div className="flex gap-1">
                          <button onClick={() => { deleteLeaveType(lt.id); setConfirmDeleteType(null); }}
                            className="flex items-center gap-1 text-[10px] bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 transition-colors">
                            <FaCheck className="text-[9px]" /> Confirm
                          </button>
                          <button onClick={() => setConfirmDeleteType(null)}
                            className="flex items-center gap-1 text-[10px] bg-gray-100 text-gray-500 px-2 py-1.5 rounded-lg hover:bg-gray-200 transition-colors">
                            <FaTimes className="text-[9px]" />
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => setConfirmDeleteType(lt.id)}
                          className="flex items-center justify-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] text-red-400 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors">
                          <FaTrash className="text-[9px]" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {leaveTypes.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-300">
                  <FaUmbrellaBeach className="text-4xl mx-auto mb-2 opacity-40" />
                  <p>No leave types configured yet.</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* ════════════════ CALENDAR TAB ════════════════ */}
        {tab === 'calendar' && (
          <>
            {/* Calendar nav */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <button onClick={() => { const d = new Date(calYear, calMonth - 1); setCalYear(d.getFullYear()); setCalMonth(d.getMonth()); }}
                  className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:border-accent hover:text-accent transition-colors">
                  <FaChevronLeft className="text-xs" />
                </button>
                <h2 className="font-primary text-xl text-gray-800 min-w-[160px] text-center">
                  {new Date(calYear, calMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <button onClick={() => { const d = new Date(calYear, calMonth + 1); setCalYear(d.getFullYear()); setCalMonth(d.getMonth()); }}
                  className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:border-accent hover:text-accent transition-colors">
                  <FaChevronRight className="text-xs" />
                </button>
                <button onClick={() => { setCalYear(now.getFullYear()); setCalMonth(now.getMonth()); }}
                  className="text-xs font-tertiary uppercase tracking-[1px] text-accent border border-accent/30 px-3 py-1.5 rounded-lg hover:bg-accent/10 transition-colors">
                  Today
                </button>
              </div>
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
                <input value={calSearch} onChange={e => setCalSearch(e.target.value)} placeholder="Filter employee…"
                  className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-accent w-48" />
              </div>
            </div>

            {/* Legend */}
            <div className="flex gap-4 text-[10px] font-tertiary uppercase tracking-[1px]">
              {leaveTypes.map(lt => (
                <span key={lt.id} className="flex items-center gap-1.5 text-gray-500">
                  <span className="w-3 h-3 rounded bg-accent/70 inline-block" /> {lt.name}
                </span>
              ))}
            </div>

            {calEmployees.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <FaCalendarAlt className="text-4xl text-gray-200 mx-auto mb-3" />
                <p className="text-sm text-gray-400">No approved leave this month.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="text-xs min-w-max">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-100">
                        <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 text-left sticky left-0 bg-gray-50 z-10 min-w-[160px]">Employee</th>
                        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
                          const date = new Date(calYear, calMonth, d);
                          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                          const isToday   = isoDate(calYear, calMonth, d) === today;
                          return (
                            <th key={d} className={`w-8 py-2 text-center font-tertiary font-normal ${isWeekend ? 'text-gray-300' : 'text-gray-400'} ${isToday ? 'text-accent font-bold' : ''}`}>
                              <div>{d}</div>
                              <div className="text-[8px]">{date.toLocaleDateString('en-US', { weekday: 'narrow' })}</div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {calEmployees.map(empName => (
                        <tr key={empName} className="border-t border-gray-50 hover:bg-gray-50/30">
                          <td className="px-4 py-2 whitespace-nowrap sticky left-0 bg-white z-10">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-accent/15 text-accent text-[10px] flex items-center justify-center font-bold shrink-0">
                                {empName.charAt(0)}
                              </div>
                              <span className="font-medium text-gray-700 text-xs">{empName}</span>
                            </div>
                          </td>
                          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
                            const onLeave = isOnLeave(empName, d);
                            const date = new Date(calYear, calMonth, d);
                            const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                            const isToday   = isoDate(calYear, calMonth, d) === today;
                            return (
                              <td key={d} className={`w-8 h-8 text-center relative ${isToday ? 'bg-accent/5' : isWeekend ? 'bg-gray-50/50' : ''}`}>
                                {onLeave && (
                                  <div title={`${empName} — ${onLeave.leaveTypeName}`}
                                    className="absolute inset-0.5 rounded bg-accent/70 flex items-center justify-center">
                                    <span className="text-white text-[8px] font-bold hidden">✓</span>
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Monthly summary cards */}
            {calLeaves.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {calEmployees.map(empName => {
                  const empLeaves = calLeaves.filter(l => l.employeeName === empName);
                  const totalDays = empLeaves.reduce((s, l) => s + l.days, 0);
                  return (
                    <div key={empName} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-accent/15 text-accent text-sm flex items-center justify-center font-bold shrink-0">
                        {empName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 text-sm truncate">{empName}</p>
                        <p className="text-[10px] text-gray-400">{empLeaves.map(l => l.leaveTypeName).join(', ')}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-primary text-lg text-accent">{totalDays}</p>
                        <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">days</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}
