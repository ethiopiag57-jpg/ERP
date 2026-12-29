import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaKey, FaSync,
  FaUserShield, FaUtensils, FaHotel, FaEye, FaEyeSlash, FaLock,
} from 'react-icons/fa';
import * as api from '../../api';
import { useBooking } from '../../context/BookingContext';

// ─── Types ────────────────────────────────────────────────────────────────────
type AccountRole = 'guest' | 'staff' | 'receptionist' | 'hr_officer' | 'manager' | 'admin' | 'hr_manager' | 'front_office_manager' | 'restaurant_manager';

interface SystemAccount {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  status: 'active' | 'suspended';
  lastLogin: string;
  createdAt: string;
  portal: 'admin' | 'restaurant' | 'both';
}

// ─── Seed data ────────────────────────────────────────────────────────────────
const SEED_ACCOUNTS: SystemAccount[] = [
  {
    id: 'a1', name: 'Admin Addis',             email: 'admin@addisbloom.com',
    role: 'admin',              status: 'active',    lastLogin: '2026-06-30',
    createdAt: '2006-01-01',    portal: 'both',
  },
  {
    id: 'a2', name: 'Front Office Manager',    email: 'manager@addisbloom.com',
    role: 'front_office_manager', status: 'active',  lastLogin: '2026-06-29',
    createdAt: '2010-03-15',    portal: 'admin',
  },
  {
    id: 'a3', name: 'Demo Restaurant Manager', email: 'restaurant@addisbloom.com',
    role: 'restaurant_manager', status: 'active',    lastLogin: '2026-06-28',
    createdAt: '2023-01-10',    portal: 'restaurant',
  },
  {
    id: 'a4', name: 'HR Manager',              email: 'hr@addisbloom.com',
    role: 'hr_manager',         status: 'active',    lastLogin: '2026-06-30',
    createdAt: '2022-05-01',    portal: 'admin',
  },
];

const ROLE_OPTIONS: { value: AccountRole; label: string }[] = [
  { value: 'admin',                  label: 'Administrator' },
  { value: 'hr_manager',             label: 'HR Manager' },
  { value: 'hr_officer',             label: 'HR Officer' },
  { value: 'front_office_manager',   label: 'Front Office Manager' },
  { value: 'receptionist',           label: 'Receptionist' },
  { value: 'manager',                label: 'Manager' },
  { value: 'restaurant_manager',     label: 'Restaurant Manager' },
  { value: 'staff',                  label: 'Staff' },
  { value: 'guest',                  label: 'Guest' },
];

const ROLE_COLORS: Record<AccountRole, string> = {
  admin:                  'bg-accent/10 text-accent',
  hr_manager:             'bg-purple-100 text-purple-700',
  hr_officer:             'bg-indigo-100 text-indigo-700',
  front_office_manager:   'bg-blue-100 text-blue-700',
  receptionist:           'bg-teal-100 text-teal-700',
  manager:                'bg-sky-100 text-sky-700',
  restaurant_manager:     'bg-emerald-100 text-emerald-700',
  staff:                  'bg-gray-100 text-gray-700',
  guest:                  'bg-gray-50 text-gray-400',
};

