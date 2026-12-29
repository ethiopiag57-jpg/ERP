import React, { useState, useEffect } from 'react';
import { FaShieldAlt, FaCheck, FaTimes, FaSave, FaSync, FaUser, FaUserTie } from 'react-icons/fa';

interface RolePermission {
  role: string;
  role_display: string;
  permissions: string[];
  permission_count: number;
}

interface HRAccessUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface HRPermission {
  key: string;
  label: string;
  description: string;
  category: string;
}

export default function AdminHRAccess() {
  const [roles, setRoles] = useState<RolePermission[]>([]);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [editingPermissions, setEditingPermissions] = useState<string[]>([]);
  const [availablePermissions, setAvailablePermissions] = useState<Record<string, string>>({});
  const [grouped, setGrouped] = useState<Record<string, Array<{ key: string; label: string }>>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/auth/admin/role-permissions/`,
        { headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` } }
      );
      const data = await res.json();
      setRoles(data.roles);
      setAvailablePermissions(data.available_permissions);
      
      // Load grouped permissions
      const res2 = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/auth/admin/available-permissions/`,
        { headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` } }
      );
      const data2 = await res2.json();
      setGrouped(data2.grouped);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectRole = (role: string) => {
    const roleData = roles.find(r => r.role === role);
    if (roleData) {
      setSelectedRole(role);
      setEditingPermissions([...roleData.permissions]);
    }
  };

  const togglePermission = (permKey: string) => {
    setEditingPermissions(prev =>
      prev.includes(permKey)
        ? prev.filter(p => p !== permKey)
        : [...prev, permKey]
    );
  };

  const saveAccess = async () => {
    if (!selectedRole) return;
    
    setSaving(true);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/auth/admin/role-permissions/${selectedRole}/`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
          },
          body: JSON.stringify({ permissions: editingPermissions }),
        }
      );
      
      if (res.ok) {
        const data = await res.json();
        // Update local state
        setRoles(prev => prev.map(r =>
          r.role === selectedRole
            ? { ...r, permissions: data.permissions, permission_count: data.permission_count }
            : r
        ));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (error) {
      console.error('Error saving access:', error);
    } finally {
      setSaving(false);
    }
  };

  const grantAll = () => {
    if (!selectedRole) return;
    setEditingPermissions(Object.keys(availablePermissions));
  };

  const revokeAll = () => {
    setEditingPermissions([]);
  };

  const categories = Object.keys(grouped).sort();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-3 mb-2">
          <FaShieldAlt className="text-accent" />
          HR Access Control
        </h1>
        <p className="text-slate-600 mb-8">Manage HR module permissions for each role</p>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Roles List */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Roles</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {roles.map(role => (
                <button
                  key={role.role}
                  onClick={() => selectRole(role.role)}
                  className={`w-full text-left p-3 rounded-lg transition ${
                    selectedRole === role.role
                      ? 'bg-accent text-white'
                      : 'bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <p className="font-medium">{role.role_display}</p>
                  <p className="text-xs opacity-70">{role.permission_count} permissions</p>
                </button>
              ))}
            </div>
          </div>

          {/* Permissions */}
          <div className="lg:col-span-3">
            {selectedRole ? (
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    Permissions for {roles.find(r => r.role === selectedRole)?.role_display}
                  </h2>
                  <div className="flex gap-2">
                    <button
                      onClick={grantAll}
                      className="px-3 py-1 bg-green-100 text-green-700 rounded text-sm hover:bg-green-200"
                    >
                      Grant All
                    </button>
                    <button
                      onClick={revokeAll}
                      className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200"
                    >
                      Revoke All
                    </button>
                  </div>
                </div>

                <div className="space-y-6 max-h-96 overflow-y-auto">
                  {categories.map(category => (
                    <div key={category}>
                      <h3 className="font-semibold text-slate-900 mb-3 pb-2 border-b-2 border-slate-200">
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {grouped[category]?.map(perm => (
                          <label
                            key={perm.key}
                            className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={editingPermissions.includes(perm.key)}
                              onChange={() => togglePermission(perm.key)}
                              className="mt-1 w-4 h-4 accent-accent rounded"
                            />
                            <div className="flex-1">
                              <p className="font-medium text-slate-900">{perm.label}</p>
                              <p className="text-sm text-slate-600">{availablePermissions[perm.key]}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary */}
                <div className="mt-6 p-4 bg-slate-50 rounded-lg">
                  <p className="text-sm text-slate-600">
                    Granted: {editingPermissions.length} / {Object.keys(availablePermissions).length} permissions
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-4 mt-6">
                  <button
                    onClick={saveAccess}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 disabled:opacity-50"
                  >
                    {saving ? <FaSync className="animate-spin" /> : <FaSave />}
                    Save Permissions
                  </button>
                  {saved && (
                    <div className="flex items-center gap-2 text-green-600">
                      <FaCheck /> Saved
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <FaShieldAlt className="text-6xl text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Select a role to manage permissions</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Reference */}
        <div className="mt-8 bg-blue-50 border-l-4 border-blue-600 rounded-lg p-6">
          <h3 className="font-bold text-blue-900 mb-3">Permission Categories</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm text-blue-900">
            {categories.map(cat => (
              <div key={cat}>
                <span className="font-semibold">{cat.charAt(0).toUpperCase() + cat.slice(1)}:</span>
                <p className="text-xs opacity-75">
                  {grouped[cat]?.length || 0} permissions
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
