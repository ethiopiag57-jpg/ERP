import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useHR } from '../../context/HRContext';
import type { Employee, EmployeeDocument } from '../../types/hr';
import {
  FaArrowLeft, FaUser, FaEnvelope, FaPhone, FaBirthdayCake,
  FaCalendarAlt, FaBuilding, FaBriefcase, FaMapMarkerAlt,
  FaFingerprint, FaIdCard, FaFileContract, FaGraduationCap,
  FaFileAlt, FaFilePdf, FaFileImage, FaFileWord, FaFileArchive,
  FaDownload, FaEye, FaGlobe, FaCreditCard, FaMoneyBillWave,
  FaCheckCircle, FaTimesCircle, FaClock, FaCamera, FaUpload,
  FaSpinner, FaTimes, FaUserTie, FaHashtag, FaVenusMars,
  FaFlag, FaHome, FaTelegram, FaStar, FaLayerGroup,
  FaUniversity, FaPiggyBank, FaShieldAlt, FaUserClock,
  FaTrash, FaEdit, FaSave, FaExclamationCircle, FaSearch,
  FaTint, FaAccessibleIcon, FaRing, FaPray,
  FaBriefcaseMedical, FaMapPin, FaBuilding as FaOffice,
  FaFileInvoiceDollar, FaPercentage, FaLandmark,
  FaPhoneAlt, FaNetworkWired, FaBan, FaArchive,
  FaChevronLeft, FaChevronRight, FaAdjust, FaBolt, FaCheck,
  FaHandshake, FaPlus,
} from 'react-icons/fa';
import * as api from '../../api';
import type { ApiEmployeeLoan, ApiLoanGuarantor, LoanStatus, LoanPaymentMethod } from '../../api';

// ── File helpers ──────────────────────────────────────────────────────────────
function fileIcon(name: string): React.ElementType {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return FaFilePdf;
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return FaFileImage;
  if (['doc','docx'].includes(ext)) return FaFileWord;
  if (['zip','rar','7z'].includes(ext)) return FaFileArchive;
  return FaFileAlt;
}
function fileIconColor(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'text-red-500';
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return 'text-blue-500';
  if (['doc','docx'].includes(ext)) return 'text-blue-700';
  return 'text-accent';
}
function docTypeIcon(type: EmployeeDocument['type']): React.ElementType {
  switch (type) {
    case 'id': return FaIdCard;
    case 'cv': return FaFileAlt;
    case 'contract': return FaFileContract;
    case 'certificate': return FaGraduationCap;
    default: return FaFileAlt;
  }
}
function docTypeBadge(type: EmployeeDocument['type']) {
  switch (type) {
    case 'id': return 'bg-blue-100 text-blue-700';
    case 'cv': return 'bg-purple-100 text-purple-700';
    case 'contract': return 'bg-emerald-100 text-emerald-700';
    case 'certificate': return 'bg-amber-100 text-amber-700';
    default: return 'bg-gray-100 text-gray-600';
  }
}
function formatFileSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

// ── Shared UI primitives ──────────────────────────────────────────────────────
const TABS = ['Basic Info','Employment','Contact','Banking','Certifications','Documents','Attendance','Loans','Guarantors'] as const;
type Tab = typeof TABS[number];

function Field({ label, value, icon: Icon, full, badge }: {
  label: string; value?: string | null | boolean | number; icon?: React.ElementType; full?: boolean; badge?: string;
}) {
  const display = typeof value === 'boolean'
    ? (value ? 'Yes' : 'No')
    : typeof value === 'number'
    ? (value !== 0 ? String(value) : undefined)
    : (value?.toString().trim() || undefined);
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <span className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{label}</span>
      <span className="flex items-center gap-1.5 text-sm text-gray-800 font-medium min-h-[1.5rem]">
        {Icon && <Icon className="text-gray-400 text-xs shrink-0" />}
        {display
          ? badge
            ? <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${badge}`}>{display}</span>
            : <span>{display}</span>
          : <span className="text-gray-300 italic text-xs">—</span>}
      </span>
    </div>
  );
}
function SCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-100 p-5">
      {title && <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent mb-4">{title}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">{children}</div>
    </div>
  );
}
function StatusBadge({ status }: { status: string }) {
  const map: Record<string,{ color: string; icon: React.ElementType }> = {
    active:     { color: 'bg-emerald-100 text-emerald-700', icon: FaCheckCircle },
    inactive:   { color: 'bg-gray-100 text-gray-500',       icon: FaTimesCircle },
    on_leave:   { color: 'bg-purple-100 text-purple-700',   icon: FaClock },
    terminated: { color: 'bg-red-100 text-red-600',         icon: FaBan },
    probation:  { color: 'bg-amber-100 text-amber-700',     icon: FaUserClock },
  };
  const cfg = map[status] ?? map.inactive;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] px-3 py-1 rounded-full ${cfg.color}`}>
      <Icon className="text-[10px]" />{status.replace('_',' ')}
    </span>
  );
}

// ── Form primitives ───────────────────────────────────────────────────────────
const iCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-all bg-white';
const eCls = 'w-full border-2 border-red-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500 bg-red-50';
function FR({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      {children}
      {error && <p className="flex items-center gap-1 mt-1 text-xs text-red-600"><FaExclamationCircle className="text-[9px]" />{error}</p>}
    </div>
  );
}

// ── Edit Modal ────────────────────────────────────────────────────────────────
const EDIT_SECTIONS = ['Personal','Contact','Employment','Payroll','Banking','Biometrics','Loans','Guarantors'] as const;
type EditSection = typeof EDIT_SECTIONS[number];

