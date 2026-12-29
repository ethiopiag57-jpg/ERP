/**
 * AdminRolePermissions — Enhanced Role & Permission Management
 * Full role matrix with user counts, module groupings, live save feedback.
 */
import { useState, useEffect, useMemo } from 'react';
import {
  FaShieldAlt, FaPlus, FaTrash, FaSync, FaSave, FaCheck, FaTimes,
  FaUsers, FaUserTie, FaConciergeBell, FaUtensils, FaIdCard,
  FaUserShield, FaChevronDown, FaChevronUp, FaLock, FaUnlock,
  FaEye, FaInfoCircle, FaSearch, FaUserEdit, FaExchangeAlt,
  FaBolt,
} from 'react-icons/fa';
import * as api from '../../api';
import { useBooking } from '../../context/BookingContext';
import type { ApiUser } from '../../api';

// ── Role meta ──────────────────────────────────────────────────────────────────
const ROLE_META: Record<string, {
  color: string; bg: string; border: string; icon: React.ElementType;
  desc: string; builtin: boolean; portal: string;
}> = {
  admin:                { color:'text-accent',      bg:'bg-accent/10',     border:'border-accent/30',     icon:FaUserShield,   desc:'Full system access — configuration & management only (no hotel ops)',  builtin:true,  portal:'/admin' },
  front_office_manager: { color:'text-blue-600',    bg:'bg-blue-50',       border:'border-blue-200',      icon:FaUserTie,      desc:'Dashboard, bookings, rooms, guests, analytics, reports + self-service', builtin:true,  portal:'/admin' },
  manager:              { color:'text-indigo-600',  bg:'bg-indigo-50',     border:'border-indigo-200',    icon:FaUserTie,      desc:'Same as Front Office Manager — full hotel ops + self-service',          builtin:true,  portal:'/admin' },
  receptionist:         { color:'text-green-600',   bg:'bg-green-50',      border:'border-green-200',     icon:FaConciergeBell,desc:'Front office, bookings and guest management + self-service',             builtin:true,  portal:'/admin/front-office' },
  restaurant_manager:   { color:'text-orange-600',  bg:'bg-orange-50',     border:'border-orange-200',    icon:FaUtensils,     desc:'Menu, tables, orders, QR codes and restaurant reports + self-service',  builtin:true,  portal:'/admin/restaurant-orders' },
  hr_manager:           { color:'text-purple-600',  bg:'bg-purple-50',     border:'border-purple-200',    icon:FaIdCard,       desc:'Full HR module — employees, attendance, payroll, training + self-service',builtin:true,  portal:'/admin/hr' },
  hr_officer:           { color:'text-violet-600',  bg:'bg-violet-50',     border:'border-violet-200',    icon:FaIdCard,       desc:'HR operations — employees, attendance, leaves, shifts + self-service',   builtin:true,  portal:'/admin/hr' },
  staff:                { color:'text-teal-600',    bg:'bg-teal-50',       border:'border-teal-200',      icon:FaUsers,        desc:'Employee self-service ONLY — My Leave & My Profile (no hotel ops)',      builtin:true,  portal:'/admin/my-leave' },
  guest:                { color:'text-gray-500',    bg:'bg-gray-50',       border:'border-gray-200',      icon:FaUsers,        desc:'Hotel guests — /guest portal only, NO access to /admin/* at all',        builtin:true,  portal:'/guest' },
};

const ROLE_COLORS = [
  'text-pink-600', 'text-cyan-600', 'text-lime-600', 'text-rose-600', 'text-sky-600',
];

function getRoleMeta(role: string, idx = 0) {
  return ROLE_META[role] ?? {
    color: ROLE_COLORS[idx % ROLE_COLORS.length],
    bg: 'bg-gray-50', border: 'border-gray-200',
    icon: FaShieldAlt,
    desc: 'Custom role',
    builtin: false,
    portal: '/admin',
  };
}

interface RolePermission {
  role: string; role_display: string;
  permissions: string[]; permission_count: number;
}

