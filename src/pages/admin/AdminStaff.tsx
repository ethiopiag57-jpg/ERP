import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaEdit, FaCheck, FaTimes, FaPlus, FaTrash, FaUtensils, FaSync } from 'react-icons/fa';
import * as api from '../../api';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  phone: string;
  status: 'active' | 'inactive';
  joinDate: string;
}

const SEED_STAFF: StaffMember[] = [
  { id: 's1', name: 'Admin Addis',               email: 'admin@addisbloom.com',       role: 'System Administrator',  department: 'Management',   phone: '+251911100001', status: 'active',   joinDate: '2006-01-01' },
  { id: 's2', name: 'Front Manager',             email: 'manager@addisbloom.com',     role: 'Front Office Manager',  department: 'Front Office', phone: '+251911100002', status: 'active',   joinDate: '2010-03-15' },
  { id: 's3', name: 'Tigist Bekele',             email: 'tigist@addisbloom.com',      role: 'Head of Housekeeping',  department: 'Housekeeping', phone: '+251911100003', status: 'active',   joinDate: '2012-07-20' },
  { id: 's4', name: 'Samuel Haile',              email: 'samuel@addisbloom.com',      role: 'Head Chef',             department: 'Food & Bev',   phone: '+251911100004', status: 'active',   joinDate: '2015-02-01' },
  { id: 's5', name: 'Meron Alemu',               email: 'meron@addisbloom.com',       role: 'Spa Manager',           department: 'Wellness',     phone: '+251911100005', status: 'active',   joinDate: '2018-09-10' },
  { id: 's6', name: 'Dawit Tesfaye',             email: 'dawit@addisbloom.com',       role: 'IT Manager',            department: 'IT',           phone: '+251911100006', status: 'active',   joinDate: '2019-04-05' },
  { id: 's7', name: 'Hiwot Girma',               email: 'hiwot@addisbloom.com',       role: 'Events Coordinator',    department: 'Events',       phone: '+251911100007', status: 'active',   joinDate: '2020-01-15' },
  { id: 's8', name: 'Yonas Mulugeta',            email: 'yonas@addisbloom.com',       role: 'Security Chief',        department: 'Security',     phone: '+251911100008', status: 'inactive', joinDate: '2016-11-22' },
  { id: 's9', name: 'Demo Restaurant Manager',   email: 'restaurant@addisbloom.com',  role: 'Restaurant Manager',    department: 'Restaurant',   phone: '+251911100009', status: 'active',   joinDate: new Date().toISOString().slice(0, 10) },
];

const DEPARTMENTS = ['Management','Front Office','Housekeeping','Food & Bev','Restaurant','Wellness','IT','Events','Security','Finance','Maintenance'];
const ROLES       = ['System Administrator','Front Office Manager','Head of Housekeeping','Head Chef','Restaurant Manager','Spa Manager','IT Manager','Events Coordinator','Security Chief','Finance Manager','Maintenance Head','Receptionist','Concierge','Waiter','Chef de Partie'];

