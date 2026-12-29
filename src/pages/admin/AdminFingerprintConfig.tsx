/**
 * AdminFingerprintConfig — Admin-only page for fingerprint device management
 * Allows full CRUD operations on devices, employee enrollment, and device testing
 */
import { useState, useEffect } from 'react';
import {
  FaFingerprint, FaPlus, FaEdit, FaTrash, FaSync, FaServer,
  FaWifi, FaExclamationTriangle, FaCheck, FaTimes, FaSave,
  FaUserCheck, FaClock, FaCheckCircle, FaUsers, FaDatabase,
  FaNetworkWired, FaMapMarkerAlt, FaGlobe, FaCogs, FaPlay,
} from 'react-icons/fa';
import NumField from '../../components/NumField';

// ── Types ──────────────────────────────────────────────────────────────────
interface FingerprintDevice {
  id: number;
  name: string;
  device_id: string;
  ip_address: string;
  port: number;
  branch: string;
  location: string;
  timezone: string;
  status: 'online' | 'offline' | 'syncing';
  last_sync: string | null;
  employee_count: number;
  created_at: string;
}

interface Employee {
  id: number;
  employee_id: string;
  name: string;
  department: string;
  fingerprint_id: string;
  status: string;
}

// ── Config ──────────────────────────────────────────────────────────────────
const API_BASE = 'http://localhost:8000/api/v1';

// ── Utility ──────────────────────────────────────────────────────────────────
function getToken(): string {
  const admin = localStorage.getItem('currentAdmin');
  if (!admin) return '';
  try {
    const parsed = JSON.parse(admin);
    return parsed.token || '';
  } catch {
    return '';
  }
}

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white';

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
      {label}
    </label>
    {children}
  </div>
);

// ── Device Form Component ───────────────────────────────────────────────────
interface DeviceFormProps {
  initial?: Partial<FingerprintDevice>;
  onSave: (device: Partial<FingerprintDevice>) => void;
  onCancel: () => void;
}

