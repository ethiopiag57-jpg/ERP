/**
 * MyLeave — Employee self-service leave page.
 * Renders inside the admin shell (AdminDashboard) so it reuses
 * the existing sidebar, header and design system automatically.
 * Auto-polls every 20s when pending requests exist so balance updates live.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import {
  FaUmbrellaBeach, FaPlus, FaCheck, FaTimes,
  FaInfoCircle, FaExclamationTriangle, FaSync, FaChevronDown,
  FaCalendarAlt, FaUser, FaBuilding, FaBriefcase, FaClock, FaBell,
} from 'react-icons/fa';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const POLL_INTERVAL_MS = 20_000; // poll every 20s when pending requests exist

const STATUS_META: Record<string, { bg: string; text: string; dot: string }> = {
  pending:  { bg: 'bg-yellow-100',  text: 'text-yellow-700',  dot: 'bg-yellow-400'  },
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  rejected: { bg: 'bg-red-100',     text: 'text-red-600',     dot: 'bg-red-400'     },
};

interface BalanceItem  { leave_type: string; allowed: number; used: number; remaining: number; carry_over?: number; }
interface LeaveReq     { id: number; leave_type: { id: number; name: string } | string; start_date: string; end_date: string; days: number; status: string; reason: string; applied_on: string; review_note?: string; }
interface LeaveTypeItem{ id: number; name: string; days_allowed: number; paid: boolean; }
interface EmpProfile   { id: number; employee_id: string; name: string; email: string; phone: string; department: string; position: string; role: string; hire_date: string; photo: string | null; }

function BalBar({ used, allowed }: { used: number; allowed: number }) {
  const pct   = allowed > 0 ? Math.min(100, Math.round((used / allowed) * 100)) : 0;
  const color = pct >= 90 ? 'bg-red-400' : pct >= 65 ? 'bg-amber-400' : 'bg-emerald-400';
  return (
    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-1.5">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function calcDays(s: string, e: string) {
  return Math.max(1, Math.ceil((new Date(e).getTime() - new Date(s).getTime()) / 86400000) + 1);
}

export default function MyLeave() {
  useBooking(); // keep context alive — auth handled by RequireAdmin in AdminDashboard
  const navigate = useNavigate();
  const tok  = () => localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
  const hdrs = () => ({ Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' });

  const [employee,    setEmployee]    = useState<EmpProfile | null>(null);
  const [balances,    setBalances]    = useState<BalanceItem[]>([]);
  const [leaves,      setLeaves]      = useState<LeaveReq[]>([]);
  const [leaveTypes,  setLeaveTypes]  = useState<LeaveTypeItem[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [error,       setError]       = useState('');

  // ── Live update notification ──────────────────────────────────────────────
  const [liveNotif,   setLiveNotif]   = useState('');  // e.g. "Annual Leave approved!"
  const prevLeavesRef = useRef<LeaveReq[]>([]);

  const today = new Date().toISOString().split('T')[0];
  const [showForm,    setShowForm]    = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const [submitMsg,   setSubmitMsg]   = useState('');
  const [statusFilter,setStatusFilter]= useState('');
  const [form, setForm] = useState({ leaveTypeId: 0, startDate: today, endDate: today, reason: '' });

  const fetchAll = useCallback(async (quiet = false) => {
    quiet ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const [dashRes, leaveRes, typeRes] = await Promise.all([
        fetch(`${API}/api/v1/hr/staff/dashboard/`, { headers: hdrs() }),
        fetch(`${API}/api/v1/hr/staff/leaves/`,    { headers: hdrs() }),
        fetch(`${API}/api/v1/hr/leave-types/?page_size=100`, { headers: hdrs() }),
      ]);
      if (dashRes.status === 401) { navigate('/admin/login'); return; }
      if (dashRes.ok) {
        const d = await dashRes.json();
        setEmployee(d.employee);
        setBalances(d.leave_balance ?? []);
      } else {
        setError('Could not load your employee profile. Make sure your account is linked to an employee record.');
      }
      if (leaveRes.ok) {
        const l = await leaveRes.json();
        const newLeaves: LeaveReq[] = Array.isArray(l) ? l : (l.results ?? []);

        // ── Detect newly approved / rejected since last fetch ──────────────
        const prev = prevLeavesRef.current;
        if (prev.length > 0) {
          for (const nl of newLeaves) {
            const old = prev.find(p => p.id === nl.id);
            if (old && old.status === 'pending' && nl.status === 'approved') {
              const typeName = typeof nl.leave_type === 'object' ? nl.leave_type.name : nl.leave_type;
              setLiveNotif(`✓ ${typeName} request approved! Balance updated.`);
              setTimeout(() => setLiveNotif(''), 6000);
            } else if (old && old.status === 'pending' && nl.status === 'rejected') {
              const typeName = typeof nl.leave_type === 'object' ? nl.leave_type.name : nl.leave_type;
              setLiveNotif(`✗ ${typeName} request was rejected.`);
              setTimeout(() => setLiveNotif(''), 6000);
            }
          }
        }
        prevLeavesRef.current = newLeaves;
        setLeaves(newLeaves);
      }
      if (typeRes.ok)  { const t = await typeRes.json(); setLeaveTypes(Array.isArray(t) ? t : (t.results ?? [])); }
    } catch { setError('Network error. Please try again.'); }
    finally  { setLoading(false); setRefreshing(false); }
  }, [navigate]);

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Auto-poll while pending requests exist ────────────────────────────────
  useEffect(() => {
    const hasPending = leaves.some(l => l.status === 'pending');
    if (!hasPending) return;
    const id = setInterval(() => fetchAll(true), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [leaves, fetchAll]);

  async function submit() {
    if (!form.leaveTypeId) return;
    setSubmitting(true); setSubmitMsg('');
    const days = calcDays(form.startDate, form.endDate);
    try {
      const res = await fetch(`${API}/api/v1/hr/staff/leaves/`, {
        method: 'POST', headers: hdrs(),
        body: JSON.stringify({ leave_type: form.leaveTypeId, start_date: form.startDate, end_date: form.endDate, days, reason: form.reason }),
      });
      if (res.ok) {
        setSubmitMsg('✓ Request submitted');
        setForm({ leaveTypeId: 0, startDate: today, endDate: today, reason: '' });
        setShowForm(false);
        fetchAll(true);
      } else {
        const err = await res.json();
        setSubmitMsg('Error: ' + Object.values(err).flat().join(' '));
      }
    } catch { setSubmitMsg('Network error.'); }
    finally { setSubmitting(false); setTimeout(() => setSubmitMsg(''), 5000); }
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const reqDays    = calcDays(form.startDate, form.endDate);
  const selType    = leaveTypes.find(t => t.id === form.leaveTypeId);
  const selBal     = selType ? balances.find(b => b.leave_type === selType.name) : null;
  const overBudget = selBal != null && reqDays > selBal.remaining;
  const filtered   = statusFilter ? leaves.filter(l => l.status === statusFilter) : leaves;
  const totalRemain= balances.reduce((s, b) => s + b.remaining, 0);
  const pendingCnt = leaves.filter(l => l.status === 'pending').length;

  const monthsWorked = employee
    ? Math.floor((Date.now() - new Date(employee.hire_date).getTime()) / (1000*60*60*24*30.44))
    : 0;
  const tenureLabel = monthsWorked >= 12
    ? `${Math.floor(monthsWorked/12)}yr ${monthsWorked%12 > 0 ? monthsWorked%12+'mo' : ''}`
    : `${monthsWorked}mo`;

  // ── Loading / error states ─────────────────────────────────────────────────
  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-accent/30 border-t-accent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-400 font-tertiary uppercase tracking-[2px] text-xs">Loading…</p>
      </div>
    </div>
  );

  if (error || !employee) return (
    <div className="flex items-center justify-center min-h-[50vh] p-4">
      <div className="bg-white rounded-2xl border border-red-100 p-8 max-w-md w-full text-center">
        <FaExclamationTriangle className="text-4xl text-amber-400 mx-auto mb-3" />
        <p className="font-primary text-xl text-gray-800 mb-2">Profile not linked</p>
        <p className="text-sm text-gray-400 mb-2">{error || 'Your user account is not linked to an employee record.'}</p>
        <p className="text-xs text-gray-300">Ask an HR admin to link your account to an employee profile, then try refreshing.</p>
        <button onClick={() => fetchAll()} className="mt-4 px-5 py-2 bg-accent text-white rounded-xl text-sm font-tertiary uppercase tracking-[2px] hover:bg-accent-hover transition-colors">
          Retry
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ── Live notification toast ── */}
      {liveNotif && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-medium transition-all
          ${liveNotif.startsWith('✓') ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
          <FaBell className="text-base shrink-0 animate-bounce" />
          <span>{liveNotif}</span>
          <button onClick={() => setLiveNotif('')} className="ml-2 opacity-70 hover:opacity-100">
            <FaTimes className="text-xs" />
          </button>
        </div>
      )}

      {/* ── Page header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Employee Self-Service</p>
          <h1 className="font-primary text-3xl text-gray-900">My Leave</h1>
        </div>
        <div className="flex items-center gap-2">
          {/* Live indicator — shows when polling is active */}
          {leaves.some(l => l.status === 'pending') && (
            <div className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
              Live
            </div>
          )}
          <button onClick={() => fetchAll(true)} disabled={refreshing}
            className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 rounded-xl hover:border-accent/40 hover:text-accent transition-colors disabled:opacity-50">
            <FaSync className={`text-[10px] ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button onClick={() => { setShowForm(v => !v); setSubmitMsg(''); }}
            className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
            {showForm ? <><FaTimes /> Cancel</> : <><FaPlus /> New Request</>}
          </button>
        </div>
      </div>

      {/* ── Employee info strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: FaUser,      label: 'Name',       value: employee.name },
          { icon: FaBuilding,  label: 'Department', value: employee.department },
          { icon: FaBriefcase, label: 'Position',   value: employee.position },
          { icon: FaClock,     label: 'Tenure',     value: tenureLabel },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 px-4 py-3">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Icon className="text-accent text-[10px]" />
              <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{label}</p>
            </div>
            <p className="text-sm font-medium text-gray-800 truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-accent to-accent-hover rounded-2xl p-4 text-white">
          <p className="font-primary text-3xl">{totalRemain}</p>
          <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-white/70 mt-0.5">Days Remaining</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="font-primary text-3xl text-yellow-500">{pendingCnt}</p>
          <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mt-0.5">Pending</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="font-primary text-3xl text-emerald-500">{leaves.filter(l => l.status === 'approved').length}</p>
          <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mt-0.5">Approved</p>
        </div>
      </div>

      {/* ── Leave balance cards ── */}
      <div>
        <h2 className="font-primary text-xl text-gray-800 mb-3">Leave Balance</h2>
        {balances.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-300">
            <FaUmbrellaBeach className="text-3xl mx-auto mb-2 opacity-40" />
            <p className="text-sm">No balance records yet. Contact HR to initialise your leave balances.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {balances.map((b, i) => {
              const low = b.remaining <= 2;
              return (
                <div key={i} className={`bg-white rounded-2xl border p-4 ${low ? 'border-red-200' : 'border-gray-100'}`}>
                  <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-1.5">{b.leave_type}</p>
                  <div className="flex items-baseline gap-1">
                    <span className={`font-primary text-3xl ${low ? 'text-red-500' : 'text-accent'}`}>{b.remaining}</span>
                    <span className="text-xs text-gray-400">/ {b.allowed}d</span>
                  </div>
                  <BalBar used={b.used} allowed={b.allowed} />
                  <p className="text-[10px] text-gray-400 mt-1">
                    {b.used}d used{b.carry_over ? ` · +${b.carry_over}d carried` : ''}
                    {low && <span className="text-red-400 ml-1">⚠ Low</span>}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── New request form ── */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <p className="font-primary text-lg text-gray-800">New Leave Request</p>
          {submitMsg && (
            <div className={`rounded-xl px-4 py-3 text-sm flex items-center gap-2 ${submitMsg.startsWith('✓') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
              {submitMsg.startsWith('✓') ? <FaCheck className="shrink-0" /> : <FaExclamationTriangle className="shrink-0" />}
              {submitMsg}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Leave Type *</label>
              <div className="relative">
                <select value={form.leaveTypeId}
                  onChange={e => setForm(f => ({ ...f, leaveTypeId: Number(e.target.value) }))}
                  className="w-full appearance-none border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm bg-white focus:outline-none focus:border-accent">
                  <option value={0}>Select leave type…</option>
                  {leaveTypes.map(lt => {
                    const bal = balances.find(b => b.leave_type === lt.name);
                    return (
                      <option key={lt.id} value={lt.id}>
                        {lt.name} — {bal ? `${bal.remaining}d remaining` : `${lt.days_allowed}d/yr`}{lt.paid ? '' : ' (unpaid)'}
                      </option>
                    );
                  })}
                </select>
                <FaChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 text-[10px] pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Reason (optional)</label>
              <input value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="Brief reason…"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Start Date *</label>
              <input type="date" value={form.startDate}
                onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">End Date *</label>
              <input type="date" value={form.endDate} min={form.startDate}
                onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
          </div>
          {form.leaveTypeId > 0 && (
            <div className={`rounded-xl px-4 py-3 flex items-start gap-2 text-sm ${overBudget ? 'bg-red-50 text-red-600' : 'bg-accent/5 text-accent'}`}>
              {overBudget ? <FaExclamationTriangle className="mt-0.5 shrink-0" /> : <FaInfoCircle className="mt-0.5 shrink-0" />}
              <span>
                <strong>{reqDays} day{reqDays !== 1 ? 's' : ''}</strong> requested
                {selBal
                  ? ` · ${selBal.remaining}d remaining (${selBal.used}d used of ${selBal.allowed}d)`
                  : ' · no balance record — contact HR'}
                {overBudget && ' — exceeds remaining balance'}
              </span>
            </div>
          )}
          <div className="flex gap-3">
            <button onClick={submit} disabled={submitting || !form.leaveTypeId}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
              <FaCheck /> {submitting ? 'Submitting…' : 'Submit Request'}
            </button>
            <button onClick={() => setShowForm(false)}
              className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-5 py-2.5 rounded-xl hover:border-gray-400 transition-colors">
              <FaTimes /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Leave history ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-primary text-lg text-gray-800">My Leave Requests</h2>
            <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-0.5">
              {leaves.length} total · {leaves.filter(l=>l.status==='approved').length} approved · {pendingCnt} pending
            </p>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {['', 'pending', 'approved', 'rejected'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-xl border transition-all ${
                  statusFilter === s ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent/40'}`}>
                {s || 'All'} ({s ? leaves.filter(l=>l.status===s).length : leaves.length})
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-300">
            <FaCalendarAlt className="text-4xl mx-auto mb-2 opacity-40" />
            <p className="text-sm">{statusFilter ? `No ${statusFilter} requests.` : 'No leave requests yet.'}</p>
            {!showForm && (
              <button onClick={() => setShowForm(true)}
                className="mt-3 text-xs text-accent font-tertiary uppercase tracking-[1px] underline">
                Submit your first request
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-left">
                  {['Leave Type','From','To','Days','Status','Applied','Review Note'].map(h => (
                    <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(l => {
                  const typeName = typeof l.leave_type === 'object' ? l.leave_type.name : l.leave_type;
                  const meta = STATUS_META[l.status] ?? STATUS_META.pending;
                  return (
                    <tr key={l.id} className="border-t border-gray-50 hover:bg-gray-50/40 transition-colors">
                      <td className="px-4 py-3 font-medium">{typeName}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{l.start_date}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{l.end_date}</td>
                      <td className="px-4 py-3 text-center font-medium text-accent">{l.days}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${meta.bg} ${meta.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {l.applied_on?.split('T')[0] ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-xs max-w-[180px]">
                        {l.review_note
                          ? <span className={l.status === 'rejected' ? 'text-red-500' : 'text-emerald-600'}>{l.review_note}</span>
                          : <span className="text-gray-300">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