// ── Static frontend page access matrix (mirrors PrivateRoute.tsx exactly) ────
const FRONTEND_ACCESS: Record<string, string[]> = {
  admin:                ['All system & config pages — full admin portal'],
  front_office_manager: ['Dashboard','Front Office','Bookings','Guests','Rooms','Packages','Press & Awards','Analytics','Reports','My Leave','My Profile'],
  manager:              ['Dashboard','Front Office','Bookings','Guests','Rooms','Packages','Press & Awards','Analytics','Reports','My Leave','My Profile'],
  receptionist:         ['Front Office','Bookings','Guests','Rooms','Packages','My Leave','My Profile'],
  restaurant_manager:   ['Menu','Tables','Orders','QR Codes','Restaurant Reports','Restaurant Settings','My Leave','My Profile'],
  hr_manager:           ['HR Dashboard','Employees','Attendance','Live Monitor','Fingerprint','Leave','HR Reports','Shifts','Payroll','Training','Onboarding','HR Analytics','Documents','Recruitment','My Leave','My Profile'],
  hr_officer:           ['HR Dashboard','Employees','Attendance','Live Monitor','Leave','HR Reports','Shifts','Documents','Recruitment','My Leave','My Profile'],
  staff:                ['My Leave','My Profile'],
  guest:                ['Bookings','Reviews','Profile'],
};

// ── Permission Presets ────────────────────────────────────────────────────────
// Quick-apply bundles — one click loads a sensible default set of permissions.
const PERMISSION_PRESETS: Record<string, { label: string; color: string; permissions: string[] }> = {
  front_office_full: {
    label: 'Front Office (Full)',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    permissions: [
      'bookings.view','bookings.create','bookings.edit','bookings.delete',
      'bookings.checkin','bookings.checkout',
      'rooms.view','rooms.create','rooms.edit','rooms.delete','rooms.availability',
      'packages.view','packages.manage',
      'press_awards.view','press_awards.manage',
      'guests.view','guests.create','guests.edit','guests.delete',
      'reports.view','reports.export',
      'analytics.view',
      'hr.leave.self_service','hr.profile.self_service',
    ],
  },
  front_office_receptionist: {
    label: 'Front Office (Receptionist)',
    color: 'bg-green-100 text-green-700 border-green-200',
    permissions: [
      'bookings.view','bookings.create','bookings.edit',
      'bookings.checkin','bookings.checkout',
      'rooms.view','rooms.availability',
      'packages.view',
      'guests.view','guests.create','guests.edit',
      'hr.leave.self_service','hr.profile.self_service',
    ],
  },
  restaurant_full: {
    label: 'Restaurant (Full)',
    color: 'bg-orange-100 text-orange-700 border-orange-200',
    permissions: [
      'restaurant.view',
      'restaurant.menu.view','restaurant.menu.manage',
      'restaurant.orders.view','restaurant.orders.manage',
      'restaurant.tables.view','restaurant.tables.manage',
      'reports.view','reports.export',
      'hr.leave.self_service','hr.profile.self_service',
    ],
  },
  hr_full: {
    label: 'HR (Full)',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    permissions: [
      'hr.view',
      'hr.employees.view','hr.employees.create','hr.employees.edit','hr.employees.delete',
      'hr.attendance.view','hr.attendance.manage',
      'hr.leaves.view','hr.leaves.approve',
      'hr.shifts.view','hr.shifts.manage',
      'hr.payroll.view','hr.payroll.process',
      'hr.calendar.view',
      'hr.devices.view','hr.devices.manage',
      'hr.training.view','hr.training.create','hr.training.edit','hr.training.delete','hr.training.track',
      'hr.performance.view','hr.performance.create','hr.performance.edit','hr.performance.delete','hr.performance.submit',
      'hr.onboarding.view','hr.onboarding.create','hr.onboarding.edit','hr.onboarding.delete','hr.onboarding.track',
      'hr.documents.view','hr.documents.upload','hr.documents.delete','hr.documents.download',
      'hr.analytics.view','hr.access.manage',
      'hr.recruitment.view','hr.recruitment.requisition','hr.recruitment.vacancy',
      'hr.recruitment.screen','hr.recruitment.assess','hr.recruitment.offer','hr.recruitment.convert',
      'hr.leave.self_service','hr.profile.self_service',
    ],
  },
  hr_officer: {
    label: 'HR Officer',
    color: 'bg-violet-100 text-violet-700 border-violet-200',
    permissions: [
      'hr.view',
      'hr.employees.view','hr.employees.edit',
      'hr.attendance.view','hr.attendance.manage',
      'hr.leaves.view','hr.leaves.approve',
      'hr.shifts.view',
      'hr.documents.view','hr.documents.upload','hr.documents.download',
      'hr.recruitment.view','hr.recruitment.screen',
      'hr.leave.self_service','hr.profile.self_service',
    ],
  },
  self_service_only: {
    label: 'Self-Service Only',
    color: 'bg-teal-100 text-teal-700 border-teal-200',
    permissions: [
      'hr.leave.self_service','hr.profile.self_service',
    ],
  },
};