export default function AdminStaff() {
  const [staff,      setStaff]      = useState<StaffMember[]>(SEED_STAFF);
  const [loading,    setLoading]    = useState(false);
  const [search,     setSearch]     = useState('');
  const [deptFilter, setDeptFilter] = useState('all');

  // Load real users from backend on mount
  React.useEffect(() => {
    setLoading(true);
    Promise.all([
      api.fetchAdminUsers('admin'),
      api.fetchAdminUsers('manager'),
      api.fetchAdminUsers('restaurant_manager'),
      api.fetchAdminUsers('hr_officer'),
    ]).then(([admins, managers, restaurant, hr]) => {
      const all = [...(admins.results ?? []), ...(managers.results ?? []), ...(restaurant.results ?? []), ...(hr.results ?? [])];
      if (all.length > 0) {
        const mapped: StaffMember[] = all.map(u => ({
          id:         String(u.id),
          name:       u.name,
          email:      u.email,
          role:       u.role,
          department: u.role === 'admin' ? 'Management' : u.role === 'manager' ? 'Front Office' : u.role === 'restaurant_manager' ? 'Restaurant' : u.role === 'hr_officer' ? 'Administration' : 'General',
          phone:      u.phone || '',
          status:     'active',
          joinDate:   u.created_at.slice(0, 10),
        }));
        setStaff(prev => {
          // Merge: keep seed entries not returned by API (local-only), add API ones
          const apiIds = new Set(mapped.map(m => m.email));
          const localOnly = prev.filter(s => !apiIds.has(s.email));
          return [...mapped, ...localOnly];
        });
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []); // eslint-disable-line
  const [editing,  setEditing]  = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<StaffMember>>({});
  const [adding,   setAdding]   = useState(false);
  const [newForm,  setNewForm]  = useState({ name: '', email: '', role: '', department: '', phone: '' });
  const [deleting, setDeleting] = useState<string | null>(null);

  const shown = staff.filter(s =>
    (deptFilter === 'all' || s.department === deptFilter) &&
    (!search || [s.name, s.email, s.role, s.department].some(v => v.toLowerCase().includes(search.toLowerCase())))
  );

  const startEdit = (id: string) => {
    const s = staff.find(x => x.id === id)!;
    setEditForm({ name: s.name, phone: s.phone, role: s.role, department: s.department, status: s.status });
    setEditing(id);
  };
  const saveEdit = (id: string) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, ...editForm } : s));
    setEditing(null);
    // Sync name/phone to backend if it's a real user ID
    if (!isNaN(Number(id))) {
      api.updateAdminUser(Number(id), {
        name:  editForm.name,
        phone: editForm.phone,
      }).catch(() => {});
    }
  };
  const addStaff = () => {
    if (!newForm.name || !newForm.email) return;
    // Map department to a backend role
    const roleMap: Record<string, api.ApiUser['role']> = {
      'Management':   'admin',
      'Front Office': 'manager',
      'Restaurant':   'restaurant_manager',
      'Administration': 'hr_officer',
    };
    const backendRole = roleMap[newForm.department] ?? 'receptionist';
    const tempPassword = `Staff${Date.now().toString(36).toUpperCase()}`;
    setLoading(true);
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/auth/admin/users/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
      },
      body: JSON.stringify({
        name: newForm.name, email: newForm.email,
        role: backendRole, phone: newForm.phone,
        nationality: '', password: tempPassword, password2: tempPassword,
      }),
    })
      .then(r => r.json())
      .then(u => {
        setStaff(prev => [...prev, {
          ...newForm,
          id: String(u.id ?? 's' + Date.now()),
          status: 'active' as const,
          joinDate: new Date().toISOString().slice(0, 10),
        }]);
      })
      .catch(() => {
        setStaff(prev => [...prev, { ...newForm, id: 's' + Date.now(), status: 'active' as const, joinDate: new Date().toISOString().slice(0, 10) }]);
      })
      .finally(() => {
        setNewForm({ name: '', email: '', role: '', department: '', phone: '' });
        setAdding(false);
        setLoading(false);
      });
  };
  const toggleStatus = (id: string) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, status: s.status === 'active' ? 'inactive' : 'active' } : s));
  };

  const depts = ['all', ...Array.from(new Set(staff.map(s => s.department)))];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Staff Management</h2>
          <p className="text-gray-400 text-sm">{staff.length} staff members · {staff.filter(s => s.status === 'active').length} active</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => {
            setLoading(true);
            Promise.all([
              api.fetchAdminUsers('admin'),
              api.fetchAdminUsers('manager'),
              api.fetchAdminUsers('restaurant_manager'),
              api.fetchAdminUsers('hr_officer'),
            ]).then(([a, m, r, h]) => {
              const all = [...(a.results??[]), ...(m.results??[]), ...(r.results??[]), ...(h.results??[])];
              if (all.length) setStaff(all.map(u => ({ id: String(u.id), name: u.name, email: u.email, role: u.role, department: u.role==='admin'?'Management':u.role==='manager'?'Front Office':u.role==='restaurant_manager'?'Restaurant':u.role==='hr_officer'?'Administration':'General', phone: u.phone||'', status: 'active' as const, joinDate: u.created_at.slice(0,10) })));
            }).catch(()=>{}).finally(()=>setLoading(false));
          }} disabled={loading}
            className="flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:text-accent transition-colors disabled:opacity-40">
            <FaSync className={`text-xs ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={() => setAdding(true)}
            className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 hover:bg-accent-hover transition-colors">
            <FaPlus /> Add Staff Member
          </button>
        </div>
      </div>

      {/* Add staff modal */}
      {adding && (
        <div className="fixed inset-0 z-50 bg-gray-900/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white w-full max-w-lg p-8 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-primary text-2xl">Add New Staff Member</h3>
              <button onClick={() => setAdding(false)} className="text-gray-400 hover:text-gray-600"><FaTimes /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              {[
                { label: 'Full Name *', key: 'name' as const },
                { label: 'Email *',     key: 'email' as const },
                { label: 'Phone',       key: 'phone' as const },
              ].map(({ label, key }) => (
                <div key={key} className={key === 'phone' ? '' : 'col-span-2 sm:col-span-1'}>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
                  <input value={newForm[key]} onChange={e => setNewForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                </div>
              ))}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Department</label>
                <select value={newForm.department} onChange={e => setNewForm(f => ({ ...f, department: e.target.value }))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                  <option value="">Select...</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Role</label>
                <select value={newForm.role} onChange={e => setNewForm(f => ({ ...f, role: e.target.value }))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                  <option value="">Select...</option>
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={addStaff} disabled={!newForm.name || !newForm.email}
                className="flex-1 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs py-3 hover:bg-accent-hover transition-colors disabled:opacity-40">
                Add Member
              </button>
              <button onClick={() => setAdding(false)}
                className="flex-1 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs py-3 hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-48">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search staff..."
            className="w-full border border-gray-200 pl-4 pr-4 py-2 text-sm focus:outline-none focus:border-accent" />
        </div>
        <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
          className="border border-gray-200 px-3 py-2 text-xs font-tertiary uppercase tracking-[2px] focus:outline-none focus:border-accent bg-white">
          {depts.map(d => <option key={d} value={d}>{d === 'all' ? 'All Departments' : d}</option>)}
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Staff',       value: staff.length,                                    color: 'text-primary' },
          { label: 'Active',            value: staff.filter(s => s.status === 'active').length,   color: 'text-green-500' },
          { label: 'Inactive',          value: staff.filter(s => s.status === 'inactive').length, color: 'text-red-400' },
          { label: 'Departments',       value: new Set(staff.map(s => s.department)).size,         color: 'text-accent' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white p-4 shadow-sm">
            <p className={`font-primary text-3xl ${color} mb-0.5`}>{value}</p>
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[780px]">
          <thead>
            <tr className="bg-gray-50 text-left border-b border-gray-100">
              {['Staff Member','Email','Phone','Department','Role','Status','Joined','Actions'].map(h => (
                <th key={h} className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map(s => {
              const isEditing = editing === s.id;
              return (
                <React.Fragment key={s.id}>
                  {deleting === s.id && (
                    <tr className="bg-red-50">
                      <td colSpan={8} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-red-600 text-sm">Remove <b>{s.name}</b> from staff?</span>
                          <div className="flex gap-3">
                            <button onClick={() => { setStaff(p => p.filter(x => x.id !== s.id)); setDeleting(null); }}
                              className="text-xs font-tertiary uppercase tracking-[2px] bg-red-500 text-white px-4 py-1.5">Remove</button>
                            <button onClick={() => setDeleting(null)}
                              className="text-xs font-tertiary uppercase tracking-[2px] border border-gray-300 px-4 py-1.5">Cancel</button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                  <tr className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0
                          ${s.status === 'active' ? 'bg-accent' : 'bg-gray-300'}`}>
                          {s.name.charAt(0)}
                        </div>
                        <span className="font-medium">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{s.email}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {isEditing
                        ? <input value={editForm.phone ?? ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))}
                            className="border border-accent px-2 py-1 text-xs w-28 focus:outline-none" />
                        : s.phone}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing
                        ? <select value={editForm.department ?? ''} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))}
                            className="border border-accent px-2 py-1 text-xs focus:outline-none bg-white">
                            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                        : <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 font-tertiary uppercase tracking-[1px]">{s.department}</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {isEditing
                        ? <select value={editForm.role ?? ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                            className="border border-accent px-2 py-1 text-xs focus:outline-none bg-white w-36">
                            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                          </select>
                        : s.role}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleStatus(s.id)}
                        className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1 transition-colors cursor-pointer
                          ${s.status === 'active' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}>
                        {s.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{s.joinDate}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {isEditing ? (
                          <>
                            <button onClick={() => saveEdit(s.id)} className="text-green-500 hover:text-green-700"><FaCheck /></button>
                            <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-gray-600"><FaTimes /></button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => startEdit(s.id)} className="text-blue-400 hover:text-blue-600"><FaEdit /></button>
                            <button onClick={() => setDeleting(s.id)} className="text-red-400 hover:text-red-600"><FaTrash className="text-xs" /></button>
                            {s.department === 'Restaurant' && (
                              <Link to="/restaurant" target="_blank"
                                title="Open Restaurant Portal"
                                className="text-emerald-500 hover:text-emerald-700">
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
        {shown.length === 0 && <div className="text-center py-12 text-gray-300">No staff found.</div>}
      </div>
    </div>
  );
}
