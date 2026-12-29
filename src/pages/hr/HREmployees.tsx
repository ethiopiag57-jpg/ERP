import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHR } from '../../context/HRContext';
import EmployeeQuickView from '../../components/EmployeeQuickView';
import type { Employee, EmployeeDocument } from '../../types/hr';
import * as api from '../../api';
import type { EmployeeImportPreviewRow, EmployeeImportResult } from '../../api';
import {
  FaPlus, FaEdit, FaToggleOn, FaToggleOff, FaSearch,
  FaUpload, FaFileAlt, FaTimes, FaCheck, FaFingerprint, FaTrash,
  FaFilePdf, FaFileImage, FaFileWord, FaFileArchive,
  FaDownload, FaEye, FaIdCard, FaFileContract, FaGraduationCap,
  FaSpinner, FaCamera, FaUser, FaExclamationCircle, FaExternalLinkAlt,
  FaLayerGroup, FaFileExcel, FaFileCsv, FaFileImport, FaChevronDown,
  FaCheckCircle, FaExclamationTriangle, FaTable, FaDollarSign,
  FaPrint, FaPaperPlane, FaClock, FaEllipsisV, FaChartBar,
} from 'react-icons/fa';

// ── File type helpers ──────────────────────────────────────────────────────────
function fileIcon(name: string): React.ElementType {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return FaFilePdf;
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return FaFileImage;
  if (['doc','docx'].includes(ext)) return FaFileWord;
  if (['zip','rar','7z'].includes(ext)) return FaFileArchive;
  return FaFileAlt;
}
function fileIconColor(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'text-red-500';
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return 'text-blue-500';
  if (['doc','docx'].includes(ext)) return 'text-blue-700';
  if (['zip','rar','7z'].includes(ext)) return 'text-yellow-600';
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
function docTypeBadgeColor(type: EmployeeDocument['type']): string {
  switch (type) {
    case 'id': return 'bg-blue-100 text-blue-700';
    case 'cv': return 'bg-purple-100 text-purple-700';
    case 'contract': return 'bg-emerald-100 text-emerald-700';
    case 'certificate': return 'bg-amber-100 text-amber-700';
    default: return 'bg-gray-100 text-gray-600';
  }
}
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function SlideOver({ open, title, onClose, children }: {
  open: boolean; title: string; onClose: () => void; children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col">
        <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h3 className="font-primary text-xl">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100">
            <FaTimes />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-all bg-white';
const inputErrorCls = 'w-full border-2 border-red-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500 transition-all bg-red-50';

function F({ label, children, error }: {
  label: string; children: React.ReactNode; error?: string | null;
}) {
  return (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      {children}
      {error && (
        <div className="flex items-center gap-1 mt-1 text-xs text-red-600">
          <FaExclamationCircle className="text-[10px]" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

// ── Custom attribute type ──────────────────────────────────────────────────────
interface AttrDef {
  id: string; name: string; label: string;
  type: string; section: string; required: boolean;
  options: string[]; placeholder: string; isActive: boolean;
}
function loadAttrDefs(): AttrDef[] {
  try { return JSON.parse(localStorage.getItem('hr_custom_attributes') || '[]'); }
  catch { return []; }
}

// ── EmployeeForm ───────────────────────────────────────────────────────────────
function EmployeeForm({ initial, onSave, onCancel }: {
  initial?: Partial<Employee>; onSave: (d: any) => void; onCancel: () => void;
}) {
  const { departments, positions, shifts, employees: allEmps } = useHR();
  const FORM_TABS = ['Photo','Personal','Contact','Employment','Payroll','Banking','Biometrics','Attributes'] as const;
  type FormTab = typeof FORM_TABS[number];
  const [tab, setTab] = useState<FormTab>('Photo');

  // Photo
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string>(initial?.photo ?? '');
  const [photoFile,    setPhotoFile]    = useState<File | null>(null);
  const handlePhotoSelect = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  // Custom attributes
  const [customAttrs, setCustomAttrs] = useState<Record<string, string>>(
    (initial as any)?.customAttributes ?? {}
  );
  const attrDefs = loadAttrDefs().filter(a => a.isActive);
  const setCustomAttr = (key: string, val: string) =>
    setCustomAttrs(prev => ({ ...prev, [key]: val }));

  const [form, setForm] = useState({
    employeeId: initial?.employeeId ?? `EMP-${String(Date.now()).slice(-3)}`,
    firstName: initial?.firstName ?? '', middleName: initial?.middleName ?? '',
    lastName: initial?.lastName ?? '', name: initial?.name ?? '',
    gender: initial?.gender ?? 'male', dob: initial?.dob ?? '',
    placeOfBirth: initial?.placeOfBirth ?? '', nationality: initial?.nationality ?? 'Ethiopian',
    nationalId: initial?.nationalId ?? '', maritalStatus: initial?.maritalStatus ?? '',
    religion: initial?.religion ?? '', bloodType: initial?.bloodType ?? '',
    disabilityStatus: initial?.disabilityStatus ?? false,
    email: initial?.email ?? '', personalEmail: initial?.personalEmail ?? '',
    phone: initial?.phone ?? '', phoneAlt: initial?.phoneAlt ?? '',
    workPhoneExt: initial?.workPhoneExt ?? '', address: initial?.address ?? '',
    subCityZone: initial?.subCityZone ?? '',
    emergencyContactName: initial?.emergencyContactName ?? '',
    emergencyContactPhone: initial?.emergencyContactPhone ?? '',
    department: initial?.department ?? (departments[0]?.id ?? 1),
    position: initial?.position ?? (positions[0]?.id ?? 1),
    role: initial?.role ?? 'staff', supervisorId: initial?.supervisorId ?? 0,
    hireDate: initial?.hireDate ?? new Date().toISOString().split('T')[0],
    status: initial?.status ?? 'active', contractType: initial?.contractType ?? 'permanent',
    employmentType: initial?.employmentType ?? 'full_time',
    workLocation: initial?.workLocation ?? '', costCenterCode: initial?.costCenterCode ?? '',
    legalEntity: initial?.legalEntity ?? '', probationEndDate: initial?.probationEndDate ?? '',
    confirmationDate: initial?.confirmationDate ?? '', terminationDate: initial?.terminationDate ?? '',
    shiftId: 0,
    basicSalary: initial?.basicSalary ? String(initial.basicSalary) : '',
    allowanceTransport: initial?.allowanceTransport ? String(initial.allowanceTransport) : '',
    allowanceHousing: initial?.allowanceHousing ? String(initial.allowanceHousing) : '',
    payGradeLevel: initial?.payGradeLevel ?? '', salaryCurrency: initial?.salaryCurrency ?? 'ETB',
    paymentMethod: initial?.paymentMethod ?? 'bank_transfer',
    taxIdTin: initial?.taxIdTin ?? '', pensionNumber: initial?.pensionNumber ?? '',
    prevPensionNumber: initial?.prevPensionNumber ?? '', overtimePolicy: initial?.overtimePolicy ?? '',
    incomeTaxExempt: initial?.incomeTaxExempt ?? false,
    bankCode: initial?.bankCode ?? '', bankAccountNumber: initial?.bankAccountNumber ?? '',
    bankBranchName: initial?.bankBranchName ?? '',
    fingerprintId: initial?.fingerprintId ?? '', rfidCard: initial?.rfidCard ?? '',
    telegramChatId: initial?.telegramChatId ?? '', isArchived: initial?.isArchived ?? false,
  });

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const set = (k: string, v: any) => { setForm(p => ({ ...p, [k]: v })); setErrors(e => ({ ...e, [k]: null })); };
  const syncName = (first: string, mid: string, last: string) => {
    const full = [first, mid, last].filter(Boolean).join(' ');
    setForm(p => ({ ...p, name: full || p.name }));
  };

  const deptPositions = positions.filter(p => p.department === Number(form.department));
  const deptShifts    = shifts.filter(s => s.isActive && (s.departments.length === 0 || s.departments.includes(Number(form.department))));
  const availableShifts = deptShifts.length > 0 ? deptShifts : shifts.filter(s => s.isActive);

  // Auto-select the default shift for new employees — DB flag first, then name fallback
  const defaultWeekdayShift  = availableShifts.find(s => s.isDefault) ?? availableShifts.find(s => s.name === 'Standard Work Shift');
  const effectiveShiftId = form.shiftId || defaultWeekdayShift?.id || 0;
  const selectedShift    = availableShifts.find(s => s.id === effectiveShiftId);

  const otherEmps = allEmps.filter(e => e.id !== initial?.id);

  const validate = () => {
    const e: Record<string, string | null> = {
      name: !form.name.trim() ? 'Full name required.' : null,
      email: !form.email.includes('@') ? 'Valid email required.' : null,
      employeeId: !form.employeeId.trim() ? 'Employee ID required.' : null,
      phone: form.phone && !form.phone.startsWith('+') ? 'Must start with + (e.g. +251).' : null,
      hireDate: !form.hireDate ? 'Hire date required.' : null,
    };
    setErrors(e);
    return Object.values(e).every(v => v === null);
  };

  const handleSave = () => {
    if (!validate()) return;
    const missingReq = attrDefs.filter(a => a.required && !customAttrs[a.name]?.trim());
    if (missingReq.length) { alert(`Required fields: ${missingReq.map(a => a.label).join(', ')}`); setTab('Attributes'); return; }
    const dept = departments.find(d => d.id === Number(form.department));
    const pos  = positions.find(p => p.id === Number(form.position));
    onSave({
      ...form,
      department: Number(form.department), departmentName: dept?.name ?? '',
      position: Number(form.position), positionTitle: pos?.title ?? '',
      supervisorId: form.supervisorId || null,
      basicSalary: form.basicSalary ? Number(form.basicSalary) : 0,
      allowanceTransport: form.allowanceTransport ? Number(form.allowanceTransport) : 0,
      allowanceHousing: form.allowanceHousing ? Number(form.allowanceHousing) : 0,
      fingerprintId: form.fingerprintId || null,
      rfidCard: form.rfidCard || null,
      photo: photoPreview || null,
      _photoFile: photoFile,
      customAttributes: customAttrs,
    });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex border-b border-gray-100 bg-gray-50 overflow-x-auto shrink-0">
        {FORM_TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-3 text-[10px] font-tertiary uppercase tracking-[1.5px] whitespace-nowrap shrink-0 border-b-2 transition-colors ${tab === t ? 'border-accent text-accent bg-white' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">

        {/* PHOTO */}
        {tab === 'Photo' && (
          <div className="flex flex-col items-center gap-6 py-4">
            <div className="relative group cursor-pointer" onClick={() => photoInputRef.current?.click()}>
              <div className="w-36 h-36 rounded-2xl overflow-hidden bg-accent/10 border-4 border-white shadow-xl ring-2 ring-accent/20 flex items-center justify-center">
                {photoPreview
                  ? <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  : <FaUser className="text-accent text-5xl" />}
              </div>
              <div className="absolute inset-0 rounded-2xl bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <FaCamera className="text-white text-2xl mb-1" />
                <span className="text-white text-xs font-tertiary uppercase tracking-[1px]">Upload Photo</span>
              </div>
              <div className="absolute -bottom-2 -right-2 w-9 h-9 bg-accent rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                <FaCamera className="text-white text-sm" />
              </div>
              <input ref={photoInputRef} type="file" accept="image/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoSelect(f); e.target.value = ''; }} />
            </div>
            <div className="text-center">
              <p className="font-medium text-gray-800 text-sm">Profile Photo</p>
              <p className="text-xs text-gray-400 mt-1">Click the photo or drag an image below. JPG, PNG, WEBP — max 5 MB.</p>
              {photoPreview && (
                <button onClick={() => { setPhotoPreview(''); setPhotoFile(null); }}
                  className="mt-3 text-xs text-red-400 hover:text-red-600 transition-colors flex items-center gap-1 mx-auto">
                  <FaTimes className="text-[10px]" /> Remove photo
                </button>
              )}
            </div>
            <div
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handlePhotoSelect(f); }}
              onClick={() => photoInputRef.current?.click()}
              className="w-full border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-accent/60 hover:bg-accent/5 transition-all cursor-pointer">
              <FaCamera className="text-gray-300 text-3xl mx-auto mb-2" />
              <p className="text-sm text-gray-400"><span className="text-accent font-medium">Click to browse</span> or drag and drop</p>
              <p className="text-xs text-gray-300 mt-1">JPG, PNG, WEBP</p>
            </div>
            <div className="w-full bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700">
              <strong>Next:</strong> Click <button onClick={() => setTab('Personal')} className="underline font-medium">Personal</button> to fill in employee details.
            </div>
          </div>
        )}

        {/* PERSONAL */}
        {tab === 'Personal' && (<>
          <div className="grid grid-cols-3 gap-3">
            <F label="First Name"><input value={form.firstName} onChange={e => { set('firstName', e.target.value); syncName(e.target.value, form.middleName, form.lastName); }} className={inputCls} placeholder="First" /></F>
            <F label="Middle Name"><input value={form.middleName} onChange={e => { set('middleName', e.target.value); syncName(form.firstName, e.target.value, form.lastName); }} className={inputCls} placeholder="Middle" /></F>
            <F label="Last Name"><input value={form.lastName} onChange={e => { set('lastName', e.target.value); syncName(form.firstName, form.middleName, e.target.value); }} className={inputCls} placeholder="Last" /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Employee ID *" error={errors.employeeId}><input value={form.employeeId} onChange={e => set('employeeId', e.target.value)} className={errors.employeeId ? inputErrorCls : inputCls} placeholder="EMP-001" /></F>
            <F label="Full Name *" error={errors.name}><input value={form.name} onChange={e => set('name', e.target.value)} className={errors.name ? inputErrorCls : inputCls} placeholder="Full name" /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Gender"><select value={form.gender} onChange={e => set('gender', e.target.value)} className={inputCls}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></F>
            <F label="Date of Birth"><input type="date" value={form.dob} onChange={e => set('dob', e.target.value)} className={inputCls} max={new Date().toISOString().split('T')[0]} /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Marital Status"><select value={form.maritalStatus} onChange={e => set('maritalStatus', e.target.value)} className={inputCls}><option value="">—</option><option value="single">Single</option><option value="married">Married</option><option value="divorced">Divorced</option><option value="widowed">Widowed</option></select></F>
            <F label="Religion"><select value={form.religion} onChange={e => set('religion', e.target.value)} className={inputCls}><option value="">—</option><option value="orthodox">Orthodox</option><option value="muslim">Muslim</option><option value="protestant">Protestant</option><option value="catholic">Catholic</option><option value="other">Other</option></select></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Blood Type"><select value={form.bloodType} onChange={e => set('bloodType', e.target.value)} className={inputCls}><option value="">—</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => <option key={b} value={b}>{b}</option>)}</select></F>
            <F label="National ID"><input value={form.nationalId} onChange={e => set('nationalId', e.target.value)} className={inputCls} placeholder="ID number" /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Nationality"><input value={form.nationality} onChange={e => set('nationality', e.target.value)} className={inputCls} placeholder="Ethiopian" /></F>
            <F label="Place of Birth"><input value={form.placeOfBirth} onChange={e => set('placeOfBirth', e.target.value)} className={inputCls} placeholder="City, Region" /></F>
          </div>
          <F label="Disability Status">
            <label className="flex items-center gap-3 cursor-pointer mt-1">
              <input type="checkbox" checked={form.disabilityStatus} onChange={e => set('disabilityStatus', e.target.checked)} className="w-4 h-4 accent-accent" />
              <span className="text-sm text-gray-600">Employee has a registered disability</span>
            </label>
          </F>
        </>)}

        {/* CONTACT */}
        {tab === 'Contact' && (<>
          <F label="Work Email *" error={errors.email}><input type="email" value={form.email} onChange={e => set('email', e.target.value)} className={errors.email ? inputErrorCls : inputCls} placeholder="employee@hotel.com" /></F>
          <F label="Personal Email"><input type="email" value={form.personalEmail} onChange={e => set('personalEmail', e.target.value)} className={inputCls} /></F>
          <div className="grid grid-cols-2 gap-4">
            <F label="Mobile Phone *" error={errors.phone}><input value={form.phone} onChange={e => set('phone', e.target.value)} className={errors.phone ? inputErrorCls : inputCls} placeholder="+251..." /></F>
            <F label="Alt. Phone"><input value={form.phoneAlt} onChange={e => set('phoneAlt', e.target.value)} className={inputCls} placeholder="+251..." /></F>
          </div>
          <F label="Work Extension"><input value={form.workPhoneExt} onChange={e => set('workPhoneExt', e.target.value)} className={inputCls} placeholder="e.g. 201" /></F>
          <F label="Address"><textarea value={form.address} onChange={e => set('address', e.target.value)} className={`${inputCls} resize-none`} rows={2} placeholder="Full address" /></F>
          <F label="Sub-City / Zone"><input value={form.subCityZone} onChange={e => set('subCityZone', e.target.value)} className={inputCls} placeholder="e.g. Bole, Addis Ababa" /></F>
          <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
            <F label="Emergency Contact Name"><input value={form.emergencyContactName} onChange={e => set('emergencyContactName', e.target.value)} className={inputCls} /></F>
            <F label="Emergency Contact Phone"><input value={form.emergencyContactPhone} onChange={e => set('emergencyContactPhone', e.target.value)} className={inputCls} placeholder="+251..." /></F>
          </div>
        </>)}

        {/* EMPLOYMENT */}
        {tab === 'Employment' && (<>
          <div className="grid grid-cols-2 gap-4">
            <F label="Department *"><select value={form.department} onChange={e => { const d = Number(e.target.value); set('department', d); const p = positions.find(x => x.department === d); if (p) set('position', p.id); }} className={inputCls}>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></F>
            <F label="Position *"><select value={form.position} onChange={e => set('position', Number(e.target.value))} className={inputCls}>{(deptPositions.length ? deptPositions : positions).map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Role"><select value={form.role} onChange={e => set('role', e.target.value)} className={inputCls}><option value="staff">Staff</option><option value="supervisor">Supervisor</option><option value="manager">Manager</option><option value="hr_officer">HR Officer</option></select></F>
            <F label="Supervisor"><select value={form.supervisorId} onChange={e => set('supervisorId', Number(e.target.value))} className={inputCls}><option value={0}>— None —</option>{otherEmps.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Status"><select value={form.status} onChange={e => set('status', e.target.value)} className={inputCls}><option value="active">Active</option><option value="inactive">Inactive</option><option value="on_leave">On Leave</option><option value="probation">Probation</option><option value="terminated">Terminated</option></select></F>
            <F label="Contract Type"><select value={form.contractType} onChange={e => set('contractType', e.target.value)} className={inputCls}><option value="">—</option><option value="permanent">Permanent</option><option value="contract">Contract</option><option value="part_time">Part Time</option><option value="internship">Internship</option></select></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Employment Type"><select value={form.employmentType} onChange={e => set('employmentType', e.target.value)} className={inputCls}><option value="full_time">Full Time</option><option value="part_time">Part Time</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option></select></F>
            <F label="Work Location"><input value={form.workLocation} onChange={e => set('workLocation', e.target.value)} className={inputCls} placeholder="Head Office" /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Hire Date *" error={errors.hireDate}><input type="date" value={form.hireDate} onChange={e => set('hireDate', e.target.value)} className={errors.hireDate ? inputErrorCls : inputCls} max={new Date().toISOString().split('T')[0]} /></F>
            <F label="Probation End Date"><input type="date" value={form.probationEndDate} onChange={e => set('probationEndDate', e.target.value)} className={inputCls} /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Confirmation Date"><input type="date" value={form.confirmationDate} onChange={e => set('confirmationDate', e.target.value)} className={inputCls} /></F>
            <F label="Termination Date"><input type="date" value={form.terminationDate} onChange={e => set('terminationDate', e.target.value)} className={inputCls} /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Cost Center Code"><input value={form.costCenterCode} onChange={e => set('costCenterCode', e.target.value)} className={inputCls} /></F>
            <F label="Legal Entity"><input value={form.legalEntity} onChange={e => set('legalEntity', e.target.value)} className={inputCls} placeholder="Bloom Addis Hotel" /></F>
          </div>
          {!initial?.id && (
            <div className="border-t border-gray-100 pt-4">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">
                Shift Assignment
                <span className="text-[8px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full ml-2">Auto-assigned for 90 days</span>
              </p>
              <p className="text-[10px] text-gray-400 mb-3">
                Default: Mon–Fri 8:30 AM–5:30 PM · Saturday 8:30 AM–1:00 PM · Sunday off
              </p>
              <select value={effectiveShiftId} onChange={e => set('shiftId', Number(e.target.value))} className={inputCls}>
                <option value={0}>— Use default shift (Mon–Fri + Saturday) —</option>
                {availableShifts.map(s => {
                  const fmt = (t: string) => { if (!t) return ''; const [h,m] = t.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h>=12?'PM':'AM'}`; };
                  const isDefault = s.isDefault || s.name === 'Standard Work Shift' || s.name === 'Saturday Shift';
                  return (
                    <option key={s.id} value={s.id}>
                      {isDefault ? '⭐ ' : ''}{s.name} · {fmt(s.startTime)}–{fmt(s.endTime)}
                      {s.isDefault ? ' · Default' : ''}
                    </option>
                  );
                })}
              </select>
              {selectedShift && (
                <div className="mt-2 flex items-center gap-3 px-4 py-3 rounded-xl border border-accent/20 bg-accent/5">
                  <div className={`w-8 h-8 ${selectedShift.color} rounded-lg flex items-center justify-center shrink-0`}>
                    <span className="text-white text-[9px] font-bold">
                      {(() => { const [h,m]=selectedShift.startTime.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h>=12?'PM':'AM'}`; })()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-800">{selectedShift.name}</p>
                      {(selectedShift.isDefault || selectedShift.name === 'Standard Work Shift') && (
                        <span className="text-[8px] bg-accent/10 text-accent px-1.5 py-0.5 rounded-full">⭐ Default</span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">
                      {(() => { const fmt = (t: string) => { if (!t) return ''; const [h,m] = t.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h>=12?'PM':'AM'}`; }; return `${fmt(selectedShift.startTime)} – ${fmt(selectedShift.endTime)}`; })()}
                      {selectedShift.splitSession && ' · Split Session (2 check-ins)'}
                    </p>
                  </div>
                </div>
              )}
              {/* Info box about auto-assignment */}
              <div className="mt-2 flex items-start gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-100">
                <span className="text-blue-400 text-sm mt-0.5">ℹ</span>
                <p className="text-[10px] text-blue-600">
                  Shifts are <strong>automatically assigned for 90 days</strong> when the employee is saved.
                  No weekly manual assignment needed — the system handles it.
                </p>
              </div>
            </div>
          )}
        </>)}

        {/* PAYROLL */}
        {tab === 'Payroll' && (<>
          <div className="grid grid-cols-2 gap-4">
            <F label="Basic Salary (ETB)"><input type="number" value={form.basicSalary} onChange={e => set('basicSalary', e.target.value)} className={inputCls} placeholder="0" min="0" /></F>
            <F label="Pay Grade Level"><input value={form.payGradeLevel} onChange={e => set('payGradeLevel', e.target.value)} className={inputCls} placeholder="e.g. G5" /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Transport Allowance"><input type="number" value={form.allowanceTransport} onChange={e => set('allowanceTransport', e.target.value)} className={inputCls} placeholder="0" min="0" /></F>
            <F label="Housing Allowance"><input type="number" value={form.allowanceHousing} onChange={e => set('allowanceHousing', e.target.value)} className={inputCls} placeholder="0" min="0" /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Salary Currency"><select value={form.salaryCurrency} onChange={e => set('salaryCurrency', e.target.value)} className={inputCls}><option value="ETB">ETB</option><option value="USD">USD</option><option value="EUR">EUR</option></select></F>
            <F label="Payment Method"><select value={form.paymentMethod} onChange={e => set('paymentMethod', e.target.value)} className={inputCls}><option value="bank_transfer">Bank Transfer</option><option value="cash">Cash</option><option value="mobile_money">Mobile Money</option></select></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Tax ID / TIN"><input value={form.taxIdTin} onChange={e => set('taxIdTin', e.target.value)} className={inputCls} /></F>
            <F label="Pension Number"><input value={form.pensionNumber} onChange={e => set('pensionNumber', e.target.value)} className={inputCls} /></F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Previous Pension No."><input value={form.prevPensionNumber} onChange={e => set('prevPensionNumber', e.target.value)} className={inputCls} /></F>
            <F label="Overtime Policy"><input value={form.overtimePolicy} onChange={e => set('overtimePolicy', e.target.value)} className={inputCls} placeholder="Standard" /></F>
          </div>
          <F label="Income Tax Exempt">
            <label className="flex items-center gap-3 cursor-pointer mt-1">
              <input type="checkbox" checked={form.incomeTaxExempt} onChange={e => set('incomeTaxExempt', e.target.checked)} className="w-4 h-4 accent-accent" />
              <span className="text-sm text-gray-600">Exempt from income tax</span>
            </label>
          </F>
        </>)}

        {/* BANKING */}
        {tab === 'Banking' && (<>
          <F label="Bank Code"><input value={form.bankCode} onChange={e => set('bankCode', e.target.value)} className={inputCls} placeholder="e.g. CBE, Awash" /></F>
          <F label="Bank Account Number"><input value={form.bankAccountNumber} onChange={e => set('bankAccountNumber', e.target.value)} className={inputCls} /></F>
          <F label="Bank Branch Name"><input value={form.bankBranchName} onChange={e => set('bankBranchName', e.target.value)} className={inputCls} placeholder="e.g. Bole Branch" /></F>
        </>)}

        {/* BIOMETRICS */}
        {tab === 'Biometrics' && (<>
          <F label="Fingerprint Device ID"><input value={form.fingerprintId} onChange={e => set('fingerprintId', e.target.value)} className={inputCls} placeholder="FP001" /></F>
          <F label="RFID Card Number"><input value={form.rfidCard} onChange={e => set('rfidCard', e.target.value)} className={inputCls} placeholder="RF001" /></F>
          <F label="Telegram Chat ID"><input value={form.telegramChatId} onChange={e => set('telegramChatId', e.target.value)} className={inputCls} placeholder="Telegram chat ID" /></F>
          <F label="Archive Status">
            <label className="flex items-center gap-3 cursor-pointer mt-1">
              <input type="checkbox" checked={form.isArchived} onChange={e => set('isArchived', e.target.checked)} className="w-4 h-4 accent-accent" />
              <span className="text-sm text-gray-600">Mark this employee as archived</span>
            </label>
          </F>
        </>)}

        {/* ATTRIBUTES */}
        {tab === 'Attributes' && (
          <div className="space-y-4">
            {attrDefs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                <FaLayerGroup className="text-gray-200 text-4xl" />
                <p className="text-gray-400 text-sm font-medium">No custom attributes configured</p>
                <p className="text-gray-300 text-xs">Go to Admin → Custom Attributes to add fields</p>
              </div>
            ) : (
              (['personal','contact','employment','payroll','banking','other'] as const).map(section => {
                const sAttrs = attrDefs.filter(a => a.section === section);
                if (!sAttrs.length) return null;
                const labels: Record<string, string> = { personal:'Personal',contact:'Contact',employment:'Employment',payroll:'Payroll',banking:'Banking',other:'Other' };
                return (
                  <div key={section} className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-100">
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent">{labels[section]}</p>
                    </div>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {sAttrs.map(attr => (
                        <F key={attr.id} label={`${attr.label}${attr.required ? ' *' : ''}`}>
                          {attr.type === 'select' ? (
                            <select value={customAttrs[attr.name] ?? ''} onChange={e => setCustomAttr(attr.name, e.target.value)} className={inputCls}>
                              <option value="">— Select —</option>
                              {attr.options.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                          ) : attr.type === 'boolean' ? (
                            <label className="flex items-center gap-3 cursor-pointer mt-1">
                              <input type="checkbox" checked={customAttrs[attr.name] === 'true'} onChange={e => setCustomAttr(attr.name, e.target.checked ? 'true' : 'false')} className="w-4 h-4 accent-accent" />
                              <span className="text-sm text-gray-600">{attr.placeholder || 'Yes'}</span>
                            </label>
                          ) : attr.type === 'textarea' ? (
                            <textarea value={customAttrs[attr.name] ?? ''} onChange={e => setCustomAttr(attr.name, e.target.value)} placeholder={attr.placeholder} rows={2} className={`${inputCls} resize-none`} />
                          ) : (
                            <input type={attr.type === 'date' ? 'date' : attr.type === 'number' ? 'number' : 'text'} value={customAttrs[attr.name] ?? ''} onChange={e => setCustomAttr(attr.name, e.target.value)} placeholder={attr.placeholder} className={inputCls} />
                          )}
                        </F>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

      </div>

      <div className="shrink-0 px-6 py-4 border-t border-gray-100 bg-white flex items-center justify-between gap-3">
        {Object.values(errors).some(Boolean) && (
          <p className="text-xs text-red-500 flex items-center gap-1">
            <FaExclamationCircle className="text-[10px]" /> Fix required fields first.
          </p>
        )}
        <div className="flex gap-3 ml-auto">
          <button onClick={onCancel} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors">Cancel</button>
          <button onClick={handleSave} className="flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl hover:bg-accent/90 transition-colors">
            <FaCheck /> {initial?.id ? 'Update Employee' : 'Add Employee'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main HREmployees Component ─────────────────────────────────────────────────
export default function HREmployees() {
  const navigate = useNavigate();
  const { loading, employees, departments, addEmployee, updateEmployee, toggleEmployeeStatus, addDocument, deleteDocument } = useHR();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [panel, setPanel] = useState<'add' | 'edit' | 'docs' | null>(null);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [quickView, setQuickView] = useState<Employee | null>(null);

  const fileRef   = useRef<HTMLInputElement>(null);
  const photoRef  = useRef<HTMLInputElement>(null);
  const [docType,   setDocType]   = useState<EmployeeDocument['type']>('other');
  const [docName,   setDocName]   = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver,  setDragOver]  = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [deleting,  setDeleting]  = useState<number | null>(null);
  const [previewDoc, setPreviewDoc] = useState<EmployeeDocument | null>(null);

  // ── Export state ────────────────────────────────────────────────────────
  const [exportMenuOpen,  setExportMenuOpen]  = useState(false);
  const [exporting,       setExporting]       = useState(false);

  // ── Import state ────────────────────────────────────────────────────────
  const importFileRef = useRef<HTMLInputElement>(null);
  const [importPanel,      setImportPanel]      = useState(false);
  const [importFile,       setImportFile]       = useState<File | null>(null);
  const [importDragOver,   setImportDragOver]   = useState(false);
  const [importLoading,    setImportLoading]    = useState(false);
  const [importResult,     setImportResult]     = useState<EmployeeImportResult | null>(null);
  const [importError,      setImportError]      = useState<string | null>(null);
  const [importCommitting, setImportCommitting] = useState(false);
  const [importDone,       setImportDone]       = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!selected) return;
    const MAX = 20 * 1024 * 1024;
    if (file.size > MAX) { setUploadErr(`File too large (max 20 MB). Size: ${formatFileSize(file.size)}`); return; }
    setUploadErr(null); setUploading(true); setUploadPct(0);
    const interval = setInterval(() => setUploadPct(p => Math.min(p + 15, 85)), 200);
    const name = docName.trim() || file.name.replace(/\.[^/.]+$/, '');
    try {
      await new Promise<void>(resolve => { addDocument(selected.id, file, docType, name); setTimeout(resolve, 1200); });
      setUploadPct(100); setDocName('');
      if (fileRef.current) fileRef.current.value = '';
    } catch { setUploadErr('Upload failed. Please try again.'); }
    finally { clearInterval(interval); setTimeout(() => { setUploading(false); setUploadPct(0); }, 600); }
  }, [selected, docType, docName, addDocument]);

  const handleDelete = async (docId: number) => {
    if (!selected || !confirm('Permanently delete this document?')) return;
    setDeleting(docId);
    try { deleteDocument(selected.id, docId); } finally { setTimeout(() => setDeleting(null), 500); }
  };

  const handlePhotoUpload = async (file: File) => {
    if (!selected) return;
    const url = URL.createObjectURL(file);
    updateEmployee(selected.id, { photo: url });
    setSelected(prev => prev ? { ...prev, photo: url } : null);
    const fd = new FormData(); fd.append('photo', file);
    try {
      const updated = await import('../../api').then(api => api.updateHREmployee(selected.id, fd));
      if (updated.photo_url) { updateEmployee(selected.id, { photo: updated.photo_url }); setSelected(prev => prev ? { ...prev, photo: updated.photo_url! } : null); }
    } catch { /* keep blob */ }
  };

  const openDocs = (emp: Employee) => {
    setSelected(emp); setDocType('other'); setDocName(''); setUploadErr(null); setUploading(false); setPreviewDoc(null); setPanel('docs');
  };

  // ── Export handlers ──────────────────────────────────────────────────────
  const handleExport = (format: 'excel' | 'csv' | 'json') => {
    setExporting(true);
    setExportMenuOpen(false);
    api.downloadEmployeeExport({
      format,
      department: deptFilter || undefined,
      status:     statusFilter || undefined,
      search:     search || undefined,
    });
    setTimeout(() => setExporting(false), 1500);
  };

  // ── Import handlers ──────────────────────────────────────────────────────
  const resetImport = () => {
    setImportFile(null);
    setImportResult(null);
    setImportError(null);
    setImportDone(false);
    if (importFileRef.current) importFileRef.current.value = '';
  };

  const handleImportFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext ?? '')) {
      setImportError('Please upload a .csv or .xlsx file.');
      return;
    }
    setImportFile(file);
    setImportError(null);
    setImportResult(null);
    setImportLoading(true);
    try {
      const result = await api.importEmployees(file, true); // preview mode
      setImportResult(result);
    } catch (err: any) {
      setImportError(
        err?.body?.detail ?? err?.body ?? err?.message ?? 'Could not parse file.'
      );
    } finally {
      setImportLoading(false);
    }
  };

  const handleImportCommit = async () => {
    if (!importFile) return;
    setImportCommitting(true);
    setImportError(null);
    try {
      const result = await api.importEmployees(importFile, false); // actual import
      setImportResult(result);
      setImportDone(true);
    } catch (err: any) {
      setImportError(
        err?.body?.detail ?? err?.body ?? err?.message ?? 'Import failed.'
      );
    } finally {
      setImportCommitting(false);
    }
  };

  const filtered = employees.filter(e => {
    if (deptFilter && e.department !== deptFilter) return false;
    if (statusFilter && e.status !== statusFilter) return false;
    if (search && !e.name.toLowerCase().includes(search.toLowerCase()) && !e.employeeId.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const statusColors: Record<string, string> = {
    active: 'bg-emerald-100 text-emerald-700',
    inactive: 'bg-gray-100 text-gray-500',
    on_leave: 'bg-purple-100 text-purple-700',
  };

  const docsByType = selected?.documents.reduce((acc, doc) => {
    if (!acc[doc.type]) acc[doc.type] = [];
    acc[doc.type].push(doc);
    return acc;
  }, {} as Record<string, EmployeeDocument[]>) ?? {};
  const DOC_TYPE_ORDER: EmployeeDocument['type'][] = ['contract', 'id', 'cv', 'certificate', 'other'];

  return (
    <div className="flex flex-col -m-6 lg:-m-8">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
            <h1 className="font-primary text-3xl text-gray-900">Employee Management</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">

            {/* Export button with dropdown */}
            <div className="relative">
              <button
                onClick={() => setExportMenuOpen(o => !o)}
                disabled={exporting}
                className="flex items-center gap-2 border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
              >
                {exporting
                  ? <FaSpinner className="animate-spin text-xs" />
                  : <FaDownload className="text-xs" />}
                Export
                <FaChevronDown className="text-[9px]" />
              </button>
              {exportMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setExportMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-gray-200 rounded-xl shadow-xl z-40 overflow-hidden">
                    {[
                      { fmt: 'excel' as const, label: 'Excel (.xlsx)',  icon: FaTable,   color: 'text-emerald-600' },
                      { fmt: 'csv'   as const, label: 'CSV (.csv)',     icon: FaFileAlt, color: 'text-blue-600'    },
                      { fmt: 'json'  as const, label: 'JSON (.json)',   icon: FaFileAlt, color: 'text-amber-600'   },
                    ].map(({ fmt, label, icon: Icon, color }) => (
                      <button key={fmt}
                        onClick={() => handleExport(fmt)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors text-left">
                        <Icon className={`${color} text-sm shrink-0`} />
                        <span className="text-gray-700">{label}</span>
                      </button>
                    ))}
                    <div className="border-t border-gray-100 px-4 py-2">
                      <p className="text-[9px] text-gray-400 font-tertiary">
                        {deptFilter || statusFilter || search ? `Exporting ${filtered.length} filtered` : `Exporting all ${employees.length}`} employees
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Import button */}
            <button
              onClick={() => { setImportPanel(true); resetImport(); }}
              className="flex items-center gap-2 border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl transition-colors"
            >
              <FaUpload className="text-xs" />
              Import
            </button>

            {/* Add Employee */}
            <button onClick={() => { setSelected(null); setPanel('add'); }}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent/90 transition-colors shadow-lg">
              <FaPlus /> Add Employee
            </button>
          </div>
        </div>
        <div className="flex gap-4 mt-4 flex-wrap">
          {[
            { label: 'Total', value: employees.length, color: 'text-gray-800' },
            { label: 'Active', value: employees.filter(e => e.status === 'active').length, color: 'text-emerald-500' },
            { label: 'Inactive', value: employees.filter(e => e.status === 'inactive').length, color: 'text-red-400' },
            { label: 'On Leave', value: employees.filter(e => e.status === 'on_leave').length, color: 'text-purple-400' },
            { label: 'With Fingerprint', value: employees.filter(e => e.fingerprintId).length, color: 'text-accent' },
            { label: 'With Documents', value: employees.filter(e => e.documents.length > 0).length, color: 'text-blue-400' },
          ].map(s => (
            <div key={s.label} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-center">
              <p className={`font-primary text-xl ${s.color}`}>{s.value}</p>
              <p className="text-gray-400 text-[10px] font-tertiary uppercase tracking-[1px]">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="relative flex-1 min-w-[180px]">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or ID…"
              className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-accent bg-white" />
          </div>
          <select value={deptFilter} onChange={e => setDeptFilter(Number(e.target.value))} className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
            <option value={0}>All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 text-left">
                {['ID', 'Name', 'Department', 'Position', 'Hire Date', 'Fingerprint', 'Docs', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading
                  ? <tr><td colSpan={9} className="text-center py-16">
                      <div className="flex flex-col items-center gap-3">
                        <FaSpinner className="animate-spin text-accent text-3xl" />
                        <p className="text-gray-400 text-sm">Loading employees from database…</p>
                      </div>
                    </td></tr>
                  : filtered.length === 0
                    ? <tr><td colSpan={9} className="text-center py-12">
                        <p className="text-gray-300 text-sm">
                          {employees.length === 0 ? 'No employees in database yet. Click "Add Employee" to register the first one.' : 'No employees match the current filters.'}
                        </p>
                      </td></tr>
                  : filtered.map(emp => (
                    <tr key={emp.id} className="border-t border-gray-50 hover:bg-accent/5 cursor-pointer transition-colors" onClick={() => setQuickView(emp)}>
                      <td className="px-4 py-3 text-xs font-tertiary text-gray-400">{emp.employeeId}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0 overflow-hidden">
                            {emp.photo ? <img src={emp.photo} alt="" className="w-full h-full object-cover" /> : emp.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium">{emp.name}</p>
                            <p className="text-xs text-gray-400">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{emp.departmentName}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{emp.positionTitle}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{emp.hireDate}</td>
                      <td className="px-4 py-3">
                        {emp.fingerprintId
                          ? <span className="flex items-center gap-1 text-emerald-600 text-xs"><FaFingerprint className="text-xs" />{emp.fingerprintId}</span>
                          : <span className="text-gray-300 text-xs">Not registered</span>}
                      </td>
                      <td className="px-4 py-3">
                        {emp.documents.length > 0
                          ? <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full"><FaFileAlt className="text-[9px]" />{emp.documents.length}</span>
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${statusColors[emp.status] ?? 'bg-gray-100 text-gray-400'}`}>
                          {emp.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <button onClick={() => navigate(`/admin/hr-employees/${emp.id}`)} title="View Full Profile"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-colors">
                            <FaExternalLinkAlt className="text-xs" />
                          </button>
                          <button onClick={() => navigate(`/admin/hr-id-cards?id=${emp.id}`)} title="ID Card"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors">
                            <FaIdCard className="text-xs" />
                          </button>
                          <button onClick={() => { setSelected(emp); setPanel('edit'); }} title="Edit Employee"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
                            <FaEdit className="text-xs" />
                          </button>
                          <button onClick={() => openDocs(emp)} title="Documents"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors">
                            <FaFileAlt className="text-xs" />
                          </button>
                          <button onClick={() => toggleEmployeeStatus(emp.id)} title="Toggle Status"
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${emp.status === 'active' ? 'text-emerald-500 hover:bg-emerald-50' : 'text-gray-400 hover:bg-gray-100'}`}>
                            {emp.status === 'active' ? <FaToggleOn className="text-base" /> : <FaToggleOff className="text-base" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Panel */}
      <SlideOver open={panel === 'add' || panel === 'edit'} title={panel === 'edit' ? `Edit: ${selected?.name}` : 'New Employee'} onClose={() => setPanel(null)}>
        <EmployeeForm
          initial={panel === 'edit' ? selected ?? undefined : undefined}
          onSave={data => {
            if (panel === 'edit' && selected) { updateEmployee(selected.id, data); }
            else { addEmployee(data); }
            setPanel(null);
          }}
          onCancel={() => setPanel(null)} />
      </SlideOver>

      {/* Documents Panel */}
      <SlideOver open={panel === 'docs'} title="" onClose={() => setPanel(null)}>
        {selected && (
          <div className="flex flex-col h-full">
            <div className="px-6 py-5 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-primary text-xl text-gray-900">Employee Documents</h3>
                <button onClick={() => setPanel(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors"><FaTimes /></button>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-accent/20 flex items-center justify-center">
                    {selected.photo ? <img src={selected.photo} alt={selected.name} className="w-full h-full object-cover" /> : <FaUser className="text-accent text-2xl" />}
                  </div>
                  <button onClick={() => photoRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-6 h-6 bg-accent text-white rounded-full flex items-center justify-center shadow-sm hover:bg-accent/90 transition-colors" title="Change photo">
                    <FaCamera className="text-[9px]" />
                  </button>
                  <input ref={photoRef} type="file" accept="image/*" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); e.target.value = ''; }} />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{selected.name}</p>
                  <p className="text-xs text-gray-400">{selected.positionTitle} · {selected.departmentName}</p>
                  <p className="text-xs text-gray-400">{selected.employeeId}</p>
                </div>
                <div className="ml-auto text-right">
                  <p className="font-primary text-2xl text-accent">{selected.documents.length}</p>
                  <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">documents</p>
                </div>
              </div>
            </div>

            {/* Upload zone */}
            <div className="px-6 pt-5 pb-4 border-b border-gray-100">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">Upload New Document</p>
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                onClick={() => !uploading && fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all mb-3 ${dragOver ? 'border-accent bg-accent/5 scale-[1.01]' : 'border-gray-200 hover:border-accent/60 hover:bg-gray-50'}`}>
                {uploading ? (
                  <div className="space-y-2">
                    <FaSpinner className="animate-spin text-accent text-2xl mx-auto" />
                    <p className="text-sm text-gray-500">Uploading…</p>
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                      <div className="bg-accent h-1.5 rounded-full transition-all duration-300" style={{ width: `${uploadPct}%` }} />
                    </div>
                    <p className="text-xs text-accent">{uploadPct}%</p>
                  </div>
                ) : (
                  <>
                    <FaUpload className="text-gray-300 text-2xl mx-auto mb-2" />
                    <p className="text-sm text-gray-500"><span className="text-accent font-medium">Click to browse</span> or drag &amp; drop</p>
                    <p className="text-xs text-gray-400 mt-1">PDF, DOC, Images — max 20 MB</p>
                  </>
                )}
              </div>
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.zip,.rar" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Type</label>
                  <select value={docType} onChange={e => setDocType(e.target.value as EmployeeDocument['type'])}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                    <option value="contract">📄 Contract</option><option value="id">🪪 ID Document</option>
                    <option value="cv">📋 CV / Resume</option><option value="certificate">🎓 Certificate</option>
                    <option value="other">📁 Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Document Name</label>
                  <input value={docName} onChange={e => setDocName(e.target.value)} placeholder="e.g. Employment Contract 2024"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
                </div>
              </div>
              {uploadErr && (
                <div className="mt-3 flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2 rounded-xl">
                  <FaTimes className="shrink-0" /> {uploadErr}
                  <button onClick={() => setUploadErr(null)} className="ml-auto shrink-0 hover:text-red-800"><FaTimes /></button>
                </div>
              )}
            </div>

            {/* Document list */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
              {selected.documents.length === 0 ? (
                <div className="text-center py-16 text-gray-300">
                  <FaFileAlt className="text-4xl mx-auto mb-3 opacity-40" />
                  <p className="text-sm font-medium text-gray-400">No documents uploaded yet</p>
                </div>
              ) : (
                DOC_TYPE_ORDER.map(type => {
                  const docs = docsByType[type];
                  if (!docs?.length) return null;
                  const TypeIcon = docTypeIcon(type);
                  return (
                    <div key={type}>
                      <div className="flex items-center gap-2 mb-2">
                        <TypeIcon className="text-gray-400 text-xs" />
                        <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{type.replace('_', ' ')} ({docs.length})</span>
                      </div>
                      <div className="space-y-2">
                        {docs.map(doc => {
                          const FileIcon = fileIcon(doc.name);
                          const iconColor = fileIconColor(doc.name);
                          const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.name);
                          return (
                            <div key={doc.id} className="group flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3 hover:border-accent/30 hover:shadow-sm transition-all">
                              <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 overflow-hidden border border-gray-100">
                                {isImage && doc.url ? <img src={doc.url} alt="" className="w-full h-full object-cover" /> : <FileIcon className={`${iconColor} text-lg`} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-800 truncate">{doc.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-1.5 py-0.5 rounded-full ${docTypeBadgeColor(doc.type)}`}>{doc.type}</span>
                                  <span className="text-[10px] text-gray-400">{doc.uploadedAt.slice(0, 10)}</span>
                                </div>
                              </div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                {doc.url && (<>
                                  {isImage
                                    ? <button onClick={() => setPreviewDoc(doc)} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors" title="Preview"><FaEye className="text-xs" /></button>
                                    : <a href={doc.url} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors" title="Open"><FaEye className="text-xs" /></a>}
                                  <a href={doc.url} download={doc.name} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors" title="Download"><FaDownload className="text-xs" /></a>
                                </>)}
                                <button onClick={() => handleDelete(doc.id)} disabled={deleting === doc.id}
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40" title="Delete">
                                  {deleting === doc.id ? <FaSpinner className="text-xs animate-spin" /> : <FaTrash className="text-xs" />}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </SlideOver>

      {/* Image preview lightbox */}
      {previewDoc && (
        <div className="fixed inset-0 z-[300] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewDoc(null)}>
          <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <p className="font-medium text-gray-800">{previewDoc.name}</p>
                <div className="flex gap-2">
                  <a href={previewDoc.url} download={previewDoc.name} className="flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] bg-accent text-white px-3 py-1.5 rounded-lg hover:bg-accent/90 transition-colors">
                    <FaDownload className="text-[9px]" /> Download
                  </a>
                  <button onClick={() => setPreviewDoc(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors"><FaTimes /></button>
                </div>
              </div>
              <div className="bg-gray-50 flex items-center justify-center p-4 min-h-[300px]">
                <img src={previewDoc.url} alt={previewDoc.name} className="max-h-[70vh] max-w-full object-contain rounded-lg shadow" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          IMPORT MODAL
      ════════════════════════════════════════════════════════════════ */}
      {importPanel && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col">

            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="font-primary text-xl text-gray-900">Import Employees</h2>
                <p className="text-xs text-gray-400 mt-0.5">Upload a CSV or Excel file to create or update employees</p>
              </div>
              <button onClick={() => { setImportPanel(false); resetImport(); }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors">
                <FaTimes />
              </button>
            </div>

            {/* Modal body — scrollable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">

              {/* Done state */}
              {importDone && importResult && (
                <div className="flex flex-col items-center gap-4 py-8 text-center">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                    <FaCheckCircle className="text-emerald-500 text-3xl" />
                  </div>
                  <div>
                    <h3 className="font-primary text-2xl text-gray-900">Import Complete</h3>
                    <p className="text-gray-500 text-sm mt-1">Employees have been saved to the database</p>
                  </div>
                  <div className="flex gap-4">
                    {[
                      { label: 'Created', value: importResult.created ?? 0, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
                      { label: 'Updated', value: importResult.updated ?? 0, color: 'text-blue-600 bg-blue-50 border-blue-200'         },
                      { label: 'Failed',  value: importResult.failed  ?? 0, color: 'text-red-600 bg-red-50 border-red-200'             },
                    ].map(s => (
                      <div key={s.label} className={`border rounded-xl px-5 py-3 text-center ${s.color}`}>
                        <p className="font-primary text-2xl">{s.value}</p>
                        <p className="text-xs font-tertiary uppercase tracking-[1px]">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  {(importResult.failures ?? []).length > 0 && (
                    <div className="w-full bg-red-50 border border-red-200 rounded-xl p-4 text-left">
                      <p className="text-xs font-tertiary uppercase tracking-[1px] text-red-600 mb-2">Failed rows</p>
                      {importResult.failures!.map((f, i) => (
                        <p key={i} className="text-xs text-red-700">{f.employee_id}: {f.error}</p>
                      ))}
                    </div>
                  )}
                  <button onClick={() => { setImportPanel(false); resetImport(); }}
                    className="mt-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl hover:bg-accent/90 transition-colors">
                    Done
                  </button>
                </div>
              )}

              {!importDone && (
                <>
                  {/* Step 1 — Template download hint */}
                  <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <FaTable className="text-blue-500 text-sm mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-blue-900">Use the template for best results</p>
                      <p className="text-xs text-blue-700 mt-0.5">
                        Required columns: <code className="bg-blue-100 px-1 rounded">employee_id</code>,{' '}
                        <code className="bg-blue-100 px-1 rounded">email</code>. All others are optional.
                      </p>
                    </div>
                    <button
                      onClick={() => api.downloadEmployeeTemplate()}
                      className="shrink-0 flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] border border-blue-300 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap">
                      <FaDownload className="text-[9px]" /> Template
                    </button>
                  </div>

                  {/* Step 2 — Drop zone */}
                  {!importResult && (
                    <div
                      onDragOver={e => { e.preventDefault(); setImportDragOver(true); }}
                      onDragLeave={() => setImportDragOver(false)}
                      onDrop={e => {
                        e.preventDefault(); setImportDragOver(false);
                        const f = e.dataTransfer.files[0];
                        if (f) handleImportFile(f);
                      }}
                      onClick={() => importFileRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center gap-3 cursor-pointer transition-colors ${
                        importDragOver ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-accent/50 bg-gray-50'
                      }`}>
                      {importLoading
                        ? <>
                            <FaSpinner className="animate-spin text-accent text-3xl" />
                            <p className="text-sm text-gray-500">Parsing file…</p>
                          </>
                        : <>
                            <FaUpload className="text-gray-300 text-3xl" />
                            <p className="text-sm font-medium text-gray-600">
                              {importDragOver ? 'Drop file here' : 'Click or drag & drop to upload'}
                            </p>
                            <p className="text-xs text-gray-400">.csv or .xlsx — max 10 MB</p>
                          </>
                      }
                      <input
                        ref={importFileRef}
                        type="file"
                        accept=".csv,.xlsx,.xls"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) handleImportFile(f);
                        }}
                      />
                    </div>
                  )}

                  {/* Error banner */}
                  {importError && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
                      <FaExclamationTriangle className="text-red-500 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm text-red-700">{importError}</p>
                      </div>
                      <button onClick={() => setImportError(null)}><FaTimes className="text-red-400" /></button>
                    </div>
                  )}

                  {/* Preview results */}
                  {importResult && importResult.preview && (
                    <div className="space-y-4">
                      {/* Summary bar */}
                      <div className="flex flex-wrap gap-3">
                        {[
                          { label: 'Total rows',  value: importResult.total_rows, color: 'text-gray-700 bg-gray-100'     },
                          { label: 'Will create', value: importResult.to_create,  color: 'text-emerald-700 bg-emerald-100' },
                          { label: 'Will update', value: importResult.to_update,  color: 'text-blue-700 bg-blue-100'       },
                          { label: 'Errors',      value: importResult.errors,     color: importResult.errors > 0 ? 'text-red-700 bg-red-100' : 'text-gray-400 bg-gray-100' },
                        ].map(s => (
                          <div key={s.label} className={`flex items-center gap-2 rounded-xl px-4 py-2 ${s.color}`}>
                            <span className="font-primary text-xl">{s.value}</span>
                            <span className="text-xs font-tertiary uppercase tracking-[1px]">{s.label}</span>
                          </div>
                        ))}
                        <button
                          onClick={() => { setImportResult(null); setImportFile(null); }}
                          className="ml-auto flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] text-gray-500 hover:text-gray-700 border border-gray-200 hover:border-gray-400 px-3 py-2 rounded-xl transition-colors">
                          <FaTimes className="text-[9px]" /> Change file
                        </button>
                      </div>

                      {/* Row table */}
                      <div className="border border-gray-200 rounded-xl overflow-hidden">
                        <div className="overflow-x-auto max-h-64">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-gray-50 text-left">
                                {['Row', 'ID', 'Name', 'Email', 'Department', 'Position', 'Hire Date', 'Action', 'Status'].map(h => (
                                  <th key={h} className="px-3 py-2 text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 whitespace-nowrap">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                              {importResult.rows.map((r: EmployeeImportPreviewRow) => (
                                <tr key={r.row} className={r.errors.length > 0 ? 'bg-red-50' : ''}>
                                  <td className="px-3 py-2 text-gray-400">{r.row}</td>
                                  <td className="px-3 py-2 font-mono text-gray-700">{r.employee_id}</td>
                                  <td className="px-3 py-2 text-gray-700">{r.name}</td>
                                  <td className="px-3 py-2 text-gray-500">{r.email}</td>
                                  <td className="px-3 py-2 text-gray-500">{r.department}</td>
                                  <td className="px-3 py-2 text-gray-500">{r.position}</td>
                                  <td className="px-3 py-2 text-gray-500">{r.hire_date}</td>
                                  <td className="px-3 py-2">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-tertiary uppercase tracking-[0.5px] ${
                                      r.action === 'create' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                                    }`}>
                                      {r.action === 'create' ? '+ create' : '↻ update'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2">
                                    {r.errors.length > 0
                                      ? <span className="flex items-center gap-1 text-red-600" title={r.errors.join('; ')}>
                                          <FaExclamationTriangle className="text-[9px]" />
                                          {r.errors[0]}
                                        </span>
                                      : <FaCheckCircle className="text-emerald-400" />
                                    }
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {importResult.errors > 0 && (
                        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
                          <FaExclamationTriangle className="text-amber-500 shrink-0 mt-0.5" />
                          <p className="text-xs text-amber-700">
                            {importResult.errors} row{importResult.errors > 1 ? 's have' : ' has'} errors and will be skipped.
                            Fix the file and re-upload to include them.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal footer */}
            {!importDone && importResult?.preview && (
              <div className="shrink-0 px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
                <p className="text-xs text-gray-400 font-tertiary">
                  {importResult.to_create + importResult.to_update} row{(importResult.to_create + importResult.to_update) !== 1 ? 's' : ''} will be imported
                  {importResult.errors > 0 && ` · ${importResult.errors} skipped`}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => { setImportPanel(false); resetImport(); }}
                    className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors">
                    Cancel
                  </button>
                  <button
                    onClick={handleImportCommit}
                    disabled={importCommitting || (importResult.to_create + importResult.to_update) === 0}
                    className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl hover:bg-accent/90 disabled:opacity-50 transition-colors">
                    {importCommitting
                      ? <><FaSpinner className="animate-spin text-xs" /> Importing…</>
                      : <><FaCheck className="text-xs" /> Import {importResult.to_create + importResult.to_update} employees</>
                    }
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Quick View Modal */}
      <EmployeeQuickView
        employee={quickView}
        onClose={() => setQuickView(null)}
        onEdit={() => {
          setSelected(quickView);
          setQuickView(null);
          setPanel('edit');
        }}
        onDocs={() => {
          if (quickView) openDocs(quickView);
          setQuickView(null);
        }}
        onToggleStatus={(emp) => {
          toggleEmployeeStatus(emp.id);
          setQuickView(null);
        }}
        onDelete={(emp) => {
          if (window.confirm(`Delete ${emp.name}? This action cannot be undone.`)) {
            // Add delete API call here
            console.log('Delete employee:', emp);
            setQuickView(null);
          }
        }}
        onPrintIdCard={(emp) => {
          navigate('/admin/hr-id-card', { state: { employee: emp } });
          setQuickView(null);
        }}
        onExportData={(emp) => {
          console.log('Export data for:', emp);
          // Add export functionality
        }}
        onSendMessage={(emp) => {
          console.log('Send message to:', emp);
          // Add messaging functionality
        }}
        onResetPassword={(emp) => {
          if (window.confirm(`Reset password for ${emp.name}?`)) {
            console.log('Reset password for:', emp);
            // Add password reset API call
          }
        }}
        onUpdatePhoto={(emp) => {
          setSelected(emp);
          setQuickView(null);
          setPanel('edit');
          // Scroll to photo section
        }}
      />

    </div>
  );
}
