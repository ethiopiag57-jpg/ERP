/**
 * Employee Self-Service Portal
 * Accessible at /employee — for staff to view their leave balance and manage leave requests.
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaUmbrellaBeach, FaCalendarAlt, FaPlus, FaCheck, FaTimes,
  FaSignOutAlt, FaUser, FaBuilding, FaBriefcase, FaClock,
  FaInfoCircle, FaExclamationTriangle, FaSync, FaChevronDown,
} from 'react-icons/fa';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const STATUS_META: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  pending:  { bg: 'bg-yellow-100',  text: 'text-yellow-700',  dot: 'bg-yellow-400',  label: 'Pending'  },
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Approved' },
  rejected: { bg: 'bg-red-100',     text: 'text-red-600',     dot: 'bg-red-400',     label: 'Rejected' },
};

function calcDays(start: string, end: string) {
  return Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1);
}

interface EmployeeProfile {
  id: number; employee_id: string; name: string; email: string;
  phone: string; department: string; position: string; role: string;
  hire_date: string; photo: string | null;
}
interface LeaveBalanceItem {
  leave_type: string; allowed: number; used: number; remaining: number; carry_over?: number;
}
interface LeaveRequest {
  id: number;
  leave_type: { id: number; name: string } | string;
  start_date: string; end_date: string; days: number;
  status: string; reason: string; applied_on: string;
  review_note?: string; reviewed_by_name?: string;
}
interface LeaveTypeItem { id: number; name: string; days_allowed: number; paid: boolean; }
interface DashboardData {
  employee: EmployeeProfile;
  leave_balance: LeaveBalanceItem[];
  pending_leaves: LeaveRequest[];
}

function BalanceBar({ used, allowed }: { used: number; allowed: number }) {
  const pct = allowed > 0 ? Math.min(100, Math.round((used / allowed) * 100)) : 0;
  const color = pct >= 90 ? 'bg-red-400' : pct >= 65 ? 'bg-amber-400' : 'bg-emerald-400';
  return (
    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function StaffDashboard() {
  const navigate = useNavigate();
  const token = () => localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
  const authHdr = () => ({ Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' });

  const [data,       setData]       = useState<DashboardData | null>(null);
  const [allLeaves,  setAllLeaves]  = useState<LeaveRequest[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeItem[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const [showForm,     setShowForm]     = useState(false);
  const [submitting,   setSubmitting]   = useState(false);
  const [submitMsg,    setSubmitMsg]    = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ leaveTypeId: 0, startDate: today, endDate: today, reason: '' });

  const fetchAll = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else setRefreshing(true);
    try {
      const [dashRes, leavesRes, typesRes] = await Promise.all([
        fetch(`${API}/api/v1/hr/staff/dashboard/`,  { headers: authHdr() }),
        fetch(`${API}/api/v1/hr/staff/leaves/`,      { headers: authHdr() }),
        fetch(`${API}/api/v1/hr/leave-types/?page_size=100`, { headers: authHdr() }),
      ]);
      if (dashRes.status === 401) { navigate('/admin/login'); return; }
      if (dashRes.ok) {
        const d = await dashRes.json();
        setData(d);
      } else {
        setError('Could not load dashboard data.');
      }
      if (leavesRes.ok) {
        const l = await leavesRes.json();
        setAllLeaves(Array.isArray(l) ? l : (l.results ?? []));
      }
      if (typesRes.ok) {
        const t = await typesRes.json();
        setLeaveTypes(Array.isArray(t) ? t : (t.results ?? []));
      }
    } catch {
      setError('Network error. Please check connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function submitLeave() {
    if (!form.leaveTypeId) return;
    setSubmitting(true); setSubmitMsg('');
    const days = calcDays(form.startDate, form.endDate);
    try {
      const res = await fetch(`${API}/api/v1/hr/staff/leaves/`, {
        method: 'POST',
        headers: authHdr(),
        body: JSON.stringify({ leave_type: form.leaveTypeId, start_date: form.startDate, end_date: form.endDate, days, reason: form.reason }),
      });
      if (res.ok) {
        setSubmitMsg('✓ Request submitted successfully');
        setForm({ leaveTypeId: 0, startDate: today, endDate: today, reason: '' });
        setShowForm(false);
        fetchAll(true);
      } else {
        const err = await res.json();
        const msg = typeof err === 'object' ? Object.values(err).flat().join(' ') : JSON.stringify(err);
        setSubmitMsg(`Error: ${msg}`);
      }
    } catch { setSubmitMsg('Network error.'); }
    finally { setSubmitting(false); setTimeout(() => setSubmitMsg(''), 5000); }
  }

  function logout() {
    localStorage.removeItem('abh_access_token');
    localStorage.removeItem('token');
    navigate('/admin/login');
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-accent/30 border-t-accent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 font-tertiary uppercase tracking-[2px] text-xs">Loading…</p>
      </div>
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-sm w-full text-center">
        <FaExclamationTriangle className="text-4xl text-amber-400 mx-auto mb-3" />
        <p className="font-primary text-xl text-gray-800 mb-2">Could not load portal</p>
        <p className="text-sm text-gray-400 mb-5">{error || 'Employee profile not found.'}</p>
        <button onClick={() => navigate('/admin/login')} className="px-5 py-2.5 bg-accent text-white rounded-xl text-sm font-tertiary uppercase tracking-[2px] hover:bg-accent-hover transition-colors">
          Back to Login
        </button>
      </div>
    </div>
  );

  const { employee, leave_balance, pending_leaves } = data;
  const reqDays = calcDays(form.startDate, form.endDate);
  const selType = leaveTypes.find(t => t.id === form.leaveTypeId);
  const selBal  = selType ? leave_balance.find(b => b.leave_type === selType.name) : null;
  const overBudget = selBal !== null && selBal !== undefined && reqDays > selBal.remaining;

  const filteredLeaves = filterStatus ? allLeaves.filter(l => l.status === filterStatus) : allLeaves;
  const totalPaid   = leave_balance.filter(b => leaveTypes.find(t => t.name === b.leave_type)?.paid !== false).reduce((s, b) => s + b.allowed, 0);
  const totalUsed   = leave_balance.reduce((s, b) => s + b.used, 0);
  const totalRemain = leave_balance.reduce((s, b) => s + b.remaining, 0);

  const hireDate   = new Date(employee.hire_date);
  const monthsWorked = Math.floor((Date.now() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 30.44));
  const yearsWorked  = Math.floor(monthsWorked / 12);
  const remMonths    = monthsWorked % 12;
  const tenureLabel  = yearsWorked > 0
    ? `${yearsWorked}yr ${remMonths > 0 ? remMonths + 'mo' : ''}`
    : `${monthsWorked}mo`;

  return (
    <div className="min-h-screen bg-gray-50/80">

      {/* ── Top Bar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {employee.photo ? (
              <img src={employee.photo} alt={employee.name} className="w-9 h-9 rounded-full object-cover ring-2 ring-accent/30" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-accent/20 text-accent flex items-center justify-center font-primary text-base font-bold">
                {employee.name.charAt(0)}
              </div>
            )}
            <div className="hidden sm:block">
              <p className="font-semibold text-gray-800 text-sm leading-tight">{employee.name}</p>
              <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">{employee.position} · {employee.department}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => fetchAll(true)} disabled={refreshing}
              className="w-8 h-8 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-accent hover:border-accent/30 transition-colors">
              <FaSync className={`text-xs ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={logout}
              className="flex items-center gap-1.5 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[1px] px-3 py-2 rounded-xl hover:border-red-200 hover:text-red-500 transition-colors">
              <FaSignOutAlt className="text-[10px]" /> Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* ── Welcome Card ── */}
        <div className="bg-gradient-to-br from-accent to-accent-hover rounded-2xl p-6 text-white flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-tertiary uppercase tracking-[3px] text-white/60 text-[10px] mb-1">Employee Portal</p>
            <h1 className="font-primary text-2xl sm:text-3xl mb-1">Welcome, {employee.name.split(' ')[0]}</h1>
            <p className="text-white/70 text-sm">{employee.position} · {employee.department} · ID: {employee.employee_id}</p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/15 rounded-xl px-4 py-3 text-center min-w-[80px]">
              <p className="font-primary text-2xl">{totalRemain}</p>
              <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-white/70 mt-0.5">Days Left</p>
            </div>
            <div className="bg-white/15 rounded-xl px-4 py-3 text-center min-w-[80px]">
              <p className="font-primary text-2xl">{pending_leaves.length}</p>
              <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-white/70 mt-0.5">Pending</p>
            </div>
            <div className="bg-white/15 rounded-xl px-4 py-3 text-center min-w-[80px]">
              <p className="font-primary text-2xl">{tenureLabel}</p>
              <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-white/70 mt-0.5">Tenure</p>
            </div>
          </div>
        </div>

        {/* ── Employee Info Strip ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: FaUser,     label:'Email',      value: employee.email },
            { icon: FaBuilding, label:'Department', value: employee.department },
            { icon: FaBriefcase,label:'Position',   value: employee.position },
            { icon: FaClock,    label:'Hired',       value: new Date(employee.hire_date).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-white rounded-2xl border border-gray-100 px-4 py-3">
              <div className="flex items-center gap-2 mb-0.5">
                <Icon className="text-accent text-xs shrink-0" />
                <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{label}</p>
              </div>
              <p className="text-sm font-medium text-gray-800 truncate">{value}</p>
            </div>
          ))}
        </div>

        {/* ── Leave Balance Cards ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-primary text-xl text-gray-800">My Leave Balance</h2>
            <div className="flex gap-3 text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">
              <span>{totalUsed}d used</span>
              <span>·</span>
              <span>{totalPaid}d allocated</span>
            </div>
          </div>
          {leave_balance.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-300">
              <FaUmbrellaBeach className="text-3xl mx-auto mb-2 opacity-40" />
              <p className="text-sm">No balance records yet. Contact HR to initialise your leave balances.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {leave_balance.map((b, i) => {
                const pct = b.allowed > 0 ? Math.min(100, Math.round((b.used / b.allowed) * 100)) : 0;
                const low = b.remaining <= 2;
                return (
                  <div key={i} className={`bg-white rounded-2xl border p-4 ${low ? 'border-red-200 bg-red-50/40' : 'border-gray-100'}`}>
                    <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-2">{b.leave_type}</p>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className={`font-primary text-3xl ${low ? 'text-red-500' : 'text-accent'}`}>{b.remaining}</span>
                      <span className="text-xs text-gray-400 font-tertiary">/ {b.allowed}d</span>
                    </div>
                    <BalanceBar used={b.used} allowed={b.allowed} />
                    <p className="text-[10px] text-gray-400 mt-1.5">
                      {b.used}d used{b.carry_over ? ` · +${b.carry_over}d carried` : ''}
                      {low && <span className="text-red-400 ml-1">⚠ Low</span>}
                    </p>
                    {pct >= 90 && (
                      <p className="text-[9px] text-red-400 font-tertiary uppercase tracking-wide mt-1">{100 - pct}% remaining</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Leave Requests Section ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-primary text-xl text-gray-800">Leave Requests</h2>
              <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-0.5">
                {allLeaves.length} total · {allLeaves.filter(l => l.status === 'approved').length} approved · {pending_leaves.length} pending
              </p>
            </div>
            <button onClick={() => { setShowForm(v => !v); setSubmitMsg(''); }}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
              {showForm ? <><FaTimes /> Cancel</> : <><FaPlus /> New Request</>}
            </button>
          </div>

          {/* ── New Request Form ── */}
          {showForm && (
            <div className="border-b border-gray-100 px-5 py-5 bg-gray-50/50 space-y-4">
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
                    <select value={form.leaveTypeId} onChange={e => setForm(f => ({ ...f, leaveTypeId: Number(e.target.value) }))}
                      className="w-full appearance-none border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm bg-white focus:outline-none focus:border-accent">
                      <option value={0}>Select leave type…</option>
                      {leaveTypes.map(lt => {
                        const bal = leave_balance.find(b => b.leave_type === lt.name);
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
                  <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">End Date *</label>
                  <input type="date" value={form.endDate} min={form.startDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                </div>
              </div>
              {/* Balance check */}
              {form.leaveTypeId > 0 && (
                <div className={`rounded-xl px-4 py-3 flex items-start gap-2 text-sm ${overBudget ? 'bg-red-50 text-red-600' : 'bg-accent/5 text-accent'}`}>
                  {overBudget ? <FaExclamationTriangle className="mt-0.5 shrink-0" /> : <FaInfoCircle className="mt-0.5 shrink-0" />}
                  <span>
                    <strong>{reqDays} day{reqDays !== 1 ? 's' : ''}</strong> requested
                    {selBal
                      ? ` · ${selBal.remaining}d remaining (${selBal.used}d used of ${selBal.allowed}d)`
                      : ' · no balance record — contact HR'}
                    {overBudget && ' — exceeds your remaining balance'}
                  </span>
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={submitLeave} disabled={submitting || !form.leaveTypeId}
                  className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                  <FaCheck /> {submitting ? 'Submitting…' : 'Submit Request'}
                </button>
              </div>
            </div>
          )}

          {/* ── Filter Bar ── */}
          <div className="px-5 py-3 border-b border-gray-50 flex gap-2 flex-wrap">
            {['', 'pending', 'approved', 'rejected'].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)}
                className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-xl border transition-all ${
                  filterStatus === s ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 bg-white hover:border-accent/40'}`}>
                {s || 'All'} ({s ? allLeaves.filter(l => l.status === s).length : allLeaves.length})
              </button>
            ))}
          </div>

          {/* ── Requests Table ── */}
          {filteredLeaves.length === 0 ? (
            <div className="p-10 text-center text-gray-300">
              <FaUmbrellaBeach className="text-4xl mx-auto mb-2 opacity-40" />
              <p className="text-sm">{filterStatus ? `No ${filterStatus} requests.` : 'No leave requests yet.'}</p>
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
                    {['Leave Type', 'From', 'To', 'Days', 'Status', 'Applied', 'Review Note'].map(h => (
                      <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLeaves.map(l => {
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
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                          {l.applied_on ? l.applied_on.split('T')[0] : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 max-w-[160px]">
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

        {/* ── Footer ── */}
        <p className="text-center text-[10px] text-gray-300 font-tertiary uppercase tracking-[2px] pb-4">
          Employee Self-Service Portal · {employee.employee_id}
        </p>

      </div>
    </div>
  );
}