function EditModal({ emp, onSave, onClose }: {
  emp: Employee; onSave: (d: Partial<Employee>) => void; onClose: () => void;
}) {
  const { departments, positions, employees } = useHR();
  const [sec, setSec] = useState<EditSection>('Personal');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string,string>>({});

  const [f, setF] = useState({
    // Personal
    employeeId: emp.employeeId, firstName: emp.firstName, middleName: emp.middleName, lastName: emp.lastName,
    name: emp.name, gender: emp.gender, dob: emp.dob, placeOfBirth: emp.placeOfBirth,
    nationality: emp.nationality, nationalId: emp.nationalId, maritalStatus: emp.maritalStatus,
    religion: emp.religion, bloodType: emp.bloodType, disabilityStatus: emp.disabilityStatus,
    // Contact
    email: emp.email, personalEmail: emp.personalEmail, phone: emp.phone,
    phoneAlt: emp.phoneAlt, workPhoneExt: emp.workPhoneExt,
    address: emp.address, subCityZone: emp.subCityZone,
    emergencyContactName: emp.emergencyContactName, emergencyContactPhone: emp.emergencyContactPhone,
    // Employment
    department: emp.department, position: emp.position, role: emp.role,
    supervisorId: emp.supervisorId ?? 0, hireDate: emp.hireDate,
    terminationDate: emp.terminationDate, probationEndDate: emp.probationEndDate,
    confirmationDate: emp.confirmationDate, contractType: emp.contractType,
    employmentType: emp.employmentType, workLocation: emp.workLocation,
    costCenterCode: emp.costCenterCode, legalEntity: emp.legalEntity, status: emp.status,
    // Payroll
    basicSalary: emp.basicSalary ? String(emp.basicSalary) : '',
    allowanceTransport: emp.allowanceTransport ? String(emp.allowanceTransport) : '',
    allowanceHousing: emp.allowanceHousing ? String(emp.allowanceHousing) : '',
    payGradeLevel: emp.payGradeLevel, salaryCurrency: emp.salaryCurrency || 'ETB',
    paymentMethod: emp.paymentMethod || 'bank_transfer', overtimePolicy: emp.overtimePolicy,
    taxIdTin: emp.taxIdTin, pensionNumber: emp.pensionNumber, prevPensionNumber: emp.prevPensionNumber,
    incomeTaxExempt: emp.incomeTaxExempt,
    // Banking
    bankCode: emp.bankCode, bankAccountNumber: emp.bankAccountNumber, bankBranchName: emp.bankBranchName,
    // Biometrics
    fingerprintId: emp.fingerprintId ?? '', rfidCard: emp.rfidCard ?? '',
    telegramChatId: emp.telegramChatId, isArchived: emp.isArchived,
  });

  const set = (k: string, v: unknown) => { setF(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })); };
  const deptPositions = positions.filter(p => p.department === Number(f.department));

  // ── Loans & Guarantors state (modal-local) ───────────────────────────────
  const [modalLoans, setModalLoans]         = useState<ApiEmployeeLoan[]>([]);
  const [modalLoansLoaded, setModalLoansLoaded] = useState(false);
  const [modalLoansLoading, setModalLoansLoading] = useState(false);
  const [showModalLoanForm, setShowModalLoanForm] = useState(false);
  const [showModalGForm, setShowModalGForm]   = useState(false);
  const [editModalLoan, setEditModalLoan]     = useState<ApiEmployeeLoan | null>(null);
  const [editModalG, setEditModalG]           = useState<ApiLoanGuarantor | null>(null);
  const [modalLoanGId, setModalLoanGId]       = useState<number | null>(null);
  const [mlf, setMlf] = useState({ loan_type:'Salary Advance', loan_amount:'', interest_rate:'0',
    start_date:'', expected_end_date:'', installment_amount:'', installments_total:'1',
    payment_method:'salary_deduction' as LoanPaymentMethod, purpose:'', notes:'' });
  const [mgf, setMgf] = useState({ guarantor_name:'', national_id_passport:'', phone:'',
    email:'', home_address:'', workplace_job_title:'', monthly_income:'',
    relationship_to_employee:'', secondary_guarantor_name:'', secondary_phone:'',
    secondary_national_id:'', secondary_address:'', notes:'' });
  const setML = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setMlf(p => ({ ...p, [k]: e.target.value }));
  const setMG = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setMgf(p => ({ ...p, [k]: e.target.value }));
  const fmtM = (n: string | number) =>
    Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const MLSC: Record<LoanStatus, string> = {
    pending:'bg-yellow-100 text-yellow-700', approved:'bg-blue-100 text-blue-700',
    active:'bg-emerald-100 text-emerald-700', settled:'bg-gray-100 text-gray-600',
    rejected:'bg-red-100 text-red-600', cancelled:'bg-orange-100 text-orange-600',
  };

  useEffect(() => {
    if ((sec === 'Loans' || sec === 'Guarantors') && !modalLoansLoaded) {
      setModalLoansLoading(true);
      api.fetchLoans({ employee: emp.id })
        .then(data => {
          setModalLoans(data.map(l => ({ ...l, guarantors: l.guarantors ?? [], repayments: l.repayments ?? [] })));
          setModalLoansLoaded(true);
        })
        .catch(() => {})
        .finally(() => setModalLoansLoading(false));
    }
  }, [sec, emp.id, modalLoansLoaded]);

  async function saveModalLoan() {
    if (!mlf.loan_amount || !mlf.start_date) return;
    try {
      const payload = { ...mlf, employee: emp.id };
      const result = editModalLoan
        ? await api.updateLoan(editModalLoan.id, payload)
        : await api.createLoan(payload);
      const normalised = { ...result, guarantors: result.guarantors ?? [], repayments: result.repayments ?? [] };
      setModalLoans(prev => editModalLoan
        ? prev.map(l => l.id === normalised.id ? normalised : l)
        : [normalised, ...prev]);
      setShowModalLoanForm(false); setEditModalLoan(null);
      setMlf({ loan_type:'Salary Advance', loan_amount:'', interest_rate:'0', start_date:'',
        expected_end_date:'', installment_amount:'', installments_total:'1',
        payment_method:'salary_deduction', purpose:'', notes:'' });
    } catch { /* ignore */ }
  }

  async function deleteModalLoan(id: number) {
    if (!confirm('Delete this loan?')) return;
    await api.deleteLoan(id);
    setModalLoans(prev => prev.filter(l => l.id !== id));
  }

  async function approveModalLoan(id: number) {
    const result = await api.approveLoan(id, {});
    setModalLoans(prev => prev.map(l => l.id === id ? { ...result, guarantors: result.guarantors ?? [], repayments: result.repayments ?? [] } : l));
  }

  async function saveModalGuarantor() {
    if (!modalLoanGId || !mgf.guarantor_name) return;
    try {
      const result = editModalG
        ? await api.updateLoanGuarantor(editModalG.id, mgf)
        : await api.createLoanGuarantor(modalLoanGId, mgf);
      if (editModalG) {
        setModalLoans(prev => prev.map(l => ({ ...l, guarantors: (l.guarantors ?? []).map(g => g.id === result.id ? result : g) })));
      } else {
        setModalLoans(prev => prev.map(l => l.id === modalLoanGId ? { ...l, guarantors: [...(l.guarantors ?? []), result] } : l));
      }
      setShowModalGForm(false); setEditModalG(null);
      setMgf({ guarantor_name:'', national_id_passport:'', phone:'', email:'', home_address:'',
        workplace_job_title:'', monthly_income:'', relationship_to_employee:'',
        secondary_guarantor_name:'', secondary_phone:'', secondary_national_id:'', secondary_address:'', notes:'' });
    } catch { /* ignore */ }
  }

  async function deleteModalGuarantor(id: number) {
    if (!confirm('Remove this guarantor?')) return;
    await api.deleteLoanGuarantor(id);
    setModalLoans(prev => prev.map(l => ({ ...l, guarantors: (l.guarantors ?? []).filter(g => g.id !== id) })));
  }

  // Other employees for supervisor dropdown
  const syncName = (first: string, mid: string, last: string) => {
    const full = [first, mid, last].filter(Boolean).join(' ');
    setF(p => ({ ...p, name: full || p.name }));
  };

  const validate = () => {
    const e: Record<string,string> = {};
    if (!f.name.trim()) e.name = 'Full name is required.';
    if (!f.email.includes('@')) e.email = 'Valid email required.';
    if (!f.employeeId.trim()) e.employeeId = 'Employee ID required.';
    if (f.phone && !f.phone.startsWith('+')) e.phone = 'Phone must start with + (e.g. +251).';
    if (!f.hireDate) e.hireDate = 'Hire date required.';
    if (f.basicSalary && isNaN(Number(f.basicSalary))) e.basicSalary = 'Must be a number.';
    return e;
  };

  const save = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    const dept = departments.find(d => d.id === Number(f.department));
    const pos  = positions.find(p => p.id === Number(f.position));
    onSave({
      employeeId: f.employeeId, firstName: f.firstName, middleName: f.middleName, lastName: f.lastName,
      name: f.name, gender: f.gender as Employee['gender'],
      dob: f.dob, placeOfBirth: f.placeOfBirth, nationality: f.nationality, nationalId: f.nationalId,
      maritalStatus: f.maritalStatus, religion: f.religion, bloodType: f.bloodType,
      disabilityStatus: f.disabilityStatus,
      email: f.email, personalEmail: f.personalEmail, phone: f.phone, phoneAlt: f.phoneAlt,
      workPhoneExt: f.workPhoneExt, address: f.address, subCityZone: f.subCityZone,
      emergencyContactName: f.emergencyContactName, emergencyContactPhone: f.emergencyContactPhone,
      department: Number(f.department), departmentName: dept?.name ?? emp.departmentName,
      position: Number(f.position), positionTitle: pos?.title ?? emp.positionTitle,
      role: f.role, supervisorId: f.supervisorId || null,
      hireDate: f.hireDate, terminationDate: f.terminationDate, probationEndDate: f.probationEndDate,
      confirmationDate: f.confirmationDate, contractType: f.contractType, employmentType: f.employmentType,
      workLocation: f.workLocation, costCenterCode: f.costCenterCode, legalEntity: f.legalEntity,
      status: f.status as Employee['status'],
      basicSalary: f.basicSalary ? Number(f.basicSalary) : 0,
      allowanceTransport: f.allowanceTransport ? Number(f.allowanceTransport) : 0,
      allowanceHousing: f.allowanceHousing ? Number(f.allowanceHousing) : 0,
      payGradeLevel: f.payGradeLevel, salaryCurrency: f.salaryCurrency, paymentMethod: f.paymentMethod,
      overtimePolicy: f.overtimePolicy, taxIdTin: f.taxIdTin, pensionNumber: f.pensionNumber,
      prevPensionNumber: f.prevPensionNumber, incomeTaxExempt: f.incomeTaxExempt,
      bankCode: f.bankCode, bankAccountNumber: f.bankAccountNumber, bankBranchName: f.bankBranchName,
      fingerprintId: f.fingerprintId || null, rfidCard: f.rfidCard || null,
      telegramChatId: f.telegramChatId, isArchived: f.isArchived,
    });
    setSaving(false);
    onClose();
  };

  // Other employees for supervisor dropdown
  const otherEmps = employees.filter(e => e.id !== emp.id);

  // Auto-fill name from parts

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-accent mb-0.5">HR Module</p>
            <h3 className="font-primary text-xl">Edit Employee</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes /></button>
        </div>
        {/* Section tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50 overflow-x-auto shrink-0">
          {EDIT_SECTIONS.map(s => (
            <button key={s} onClick={() => setSec(s)}
              className={`px-4 py-3 text-[10px] font-tertiary uppercase tracking-[1.5px] whitespace-nowrap shrink-0 border-b-2 transition-colors ${sec===s?'border-accent text-accent bg-white':'border-transparent text-gray-400 hover:text-gray-600'}`}>
              {s}
            </button>
          ))}
        </div>
        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* ── PERSONAL ── */}
          {sec === 'Personal' && (<>
            <div className="grid grid-cols-3 gap-3">
              <FR label="First Name"><input value={f.firstName} onChange={e=>{set('firstName',e.target.value);syncName(e.target.value,f.middleName,f.lastName);}} className={iCls} placeholder="First" /></FR>
              <FR label="Middle Name"><input value={f.middleName} onChange={e=>{set('middleName',e.target.value);syncName(f.firstName,e.target.value,f.lastName);}} className={iCls} placeholder="Middle" /></FR>
              <FR label="Last Name"><input value={f.lastName} onChange={e=>{set('lastName',e.target.value);syncName(f.firstName,f.middleName,e.target.value);}} className={iCls} placeholder="Last" /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Employee ID *" error={errors.employeeId}><input value={f.employeeId} onChange={e=>set('employeeId',e.target.value)} className={errors.employeeId?eCls:iCls} /></FR>
              <FR label="Full Display Name *" error={errors.name}><input value={f.name} onChange={e=>set('name',e.target.value)} className={errors.name?eCls:iCls} /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Gender"><select value={f.gender} onChange={e=>set('gender',e.target.value)} className={iCls}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></FR>
              <FR label="Date of Birth"><input type="date" value={f.dob} onChange={e=>set('dob',e.target.value)} className={iCls} max={new Date().toISOString().split('T')[0]} /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Marital Status"><select value={f.maritalStatus} onChange={e=>set('maritalStatus',e.target.value)} className={iCls}><option value="">—</option><option value="single">Single</option><option value="married">Married</option><option value="divorced">Divorced</option><option value="widowed">Widowed</option></select></FR>
              <FR label="Religion"><select value={f.religion} onChange={e=>set('religion',e.target.value)} className={iCls}><option value="">—</option><option value="orthodox">Orthodox</option><option value="muslim">Muslim</option><option value="protestant">Protestant</option><option value="catholic">Catholic</option><option value="other">Other</option></select></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Blood Type"><select value={f.bloodType} onChange={e=>set('bloodType',e.target.value)} className={iCls}><option value="">—</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b=><option key={b} value={b}>{b}</option>)}</select></FR>
              <FR label="National ID Number"><input value={f.nationalId} onChange={e=>set('nationalId',e.target.value)} className={iCls} placeholder="ID number" /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Nationality"><input value={f.nationality} onChange={e=>set('nationality',e.target.value)} className={iCls} placeholder="Ethiopian" /></FR>
              <FR label="Place of Birth"><input value={f.placeOfBirth} onChange={e=>set('placeOfBirth',e.target.value)} className={iCls} placeholder="City, Region" /></FR>
            </div>
            <FR label="Disability Status">
              <label className="flex items-center gap-3 cursor-pointer mt-1">
                <input type="checkbox" checked={f.disabilityStatus} onChange={e=>set('disabilityStatus',e.target.checked)} className="w-4 h-4 accent-accent" />
                <span className="text-sm text-gray-600">Employee has a registered disability</span>
              </label>
            </FR>
          </>)}

          {/* ── CONTACT ── */}
          {sec === 'Contact' && (<>
            <FR label="Work Email *" error={errors.email}><input type="email" value={f.email} onChange={e=>set('email',e.target.value)} className={errors.email?eCls:iCls} /></FR>
            <FR label="Personal Email"><input type="email" value={f.personalEmail} onChange={e=>set('personalEmail',e.target.value)} className={iCls} /></FR>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Mobile Phone *" error={errors.phone}><input value={f.phone} onChange={e=>set('phone',e.target.value)} className={errors.phone?eCls:iCls} placeholder="+251..." /></FR>
              <FR label="Alt. Phone"><input value={f.phoneAlt} onChange={e=>set('phoneAlt',e.target.value)} className={iCls} placeholder="+251..." /></FR>
            </div>
            <FR label="Work Phone Extension"><input value={f.workPhoneExt} onChange={e=>set('workPhoneExt',e.target.value)} className={iCls} placeholder="e.g. 201" /></FR>
            <FR label="Home Address"><textarea value={f.address} onChange={e=>set('address',e.target.value)} className={`${iCls} resize-none`} rows={2} /></FR>
            <FR label="Sub-City / Zone"><input value={f.subCityZone} onChange={e=>set('subCityZone',e.target.value)} className={iCls} placeholder="e.g. Bole, Addis Ababa" /></FR>
            <div className="border-t border-gray-100 pt-4 grid grid-cols-2 gap-4">
              <FR label="Emergency Contact Name"><input value={f.emergencyContactName} onChange={e=>set('emergencyContactName',e.target.value)} className={iCls} /></FR>
              <FR label="Emergency Contact Phone"><input value={f.emergencyContactPhone} onChange={e=>set('emergencyContactPhone',e.target.value)} className={iCls} placeholder="+251..." /></FR>
            </div>
          </>)}

          {/* ── EMPLOYMENT ── */}
          {sec === 'Employment' && (<>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Department *"><select value={f.department} onChange={e=>{const d=Number(e.target.value);set('department',d);const p=positions.find(x=>x.department===d);if(p)set('position',p.id);}} className={iCls}>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></FR>
              <FR label="Position *"><select value={f.position} onChange={e=>set('position',Number(e.target.value))} className={iCls}>{(deptPositions.length?deptPositions:positions).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Role"><select value={f.role} onChange={e=>set('role',e.target.value)} className={iCls}><option value="staff">Staff</option><option value="supervisor">Supervisor</option><option value="manager">Manager</option><option value="hr_officer">HR Officer</option></select></FR>
              <FR label="Supervisor"><select value={f.supervisorId} onChange={e=>set('supervisorId',Number(e.target.value))} className={iCls}><option value={0}>— None —</option>{otherEmps.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Status"><select value={f.status} onChange={e=>set('status',e.target.value)} className={iCls}><option value="active">Active</option><option value="inactive">Inactive</option><option value="on_leave">On Leave</option><option value="probation">Probation</option><option value="terminated">Terminated</option></select></FR>
              <FR label="Contract Type"><select value={f.contractType} onChange={e=>set('contractType',e.target.value)} className={iCls}><option value="">—</option><option value="permanent">Permanent</option><option value="contract">Contract</option><option value="part_time">Part Time</option><option value="internship">Internship</option><option value="probation">Probation</option></select></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Employment Type"><select value={f.employmentType} onChange={e=>set('employmentType',e.target.value)} className={iCls}><option value="full_time">Full Time</option><option value="part_time">Part Time</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option></select></FR>
              <FR label="Work Location"><input value={f.workLocation} onChange={e=>set('workLocation',e.target.value)} className={iCls} placeholder="Head Office" /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Hire Date *" error={errors.hireDate}><input type="date" value={f.hireDate} onChange={e=>set('hireDate',e.target.value)} className={errors.hireDate?eCls:iCls} /></FR>
              <FR label="Probation End Date"><input type="date" value={f.probationEndDate} onChange={e=>set('probationEndDate',e.target.value)} className={iCls} /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Confirmation Date"><input type="date" value={f.confirmationDate} onChange={e=>set('confirmationDate',e.target.value)} className={iCls} /></FR>
              <FR label="Termination Date"><input type="date" value={f.terminationDate} onChange={e=>set('terminationDate',e.target.value)} className={iCls} /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Cost Center Code"><input value={f.costCenterCode} onChange={e=>set('costCenterCode',e.target.value)} className={iCls} /></FR>
              <FR label="Legal Entity"><input value={f.legalEntity} onChange={e=>set('legalEntity',e.target.value)} className={iCls} placeholder="Bloom Addis Hotel" /></FR>
            </div>
          </>)}

          {/* ── PAYROLL ── */}
          {sec === 'Payroll' && (<>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Basic Salary (ETB)" error={errors.basicSalary}><input type="number" value={f.basicSalary} onChange={e=>set('basicSalary',e.target.value)} className={errors.basicSalary?eCls:iCls} placeholder="0" min="0" /></FR>
              <FR label="Pay Grade Level"><input value={f.payGradeLevel} onChange={e=>set('payGradeLevel',e.target.value)} className={iCls} placeholder="e.g. G5" /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Transport Allowance"><input type="number" value={f.allowanceTransport} onChange={e=>set('allowanceTransport',e.target.value)} className={iCls} placeholder="0" min="0" /></FR>
              <FR label="Housing Allowance"><input type="number" value={f.allowanceHousing} onChange={e=>set('allowanceHousing',e.target.value)} className={iCls} placeholder="0" min="0" /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Salary Currency"><select value={f.salaryCurrency} onChange={e=>set('salaryCurrency',e.target.value)} className={iCls}><option value="ETB">ETB</option><option value="USD">USD</option><option value="EUR">EUR</option></select></FR>
              <FR label="Payment Method"><select value={f.paymentMethod} onChange={e=>set('paymentMethod',e.target.value)} className={iCls}><option value="bank_transfer">Bank Transfer</option><option value="cash">Cash</option><option value="mobile_money">Mobile Money</option></select></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Tax ID / TIN"><input value={f.taxIdTin} onChange={e=>set('taxIdTin',e.target.value)} className={iCls} /></FR>
              <FR label="Pension Number"><input value={f.pensionNumber} onChange={e=>set('pensionNumber',e.target.value)} className={iCls} /></FR>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FR label="Previous Pension Number"><input value={f.prevPensionNumber} onChange={e=>set('prevPensionNumber',e.target.value)} className={iCls} /></FR>
              <FR label="Overtime Policy"><input value={f.overtimePolicy} onChange={e=>set('overtimePolicy',e.target.value)} className={iCls} placeholder="e.g. Standard" /></FR>
            </div>
            <FR label="Income Tax Exempt">
              <label className="flex items-center gap-3 cursor-pointer mt-1">
                <input type="checkbox" checked={f.incomeTaxExempt} onChange={e=>set('incomeTaxExempt',e.target.checked)} className="w-4 h-4 accent-accent" />
                <span className="text-sm text-gray-600">This employee is exempt from income tax</span>
              </label>
            </FR>
          </>)}

          {/* ── BANKING ── */}
          {sec === 'Banking' && (<>
            <FR label="Bank Code"><input value={f.bankCode} onChange={e=>set('bankCode',e.target.value)} className={iCls} placeholder="e.g. CBE, Awash" /></FR>
            <FR label="Bank Account Number"><input value={f.bankAccountNumber} onChange={e=>set('bankAccountNumber',e.target.value)} className={iCls} /></FR>
            <FR label="Bank Branch Name"><input value={f.bankBranchName} onChange={e=>set('bankBranchName',e.target.value)} className={iCls} placeholder="e.g. Bole Branch" /></FR>
          </>)}

          {/* ── BIOMETRICS ── */}
          {sec === 'Biometrics' && (<>
            <FR label="Fingerprint Device ID"><input value={f.fingerprintId} onChange={e=>set('fingerprintId',e.target.value)} className={iCls} placeholder="FP001" /></FR>
            <FR label="RFID Card Number"><input value={f.rfidCard} onChange={e=>set('rfidCard',e.target.value)} className={iCls} placeholder="RF001" /></FR>
            <FR label="Telegram Chat ID"><input value={f.telegramChatId} onChange={e=>set('telegramChatId',e.target.value)} className={iCls} placeholder="Chat ID for notifications" /></FR>
            <FR label="Archive Status">
              <label className="flex items-center gap-3 cursor-pointer mt-1">
                <input type="checkbox" checked={f.isArchived} onChange={e=>set('isArchived',e.target.checked)} className="w-4 h-4 accent-accent" />
                <span className="text-sm text-gray-600">Mark this employee as archived</span>
              </label>
            </FR>
          </>)}

          {/* ── LOANS ── */}
          {sec === 'Loans' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">Manage salary advances and financial loans for <b>{emp.name}</b></p>
                <button onClick={() => { setEditModalLoan(null); setShowModalLoanForm(true); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent text-white text-[10px] font-tertiary uppercase tracking-[2px] hover:bg-accent/90 transition-colors">
                  <FaPlus className="text-[9px]" /> New Loan
                </button>
              </div>

              {showModalLoanForm && (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-3">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-blue-600">{editModalLoan ? 'Edit Loan' : 'New Loan'}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {([['Loan Type','loan_type','text','Salary Advance'],['Amount (ETB)','loan_amount','number','0'],['Interest Rate (%)','interest_rate','number','0'],['Start Date','start_date','date',''],['Expected End Date','expected_end_date','date',''],['Monthly Instalment','installment_amount','number','0'],['No. Instalments','installments_total','number','1']] as [string,string,string,string][]).map(([lbl,key,type,ph]) => (
                      <div key={key}>
                        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{lbl}</label>
                        <input type={type} value={(mlf as Record<string,string>)[key]} onChange={setML(key)} placeholder={ph} className={iCls} />
                      </div>
                    ))}
                    <div>
                      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Payment Method</label>
                      <select value={mlf.payment_method} onChange={setML('payment_method')} className={iCls}>
                        <option value="salary_deduction">Salary Deduction</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="cash">Cash</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Purpose</label>
                    <textarea value={mlf.purpose} onChange={setML('purpose')} rows={2} className={`${iCls} resize-none`} />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { setShowModalLoanForm(false); setEditModalLoan(null); }} className="px-3 py-2 rounded-xl text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
                    <button onClick={saveModalLoan} className="px-4 py-2 rounded-xl text-[10px] font-tertiary uppercase tracking-[2px] bg-accent text-white hover:bg-accent/90 transition-colors">{editModalLoan ? 'Update' : 'Create'}</button>
                  </div>
                </div>
              )}

              {modalLoansLoading
                ? <div className="flex justify-center py-8"><div className="flex gap-1.5">{[0,1,2].map(i=><span key={i} className="w-2 h-2 rounded-full bg-accent/60 animate-bounce" style={{animationDelay:`${i*0.15}s`}}/>)}</div></div>
                : modalLoans.length === 0
                ? <div className="text-center py-10 text-gray-300"><FaMoneyBillWave className="text-3xl mx-auto mb-2 opacity-30" /><p className="text-sm">No loans yet</p></div>
                : <div className="space-y-3">
                    {modalLoans.map(loan => (
                      <div key={loan.id} className="border border-gray-200 rounded-2xl p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${MLSC[loan.status]}`}>{loan.status}</span>
                            <p className="font-primary text-base mt-1 text-gray-800">ETB {fmtM(loan.loan_amount)}</p>
                            <p className="text-xs text-gray-400">{loan.loan_type} · {loan.start_date}</p>
                          </div>
                          <div className="flex gap-1.5">
                            {loan.status === 'pending' && (
                              <button onClick={() => approveModalLoan(loan.id)} title="Approve"
                                className="w-7 h-7 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500 hover:bg-emerald-100 transition-colors">
                                <FaCheck className="text-[9px]" />
                              </button>
                            )}
                            <button onClick={() => { setEditModalLoan(loan); setMlf({ loan_type:loan.loan_type, loan_amount:loan.loan_amount, interest_rate:loan.interest_rate, start_date:loan.start_date, expected_end_date:loan.expected_end_date??'', installment_amount:loan.installment_amount, installments_total:String(loan.installments_total), payment_method:loan.payment_method, purpose:loan.purpose, notes:loan.notes }); setShowModalLoanForm(true); }}
                              className="w-7 h-7 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-colors">
                              <FaEdit className="text-[9px]" />
                            </button>
                            <button onClick={() => deleteModalLoan(loan.id)}
                              className="w-7 h-7 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                              <FaTrash className="text-[9px]" />
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mb-2">
                          <div className="h-full bg-emerald-400 rounded-full transition-all"
                            style={{ width: Number(loan.loan_amount)>0 ? `${Math.min(100,Math.round(Number(loan.total_repaid)/Number(loan.loan_amount)*100))}%` : '0%' }} />
                        </div>
                        <div className="flex justify-between text-[10px] text-gray-400">
                          <span>Repaid: ETB {fmtM(loan.total_repaid)}</span>
                          <span>Balance: ETB {fmtM(loan.remaining_balance)}</span>
                        </div>
                        <div className="mt-2 pt-2 border-t border-dashed border-gray-100 flex items-center justify-between">
                          <span className="text-[10px] text-gray-400">{(loan.guarantors ?? []).length} guarantor{(loan.guarantors ?? []).length !== 1 ? 's' : ''}</span>
                          <button onClick={() => { setModalLoanGId(loan.id); setEditModalG(null); setMgf({ guarantor_name:'', national_id_passport:'', phone:'', email:'', home_address:'', workplace_job_title:'', monthly_income:'', relationship_to_employee:'', secondary_guarantor_name:'', secondary_phone:'', secondary_national_id:'', secondary_address:'', notes:'' }); setShowModalGForm(true); setSec('Guarantors'); }}
                            className="text-[10px] text-accent hover:text-accent/70 font-tertiary uppercase tracking-[1.5px] flex items-center gap-1 transition-colors">
                            <FaPlus className="text-[8px]" /> Add Guarantor
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
              }
            </div>
          )}

          {/* ── GUARANTORS ── */}
          {sec === 'Guarantors' && (
            <div className="space-y-4">
              <p className="text-xs text-gray-400">Legal guarantors for <b>{emp.name}</b> — loans &amp; warranty</p>

              {showModalGForm && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-amber-600">{editModalG ? 'Edit Guarantor' : 'Add Guarantor'}</p>
                  <p className="text-[10px] text-amber-500 font-tertiary uppercase tracking-[1.5px]">Primary Guarantor</p>
                  <div className="grid grid-cols-2 gap-3">
                    {([['Full Name *','guarantor_name','text','Legal name'],['National ID / Passport','national_id_passport','text',''],['Phone','phone','tel','+251…'],['Email','email','email',''],['Relationship','relationship_to_employee','text','e.g. Father'],['Workplace / Job','workplace_job_title','text',''],['Monthly Income','monthly_income','number','0']] as [string,string,string,string][]).map(([lbl,key,type,ph]) => (
                      <div key={key}>
                        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{lbl}</label>
                        <input type={type} value={(mgf as Record<string,string>)[key]} onChange={setMG(key)} placeholder={ph} className={iCls} />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Home Address</label>
                    <textarea value={mgf.home_address} onChange={setMG('home_address')} rows={2} className={`${iCls} resize-none`} />
                  </div>
                  <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1.5px]">Secondary / Backup</p>
                  <div className="grid grid-cols-2 gap-3">
                    {([['Backup Name','secondary_guarantor_name',''],['Backup Phone','secondary_phone',''],['Backup ID','secondary_national_id','']] as [string,string,string][]).map(([lbl,key,ph]) => (
                      <div key={key}>
                        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{lbl}</label>
                        <input type="text" value={(mgf as Record<string,string>)[key]} onChange={setMG(key)} placeholder={ph} className={iCls} />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { setShowModalGForm(false); setEditModalG(null); }} className="px-3 py-2 rounded-xl text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
                    <button onClick={saveModalGuarantor} className="px-4 py-2 rounded-xl text-[10px] font-tertiary uppercase tracking-[2px] bg-amber-500 text-white hover:bg-amber-600 transition-colors">{editModalG ? 'Update' : 'Add'}</button>
                  </div>
                </div>
              )}

              {modalLoansLoading
                ? <div className="flex justify-center py-8"><div className="flex gap-1.5">{[0,1,2].map(i=><span key={i} className="w-2 h-2 rounded-full bg-accent/60 animate-bounce" style={{animationDelay:`${i*0.15}s`}}/>)}</div></div>
                : modalLoans.length === 0
                ? <div className="text-center py-10 text-gray-300"><FaHandshake className="text-3xl mx-auto mb-2 opacity-30" /><p className="text-sm">No loans — create one first in the Loans tab</p></div>
                : <div className="space-y-5">
                    {modalLoans.map(loan => (
                      <div key={loan.id}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${MLSC[loan.status]}`}>{loan.status}</span>
                          <span className="text-xs font-medium text-gray-600">{loan.loan_type} — ETB {fmtM(loan.loan_amount)}</span>
                          <button onClick={() => { setModalLoanGId(loan.id); setEditModalG(null); setMgf({ guarantor_name:'', national_id_passport:'', phone:'', email:'', home_address:'', workplace_job_title:'', monthly_income:'', relationship_to_employee:'', secondary_guarantor_name:'', secondary_phone:'', secondary_national_id:'', secondary_address:'', notes:'' }); setShowModalGForm(true); }}
                            className="ml-auto text-[10px] text-accent font-tertiary uppercase tracking-[1.5px] flex items-center gap-1 hover:text-accent/70 transition-colors">
                            <FaPlus className="text-[8px]" /> Add
                          </button>
                        </div>
                        {(loan.guarantors ?? []).length === 0
                          ? <p className="text-xs text-gray-300 italic pl-2">No guarantors for this loan.</p>
                          : <div className="space-y-2 pl-2">
                              {(loan.guarantors ?? []).map(g => (
                                <div key={g.id} className="border border-gray-200 rounded-xl p-3 bg-white">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="font-semibold text-sm text-gray-800">{g.guarantor_name}</p>
                                      <p className="text-[10px] text-gray-400">{g.relationship_to_employee || 'Guarantor'}</p>
                                    </div>
                                    <div className="flex gap-1.5">
                                      <button onClick={() => { setEditModalG(g); setModalLoanGId(loan.id); setMgf({ guarantor_name:g.guarantor_name, national_id_passport:g.national_id_passport, phone:g.phone, email:g.email, home_address:g.home_address, workplace_job_title:g.workplace_job_title, monthly_income:g.monthly_income??'', relationship_to_employee:g.relationship_to_employee, secondary_guarantor_name:g.secondary_guarantor_name, secondary_phone:g.secondary_phone, secondary_national_id:g.secondary_national_id, secondary_address:g.secondary_address, notes:g.notes }); setShowModalGForm(true); }}
                                        className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-colors">
                                        <FaEdit className="text-[8px]" />
                                      </button>
                                      <button onClick={() => deleteModalGuarantor(g.id)}
                                        className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                                        <FaTrash className="text-[8px]" />
                                      </button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1 mt-2 text-[10px] text-gray-400">
                                    {g.national_id_passport && <span><b>ID:</b> {g.national_id_passport}</span>}
                                    {g.phone && <span><b>Phone:</b> {g.phone}</span>}
                                    {g.workplace_job_title && <span><b>Job:</b> {g.workplace_job_title}</span>}
                                    {g.monthly_income && <span><b>Income:</b> ETB {fmtM(g.monthly_income)}</span>}
                                  </div>
                                  {g.secondary_guarantor_name && (
                                    <p className="mt-1.5 text-[10px] text-gray-400 border-t border-dashed border-gray-100 pt-1.5">
                                      <FaHandshake className="inline mr-1 text-gray-300" />
                                      <b>Backup:</b> {g.secondary_guarantor_name}{g.secondary_phone && ` · ${g.secondary_phone}`}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                        }
                      </div>
                    ))}
                  </div>
              }
            </div>
          )}

        </div>
        {/* Footer — hidden on Loans/Guarantors tabs (no employee fields to save) */}
        {sec !== 'Loans' && sec !== 'Guarantors' && (
        <div className="shrink-0 px-6 py-4 border-t border-gray-100 bg-white flex items-center justify-between gap-3">
          {Object.values(errors).some(Boolean) && <p className="text-xs text-red-500">Fix errors above.</p>}
          <div className="flex gap-3 ml-auto">
            <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition">Cancel</button>
            <button onClick={save} disabled={saving} className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl hover:bg-accent-hover transition disabled:opacity-50">
              {saving ? <FaSpinner className="animate-spin" /> : <FaSave />} Save Changes
            </button>
          </div>
        </div>
        )}
        {(sec === 'Loans' || sec === 'Guarantors') && (
        <div className="shrink-0 px-6 py-4 border-t border-gray-100 bg-white flex justify-end">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition">Close</button>
        </div>
        )}
      </div>
    </div>
  );
}

// ── Attendance Profile sub-component ─────────────────────────────────────────
function AttendanceProfile({ emp }: { emp: Employee }) {
  const { attendance, assignments, shifts, editAttendance, loadAttendance } = useHR();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [loadingMonth, setLoadingMonth] = useState(false);

  // helpers (same as HRAttendance)
  const toMinutes = (t: string | null | undefined) => {
    if (!t) return null;
    const [h, m] = t.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  };
  const shiftHours = (s: string, e: string, brk = 0) => {
    const sm = toMinutes(s); const em = toMinutes(e);
    if (sm === null || em === null) return 0;
    const raw = em < sm ? em + 1440 - sm : em - sm;
    return Math.round(Math.max(0, raw - brk) / 60 * 100) / 100;
  };
  const calcHrs = (status: string, shift: any, ci: string | null, co: string | null) => {
    if (status === 'absent' || status === 'on_leave') return 0;
    if (shift) {
      const full = shiftHours(shift.startTime, shift.endTime, shift.breakMinutes ?? 0);
      return status === 'half_day' ? Math.round(full / 2 * 100) / 100 : full;
    }
    if (!ci || !co) return 0;
    const ci2 = toMinutes(ci)!; const co2 = toMinutes(co)!;
    const diff = co2 < ci2 ? co2 + 1440 - ci2 : co2 - ci2;
    return status === 'half_day' ? Math.round(diff / 60 / 2 * 100) / 100 : Math.round(diff / 60 * 100) / 100;
  };

  const [profYear, profMonthNum] = month.split('-').map(Number);
  const daysInMonth = new Date(profYear, profMonthNum, 0).getDate();
  const monthLabel = new Date(profYear, profMonthNum - 1, 1)
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Build shift map for this employee/month
  const shiftMap = useMemo(() => {
    const map = new Map<string, { shiftName: string; startTime: string; endTime: string; color: string; breakMinutes: number }>();
    assignments.forEach(a => {
      if (a.employeeId !== emp.id) return;
      if (!a.date.startsWith(month)) return;
      const s = shifts.find(s => s.id === a.shiftId);
      if (s) map.set(a.date, { shiftName: s.name, startTime: s.startTime, endTime: s.endTime, color: s.color, breakMinutes: s.breakMinutes ?? 0 });
    });
    return map;
  }, [assignments, shifts, emp.id, month]);

  const recs = useMemo(() =>
    attendance.filter(a => a.employeeId === emp.id && a.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date)),
    [attendance, emp.id, month]
  );

  // Stats
  const stats = useMemo(() => {
    const present  = recs.filter(r => r.status === 'present').length;
    const late     = recs.filter(r => r.status === 'late').length;
    const absent   = recs.filter(r => r.status === 'absent').length;
    const halfDay  = recs.filter(r => r.status === 'half_day').length;
    const onLeave  = recs.filter(r => r.status === 'on_leave').length;
    const lateMin  = recs.reduce((s, r) => s + (r.lateMinutes || 0), 0);
    const overtime = recs.reduce((s, r) => s + (r.overtime || 0), 0);
    let workedHrs  = 0;
    let schedHrs   = 0;
    recs.forEach(r => {
      const sh = shiftMap.get(r.date);
      workedHrs += calcHrs(r.status, sh, r.checkIn, r.checkOut);
    });
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${month}-${String(d).padStart(2,'0')}`;
      const sh = shiftMap.get(ds);
      if (sh) schedHrs += shiftHours(sh.startTime, sh.endTime, sh.breakMinutes);
    }
    const total = present + late + absent + halfDay + onLeave;
    const rate = total > 0 ? (present + late + halfDay) / total : 0;
    return { present, late, absent, halfDay, onLeave, lateMin, overtime, workedHrs, schedHrs, rate };
  }, [recs, shiftMap, month, daysInMonth]);

  // Day strip for sparkline
  const dayStrip = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => {
    const ds = `${month}-${String(i + 1).padStart(2,'0')}`;
    return recs.find(r => r.date === ds)?.status ?? 'none';
  }), [recs, month, daysInMonth]);

  const DOT: Record<string, string> = {
    present: 'bg-emerald-400', late: 'bg-orange-400',
    absent: 'bg-red-400', half_day: 'bg-yellow-400',
    on_leave: 'bg-purple-400', none: 'bg-gray-100',
  };
  const STATUS_COLOR: Record<string, string> = {
    present: 'bg-emerald-100 text-emerald-700', late: 'bg-orange-100 text-orange-700',
    absent: 'bg-red-100 text-red-600', on_leave: 'bg-purple-100 text-purple-700',
    half_day: 'bg-yellow-100 text-yellow-700',
  };

  const changeMonth = async (dir: number) => {
    const d = new Date(profYear, profMonthNum - 1 + dir, 1);
    const m = d.toISOString().slice(0, 7);
    setMonth(m);
    setLoadingMonth(true);
    await loadAttendance({ month: m });
    setLoadingMonth(false);
  };

  return (
    <div className="space-y-5">
      {/* Month nav */}
      <div className="flex items-center justify-between">
        <button onClick={() => changeMonth(-1)}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors">
          <FaChevronLeft className="text-xs" />
        </button>
        <div className="text-center">
          <p className="font-primary text-lg text-gray-900">{monthLabel}</p>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Attendance Profile</p>
        </div>
        <button onClick={() => changeMonth(1)}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors">
          <FaChevronRight className="text-xs" />
        </button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {[
          { label:'Present',     v: stats.present,                       c:'text-emerald-600', bg:'bg-emerald-50' },
          { label:'Late',        v: stats.late,                          c:'text-orange-500',  bg:'bg-orange-50'  },
          { label:'Absent',      v: stats.absent,                        c:'text-red-600',     bg:'bg-red-50'     },
          { label:'Half Day',    v: stats.halfDay,                       c:'text-yellow-600',  bg:'bg-yellow-50'  },
          { label:'On Leave',    v: stats.onLeave,                       c:'text-purple-600',  bg:'bg-purple-50'  },
          { label:'Late Mins',   v: `${stats.lateMin}m`,                 c:'text-orange-500',  bg:'bg-orange-50'  },
          { label:'Overtime',    v: `${stats.overtime.toFixed(1)}h`,     c:'text-emerald-600', bg:'bg-emerald-50' },
          { label:'Worked',      v: `${stats.workedHrs.toFixed(1)}h`,    c:'text-accent',      bg:'bg-accent/10'  },
        ].map(k => (
          <div key={k.label} className={`${k.bg} rounded-xl px-3 py-2.5 text-center`}>
            <p className={`font-primary text-xl ${k.c}`}>{k.v}</p>
            <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-500 mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Attendance rate bar */}
      <div className="bg-gray-50 rounded-xl border border-gray-100 px-4 py-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500">Attendance Rate</span>
          <span className={`text-sm font-bold ${stats.rate >= 0.9 ? 'text-emerald-600' : stats.rate >= 0.7 ? 'text-amber-500' : 'text-red-500'}`}>
            {Math.round(stats.rate * 100)}%
          </span>
        </div>
        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-700
            ${stats.rate >= 0.9 ? 'bg-emerald-500' : stats.rate >= 0.7 ? 'bg-amber-400' : 'bg-red-500'}`}
            style={{ width: `${Math.round(stats.rate * 100)}%` }} />
        </div>
        {stats.schedHrs > 0 && (
          <p className="text-[10px] text-gray-400 mt-1">
            Scheduled: <b>{stats.schedHrs.toFixed(1)}h</b> · Worked: <b>{stats.workedHrs.toFixed(1)}h</b>
            {stats.schedHrs > 0 && <> · Fulfilment: <b>{Math.round(stats.workedHrs / stats.schedHrs * 100)}%</b></>}
          </p>
        )}
      </div>

      {/* Day-by-day sparkline */}
      <div>
        <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Daily Strip — {monthLabel}</p>
        <div className="flex gap-[3px]">
          {dayStrip.map((status, i) => {
            const dow = new Date(profYear, profMonthNum - 1, i + 1).getDay();
            const isWE = dow === 0 || dow === 6;
            return (
              <div key={i} title={`${i + 1} ${monthLabel}: ${status.replace('_',' ')}`}
                className={`flex-1 h-6 rounded-sm ${DOT[status] ?? 'bg-gray-100'} ${isWE ? 'opacity-50' : ''}`} />
            );
          })}
        </div>
        <div className="flex justify-between text-[8px] text-gray-300 mt-0.5 font-tertiary">
          <span>1</span>
          <span>{Math.ceil(daysInMonth / 2)}</span>
          <span>{daysInMonth}</span>
        </div>
      </div>

      {/* Daily records list */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-50 flex items-center justify-between bg-gray-50/60">
          <p className="text-xs font-medium text-gray-600 flex items-center gap-1.5">
            <FaCalendarAlt className="text-accent text-[10px]" />
            Daily Records
          </p>
          {loadingMonth && <FaSpinner className="text-accent text-xs animate-spin" />}
          <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">{recs.length} records</span>
        </div>
        {recs.length === 0 ? (
          <div className="py-10 text-center text-gray-300">
            <FaCalendarAlt className="text-3xl mx-auto mb-2 opacity-30" />
            <p className="text-sm">No records for {monthLabel}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
            {recs.map(r => {
              const shift = shiftMap.get(r.date);
              const dLabel = new Date(r.date + 'T12:00:00').toLocaleDateString('en-US', { weekday:'short', day:'numeric', month:'short' });
              return (
                <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors">
                  <p className="text-xs text-gray-600 w-28 shrink-0 font-medium">{dLabel}</p>
                  {shift && (
                    <span className={`text-[9px] text-white font-tertiary px-2 py-0.5 rounded-full ${shift.color} shrink-0`}>
                      {shift.shiftName}
                    </span>
                  )}
                  <span className={`text-[9px] font-tertiary uppercase px-2 py-0.5 rounded-full ${STATUS_COLOR[r.status] ?? 'bg-gray-100 text-gray-500'} shrink-0`}>
                    {r.status.replace('_', ' ')}
                  </span>
                  <p className="text-xs text-gray-400 ml-auto shrink-0 flex items-center gap-2">
                    <span>{r.checkIn ? r.checkIn.slice(0,5) : '--:--'} → {r.checkOut ? r.checkOut.slice(0,5) : '--:--'}</span>
                    {r.workingHours > 0 && <span className="text-accent font-medium">{r.workingHours.toFixed(1)}h</span>}
                    {r.lateMinutes > 0 && <span className="text-red-500">+{r.lateMinutes}m late</span>}
                    {r.overtime > 0 && <span className="text-emerald-600 flex items-center gap-0.5"><FaBolt className="text-[9px]" />{r.overtime.toFixed(1)}h OT</span>}
                  </p>
                  {/* Half-day quick toggle */}
                  {(r.status === 'present' || r.status === 'late') && (
                    <button title="Mark as half-day"
                      onClick={() => {
                        const sh = shiftMap.get(r.date);
                        const hrs = calcHrs('half_day', sh, r.checkIn, r.checkOut);
                        editAttendance(r.id, { status: 'half_day', workingHours: hrs });
                      }}
                      className="text-[9px] font-tertiary uppercase px-2 py-0.5 border border-yellow-300 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors shrink-0 flex items-center gap-1">
                      <FaAdjust className="text-[8px]" /> ½
                    </button>
                  )}
                  {r.status === 'half_day' && (
                    <button title="Restore to full day"
                      onClick={() => {
                        const sh = shiftMap.get(r.date);
                        const hrs = calcHrs('present', sh, r.checkIn, r.checkOut);
                        editAttendance(r.id, { status: 'present', workingHours: hrs });
                      }}
                      className="text-[9px] font-tertiary uppercase px-2 py-0.5 border border-emerald-300 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors shrink-0 flex items-center gap-1">
                      <FaCheck className="text-[8px]" /> full
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[10px] text-gray-400 font-tertiary">
        {[
          { c:'bg-emerald-400', l:'Present' }, { c:'bg-orange-400', l:'Late' },
          { c:'bg-red-400',     l:'Absent'  }, { c:'bg-yellow-400', l:'Half Day' },
          { c:'bg-purple-400',  l:'On Leave'}, { c:'bg-gray-100 border border-gray-200', l:'No record' },
        ].map(s => (
          <span key={s.l} className="flex items-center gap-1.5">
            <span className={`w-3 h-3 rounded-sm ${s.c} inline-block`} />{s.l}
          </span>
        ))}
        <span className="ml-auto">½ button toggles half-shift for that day</span>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function HREmployeeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { employees, updateEmployee, addDocument, deleteDocument } = useHR();
  const [activeTab, setActiveTab] = useState<Tab>('Basic Info');
  const [showEdit, setShowEdit] = useState(false);
  const [editKey,  setEditKey]  = useState(0);  // force EditModal remount with fresh emp data
  const [savedFlash, setSavedFlash] = useState(false);
  const [sideSearch, setSideSearch] = useState('');

  // Doc upload state
  const photoRef   = useRef<HTMLInputElement>(null);
  const fileRef    = useRef<HTMLInputElement>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [docType,   setDocType]   = useState<EmployeeDocument['type']>('other');
  const [docName,   setDocName]   = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver,  setDragOver]  = useState(false);
  const [uploadErr, setUploadErr] = useState<string|null>(null);
  const [deleting,  setDeleting]  = useState<number|null>(null);
  const [preview,   setPreview]   = useState<EmployeeDocument|null>(null);

  const emp = employees.find(e => e.id === Number(id));

  // ── Loans & Guarantors state ──────────────────────────────────────────────
  const [empLoans, setEmpLoans]           = useState<ApiEmployeeLoan[]>([]);
  const [empGuarantors, setEmpGuarantors] = useState<ApiLoanGuarantor[]>([]);
  const [loansLoading, setLoansLoading]   = useState(false);
  const [showLoanForm, setShowLoanForm]   = useState(false);
  const [showGForm, setShowGForm]         = useState(false);
  const [editLoan, setEditLoan]           = useState<ApiEmployeeLoan | null>(null);
  const [editG, setEditG]                 = useState<ApiLoanGuarantor | null>(null);
  const [loanFormGId, setLoanFormGId]     = useState<number | null>(null); // loan id for adding guarantor

  // Loan quick-add form
  const [lf, setLf] = useState({ loan_type:'Salary Advance', loan_amount:'', interest_rate:'0',
    start_date:'', expected_end_date:'', installment_amount:'', installments_total:'1',
    payment_method:'salary_deduction' as LoanPaymentMethod, purpose:'', notes:'' });
  // Guarantor quick-add form
  const [gf, setGf] = useState({ guarantor_name:'', national_id_passport:'', phone:'',
    email:'', home_address:'', workplace_job_title:'', monthly_income:'',
    relationship_to_employee:'', secondary_guarantor_name:'', secondary_phone:'',
    secondary_national_id:'', secondary_address:'', notes:'' });

  const setL = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setLf(p => ({ ...p, [k]: e.target.value }));
  const setG = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setGf(p => ({ ...p, [k]: e.target.value }));

  const fmt = (n: string | number) =>
    Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const LOAN_STATUS_COLORS: Record<LoanStatus, string> = {
    pending:   'bg-yellow-100 text-yellow-700',
    approved:  'bg-blue-100 text-blue-700',
    active:    'bg-emerald-100 text-emerald-700',
    settled:   'bg-gray-100 text-gray-600',
    rejected:  'bg-red-100 text-red-600',
    cancelled: 'bg-orange-100 text-orange-600',
  };

  // Load loans + guarantors when switching to those tabs
  useEffect(() => {
    if (!emp) return;
    if (activeTab === 'Loans' || activeTab === 'Guarantors') {
      setLoansLoading(true);
      api.fetchLoans({ employee: emp.id })
        .then(data => {
          // Normalise — list endpoint may not include nested arrays
          const normalised = data.map(l => ({
            ...l,
            guarantors: l.guarantors ?? [],
            repayments: l.repayments ?? [],
          }));
          setEmpLoans(normalised);
          setEmpGuarantors(normalised.flatMap(l => l.guarantors));
        })
        .catch(() => {})
        .finally(() => setLoansLoading(false));
    }
  }, [activeTab, emp]);

  async function saveLoan() {
    if (!emp || !lf.loan_amount || !lf.start_date) return;
    try {
      const payload = { ...lf, employee: emp.id };
      const result = editLoan
        ? await api.updateLoan(editLoan.id, payload)
        : await api.createLoan(payload);
      setEmpLoans(prev => editLoan
        ? prev.map(l => l.id === result.id ? result : l)
        : [result, ...prev]);
      setShowLoanForm(false);
      setEditLoan(null);
      setLf({ loan_type:'Salary Advance', loan_amount:'', interest_rate:'0',
        start_date:'', expected_end_date:'', installment_amount:'', installments_total:'1',
        payment_method:'salary_deduction', purpose:'', notes:'' });
    } catch { /* toast error if needed */ }
  }

  async function deleteLoanLocal(id: number) {
    if (!confirm('Delete this loan?')) return;
    await api.deleteLoan(id);
    setEmpLoans(prev => prev.filter(l => l.id !== id));
  }

  async function approveLoanLocal(id: number) {
    const result = await api.approveLoan(id, {});
    setEmpLoans(prev => prev.map(l => l.id === id ? result : l));
  }

  async function saveGuarantor() {
    if (!loanFormGId || !gf.guarantor_name) return;
    try {
      const result = editG
        ? await api.updateLoanGuarantor(editG.id, gf)
        : await api.createLoanGuarantor(loanFormGId, gf);
      if (editG) {
        setEmpGuarantors(prev => prev.map(g => g.id === result.id ? result : g));
        setEmpLoans(prev => prev.map(l => ({
          ...l,
          guarantors: (l.guarantors ?? []).map(g => g.id === result.id ? result : g),
        })));
      } else {
        setEmpGuarantors(prev => [result, ...prev]);
        setEmpLoans(prev => prev.map(l => l.id === loanFormGId
          ? { ...l, guarantors: [...(l.guarantors ?? []), result] }
          : l));
      }
      setShowGForm(false);
      setEditG(null);
      setLoanFormGId(null);
      setGf({ guarantor_name:'', national_id_passport:'', phone:'', email:'', home_address:'',
        workplace_job_title:'', monthly_income:'', relationship_to_employee:'',
        secondary_guarantor_name:'', secondary_phone:'', secondary_national_id:'',
        secondary_address:'', notes:'' });
    } catch { /* error */ }
  }

  async function deleteGuarantorLocal(id: number) {
    if (!confirm('Remove this guarantor?')) return;
    await api.deleteLoanGuarantor(id);
    setEmpGuarantors(prev => prev.filter(g => g.id !== id));
    setEmpLoans(prev => prev.map(l => ({ ...l, guarantors: (l.guarantors ?? []).filter(g => g.id !== id) })));
  }

  const handlePhoto = async (file: File) => {
    if (!emp || !file.type.startsWith('image/')) return;
    setPhotoUploading(true);
    // Show blob preview immediately
    const blobUrl = URL.createObjectURL(file);
    updateEmployee(emp.id, { photo: blobUrl });
    const fd = new FormData(); fd.append('photo', file);
    try {
      const updated = await import('../../api').then(api => api.updateHREmployee(emp.id, fd));
      // Replace blob URL with the real server URL from the response
      if (updated.photo_url) {
        updateEmployee(emp.id, { photo: updated.photo_url });
      }
    } catch { /* keep blob URL for this session */ }
    setPhotoUploading(false);
  };

  const handleFile = useCallback(async (file: File) => {
    if (!emp) return;
    if (file.size > 20 * 1024 * 1024) { setUploadErr(`Too large (max 20 MB): ${formatFileSize(file.size)}`); return; }
    setUploadErr(null); setUploading(true); setUploadPct(0);
    const iv = setInterval(() => setUploadPct(p => Math.min(p + 15, 85)), 200);
    const name = docName.trim() || file.name.replace(/\.[^/.]+$/, '');
    try {
      await new Promise<void>(r => { addDocument(emp.id, file, docType, name); setTimeout(r, 1200); });
      setUploadPct(100); setDocName('');
      if (fileRef.current) fileRef.current.value = '';
    } catch { setUploadErr('Upload failed.'); }
    finally { clearInterval(iv); setTimeout(() => { setUploading(false); setUploadPct(0); }, 600); }
  }, [emp, docType, docName, addDocument]);

  const handleDelete = async (docId: number) => {
    if (!emp || !confirm('Delete this document?')) return;
    setDeleting(docId);
    try { deleteDocument(emp.id, docId); } finally { setTimeout(() => setDeleting(null), 500); }
  };

  if (!emp) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <FaUser className="text-gray-200 text-6xl" />
      <p className="text-gray-400 text-lg font-primary">Employee not found</p>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-accent hover:underline font-tertiary uppercase tracking-[2px]">
        <FaArrowLeft className="text-xs" /> Back to list
      </button>
    </div>
  );

  const DOC_ORDER: EmployeeDocument['type'][] = ['contract','id','cv','certificate','other'];
  const docsByType = emp.documents.reduce((acc, d) => {
    (acc[d.type] = acc[d.type] || []).push(d); return acc;
  }, {} as Record<string, EmployeeDocument[]>);

  const contractDoc  = emp.documents.find(d => d.type === 'contract');
  const yearsService = emp.hireDate ? Math.floor((Date.now() - new Date(emp.hireDate).getTime()) / (365.25 * 86400000)) : null;
  const age          = emp.dob     ? Math.floor((Date.now() - new Date(emp.dob).getTime())      / (365.25 * 86400000)) : null;

  // Sidebar info rows — searchable
  const sideRows = [
    { icon: FaHashtag,      label: 'Employee ID',     value: emp.employeeId },
    { icon: FaEnvelope,     label: 'Work Email',       value: emp.email },
    { icon: FaEnvelope,     label: 'Personal Email',   value: emp.personalEmail },
    { icon: FaPhone,        label: 'Mobile',           value: emp.phone },
    { icon: FaPhoneAlt,     label: 'Alt. Phone',       value: emp.phoneAlt },
    { icon: FaNetworkWired, label: 'Work Ext.',        value: emp.workPhoneExt },
    { icon: FaBirthdayCake, label: 'Date of Birth',    value: emp.dob },
    { icon: FaCalendarAlt,  label: 'Hire Date',        value: emp.hireDate },
    { icon: FaBuilding,     label: 'Department',       value: emp.departmentName },
    { icon: FaBriefcase,    label: 'Position',         value: emp.positionTitle },
    { icon: FaUserTie,      label: 'Supervisor',       value: emp.supervisorName },
    { icon: FaGlobe,        label: 'Nationality',      value: emp.nationality },
    { icon: FaHome,         label: 'Address',          value: emp.address },
    { icon: FaMapPin,       label: 'Sub-City/Zone',    value: emp.subCityZone },
    { icon: FaFingerprint,  label: 'Fingerprint',      value: emp.fingerprintId },
    { icon: FaCreditCard,   label: 'RFID Card',        value: emp.rfidCard },
    { icon: FaFileContract, label: 'Contract',         value: contractDoc ? 'On file' : 'None' },
    { icon: FaRing,         label: 'Marital Status',   value: emp.maritalStatus },
    { icon: FaTint,         label: 'Blood Type',       value: emp.bloodType },
    { icon: FaIdCard,       label: 'National ID',      value: emp.nationalId },
    { icon: FaFlag,         label: 'Place of Birth',   value: emp.placeOfBirth },
    { icon: FaLandmark,     label: 'Legal Entity',     value: emp.legalEntity },
    { icon: FaOffice,       label: 'Work Location',    value: emp.workLocation },
  ].filter(r => !sideSearch || r.label.toLowerCase().includes(sideSearch.toLowerCase()) || (r.value||'').toLowerCase().includes(sideSearch.toLowerCase()));

  return (
    <div className="flex flex-col -m-6 lg:-m-8 min-h-full">
      {/* Top bar */}
      <div className="shrink-0 px-6 lg:px-8 py-4 bg-white border-b border-gray-100 flex items-center justify-between">
        <div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
          <h1 className="font-primary text-2xl text-gray-900">{emp.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => { setEditKey(k => k + 1); setShowEdit(true); }}
            className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors shadow-sm">
            <FaEdit className="text-xs" /> Edit Employee
          </button>
          <button onClick={() => navigate(`/admin/hr-id-cards?id=${emp.id}`)}
            className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] border border-gray-200 px-4 py-2.5 rounded-xl text-gray-500 hover:border-accent hover:text-accent transition-colors">
            <FaIdCard className="text-xs" /> ID Card
          </button>
          <button onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-accent font-tertiary uppercase tracking-[2px] px-4 py-2 rounded-xl border border-gray-200 hover:border-accent transition-colors">
            <FaArrowLeft className="text-xs" /> Back
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 lg:p-8 bg-gray-50">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar ── */}
          <div className="w-full lg:w-72 shrink-0 space-y-4">
            {/* Profile card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex flex-col items-center pt-7 pb-5 px-5 border-b border-gray-100">
                <div className="relative mb-4 group cursor-pointer" onClick={() => !photoUploading && photoRef.current?.click()}>
                  <div className="w-28 h-28 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg ring-2 ring-accent/20">
                    {emp.photo ? <img src={emp.photo} alt={emp.name} className="w-full h-full object-cover" /> : <FaUser className="text-accent text-5xl" />}
                  </div>
                  <div className="absolute inset-0 rounded-full bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    {photoUploading ? <FaSpinner className="text-white text-xl animate-spin" /> : <><FaCamera className="text-white text-lg mb-1" /><span className="text-white text-[9px] font-tertiary uppercase tracking-[1px]">Change</span></>}
                  </div>
                  <div className="absolute bottom-0.5 right-0.5 w-7 h-7 bg-accent rounded-full flex items-center justify-center shadow-md border-2 border-white">
                    <FaCamera className="text-white text-[10px]" />
                  </div>
                  <input ref={photoRef} type="file" accept="image/*" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handlePhoto(f); e.target.value = ''; }} />
                </div>
                <p className="font-primary text-base text-gray-900 text-center leading-snug">{emp.name}</p>
                <p className="text-xs text-gray-400 mt-0.5 text-center">{emp.positionTitle}</p>
                <p className="text-[10px] text-gray-300 mt-0.5 text-center">{emp.departmentName}</p>
                <div className="mt-3"><StatusBadge status={emp.status} /></div>
                {emp.isArchived && <span className="mt-2 text-[10px] bg-orange-100 text-orange-600 font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full">Archived</span>}
              </div>
              {/* Searchable quick-info */}
              <div className="px-4 pt-3 pb-2 border-b border-gray-50">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-[10px]" />
                  <input value={sideSearch} onChange={e => setSideSearch(e.target.value)}
                    placeholder="Search fields…"
                    className="w-full border border-gray-100 rounded-lg pl-7 pr-3 py-1.5 text-xs focus:outline-none focus:border-accent bg-gray-50" />
                </div>
              </div>
              <div className="py-3 px-4 space-y-2.5 max-h-80 overflow-y-auto">
                {sideRows.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-2.5">
                    <Icon className="text-gray-300 text-xs mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{label}</p>
                      <p className="text-xs text-gray-700 break-all">{value || '—'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Stats card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 grid grid-cols-2 gap-3">
              {[
                { label: 'Years Service', value: yearsService != null ? `${yearsService}yr${yearsService!==1?'s':''}` : '—', color: 'text-accent' },
                { label: 'Age',           value: age != null ? `${age} yrs` : '—', color: 'text-blue-500' },
                { label: 'Documents',     value: String(emp.documents.length), color: 'text-purple-500' },
                { label: 'Salary ETB',    value: emp.basicSalary ? Number(emp.basicSalary).toLocaleString() : '—', color: 'text-emerald-500' },
                { label: 'Transport',     value: emp.allowanceTransport ? Number(emp.allowanceTransport).toLocaleString() : '—', color: 'text-amber-500' },
                { label: 'Housing',       value: emp.allowanceHousing   ? Number(emp.allowanceHousing).toLocaleString()   : '—', color: 'text-pink-500' },
              ].map(s => (
                <div key={s.label} className="text-center bg-gray-50 rounded-xl py-3">
                  <p className={`font-primary text-base ${s.color}`}>{s.value}</p>
                  <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Main tabs ── */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              {/* Tab bar */}
              <div className="flex overflow-x-auto border-b border-gray-100">
                {TABS.map(tab => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    className={`px-5 py-4 text-xs font-tertiary uppercase tracking-[1.5px] whitespace-nowrap transition-colors shrink-0 border-b-2 ${activeTab===tab?'border-accent text-accent bg-accent/5':'border-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-50'}`}>
                    {tab}
                    {tab==='Documents' && emp.documents.length>0 && (
                      <span className="ml-1.5 text-[9px] bg-accent/15 text-accent px-1.5 py-0.5 rounded-full">{emp.documents.length}</span>
                    )}
                    {tab==='Loans' && empLoans.length>0 && (
                      <span className="ml-1.5 text-[9px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full">{empLoans.length}</span>
                    )}
                    {tab==='Guarantors' && empGuarantors.length>0 && (
                      <span className="ml-1.5 text-[9px] bg-emerald-100 text-emerald-600 px-1.5 py-0.5 rounded-full">{empGuarantors.length}</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="p-6 space-y-5">
                {/* ══ BASIC INFO ══ */}
                {activeTab === 'Basic Info' && (<>
                  <h2 className="font-primary text-lg text-gray-900">Basic Information</h2>
                  <SCard title="Identity">
                    <Field label="Full Name"       value={emp.name}         icon={FaUser} />
                    <Field label="Employee ID"     value={emp.employeeId}   icon={FaHashtag} />
                    <Field label="First Name"      value={emp.firstName}    />
                    <Field label="Middle Name"     value={emp.middleName}   />
                    <Field label="Last Name"       value={emp.lastName}     />
                    <Field label="Gender"          value={emp.gender ? emp.gender.charAt(0).toUpperCase()+emp.gender.slice(1) : undefined} icon={FaVenusMars} />
                  </SCard>
                  <SCard title="Personal">
                    <Field label="Date of Birth"   value={emp.dob}          icon={FaBirthdayCake} />
                    <Field label="Age"             value={age != null ? `${age} years` : undefined} icon={FaUserClock} />
                    <Field label="Place of Birth"  value={emp.placeOfBirth} icon={FaFlag} />
                    <Field label="Nationality"     value={emp.nationality}  icon={FaGlobe} />
                    <Field label="National ID"     value={emp.nationalId}   icon={FaIdCard} />
                    <Field label="Marital Status"  value={emp.maritalStatus ? emp.maritalStatus.charAt(0).toUpperCase()+emp.maritalStatus.slice(1) : undefined} icon={FaRing} />
                    <Field label="Religion"        value={emp.religion ? emp.religion.charAt(0).toUpperCase()+emp.religion.slice(1) : undefined} icon={FaPray} />
                    <Field label="Blood Type"      value={emp.bloodType}    icon={FaTint} />
                    <Field label="Disability Status" value={emp.disabilityStatus ? 'Yes' : 'No'} icon={FaAccessibleIcon} badge={emp.disabilityStatus ? 'bg-amber-100 text-amber-700' : undefined} />
                  </SCard>
                  <SCard title="System">
                    <Field label="Status"          value={emp.status.replace('_',' ')} icon={FaShieldAlt} />
                    <Field label="Archived"        value={emp.isArchived ? 'Yes' : 'No'} icon={FaArchive} badge={emp.isArchived ? 'bg-orange-100 text-orange-600' : undefined} />
                    <Field label="Created"         value={emp.createdAt?.slice(0,10)} icon={FaCalendarAlt} />
                    <Field label="Last Updated"    value={emp.updatedAt?.slice(0,10)} icon={FaCalendarAlt} />
                  </SCard>

                  {/* Custom Attributes */}
                  {emp.customAttributes && Object.keys(emp.customAttributes).length > 0 && (
                    <div className="bg-gray-50 rounded-xl border border-gray-100 p-5">
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent mb-4">Custom Attributes</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                        {Object.entries(emp.customAttributes).map(([key, value]) => (
                          <div key={key}>
                            <span className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">
                              {key.replace(/_/g, ' ')}
                            </span>
                            <span className="flex items-center gap-1.5 text-sm text-gray-800 font-medium min-h-[1.5rem]">
                              {value === 'true' ? (
                                <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Yes</span>
                              ) : value === 'false' ? (
                                <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">No</span>
                              ) : value ? (
                                <span>{value}</span>
                              ) : (
                                <span className="text-gray-300 italic text-xs">—</span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>)}

                {/* ══ EMPLOYMENT ══ */}
                {activeTab === 'Employment' && (<>
                  <h2 className="font-primary text-lg text-gray-900">Employment Details</h2>
                  <SCard title="Position">
                    <Field label="Department"      value={emp.departmentName}    icon={FaBuilding} />
                    <Field label="Position Title"  value={emp.positionTitle}     icon={FaBriefcase} />
                    <Field label="Role"            value={emp.role}              icon={FaUserTie} />
                    <Field label="Supervisor"      value={emp.supervisorName}    icon={FaUser} />
                    <Field label="Work Location"   value={emp.workLocation}      icon={FaMapPin} />
                    <Field label="Legal Entity"    value={emp.legalEntity}       icon={FaLandmark} />
                    <Field label="Cost Center"     value={emp.costCenterCode}    icon={FaOffice} />
                  </SCard>
                  <SCard title="Contract & Dates">
                    <Field label="Employment Type" value={emp.employmentType?.replace('_',' ')} icon={FaBriefcaseMedical} />
                    <Field label="Contract Type"   value={emp.contractType?.replace('_',' ')}   icon={FaFileContract} />
                    <Field label="Status"          value={emp.status.replace('_',' ')}           icon={FaShieldAlt} />
                    <Field label="Hire Date"       value={emp.hireDate}                         icon={FaCalendarAlt} />
                    <Field label="Probation End"   value={emp.probationEndDate}                 icon={FaCalendarAlt} />
                    <Field label="Confirmation"    value={emp.confirmationDate}                 icon={FaCheckCircle} />
                    <Field label="Termination"     value={emp.terminationDate}                  icon={FaTimesCircle} />
                    <Field label="Years of Service" value={yearsService != null ? `${yearsService} year${yearsService!==1?'s':''}` : undefined} icon={FaStar} />
                  </SCard>
                  <SCard title="Biometrics & Access">
                    <Field label="Fingerprint ID"  value={emp.fingerprintId}   icon={FaFingerprint} />
                    <Field label="RFID Card"       value={emp.rfidCard}        icon={FaCreditCard} />
                    <Field label="Telegram ID"     value={emp.telegramChatId}  icon={FaTelegram} />
                  </SCard>
                </>)}

                {/* ══ CONTACT ══ */}
                {activeTab === 'Contact' && (<>
                  <h2 className="font-primary text-lg text-gray-900">Contact Information</h2>
                  <SCard title="Primary Contact">
                    <Field label="Work Email"      value={emp.email}           icon={FaEnvelope} />
                    <Field label="Personal Email"  value={emp.personalEmail}   icon={FaEnvelope} />
                    <Field label="Mobile Phone"    value={emp.phone}           icon={FaPhone} />
                    <Field label="Alt. Phone"      value={emp.phoneAlt}        icon={FaPhoneAlt} />
                    <Field label="Work Extension"  value={emp.workPhoneExt}    icon={FaNetworkWired} />
                  </SCard>
                  <SCard title="Location">
                    <Field label="Nationality"     value={emp.nationality}     icon={FaGlobe} />
                    <Field label="Address"         value={emp.address}         icon={FaHome} full />
                    <Field label="Sub-City / Zone" value={emp.subCityZone}     icon={FaMapPin} />
                  </SCard>
                  <SCard title="Emergency Contact">
                    <Field label="Contact Name"    value={emp.emergencyContactName}  icon={FaUser} />
                    <Field label="Contact Phone"   value={emp.emergencyContactPhone} icon={FaPhone} />
                  </SCard>
                </>)}

                {/* ══ BANKING ══ */}
                {activeTab === 'Banking' && (<>
                  <h2 className="font-primary text-lg text-gray-900">Banking & Payroll</h2>
                  <SCard title="Salary">
                    <Field label="Basic Salary"         value={emp.basicSalary ? `${Number(emp.basicSalary).toLocaleString()} ${emp.salaryCurrency||'ETB'}` : undefined} icon={FaMoneyBillWave} />
                    <Field label="Transport Allowance"  value={emp.allowanceTransport ? `${Number(emp.allowanceTransport).toLocaleString()} ${emp.salaryCurrency||'ETB'}` : undefined} icon={FaMoneyBillWave} />
                    <Field label="Housing Allowance"    value={emp.allowanceHousing   ? `${Number(emp.allowanceHousing).toLocaleString()} ${emp.salaryCurrency||'ETB'}`   : undefined} icon={FaHome} />
                    <Field label="Annual Gross (est.)"  value={emp.basicSalary ? `${((Number(emp.basicSalary)+Number(emp.allowanceTransport)+Number(emp.allowanceHousing))*12).toLocaleString()} ${emp.salaryCurrency||'ETB'}` : undefined} icon={FaPiggyBank} />
                    <Field label="Pay Grade"            value={emp.payGradeLevel}     icon={FaStar} />
                    <Field label="Currency"             value={emp.salaryCurrency}    icon={FaMoneyBillWave} />
                    <Field label="Payment Method"       value={emp.paymentMethod?.replace('_',' ')} icon={FaUniversity} />
                    <Field label="Overtime Policy"      value={emp.overtimePolicy}    icon={FaUserClock} />
                  </SCard>
                  <SCard title="Bank Details">
                    <Field label="Bank Code"            value={emp.bankCode}          icon={FaUniversity} />
                    <Field label="Account Number"       value={emp.bankAccountNumber} icon={FaUniversity} />
                    <Field label="Branch Name"          value={emp.bankBranchName}    icon={FaMapMarkerAlt} />
                  </SCard>
                  <SCard title="Tax & Compliance">
                    <Field label="Tax ID / TIN"         value={emp.taxIdTin}          icon={FaFileInvoiceDollar} />
                    <Field label="Pension Number"       value={emp.pensionNumber}     icon={FaShieldAlt} />
                    <Field label="Previous Pension No." value={emp.prevPensionNumber} icon={FaShieldAlt} />
                    <Field label="Income Tax Exempt"    value={emp.incomeTaxExempt}   icon={FaPercentage} badge={emp.incomeTaxExempt ? 'bg-emerald-100 text-emerald-700' : undefined} />
                  </SCard>
                  <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-4">
                    <div className="flex items-center gap-2 mb-1"><FaLayerGroup className="text-blue-400 text-sm" /><span className="text-xs font-tertiary uppercase tracking-[2px] text-blue-500">Payroll Module</span></div>
                    <p className="text-xs text-blue-400">For detailed payslips and allowance breakdown, visit HR → Payroll.</p>
                  </div>
                </>)}

                {/* ══ CERTIFICATIONS ══ */}
                {activeTab === 'Certifications' && (<>
                  <h2 className="font-primary text-lg text-gray-900">Certifications & Qualifications</h2>
                  {(() => {
                    const certs = emp.documents.filter(d => d.type === 'certificate');
                    if (!certs.length) return (
                      <div className="flex flex-col items-center justify-center py-16 text-center">
                        <FaGraduationCap className="text-5xl text-gray-200 mb-3" />
                        <p className="text-gray-400 text-sm font-medium">No certifications on file</p>
                        <p className="text-gray-300 text-xs mt-1">Upload via the Documents tab.</p>
                      </div>
                    );
                    return (
                      <div className="space-y-3">
                        {certs.map(doc => {
                          const FI = fileIcon(doc.name); const ic = fileIconColor(doc.name);
                          return (
                            <div key={doc.id} className="group flex items-center gap-4 bg-gray-50 border border-gray-100 rounded-xl px-5 py-4 hover:border-accent/30 hover:shadow-sm transition-all">
                              <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center shrink-0 border border-amber-100"><FI className={`${ic} text-xl`} /></div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-800 truncate">{doc.name}</p>
                                <p className="text-xs text-gray-400 mt-0.5">Uploaded: {doc.uploadedAt.slice(0,10)}</p>
                              </div>
                              {doc.url && (
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                  <a href={doc.url} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors"><FaEye className="text-xs" /></a>
                                  <a href={doc.url} download={doc.name} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"><FaDownload className="text-xs" /></a>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </>)}

                {/* ══ DOCUMENTS ══ */}
                {activeTab === 'Documents' && (<>
                  <div className="flex items-center justify-between">
                    <h2 className="font-primary text-lg text-gray-900">Documents</h2>
                    <span className="text-xs font-tertiary uppercase tracking-[1px] text-gray-400">{emp.documents.length} file{emp.documents.length!==1?'s':''}</span>
                  </div>
                  {/* Upload zone */}
                  <div className="border border-gray-100 rounded-xl p-4 space-y-3 bg-gray-50">
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Upload New Document</p>
                    <div
                      onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={()=>setDragOver(false)}
                      onDrop={e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f)handleFile(f);}}
                      onClick={()=>!uploading&&fileRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${dragOver?'border-accent bg-accent/5 scale-[1.01]':'border-gray-200 hover:border-accent/60 hover:bg-white'}`}>
                      {uploading ? (
                        <div className="space-y-2">
                          <FaSpinner className="animate-spin text-accent text-2xl mx-auto" />
                          <p className="text-sm text-gray-500">Uploading…</p>
                          <div className="w-full bg-gray-200 rounded-full h-1.5"><div className="bg-accent h-1.5 rounded-full transition-all duration-300" style={{width:`${uploadPct}%`}} /></div>
                          <p className="text-xs text-accent">{uploadPct}%</p>
                        </div>
                      ) : (
                        <><FaUpload className="text-gray-300 text-2xl mx-auto mb-2" /><p className="text-sm text-gray-500"><span className="text-accent font-medium">Click to browse</span> or drag & drop</p><p className="text-xs text-gray-400 mt-1">PDF, DOC, Images, ZIP — max 20 MB</p></>
                      )}
                    </div>
                    <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.zip,.rar" className="hidden"
                      onChange={e=>{const f=e.target.files?.[0];if(f)handleFile(f);e.target.value='';}} />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Type</label>
                        <select value={docType} onChange={e=>setDocType(e.target.value as EmployeeDocument['type'])} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                          <option value="contract">📄 Contract</option><option value="id">🪪 ID</option><option value="cv">📋 CV</option><option value="certificate">🎓 Certificate</option><option value="other">📁 Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Name</label>
                        <input value={docName} onChange={e=>setDocName(e.target.value)} placeholder="e.g. Employment Contract" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
                      </div>
                    </div>
                    {uploadErr && (
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2 rounded-xl">
                        <FaTimes className="shrink-0" />{uploadErr}
                        <button onClick={()=>setUploadErr(null)} className="ml-auto hover:text-red-800"><FaTimes /></button>
                      </div>
                    )}
                  </div>
                  {/* Doc list */}
                  {emp.documents.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <FaFileAlt className="text-5xl text-gray-200 mb-3" /><p className="text-gray-400 text-sm">No documents uploaded yet</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {DOC_ORDER.map(type => {
                        const docs = docsByType[type]; if (!docs?.length) return null;
                        const TIcon = docTypeIcon(type);
                        return (
                          <div key={type}>
                            <div className="flex items-center gap-2 mb-3">
                              <TIcon className="text-gray-400 text-xs" />
                              <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{type.replace('_',' ')} ({docs.length})</span>
                            </div>
                            <div className="space-y-2">
                              {docs.map(doc => {
                                const FI = fileIcon(doc.name); const ic = fileIconColor(doc.name);
                                const isImg = /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.name);
                                return (
                                  <div key={doc.id} className="group flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 hover:border-accent/30 hover:shadow-sm transition-all">
                                    <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0 border border-gray-100 overflow-hidden">
                                      {isImg&&doc.url?<img src={doc.url} alt="" className="w-full h-full object-cover" />:<FI className={`${ic} text-lg`} />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-gray-800 truncate">{doc.name}</p>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-1.5 py-0.5 rounded-full ${docTypeBadge(doc.type)}`}>{doc.type}</span>
                                        <span className="text-[10px] text-gray-400">{doc.uploadedAt.slice(0,10)}</span>
                                      </div>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                      {doc.url&&<><a href={doc.url} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors"><FaEye className="text-xs" /></a><a href={doc.url} download={doc.name} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"><FaDownload className="text-xs" /></a></>}
                                      <button onClick={()=>handleDelete(doc.id)} disabled={deleting===doc.id} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40">
                                        {deleting===doc.id?<FaSpinner className="text-xs animate-spin" />:<FaTrash className="text-xs" />}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>)}

                {/* ══ ATTENDANCE ══ */}
                {activeTab === 'Attendance' && (
                  <AttendanceProfile emp={emp} />
                )}

                {/* ══ LOANS ══ */}
                {activeTab === 'Loans' && (
                  <div className="space-y-5">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-primary text-lg text-gray-800">Loans</p>
                        <p className="text-xs text-gray-400 mt-0.5">Salary advances and financial assistance for {emp.name}</p>
                      </div>
                      <button
                        onClick={() => { setEditLoan(null); setLf({ loan_type:'Salary Advance', loan_amount:'', interest_rate:'0', start_date:'', expected_end_date:'', installment_amount:'', installments_total:'1', payment_method:'salary_deduction', purpose:'', notes:'' }); setShowLoanForm(true); }}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-xs font-tertiary uppercase tracking-[2px] hover:bg-accent/90 transition-colors"
                      >
                        <FaPlus className="text-[10px]" /> New Loan
                      </button>
                    </div>

                    {/* Inline add/edit form */}
                    {showLoanForm && (
                      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 space-y-4">
                        <p className="text-xs font-tertiary uppercase tracking-[2px] text-blue-600 mb-1">{editLoan ? 'Edit Loan' : 'New Loan Application'}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[
                            ['Loan Type', 'loan_type', 'text', 'e.g. Salary Advance'],
                            ['Amount (ETB)', 'loan_amount', 'number', '0.00'],
                            ['Interest Rate (%)', 'interest_rate', 'number', '0'],
                            ['Start Date', 'start_date', 'date', ''],
                            ['Expected End Date', 'expected_end_date', 'date', ''],
                            ['Monthly Installment', 'installment_amount', 'number', '0.00'],
                            ['No. Installments', 'installments_total', 'number', '1'],
                          ].map(([lbl, key, type, ph]) => (
                            <div key={key}>
                              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{lbl}</label>
                              <input type={type} value={(lf as Record<string,string>)[key]} onChange={setL(key)} placeholder={ph}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
                            </div>
                          ))}
                          <div>
                            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Payment Method</label>
                            <select value={lf.payment_method} onChange={setL('payment_method')} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent">
                              <option value="salary_deduction">Salary Deduction</option>
                              <option value="bank_transfer">Bank Transfer</option>
                              <option value="cash">Cash</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Purpose</label>
                          <textarea value={lf.purpose} onChange={setL('purpose')} rows={2} placeholder="Reason for loan…" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent resize-none" />
                        </div>
                        <div className="flex gap-3 justify-end">
                          <button onClick={() => { setShowLoanForm(false); setEditLoan(null); }} className="px-4 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
                          <button onClick={saveLoan} className="px-5 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[2px] bg-accent text-white hover:bg-accent/90 transition-colors">{editLoan ? 'Update' : 'Create Loan'}</button>
                        </div>
                      </div>
                    )}

                    {/* Loan list */}
                    {loansLoading ? (
                      <div className="flex justify-center py-10"><div className="flex gap-1.5">{[0,1,2].map(i=><span key={i} className="w-2 h-2 rounded-full bg-accent/60 animate-bounce" style={{animationDelay:`${i*0.15}s`}}/>)}</div></div>
                    ) : empLoans.length === 0 ? (
                      <div className="text-center py-12 text-gray-400">
                        <FaMoneyBillWave className="text-4xl mx-auto mb-3 opacity-20" />
                        <p className="font-primary">No loans found</p>
                        <p className="text-xs mt-1">Click "New Loan" to create one</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {empLoans.map(loan => (
                          <div key={loan.id} className="border border-gray-200 rounded-2xl p-4 hover:border-accent/30 transition-colors">
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`inline-flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[1.5px] px-2.5 py-0.5 rounded-full ${LOAN_STATUS_COLORS[loan.status]}`}>
                                    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />{loan.status}
                                  </span>
                                  <span className="text-xs font-medium text-gray-700">{loan.loan_type}</span>
                                </div>
                                <p className="font-primary text-lg text-gray-800 mt-1">ETB {fmt(loan.loan_amount)}</p>
                              </div>
                              <div className="flex gap-1.5 shrink-0">
                                {loan.status === 'pending' && (
                                  <button onClick={() => approveLoanLocal(loan.id)} title="Approve"
                                    className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500 hover:bg-emerald-100 transition-colors">
                                    <FaCheck className="text-xs" />
                                  </button>
                                )}
                                <button onClick={() => {
                                  setEditLoan(loan);
                                  setLf({ loan_type: loan.loan_type, loan_amount: loan.loan_amount, interest_rate: loan.interest_rate, start_date: loan.start_date, expected_end_date: loan.expected_end_date ?? '', installment_amount: loan.installment_amount, installments_total: String(loan.installments_total), payment_method: loan.payment_method, purpose: loan.purpose, notes: loan.notes });
                                  setShowLoanForm(true);
                                }} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-colors">
                                  <FaEdit className="text-xs" />
                                </button>
                                <button onClick={() => deleteLoanLocal(loan.id)} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                                  <FaTrash className="text-xs" />
                                </button>
                              </div>
                            </div>
                            {/* Progress bar */}
                            <div className="mb-3">
                              <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                                <span>Repaid: ETB {fmt(loan.total_repaid)}</span>
                                <span>Balance: ETB {fmt(loan.remaining_balance)}</span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-400 rounded-full transition-all"
                                  style={{ width: Number(loan.loan_amount) > 0 ? `${Math.min(100, Math.round(Number(loan.total_repaid) / Number(loan.loan_amount) * 100))}%` : '0%' }} />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-500">
                              <span><b>Start:</b> {loan.start_date}</span>
                              <span><b>End:</b> {loan.expected_end_date ?? '—'}</span>
                              <span><b>Instalments:</b> {loan.installments_paid}/{loan.installments_total}</span>
                              <span><b>Method:</b> {loan.payment_method.replace(/_/g,' ')}</span>
                            </div>
                            {loan.purpose && <p className="text-xs text-gray-400 mt-2 italic">{loan.purpose}</p>}
                            {/* Add guarantor button */}
                            <div className="mt-3 pt-3 border-t border-dashed border-gray-100 flex items-center justify-between">
                              <span className="text-xs text-gray-400"><FaHandshake className="inline mr-1" />{(loan.guarantors ?? []).length} guarantor{(loan.guarantors ?? []).length !== 1 ? 's' : ''}</span>
                              <button onClick={() => { setLoanFormGId(loan.id); setEditG(null); setGf({ guarantor_name:'', national_id_passport:'', phone:'', email:'', home_address:'', workplace_job_title:'', monthly_income:'', relationship_to_employee:'', secondary_guarantor_name:'', secondary_phone:'', secondary_national_id:'', secondary_address:'', notes:'' }); setShowGForm(true); }}
                                className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1.5px] text-accent hover:text-accent/80 transition-colors">
                                <FaPlus className="text-[9px]" /> Add Guarantor
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ══ GUARANTORS ══ */}
                {activeTab === 'Guarantors' && (
                  <div className="space-y-5">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-primary text-lg text-gray-800">Guarantors / Warranty</p>
                        <p className="text-xs text-gray-400 mt-0.5">Legal guarantors linked to {emp.name} — loans &amp; warranty</p>
                      </div>
                    </div>

                    {/* Inline add/edit form */}
                    {showGForm && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
                        <p className="text-xs font-tertiary uppercase tracking-[2px] text-amber-700 mb-1">{editG ? 'Edit Guarantor' : 'Add Guarantor'}</p>
                        <p className="text-[11px] text-amber-600 font-tertiary uppercase tracking-[1.5px]">Primary Guarantor</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[
                            ['Full Name *', 'guarantor_name', 'text', 'Legal full name'],
                            ['National ID / Passport', 'national_id_passport', 'text', 'ID or Passport No.'],
                            ['Phone', 'phone', 'tel', '+251…'],
                            ['Email', 'email', 'email', ''],
                            ['Relationship to Employee', 'relationship_to_employee', 'text', 'e.g. Colleague, Father'],
                            ['Workplace / Job Title', 'workplace_job_title', 'text', 'Employer & title'],
                            ['Monthly Income (ETB)', 'monthly_income', 'number', '0.00'],
                          ].map(([lbl, key, type, ph]) => (
                            <div key={key}>
                              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{lbl}</label>
                              <input type={type} value={(gf as Record<string,string>)[key]} onChange={setG(key)} placeholder={ph}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
                            </div>
                          ))}
                        </div>
                        <div>
                          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Home Address</label>
                          <textarea value={gf.home_address} onChange={setG('home_address')} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent resize-none" />
                        </div>
                        <p className="text-[11px] text-gray-400 font-tertiary uppercase tracking-[1.5px] pt-1">Secondary / Backup Guarantor</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[
                            ['Backup Name', 'secondary_guarantor_name', 'Backup contact full name'],
                            ['Backup Phone', 'secondary_phone', ''],
                            ['Backup National ID', 'secondary_national_id', ''],
                          ].map(([lbl, key, ph]) => (
                            <div key={key}>
                              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{lbl}</label>
                              <input type="text" value={(gf as Record<string,string>)[key]} onChange={setG(key)} placeholder={ph}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-3 justify-end">
                          <button onClick={() => { setShowGForm(false); setEditG(null); }} className="px-4 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[2px] text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
                          <button onClick={saveGuarantor} className="px-5 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[2px] bg-amber-500 text-white hover:bg-amber-600 transition-colors">{editG ? 'Update' : 'Add Guarantor'}</button>
                        </div>
                      </div>
                    )}

                    {/* Guarantor list grouped by loan */}
                    {loansLoading ? (
                      <div className="flex justify-center py-10"><div className="flex gap-1.5">{[0,1,2].map(i=><span key={i} className="w-2 h-2 rounded-full bg-accent/60 animate-bounce" style={{animationDelay:`${i*0.15}s`}}/>)}</div></div>
                    ) : empLoans.length === 0 ? (
                      <div className="text-center py-12 text-gray-400">
                        <FaHandshake className="text-4xl mx-auto mb-3 opacity-20" />
                        <p className="font-primary">No loans — no guarantors yet</p>
                        <p className="text-xs mt-1">Create a loan first, then add guarantors to it</p>
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {empLoans.map(loan => (
                          <div key={loan.id}>
                            {/* Loan header */}
                            <div className="flex items-center gap-3 mb-3">
                              <span className={`text-[10px] font-tertiary uppercase tracking-[1.5px] px-2.5 py-0.5 rounded-full ${LOAN_STATUS_COLORS[loan.status]}`}>{loan.status}</span>
                              <span className="text-sm font-medium text-gray-700">{loan.loan_type} — ETB {fmt(loan.loan_amount)}</span>
                              <button onClick={() => { setLoanFormGId(loan.id); setEditG(null); setGf({ guarantor_name:'', national_id_passport:'', phone:'', email:'', home_address:'', workplace_job_title:'', monthly_income:'', relationship_to_employee:'', secondary_guarantor_name:'', secondary_phone:'', secondary_national_id:'', secondary_address:'', notes:'' }); setShowGForm(true); }}
                                className="ml-auto flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[1.5px] text-accent hover:text-accent/80 transition-colors">
                                <FaPlus className="text-[9px]" /> Add
                              </button>
                            </div>

                            {(loan.guarantors ?? []).length === 0 ? (
                              <p className="text-xs text-gray-300 italic pl-2">No guarantors for this loan.</p>
                            ) : (
                              <div className="space-y-3 pl-2">
                                {(loan.guarantors ?? []).map(g => (
                                  <div key={g.id} className="border border-gray-200 rounded-2xl p-4 bg-white">
                                    <div className="flex items-start justify-between">
                                      <div>
                                        <p className="font-semibold text-gray-800">{g.guarantor_name}</p>
                                        <p className="text-xs text-gray-400">{g.relationship_to_employee || 'Guarantor'}</p>
                                      </div>
                                      <div className="flex gap-1.5">
                                        <button onClick={() => {
                                          setEditG(g);
                                          setLoanFormGId(loan.id);
                                          setGf({ guarantor_name: g.guarantor_name, national_id_passport: g.national_id_passport, phone: g.phone, email: g.email, home_address: g.home_address, workplace_job_title: g.workplace_job_title, monthly_income: g.monthly_income ?? '', relationship_to_employee: g.relationship_to_employee, secondary_guarantor_name: g.secondary_guarantor_name, secondary_phone: g.secondary_phone, secondary_national_id: g.secondary_national_id, secondary_address: g.secondary_address, notes: g.notes });
                                          setShowGForm(true);
                                        }} className="w-7 h-7 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-colors">
                                          <FaEdit className="text-[10px]" />
                                        </button>
                                        <button onClick={() => deleteGuarantorLocal(g.id)} className="w-7 h-7 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                                          <FaTrash className="text-[10px]" />
                                        </button>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-gray-500">
                                      {g.national_id_passport && <span><b>ID:</b> {g.national_id_passport}</span>}
                                      {g.phone && <span><b>Phone:</b> {g.phone}</span>}
                                      {g.workplace_job_title && <span><b>Job:</b> {g.workplace_job_title}</span>}
                                      {g.monthly_income && <span><b>Income:</b> ETB {fmt(g.monthly_income)}</span>}
                                    </div>
                                    {g.home_address && <p className="text-xs text-gray-400 mt-2"><b>Address:</b> {g.home_address}</p>}
                                    {g.secondary_guarantor_name && (
                                      <div className="mt-2 pt-2 border-t border-dashed border-gray-100 text-xs text-gray-400">
                                        <FaHandshake className="inline mr-1 text-gray-300" />
                                        <span className="font-medium text-gray-500">Backup: </span>{g.secondary_guarantor_name}
                                        {g.secondary_phone && <span className="ml-2">· {g.secondary_phone}</span>}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saved flash */}
      {savedFlash && (
        <div className="fixed bottom-6 right-6 z-[400] flex items-center gap-3 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl text-sm font-medium animate-fade-in">
          <FaCheckCircle className="text-lg" /> Employee updated successfully
        </div>
      )}

      {/* Edit modal */}
      {showEdit && (
        <EditModal key={editKey} emp={emp}
          onSave={data => {
            updateEmployee(emp.id, data);
            setSavedFlash(true);
            setTimeout(() => setSavedFlash(false), 3000);
          }}
          onClose={() => setShowEdit(false)} />
      )}

      {/* Image lightbox */}
      {preview && (
        <div className="fixed inset-0 z-[300] bg-black/90 flex items-center justify-center p-4" onClick={()=>setPreview(null)}>
          <div className="relative max-w-3xl w-full" onClick={e=>e.stopPropagation()}>
            <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <p className="font-medium text-gray-800">{preview.name}</p>
                <div className="flex gap-2">
                  <a href={preview.url} download={preview.name} className="flex items-center gap-1.5 text-xs bg-accent text-white px-3 py-1.5 rounded-lg hover:bg-accent-hover transition"><FaDownload className="text-[9px]" /> Download</a>
                  <button onClick={()=>setPreview(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes /></button>
                </div>
              </div>
              <div className="bg-gray-50 flex items-center justify-center p-4 min-h-[300px]">
                <img src={preview.url} alt={preview.name} className="max-h-[70vh] max-w-full object-contain rounded-lg shadow" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
