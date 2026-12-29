/**
 * HREmployeeProfile — Employee self-registration & profile edit page.
 * Allows an employee (linked by their user account) to view and update
 * their own profile information. Admins can also open this for any employee.
 */
import { useState, useRef } from 'react';
import { useHR } from '../../context/HRContext';
import {
  FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt, FaSave, FaCamera,
  FaCheckCircle, FaExclamationCircle, FaTimes, FaEdit, FaSpinner,
  FaIdCard, FaPhoneAlt, FaHome, FaBirthdayCake, FaVenusMars,
  FaTint, FaRing, FaPray, FaFlag, FaAccessibleIcon, FaTelegram,
  FaFingerprint, FaCreditCard, FaLock, FaUnlockAlt,
} from 'react-icons/fa';
import type { Employee } from '../../types/hr';

const iCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-all bg-white';
const eCls = 'w-full border-2 border-red-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500 bg-red-50';
const rCls = 'w-full border border-gray-100 rounded-xl px-4 py-2.5 text-sm bg-gray-50 text-gray-400 cursor-not-allowed select-none';

function FR({ label, children, error, hint }: {
  label: string; children: React.ReactNode; error?: string; hint?: string;
}) {
  return (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      {children}
      {error && <p className="flex items-center gap-1 mt-1 text-xs text-red-600"><FaExclamationCircle className="text-[9px]" />{error}</p>}
      {hint && !error && <p className="text-[10px] text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function Section({ title, icon: Icon, children }: {
  title: string; icon: React.ElementType; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-gray-50">
        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
          <Icon className="text-accent text-sm" />
        </div>
        <h3 className="font-primary text-base text-gray-900">{title}</h3>
      </div>
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}


interface ProfileForm {
  // Self-editable fields
  phone: string; phoneAlt: string; workPhoneExt: string;
  personalEmail: string; address: string; subCityZone: string;
  emergencyContactName: string; emergencyContactPhone: string;
  telegramChatId: string;
  // Read-only for display
  maritalStatus: string; religion: string; bloodType: string;
  disabilityStatus: boolean;
}

interface Props {
  /** If provided, admin is editing this specific employee. Otherwise uses the
   *  first employee in context as "logged-in employee" (demo mode). */
  employeeId?: number;
  onClose?: () => void;
}

export default function HREmployeeProfile({ employeeId, onClose }: Props) {
  const { employees, updateEmployee } = useHR();
  const photoRef = useRef<HTMLInputElement>(null);

  // Resolve employee — if id given use that, else first active employee (demo)
  const emp: Employee | undefined = employeeId
    ? employees.find(e => e.id === employeeId)
    : employees.find(e => e.status === 'active') ?? employees[0];

  const [saving,      setSaving]      = useState(false);
  const [saved,       setSaved]       = useState(false);
  const [photoUpl,    setPhotoUpl]    = useState(false);
  const [errors,      setErrors]      = useState<Partial<Record<keyof ProfileForm, string>>>({});
  const [flash,       setFlash]       = useState('');

  const [form, setForm] = useState<ProfileForm>({
    phone:                emp?.phone                ?? '',
    phoneAlt:             emp?.phoneAlt             ?? '',
    workPhoneExt:         emp?.workPhoneExt         ?? '',
    personalEmail:        emp?.personalEmail        ?? '',
    address:              emp?.address              ?? '',
    subCityZone:          emp?.subCityZone          ?? '',
    emergencyContactName: emp?.emergencyContactName ?? '',
    emergencyContactPhone:emp?.emergencyContactPhone?? '',
    telegramChatId:       emp?.telegramChatId       ?? '',
    maritalStatus:        emp?.maritalStatus        ?? '',
    religion:             emp?.religion             ?? '',
    bloodType:            emp?.bloodType            ?? '',
    disabilityStatus:     emp?.disabilityStatus     ?? false,
  });

  const set = (k: keyof ProfileForm, v: string | boolean) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(p => ({ ...p, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof ProfileForm, string>> = {};
    if (form.phone && !form.phone.startsWith('+'))
      e.phone = 'Phone must start with + (e.g. +251)';
    if (form.phoneAlt && !form.phoneAlt.startsWith('+'))
      e.phoneAlt = 'Alt phone must start with +';
    if (form.emergencyContactPhone && !form.emergencyContactPhone.startsWith('+'))
      e.emergencyContactPhone = 'Emergency phone must start with +';
    if (form.personalEmail && !form.personalEmail.includes('@'))
      e.personalEmail = 'Enter a valid email address';
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    if (!emp) return;
    setSaving(true);
    updateEmployee(emp.id, {
      phone: form.phone, phoneAlt: form.phoneAlt, workPhoneExt: form.workPhoneExt,
      personalEmail: form.personalEmail, address: form.address,
      subCityZone: form.subCityZone,
      emergencyContactName: form.emergencyContactName,
      emergencyContactPhone: form.emergencyContactPhone,
      telegramChatId: form.telegramChatId,
    });
    // Also call the staff profile PATCH endpoint
    try {
      const tok = localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
      await fetch('/api/v1/hr/staff/profile/', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: form.phone, address: form.address, telegram_chat_id: form.telegramChatId }),
      });
    } catch { /* silently ignore if API unreachable */ }
    setSaving(false); setSaved(true);
    setFlash('Profile saved successfully!');
    setTimeout(() => { setSaved(false); setFlash(''); }, 3000);
  };

  const handlePhoto = async (file: File) => {
    if (!emp || !file.type.startsWith('image/')) return;
    setPhotoUpl(true);
    const blobUrl = URL.createObjectURL(file);
    updateEmployee(emp.id, { photo: blobUrl });
    try {
      const fd = new FormData(); fd.append('photo', file);
      const tok = localStorage.getItem('abh_access_token') || localStorage.getItem('token') || '';
      const r = await fetch(`/api/v1/hr/employees/${emp.id}/`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${tok}` }, body: fd,
      });
      if (r.ok) { const d = await r.json(); if (d.photo_url) updateEmployee(emp.id, { photo: d.photo_url }); }
    } catch { /* keep blob */ }
    setPhotoUpl(false);
  };

  if (!emp) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <FaUser className="text-gray-200 text-6xl" />
      <p className="text-gray-400">No employee profile found.</p>
    </div>
  );


  return (
    <div className="flex flex-col -m-6 lg:-m-8 min-h-full">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100 flex items-center justify-between">
        <div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
          <h1 className="font-primary text-2xl text-gray-900">My Profile</h1>
          <p className="text-sm text-gray-400 mt-0.5">Update your contact details and preferences</p>
        </div>
        <div className="flex items-center gap-3">
          {onClose && (
            <button onClick={onClose}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-700 border border-gray-200 px-4 py-2 rounded-xl transition-colors">
              <FaTimes className="text-xs" /> Close
            </button>
          )}
          <button onClick={handleSave} disabled={saving}
            className={`flex items-center gap-2 text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl transition-colors shadow-sm disabled:opacity-60
              ${saved ? 'bg-emerald-500' : 'bg-accent hover:bg-accent/90'}`}>
            {saving ? <FaSpinner className="animate-spin text-xs" /> : saved ? <FaCheckCircle className="text-xs" /> : <FaSave className="text-xs" />}
            {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-8 bg-gray-50">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Profile Photo Card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-6">
            <div className="relative shrink-0 group cursor-pointer" onClick={() => !photoUpl && photoRef.current?.click()}>
              <div className="w-24 h-24 rounded-full overflow-hidden bg-accent/10 flex items-center justify-center border-4 border-white shadow-lg ring-2 ring-accent/20">
                {emp.photo
                  ? <img src={emp.photo} alt={emp.name} className="w-full h-full object-cover" />
                  : <FaUser className="text-accent text-4xl" />}
              </div>
              <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {photoUpl ? <FaSpinner className="text-white text-xl animate-spin" /> : <FaCamera className="text-white text-xl" />}
              </div>
              <div className="absolute bottom-0 right-0 w-7 h-7 bg-accent rounded-full flex items-center justify-center shadow border-2 border-white">
                <FaCamera className="text-white text-[10px]" />
              </div>
              <input ref={photoRef} type="file" accept="image/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handlePhoto(f); e.target.value = ''; }} />
            </div>
            <div>
              <h2 className="font-primary text-xl text-gray-900">{emp.name}</h2>
              <p className="text-sm text-gray-500">{emp.positionTitle} · {emp.departmentName}</p>
              <p className="text-xs text-gray-400 mt-1">{emp.employeeId}</p>
              <div className={`mt-2 inline-flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1 rounded-full
                ${emp.status==='active'?'bg-emerald-100 text-emerald-700':'bg-gray-100 text-gray-500'}`}>
                {emp.status.replace('_',' ')}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs text-gray-400 border border-gray-200 rounded-xl px-3 py-2">
              <FaLock className="text-amber-400 text-xs" />
              <span>Identity fields are locked — contact HR to update</span>
            </div>
          </div>

          {/* Read-only identity info */}
          <Section title="Identity (Read-only)" icon={FaIdCard}>
            <FR label="Full Name"><input value={emp.name} readOnly className={rCls} /></FR>
            <FR label="Employee ID"><input value={emp.employeeId} readOnly className={rCls} /></FR>
            <FR label="Gender">
              <div className="flex items-center gap-2">
                <FaVenusMars className="text-gray-300 text-xs shrink-0" />
                <input value={emp.gender ? emp.gender.charAt(0).toUpperCase()+emp.gender.slice(1) : '—'} readOnly className={rCls} />
              </div>
            </FR>
            <FR label="Date of Birth">
              <div className="flex items-center gap-2">
                <FaBirthdayCake className="text-gray-300 text-xs shrink-0" />
                <input value={emp.dob || '—'} readOnly className={rCls} />
              </div>
            </FR>
            <FR label="Nationality">
              <div className="flex items-center gap-2">
                <FaFlag className="text-gray-300 text-xs shrink-0" />
                <input value={emp.nationality || '—'} readOnly className={rCls} />
              </div>
            </FR>
            <FR label="Work Email">
              <div className="flex items-center gap-2">
                <FaEnvelope className="text-gray-300 text-xs shrink-0" />
                <input value={emp.email} readOnly className={rCls} />
              </div>
            </FR>
          </Section>

          {/* Editable contact info */}
          <Section title="Contact Information" icon={FaPhone}>
            <FR label="Mobile Phone" error={errors.phone} hint="Format: +251911...">
              <div className="flex items-center gap-2">
                <FaPhone className="text-gray-300 text-xs shrink-0" />
                <input value={form.phone} onChange={e=>set('phone',e.target.value)} className={errors.phone?eCls:iCls} placeholder="+251..." />
              </div>
            </FR>
            <FR label="Alternative Phone" error={errors.phoneAlt}>
              <div className="flex items-center gap-2">
                <FaPhoneAlt className="text-gray-300 text-xs shrink-0" />
                <input value={form.phoneAlt} onChange={e=>set('phoneAlt',e.target.value)} className={errors.phoneAlt?eCls:iCls} placeholder="+251..." />
              </div>
            </FR>
            <FR label="Work Phone Extension">
              <input value={form.workPhoneExt} onChange={e=>set('workPhoneExt',e.target.value)} className={iCls} placeholder="e.g. 201" />
            </FR>
            <FR label="Personal Email" error={errors.personalEmail}>
              <div className="flex items-center gap-2">
                <FaEnvelope className="text-gray-300 text-xs shrink-0" />
                <input type="email" value={form.personalEmail} onChange={e=>set('personalEmail',e.target.value)} className={errors.personalEmail?eCls:iCls} placeholder="personal@email.com" />
              </div>
            </FR>
            <div className="sm:col-span-2">
              <FR label="Home Address">
                <div className="flex items-start gap-2">
                  <FaHome className="text-gray-300 text-xs mt-3 shrink-0" />
                  <textarea value={form.address} onChange={e=>set('address',e.target.value)} rows={2} className={`${iCls} resize-none`} placeholder="Full address" />
                </div>
              </FR>
            </div>
            <FR label="Sub-City / Zone">
              <div className="flex items-center gap-2">
                <FaMapMarkerAlt className="text-gray-300 text-xs shrink-0" />
                <input value={form.subCityZone} onChange={e=>set('subCityZone',e.target.value)} className={iCls} placeholder="e.g. Bole, Addis Ababa" />
              </div>
            </FR>
          </Section>

          {/* Emergency contact */}
          <Section title="Emergency Contact" icon={FaPhone}>
            <FR label="Contact Name">
              <div className="flex items-center gap-2">
                <FaUser className="text-gray-300 text-xs shrink-0" />
                <input value={form.emergencyContactName} onChange={e=>set('emergencyContactName',e.target.value)} className={iCls} placeholder="Full name" />
              </div>
            </FR>
            <FR label="Contact Phone" error={errors.emergencyContactPhone}>
              <div className="flex items-center gap-2">
                <FaPhoneAlt className="text-gray-300 text-xs shrink-0" />
                <input value={form.emergencyContactPhone} onChange={e=>set('emergencyContactPhone',e.target.value)} className={errors.emergencyContactPhone?eCls:iCls} placeholder="+251..." />
              </div>
            </FR>
          </Section>

          {/* Notifications */}
          <Section title="Notifications & Access" icon={FaTelegram}>
            <FR label="Telegram Chat ID" hint="Used for shift alerts and payslip notifications">
              <div className="flex items-center gap-2">
                <FaTelegram className="text-blue-400 text-sm shrink-0" />
                <input value={form.telegramChatId} onChange={e=>set('telegramChatId',e.target.value)} className={iCls} placeholder="Your Telegram chat ID" />
              </div>
            </FR>
            <div>
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Biometric Status</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <FaFingerprint className={`text-sm ${emp.fingerprintId ? 'text-emerald-500' : 'text-gray-300'}`} />
                  <span className={emp.fingerprintId ? 'text-emerald-700' : 'text-gray-400'}>
                    Fingerprint: {emp.fingerprintId || 'Not registered'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <FaCreditCard className={`text-sm ${emp.rfidCard ? 'text-emerald-500' : 'text-gray-300'}`} />
                  <span className={emp.rfidCard ? 'text-emerald-700' : 'text-gray-400'}>
                    RFID Card: {emp.rfidCard || 'Not assigned'}
                  </span>
                </div>
              </div>
            </div>
          </Section>

          {/* Bottom save bar */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-4 flex items-center justify-between gap-4">
            <p className="text-xs text-gray-400">
              <FaUnlockAlt className="inline text-[10px] mr-1 text-emerald-400" />
              You can update contact, address, and notification fields. For identity changes contact HR.
            </p>
            <button onClick={handleSave} disabled={saving}
              className={`flex items-center gap-2 text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl transition-colors shadow-sm disabled:opacity-60
                ${saved ? 'bg-emerald-500' : 'bg-accent hover:bg-accent/90'}`}>
              {saving ? <FaSpinner className="animate-spin text-xs" /> : saved ? <FaCheckCircle className="text-xs" /> : <FaSave className="text-xs" />}
              {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
            </button>
          </div>

        </div>
      </div>

      {/* Save flash */}
      {flash && (
        <div className="fixed bottom-6 right-6 z-[400] flex items-center gap-3 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl text-sm font-medium">
          <FaCheckCircle className="text-lg" /> {flash}
        </div>
      )}
    </div>
  );
}