// ── Module permission badges ───────────────────────────────────────────────────
const MODULE_COLORS: Record<string, string> = {
  bookings:   'bg-blue-100 text-blue-700',
  rooms:      'bg-green-100 text-green-700',
  guests:     'bg-purple-100 text-purple-700',
  analytics:  'bg-amber-100 text-amber-700',
  reports:    'bg-pink-100 text-pink-700',
  staff:      'bg-gray-100 text-gray-700',
  hr:         'bg-violet-100 text-violet-700',
  restaurant: 'bg-orange-100 text-orange-700',
  settings:   'bg-slate-100 text-slate-700',
  system:     'bg-red-100 text-red-700',
};

function moduleColor(mod: string) {
  const key = Object.keys(MODULE_COLORS).find(k => mod.toLowerCase().includes(k));
  return key ? MODULE_COLORS[key] : 'bg-gray-100 text-gray-600';
}

export default function AdminRolePermissions() {
  const { refreshRolePermissions } = useBooking();
  const [roles,      setRoles]      = useState<RolePermission[]>([]);
  const [available,  setAvailable]  = useState<Record<string, string>>({});
  const [grouped,    setGrouped]    = useState<Record<string, Array<{ key: string; label: string }>>>({});
  const [loading,    setLoading]    = useState(true);
  const [selected,   setSelected]   = useState<string | null>(null);
  const [editing,    setEditing]    = useState<string[]>([]);
  const [saving,     setSaving]     = useState(false);
  const [saveMsg,    setSaveMsg]    = useState('');
  const [saveErr,    setSaveErr]    = useState('');
  const [search,     setSearch]     = useState('');
  const [collapsed,  setCollapsed]  = useState<Set<string>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [newKey,     setNewKey]     = useState('');
  const [newDisplay, setNewDisplay] = useState('');
  const [creating,   setCreating]   = useState(false);
  const [showMatrix, setShowMatrix] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  // ── Users tab state ───────────────────────────────────────────────────────
  const [editorTab,    setEditorTab]    = useState<'permissions' | 'users'>('permissions');
  const [allUsers,     setAllUsers]     = useState<ApiUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch,   setUserSearch]   = useState('');
  const [changingRole, setChangingRole] = useState<number | null>(null);

  useEffect(() => { load(); }, []);

  function load() {
    setLoading(true);
    Promise.all([api.getRolePermissions(), api.getAvailablePermissions()])
      .then(([rd, pd]) => {
        setRoles(rd.roles);
        setAvailable(rd.available_permissions);
        setGrouped(pd.grouped);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  function loadUsers() {
    setUsersLoading(true);
    api.fetchAdminUsers()
      .then(data => setAllUsers(data.results ?? []))
      .catch(() => {})
      .finally(() => setUsersLoading(false));
  }

  function selectRole(role: string) {
    const r = roles.find(x => x.role === role);
    if (r) {
      setSelected(role);
      setEditing([...r.permissions]);
      setSaveMsg(''); setSaveErr('');
      setEditorTab('permissions');
      setUserSearch('');
    }
  }

  async function changeUserRole(userId: number, newRole: string) {
    setChangingRole(userId);
    try {
      await api.updateAdminUser(userId, { role: newRole as ApiUser['role'] });
      setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole as ApiUser['role'] } : u));
      await refreshRolePermissions();
    } catch { setSaveErr('Failed to change user role'); }
    finally { setChangingRole(null); }
  }

  function toggle(key: string) {
    setEditing(p => p.includes(key) ? p.filter(x => x !== key) : [...p, key]);
  }

  function toggleModule(modPerms: { key: string }[]) {
    const keys = modPerms.map(p => p.key);
    const allOn = keys.every(k => editing.includes(k));
    setEditing(p => allOn ? p.filter(k => !keys.includes(k)) : [...new Set([...p, ...keys])]);
  }

  function toggleCollapse(mod: string) {
    setCollapsed(s => { const n = new Set(s); n.has(mod) ? n.delete(mod) : n.add(mod); return n; });
  }

  async function save() {
    if (!selected) return;
    setSaving(true); setSaveMsg(''); setSaveErr('');
    try {
      const data = await api.updateRolePermissions(selected, editing);
      setSaveMsg(`Saved — ${data.permission_count} permissions`);
      setRoles(p => p.map(r => r.role === selected ? { ...r, permissions: data.permissions, permission_count: data.permission_count } : r));
      // Broadcast to all tabs + force sidebar re-render immediately
      try { localStorage.setItem('abh_role_perms_ts', String(Date.now())); } catch { /* ignore */ }
      // Reload live permissions so sidebar updates immediately for any logged-in user
      await refreshRolePermissions();
      setTimeout(() => setSaveMsg(''), 3000);
    } catch (e: any) {
      setSaveErr(e?.body?.detail || 'Failed to save');
    } finally { setSaving(false); }
  }

  async function createRole() {
    if (!newKey || !newDisplay) return;
    setCreating(true);
    try {
      const data = await api.createRole(newKey, newDisplay, []);
      setRoles(p => [...p, { role: data.role, role_display: data.role_display, permissions: [], permission_count: 0 }]);
      setNewKey(''); setNewDisplay(''); setShowCreate(false);
      await refreshRolePermissions();
      setSaveMsg(`Role "${data.role_display}" created`);
      setTimeout(() => setSaveMsg(''), 3000);
    } catch (e: any) { setSaveErr(e?.body?.detail || 'Failed'); }
    finally { setCreating(false); }
  }

  async function deleteRole(role: string) {
    if (!window.confirm(`Delete role "${role}"? This cannot be undone.`)) return;
    try {
      await api.deleteRole(role);
      setRoles(p => p.filter(r => r.role !== role));
      if (selected === role) setSelected(null);
    } catch (e: any) { setSaveErr(e?.body?.detail || 'Failed to delete'); }
  }

  const selectedData = roles.find(r => r.role === selected);
  const builtIn = ['guest','receptionist','staff','hr_manager','hr_officer','front_office_manager','manager','restaurant_manager','admin'];

  const filteredGrouped = useMemo(() => {
    if (!search) return grouped;
    const q = search.toLowerCase();
    const result: typeof grouped = {};
    for (const [mod, perms] of Object.entries(grouped)) {
      const filtered = perms.filter(p => p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q));
      if (filtered.length) result[mod] = filtered;
    }
    return result;
  }, [grouped, search]);

  const totalAvail = Object.keys(available).length;

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-accent/30 border-t-accent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-400 font-tertiary uppercase tracking-[2px] text-xs">Loading roles…</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Access Control</p>
          <h1 className="font-primary text-3xl text-gray-900">Role Permissions</h1>
          <p className="text-gray-400 text-sm mt-1">{roles.length} roles · {totalAvail} available permissions</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowMatrix(m => !m)}
            className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 rounded-xl hover:border-accent/40 hover:text-accent transition-colors">
            <FaEye /> {showMatrix ? 'Hide Matrix' : 'Role Matrix'}
          </button>
          <button onClick={load} disabled={loading}
            className="flex items-center gap-2 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 rounded-xl hover:border-accent/40 hover:text-accent transition-colors">
            <FaSync className="text-[10px]" /> Refresh
          </button>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
            <FaPlus /> New Role
          </button>
        </div>
      </div>

      {/* ── Save / Error banner ── */}
      {saveMsg && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm">
          <FaCheck className="shrink-0" /> {saveMsg}
        </div>
      )}
      {saveErr && (
        <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 text-sm">
          <span><FaTimes className="inline mr-1" />{saveErr}</span>
          <button onClick={() => setSaveErr('')} className="text-red-400 hover:text-red-600"><FaTimes className="text-xs" /></button>
        </div>
      )}

      {/* ── Role Matrix ── */}
      {showMatrix && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="font-primary text-lg text-gray-800">Role Access Matrix</h3>
            <p className="text-xs text-gray-400 mt-0.5">What each role can access in the system</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 min-w-[160px]">Role</th>
                  <th className="px-4 py-3 text-left text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Pages / Portal</th>
                  <th className="px-4 py-3 text-center text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Perms</th>
                  <th className="px-4 py-3 text-left text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Login Destination</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r, i) => {
                  const meta = getRoleMeta(r.role, i);
                  const Icon = meta.icon;
                  const access = FRONTEND_ACCESS[r.role] ?? ['Custom role — configure permissions below'];
                  return (
                    <tr key={r.role} className="border-t border-gray-50 hover:bg-gray-50/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-xl ${meta.bg} ${meta.border} border flex items-center justify-center shrink-0`}>
                            <Icon className={`text-sm ${meta.color}`} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800 text-sm">{r.role_display}</p>
                            <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{r.role}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {access.slice(0, 6).map(a => (
                            <span key={a} className={`text-[10px] px-2 py-0.5 rounded-full font-tertiary ${moduleColor(a)}`}>{a}</span>
                          ))}
                          {access.length > 6 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-tertiary">+{access.length - 6} more</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-sm font-bold ${meta.color}`}>{r.permission_count}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 font-mono">{meta.portal}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Main split: roles list + editor ── */}
      <div className="grid lg:grid-cols-[300px_1fr] gap-6">

        {/* ── Role Cards ── */}
        <div className="space-y-2">
          <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 px-1 mb-3">Select Role to Edit</p>

          {/* Empty state — no roles yet */}
          {roles.length === 0 && (
            <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-8 flex flex-col items-center gap-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center">
                <FaShieldAlt className="text-2xl text-accent/60" />
              </div>
              <div>
                <p className="font-semibold text-gray-700 text-sm">No roles yet</p>
                <p className="text-xs text-gray-400 mt-1">Create your first role to start configuring permissions</p>
              </div>
              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
                <FaPlus /> Add Role
              </button>
            </div>
          )}

          {roles.map((r, i) => {
            const meta = getRoleMeta(r.role, i);
            const Icon = meta.icon;
            const isSelected = selected === r.role;
            const access = FRONTEND_ACCESS[r.role];
            return (
              <button key={r.role} onClick={() => selectRole(r.role)}
                className={`w-full text-left rounded-2xl border p-4 transition-all group ${
                  isSelected
                    ? `${meta.bg} ${meta.border} shadow-sm`
                    : 'bg-white border-gray-100 hover:border-gray-200 hover:shadow-sm'
                }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl ${meta.bg} ${meta.border} border flex items-center justify-center shrink-0`}>
                    <Icon className={`text-sm ${meta.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-semibold text-sm text-gray-800 truncate">{r.role_display}</p>
                      <span className={`text-[10px] font-bold shrink-0 ${meta.color}`}>{r.permission_count}p</span>
                    </div>
                    <p className="text-[10px] text-gray-400 truncate mt-0.5">{meta.desc}</p>
                  </div>
                  {!builtIn.includes(r.role) && (
                    <button onClick={e => { e.stopPropagation(); deleteRole(r.role); }}
                      className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg bg-red-50 text-red-400 hover:bg-red-100 flex items-center justify-center transition-all shrink-0">
                      <FaTrash className="text-[9px]" />
                    </button>
                  )}
                </div>
                {access && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {access.slice(0, 3).map(a => (
                      <span key={a} className={`text-[9px] px-1.5 py-0.5 rounded font-tertiary ${moduleColor(a)}`}>{a}</span>
                    ))}
                    {access.length > 3 && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-400 font-tertiary">+{access.length - 3}</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Permission Editor ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-300 gap-3">
              <FaShieldAlt className="text-5xl opacity-30" />
              <p className="font-primary text-lg text-gray-400">Select a role to configure</p>
              <p className="text-xs text-gray-300">Click any role on the left to edit its API permissions</p>
            </div>
          ) : (
            <>
              {/* Editor header */}
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="font-primary text-lg text-gray-800">{selectedData?.role_display}</h3>
                  <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400 mt-0.5">
                    {editing.length} / {totalAvail} permissions selected
                    {builtIn.includes(selected) && <span className="ml-2 text-amber-500">· Built-in role</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Tabs */}
                  <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
                    <button onClick={() => setEditorTab('permissions')}
                      className={`text-[10px] font-tertiary uppercase tracking-[1.5px] px-3 py-1.5 rounded-lg transition-all ${
                        editorTab === 'permissions' ? 'bg-white shadow-sm text-accent' : 'text-gray-400 hover:text-gray-600'
                      }`}>
                      Permissions
                    </button>
                    <button onClick={() => { setEditorTab('users'); if (!allUsers.length) loadUsers(); }}
                      className={`text-[10px] font-tertiary uppercase tracking-[1.5px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        editorTab === 'users' ? 'bg-white shadow-sm text-accent' : 'text-gray-400 hover:text-gray-600'
                      }`}>
                      <FaUsers className="text-[9px]" />
                      Users
                      <span className="bg-gray-200 text-gray-500 text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                        {allUsers.filter(u => u.role === selected).length}
                      </span>
                    </button>
                  </div>

                  {editorTab === 'permissions' && (
                    <>
                      {/* Search */}
                      <div className="relative">
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
                        <input value={search} onChange={e => setSearch(e.target.value)}
                          placeholder="Search permissions…"
                          className="pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-accent w-44" />
                      </div>
                      <button onClick={() => setShowPresets(p => !p)}
                        className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-2 rounded-xl border transition-colors ${
                          showPresets ? 'bg-amber-50 border-amber-300 text-amber-600' : 'border-gray-200 text-gray-400 hover:border-amber-300 hover:text-amber-500'
                        }`}>
                        <FaBolt className="text-[9px]" /> Presets
                      </button>
                      <button onClick={() => setEditing(Object.keys(available))}
                        className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400 hover:text-accent transition-colors px-2">All</button>
                      <button onClick={() => setEditing([])}
                        className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400 hover:text-red-500 transition-colors px-2">None</button>
                      <button onClick={save} disabled={saving}
                        className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50">
                        {saving ? <><span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</> : <><FaSave /> Save</>}
                      </button>
                    </>
                  )}

                  {editorTab === 'users' && (
                    <div className="relative">
                      <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
                      <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                        placeholder="Search users…"
                        className="pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-accent w-44" />
                    </div>
                  )}
                </div>
              </div>

              {/* ── Permission Presets Panel ── */}
              {editorTab === 'permissions' && showPresets && (
                <div className="mx-5 mt-4 bg-amber-50 border border-amber-200 rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-amber-100">
                    <FaBolt className="text-amber-500 text-sm" />
                    <p className="text-xs font-semibold text-amber-700">Quick Presets</p>
                    <p className="text-[10px] text-amber-500 ml-1">— load a sensible permission set in one click, then fine-tune</p>
                  </div>
                  <div className="p-3 flex flex-wrap gap-2">
                    {Object.entries(PERMISSION_PRESETS).map(([key, preset]) => {
                      const matchCount = preset.permissions.filter(p => editing.includes(p)).length;
                      const isActive   = matchCount === preset.permissions.length;
                      return (
                        <button
                          key={key}
                          onClick={() => {
                            setEditing(preset.permissions);
                            setSaveMsg('');
                            setSaveErr('');
                          }}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] font-tertiary uppercase tracking-[1px] transition-all ${
                            isActive
                              ? preset.color + ' shadow-sm font-bold'
                              : 'bg-white border-gray-200 text-gray-500 hover:border-amber-300 hover:text-amber-600'
                          }`}>
                          <FaBolt className="text-[9px]" />
                          {preset.label}
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/60' : 'bg-gray-100'}`}>
                            {preset.permissions.length}p
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="px-4 py-2 border-t border-amber-100 text-[10px] text-amber-500">
                    Applying a preset replaces the current selection. Hit <strong>Save</strong> to persist the changes.
                  </div>
                </div>
              )}

              {/* Tab content — Permissions */}
              {FRONTEND_ACCESS[selected] && (
                <div className={`mx-5 my-4 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 ${editorTab !== 'permissions' ? 'hidden' : ''}`}>
                  <div className="flex items-start gap-2">
                    <FaInfoCircle className="text-blue-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-blue-700 mb-1">Frontend Page Access for {selectedData?.role_display}</p>
                      <div className="flex flex-wrap gap-1">
                        {FRONTEND_ACCESS[selected].map(a => (
                          <span key={a} className={`text-[10px] px-2 py-0.5 rounded-full font-tertiary ${moduleColor(a)}`}>{a}</span>
                        ))}
                      </div>
                      <p className="text-[10px] text-blue-500 mt-1.5">
                        Page access is controlled by <code className="font-mono">PrivateRoute.tsx</code>. The checkboxes below control API-level backend permissions.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {editorTab === 'permissions' && (
                <div className="px-5 pb-5 max-h-[540px] overflow-y-auto space-y-3">
                  {Object.entries(filteredGrouped).map(([mod, perms]) => {
                    const isCollapsed = collapsed.has(mod);
                    const onCount = perms.filter(p => editing.includes(p.key)).length;
                    const allOn   = onCount === perms.length;
                    const someOn  = onCount > 0 && !allOn;
                    return (
                      <div key={mod} className="border border-gray-100 rounded-xl overflow-hidden">
                        <button onClick={() => toggleCollapse(mod)}
                          className="w-full flex items-center justify-between px-4 py-3 bg-gray-50/80 hover:bg-gray-100/80 transition-colors">
                          <div className="flex items-center gap-3">
                            <input type="checkbox" readOnly
                              checked={allOn} ref={el => { if (el) el.indeterminate = someOn; }}
                              onClick={e => { e.stopPropagation(); toggleModule(perms); }}
                              className="w-4 h-4 text-accent focus:ring-accent border-gray-300 rounded cursor-pointer" />
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-tertiary ${moduleColor(mod)}`}>
                              {mod.charAt(0).toUpperCase() + mod.slice(1)}
                            </span>
                            <span className="text-xs text-gray-500">{onCount}/{perms.length} selected</span>
                          </div>
                          {isCollapsed ? <FaChevronDown className="text-gray-300 text-xs" /> : <FaChevronUp className="text-gray-300 text-xs" />}
                        </button>
                        {!isCollapsed && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-0.5 p-2 bg-white">
                            {perms.map(perm => {
                              const on = editing.includes(perm.key);
                              return (
                                <label key={perm.key}
                                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                                    on ? 'bg-accent/5 border border-accent/20' : 'border border-transparent hover:bg-gray-50'}`}>
                                  <input type="checkbox" checked={on} onChange={() => toggle(perm.key)}
                                    className="w-4 h-4 text-accent focus:ring-accent border-gray-300 rounded shrink-0" />
                                  <div className="min-w-0">
                                    <span className="text-sm text-gray-700 block truncate">{perm.label}</span>
                                    <span className="text-[9px] text-gray-400 font-mono">{perm.key}</span>
                                  </div>
                                  {on ? <FaUnlock className="text-accent text-[10px] shrink-0 ml-auto" /> : <FaLock className="text-gray-200 text-[10px] shrink-0 ml-auto" />}
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {Object.keys(filteredGrouped).length === 0 && (
                    <p className="text-center py-8 text-gray-300 text-sm">No permissions match your search.</p>
                  )}
                </div>
              )}

              {/* Tab content — Users */}
              {editorTab === 'users' && (
                <div className="px-5 py-5 max-h-[620px] overflow-y-auto">
                  {usersLoading ? (
                    <div className="flex items-center justify-center py-12 gap-3 text-gray-400">
                      <FaSync className="animate-spin text-accent text-lg" />
                      <span className="text-sm font-tertiary uppercase tracking-[2px]">Loading users…</span>
                    </div>
                  ) : (() => {
                    const roleUsers  = allUsers.filter(u => u.role === selected);
                    const otherUsers = allUsers.filter(u => u.role !== selected && u.role !== 'guest');
                    const q = userSearch.toLowerCase();
                    const filtRole  = q ? roleUsers.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : roleUsers;
                    const filtOther = q ? otherUsers.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : otherUsers;
                    const allRoleKeys = [...new Set(roles.map(r => r.role))].filter(r => r !== 'guest');
                    return (
                      <div className="space-y-5">
                        {/* Users in this role */}
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                              Users in {selectedData?.role_display}
                            </p>
                            <span className="text-[10px] bg-accent/10 text-accent font-bold px-2 py-0.5 rounded-full">{roleUsers.length}</span>
                          </div>
                          {filtRole.length === 0 ? (
                            <div className="bg-gray-50 rounded-xl px-4 py-6 text-center text-gray-400 text-sm">
                              No users with this role yet
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {filtRole.map(u => {
                                const meta = getRoleMeta(u.role);
                                return (
                                  <div key={u.id} className={`flex items-center gap-3 p-3 rounded-xl border ${meta.bg} ${meta.border}`}>
                                    <div className={`w-9 h-9 rounded-full ${meta.bg} border ${meta.border} flex items-center justify-center text-sm font-bold ${meta.color} shrink-0`}>
                                      {u.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-semibold text-gray-800 truncate">{u.name}</p>
                                      <p className="text-[10px] text-gray-400 truncate">{u.email}</p>
                                    </div>
                                    <select value={u.role} disabled={changingRole === u.id}
                                      onChange={e => changeUserRole(u.id, e.target.value)}
                                      className="text-[10px] border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-accent text-gray-600 shrink-0 cursor-pointer"
                                      title="Change role">
                                      {allRoleKeys.map(r => {
                                        const rm = roles.find(x => x.role === r);
                                        return <option key={r} value={r}>{rm?.role_display ?? r}</option>;
                                      })}
                                    </select>
                                    {changingRole === u.id && <FaSync className="animate-spin text-accent text-xs shrink-0" />}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Other users — assign to this role */}
                        <div className="border-t border-gray-100 pt-4">
                          <div className="flex items-center gap-2 mb-3">
                            <FaExchangeAlt className="text-gray-300 text-xs" />
                            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                              All Other Users — assign to {selectedData?.role_display}
                            </p>
                          </div>
                          {filtOther.length === 0 ? (
                            <p className="text-center py-4 text-gray-300 text-sm">No other users found</p>
                          ) : (
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                              {filtOther.map(u => {
                                const meta = getRoleMeta(u.role);
                                return (
                                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-white hover:bg-gray-50 transition-colors">
                                    <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-400 shrink-0">
                                      {u.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-semibold text-gray-700 truncate">{u.name}</p>
                                      <p className="text-[10px] text-gray-400 truncate">{u.email}</p>
                                    </div>
                                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-lg ${meta.bg} ${meta.color} shrink-0`}>
                                      {u.role.replace(/_/g, ' ')}
                                    </span>
                                    <button disabled={changingRole === u.id}
                                      onClick={() => changeUserRole(u.id, selected)}
                                      className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] bg-accent text-white px-3 py-1.5 rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 shrink-0">
                                      {changingRole === u.id ? <FaSync className="animate-spin" /> : <FaUserEdit />} Assign
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Create Role Modal ── */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-primary text-xl text-gray-800">Create New Role</h2>
              <button onClick={() => setShowCreate(false)} className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors">
                <FaTimes className="text-xs" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Role Key *</label>
                <input value={newKey}
                  onChange={e => setNewKey(e.target.value.toLowerCase().replace(/[^a-z_]/g, ''))}
                  placeholder="e.g., finance_manager"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent font-mono" />
                <p className="text-[10px] text-gray-400 mt-1">Lowercase letters and underscores only</p>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Display Name *</label>
                <input value={newDisplay} onChange={e => setNewDisplay(e.target.value)}
                  placeholder="e.g., Finance Manager"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700">
                Role will be created with no permissions. Assign permissions after creation.
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={createRole} disabled={creating || !newKey || !newDisplay}
                className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                <FaPlus /> {creating ? 'Creating…' : 'Create Role'}
              </button>
              <button onClick={() => setShowCreate(false)}
                className="px-5 py-2.5 border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] rounded-xl hover:border-gray-400 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