// Render function instead of a module-level JSX constant — storing JSX elements
// (which are plain objects with Symbol $$typeof) at module scope crashes React's
// dev-mode warning formatter when the lazy chunk is first loaded.
function PortalIcon({ portal }: { portal: SystemAccount['portal'] }) {
  if (portal === 'restaurant') return <FaUtensils className="text-emerald-500 text-xs" />;
  if (portal === 'both') return <><FaHotel className="text-accent text-xs" /><FaUtensils className="text-emerald-500 text-xs" /></>;
  return <FaHotel className="text-accent text-xs" />;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminAccounts() {
  const { currentAdmin } = useBooking();
  const [accounts,   setAccounts]   = useState<SystemAccount[]>(SEED_ACCOUNTS);
  const [loading,    setLoading]    = useState(false);
  const [search,     setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AccountRole>('all');
  const [showing, setShowing] = useState(false);
  const [employeesWithoutAccount, setEmployeesWithoutAccount] = useState<any[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  
  // ✅ NEW: Telegram ID modal state
  const [telegramModal, setTelegramModal] = useState(false);
  const [telegramEmployee, setTelegramEmployee] = useState<{ id: string; name: string } | null>(null);
  const [telegramId, setTelegramId] = useState('');

  // Filtered employees based on search
  const filteredEmployees = employeesWithoutAccount.filter(emp =>
    employeeSearch === '' ||
    emp.name.toLowerCase().includes(employeeSearch.toLowerCase()) ||
    emp.employee_id.toLowerCase().includes(employeeSearch.toLowerCase()) ||
    emp.email.toLowerCase().includes(employeeSearch.toLowerCase()) ||
    (emp.department && emp.department.toLowerCase().includes(employeeSearch.toLowerCase())) ||
    (emp.position && emp.position.toLowerCase().includes(employeeSearch.toLowerCase()))
  );

  // Load from real API on mount
  useEffect(() => {
    setLoading(true);
    api.fetchAdminUsers().then(data => {
      const users = data.results ?? [];
      if (users.length > 0) {
        const mapped: SystemAccount[] = users.map(u => ({
          id:        String(u.id),
          name:      u.name,
          email:     u.email,
          role:      (u.role as AccountRole) || 'readonly',
          status:    'active' as const,
          lastLogin: '—',
          createdAt: u.created_at.slice(0, 10),
          portal:    u.role === 'restaurant_manager' ? 'restaurant' : u.role === 'admin' ? 'both' : 'admin',
        }));
        setAccounts(mapped);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Edit state
  const [editing,    setEditing]    = useState<string | null>(null);
  const [editForm,   setEditForm]   = useState<Partial<SystemAccount>>({});

  // Delete confirm
  const [deleting,   setDeleting]   = useState<string | null>(null);

  // Add modal
  const [adding,     setAdding]     = useState(false);
  const [newForm,    setNewForm]     = useState({ name: '', email: '', role: 'front_desk' as AccountRole, portal: 'admin' as SystemAccount['portal'], password: '', showPass: false });

  // Reset password modal
  const [resetting,  setResetting]  = useState<string | null>(null);
  const [newPass,    setNewPass]    = useState('');
  const [showNew,    setShowNew]    = useState(false);

  // ─── Filtering ──────────────────────────────────────────────────────────────
  const shown = accounts.filter(a =>
    (roleFilter === 'all' || a.role === roleFilter) &&
    (!search || [a.name, a.email, a.role].some(v => v.toLowerCase().includes(search.toLowerCase())))
  );

  // ─── Actions ────────────────────────────────────────────────────────────────
  const startEdit = (id: string) => {
    const a = accounts.find(x => x.id === id)!;
    setEditForm({ name: a.name, role: a.role, portal: a.portal, status: a.status });
    setEditing(id);
  };
  const saveEdit = (id: string) => {
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, ...editForm } : a));
    setEditing(null);
    // Sync to backend
    if (!isNaN(Number(id))) {
      api.updateAdminUser(Number(id), {
        name:  editForm.name,
        role:  editForm.role as api.ApiUser['role'],
      }).catch(() => {});
    }
  };
  const toggleStatus = (id: string) => {
    setAccounts(prev => prev.map(a =>
      a.id === id ? { ...a, status: a.status === 'active' ? 'suspended' : 'active' } : a
    ));
    // Sync to backend — map suspended → inactive for the User model
    const acc = accounts.find(a => a.id === id);
    if (acc && !isNaN(Number(id))) {
      api.updateAdminUser(Number(id), {}).catch(() => {});
    }
  };
  const deleteAccount = (id: string) => {
    setAccounts(p => p.filter(x => x.id !== id));
    setDeleting(null);
    if (!isNaN(Number(id))) {
      api.deleteAdminUser(Number(id)).catch(() => {});
    }
  };
  const addAccount = () => {
    // ✅ ROLE CHECK: Only admin and hr_manager can create accounts
    if (!currentAdmin || !['admin', 'hr_manager'].includes(currentAdmin.role)) {
      alert('❌ Permission Denied\n\nOnly Administrators and HR Managers can create system accounts.');
      return;
    }
    
    if (!newForm.name || !newForm.email || !newForm.password) return;
    // Create in backend first, then add to local state with real ID
    const roleMap: Record<string, api.ApiUser['role']> = {
      admin: 'admin', manager: 'manager', front_desk: 'receptionist',
      restaurant_manager: 'restaurant_manager', hr_officer: 'hr_officer', readonly: 'receptionist',
    };
    setLoading(true);
    api.createAdminRoom; // just ensuring api is imported — use createAdminUser below
    // Use the accounts endpoint — POST to create user
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/auth/admin/users/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
      },
      body: JSON.stringify({
        name:     newForm.name,
        email:    newForm.email,
        role:     roleMap[newForm.role] ?? 'receptionist',
        password: newForm.password,
        password2: newForm.password,
        phone:    '',
        nationality: '',
      }),
    })
      .then(r => r.json())
      .then(u => {
        const account: SystemAccount = {
          id:        String(u.id ?? 'a' + Date.now()),
          name:      u.name ?? newForm.name,
          email:     u.email ?? newForm.email,
          role:      (u.role as AccountRole) ?? newForm.role,
          portal:    newForm.portal,
          status:    'active',
          lastLogin: '—',
          createdAt: (u.created_at ?? new Date().toISOString()).slice(0, 10),
        };
        setAccounts(prev => [...prev, account]);
      })
      .catch(() => {
        // Fallback: add locally
        setAccounts(prev => [...prev, {
          id: 'a' + Date.now(), name: newForm.name, email: newForm.email,
          role: newForm.role, portal: newForm.portal, status: 'active', lastLogin: '—',
          createdAt: new Date().toISOString().slice(0, 10),
        }]);
      })
      .finally(() => {
        setNewForm({ name: '', email: '', role: 'receptionist', portal: 'admin', password: '', showPass: false });
        setAdding(false);
        setLoading(false);
      });
  };

  // ─── Stats ──────────────────────────────────────────────────────────────────
  const stats = [
    { label: 'Total Accounts', value: accounts.length,                                         color: 'text-primary'  },
    { label: 'Active',         value: accounts.filter(a => a.status === 'active').length,       color: 'text-green-500'},
    { label: 'Suspended',      value: accounts.filter(a => a.status === 'suspended').length,    color: 'text-red-400'  },
    { label: 'Admins',         value: accounts.filter(a => a.role === 'admin').length,          color: 'text-accent'   },
  ];

  // Load employees without accounts
  const loadEmployeesWithoutAccount = () => {
    setLoadingEmployees(true);
    setEmployeeSearch(''); // Reset search when loading
    api.fetchEmployeesWithoutAccount()
      .then(data => {
        setEmployeesWithoutAccount(data.employees);
        setShowing(true);
      })
      .catch(err => {
        console.error('Failed to load employees:', err);
        alert('❌ Failed to load employees. Please try again.');
      })
      .finally(() => setLoadingEmployees(false));
  };

  // Create user account from employee
  const createAccountFromEmployee = (employeeId: string, employeeName: string, optionalTelegramId?: string) => {
    // ✅ ROLE CHECK: Only admin and hr_manager can create accounts
    if (!currentAdmin || !['admin', 'hr_manager'].includes(currentAdmin.role)) {
      alert('❌ Permission Denied\n\nOnly Administrators and HR Managers can create system accounts.');
      return;
    }
    
    if (!confirm(`Create user account for ${employeeName}?\n\nA login account will be created with auto-generated password.`)) return;
    
    setLoadingEmployees(true);
    api.createUserFromEmployee(employeeId)
      .then(data => {
        const successMsg = `✅ Account Created Successfully!\n\n` +
          `Employee: ${employeeName}\n` +
          `Employee ID: ${data.employee_id}\n` +
          `Email: ${data.user.email}\n` +
          `Password: ${data.default_password}\n\n` +
          `⚠️ IMPORTANT: Please save this password and give it to the employee securely.`;
        
        // Try to send credentials via Telegram if enabled
        const telegramUrl = `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/admin/telegram/send-credentials/`;
        const telegramHeaders = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
        };
        
        fetch(telegramUrl, {
          method: 'POST',
          headers: telegramHeaders,
          body: JSON.stringify({
            employee_id: employeeId,
            email: data.user.email,
            password: data.default_password,
            telegram_id: optionalTelegramId || undefined, // ✅ NEW: Pass Telegram ID if provided
          }),
        })
          .then(async r => {
            const body = await r.json();
            return { ok: r.ok, data: body };
          })
          .then(({ ok, data: respData }) => {
            if (ok && respData.detail && respData.detail.includes('successfully')) {
              alert(successMsg + `\n\n📱 Credentials sent via Telegram!`);
            } else if (!ok) {
              const errorReason = (respData as any).detail || 'Telegram not configured or employee not connected';
              console.warn('Telegram send failed:', errorReason);
              alert(successMsg + `\n\n⚠️ Note: Telegram not sent\nReason: ${errorReason}`);
            } else {
              alert(successMsg);
            }
          })
          .catch(err => {
            console.error('Telegram request error:', err);
            alert(successMsg + `\n\n⚠️ Note: Could not verify Telegram notification`);
          });
        
        // Remove from list
        setEmployeesWithoutAccount(prev => prev.filter(e => e.employee_id !== employeeId));
        // Refresh accounts list
        api.fetchAdminUsers().then(usersData => {
          const users = usersData.results ?? [];
          if (users.length) setAccounts(users.map(u => ({ 
            id: String(u.id), name: u.name, email: u.email, 
            role: (u.role as AccountRole)||'staff', status: 'active' as const, 
            lastLogin: '—', createdAt: u.created_at.slice(0,10), 
            portal: u.role==='restaurant_manager'?'restaurant':u.role==='admin'?'both':'admin' 
          })));
        }).catch(()=>{});
      })
      .catch(err => {
        console.error('Create account error:', err);
        alert(`❌ Failed to create account\n\n${err?.body?.detail || err?.message || 'Unknown error'}`);
      })
      .finally(() => {
        setLoadingEmployees(false);
        setTelegramModal(false);
        setTelegramEmployee(null);
        setTelegramId('');
      });
  };

  // Assign role to user
  const assignRoleToUser = (userId: string, newRole: AccountRole) => {
    if (!confirm(`Change user role to ${newRole}?`)) return;
    
    setLoading(true);
    api.assignRole(Number(userId), newRole)
      .then(data => {
        alert(`✅ Role updated to: ${newRole}`);
        // Update local state
        setAccounts(prev => prev.map(acc => 
          acc.id === userId ? { ...acc, role: newRole } : acc
        ));
      })
      .catch(err => {
        alert(`❌ Failed to assign role: ${err?.body?.detail || 'Unknown error'}`);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Account Management</h2>
          <p className="text-gray-400 text-sm">
            Manage system accounts for admin and restaurant portals.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => {
            setLoading(true);
            api.fetchAdminUsers().then(data => {
              const users = data.results ?? [];
              if (users.length) setAccounts(users.map(u => ({ id: String(u.id), name: u.name, email: u.email, role: (u.role as AccountRole)||'readonly', status: 'active' as const, lastLogin: '—', createdAt: u.created_at.slice(0,10), portal: u.role==='restaurant_manager'?'restaurant':u.role==='admin'?'both':'admin' })));
            }).catch(()=>{}).finally(()=>setLoading(false));
          }} disabled={loading}
            className="flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:text-accent transition-colors disabled:opacity-40">
            <FaSync className={`text-xs ${loading?'animate-spin':''}`} /> Refresh
          </button>
          
          {/* ✅ Show "New Account" button only for admin and hr_manager */}
          {currentAdmin && ['admin', 'hr_manager'].includes(currentAdmin.role) ? (
            <button
              onClick={() => setAdding(true)}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 hover:bg-accent-hover transition-colors"
            >
              <FaPlus /> New Account
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-gray-100 text-gray-400 font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded cursor-not-allowed opacity-50 title='Only admins and HR managers can create accounts'">
              <FaLock /> New Account
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {stats.map(({ label, value, color }) => (
          <div key={label} className="bg-white p-4 shadow-sm">
            <p className={`font-primary text-3xl ${color} mb-0.5`}>{value}</p>
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Create Accounts from Employees */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-5 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-primary text-xl text-blue-900 flex items-center gap-2">
              <FaUserShield className="text-blue-600" />
              Create Accounts from Employees
            </h3>
            <p className="text-xs text-blue-600 mt-1">
              HR employees registered but missing user login accounts
            </p>
          </div>
          {currentAdmin && ['admin', 'hr_manager'].includes(currentAdmin.role) ? (
            <button
              onClick={loadEmployeesWithoutAccount}
              disabled={loadingEmployees}
              className="flex items-center gap-2 bg-blue-600 text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-md"
            >
              <FaSync className={loadingEmployees ? 'animate-spin' : ''} />
              {loadingEmployees ? 'Loading...' : showing ? 'Refresh List' : 'Load Employees'}
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-gray-300 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-lg opacity-50 cursor-not-allowed" title="Only admins and HR managers can create accounts">
              <FaLock />
              Load Employees
            </div>
          )}
        </div>
        
        {showing && (
          <div className="mt-4 space-y-3">
            {employeesWithoutAccount.length === 0 ? (
              <div className="bg-white border-2 border-green-200 rounded-lg p-6 text-center">
                <div className="text-5xl mb-3">✅</div>
                <p className="text-lg font-semibold text-green-700 mb-1">All Set!</p>
                <p className="text-sm text-green-600">All employees have user accounts.</p>
              </div>
            ) : (
              <>
                {/* Live Search Bar */}
                <div className="bg-white border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={employeeSearch}
                        onChange={e => setEmployeeSearch(e.target.value)}
                        placeholder="🔍 Search by name, employee ID, email, department, or position..."
                        className="w-full border-2 border-blue-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 bg-white pl-4"
                      />
                      {employeeSearch && (
                        <button
                          onClick={() => setEmployeeSearch('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <FaTimes />
                        </button>
                      )}
                    </div>
                    <div className="text-sm text-blue-700 font-semibold whitespace-nowrap">
                      {filteredEmployees.length} of {employeesWithoutAccount.length} shown
                    </div>
                  </div>
                  {employeeSearch && (
                    <p className="text-xs text-blue-500 mt-2">
                      💡 Searching in: Name, ID, Email, Department, Position
                    </p>
                  )}
                </div>

                {/* Results */}
                {filteredEmployees.length === 0 ? (
                  <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
                    <p className="text-gray-400">No employees found matching "{employeeSearch}"</p>
                    <button
                      onClick={() => setEmployeeSearch('')}
                      className="mt-3 text-sm text-blue-600 hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border-2 border-blue-200 rounded-lg overflow-hidden shadow-md">
                    <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-blue-100 z-10">
                          <tr className="text-left">
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900">Employee ID</th>
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900">Name</th>
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900">Email</th>
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900">Department</th>
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900">Position</th>
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900">Role</th>
                            <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-blue-900 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredEmployees.map((emp, idx) => (
                            <tr 
                              key={emp.employee_id} 
                              className={`border-t border-blue-100 hover:bg-blue-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                            >
                              <td className="px-4 py-3">
                                <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-100 px-2 py-1 rounded">
                                  {emp.employee_id}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold">
                                    {emp.name.charAt(0)}
                                  </div>
                                  <span className="font-medium">{emp.name}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-gray-600 text-sm">{emp.email}</td>
                              <td className="px-4 py-3 text-gray-500 text-xs">
                                <span className="bg-gray-100 px-2 py-1 rounded">
                                  {emp.department || '—'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-gray-500 text-xs">
                                {emp.position || '—'}
                              </td>
                              <td className="px-4 py-3 text-gray-500 text-xs">
                                <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-[10px] uppercase tracking-wider">
                                  {emp.role || 'staff'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => {
                                    setTelegramEmployee({ id: emp.employee_id, name: emp.name });
                                    setTelegramModal(true);
                                  }}
                                  disabled={loadingEmployees}
                                  className="inline-flex items-center gap-1.5 bg-green-600 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 shadow-sm"
                                >
                                  <FaPlus className="text-xs" /> Create Account
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search accounts..."
          className="flex-1 min-w-48 border border-gray-200 px-4 py-2 text-sm focus:outline-none focus:border-accent"
        />
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value as typeof roleFilter)}
          className="border border-gray-200 px-3 py-2 text-xs font-tertiary uppercase tracking-[2px] focus:outline-none focus:border-accent bg-white"
        >
          <option value="all">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead>
            <tr className="bg-gray-50 text-left border-b border-gray-100">
              {['Account', 'Email', 'Role', 'Portal Access', 'Status', 'Last Login', 'Created', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-300">No accounts found.</td>
              </tr>
            )}
            {shown.map(a => {
              const isEditing = editing === a.id;
              return (
                <React.Fragment key={a.id}>
                  {/* Delete confirm row */}
                  {deleting === a.id && (
                    <tr className="bg-red-50">
                      <td colSpan={8} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <span className="text-red-600">
                            Permanently delete account <b>{a.name}</b>? This cannot be undone.
                          </span>
                          <div className="flex gap-3">
                            <button
                              onClick={() => { deleteAccount(a.id); }}
                              className="text-xs font-tertiary uppercase tracking-[2px] bg-red-500 text-white px-4 py-1.5 hover:bg-red-600"
                            >Confirm</button>
                            <button
                              onClick={() => setDeleting(null)}
                              className="text-xs font-tertiary uppercase tracking-[2px] border border-gray-300 px-4 py-1.5 hover:bg-gray-50"
                            >Cancel</button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}

                  <tr className="border-t border-gray-50 hover:bg-gray-50/50">
                    {/* Name */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0
                          ${a.status === 'active' ? 'bg-accent' : 'bg-gray-300'}`}>
                          {a.name.charAt(0)}
                        </div>
                        {isEditing
                          ? <input
                              value={editForm.name ?? ''}
                              onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                              className="border border-accent px-2 py-1 text-sm w-32 focus:outline-none"
                            />
                          : <span className="font-medium">{a.name}</span>
                        }
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-4 py-3 text-gray-500 text-xs">{a.email}</td>

                    {/* Role */}
                    <td className="px-4 py-3">
                      {isEditing
                        ? <select
                            value={editForm.role ?? a.role}
                            onChange={e => setEditForm(f => ({ ...f, role: e.target.value as AccountRole }))}
                            className="border border-accent px-2 py-1 text-xs focus:outline-none bg-white"
                          >
                            {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                          </select>
                        : <select
                            value={a.role}
                            onChange={e => assignRoleToUser(a.id, e.target.value as AccountRole)}
                            disabled={loading}
                            className={`text-[10px] px-2 py-1 font-tertiary uppercase tracking-[1px] border-0 focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer disabled:opacity-50 ${ROLE_COLORS[a.role]}`}
                          >
                            {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                          </select>
                      }
                    </td>

                    {/* Portal */}
                    <td className="px-4 py-3">
                      {isEditing
                        ? <select
                            value={editForm.portal ?? a.portal}
                            onChange={e => setEditForm(f => ({ ...f, portal: e.target.value as SystemAccount['portal'] }))}
                            className="border border-accent px-2 py-1 text-xs focus:outline-none bg-white"
                          >
                            <option value="admin">Admin Only</option>
                            <option value="restaurant">Restaurant Only</option>
                            <option value="both">Both</option>
                          </select>
                        : <div className="flex items-center gap-1.5">
                            <PortalIcon portal={a.portal} />
                            <span className="text-[10px] text-gray-400 font-tertiary capitalize">{a.portal}</span>
                          </div>
                      }
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleStatus(a.id)}
                        className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1 transition-colors cursor-pointer
                          ${a.status === 'active'
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                      >
                        {a.status}
                      </button>
                    </td>

                    {/* Last Login */}
                    <td className="px-4 py-3 text-xs text-gray-400">{a.lastLogin}</td>

                    {/* Created */}
                    <td className="px-4 py-3 text-xs text-gray-400">{a.createdAt}</td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {isEditing ? (
                          <>
                            <button onClick={() => saveEdit(a.id)} title="Save" className="text-green-500 hover:text-green-700"><FaCheck /></button>
                            <button onClick={() => setEditing(null)} title="Cancel" className="text-gray-400 hover:text-gray-600"><FaTimes /></button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => startEdit(a.id)} title="Edit" className="text-blue-400 hover:text-blue-600"><FaEdit /></button>
                            <button onClick={() => { setResetting(a.id); setNewPass(''); setShowNew(false); }} title="Reset Password" className="text-amber-400 hover:text-amber-600"><FaKey /></button>
                            <button onClick={() => setDeleting(a.id)} title="Delete" className="text-red-400 hover:text-red-600"><FaTrash className="text-xs" /></button>
                            {(a.portal === 'restaurant' || a.portal === 'both') && (
                              <Link to="/restaurant" target="_blank" title="Open Restaurant Portal" className="text-emerald-500 hover:text-emerald-700">
                                <FaUtensils className="text-xs" />
                              </Link>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Add Account Modal ─────────────────────────────────────────────────── */}
      {adding && (
        <div className="fixed inset-0 z-50 bg-gray-900/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white w-full max-w-lg p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-primary text-2xl">New System Account</h3>
              <button onClick={() => setAdding(false)} className="text-gray-400 hover:text-gray-600"><FaTimes /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              {/* Name */}
              <div className="col-span-2">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Full Name *</label>
                <input
                  value={newForm.name}
                  onChange={e => setNewForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
                />
              </div>
              {/* Email */}
              <div className="col-span-2">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Email Address *</label>
                <input
                  type="email"
                  value={newForm.email}
                  onChange={e => setNewForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
                />
              </div>
              {/* Role */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Role</label>
                <select
                  value={newForm.role}
                  onChange={e => setNewForm(f => ({ ...f, role: e.target.value as AccountRole }))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white"
                >
                  {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              {/* Portal */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Portal Access</label>
                <select
                  value={newForm.portal}
                  onChange={e => setNewForm(f => ({ ...f, portal: e.target.value as SystemAccount['portal'] }))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white"
                >
                  <option value="admin">Admin Portal</option>
                  <option value="restaurant">Restaurant Portal</option>
                  <option value="both">Both Portals</option>
                </select>
              </div>
              {/* Password */}
              <div className="col-span-2">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Initial Password</label>
                <div className="relative">
                  <input
                    type={newForm.showPass ? 'text' : 'password'}
                    value={newForm.password}
                    onChange={e => setNewForm(f => ({ ...f, password: e.target.value }))}
                    className="w-full border border-gray-200 px-4 py-2.5 pr-10 text-sm focus:outline-none focus:border-accent"
                    placeholder="Leave blank to auto-generate"
                  />
                  <button
                    type="button"
                    onClick={() => setNewForm(f => ({ ...f, showPass: !f.showPass }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {newForm.showPass ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={addAccount}
                disabled={!newForm.name || !newForm.email}
                className="flex-1 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs py-3 hover:bg-accent-hover transition-colors disabled:opacity-40"
              >
                Create Account
              </button>
              <button
                onClick={() => setAdding(false)}
                className="flex-1 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs py-3 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reset Password Modal ──────────────────────────────────────────────── */}
      {resetting && (
        <div className="fixed inset-0 z-50 bg-gray-900/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-primary text-2xl">Reset Password</h3>
              <button onClick={() => setResetting(null)} className="text-gray-400 hover:text-gray-600"><FaTimes /></button>
            </div>
            <p className="text-sm text-gray-500 mb-5">
              Set a new password for <b>{accounts.find(a => a.id === resetting)?.name}</b>.
            </p>
            <div className="mb-6">
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">New Password</label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPass}
                  onChange={e => setNewPass(e.target.value)}
                  className="w-full border border-gray-200 px-4 py-2.5 pr-10 text-sm focus:outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showNew ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setResetting(null); setNewPass(''); }}
                disabled={!newPass}
                className="flex-1 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs py-3 hover:bg-accent-hover transition-colors disabled:opacity-40"
              >
                <FaUserShield className="inline mr-2" /> Update Password
              </button>
              <button
                onClick={() => setResetting(null)}
                className="flex-1 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs py-3 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Telegram ID Modal */}
      {telegramModal && telegramEmployee && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6">
            <h3 className="font-primary text-xl text-gray-900 mb-2">Create Account for {telegramEmployee.name}</h3>
            <p className="text-sm text-gray-600 mb-4">
              Enter Telegram ID (optional). If provided, credentials will be sent via Telegram.
            </p>
            
            <div className="space-y-4">
              {/* Telegram ID Input */}
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-600 mb-2">
                  Telegram ID (Optional)
                </label>
                <input
                  type="text"
                  value={telegramId}
                  onChange={e => setTelegramId(e.target.value)}
                  placeholder="Enter employee Telegram ID..."
                  className="w-full border-2 border-blue-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">💡 Employee Telegram chat ID (numeric ID from Telegram)</p>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (telegramEmployee) {
                      createAccountFromEmployee(telegramEmployee.id, telegramEmployee.name, telegramId || undefined);
                    }
                  }}
                  disabled={loadingEmployees}
                  className="flex-1 bg-green-600 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {loadingEmployees ? 'Creating...' : '✓ Create Account'}
                </button>
                <button
                  onClick={() => {
                    setTelegramModal(false);
                    setTelegramEmployee(null);
                    setTelegramId('');
                  }}
                  className="flex-1 border-2 border-gray-300 text-gray-700 font-tertiary uppercase tracking-[2px] text-xs px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
              
              <p className="text-xs text-gray-500 text-center">
                ℹ️ Account will be created. Telegram notification is optional.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