function DeviceForm({ initial, onSave, onCancel }: DeviceFormProps) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    device_id: initial?.device_id ?? '',
    ip_address: initial?.ip_address ?? '',
    port: initial?.port ?? 4370,
    branch: initial?.branch ?? '',
    location: initial?.location ?? '',
    timezone: initial?.timezone ?? 'Africa/Addis_Ababa',
  });

  const updateField = (field: string, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!form.name || !form.device_id || !form.ip_address) {
      alert('Please fill all required fields');
      return;
    }
    onSave(form);
  };

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Device Name *">
          <input
            value={form.name}
            onChange={e => updateField('name', e.target.value)}
            className={inputCls}
            placeholder="Main Entrance Device"
          />
        </Field>
        <Field label="Device ID *">
          <input
            value={form.device_id}
            onChange={e => updateField('device_id', e.target.value)}
            className={inputCls}
            placeholder="ZK-001"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="IP Address *">
          <input
            value={form.ip_address}
            onChange={e => updateField('ip_address', e.target.value)}
            className={inputCls}
            placeholder="192.168.1.100"
          />
        </Field>
        <div>
          <NumField
            id="port"
            label="Port"
            value={String(form.port)}
            onChange={v => updateField('port', Number(v) || 4370)}
            min={1}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Branch">
          <input
            value={form.branch}
            onChange={e => updateField('branch', e.target.value)}
            className={inputCls}
            placeholder="Main Branch"
          />
        </Field>
        <Field label="Location">
          <input
            value={form.location}
            onChange={e => updateField('location', e.target.value)}
            className={inputCls}
            placeholder="Reception Area"
          />
        </Field>
      </div>

      <Field label="Timezone">
        <select
          value={form.timezone}
          onChange={e => updateField('timezone', e.target.value)}
          className={inputCls}
        >
          <option>Africa/Addis_Ababa</option>
          <option>UTC</option>
          <option>Africa/Nairobi</option>
          <option>Africa/Cairo</option>
        </select>
      </Field>

      <div className="flex gap-3 pt-2">
        <button
          onClick={handleSubmit}
          className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors"
        >
          <FaSave /> {initial?.id ? 'Update Device' : 'Add Device'}
        </button>
        <button
          onClick={onCancel}
          className="px-6 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function AdminFingerprintConfig() {
  const [devices, setDevices] = useState<FingerprintDevice[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<'add' | 'edit' | null>(null);
  const [editing, setEditing] = useState<FingerprintDevice | null>(null);
  const [syncLog, setSyncLog] = useState<Record<number, { count: number; time: string }>>({});
  const [testPanel, setTestPanel] = useState(false);

  // ── Fetch devices and employees ──────────────────────────────────────────
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [devicesRes, employeesRes] = await Promise.all([
        fetch(`${API_BASE}/hr/devices/`, { headers }),
        fetch(`${API_BASE}/hr/employees/`, { headers }),
      ]);

      if (devicesRes.ok) {
        const data = await devicesRes.json();
        setDevices(data);
      }
      if (employeesRes.ok) {
        const data = await employeesRes.json();
        setEmployees(data);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  // ── CRUD Operations ──────────────────────────────────────────────────────
  const handleAddDevice = async (deviceData: Partial<FingerprintDevice>) => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/hr/devices/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(deviceData),
      });

      if (res.ok) {
        await fetchData();
        setPanel(null);
        alert('Device added successfully!');
      } else {
        alert('Failed to add device');
      }
    } catch (err) {
      console.error('Add device error:', err);
      alert('Error adding device');
    }
  };

  const handleUpdateDevice = async (deviceData: Partial<FingerprintDevice>) => {
    if (!editing) return;
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/hr/devices/${editing.id}/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(deviceData),
      });

      if (res.ok) {
        await fetchData();
        setPanel(null);
        setEditing(null);
        alert('Device updated successfully!');
      } else {
        alert('Failed to update device');
      }
    } catch (err) {
      console.error('Update device error:', err);
      alert('Error updating device');
    }
  };

  const handleDeleteDevice = async (deviceId: number) => {
    if (!confirm('Are you sure you want to delete this device?')) return;

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/hr/devices/${deviceId}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        await fetchData();
        alert('Device deleted successfully!');
      } else {
        alert('Failed to delete device');
      }
    } catch (err) {
      console.error('Delete device error:', err);
      alert('Error deleting device');
    }
  };

  const handleSyncDevice = async (deviceId: number) => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/hr/devices/${deviceId}/sync/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setTimeout(() => {
          setSyncLog(prev => ({
            ...prev,
            [deviceId]: {
              count: employees.filter(e => e.status === 'active').length,
              time: new Date().toLocaleTimeString(),
            },
          }));
          fetchData();
        }, 2000);
      }
    } catch (err) {
      console.error('Sync error:', err);
    }
  };

  // ── Status indicators ──────────────────────────────────────────────────
  const statusMeta: Record<string, { icon: React.ReactNode; cls: string }> = {
    online: { icon: <FaWifi className="text-xs" />, cls: 'bg-emerald-100 text-emerald-700' },
    offline: { icon: <FaExclamationTriangle className="text-xs" />, cls: 'bg-red-100 text-red-600' },
    syncing: { icon: <FaSync className="text-xs animate-spin" />, cls: 'bg-blue-100 text-blue-700' },
  };

  // ── Statistics ──────────────────────────────────────────────────────────
  const stats = [
    { label: 'Total Devices', value: devices.length, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Online', value: devices.filter(d => d.status === 'online').length, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { label: 'Offline', value: devices.filter(d => d.status === 'offline').length, color: 'text-red-500', bg: 'bg-red-50' },
    { label: 'Enrolled Employees', value: employees.filter(e => e.fingerprint_id).length, color: 'text-blue-500', bg: 'bg-blue-50' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FaSync className="text-4xl text-accent animate-spin mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Loading devices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">
            Admin Configuration
          </p>
          <h1 className="font-primary text-3xl text-gray-900">Fingerprint Device Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Configure and manage fingerprint attendance devices across all branches
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setPanel('add');
          }}
          className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors shadow-lg"
        >
          <FaPlus /> Add New Device
        </button>
      </div>

      {/* ── Statistics ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, color, bg }) => (
          <div key={label} className={`${bg} p-5 shadow-sm rounded-xl border border-white/60`}>
            <p className={`font-primary text-3xl ${color} mb-1`}>{value}</p>
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Info Banner ────────────────────────────────────────────────── */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl px-5 py-4">
        <FaFingerprint className="text-blue-500 text-lg shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <p className="font-semibold mb-1">Admin Device Configuration</p>
          <p className="text-blue-600">
            Manage all fingerprint devices from here. Add new devices, configure network settings,
            test connections, and sync employee data. Changes affect all users immediately.
          </p>
        </div>
      </div>

      {/* ── Add/Edit Panel ─────────────────────────────────────────────── */}
      {panel && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-primary text-xl">
                  {panel === 'add' ? 'Add New Device' : 'Edit Device'}
                </h2>
                <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px] mt-0.5">
                  Configure device network and location settings
                </p>
              </div>
              <button
                onClick={() => {
                  setPanel(null);
                  setEditing(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FaTimes className="text-lg" />
              </button>
            </div>
            <DeviceForm
              initial={editing || undefined}
              onSave={panel === 'add' ? handleAddDevice : handleUpdateDevice}
              onCancel={() => {
                setPanel(null);
                setEditing(null);
              }}
            />
          </div>
        </div>
      )}

      {/* ── Device Grid ────────────────────────────────────────────────── */}
      {devices.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
          <FaServer className="text-5xl text-gray-300 mx-auto mb-4" />
          <h3 className="font-primary text-xl text-gray-400 mb-2">No Devices Configured</h3>
          <p className="text-sm text-gray-400 mb-6">
            Add your first fingerprint device to start tracking employee attendance
          </p>
          <button
            onClick={() => {
              setEditing(null);
              setPanel('add');
            }}
            className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors"
          >
            <FaPlus /> Add First Device
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {devices.map(device => {
            const meta = statusMeta[device.status];
            const log = syncLog[device.id];

            return (
              <div
                key={device.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Device header */}
                <div
                  className={`px-5 py-4 flex items-center justify-between ${
                    device.status === 'online'
                      ? 'bg-emerald-50'
                      : device.status === 'syncing'
                      ? 'bg-blue-50'
                      : 'bg-red-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                      <FaServer className="text-accent text-base" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{device.name}</p>
                      <p className="text-xs text-gray-500">{device.device_id}</p>
                    </div>
                  </div>
                  <span
                    className={`flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full ${meta.cls}`}
                  >
                    {meta.icon} {device.status}
                  </span>
                </div>

                {/* Device details */}
                <div className="px-5 py-4 space-y-2.5 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <FaNetworkWired className="text-xs text-gray-400" />
                    <span className="text-xs text-gray-400">Network:</span>
                    <span className="font-medium">{device.ip_address}:{device.port}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <FaMapMarkerAlt className="text-xs text-gray-400" />
                    <span className="text-xs text-gray-400">Location:</span>
                    <span className="font-medium">{device.location || 'Not set'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <FaGlobe className="text-xs text-gray-400" />
                    <span className="text-xs text-gray-400">Timezone:</span>
                    <span className="font-medium text-xs">{device.timezone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <FaClock className="text-xs text-gray-400" />
                    <span className="text-xs text-gray-400">Last Sync:</span>
                    <span className="text-xs text-gray-500">
                      {device.last_sync
                        ? new Date(device.last_sync).toLocaleString()
                        : 'Never'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <FaUsers className="text-xs text-gray-400" />
                    <span className="text-xs text-gray-400">Employees:</span>
                    <span className="font-medium">{device.employee_count}</span>
                  </div>
                </div>

                {/* Sync status */}
                {log && device.status !== 'syncing' && (
                  <div className="mx-5 mb-4 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold mb-1">
                      <FaCheckCircle className="text-[10px]" />
                      Synced at {log.time}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-emerald-600">
                      <FaUserCheck className="text-[9px]" />
                      {log.count} employees synced
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="px-5 pb-4 flex flex-col gap-2">
                  <button
                    onClick={() => handleSyncDevice(device.id)}
                    disabled={device.status === 'syncing'}
                    className="flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[1px] text-[10px] py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40"
                  >
                    <FaSync className={device.status === 'syncing' ? 'animate-spin' : ''} />
                    {device.status === 'syncing' ? 'Syncing...' : 'Test & Sync'}
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditing(device);
                        setPanel('edit');
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 border border-gray-200 rounded-xl text-gray-600 py-2 hover:text-accent hover:border-accent transition-colors"
                    >
                      <FaEdit className="text-xs" />
                      <span className="text-[10px] font-tertiary uppercase tracking-[1px]">Edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteDevice(device.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 border border-gray-200 rounded-xl text-gray-600 py-2 hover:text-red-500 hover:border-red-200 transition-colors"
                    >
                      <FaTrash className="text-xs" />
                      <span className="text-[10px] font-tertiary uppercase tracking-[1px]">Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Employee Enrollment Section ─────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
          <h3 className="font-primary text-lg">Employee Fingerprint Enrollment</h3>
          <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px] mt-0.5">
            {employees.filter(e => e.fingerprint_id).length} of {employees.length} employees enrolled
          </p>
        </div>
        <div className="p-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto">
            {employees.map(emp => (
              <div
                key={emp.id}
                className={`flex items-center gap-3 p-3 rounded-xl border ${
                  emp.fingerprint_id
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0">
                  {emp.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{emp.name}</p>
                  <p className="text-[10px] text-gray-400">{emp.department}</p>
                </div>
                {emp.fingerprint_id ? (
                  <FaCheckCircle className="text-emerald-500 text-sm shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
