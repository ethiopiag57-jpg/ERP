import { useState, useEffect, useCallback } from 'react';
import {
  FaPlus, FaTimes, FaSearch, FaEdit, FaTrash, FaCheck,
  FaBan, FaMoneyBillWave, FaFileContract, FaUserShield,
  FaChevronDown, FaChevronUp, FaDownload, FaEye,
  FaHandshake, FaHistory, FaExclamationTriangle,
} from 'react-icons/fa';
import * as api from '../../api';
import type {
  ApiEmployeeLoan, ApiLoanGuarantor, ApiLoanRepayment,
  ApiLoanSummary, LoanStatus, LoanPaymentMethod,
} from '../../api';
import { useHR } from '../../context/HRContext';

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (n: string | number) =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STATUS_META: Record<LoanStatus, { bg: string; text: string; dot: string; label: string }> = {
  pending:   { bg: 'bg-yellow-100',  text: 'text-yellow-700',  dot: 'bg-yellow-400',  label: 'Pending'   },
  approved:  { bg: 'bg-blue-100',    text: 'text-blue-700',    dot: 'bg-blue-400',    label: 'Approved'  },
  active:    { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Active'    },
  settled:   { bg: 'bg-gray-100',    text: 'text-gray-600',    dot: 'bg-gray-400',    label: 'Settled'   },
  rejected:  { bg: 'bg-red-100',     text: 'text-red-600',     dot: 'bg-red-400',     label: 'Rejected'  },
  cancelled: { bg: 'bg-orange-100',  text: 'text-orange-600',  dot: 'bg-orange-400',  label: 'Cancelled' },
};

function StatusBadge({ status }: { status: LoanStatus }) {
  const m = STATUS_META[status] ?? STATUS_META.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-tertiary uppercase tracking-[1.5px] ${m.bg} ${m.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function ProgressBar({ paid, total }: { paid: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const colour = pct >= 90 ? 'bg-emerald-400' : pct >= 50 ? 'bg-blue-400' : 'bg-amber-400';
  return (
    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${colour}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Summary Cards ─────────────────────────────────────────────────────────────
function SummaryCards({ summary }: { summary: ApiLoanSummary | null }) {
  if (!summary) return null;
  const cards = [
    { label: 'Total Loans',      value: summary.total_loans,                         sub: 'applications',    color: 'text-blue-600',    bg: 'bg-blue-50'    },
    { label: 'Total Disbursed',  value: `ETB ${fmt(summary.total_disbursed)}`,        sub: 'principal given', color: 'text-accent',       bg: 'bg-accent/10'  },
    { label: 'Total Repaid',     value: `ETB ${fmt(summary.total_repaid)}`,           sub: 'collected so far',color: 'text-emerald-600',  bg: 'bg-emerald-50' },
    { label: 'Outstanding',      value: `ETB ${fmt(summary.total_outstanding)}`,      sub: 'remaining',       color: 'text-red-500',      bg: 'bg-red-50'     },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map(c => (
        <div key={c.label} className={`${c.bg} rounded-2xl p-4`}>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{c.label}</p>
          <p className={`font-primary text-xl ${c.color}`}>{c.value}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}

// ── Loan Form Modal ───────────────────────────────────────────────────────────
interface LoanFormData {
  employee: number | '';
  loan_type: string;
  loan_amount: string;
  interest_rate: string;
  start_date: string;
  expected_end_date: string;
  installment_amount: string;
  installments_total: string;
  payment_method: LoanPaymentMethod;
  purpose: string;
  approval_manager: number | '';
  notes: string;
}

const EMPTY_LOAN: LoanFormData = {
  employee: '', loan_type: 'Salary Advance', loan_amount: '',
  interest_rate: '0', start_date: '', expected_end_date: '',
  installment_amount: '', installments_total: '1',
  payment_method: 'salary_deduction', purpose: '', approval_manager: '', notes: '',
};

function LoanFormModal({ loan, onClose, onSaved, employees }: {
  loan: ApiEmployeeLoan | null;
  onClose: () => void;
  onSaved: (l: ApiEmployeeLoan) => void;
  employees: { id: number; name: string; employee_id: string }[];
}) {
  const [form, setForm] = useState<LoanFormData>(() => loan ? {
    employee: loan.employee,
    loan_type: loan.loan_type,
    loan_amount: loan.loan_amount,
    interest_rate: loan.interest_rate,
    start_date: loan.start_date,
    expected_end_date: loan.expected_end_date ?? '',
    installment_amount: loan.installment_amount,
    installments_total: String(loan.installments_total),
    payment_method: loan.payment_method,
    purpose: loan.purpose,
    approval_manager: loan.approval_manager ?? '',
    notes: loan.notes,
  } : EMPTY_LOAN);
  const [agreementFile, setAgreementFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof LoanFormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.employee) { setError('Please select an employee.'); return; }
    if (!form.loan_amount || Number(form.loan_amount) <= 0) { setError('Loan amount is required.'); return; }
    if (!form.start_date) { setError('Start date is required.'); return; }
    setSaving(true); setError('');
    try {
      const fd = new FormData();
      (Object.entries(form) as [string, string | number][]).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, String(v));
      });
      if (agreementFile) fd.append('loan_agreement', agreementFile);
      const result = loan
        ? await api.updateLoan(loan.id, fd)
        : await api.createLoan(fd);
      onSaved(result);
    } catch (err: unknown) {
      const e = err as { body?: Record<string, string[]> };
      const msgs = e?.body ? Object.values(e.body).flat().join(' ') : 'Save failed.';
      setError(msgs);
    } finally { setSaving(false); }
  }

  const field = (label: string, node: React.ReactNode, required = false) => (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {node}
    </div>
  );

  const inp = (k: keyof LoanFormData, type = 'text', placeholder = '') => (
    <input type={type} value={form[k] as string} onChange={set(k)} placeholder={placeholder}
      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="font-primary text-xl text-gray-800">{loan ? 'Edit Loan' : 'New Loan Application'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors"><FaTimes className="text-xs" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600 flex items-center gap-2"><FaExclamationTriangle />{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('Employee', (
              <select value={form.employee} onChange={set('employee')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent">
                <option value="">— select employee —</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_id})</option>)}
              </select>
            ), true)}
            {field('Loan Type', inp('loan_type', 'text', 'e.g. Salary Advance'))}
            {field('Loan Amount (ETB)', inp('loan_amount', 'number', '0.00'), true)}
            {field('Interest Rate (%)', inp('interest_rate', 'number', '0'))}
            {field('Start Date', inp('start_date', 'date'), true)}
            {field('Expected End Date', inp('expected_end_date', 'date'))}
            {field('Monthly Installment (ETB)', inp('installment_amount', 'number', '0.00'))}
            {field('No. of Installments', inp('installments_total', 'number', '1'))}
            {field('Payment Method', (
              <select value={form.payment_method} onChange={set('payment_method')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent">
                <option value="salary_deduction">Salary Deduction</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
              </select>
            ))}
            {field('Approval Manager', (
              <select value={form.approval_manager} onChange={set('approval_manager')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent">
                <option value="">— none —</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            ))}
          </div>
          {field('Purpose', <textarea value={form.purpose} onChange={set('purpose')} rows={2} placeholder="Reason for loan…" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />)}
          {field('Loan Agreement (PDF)', (
            <input type="file" accept=".pdf,.doc,.docx" onChange={e => setAgreementFile(e.target.files?.[0] ?? null)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
          ))}
          {field('Notes', <textarea value={form.notes} onChange={set('notes')} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />)}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] bg-accent text-white hover:bg-accent/90 transition-colors disabled:opacity-50">
              {saving ? 'Saving…' : loan ? 'Update Loan' : 'Create Loan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Guarantor Form Modal ──────────────────────────────────────────────────────
interface GForm {
  guarantor_name: string; national_id_passport: string; home_address: string;
  workplace_job_title: string; monthly_income: string; phone: string;
  email: string; relationship_to_employee: string;
  secondary_guarantor_name: string; secondary_phone: string;
  secondary_national_id: string; secondary_address: string; notes: string;
  guarantor_type: string;
  classification: string;
  is_active: boolean;
  linked_employee: string;
}
const EMPTY_G: GForm = {
  guarantor_name: '', national_id_passport: '', home_address: '',
  workplace_job_title: '', monthly_income: '', phone: '',
  email: '', relationship_to_employee: '',
  secondary_guarantor_name: '', secondary_phone: '',
  secondary_national_id: '', secondary_address: '', notes: '',
  guarantor_type: 'loan',
  classification: 'individual',
  is_active: true,
  linked_employee: '',
};

function GuarantorFormModal({ loanId, guarantor, onClose, onSaved, employees }: {
  loanId: number; guarantor: ApiLoanGuarantor | null;
  onClose: () => void; onSaved: (g: ApiLoanGuarantor) => void;
  employees: { id: number; name: string; employee_id?: string; employeeId?: string }[];
}) {
  const [form, setForm] = useState<GForm>(() => guarantor ? {
    guarantor_name: guarantor.guarantor_name,
    national_id_passport: guarantor.national_id_passport,
    home_address: guarantor.home_address,
    workplace_job_title: guarantor.workplace_job_title,
    monthly_income: guarantor.monthly_income ?? '',
    phone: guarantor.phone, email: guarantor.email,
    relationship_to_employee: guarantor.relationship_to_employee,
    secondary_guarantor_name: guarantor.secondary_guarantor_name,
    secondary_phone: guarantor.secondary_phone,
    secondary_national_id: guarantor.secondary_national_id,
    secondary_address: guarantor.secondary_address, notes: guarantor.notes,
    guarantor_type: (guarantor as any).guarantor_type ?? 'loan',
    classification:  (guarantor as any).classification  ?? 'individual',
    is_active:        (guarantor as any).is_active ?? true,
    linked_employee:  String((guarantor as any).linked_employee ?? ''),
  } : EMPTY_G);
  const [idCopyFile, setIdCopyFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof GForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.guarantor_name) { setError('Guarantor name is required.'); return; }
    setSaving(true); setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== null && v !== undefined) fd.append(k, String(v)); });
      if (idCopyFile) fd.append('id_copy', idCopyFile);
      const result = guarantor
        ? await api.updateLoanGuarantor(guarantor.id, fd)
        : await api.createLoanGuarantor(loanId, fd);
      onSaved(result);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: Record<string, string[]> | string };
      if (e?.body && typeof e.body === 'object') {
        const msgs = Object.entries(e.body).map(([field, errs]) => field + ': ' + (Array.isArray(errs) ? errs.join(', ') : String(errs))).join(' | ');
        setError(msgs || 'Save failed.');
      } else {
        setError(typeof e?.body === 'string' ? e.body : 'Save failed (HTTP ' + (e?.status ?? '?') + '). See console.');
        console.error('[GuarantorForm] error:', err);
      }
    } finally { setSaving(false); }
  }

  const f = (label: string, node: React.ReactNode) => (
    <div><label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>{node}</div>
  );
  const inp = (k: keyof GForm, type = 'text', placeholder = '') => (
    <input type={type} value={String(form[k] ?? '')} onChange={set(k)} placeholder={placeholder}
      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <FaUserShield className="text-accent text-sm" />
            </div>
            <div>
              <h2 className="font-primary text-lg text-gray-900">
                {guarantor ? 'Edit Guarantor' : 'Add Guarantor'}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">Legal guarantor / warranty for this loan</p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors">
            <FaTimes className="text-xs" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600 flex items-center gap-2">
              <FaExclamationTriangle className="shrink-0" /> {error}
            </div>
          )}

          {/* ── Classification strip ── */}
          <div className="bg-gradient-to-br from-slate-50 to-gray-50 rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-accent/10 flex items-center justify-center">
                  <FaUserShield className="text-accent text-[10px]" />
                </div>
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-[2px]">
                  Guarantor Classification
                </p>
              </div>
              {/* Active / Inactive toggle */}
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-semibold uppercase tracking-wide ${form.is_active ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {form.is_active ? 'Active' : 'Inactive'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.is_active}
                  onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                  className={`relative w-11 h-6 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-emerald-300
                    ${form.is_active ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                  <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${form.is_active ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Guarantee Type dropdown */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  Guarantee Type <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.guarantor_type}
                    onChange={e => setForm(f => ({ ...f, guarantor_type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-10 text-sm focus:outline-none focus:border-accent bg-white appearance-none cursor-pointer">
                    <option value="loan">💰  Loan — Repayment guarantee</option>
                    <option value="warranty">🔒  Warranty — Asset / property</option>
                    <option value="employment">🏢  Employment — Confirmation</option>
                    <option value="other">📋  Other — Custom type</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {/* Colour badge showing selected type */}
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide
                    ${{ loan:'bg-accent/10 text-accent', warranty:'bg-orange-100 text-orange-700', employment:'bg-blue-100 text-blue-700', other:'bg-gray-100 text-gray-500' }[form.guarantor_type as string] ?? 'bg-gray-100 text-gray-500'}`}>
                    {{ loan:'💰 Loan', warranty:'🔒 Warranty', employment:'🏢 Employment', other:'📋 Other' }[form.guarantor_type as string] ?? form.guarantor_type}
                  </span>
                </div>
              </div>

              {/* Entity Classification dropdown */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  Entity Classification <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.classification}
                    onChange={e => setForm(f => ({ ...f, classification: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-10 text-sm focus:outline-none focus:border-accent bg-white appearance-none cursor-pointer">
                    <option value="individual">👤  Individual — Personal guarantor</option>
                    <option value="company">🏬  Company — Organisation / Business</option>
                    <option value="government">🏛️  Government — Public entity</option>
                    <option value="internal">🏨  Internal — Hotel staff member</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide
                    ${{ individual:'bg-purple-100 text-purple-700', company:'bg-indigo-100 text-indigo-700', government:'bg-teal-100 text-teal-700', internal:'bg-emerald-100 text-emerald-700' }[form.classification as string] ?? 'bg-gray-100 text-gray-500'}`}>
                    {{ individual:'👤 Individual', company:'🏬 Company', government:'🏛️ Government', internal:'🏨 Internal' }[form.classification as string] ?? form.classification}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Primary Guarantor ── */}
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent font-semibold border-b border-gray-100 pb-2 mb-4">
              Primary Guarantor
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {f('Full Name *', inp('guarantor_name', 'text', 'Full legal name'))}
              {f('National ID / Passport', inp('national_id_passport', 'text', 'ID or Passport number'))}
              {f('Phone', inp('phone', 'tel', '+251...'))}
              {f('Email', inp('email', 'email', 'example@email.com'))}
              {f('Relationship to Employee', (
                <select
                  value={form.relationship_to_employee}
                  onChange={e => setForm(f => ({ ...f, relationship_to_employee: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                  <option value="">— select —</option>
                  <option value="father">Father</option>
                  <option value="mother">Mother</option>
                  <option value="spouse">Spouse</option>
                  <option value="sibling">Sibling</option>
                  <option value="relative">Relative</option>
                  <option value="colleague">Colleague</option>
                  <option value="friend">Friend</option>
                  <option value="manager">Manager</option>
                  <option value="other">Other</option>
                </select>
              ))}
              {f('Workplace / Job Title', inp('workplace_job_title', 'text', 'Employer & job title'))}
              {f('Monthly Income (ETB)', inp('monthly_income', 'number', '0.00'))}
              {f('ID Copy (scan / photo)', (
                <input type="file" accept="image/*,.pdf"
                  onChange={e => setIdCopyFile(e.target.files?.[0] ?? null)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
              ))}
              {f('Linked Employee (optional)', (
                <select
                  value={form.linked_employee}
                  onChange={e => setForm(f => ({ ...f, linked_employee: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                  <option value="">— none (external guarantor) —</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={String(emp.id)}>
                      {emp.name} ({emp.employee_id ?? emp.employeeId})
                    </option>
                  ))}
                </select>
              ))}
            </div>
            <div className="mt-4">
              {f('Home Address', (
                <textarea value={form.home_address} onChange={set('home_address')} rows={2}
                  placeholder="Residential address…"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />
              ))}
            </div>
          </div>

          {/* ── Secondary / Backup Guarantor ── */}
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 font-semibold border-b border-gray-100 pb-2 mb-4">
              Secondary / Backup Guarantor <span className="normal-case text-gray-300 font-normal ml-1">(optional)</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {f('Backup Full Name', inp('secondary_guarantor_name', 'text', 'Backup contact full name'))}
              {f('Backup Phone', inp('secondary_phone', 'tel', '+251...'))}
              {f('Backup National ID', inp('secondary_national_id', 'text', 'ID or Passport'))}
            </div>
            <div className="mt-4">
              {f('Backup Address', (
                <textarea value={form.secondary_address} onChange={set('secondary_address')} rows={2}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />
              ))}
            </div>
          </div>

          {/* ── Notes ── */}
          {f('Notes', (
            <textarea value={form.notes} onChange={set('notes')} rows={2}
              placeholder="Any additional legal notes…"
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />
          ))}

          {/* ── Actions ── */}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] bg-accent text-white hover:bg-accent/90 disabled:opacity-50 transition-colors">
              {saving
                ? <><FaHandshake className="text-[10px] animate-pulse" /> Saving…</>
                : <><FaHandshake className="text-[10px]" /> {guarantor ? 'Update Guarantor' : 'Add Guarantor'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Repayment Form Modal ──────────────────────────────────────────────────────
function RepaymentModal({ loan, onClose, onSaved }: {
  loan: ApiEmployeeLoan; onClose: () => void;
  onSaved: (r: ApiLoanRepayment) => void;
}) {
  const [amount, setAmount] = useState(loan.installment_amount);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [method, setMethod] = useState<LoanPaymentMethod>(loan.payment_method);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) { setError('Enter a valid amount.'); return; }
    setSaving(true); setError('');
    try {
      const result = await api.createLoanRepayment(loan.id, { amount, payment_date: date, method, note });
      onSaved(result);
    } catch { setError('Failed to record repayment.'); }
    finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="font-primary text-xl">Record Repayment</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors"><FaTimes className="text-xs" /></button>
        </div>
        <div className="px-6 py-3 bg-gray-50 rounded-none text-sm">
          <span className="text-gray-500">Employee: </span><b>{loan.employee_name}</b>
          <span className="mx-3 text-gray-300">|</span>
          <span className="text-gray-500">Outstanding: </span><b className="text-red-500">ETB {fmt(loan.remaining_balance)}</b>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">{error}</div>}
          {[
            ['Amount (ETB)', <input key="a" type="number" value={amount} onChange={e => setAmount(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />],
            ['Payment Date', <input key="d" type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />],
            ['Method', <select key="m" value={method} onChange={e => setMethod(e.target.value as LoanPaymentMethod)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"><option value="salary_deduction">Salary Deduction</option><option value="bank_transfer">Bank Transfer</option><option value="cash">Cash</option></select>],
            ['Note', <input key="n" type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="Optional note…" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />],
          ].map(([label, node]) => (
            <div key={label as string}>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
              {node}
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50 transition-colors">
              {saving ? 'Saving…' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Detail Panel ──────────────────────────────────────────────────────────────
function LoanDetailPanel({ loan, onClose, onChanged, employees }: {
  loan: ApiEmployeeLoan; onClose: () => void;
  onChanged: (l: ApiEmployeeLoan) => void;
  employees: { id: number; name: string; employee_id: string }[];
}) {
  const [tab, setTab] = useState<'info' | 'guarantors' | 'repayments'>('info');
  const [showGuarantorForm, setShowGuarantorForm] = useState(false);
  const [editGuarantor, setEditGuarantor] = useState<ApiLoanGuarantor | null>(null);
  const [showRepayForm, setShowRepayForm] = useState(false);
  const [localLoan, setLocalLoan] = useState(() => ({
    ...loan,
    guarantors: loan.guarantors ?? [],
    repayments: loan.repayments ?? [],
  }));
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setLocalLoan({ ...loan, guarantors: loan.guarantors ?? [], repayments: loan.repayments ?? [] });
  }, [loan]);

  async function doAction(action: 'approve' | 'reject' | 'settle') {
    setActionError('');
    try {
      let result: ApiEmployeeLoan;
      if (action === 'approve') result = await api.approveLoan(localLoan.id, {});
      else if (action === 'reject') result = await api.rejectLoan(localLoan.id, 'Rejected by HR');
      else result = await api.settleLoan(localLoan.id);
      setLocalLoan(result); onChanged(result);
    } catch { setActionError('Action failed. Please try again.'); }
  }

  async function deleteGuarantor(id: number) {
    if (!confirm('Remove this guarantor?')) return;
    await api.deleteLoanGuarantor(id);
    const updated = await api.fetchLoan(localLoan.id);
    setLocalLoan(updated); onChanged(updated);
  }

  async function deleteRepayment(id: number) {
    if (!confirm('Delete this repayment record?')) return;
    await api.deleteLoanRepayment(id);
    const updated = await api.fetchLoan(localLoan.id);
    setLocalLoan(updated); onChanged(updated);
  }

  const pct = localLoan.installments_total > 0
    ? Math.round((localLoan.installments_paid / localLoan.installments_total) * 100)
    : 0;

  const TABS = [
    { id: 'info',       label: 'Loan Info',    icon: FaFileContract },
    { id: 'guarantors', label: `Guarantors (${(localLoan.guarantors ?? []).length})`, icon: FaHandshake },
    { id: 'repayments', label: `Repayments (${(localLoan.repayments ?? []).length})`, icon: FaHistory },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100 shrink-0">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <StatusBadge status={localLoan.status} />
              <span className="text-[11px] text-gray-400 font-tertiary uppercase tracking-[1.5px]">{localLoan.loan_type}</span>
            </div>
            <h2 className="font-primary text-xl text-gray-800">{localLoan.employee_name}</h2>
            <p className="text-xs text-gray-400">{localLoan.employee_id_no} · {localLoan.department}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 shrink-0 transition-colors"><FaTimes className="text-xs" /></button>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100 shrink-0">
          {[
            { label: 'Principal', value: `ETB ${fmt(localLoan.loan_amount)}` },
            { label: 'Repaid',    value: `ETB ${fmt(localLoan.total_repaid)}`, color: 'text-emerald-600' },
            { label: 'Balance',   value: `ETB ${fmt(localLoan.remaining_balance)}`, color: 'text-red-500' },
          ].map(s => (
            <div key={s.label} className="px-4 py-3 text-center">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{s.label}</p>
              <p className={`font-primary text-base ${s.color ?? 'text-gray-800'}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Progress */}
        <div className="px-6 py-3 shrink-0">
          <div className="flex justify-between text-[11px] text-gray-400 mb-1">
            <span>{localLoan.installments_paid} / {localLoan.installments_total} instalments</span>
            <span>{pct}%</span>
          </div>
          <ProgressBar paid={localLoan.installments_paid} total={localLoan.installments_total} />
        </div>

        {/* Action buttons */}
        {actionError && <div className="mx-6 mb-2 text-xs text-red-500 bg-red-50 rounded-xl px-3 py-2">{actionError}</div>}
        <div className="px-6 pb-3 flex gap-2 flex-wrap shrink-0">
          {localLoan.status === 'pending' && (
            <button onClick={() => doAction('approve')} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-tertiary uppercase tracking-[1.5px] bg-blue-500 text-white hover:bg-blue-600 transition-colors">
              <FaCheck className="text-[10px]" /> Approve
            </button>
          )}
          {localLoan.status === 'pending' && (
            <button onClick={() => doAction('reject')} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-tertiary uppercase tracking-[1.5px] bg-red-500 text-white hover:bg-red-600 transition-colors">
              <FaBan className="text-[10px]" /> Reject
            </button>
          )}
          {(localLoan.status === 'approved' || localLoan.status === 'active') && (
            <button onClick={() => setShowRepayForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-tertiary uppercase tracking-[1.5px] bg-emerald-500 text-white hover:bg-emerald-600 transition-colors">
              <FaMoneyBillWave className="text-[10px]" /> Record Payment
            </button>
          )}
          {localLoan.status === 'active' && (
            <button onClick={() => doAction('settle')} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-tertiary uppercase tracking-[1.5px] bg-gray-600 text-white hover:bg-gray-700 transition-colors">
              <FaCheck className="text-[10px]" /> Mark Settled
            </button>
          )}
          {localLoan.loan_agreement_url && (
            <a href={localLoan.loan_agreement_url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-tertiary uppercase tracking-[1.5px] bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors">
              <FaDownload className="text-[10px]" /> Agreement
            </a>
          )}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 shrink-0 px-4">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-3 text-[11px] font-tertiary uppercase tracking-[1.5px] border-b-2 transition-colors ${tab === t.id ? 'border-accent text-accent' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
              <t.icon className="text-[10px]" />{t.label}
            </button>
          ))}
        </div>

        {/* Tab body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'info' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                ['Loan Type', localLoan.loan_type],
                ['Payment Method', localLoan.payment_method.replace(/_/g,' ')],
                ['Interest Rate', `${localLoan.interest_rate}%`],
                ['Monthly Installment', `ETB ${fmt(localLoan.installment_amount)}`],
                ['Start Date', localLoan.start_date],
                ['Expected End Date', localLoan.expected_end_date ?? '—'],
                ['Approval Manager', localLoan.approval_manager_name ?? '—'],
                ['Approved At', localLoan.approved_at ? new Date(localLoan.approved_at).toLocaleDateString() : '—'],
              ].map(([k, v]) => (
                <div key={k} className="bg-gray-50 rounded-xl px-4 py-3">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-0.5">{k}</p>
                  <p className="text-gray-700 font-medium capitalize">{v}</p>
                </div>
              ))}
              {localLoan.purpose && (
                <div className="sm:col-span-2 bg-gray-50 rounded-xl px-4 py-3">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-0.5">Purpose</p>
                  <p className="text-gray-700">{localLoan.purpose}</p>
                </div>
              )}
              {localLoan.rejection_reason && (
                <div className="sm:col-span-2 bg-red-50 rounded-xl px-4 py-3 border border-red-100">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-red-400 mb-0.5">Rejection Reason</p>
                  <p className="text-red-600">{localLoan.rejection_reason}</p>
                </div>
              )}
            </div>
          )}

          {tab === 'guarantors' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button onClick={() => { setEditGuarantor(null); setShowGuarantorForm(true); }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] bg-accent text-white hover:bg-accent/90 transition-colors">
                  <FaPlus className="text-[10px]" /> Add Guarantor
                </button>
              </div>
              {(localLoan.guarantors ?? []).length === 0 && <p className="text-center text-gray-400 text-sm py-8">No guarantors added yet.</p>}
              {(localLoan.guarantors ?? []).map(g => (
                <div key={g.id} className="border border-gray-200 rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <p className="font-semibold text-gray-800">{g.guarantor_name}</p>
                        {(g as any).guarantor_type && (
                          <span className={`text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full
                            ${{ loan:'bg-accent/10 text-accent', warranty:'bg-orange-100 text-orange-700', employment:'bg-blue-100 text-blue-700', other:'bg-gray-100 text-gray-500' }[(g as any).guarantor_type as string] ?? 'bg-gray-100 text-gray-500'}`}>
                            {{ loan:'Loan', warranty:'Warranty', employment:'Employment', other:'Other' }[(g as any).guarantor_type as string] ?? (g as any).guarantor_type}
                          </span>
                        )}
                        {(g as any).classification && (
                          <span className="text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            {{ individual:'Individual', company:'Company', government:'Government', internal:'Internal' }[(g as any).classification as string] ?? (g as any).classification}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">{g.relationship_to_employee || 'Guarantor'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setEditGuarantor(g); setShowGuarantorForm(true); }} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-colors"><FaEdit className="text-xs" /></button>
                      <button onClick={() => deleteGuarantor(g.id)} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"><FaTrash className="text-xs" /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                    {g.national_id_passport && <span><b>ID:</b> {g.national_id_passport}</span>}
                    {g.phone && <span><b>Phone:</b> {g.phone}</span>}
                    {g.workplace_job_title && <span><b>Job:</b> {g.workplace_job_title}</span>}
                    {g.monthly_income && <span><b>Income:</b> ETB {fmt(g.monthly_income)}</span>}
                  </div>
                  {g.home_address && <p className="text-xs text-gray-400"><b>Address:</b> {g.home_address}</p>}
                  {g.secondary_guarantor_name && (
                    <div className="mt-2 pt-2 border-t border-dashed border-gray-100 text-xs text-gray-400">
                      <span className="font-medium text-gray-500">Backup: </span>{g.secondary_guarantor_name}
                      {g.secondary_phone && <span className="ml-2">· {g.secondary_phone}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'repayments' && (
            <div className="space-y-4">
              {/* Repayment progress summary */}
              <div className="bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-100 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-tertiary uppercase tracking-[2px] text-emerald-700 font-semibold">Repayment Progress</p>
                  <span className="text-xs font-bold text-emerald-700">
                    {localLoan.installments_paid} / {localLoan.installments_total} instalments
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <div className="bg-white rounded-xl p-3 text-center">
                    <p className="font-primary text-base font-bold text-emerald-600">ETB {fmt(localLoan.total_repaid)}</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5">Total Paid</p>
                  </div>
                  <div className="bg-white rounded-xl p-3 text-center">
                    <p className="font-primary text-base font-bold text-red-500">ETB {fmt(localLoan.remaining_balance)}</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5">Remaining</p>
                  </div>
                  <div className="bg-white rounded-xl p-3 text-center">
                    <p className="font-primary text-base font-bold text-blue-600">ETB {fmt(localLoan.loan_amount)}</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5">Principal</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-gray-500">
                    <span>Paid {pct}%</span>
                    <span>{100 - pct}% remaining</span>
                  </div>
                  <div className="w-full h-3 bg-emerald-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 100 ? 'bg-emerald-500' : pct >= 50 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Repayment timeline */}
              {(localLoan.repayments ?? []).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-400">
                  <FaHistory className="text-3xl text-gray-200" />
                  <p className="text-sm">No repayments recorded yet.</p>
                  {(localLoan.status === 'approved' || localLoan.status === 'active') && (
                    <button onClick={() => setShowRepayForm(true)}
                      className="mt-2 flex items-center gap-2 bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl hover:bg-emerald-600 transition-colors">
                      <FaMoneyBillWave className="text-[10px]" /> Record First Payment
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Payment History</p>
                  {(() => {
                    // Build running balance for each payment (sort by date ascending)
                    const sorted = [...(localLoan.repayments ?? [])].sort(
                      (a, b) => new Date(a.payment_date).getTime() - new Date(b.payment_date).getTime()
                    );
                    let cumulative = 0;
                    return sorted.map((r, idx) => {
                      cumulative += Number(r.amount);
                      const runningPct = Number(localLoan.loan_amount) > 0
                        ? Math.min(100, Math.round((cumulative / Number(localLoan.loan_amount)) * 100))
                        : 0;
                      const isLast = idx === sorted.length - 1;
                      return (
                        <div key={r.id} className={`border rounded-xl overflow-hidden ${isLast ? 'border-emerald-200 bg-emerald-50/40' : 'border-gray-100 bg-white'}`}>
                          <div className="flex items-center gap-3 px-4 py-3">
                            {/* Instalment number badge */}
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0
                              ${isLast ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                              {idx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className={`font-semibold text-sm ${isLast ? 'text-emerald-700' : 'text-gray-800'}`}>
                                  ETB {fmt(r.amount)}
                                </p>
                                <span className="text-[10px] text-gray-400 shrink-0">{r.payment_date}</span>
                              </div>
                              <div className="flex items-center justify-between gap-2 mt-0.5">
                                <p className="text-xs text-gray-400 capitalize">{r.method.replace(/_/g, ' ')}</p>
                                <span className="text-[10px] font-semibold text-emerald-600 shrink-0">
                                  Cumulative: ETB {fmt(cumulative)} ({runningPct}%)
                                </span>
                              </div>
                              {r.note && <p className="text-xs text-gray-400 italic mt-0.5 truncate">{r.note}</p>}
                              {/* Mini running progress bar */}
                              <div className="mt-1.5 w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${runningPct >= 100 ? 'bg-emerald-500' : runningPct >= 50 ? 'bg-blue-400' : 'bg-amber-400'}`}
                                  style={{ width: `${runningPct}%` }}
                                />
                              </div>
                            </div>
                            <button onClick={() => deleteRepayment(r.id)}
                              className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-300 hover:bg-red-50 hover:text-red-400 transition-colors shrink-0">
                              <FaTrash className="text-[9px]" />
                            </button>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showGuarantorForm && (
        <GuarantorFormModal loanId={localLoan.id} guarantor={editGuarantor}
          employees={employees}
          onClose={() => setShowGuarantorForm(false)}
          onSaved={async () => { const u = await api.fetchLoan(localLoan.id); setLocalLoan(u); onChanged(u); setShowGuarantorForm(false); }} />
      )}
      {showRepayForm && (
        <RepaymentModal loan={localLoan} onClose={() => setShowRepayForm(false)}
          onSaved={async () => { const u = await api.fetchLoan(localLoan.id); setLocalLoan(u); onChanged(u); setShowRepayForm(false); }} />
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function HRLoans() {
  const { employees } = useHR();
  const [loans, setLoans] = useState<ApiEmployeeLoan[]>([]);
  const [summary, setSummary] = useState<ApiLoanSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editLoan, setEditLoan] = useState<ApiEmployeeLoan | null>(null);
  const [detailLoan, setDetailLoan] = useState<ApiEmployeeLoan | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const empList = employees.map(e => ({ id: e.id, name: e.name, employee_id: e.employeeId }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ls, sum] = await Promise.all([
        api.fetchLoans({ status: filterStatus || undefined, search: search || undefined }),
        api.fetchLoanSummary(),
      ]);
      setLoans(ls);
      setSummary(sum);
    } catch { /* silently fail — show empty state */ }
    finally { setLoading(false); }
  }, [filterStatus, search]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(id: number) {
    if (!confirm('Delete this loan? This cannot be undone.')) return;
    await api.deleteLoan(id);
    setLoans(prev => prev.filter(l => l.id !== id));
    setSummary(await api.fetchLoanSummary());
  }

  function handleSaved(loan: ApiEmployeeLoan) {
    setLoans(prev => prev.some(l => l.id === loan.id)
      ? prev.map(l => l.id === loan.id ? loan : l)
      : [loan, ...prev]);
    setShowForm(false);
    setEditLoan(null);
    api.fetchLoanSummary().then(setSummary);
  }

  function handleChanged(loan: ApiEmployeeLoan) {
    setLoans(prev => prev.map(l => l.id === loan.id ? loan : l));
    if (detailLoan?.id === loan.id) setDetailLoan(loan);
    api.fetchLoanSummary().then(setSummary);
  }

  const ALL_STATUSES: LoanStatus[] = ['pending','approved','active','settled','rejected','cancelled'];

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-primary text-2xl text-gray-800">Employee Loans</h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage salary advances, loan agreements, repayments and guarantors</p>
        </div>
        <button onClick={() => { setEditLoan(null); setShowForm(true); }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-white text-xs font-tertiary uppercase tracking-[2px] hover:bg-accent/90 transition-colors shrink-0">
          <FaPlus className="text-[10px]" /> New Loan
        </button>
      </div>

      {/* Summary */}
      <SummaryCards summary={summary} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search employee name or ID…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-accent" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-600 focus:outline-none focus:border-accent">
          <option value="">All Statuses</option>
          {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
        </select>
      </div>

      {/* Loan list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="flex gap-1.5">{[0,1,2].map(i => <span key={i} className="w-2 h-2 rounded-full bg-accent/60 animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}</div>
        </div>
      ) : loans.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FaMoneyBillWave className="text-4xl mx-auto mb-3 opacity-20" />
          <p className="font-primary text-lg">No loans found</p>
          <p className="text-sm mt-1">Create a new loan to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {loans.map(loan => {
            const expanded = expandedId === loan.id;
            const m = STATUS_META[loan.status] ?? STATUS_META.pending;
            return (
              <div key={loan.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:border-accent/30 transition-colors">
                {/* Row */}
                <div className="flex items-center gap-4 p-4">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent font-primary text-sm shrink-0">
                    {loan.employee_name.charAt(0).toUpperCase()}
                  </div>
                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-800 truncate">{loan.employee_name}</p>
                      <span className="text-[10px] text-gray-400">{loan.employee_id_no}</span>
                      <StatusBadge status={loan.status} />
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400 flex-wrap">
                      <span>{loan.loan_type}</span>
                      <span>·</span>
                      <span className="font-medium text-gray-700">ETB {fmt(loan.loan_amount)}</span>
                      <span>·</span>
                      <span className={Number(loan.remaining_balance) > 0 ? 'text-red-500' : 'text-emerald-500'}>
                        Balance: ETB {fmt(loan.remaining_balance)}
                      </span>
                      <span>·</span>
                      <span>{loan.installments_paid}/{loan.installments_total} instalments</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar paid={loan.installments_paid} total={loan.installments_total} />
                    </div>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => setDetailLoan(loan)}
                      className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-accent/10 hover:text-accent transition-colors" title="View details">
                      <FaEye className="text-xs" />
                    </button>
                    <button onClick={() => { setEditLoan(loan); setShowForm(true); }}
                      className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-colors" title="Edit">
                      <FaEdit className="text-xs" />
                    </button>
                    <button onClick={() => handleDelete(loan.id)}
                      className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors" title="Delete">
                      <FaTrash className="text-xs" />
                    </button>
                    <button onClick={() => setExpandedId(expanded ? null : loan.id)}
                      className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors">
                      {expanded ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
                    </button>
                  </div>
                </div>

                {/* Expanded quick-info */}
                {expanded && (
                  <div className="border-t border-gray-100 px-4 pb-4 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-gray-500 bg-gray-50/50">
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Start Date</p><p>{loan.start_date}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">End Date</p><p>{loan.expected_end_date ?? '—'}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Interest</p><p>{loan.interest_rate}%</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Monthly</p><p>ETB {fmt(loan.installment_amount)}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Payment</p><p className="capitalize">{loan.payment_method.replace(/_/g,' ')}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Manager</p><p>{loan.approval_manager_name ?? '—'}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Guarantors</p><p>{(loan.guarantors ?? []).length}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Repayments</p><p>{(loan.repayments ?? []).length}</p></div>
                    {loan.purpose && <div className="col-span-2 sm:col-span-4"><p className="text-[10px] uppercase tracking-[2px] text-gray-300 mb-0.5">Purpose</p><p>{loan.purpose}</p></div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <LoanFormModal loan={editLoan} onClose={() => { setShowForm(false); setEditLoan(null); }}
          onSaved={handleSaved} employees={empList} />
      )}
      {detailLoan && (
        <LoanDetailPanel loan={detailLoan} onClose={() => setDetailLoan(null)}
          onChanged={handleChanged} employees={empList} />
      )}
    </div>
  );
}