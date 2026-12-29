/**
 * HRRecruitment — Main recruitment hub (tabbed: Dashboard, Requisitions,
 * Vacancies, ATS Inbox, Interviews, Offers, IT Tickets)
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FaBriefcase, FaClipboardList, FaBullhorn, FaInbox,
  FaCalendarAlt, FaEnvelope, FaLaptop, FaSync, FaExclamationTriangle,
  FaCheckCircle, FaClock, FaUserPlus, FaTimes, FaCheck,
  FaPlus, FaSearch, FaEye, FaPaperPlane,
  FaPhone, FaFileAlt, FaChartPie,
  FaBuilding, FaDownload, FaChevronRight, FaChevronLeft,
  FaUserTie, FaCog as _FaCog, FaListAlt, FaSave, FaLink, FaCopy,
} from 'react-icons/fa';
import * as api from '../../api';
import type {
  RecruitmentDashboard, Requisition, Vacancy, Application,
  RejectionReason, Offer, ITOnboardingTicket, ReferenceCheck, Assessment,
} from '../../types/recruitment';

// ── Safe array helper — guards against paginated { results: [] } responses ──
function toArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: T[] }).results;
  }
  return [];
}
const STAGE_COLORS: Record<string, string> = {
  cv_screening:    'bg-blue-100 text-blue-700',
  assessment:      'bg-purple-100 text-purple-700',
  interview:       'bg-indigo-100 text-indigo-700',
  final_selection: 'bg-orange-100 text-orange-700',
  offer:           'bg-yellow-100 text-yellow-700',
  accepted:        'bg-green-100 text-green-700',
  onboarded:       'bg-teal-100 text-teal-700',
  rejected:        'bg-red-100 text-red-600',
  withdrawn:       'bg-gray-100 text-gray-500',
};
const STAGE_LABEL: Record<string, string> = {
  cv_screening: 'CV Screening', assessment: 'Assessment',
  interview: 'Interview', final_selection: 'Final Selection',
  offer: 'Offer', accepted: 'Accepted',
  onboarded: 'Onboarded', rejected: 'Rejected', withdrawn: 'Withdrawn',
};
function StageBadge({ stage }: { stage: string }) {
  return (
    <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded ${STAGE_COLORS[stage] ?? 'bg-gray-100 text-gray-500'}`}>
      {STAGE_LABEL[stage] ?? stage}
    </span>
  );
}

const REQ_STATUS_COLORS: Record<string, string> = {
  pending_hr:          'bg-yellow-100 text-yellow-700',
  pending_finance:     'bg-orange-100 text-orange-700',
  approved:            'bg-green-100 text-green-700',
  rejected:            'bg-red-100 text-red-600',
  budget_insufficient: 'bg-red-100 text-red-600',
};
const OFFER_STATUS_COLORS: Record<string, string> = {
  draft:    'bg-gray-100 text-gray-500',
  sent:     'bg-blue-100 text-blue-700',
  viewed:   'bg-yellow-100 text-yellow-700',
  signed:   'bg-green-100 text-green-700',
  declined: 'bg-red-100 text-red-600',
  expired:  'bg-red-100 text-red-600',
};

// ── Shared table wrapper ──────────────────────────────────────────────────────
function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white shadow-sm overflow-hidden rounded-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">{children}</table>
      </div>
    </div>
  );
}
function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 whitespace-nowrap text-left bg-gray-50">
      {children}
    </th>
  );
}
function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 border-t border-gray-50 ${className}`}>{children}</td>;
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ msg, ok }: { msg: string; ok: boolean }) {
  return (
    <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm text-white flex items-center gap-2
      ${ok ? 'bg-green-600' : 'bg-red-500'}`}>
      {ok ? <FaCheckCircle /> : <FaExclamationTriangle />} {msg}
    </div>
  );
}

// ── Application Detail Modal ──────────────────────────────────────────────────
function ApplicationDetailModal({ app, onClose }: { app: Application; onClose: () => void }) {
  const [refs, setRefs]         = useState<ReferenceCheck[]>([]);
  const [assessments, setAss]   = useState<Assessment[]>([]);
  const [loading, setLoading]   = useState(true);
  const parsed = app.parsed_data as Record<string, unknown>;
  const empHistory = (parsed?.employment_history as Array<Record<string, string>>) ?? [];

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.fetchReferenceChecks(app.id),
      api.fetchAssessments(app.id),
    ]).then(([r, a]) => {
      setRefs(toArray<ReferenceCheck>(r));
      setAss(toArray<Assessment>(a));
    }).catch(() => {}).finally(() => setLoading(false));
  }, [app.id]);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-10 px-4 pb-10 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h3 className="font-primary text-xl">{app.candidate_name}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{app.vacancy_title} · {app.vacancy_dept}</p>
          </div>
          <div className="flex items-center gap-3">
            <StageBadge stage={app.stage} />
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><FaTimes /></button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Candidate Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FaEnvelope className="text-accent text-xs shrink-0" />
              <span>{app.candidate_email}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FaPhone className="text-accent text-xs shrink-0" />
              <span>{app.candidate_phone || '—'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FaClock className="text-accent text-xs shrink-0" />
              <span>Applied {app.created_at.slice(0, 10)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FaExclamationTriangle className={`text-xs shrink-0 ${app.sla_days >= 5 ? 'text-red-500' : 'text-gray-300'}`} />
              <span className={app.sla_days >= 5 ? 'text-red-500 font-semibold' : ''}>
                {app.sla_days}d in current stage {app.is_overdue ? '⚠ OVERDUE' : ''}
              </span>
            </div>
          </div>

          {/* CV link */}
          {app.cv_url && (
            <div className="flex items-center gap-3 bg-blue-50 rounded-xl px-4 py-3">
              <FaFileAlt className="text-blue-500" />
              <span className="text-sm text-blue-700 flex-1">CV on file</span>
              <a href={app.cv_url} target="_blank" rel="noopener noreferrer"
                className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 flex items-center gap-1">
                <FaDownload className="text-[9px]" /> Download
              </a>
            </div>
          )}

          {/* Parsed Employment History */}
          {empHistory.length > 0 && (
            <div>
              <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Employment History (parsed from CV)</p>
              <div className="space-y-2">
                {empHistory.map((e, i) => (
                  <div key={i} className="border border-gray-100 rounded-xl px-4 py-3">
                    <div className="flex items-start gap-2">
                      <FaBuilding className="text-gray-300 text-xs mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-700">{e.employer || e.title || 'Unknown'}</p>
                        <p className="text-xs text-gray-400">{e.start} — {e.end || 'Present'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Assessments */}
          {!loading && (
            <div>
              <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Assessments ({assessments.length})</p>
              {assessments.length === 0
                ? <p className="text-xs text-gray-300">None sent yet</p>
                : assessments.map(a => (
                    <div key={a.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-2.5 mb-1">
                      <div>
                        <p className="text-sm font-medium">{a.test_name || 'Assessment'}</p>
                        <p className="text-xs text-gray-400">Sent {a.invited_at.slice(0,10)} · Pass threshold: {a.pass_threshold}%</p>
                      </div>
                      <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded
                        ${a.status === 'passed' ? 'bg-green-100 text-green-700' :
                          a.status === 'failed' ? 'bg-red-100 text-red-600' :
                          'bg-yellow-100 text-yellow-700'}`}>
                        {a.status}
                      </span>
                    </div>
                  ))
              }
            </div>
          )}

          {/* Reference Checks */}
          {!loading && (
            <div>
              <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Reference Checks ({refs.length})</p>
              {refs.length === 0
                ? <p className="text-xs text-gray-300">No reference checks recorded yet</p>
                : refs.map(r => (
                    <div key={r.id} className="border border-gray-100 rounded-xl px-4 py-3 mb-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium">{r.contact_name} @ {r.employer_name}</p>
                        <p className="text-xs text-gray-400">{r.conducted_at.slice(0,10)}</p>
                      </div>
                      <div className="flex gap-3 text-xs">
                        <span className={r.dates_verified ? 'text-green-600' : 'text-red-500'}>
                          {r.dates_verified ? '✓' : '✗'} Dates verified
                        </span>
                        <span className={r.role_verified ? 'text-green-600' : 'text-red-500'}>
                          {r.role_verified ? '✓' : '✗'} Role verified
                        </span>
                      </div>
                      {r.notes && <p className="text-xs text-gray-500 mt-1">{r.notes}</p>}
                    </div>
                  ))
              }
            </div>
          )}

          {/* Rejection info */}
          {app.stage === 'rejected' && app.rejection_reason && (
            <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3">
              <p className="text-xs font-tertiary uppercase tracking-[1.5px] text-red-500 mb-1">Rejected</p>
              <p className="text-sm text-red-700 font-medium">{app.rejection_reason}</p>
              {app.rejection_note && <p className="text-xs text-red-500 mt-0.5">{app.rejection_note}</p>}
              <p className="text-xs text-gray-400 mt-1">By {app.rejected_by_name} · {app.rejected_at?.slice(0,10)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-16 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-primary text-lg">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><FaTimes /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ── TAB: Dashboard ────────────────────────────────────────────────────────────
function DashboardTab() {
  const [stats, setStats] = useState<RecruitmentDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchRecruitmentDashboard().then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-400 text-sm py-8 text-center">Loading…</p>;
  if (!stats)  return <p className="text-gray-400 text-sm py-8 text-center">Unable to load dashboard.</p>;

  const cards = [
    { label: 'Open Vacancies',       value: stats.open_vacancies,       color: 'text-blue-500',   bg: 'bg-blue-50',   icon: FaBullhorn },
    { label: 'Total Applications',   value: stats.total_applications,   color: 'text-purple-500', bg: 'bg-purple-50', icon: FaInbox },
    { label: 'CV Screening',         value: stats.in_cv_screening,      color: 'text-indigo-500', bg: 'bg-indigo-50', icon: FaClipboardList },
    { label: 'In Assessment',        value: stats.in_assessment,        color: 'text-yellow-600', bg: 'bg-yellow-50', icon: FaClock },
    { label: 'In Interview',         value: stats.in_interview,         color: 'text-orange-500', bg: 'bg-orange-50', icon: FaCalendarAlt },
    { label: 'Offer Stage',          value: stats.in_offer,             color: 'text-accent',     bg: 'bg-accent/10', icon: FaEnvelope },
    { label: 'Accepted',             value: stats.accepted,             color: 'text-green-600',  bg: 'bg-green-50',  icon: FaCheckCircle },
    { label: 'Overdue (SLA)',        value: stats.overdue_applications, color: 'text-red-500',    bg: 'bg-red-50',    icon: FaExclamationTriangle },
    { label: 'Pending Requisitions', value: stats.pending_requisitions, color: 'text-yellow-600', bg: 'bg-yellow-50', icon: FaClipboardList },
    { label: 'Pending IT Tickets',   value: stats.pending_it_tickets,   color: 'text-blue-500',   bg: 'bg-blue-50',   icon: FaLaptop },
    { label: 'Offers Expiring Soon', value: stats.offers_expiring_soon, color: 'text-red-500',    bg: 'bg-red-50',    icon: FaClock },
  ];

  const pipeline = [
    { label: 'CV Screening', value: stats.in_cv_screening,  color: '#6366f1' },
    { label: 'Assessment',   value: stats.in_assessment,    color: '#f59e0b' },
    { label: 'Interview',    value: stats.in_interview,     color: '#f97316' },
    { label: 'Offer',        value: stats.in_offer,         color: '#C4A962' },
    { label: 'Accepted',     value: stats.accepted,         color: '#22c55e' },
  ];
  const maxBar = Math.max(...pipeline.map(p => p.value), 1);

  return (
    <div className="space-y-8">
      {stats.overdue_applications > 0 && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-red-700 text-sm">
          <FaExclamationTriangle />
          <span><b>{stats.overdue_applications}</b> application(s) have exceeded the 5-day SLA threshold and need attention.</span>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, color, bg, icon: Icon }) => (
          <div key={label} className={`${bg} rounded-xl p-5 border border-white/60 shadow-sm`}>
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`${color} text-base`} />
              <p className="font-tertiary uppercase tracking-[1.5px] text-[9px] text-gray-400">{label}</p>
            </div>
            <p className={`font-primary text-3xl ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Pipeline bar chart */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="font-primary text-lg mb-5">Pipeline Overview</h3>
        <div className="space-y-3">
          {pipeline.map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="w-28 text-xs text-gray-500 shrink-0">{label}</span>
              <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${(value / maxBar) * 100}%`, backgroundColor: color }}
                />
              </div>
              <span className="w-8 text-xs font-semibold text-gray-700 text-right">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Requisition Wizard ────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: 'Position',     icon: FaBriefcase },
  { id: 2, label: 'Requirements', icon: FaListAlt },
  { id: 3, label: 'Approval',     icon: FaUserTie },
  { id: 4, label: 'Review',       icon: FaCheckCircle },
];

type WizardForm = {
  // Step 1 – Position
  department:       string;
  job_title:        string;
  headcount:        string;
  employment_type:  string;
  work_location:    string;
  work_schedule:    string;
  expected_start:   string;
  salary_min:       string;
  salary_max:       string;
  benefits:         string;
  budget_code:      string;
  vacancy_type:     string;
  priority:         string;
  // Step 2 – Requirements & JD
  education_level:  string;
  years_experience: string;
  required_skills:  string;
  preferred_skills: string;
  certifications:   string;
  languages:        string;
  key_responsibilities: string;
  performance_expectations: string;
  reporting_manager: string;
  // Step 3 – Business Need
  reason_for_hiring: string;
  justification:    string;
  expected_impact:  string;
};

const EMPTY_FORM: WizardForm = {
  department: '', job_title: '', headcount: '1', employment_type: 'full_time',
  work_location: '', work_schedule: '', expected_start: '', salary_min: '',
  salary_max: '', benefits: '', budget_code: '', vacancy_type: 'new_position',
  priority: 'medium', education_level: '', years_experience: '',
  required_skills: '', preferred_skills: '', certifications: '', languages: '',
  key_responsibilities: '', performance_expectations: '', reporting_manager: '',
  reason_for_hiring: '', justification: '', expected_impact: '',
};

const DRAFT_KEY = 'hrreq_draft';

function saveDraft(form: WizardForm) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch { /* ignore */ }
}
function loadDraft(): WizardForm | null {
  try {
    const s = localStorage.getItem(DRAFT_KEY);
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}
function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
}

function buildJustification(f: WizardForm): string {
  return [
    `=== VACANCY REQUISITION ===`,
    `Vacancy Type: ${f.vacancy_type.replace(/_/g, ' ')}`,
    `Priority: ${f.priority}`,
    `Employment Type: ${f.employment_type.replace(/_/g, ' ')}`,
    `Work Location: ${f.work_location || '—'}`,
    `Work Schedule: ${f.work_schedule || '—'}`,
    `Expected Start: ${f.expected_start || '—'}`,
    `Budget Code: ${f.budget_code || '—'}`,
    `Benefits: ${f.benefits || '—'}`,
    `\n=== CANDIDATE REQUIREMENTS ===`,
    `Education: ${f.education_level || '—'}`,
    `Experience: ${f.years_experience || '—'} years`,
    `Required Skills: ${f.required_skills || '—'}`,
    `Preferred Skills: ${f.preferred_skills || '—'}`,
    `Certifications: ${f.certifications || '—'}`,
    `Languages: ${f.languages || '—'}`,
    `Reporting Manager: ${f.reporting_manager || '—'}`,
    `\n=== JOB DESCRIPTION ===`,
    `Key Responsibilities:\n${f.key_responsibilities || '—'}`,
    `Performance Expectations:\n${f.performance_expectations || '—'}`,
    `\n=== BUSINESS JUSTIFICATION ===`,
    `Reason for Hiring: ${f.reason_for_hiring || '—'}`,
    `Business Justification:\n${f.justification || '—'}`,
    `Expected Business Impact:\n${f.expected_impact || '—'}`,
  ].join('\n');
}

function genReqId(): string {
  return `REQ-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
}

interface WizardProps {
  depts: { id: number; name: string }[];
  onClose: () => void;
  onSuccess: () => void;
  flash: (msg: string, ok?: boolean) => void;
}

function RequisitionWizard({ depts, onClose, onSuccess, flash }: WizardProps) {
  const [step, setStep]       = useState(1);
  const [form, setForm]       = useState<WizardForm>(() => loadDraft() ?? EMPTY_FORM);
  const [submitting, setSub]  = useState(false);
  const [reqId]               = useState(genReqId);
  const autoSaveRef           = useRef<ReturnType<typeof setTimeout> | null>(null);

  const set = (patch: Partial<WizardForm>) => {
    setForm(f => {
      const next = { ...f, ...patch };
      // debounced auto-save
      if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
      autoSaveRef.current = setTimeout(() => saveDraft(next), 800);
      return next;
    });
  };

  const salaryOk = !form.salary_min || !form.salary_max ||
    Number(form.salary_max) >= Number(form.salary_min);

  async function handleSubmit() {
    setSub(true);
    try {
      await api.createRequisition({
        department:          Number(form.department),
        job_title:           form.job_title,
        justification:       buildJustification(form),
        salary_min:          Number(form.salary_min),
        salary_max:          Number(form.salary_max),
        headcount_requested: Number(form.headcount) || 1,
      });
      clearDraft();
      flash('Requisition submitted for HR review');
      onSuccess();
      onClose();
    } catch { flash('Submit failed — please try again', false); }
    finally { setSub(false); }
  }

  const inputCls = 'w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors';
  const labelCls = 'block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1';
  const selectCls = inputCls + ' bg-white';

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-6 px-4 pb-10 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <p className="text-xs font-tertiary uppercase tracking-[2px] text-accent mb-0.5">New Vacancy Requisition</p>
            <h3 className="font-primary text-xl">Requisition <span className="text-gray-400 text-base">{reqId}</span></h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><FaTimes /></button>
        </div>

        {/* Step progress */}
        <div className="flex items-center gap-0 px-6 pt-5 pb-4">
          {STEPS.map((s, i) => {
            const done    = step > s.id;
            const active  = step === s.id;
            return (
              <div key={s.id} className="flex items-center flex-1">
                <button
                  onClick={() => done && setStep(s.id)}
                  className={`flex flex-col items-center gap-1 group ${done ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm transition-all
                    ${active ? 'bg-accent text-white shadow-md shadow-accent/30' :
                      done   ? 'bg-green-500 text-white' :
                               'bg-gray-100 text-gray-400'}`}>
                    {done ? <FaCheck className="text-xs" /> : <s.icon className="text-xs" />}
                  </div>
                  <span className={`text-[9px] font-tertiary uppercase tracking-[1px] hidden sm:block
                    ${active ? 'text-accent' : done ? 'text-green-600' : 'text-gray-300'}`}>
                    {s.label}
                  </span>
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`flex-1 h-px mx-2 ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Auto-save badge */}
        <div className="px-6 pb-3 flex items-center gap-1.5 text-[10px] text-gray-400">
          <FaSave className="text-[9px]" /> Draft auto-saved
        </div>

        {/* ── Step 1: Position Information ── */}
        {step === 1 && (
          <div className="px-6 pb-6 space-y-4">
            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2">Position Information</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Department *</label>
                <select value={form.department} onChange={e => set({ department: e.target.value })} className={selectCls} required>
                  <option value="">Select department</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Job Title *</label>
                <input value={form.job_title} onChange={e => set({ job_title: e.target.value })}
                  className={inputCls} placeholder="e.g. Front Desk Officer" />
              </div>
              <div>
                <label className={labelCls}>Number of Openings</label>
                <input type="number" min={1} max={99} value={form.headcount} onChange={e => set({ headcount: e.target.value })}
                  className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Employment Type</label>
                <select value={form.employment_type} onChange={e => set({ employment_type: e.target.value })} className={selectCls}>
                  <option value="full_time">Full-time</option>
                  <option value="part_time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="temporary">Temporary</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Work Location</label>
                <input value={form.work_location} onChange={e => set({ work_location: e.target.value })}
                  className={inputCls} placeholder="e.g. Main Hotel, Remote" />
              </div>
              <div>
                <label className={labelCls}>Work Schedule</label>
                <input value={form.work_schedule} onChange={e => set({ work_schedule: e.target.value })}
                  className={inputCls} placeholder="e.g. Mon–Fri 9am–6pm, Rotating" />
              </div>
              <div>
                <label className={labelCls}>Expected Start Date</label>
                <input type="date" value={form.expected_start} onChange={e => set({ expected_start: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Vacancy Type</label>
                <select value={form.vacancy_type} onChange={e => set({ vacancy_type: e.target.value })} className={selectCls}>
                  <option value="new_position">New Position</option>
                  <option value="replacement">Replacement</option>
                  <option value="temporary_cover">Temporary Cover</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Priority</label>
                <select value={form.priority} onChange={e => set({ priority: e.target.value })} className={selectCls}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2 mt-2">Compensation</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Salary Min (ETB) *</label>
                <input type="number" value={form.salary_min} onChange={e => set({ salary_min: e.target.value })} className={inputCls} placeholder="0" />
              </div>
              <div>
                <label className={labelCls}>Salary Max (ETB) *</label>
                <input type="number" value={form.salary_max} onChange={e => set({ salary_max: e.target.value })} className={inputCls} placeholder="0" />
                {!salaryOk && <p className="text-xs text-red-500 mt-1">Max must be ≥ Min</p>}
              </div>
              <div>
                <label className={labelCls}>Benefits</label>
                <input value={form.benefits} onChange={e => set({ benefits: e.target.value })}
                  className={inputCls} placeholder="e.g. Medical, Pension, Transport" />
              </div>
              <div>
                <label className={labelCls}>Budget Code / Cost Center</label>
                <input value={form.budget_code} onChange={e => set({ budget_code: e.target.value })}
                  className={inputCls} placeholder="e.g. HR-2026-003" />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Requirements & Job Description ── */}
        {step === 2 && (
          <div className="px-6 pb-6 space-y-4">
            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2">Candidate Requirements</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Education Level</label>
                <select value={form.education_level} onChange={e => set({ education_level: e.target.value })} className={selectCls}>
                  <option value="">— Select —</option>
                  <option value="high_school">High School / TVET</option>
                  <option value="diploma">Diploma</option>
                  <option value="bachelor">Bachelor's Degree</option>
                  <option value="master">Master's Degree</option>
                  <option value="phd">PhD</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Years of Experience</label>
                <input type="number" min={0} value={form.years_experience}
                  onChange={e => set({ years_experience: e.target.value })} className={inputCls} placeholder="0" />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Required Skills</label>
                <input value={form.required_skills} onChange={e => set({ required_skills: e.target.value })}
                  className={inputCls} placeholder="e.g. Customer service, PMS software, Amharic & English" />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Preferred Skills</label>
                <input value={form.preferred_skills} onChange={e => set({ preferred_skills: e.target.value })}
                  className={inputCls} placeholder="e.g. Opera PMS, data analysis" />
              </div>
              <div>
                <label className={labelCls}>Certifications</label>
                <input value={form.certifications} onChange={e => set({ certifications: e.target.value })}
                  className={inputCls} placeholder="e.g. Food Handler, First Aid" />
              </div>
              <div>
                <label className={labelCls}>Languages</label>
                <input value={form.languages} onChange={e => set({ languages: e.target.value })}
                  className={inputCls} placeholder="e.g. Amharic, English, French" />
              </div>
              <div>
                <label className={labelCls}>Reporting Manager</label>
                <input value={form.reporting_manager} onChange={e => set({ reporting_manager: e.target.value })}
                  className={inputCls} placeholder="e.g. Front Office Manager" />
              </div>
            </div>

            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2 mt-2">Job Description</p>
            <div>
              <label className={labelCls}>Key Responsibilities</label>
              <textarea value={form.key_responsibilities} onChange={e => set({ key_responsibilities: e.target.value })}
                className={inputCls} rows={4}
                placeholder="• Greet and check-in guests&#10;• Handle reservations and billing&#10;• Maintain front desk records" />
            </div>
            <div>
              <label className={labelCls}>Performance Expectations</label>
              <textarea value={form.performance_expectations} onChange={e => set({ performance_expectations: e.target.value })}
                className={inputCls} rows={3}
                placeholder="e.g. Guest satisfaction score ≥ 4.5, zero unresolved complaints" />
            </div>
          </div>
        )}

        {/* ── Step 3: Business Need & Approval Workflow ── */}
        {step === 3 && (
          <div className="px-6 pb-6 space-y-4">
            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2">Business Need</p>
            <div>
              <label className={labelCls}>Reason for Hiring *</label>
              <textarea value={form.reason_for_hiring} onChange={e => set({ reason_for_hiring: e.target.value })}
                className={inputCls} rows={3}
                placeholder="e.g. Current headcount insufficient to handle increased bookings during peak season" />
            </div>
            <div>
              <label className={labelCls}>Business Justification *</label>
              <textarea value={form.justification} onChange={e => set({ justification: e.target.value })}
                className={inputCls} rows={4}
                placeholder="Provide quantitative or qualitative data supporting this hire request…" />
            </div>
            <div>
              <label className={labelCls}>Expected Business Impact</label>
              <textarea value={form.expected_impact} onChange={e => set({ expected_impact: e.target.value })}
                className={inputCls} rows={3}
                placeholder="e.g. Reduce check-in wait time by 30%, improve guest satisfaction" />
            </div>

            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2 mt-2">Approval Workflow</p>
            <div className="space-y-2">
              {[
                { label: 'Department Manager Review', note: 'Auto-notified on submission' },
                { label: 'HR Manager Review',         note: 'Required — will review justification & budget fit' },
                { label: 'Finance Approval',          note: 'Required — will verify budget code & salary band' },
                { label: 'General Manager Approval',  note: 'Final sign-off for approved requisitions' },
              ].map(({ label, note }) => (
                <div key={label} className="flex items-start gap-3 bg-gray-50 rounded-xl px-4 py-3">
                  <div className="w-5 h-5 rounded-full bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                    <FaCheck className="text-accent text-[8px]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">{label}</p>
                    <p className="text-xs text-gray-400">{note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 4: Review ── */}
        {step === 4 && (
          <div className="px-6 pb-6 space-y-4">
            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 border-b border-gray-100 pb-2">Review & Submit</p>

            {/* Priority badge */}
            <div className="flex items-center gap-3 mb-2">
              <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full
                ${form.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                  form.priority === 'high'   ? 'bg-orange-100 text-orange-700' :
                  form.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                              'bg-gray-100 text-gray-500'}`}>
                {form.priority} priority
              </span>
              <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">
                {form.vacancy_type.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Requisition ID',   value: reqId },
                { label: 'Job Title',        value: form.job_title || '—' },
                { label: 'Department',       value: depts.find(d => String(d.id) === form.department)?.name ?? '—' },
                { label: 'Headcount',        value: form.headcount || '1' },
                { label: 'Employment Type',  value: form.employment_type.replace(/_/g, ' ') },
                { label: 'Salary Band',      value: form.salary_min && form.salary_max ? `${Number(form.salary_min).toLocaleString()} – ${Number(form.salary_max).toLocaleString()} ETB` : '—' },
                { label: 'Work Location',    value: form.work_location || '—' },
                { label: 'Expected Start',   value: form.expected_start || '—' },
                { label: 'Education',        value: form.education_level.replace(/_/g, ' ') || '—' },
                { label: 'Experience',       value: form.years_experience ? `${form.years_experience} yrs` : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl px-3 py-2.5">
                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-0.5">{label}</p>
                  <p className="text-sm font-medium text-gray-800 capitalize">{value}</p>
                </div>
              ))}
            </div>

            {form.key_responsibilities && (
              <div className="bg-gray-50 rounded-xl px-4 py-3">
                <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Key Responsibilities</p>
                <p className="text-xs text-gray-600 whitespace-pre-line">{form.key_responsibilities}</p>
              </div>
            )}

            {form.justification && (
              <div className="bg-gray-50 rounded-xl px-4 py-3">
                <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Business Justification</p>
                <p className="text-xs text-gray-600">{form.justification}</p>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700">
              Submitting will send this requisition to <b>HR Manager</b> for review. You will be notified at each approval stage.
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <button
            type="button"
            onClick={() => step > 1 ? setStep(s => s - 1) : onClose()}
            className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">
            <FaChevronLeft className="text-xs" /> {step > 1 ? 'Back' : 'Cancel'}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { saveDraft(form); flash('Draft saved', true); }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-500">
              <FaSave className="text-[10px]" /> Save Draft
            </button>
            {step < 4 ? (
              <button
                type="button"
                disabled={
                  (step === 1 && (!form.department || !form.job_title || !form.salary_min || !form.salary_max || !salaryOk)) ||
                  (step === 3 && (!form.reason_for_hiring || !form.justification))
                }
                onClick={() => setStep(s => s + 1)}
                className="flex items-center gap-2 bg-accent text-white px-5 py-2 text-sm rounded-xl hover:bg-accent/90 disabled:opacity-40 transition-colors">
                Next <FaChevronRight className="text-xs" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="flex items-center gap-2 bg-accent text-white px-5 py-2 text-sm rounded-xl hover:bg-accent/90 disabled:opacity-50 transition-colors">
                {submitting ? 'Submitting…' : <><FaPaperPlane className="text-xs" /> Submit Requisition</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── TAB: Requisitions ─────────────────────────────────────────────────────────
function RequisitionsTab() {
  const [list, setList]         = useState<Requisition[]>([]);
  const [loading, setLoading]   = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [depts, setDepts]       = useState<{ id: number; name: string }[]>([]);
  const [toast, setToast]       = useState<{ msg: string; ok: boolean } | null>(null);
  const [hasDraft, setHasDraft] = useState(() => !!loadDraft());

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(() => {
    setLoading(true);
    api.fetchRequisitions().then(d => setList(toArray(d))).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    fetch('/api/v1/hr/departments/', {
      headers: { Authorization: `Bearer ${localStorage.getItem('abh_access_token')}` },
    }).then(r => r.json()).then(d => setDepts(toArray(d))).catch(() => {});
  }, [load]);

  async function handleApprove(id: number, action: 'approve' | 'reject', reason?: string) {
    try {
      await api.approveRequisition(id, action, reason);
      flash(action === 'approve' ? 'Approved successfully' : 'Rejected');
      load();
    } catch { flash('Action failed', false); }
  }

  const REQ_STATUS_LABEL: Record<string, string> = {
    pending_hr:          'Pending HR',
    pending_finance:     'Pending Finance',
    approved:            'Approved',
    rejected:            'Rejected',
    budget_insufficient: 'Budget Issue',
  };

  const PRIORITY_META: Record<string, { bg: string; color: string }> = {
    urgent: { bg: 'bg-red-100',    color: 'text-red-700' },
    high:   { bg: 'bg-orange-100', color: 'text-orange-700' },
    medium: { bg: 'bg-yellow-100', color: 'text-yellow-700' },
    low:    { bg: 'bg-gray-100',   color: 'text-gray-500' },
  };

  // Extract priority from structured justification if present
  function getPriority(r: Requisition): string {
    const m = r.justification.match(/Priority:\s*(\w+)/i);
    return m?.[1]?.toLowerCase() ?? 'medium';
  }
  function getEmploymentType(r: Requisition): string {
    const m = r.justification.match(/Employment Type:\s*([^\n]+)/i);
    return m?.[1]?.trim() ?? '';
  }

  return (
    <div className="space-y-4">
      {toast && <Toast {...toast} />}

      {showWizard && (
        <RequisitionWizard
          depts={depts}
          onClose={() => { setShowWizard(false); setHasDraft(!!loadDraft()); }}
          onSuccess={() => { load(); setHasDraft(false); }}
          flash={flash}
        />
      )}

      <div className="flex items-center justify-between">
        <h3 className="font-primary text-xl">Vacancy Requisitions</h3>
        <div className="flex items-center gap-2">
          {hasDraft && (
            <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full font-tertiary uppercase tracking-[1px]">
              Draft saved
            </span>
          )}
          <button onClick={() => setShowWizard(true)}
            className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl text-sm hover:bg-accent/90 transition-colors">
            <FaPlus className="text-xs" /> {hasDraft ? 'Resume Draft' : 'New Requisition'}
          </button>
        </div>
      </div>

      {loading ? <p className="text-gray-400 text-sm py-8 text-center">Loading…</p> : (
        <TableWrap>
          <thead><tr>
            {['REQ ID', 'Job Title', 'Department', 'Salary Band', 'Priority', 'Status', 'Submitted By', 'Date', 'Actions'].map(h => <Th key={h}>{h}</Th>)}
          </tr></thead>
          <tbody>
            {list.length === 0 && (
              <tr><td colSpan={9} className="text-center py-10 text-gray-300 text-sm">No requisitions yet — click "New Requisition" to get started</td></tr>
            )}
            {list.map(r => {
              const priority = getPriority(r);
              const empType  = getEmploymentType(r);
              const pm       = PRIORITY_META[priority] ?? PRIORITY_META.medium;
              return (
                <tr key={r.id} className="hover:bg-gray-50/50">
                  <Td className="text-gray-400 text-xs font-mono">REQ-{String(r.id).padStart(4, '0')}</Td>
                  <Td>
                    <div>
                      <span className="font-medium">{r.job_title}</span>
                      {empType && <p className="text-[10px] text-gray-400 capitalize">{empType}</p>}
                    </div>
                  </Td>
                  <Td>{r.department_name}</Td>
                  <Td className="text-gray-500 text-xs">{Number(r.salary_min).toLocaleString()} – {Number(r.salary_max).toLocaleString()} ETB</Td>
                  <Td>
                    <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded ${pm.bg} ${pm.color}`}>
                      {priority}
                    </span>
                  </Td>
                  <Td>
                    <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded ${REQ_STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {REQ_STATUS_LABEL[r.status] ?? r.status}
                    </span>
                  </Td>
                  <Td className="text-gray-500 text-xs">{r.submitted_by_name}</Td>
                  <Td className="text-gray-400 text-xs">{r.created_at.slice(0, 10)}</Td>
                  <Td>
                    <div className="flex gap-2">
                      {(r.status === 'pending_hr' || r.status === 'pending_finance') && (
                        <>
                          <button onClick={() => handleApprove(r.id, 'approve')}
                            className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200 flex items-center gap-1">
                            <FaCheck className="text-[9px]" /> Approve
                          </button>
                          <button onClick={() => {
                            const reason = prompt('Rejection reason:');
                            if (reason) handleApprove(r.id, 'reject', reason);
                          }} className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded hover:bg-red-200 flex items-center gap-1">
                            <FaTimes className="text-[9px]" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}

// ── TAB: Vacancies ────────────────────────────────────────────────────────────

const VAC_STATUS_META: Record<string, { label: string; color: string; bg: string; border: string; dot: string; pill: string }> = {
  draft:     { label: 'Draft',     color: 'text-slate-600',  bg: 'bg-slate-50',   border: 'border-slate-200', dot: 'bg-slate-400',  pill: 'bg-slate-100 text-slate-600' },
  published: { label: 'Live',      color: 'text-emerald-700',bg: 'bg-emerald-50', border: 'border-emerald-200',dot: 'bg-emerald-500',pill: 'bg-emerald-100 text-emerald-700' },
  filled:    { label: 'Filled',    color: 'text-violet-700', bg: 'bg-violet-50',  border: 'border-violet-200', dot: 'bg-violet-500', pill: 'bg-violet-100 text-violet-700' },
  closed:    { label: 'Closed',    color: 'text-rose-600',   bg: 'bg-rose-50',    border: 'border-rose-200',   dot: 'bg-rose-400',   pill: 'bg-rose-100 text-rose-600' },
  cancelled: { label: 'Cancelled', color: 'text-gray-400',   bg: 'bg-gray-50',    border: 'border-gray-200',   dot: 'bg-gray-300',   pill: 'bg-gray-100 text-gray-400' },
};

const CHANNEL_META: Record<string, { label: string; color: string }> = {
  linkedin: { label: 'LinkedIn', color: 'bg-blue-100 text-blue-700' },
  indeed:   { label: 'Indeed',   color: 'bg-indigo-100 text-indigo-700' },
  careers:  { label: 'Careers',  color: 'bg-teal-100 text-teal-700' },
};

function useCopyLink() {
  const [copied, setCopied] = useState<number | null>(null);
  function copyLink(vacancyId: number) {
    const url = `${window.location.origin}/careers?vacancy=${vacancyId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(vacancyId);
      setTimeout(() => setCopied(null), 2000);
    }).catch(() => {
      // fallback
      const el = document.createElement('textarea');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(vacancyId);
      setTimeout(() => setCopied(null), 2000);
    });
  }
  return { copied, copyLink };
}

function VacanciesTab() {
  const [list, setList]             = useState<Vacancy[]>([]);
  const [loading, setLoading]       = useState(true);
  const [toast, setToast]           = useState<{ msg: string; ok: boolean } | null>(null);
  const [detailVac, setDetailVac]   = useState<Vacancy | null>(null);
  const [editForm, setEditForm]     = useState({ description: '', requirements: '' });
  const [saving, setSaving]         = useState(false);
  const [channelModal, setChannelModal] = useState<Vacancy | null>(null);
  const [channels, setChannels]     = useState({ linkedin: true, indeed: true, careers: true });
  const [apps, setApps]             = useState<Application[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [viewMode, setViewMode]     = useState<'grid' | 'board'>('grid');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [search, setSearch]         = useState('');
  const { copied, copyLink }        = useCopyLink();

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(() => {
    setLoading(true);
    api.fetchVacancies().then(d => setList(toArray(d))).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  function openDetail(v: Vacancy) {
    setDetailVac(v);
    setEditForm({ description: v.description, requirements: v.requirements });
    setLoadingApps(true);
    api.fetchApplications({ vacancy: v.id })
      .then(d => setApps(toArray<Application>(d)))
      .catch(() => {})
      .finally(() => setLoadingApps(false));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!detailVac) return;
    setSaving(true);
    try {
      await api.updateVacancy(detailVac.id, { description: editForm.description, requirements: editForm.requirements });
      flash('Vacancy updated');
      load();
      setDetailVac(v => v ? { ...v, ...editForm } : v);
    } catch { flash('Save failed', false); }
    finally { setSaving(false); }
  }

  function handlePublish(v: Vacancy) { setChannelModal(v); setChannels({ linkedin: true, indeed: true, careers: true }); }

  async function confirmPublish() {
    if (!channelModal) return;
    const selected = Object.entries(channels).filter(([, v]) => v).map(([k]) => k);
    if (!selected.length) { flash('Select at least one channel', false); return; }
    try {
      await api.publishVacancy(channelModal.id, selected);
      flash(`Published to: ${selected.join(', ')}`);
      setChannelModal(null); load();
    } catch { flash('Publish failed', false); }
  }

  const filtered = list.filter(v =>
    (filterStatus === 'all' || v.status === filterStatus) &&
    (!search || v.job_title.toLowerCase().includes(search.toLowerCase()) || v.department_name.toLowerCase().includes(search.toLowerCase()))
  );

  const byStatus = {
    draft:     list.filter(v => v.status === 'draft'),
    published: list.filter(v => v.status === 'published'),
    filled:    list.filter(v => v.status === 'filled'),
    closed:    list.filter(v => v.status === 'closed'),
  };

  // ── Vacancy Card ─────────────────────────────────────────────────────────────
  function VacancyCard({ v }: { v: Vacancy }) {
    const meta = VAC_STATUS_META[v.status] ?? VAC_STATUS_META.draft;
    const fillPct = v.application_count > 0 ? Math.min(100, v.application_count * 10) : 0;
    const overdue = v.days_open > 30;
    return (
      <div
        onClick={() => openDetail(v)}
        className={`relative bg-white rounded-2xl border ${meta.border} shadow-sm hover:shadow-lg transition-all duration-200 cursor-pointer overflow-hidden group`}>
        {/* top accent stripe */}
        <div className={`h-1 w-full ${meta.dot}`} />

        <div className="p-5">
          {/* header row */}
          <div className="flex items-start justify-between gap-2 mb-4">
            <div className="flex-1 min-w-0">
              <h4 className="font-primary text-[15px] leading-snug truncate group-hover:text-accent transition-colors">{v.job_title}</h4>
              <div className="flex items-center gap-1.5 mt-1">
                <FaBuilding className="text-[9px] text-gray-300" />
                <p className="text-xs text-gray-400 truncate">{v.department_name}</p>
              </div>
            </div>
            <span className={`text-[9px] font-tertiary uppercase tracking-[1.5px] px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1.5 ${meta.pill}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          </div>

          {/* salary + id row */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-0.5">Salary Band</p>
              <p className="text-sm font-semibold text-gray-800">
                {Number(v.salary_min).toLocaleString()} <span className="text-gray-400 font-normal text-xs">–</span> {Number(v.salary_max).toLocaleString()}
                <span className="text-gray-400 font-normal text-xs ml-1">ETB</span>
              </p>
            </div>
            <span className="text-[10px] text-gray-300 font-mono">VAC-{String(v.id).padStart(4, '0')}</span>
          </div>

          {/* stats row */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="text-center">
              <p className="font-primary text-xl text-accent">{v.application_count}</p>
              <p className="text-[9px] text-gray-400 uppercase tracking-[1px]">Applied</p>
            </div>
            <div className="text-center">
              <p className={`font-primary text-xl ${overdue ? 'text-amber-500' : 'text-gray-700'}`}>{v.days_open}</p>
              <p className="text-[9px] text-gray-400 uppercase tracking-[1px]">Days Open</p>
            </div>
            <div className="text-center">
              <p className="font-primary text-xl text-gray-700">{v.publish_channels?.length ?? 0}</p>
              <p className="text-[9px] text-gray-400 uppercase tracking-[1px]">Channels</p>
            </div>
          </div>

          {/* application fill bar */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Pipeline fill</p>
              {overdue && <span className="text-[9px] text-amber-600 flex items-center gap-0.5"><FaExclamationTriangle className="text-[8px]" /> 30+ days</span>}
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${fillPct}%` }} />
            </div>
          </div>

          {/* channel pills */}
          {(v.publish_channels?.length ?? 0) > 0 && (
            <div className="flex gap-1 flex-wrap mb-4">
              {v.publish_channels.map(ch => (
                <span key={ch} className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${CHANNEL_META[ch]?.color ?? 'bg-gray-100 text-gray-500'}`}>
                  {CHANNEL_META[ch]?.label ?? ch}
                </span>
              ))}
            </div>
          )}

          {/* description preview */}
          {v.description && (
            <p className="text-xs text-gray-400 line-clamp-2 mb-4 leading-relaxed">{v.description}</p>
          )}

          {/* action buttons */}
          <div className="flex gap-2 flex-wrap pt-3 border-t border-gray-50" onClick={e => e.stopPropagation()}>
            {v.status === 'draft' && (
              <button onClick={() => handlePublish(v)}
                className="flex items-center gap-1.5 text-[10px] bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition-colors font-medium">
                <FaBullhorn className="text-[9px]" /> Publish
              </button>
            )}
            {v.status === 'published' && (
              <>
                <button onClick={() => handlePublish(v)}
                  className="flex items-center gap-1.5 text-[10px] bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-200 transition-colors">
                  <FaSync className="text-[9px]" /> Re-publish
                </button>
                <button onClick={() => copyLink(v.id)}
                  className={`flex items-center gap-1.5 text-[10px] px-3 py-1.5 rounded-lg transition-colors
                    ${copied === v.id ? 'bg-green-100 text-green-700' : 'bg-violet-100 text-violet-700 hover:bg-violet-200'}`}>
                  {copied === v.id ? <><FaCheck className="text-[9px]" /> Copied!</> : <><FaLink className="text-[9px]" /> Public Link</>}
                </button>
              </>
            )}
            {v.status === 'closed' && (
              <button onClick={async () => { await api.reopenVacancy(v.id); load(); flash('Vacancy re-opened'); }}
                className="flex items-center gap-1.5 text-[10px] bg-amber-100 text-amber-700 px-3 py-1.5 rounded-lg hover:bg-amber-200 transition-colors">
                Re-open
              </button>
            )}
            <button onClick={() => openDetail(v)}
              className="ml-auto flex items-center gap-1.5 text-[10px] text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <FaEye className="text-[9px]" /> Details
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {toast && <Toast {...toast} />}

      {/* ── Publish Channel Modal ── */}
      {channelModal && (
        <Modal title={`Publish: ${channelModal.job_title}`} onClose={() => setChannelModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-500">Select channels to publish this vacancy to:</p>
            <div className="space-y-2">
              {(['linkedin', 'indeed', 'careers'] as const).map(ch => (
                <label key={ch} className={`flex items-center gap-3 p-3.5 border rounded-xl cursor-pointer transition-colors
                  ${channels[ch] ? 'border-accent bg-accent/5' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <input type="checkbox" checked={channels[ch]}
                    onChange={e => setChannels(c => ({ ...c, [ch]: e.target.checked }))}
                    className="w-4 h-4 rounded text-accent" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{ch === 'careers' ? 'Hotel Careers Page' : ch.charAt(0).toUpperCase() + ch.slice(1)}</p>
                    <p className="text-xs text-gray-400">
                      {ch === 'linkedin' ? 'Post to your company LinkedIn page' :
                       ch === 'indeed'   ? 'Post to Indeed.com job board' :
                       'List on bloomhotel.com/careers'}
                    </p>
                  </div>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${CHANNEL_META[ch].color}`}>
                    {CHANNEL_META[ch].label}
                  </span>
                </label>
              ))}
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700 flex items-start gap-2">
              <FaUserPlus className="mt-0.5 shrink-0" />
              Employee referral links will be auto-generated for all active employees.
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setChannelModal(null)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
              <button onClick={confirmPublish}
                className="px-5 py-2 text-sm bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 flex items-center gap-2">
                <FaBullhorn className="text-xs" /> Publish Now
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Vacancy Detail Panel ── */}
      {detailVac && (() => {
        const meta = VAC_STATUS_META[detailVac.status] ?? VAC_STATUS_META.draft;
        return (
          <div className="fixed inset-0 z-50 flex">
            <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={() => setDetailVac(null)} />
            <div className="w-full max-w-xl bg-white shadow-2xl flex flex-col overflow-hidden">

              {/* Panel header with gradient */}
              <div className={`${meta.bg} border-b ${meta.border} px-6 py-5`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-[9px] font-tertiary uppercase tracking-[1.5px] px-2.5 py-1 rounded-full flex items-center gap-1.5 ${meta.pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">VAC-{String(detailVac.id).padStart(4, '0')}</span>
                    </div>
                    <h3 className="font-primary text-2xl text-gray-900">{detailVac.job_title}</h3>
                    <p className="text-sm text-gray-500 mt-1 flex items-center gap-1.5">
                      <FaBuilding className="text-xs" /> {detailVac.department_name}
                    </p>
                  </div>
                  <button onClick={() => setDetailVac(null)} className="text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-white/60 transition-colors">
                    <FaTimes />
                  </button>
                </div>

                {/* Quick stat pills */}
                <div className="flex gap-3 mt-4 flex-wrap">
                  {[
                    { icon: FaEnvelope,   val: `${detailVac.application_count} applied`,    color: 'text-accent' },
                    { icon: FaClock,      val: `${detailVac.days_open}d open`,               color: detailVac.days_open > 30 ? 'text-amber-600' : 'text-gray-600' },
                    { icon: FaBriefcase,  val: `${Number(detailVac.salary_min).toLocaleString()}–${Number(detailVac.salary_max).toLocaleString()} ETB`, color: 'text-gray-600' },
                  ].map(({ icon: Icon, val, color }) => (
                    <div key={val} className="flex items-center gap-1.5 bg-white/70 rounded-lg px-3 py-1.5">
                      <Icon className={`text-xs ${color}`} />
                      <span className={`text-xs font-medium ${color}`}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">

                {/* Public application link — only for published vacancies */}
                {detailVac.status === 'published' && (
                  <div className="bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200 rounded-2xl px-5 py-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                        <FaLink className="text-violet-600 text-sm" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-violet-800 mb-0.5">Public Application Link</p>
                        <p className="text-xs text-violet-600 mb-3">Share this link with candidates — they can apply directly without logging in.</p>
                        <div className="flex items-center gap-2 bg-white rounded-xl border border-violet-200 px-3 py-2">
                          <span className="text-xs text-gray-500 truncate flex-1 font-mono">
                            {window.location.origin}/careers?vacancy={detailVac.id}
                          </span>
                          <button
                            onClick={() => copyLink(detailVac.id)}
                            className={`shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-all
                              ${copied === detailVac.id
                                ? 'bg-green-100 text-green-700'
                                : 'bg-violet-600 text-white hover:bg-violet-700'}`}>
                            {copied === detailVac.id
                              ? <><FaCheck className="text-[9px]" /> Copied!</>
                              : <><FaCopy className="text-[9px]" /> Copy</>}
                          </button>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <a
                            href={`/careers?vacancy=${detailVac.id}`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-[10px] text-violet-700 bg-violet-100 px-3 py-1.5 rounded-lg hover:bg-violet-200 transition-colors">
                            <FaEye className="text-[9px]" /> Preview Page
                          </a>
                          <button
                            onClick={() => copyLink(detailVac.id)}
                            className="flex items-center gap-1.5 text-[10px] text-violet-700 bg-violet-100 px-3 py-1.5 rounded-lg hover:bg-violet-200 transition-colors">
                            <FaFileAlt className="text-[9px]" /> Copy for WhatsApp / Email
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Channels */}
                <div>
                  <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Published Channels</p>
                  {(detailVac.publish_channels?.length ?? 0) > 0 ? (
                    <div className="flex gap-2 flex-wrap">
                      {detailVac.publish_channels.map(ch => (
                        <span key={ch} className={`text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1 ${CHANNEL_META[ch]?.color ?? 'bg-gray-100 text-gray-500'}`}>
                          <FaCheckCircle className="text-[9px]" /> {CHANNEL_META[ch]?.label ?? ch}
                        </span>
                      ))}
                      {Object.entries(detailVac.channel_errors ?? {}).map(([ch, err]) => (
                        <span key={ch} className="text-xs bg-red-100 text-red-600 px-3 py-1 rounded-full flex items-center gap-1">
                          <FaExclamationTriangle className="text-[9px]" /> {ch}: {String(err)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-300 italic">Not published yet</p>
                  )}
                </div>

                {/* Edit form */}
                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Job Description</label>
                    <textarea value={editForm.description}
                      onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent min-h-[110px] resize-none leading-relaxed"
                      placeholder="Describe the role, responsibilities, and day-to-day work…" />
                  </div>
                  <div>
                    <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Requirements</label>
                    <textarea value={editForm.requirements}
                      onChange={e => setEditForm(f => ({ ...f, requirements: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent min-h-[90px] resize-none leading-relaxed"
                      placeholder="e.g. 2+ years hospitality. Fluent Amharic & English." />
                  </div>
                  <div className="flex gap-3 justify-between items-center">
                    <div className="flex gap-2">
                      {detailVac.status === 'draft' && (
                        <button type="button" onClick={() => handlePublish(detailVac)}
                          className="flex items-center gap-1.5 bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-emerald-700 transition-colors">
                          <FaBullhorn className="text-[9px]" /> Publish
                        </button>
                      )}
                      {detailVac.status === 'published' && (
                        <button type="button" onClick={() => handlePublish(detailVac)}
                          className="flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-blue-700 transition-colors">
                          <FaSync className="text-[9px]" /> Re-publish
                        </button>
                      )}
                      {detailVac.status === 'closed' && (
                        <button type="button" onClick={async () => { await api.reopenVacancy(detailVac.id); load(); flash('Vacancy re-opened'); setDetailVac(null); }}
                          className="flex items-center gap-1.5 bg-amber-500 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-amber-600 transition-colors">
                          Re-open
                        </button>
                      )}
                    </div>
                    <button type="submit" disabled={saving}
                      className="flex items-center gap-1.5 bg-accent text-white px-5 py-2 rounded-xl text-xs font-medium hover:bg-accent/90 disabled:opacity-50 transition-colors">
                      {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                </form>

                {/* Application pipeline */}
                <div>
                  <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">
                    Applicants <span className="text-accent ml-1">{detailVac.application_count}</span>
                  </p>
                  {loadingApps ? (
                    <div className="py-6 text-center text-gray-300 text-xs">Loading…</div>
                  ) : apps.length === 0 ? (
                    <div className="bg-gray-50 rounded-2xl px-6 py-8 text-center">
                      <FaInbox className="mx-auto text-3xl text-gray-200 mb-2" />
                      <p className="text-sm text-gray-300">No applications yet</p>
                      <p className="text-xs text-gray-300 mt-1">Share the referral link or wait for candidates via /careers</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {apps.map(a => (
                        <div key={a.id} className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-colors
                          ${a.is_overdue ? 'bg-red-50 border border-red-100' : 'bg-gray-50 hover:bg-gray-100'}`}>
                          <div className="w-9 h-9 rounded-full bg-accent/10 text-accent text-sm flex items-center justify-center font-bold shrink-0">
                            {a.candidate_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{a.candidate_name}</p>
                            <p className="text-xs text-gray-400 truncate">{a.candidate_email}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-xs ${a.sla_days >= 5 ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                              {a.sla_days}d {a.is_overdue && '⚠'}
                            </span>
                            <StageBadge stage={a.stage} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        {/* search */}
        <div className="relative flex-1 max-w-xs">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search vacancies…"
            className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-accent" />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* status filter pills */}
          {(['all', 'draft', 'published', 'filled', 'closed'] as const).map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-full transition-colors
                ${filterStatus === s
                  ? 'bg-accent text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
              {s === 'all' ? `All (${list.length})` : `${VAC_STATUS_META[s].label} (${byStatus[s as keyof typeof byStatus]?.length ?? 0})`}
            </button>
          ))}

          {/* view toggle */}
          <div className="flex bg-gray-100 rounded-xl overflow-hidden ml-2">
            <button onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 text-xs transition-colors ${viewMode === 'grid' ? 'bg-accent text-white' : 'text-gray-400 hover:text-gray-600'}`}>
              Grid
            </button>
            <button onClick={() => setViewMode('board')}
              className={`px-3 py-1.5 text-xs transition-colors ${viewMode === 'board' ? 'bg-accent text-white' : 'text-gray-400 hover:text-gray-600'}`}>
              Board
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.entries(byStatus) as [string, Vacancy[]][]).map(([status, vacList]) => {
          const meta = VAC_STATUS_META[status];
          return (
            <button key={status} onClick={() => setFilterStatus(filterStatus === status ? 'all' : status)}
              className={`text-left rounded-2xl p-4 border transition-all ${meta.bg} ${meta.border}
                ${filterStatus === status ? 'ring-2 ring-accent ring-offset-1' : 'hover:shadow-md'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                <span className={`font-primary text-2xl font-bold ${meta.color}`}>{vacList.length}</span>
              </div>
              <p className={`text-xs font-tertiary uppercase tracking-[1.5px] ${meta.color}`}>{meta.label}</p>
            </button>
          );
        })}
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Loading vacancies…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <FaBullhorn className="mx-auto text-5xl text-gray-100 mb-4" />
          <p className="text-gray-400 font-medium">
            {list.length === 0 ? 'No vacancies yet' : 'No vacancies match your filters'}
          </p>
          <p className="text-xs text-gray-300 mt-1">
            {list.length === 0 ? 'Approve a requisition to automatically create a vacancy.' : 'Try adjusting your search or status filter.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(v => <VacancyCard key={v.id} v={v} />)}
        </div>
      ) : (
        /* Board view — columns by status */
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          {(['draft', 'published', 'filled', 'closed'] as const).map(status => {
            const meta = VAC_STATUS_META[status];
            const col  = filtered.filter(v => v.status === status);
            return (
              <div key={status}>
                <div className={`flex items-center gap-2 px-3 py-2 rounded-xl mb-3 ${meta.bg} border ${meta.border}`}>
                  <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                  <p className={`text-xs font-tertiary uppercase tracking-[1.5px] ${meta.color}`}>{meta.label}</p>
                  <span className={`ml-auto text-xs font-bold ${meta.color}`}>{col.length}</span>
                </div>
                <div className="space-y-3">
                  {col.map(v => <VacancyCard key={v.id} v={v} />)}
                  {col.length === 0 && (
                    <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center">
                      <p className="text-xs text-gray-300">Empty</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── TAB: ATS Inbox ────────────────────────────────────────────────────────────
function ATSInboxTab() {
  const [apps, setApps]           = useState<Application[]>([]);
  const [reasons, setReasons]     = useState<RejectionReason[]>([]);
  const [loading, setLoading]     = useState(true);
  const [stageFilter, setFilter]  = useState('cv_screening');
  const [search, setSearch]       = useState('');
  const [toast, setToast]         = useState<{ msg: string; ok: boolean } | null>(null);
  const [rejectModal, setRejectModal] = useState<Application | null>(null);
  const [selectedReason, setSelectedReason] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [convertModal, setConvertModal] = useState<Application | null>(null);
  const [startDate, setStartDate] = useState('');
  const [refModal, setRefModal]   = useState<Application | null>(null);
  const [refForm, setRefForm]     = useState({ contact_name: '', employer_name: '', dates_verified: false, role_verified: false, notes: '' });
  const [detailApp, setDetailApp] = useState<Application | null>(null);

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.fetchApplications({ stage: stageFilter || undefined }),
      api.fetchRejectionReasons(),
    ]).then(([a, r]) => { setApps(toArray(a)); setReasons(toArray(r)); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [stageFilter]);

  useEffect(() => { load(); }, [load]);

  const filtered = apps.filter(a =>
    !search || a.candidate_name.toLowerCase().includes(search.toLowerCase()) ||
    a.vacancy_title.toLowerCase().includes(search.toLowerCase())
  );

  async function doShortlist(id: number) {
    try { await api.shortlistApplication(id); flash('Moved to Assessment'); load(); }
    catch { flash('Failed', false); }
  }
  async function doReject() {
    if (!rejectModal || !selectedReason) { flash('Select a rejection reason', false); return; }
    try {
      await api.rejectApplication(rejectModal.id, selectedReason, rejectNote);
      flash('Application rejected'); setRejectModal(null); setSelectedReason(''); setRejectNote(''); load();
    } catch { flash('Failed', false); }
  }
  async function doSelectFinal(id: number) {
    try { await api.selectFinalCandidate(id); flash('Moved to Offer stage'); load(); }
    catch { flash('Failed', false); }
  }
  async function doConvert() {
    if (!convertModal) return;
    try {
      await api.convertToEmployee(convertModal.id, startDate || new Date().toISOString().split('T')[0]);
      flash('Converted to employee. IT ticket raised!'); setConvertModal(null); load();
    } catch (err: unknown) {
      const body = (err as { body?: { detail?: string } }).body;
      flash(body?.detail ?? 'Conversion failed', false);
    }
  }
  async function doAddRef(e: React.FormEvent) {
    e.preventDefault();
    if (!refModal) return;
    try {
      await api.createReferenceCheck(refModal.id, refForm);
      flash('Reference check recorded'); setRefModal(null); load();
    } catch { flash('Failed', false); }
  }

  const STAGE_TABS = [
    { key: 'cv_screening', label: 'CV Screening' },
    { key: 'assessment',   label: 'Assessment' },
    { key: 'interview',    label: 'Interview' },
    { key: 'final_selection', label: 'Final Selection' },
    { key: 'offer',        label: 'Offer' },
    { key: 'accepted',     label: 'Accepted' },
    { key: '',             label: 'All' },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast {...toast} />}

      {/* Detail Modal */}
      {detailApp && <ApplicationDetailModal app={detailApp} onClose={() => setDetailApp(null)} />}

      {/* Rejection Modal */}
      {rejectModal && (
        <Modal title={`Reject: ${rejectModal.candidate_name}`} onClose={() => setRejectModal(null)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Rejection Reason *</label>
              <select value={selectedReason} onChange={e => setSelectedReason(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>
                <option value="">— Select reason —</option>
                {reasons.map(r => <option key={r.id} value={r.label}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Note (optional)</label>
              <textarea value={rejectNote} onChange={e => setRejectNote(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} />
            </div>
            {!selectedReason && <p className="text-xs text-red-500">Rejection reason is mandatory.</p>}
            <div className="flex gap-3 justify-end">
              <button onClick={() => setRejectModal(null)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
              <button onClick={doReject} disabled={!selectedReason}
                className="px-5 py-2 text-sm bg-red-500 text-white rounded-xl hover:bg-red-600 disabled:opacity-50">Confirm Reject</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Convert Modal */}
      {convertModal && (
        <Modal title={`Convert to Employee: ${convertModal.candidate_name}`} onClose={() => setConvertModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              This will create an employee record and automatically raise an IT onboarding ticket.
              No data will be re-entered.
            </p>
            {convertModal.reference_checks_count === 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-700">
                ⚠ At least one reference check must be recorded before converting.
              </div>
            )}
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Start Date</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConvertModal(null)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
              <button onClick={doConvert} disabled={convertModal.reference_checks_count === 0}
                className="px-5 py-2 text-sm bg-accent text-white rounded-xl hover:bg-accent/90 disabled:opacity-50">
                Convert to Employee
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reference Check Modal */}
      {refModal && (
        <Modal title={`Add Reference Check: ${refModal.candidate_name}`} onClose={() => setRefModal(null)}>
          <form onSubmit={doAddRef} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Contact Name *</label>
                <input value={refForm.contact_name} onChange={e => setRefForm(f => ({ ...f, contact_name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Employer *</label>
                <input value={refForm.employer_name} onChange={e => setRefForm(f => ({ ...f, employer_name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required />
              </div>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={refForm.dates_verified}
                  onChange={e => setRefForm(f => ({ ...f, dates_verified: e.target.checked }))} />
                Dates Verified
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={refForm.role_verified}
                  onChange={e => setRefForm(f => ({ ...f, role_verified: e.target.checked }))} />
                Role Verified
              </label>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Notes</label>
              <textarea value={refForm.notes} onChange={e => setRefForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} />
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" onClick={() => setRefModal(null)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm bg-accent text-white rounded-xl hover:bg-accent/90">Save Reference</button>
            </div>
          </form>
        </Modal>
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="font-primary text-xl">ATS Inbox</h3>
        <div className="flex items-center gap-3">
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search candidate or role…"
              className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl w-52" />
          </div>
          <button onClick={() => api.runSLACheck().then(r => flash(`SLA check: ${r.flagged} flagged`)).catch(() => flash('SLA check failed', false))}
            className="flex items-center gap-1.5 text-xs border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50">
            <FaSync className="text-[10px]" /> SLA Check
          </button>
        </div>
      </div>

      {/* Stage filter tabs */}
      <div className="flex gap-1 flex-wrap">
        {STAGE_TABS.map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)}
            className={`text-[11px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-lg transition-colors
              ${stageFilter === t.key ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? <p className="text-gray-400 text-sm py-8 text-center">Loading…</p> : (
        <TableWrap>
          <thead><tr>
            {['Candidate', 'Position', 'Stage', 'SLA', 'Applied', 'Refs', 'Actions'].map(h => <Th key={h}>{h}</Th>)}
          </tr></thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-300 text-sm">No applications in this stage</td></tr>
            )}
            {filtered.map(a => (
              <tr key={a.id} className={`hover:bg-gray-50/50 ${a.is_overdue ? 'bg-red-50/30' : ''}`}>
                <Td>
                  <div>
                    <p className="font-medium">{a.candidate_name}</p>
                    <p className="text-xs text-gray-400">{a.candidate_email}</p>
                  </div>
                </Td>
                <Td>
                  <div>
                    <p className="text-sm">{a.vacancy_title}</p>
                    <p className="text-xs text-gray-400">{a.vacancy_dept}</p>
                  </div>
                </Td>
                <Td><StageBadge stage={a.stage} /></Td>
                <Td>
                  <span className={`text-xs font-semibold ${a.sla_days >= 5 ? 'text-red-500' : a.sla_days >= 3 ? 'text-yellow-600' : 'text-gray-500'}`}>
                    {a.sla_days}d {a.is_overdue && '⚠'}
                  </span>
                </Td>
                <Td className="text-gray-400 text-xs">{a.created_at.slice(0, 10)}</Td>
                <Td>
                  <span className={`text-xs ${a.reference_checks_count > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                    {a.reference_checks_count} check{a.reference_checks_count !== 1 ? 's' : ''}
                  </span>
                </Td>
                <Td>
                  <div className="flex gap-1.5 flex-wrap">
                    <button onClick={() => setDetailApp(a)}
                      className="text-[10px] bg-gray-100 text-gray-600 px-2 py-1 rounded hover:bg-gray-200 flex items-center gap-1">
                      <FaEye className="text-[9px]" /> View
                    </button>
                    {a.stage === 'cv_screening' && (
                      <button onClick={() => doShortlist(a.id)}
                        className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200">Shortlist</button>
                    )}
                    {a.stage === 'interview' && (
                      <button onClick={() => doSelectFinal(a.id)}
                        className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">Select Final</button>
                    )}
                    {a.stage === 'accepted' && (
                      <button onClick={() => { setConvertModal(a); setStartDate(''); }}
                        className="text-[10px] bg-teal-100 text-teal-700 px-2 py-1 rounded hover:bg-teal-200 flex items-center gap-1">
                        <FaUserPlus className="text-[9px]" /> Convert
                      </button>
                    )}
                    {/* Reference check button for interview+ stages */}
                    {['interview', 'final_selection', 'offer', 'accepted'].includes(a.stage) && (
                      <button onClick={() => { setRefModal(a); setRefForm({ contact_name: '', employer_name: '', dates_verified: false, role_verified: false, notes: '' }); }}
                        className="text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200">+ Ref</button>
                    )}
                    {!['rejected', 'withdrawn', 'onboarded'].includes(a.stage) && (
                      <button onClick={() => setRejectModal(a)}
                        className="text-[10px] bg-red-100 text-red-600 px-2 py-1 rounded hover:bg-red-200">Reject</button>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}

// ── TAB: Offers ───────────────────────────────────────────────────────────────
function OffersTab() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({ application: '', salary: '', start_date: '', letter_body: '' });
  const [appOptions, setAppOptions] = useState<Application[]>([]);

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(() => {
    setLoading(true);
    api.fetchOffers().then(d => setOffers(toArray(d))).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    api.fetchApplications({ stage: 'offer' }).then(d => setAppOptions(toArray(d))).catch(() => {});
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const selected = appOptions.find(a => a.id === Number(form.application));
      await api.createOffer({
        application: Number(form.application),
        salary:      Number(form.salary),
        start_date:  form.start_date,
        letter_body: form.letter_body,
        candidate_name: selected?.candidate_name ?? '',
      });
      flash('Offer created');
      setCreateModal(false);
      load();
    } catch { flash('Failed to create offer', false); }
  }

  async function handleSend(id: number) {
    try {
      await api.sendOffer(id);
      flash('Offer sent via DocuSign');
      load();
    } catch { flash('Send failed', false); }
  }

  async function handleExpireCheck() {
    const r = await api.triggerOfferExpiry().catch(() => null);
    flash(r ? `${(r as { expired?: number }).expired ?? 0} offer(s) expired` : 'Check failed', !!r);
    if (r) load();
  }

  return (
    <div className="space-y-4">
      {toast && <Toast {...toast} />}
      <div className="flex items-center justify-between">
        <h3 className="font-primary text-xl">Offer Letters</h3>
        <div className="flex gap-2">
          <button onClick={handleExpireCheck}
            className="text-xs border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-1">
            <FaClock className="text-[10px]" /> Check Expiry
          </button>
          <button onClick={() => setCreateModal(true)}
            className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl text-sm hover:bg-accent/90">
            <FaPlus className="text-xs" /> New Offer
          </button>
        </div>
      </div>

      {createModal && (
        <Modal title="Create Offer Letter" onClose={() => setCreateModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Candidate (Offer Stage) *</label>
              <select value={form.application} onChange={e => {
                const a = appOptions.find(x => x.id === Number(e.target.value));
                setForm(f => ({ ...f, application: e.target.value, salary: String(a ? 0 : ''), candidate_name: a?.candidate_name ?? '' }));
              }} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>
                <option value="">Select applicant</option>
                {appOptions.map(a => <option key={a.id} value={a.id}>{a.candidate_name} — {a.vacancy_title}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Agreed Salary (ETB) *</label>
                <input type="number" value={form.salary} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Start Date *</label>
                <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Letter Body (optional)</label>
              <textarea value={form.letter_body} onChange={e => setForm(f => ({ ...f, letter_body: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={4}
                placeholder="We are pleased to offer you the position of…" />
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" onClick={() => setCreateModal(false)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm bg-accent text-white rounded-xl">Create Offer</button>
            </div>
          </form>
        </Modal>
      )}

      {loading ? <p className="text-gray-400 text-sm py-8 text-center">Loading…</p> : (
        <TableWrap>
          <thead><tr>
            {['Candidate', 'Salary', 'Start Date', 'Status', 'Days Since Sent', 'Actions'].map(h => <Th key={h}>{h}</Th>)}
          </tr></thead>
          <tbody>
            {offers.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-300 text-sm">No offers yet</td></tr>
            )}
            {offers.map(o => (
              <tr key={o.id} className={`hover:bg-gray-50/50 ${o.is_expired ? 'bg-red-50/30' : ''}`}>
                <Td>
                  <p className="font-medium">{o.candidate_name}</p>
                  <p className="text-xs text-gray-400">{o.candidate_email}</p>
                </Td>
                <Td className="font-semibold text-accent">{Number(o.salary).toLocaleString()} ETB</Td>
                <Td>{o.start_date}</Td>
                <Td>
                  <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded ${OFFER_STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-500'}`}>
                    {o.status}
                  </span>
                  {o.status === 'viewed' && o.days_since_sent >= 1 && (
                    <p className="text-[9px] text-yellow-600 mt-0.5">Viewed — follow up!</p>
                  )}
                </Td>
                <Td>
                  <span className={`text-xs ${o.days_since_sent >= 4 ? 'text-red-500 font-semibold' : 'text-gray-500'}`}>
                    {o.sent_at ? `${o.days_since_sent}d` : '—'}
                  </span>
                </Td>
                <Td>
                  {o.status === 'draft' && (
                    <button onClick={() => handleSend(o.id)}
                      className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 flex items-center gap-1">
                      <FaPaperPlane className="text-[9px]" /> Send
                    </button>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}

// ── TAB: IT Tickets ───────────────────────────────────────────────────────────
function ITTicketsTab() {
  const [tickets, setTickets] = useState<ITOnboardingTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast]     = useState<{ msg: string; ok: boolean } | null>(null);

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };
  const load = useCallback(() => {
    setLoading(true);
    api.fetchITTickets().then(d => setTickets(toArray(d))).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function markDone(id: number) {
    try { await api.updateITTicket(id, { status: 'done' }); flash('Ticket marked done'); load(); }
    catch { flash('Failed', false); }
  }

  return (
    <div className="space-y-4">
      {toast && <Toast {...toast} />}
      <h3 className="font-primary text-xl">IT Onboarding Tickets</h3>
      {loading ? <p className="text-gray-400 text-sm py-8 text-center">Loading…</p> : (
        <TableWrap>
          <thead><tr>
            {['Employee', 'Department', 'Start Date', 'Items Required', 'Status', 'Actions'].map(h => <Th key={h}>{h}</Th>)}
          </tr></thead>
          <tbody>
            {tickets.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-300 text-sm">No IT tickets yet</td></tr>
            )}
            {tickets.map(t => (
              <tr key={t.id} className="hover:bg-gray-50/50">
                <Td>
                  <p className="font-medium">{t.employee_name}</p>
                  <p className="text-xs text-gray-400">{t.candidate_name}</p>
                </Td>
                <Td>{t.department}</Td>
                <Td>{t.start_date}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {t.items_required.map(item => (
                      <span key={item} className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">{item}</span>
                    ))}
                  </div>
                </Td>
                <Td>
                  <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded
                    ${t.status === 'done' ? 'bg-green-100 text-green-700' :
                      t.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      'bg-yellow-100 text-yellow-700'}`}>
                    {t.status.replace('_', ' ')}
                  </span>
                </Td>
                <Td>
                  {t.status !== 'done' && (
                    <button onClick={() => markDone(t.id)}
                      className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200 flex items-center gap-1">
                      <FaCheck className="text-[9px]" /> Done
                    </button>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}

// ── TAB: Assessments & Interviews ────────────────────────────────────────────
function AssessmentsTab() {
  const [apps, setApps]         = useState<Application[]>([]);
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState<{ msg: string; ok: boolean } | null>(null);
  const [assessModal, setAssessModal] = useState<Application | null>(null);
  const [interviewModal, setInterviewModal] = useState<Application | null>(null);
  const [scoreModal, setScoreModal] = useState<{ appId: number; interviews: import('../../types/recruitment').PanelInterview[] } | null>(null);
  const [assessForm, setAssessForm] = useState({ test_url: '', test_name: '', pass_threshold: '60' });
  const [interviewForm, setInterviewForm] = useState({ scheduled_at: '', location: 'HR Meeting Room', notes: '' });
  const [scoreForm, setScoreForm] = useState({ interview_id: 0, scorecard_id: 0, technical_score: '', cultural_fit_score: '', communication_score: '', comments: '' });
  // Track latest assessment id per application for pass/fail buttons
  const [latestAssessments, setLatestAssessments] = useState<Record<number, number>>({});

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const load = useCallback(() => {
    setLoading(true);
    api.fetchApplications({ stage: 'assessment' })
      .then(async (d) => {
        const appList = toArray<Application>(d);
        setApps(appList);
        // Pre-fetch latest assessment id for each app so Pass/Fail buttons work
        const map: Record<number, number> = {};
        await Promise.all(appList.map(async (a) => {
          try {
            const assessList = toArray<import('../../types/recruitment').Assessment>(
              await api.fetchAssessments(a.id)
            );
            if (assessList.length > 0) map[a.id] = assessList[assessList.length - 1].id;
          } catch { /* ignore */ }
        }));
        setLatestAssessments(map);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function sendAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!assessModal) return;
    try {
      await api.createAssessment(assessModal.id, {
        test_url: assessForm.test_url,
        test_name: assessForm.test_name,
        pass_threshold: Number(assessForm.pass_threshold),
      });
      flash('Assessment invite sent');
      setAssessModal(null);
      load();
    } catch { flash('Failed to send assessment', false); }
  }

  async function markResult(assessmentId: number, result: 'passed' | 'failed') {
    try {
      await api.completeAssessment(assessmentId, result);
      flash(result === 'passed' ? 'Passed — moved to Interview stage' : 'Marked as failed');
      load();
    } catch { flash('Failed', false); }
  }

  async function scheduleInterview(e: React.FormEvent) {
    e.preventDefault();
    if (!interviewModal) return;
    try {
      await api.createInterview(interviewModal.id, {
        scheduled_at: interviewForm.scheduled_at,
        location: interviewForm.location,
        notes: interviewForm.notes,
      });
      flash('Interview scheduled');
      setInterviewModal(null);
      load();
    } catch { flash('Failed to schedule interview', false); }
  }

  async function openScorecards(appId: number) {
    try {
      const interviews = await api.fetchInterviews(appId);
      setScoreModal({ appId, interviews: toArray<import('../../types/recruitment').PanelInterview>(interviews) });
    } catch { flash('Failed to load scorecards', false); }
  }

  async function submitScore(e: React.FormEvent) {
    e.preventDefault();
    if (!scoreModal) return;
    try {
      await api.submitScorecard(scoreForm.scorecard_id, {
        technical_score: Number(scoreForm.technical_score),
        cultural_fit_score: Number(scoreForm.cultural_fit_score),
        communication_score: Number(scoreForm.communication_score),
        comments: scoreForm.comments,
      });
      flash('Scorecard submitted');
      setScoreModal(null);
    } catch { flash('Failed to submit scorecard', false); }
  }

  return (
    <div className="space-y-4">
      {toast && <Toast {...toast} />}

      {/* Send Assessment Modal */}
      {assessModal && (
        <Modal title={`Send Assessment: ${assessModal.candidate_name}`} onClose={() => setAssessModal(null)}>
          <form onSubmit={sendAssessment} className="space-y-4">
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Test Name *</label>
              <input value={assessForm.test_name} onChange={e => setAssessForm(f => ({ ...f, test_name: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. Technical Coding Test" required />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Test URL (HackerRank / Google Forms, etc.)</label>
              <input value={assessForm.test_url} onChange={e => setAssessForm(f => ({ ...f, test_url: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="https://hackerrank.com/..." />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Pass Threshold (%)</label>
              <input type="number" value={assessForm.pass_threshold} onChange={e => setAssessForm(f => ({ ...f, pass_threshold: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" min="0" max="100" />
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" onClick={() => setAssessModal(null)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm bg-accent text-white rounded-xl hover:bg-accent/90">Send Invite</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule Interview Modal */}
      {interviewModal && (
        <Modal title={`Schedule Interview: ${interviewModal.candidate_name}`} onClose={() => setInterviewModal(null)}>
          <form onSubmit={scheduleInterview} className="space-y-4">
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Date & Time *</label>
              <input type="datetime-local" value={interviewForm.scheduled_at} onChange={e => setInterviewForm(f => ({ ...f, scheduled_at: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Location</label>
              <input value={interviewForm.location} onChange={e => setInterviewForm(f => ({ ...f, location: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1">Notes</label>
              <textarea value={interviewForm.notes} onChange={e => setInterviewForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} />
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" onClick={() => setInterviewModal(null)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm bg-accent text-white rounded-xl hover:bg-accent/90">Schedule</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Scorecard Modal */}
      {scoreModal && (
        <Modal title="Submit Scorecard" onClose={() => setScoreModal(null)}>
          <div className="space-y-4">
            {scoreModal.interviews.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">No interviews scheduled yet.</p>
            )}
            {scoreModal.interviews.map(iv => (
              <div key={iv.id} className="border border-gray-100 rounded-xl p-4">
                <p className="text-sm font-medium mb-1">{iv.scheduled_at.slice(0, 16).replace('T', ' ')} — {iv.location}</p>
                <p className="text-xs text-gray-400 mb-3">{iv.panelist_names.join(', ') || 'No panelists assigned'}</p>
                {iv.scorecards.map(card => (
                  <div key={card.id} className="bg-gray-50 rounded-lg p-3 mb-2">
                    <p className="text-xs font-semibold mb-2">{card.panelist_name} {card.submitted && <span className="text-green-600 ml-1">✓ Submitted</span>}</p>
                    {!card.submitted && (
                      <form onSubmit={submitScore} className="space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          {(['technical_score', 'cultural_fit_score', 'communication_score'] as const).map(field => (
                            <div key={field}>
                              <label className="block text-[10px] text-gray-400 mb-1">{field.replace(/_score$/, '').replace(/_/g, ' ')} (1–5)</label>
                              <select value={scoreForm.scorecard_id === card.id ? (scoreForm[field] || '') : ''}
                                onChange={e => setScoreForm(f => ({ ...f, scorecard_id: card.id, interview_id: iv.id, [field]: e.target.value }))}
                                className="w-full border border-gray-200 rounded px-2 py-1 text-xs">
                                <option value="">—</option>
                                {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
                              </select>
                            </div>
                          ))}
                        </div>
                        <textarea placeholder="Comments" rows={2} value={scoreForm.scorecard_id === card.id ? scoreForm.comments : ''}
                          onChange={e => setScoreForm(f => ({ ...f, scorecard_id: card.id, comments: e.target.value }))}
                          className="w-full border border-gray-200 rounded px-2 py-1 text-xs" />
                        <button type="submit" className="text-xs bg-accent text-white px-3 py-1.5 rounded-lg hover:bg-accent/90">
                          Submit Score
                        </button>
                      </form>
                    )}
                    {card.submitted && (
                      <div className="grid grid-cols-3 gap-2 text-xs text-gray-600">
                        <span>Technical: <b>{card.technical_score}</b></span>
                        <span>Culture: <b>{card.cultural_fit_score}</b></span>
                        <span>Comm: <b>{card.communication_score}</b></span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
            <div className="flex justify-end">
              <button onClick={() => setScoreModal(null)} className="px-4 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50">Close</button>
            </div>
          </div>
        </Modal>
      )}

      <div className="flex items-center justify-between">
        <h3 className="font-primary text-xl">Assessments & Interviews</h3>
        <p className="text-xs text-gray-400">Showing applications in Assessment stage</p>
      </div>

      {loading ? <p className="text-gray-400 text-sm py-8 text-center">Loading…</p> : (
        <TableWrap>
          <thead><tr>
            {['Candidate', 'Position', 'SLA', 'Assessment Status', 'Actions'].map(h => <Th key={h}>{h}</Th>)}
          </tr></thead>
          <tbody>
            {apps.length === 0 && (
              <tr><td colSpan={5} className="text-center py-10 text-gray-300 text-sm">
                No candidates in assessment stage. Shortlist CVs first.
              </td></tr>
            )}
            {apps.map(a => (
              <tr key={a.id} className={`hover:bg-gray-50/50 ${a.is_overdue ? 'bg-red-50/30' : ''}`}>
                <Td>
                  <p className="font-medium">{a.candidate_name}</p>
                  <p className="text-xs text-gray-400">{a.candidate_email}</p>
                </Td>
                <Td>{a.vacancy_title}</Td>
                <Td>
                  <span className={`text-xs font-semibold ${a.sla_days >= 5 ? 'text-red-500' : a.sla_days >= 3 ? 'text-yellow-600' : 'text-gray-500'}`}>
                    {a.sla_days}d {a.is_overdue && '⚠'}
                  </span>
                </Td>
                <Td><StageBadge stage={a.stage} /></Td>
                <Td>
                  <div className="flex gap-1.5 flex-wrap">
                    <button onClick={() => { setAssessModal(a); setAssessForm({ test_url: '', test_name: '', pass_threshold: '60' }); }}
                      className="text-[10px] bg-purple-100 text-purple-700 px-2 py-1 rounded hover:bg-purple-200">
                      Send Test
                    </button>
                    {latestAssessments[a.id] && (
                      <>
                        <button onClick={() => markResult(latestAssessments[a.id], 'passed')}
                          className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200 flex items-center gap-1">
                          <FaCheck className="text-[9px]" /> Pass
                        </button>
                        <button onClick={() => markResult(latestAssessments[a.id], 'failed')}
                          className="text-[10px] bg-red-100 text-red-600 px-2 py-1 rounded hover:bg-red-200">
                          Fail
                        </button>
                      </>
                    )}
                    <button onClick={() => { setInterviewModal(a); setInterviewForm({ scheduled_at: '', location: 'HR Meeting Room', notes: '' }); }}
                      className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">
                      Schedule Interview
                    </button>
                    <button onClick={() => openScorecards(a.id)}
                      className="text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200">
                      Scorecards
                    </button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}

// ── TAB: Recruitment Analytics ────────────────────────────────────────────────
function RecruitmentAnalyticsTab() {
  const [data, setData]         = useState<Awaited<ReturnType<typeof api.fetchRecruitmentAnalytics>> | null>(null);
  const [loading, setLoading]   = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.fetchRecruitmentAnalytics()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleExport() {
    setExporting(true);
    try {
      const token = localStorage.getItem('abh_access_token');
      const url = api.getRecruitmentCSVUrl();
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `recruitment_pipeline_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch { /* silent */ }
    finally { setExporting(false); }
  }

  if (loading) return <p className="text-gray-400 text-sm py-8 text-center">Loading analytics…</p>;
  if (!data)   return <p className="text-gray-400 text-sm py-8 text-center">Unable to load analytics.</p>;

  const STAGE_ORDER = ['cv_screening','assessment','interview','final_selection','offer','accepted','onboarded','rejected','withdrawn'];
  const stageData = STAGE_ORDER.filter(s => data.by_stage[s]).map(s => ({
    label: STAGE_LABEL[s] ?? s,
    value: data.by_stage[s] || 0,
    color: s === 'rejected' ? '#ef4444' : s === 'accepted' || s === 'onboarded' ? '#22c55e' : '#6366f1',
  }));
  const maxBar = Math.max(...stageData.map(d => d.value), 1);

  const kpis = [
    { label: 'Total Applications', value: data.total_applications,    color: 'text-blue-600',   bg: 'bg-blue-50' },
    { label: 'Conversion Rate',    value: `${data.conversion_rate}%`, color: 'text-green-600',  bg: 'bg-green-50' },
    { label: 'Rejection Rate',     value: `${data.rejection_rate}%`,  color: 'text-red-500',    bg: 'bg-red-50' },
    { label: 'Overdue (SLA)',      value: data.overdue_count,         color: 'text-orange-500', bg: 'bg-orange-50' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h3 className="font-primary text-xl">Recruitment Analytics</h3>
        <button onClick={handleExport} disabled={exporting}
          className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2 rounded-xl text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors">
          <FaDownload className="text-xs" /> {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpis.map(({ label, value, color, bg }) => (
          <div key={label} className={`${bg} rounded-xl p-5 border border-white/60 shadow-sm`}>
            <p className={`font-primary text-3xl ${color} mb-1`}>{value}</p>
            <p className="font-tertiary uppercase tracking-[1px] text-[9px] text-gray-400">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pipeline funnel */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h4 className="font-primary text-lg mb-4">Pipeline by Stage</h4>
          <div className="space-y-2">
            {stageData.map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="w-28 text-xs text-gray-500 shrink-0 truncate">{label}</span>
                <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${(value / maxBar) * 100}%`, backgroundColor: color }} />
                </div>
                <span className="w-8 text-xs font-semibold text-gray-700 text-right shrink-0">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top vacancies */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h4 className="font-primary text-lg mb-4">Applications by Vacancy</h4>
          {data.by_vacancy.length === 0
            ? <p className="text-gray-300 text-sm text-center py-6">No data yet</p>
            : (
              <div className="space-y-3">
                {data.by_vacancy.map((v, i) => {
                  const maxV = data.by_vacancy[0].count;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="flex-1 text-sm text-gray-600 truncate">{v.vacancy__job_title}</span>
                      <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-accent rounded-full"
                          style={{ width: `${(v.count / maxV) * 100}%` }} />
                      </div>
                      <span className="w-6 text-xs font-semibold text-accent text-right shrink-0">{v.count}</span>
                    </div>
                  );
                })}
              </div>
            )
          }
        </div>

        {/* Average days in stage */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h4 className="font-primary text-lg mb-4">Avg Days per Stage (SLA)</h4>
          <div className="space-y-2">
            {Object.entries(data.stage_avg_days).map(([stage, days]) => (
              <div key={stage} className="flex items-center justify-between py-1.5 border-b border-gray-50">
                <span className="text-sm text-gray-600">{STAGE_LABEL[stage] ?? stage}</span>
                <span className={`text-sm font-semibold ${Number(days) >= 5 ? 'text-red-500' : Number(days) >= 3 ? 'text-yellow-600' : 'text-green-600'}`}>
                  {days}d
                </span>
              </div>
            ))}
            {Object.keys(data.stage_avg_days).length === 0 && (
              <p className="text-gray-300 text-xs text-center py-4">No stage data yet</p>
            )}
          </div>
        </div>

        {/* By Department */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h4 className="font-primary text-lg mb-4">Applications by Department</h4>
          {data.by_department.length === 0
            ? <p className="text-gray-300 text-sm text-center py-6">No data yet</p>
            : (
              <div className="space-y-3">
                {data.by_department.map((d, i) => {
                  const maxD = data.by_department[0].count;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="flex-1 text-sm text-gray-600 truncate">{d.vacancy__department__name}</span>
                      <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 rounded-full"
                          style={{ width: `${(d.count / maxD) * 100}%` }} />
                      </div>
                      <span className="w-6 text-xs font-semibold text-purple-600 text-right shrink-0">{d.count}</span>
                    </div>
                  );
                })}
              </div>
            )
          }
        </div>
      </div>
    </div>
  );
}

// ── TAB: Recruitment Settings (Rejection Reasons) ────────────────────────────
function RecruitmentSettingsTab() {
  const [reasons, setReasons]   = useState<RejectionReason[]>([]);
  const [loading, setLoading]   = useState(true);
  const [newLabel, setNewLabel] = useState('');
  const [adding, setAdding]     = useState(false);
  const [toast, setToast]       = useState<{ msg: string; ok: boolean } | null>(null);

  const flash = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(() => {
    setLoading(true);
    api.fetchRejectionReasons().then(d => setReasons(toArray<RejectionReason>(d))).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setAdding(true);
    try {
      await api.createRejectionReason(newLabel.trim());
      flash('Rejection reason added');
      setNewLabel('');
      load();
    } catch { flash('Failed to add', false); }
    finally { setAdding(false); }
  }

  async function handleSLACheck() {
    try {
      const r = await api.runSLACheck();
      flash(`SLA check complete — ${r.flagged} application(s) flagged`);
    } catch { flash('SLA check failed', false); }
  }

  return (
    <div className="space-y-8">
      {toast && <Toast {...toast} />}
      <h3 className="font-primary text-xl">Recruitment Settings</h3>

      {/* SLA Check */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h4 className="font-primary text-lg mb-1">SLA Enforcement</h4>
        <p className="text-sm text-gray-400 mb-4">
          The 5-day SLA check flags applications stuck in any stage. Run manually or schedule
          with a cron job: <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">python manage.py run_sla_check</code>
        </p>
        <button onClick={handleSLACheck}
          className="flex items-center gap-2 bg-accent text-white px-5 py-2.5 rounded-xl text-sm hover:bg-accent/90 transition-colors">
          <FaSync className="text-xs" /> Run SLA Check Now
        </button>
      </div>

      {/* Rejection Reasons */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h4 className="font-primary text-lg mb-1">Rejection Reasons</h4>
        <p className="text-sm text-gray-400 mb-4">
          HR must select one of these when rejecting a candidate. Add custom reasons for your hiring process.
        </p>

        <form onSubmit={handleAdd} className="flex gap-3 mb-5">
          <input value={newLabel} onChange={e => setNewLabel(e.target.value)}
            placeholder="e.g. Insufficient experience"
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
          <button type="submit" disabled={adding || !newLabel.trim()}
            className="flex items-center gap-2 bg-accent text-white px-5 py-2.5 rounded-xl text-sm hover:bg-accent/90 disabled:opacity-50 transition-colors">
            <FaPlus className="text-xs" /> {adding ? 'Adding…' : 'Add Reason'}
          </button>
        </form>

        {loading ? <p className="text-gray-400 text-sm py-4">Loading…</p> : (
          <div className="space-y-2">
            {reasons.map((r, i) => (
              <div key={r.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-accent/10 text-accent text-xs flex items-center justify-center font-bold">
                    {i + 1}
                  </span>
                  <span className="text-sm text-gray-700">{r.label}</span>
                </div>
                <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded
                  ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                  {r.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
            {reasons.length === 0 && (
              <p className="text-center py-6 text-gray-300 text-sm">No rejection reasons found. Run seed_recruitment to add defaults.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
const TABS = [
  { key: 'dashboard',    label: 'Dashboard',    icon: FaBriefcase },
  { key: 'requisitions', label: 'Requisitions', icon: FaClipboardList },
  { key: 'vacancies',    label: 'Vacancies',    icon: FaBullhorn },
  { key: 'ats',          label: 'ATS Inbox',    icon: FaInbox },
  { key: 'assessments',  label: 'Assessments',  icon: FaCalendarAlt },
  { key: 'offers',       label: 'Offers',       icon: FaEnvelope },
  { key: 'it-tickets',   label: 'IT Tickets',   icon: FaLaptop },
  { key: 'analytics',    label: 'Analytics',    icon: FaChartPie },
  { key: 'settings',     label: 'Settings',     icon: FaClock },
];

export default function HRRecruitment() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-primary text-3xl mb-1">Recruitment</h2>
        <p className="text-gray-400 text-sm">8-stage hiring pipeline — Requisition to Onboarding</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 flex-wrap mb-6 border-b border-gray-100 pb-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] rounded-t-lg transition-colors
              ${activeTab === key
                ? 'bg-white border border-b-white border-gray-100 text-accent shadow-sm -mb-px'
                : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'}`}>
            <Icon className="text-[11px]" /> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'dashboard'    && <DashboardTab />}
      {activeTab === 'requisitions' && <RequisitionsTab />}
      {activeTab === 'vacancies'    && <VacanciesTab />}
      {activeTab === 'ats'          && <ATSInboxTab />}
      {activeTab === 'assessments'  && <AssessmentsTab />}
      {activeTab === 'offers'       && <OffersTab />}
      {activeTab === 'it-tickets'   && <ITTicketsTab />}
      {activeTab === 'analytics'    && <RecruitmentAnalyticsTab />}
      {activeTab === 'settings'     && <RecruitmentSettingsTab />}
    </div>
  );
}
