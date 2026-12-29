/**
 * Outlet Management — manage Restaurant, Bar, Café, Pool, Room Service, Banquet
 */
import { useState, useEffect } from 'react';
import {
  FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaStore,
  FaToggleOn, FaToggleOff,
} from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr(): Record<string, string> {
  const t = localStorage.getItem('abh_access_token');
  return t ? { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}

interface Outlet {
  id: number; name: string; type: string; description: string;
  capacity: number; open_time: string | null; close_time: string | null;
  is_active: boolean; table_count: number; created_at: string;
}

const TYPE_ICONS: Record<string, string> = {
  restaurant: '🍽️', bar: '🍸', cafe: '☕', pool: '🏊', room_service: '🛎️', banquet: '🎉',
};
const TYPE_COLOURS: Record<string, string> = {
  restaurant: 'bg-amber-100 text-amber-700',
  bar:        'bg-purple-100 text-purple-700',
  cafe:       'bg-brown-100 text-yellow-800',
  pool:       'bg-blue-100 text-blue-700',
  room_service: 'bg-emerald-100 text-emerald-700',
  banquet:    'bg-rose-100 text-rose-700',
};

const EMPTY: Omit<Outlet,'id'|'table_count'|'created_at'> = {
  name: '', type: 'restaurant', description: '',
  capacity: 0, open_time: '', close_time: '', is_active: true,
};

export default function OutletManagement() {
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm]       = useState<typeof EMPTY>(EMPTY);
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving]    = useState(false);
  const [error, setError]      = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/restaurant/outlets/`, { headers: authHdr() });
      const d = await r.json();
      setOutlets(Array.isArray(d) ? d : (d.results ?? []));
    } catch { /* backend down */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openNew  = () => { setForm(EMPTY); setEditing(null); setShowForm(true); setError(''); };
  const openEdit = (o: Outlet) => {
    setForm({ name: o.name, type: o.type, description: o.description,
              capacity: o.capacity, open_time: o.open_time ?? '',
              close_time: o.close_time ?? '', is_active: o.is_active });
    setEditing(o.id); setShowForm(true); setError('');
  };

  const save = async () => {
    if (!form.name.trim()) { setError('Name is required.'); return; }
    setSaving(true);
    const url = editing
      ? `${BASE}/restaurant/outlets/${editing}/`
      : `${BASE}/restaurant/outlets/`;
    const method = editing ? 'PATCH' : 'POST';
    try {
      const r = await fetch(url, { method, headers: authHdr(), body: JSON.stringify(form) });
      if (!r.ok) throw new Error();
      await load();
      setShowForm(false);
    } catch { setError('Save failed. Check your connection.'); }
    finally { setSaving(false); }
  };

  const del = async (id: number) => {
    if (!confirm('Delete this outlet?')) return;
    await fetch(`${BASE}/restaurant/outlets/${id}/`, { method: 'DELETE', headers: authHdr() });
    load();
  };

  const toggle = async (o: Outlet) => {
    await fetch(`${BASE}/restaurant/outlets/${o.id}/`, {
      method: 'PATCH', headers: authHdr(),
      body: JSON.stringify({ is_active: !o.is_active }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Outlet Management</h1>
          <p className="text-gray-400 text-sm mt-1">Manage restaurants, bars, café, pool, room service & banquet</p>
        </div>
        <button onClick={openNew}
          className="flex items-center gap-2 bg-accent text-white px-4 py-2.5 rounded-xl font-tertiary uppercase tracking-[2px] text-xs hover:bg-accent-hover transition-colors shadow-lg shadow-accent/30">
          <FaPlus /> Add Outlet
        </button>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : outlets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 bg-white rounded-2xl border border-gray-100">
          <FaStore className="text-5xl text-gray-200" />
          <p className="text-gray-400 font-tertiary uppercase tracking-[2px] text-xs">No outlets yet</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-accent-hover transition-colors">
            Add First Outlet
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {outlets.map(o => (
            <div key={o.id} className={`bg-white rounded-2xl border-2 shadow-sm hover:shadow-md transition-all ${o.is_active ? 'border-transparent' : 'border-gray-200 opacity-60'}`}>
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{TYPE_ICONS[o.type] ?? '🏢'}</span>
                    <div>
                      <h3 className="font-semibold text-gray-900">{o.name}</h3>
                      <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${TYPE_COLOURS[o.type] ?? 'bg-gray-100 text-gray-600'}`}>
                        {o.type.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => toggle(o)} className="text-gray-300 hover:text-emerald-500 transition-colors text-xl">
                    {o.is_active ? <FaToggleOn className="text-emerald-500" /> : <FaToggleOff />}
                  </button>
                </div>

                {o.description && (
                  <p className="text-xs text-gray-400 mb-3 line-clamp-2">{o.description}</p>
                )}

                <div className="flex gap-4 text-xs text-gray-500 mb-4 flex-wrap">
                  {o.capacity > 0 && <span>💺 {o.capacity} seats</span>}
                  {o.table_count > 0 && <span>🪑 {o.table_count} tables</span>}
                  {o.open_time && o.close_time && (
                    <span>🕐 {o.open_time} – {o.close_time}</span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button onClick={() => openEdit(o)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-50 hover:bg-accent hover:text-white text-gray-600 text-xs font-tertiary uppercase tracking-[1px] transition-colors">
                    <FaEdit className="text-[10px]" /> Edit
                  </button>
                  <button onClick={() => del(o.id)}
                    className="flex items-center justify-center w-9 py-2 rounded-xl bg-gray-50 hover:bg-red-500 hover:text-white text-gray-400 transition-colors">
                    <FaTrash className="text-[10px]" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide-over form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h3 className="font-primary text-xl text-gray-900">
                {editing ? 'Edit Outlet' : 'New Outlet'}
              </h3>
              <button onClick={() => setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors">
                <FaTimes />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {error && <p className="bg-red-50 text-red-500 text-xs px-3 py-2 rounded-xl">{error}</p>}

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Outlet Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
                  placeholder="e.g. Rooftop Bar" />
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Type *</label>
                <select value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent">
                  <option value="restaurant">🍽️ Restaurant</option>
                  <option value="bar">🍸 Bar</option>
                  <option value="cafe">☕ Café</option>
                  <option value="pool">🏊 Pool</option>
                  <option value="room_service">🛎️ Room Service</option>
                  <option value="banquet">🎉 Banquet</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))}
                  rows={3} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Seating Capacity</label>
                <input type="number" min={0} value={form.capacity}
                  onChange={e => setForm(f => ({...f, capacity: Number(e.target.value)}))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Opens</label>
                  <input type="time" value={form.open_time ?? ''}
                    onChange={e => setForm(f => ({...f, open_time: e.target.value}))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Closes</label>
                  <input type="time" value={form.close_time ?? ''}
                    onChange={e => setForm(f => ({...f, close_time: e.target.value}))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
                </div>
              </div>

              <div className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all
                ${form.is_active ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'}`}
                onClick={() => setForm(f => ({...f, is_active: !f.is_active}))}>
                <div className={`relative w-12 h-6 rounded-full transition-colors ${form.is_active ? 'bg-emerald-400' : 'bg-gray-300'}`}>
                  <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${form.is_active ? 'left-7' : 'left-1'}`} />
                </div>
                <p className="text-sm font-semibold text-gray-800">
                  {form.is_active ? '✅ Active' : '⏸ Inactive'}
                </p>
              </div>
            </div>
            <div className="px-6 pb-6 pt-3 border-t border-gray-100">
              <button onClick={save} disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-bold text-sm uppercase tracking-widest shadow-lg transition-all disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
                {saving ? '…' : <><FaCheck /> Save Outlet</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
