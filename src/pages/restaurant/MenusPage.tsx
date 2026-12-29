/**
 * Named Menus — create and manage menus, assign categories and outlets.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaCheck, FaEdit, FaTrash, FaBook } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface ApiMenu { id: number; name: string; description: string; is_active: boolean; categories: {id:number;name:string;icon:string}[]; created_at: string; }
interface ApiCategory { id: number; name: string; icon: string; }

export default function MenusPage() {
  const [menus,      setMenus]      = useState<ApiMenu[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState<string|null>(null);
  const [showForm,   setShowForm]   = useState(false);
  const [editing,    setEditing]    = useState<number|null>(null);
  const [form, setForm] = useState({ name: '', description: '', is_active: true, category_ids: [] as number[] });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [mr, cr] = await Promise.all([
        fetch(`${BASE}/restaurant/menus/`, { headers: authHdr() }),
        fetch(`${BASE}/restaurant/categories/`, { headers: authHdr() }),
      ]);
      if (!mr.ok || !cr.ok) throw new Error('Failed');
      const [md, cd] = await Promise.all([mr.json(), cr.json()]);
      setMenus(Array.isArray(md) ? md : (md.results ?? []));
      setCategories(Array.isArray(cd) ? cd : (cd.results ?? []));
    } catch { setError('Could not load named menus.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openNew  = () => { setForm({ name:'', description:'', is_active:true, category_ids:[] }); setEditing(null); setShowForm(true); };
  const openEdit = (m: ApiMenu) => { setForm({ name:m.name, description:m.description, is_active:m.is_active, category_ids: m.categories.map(c=>c.id) }); setEditing(m.id); setShowForm(true); };

  const toggleCat = (id: number) =>
    setForm(f => ({ ...f, category_ids: f.category_ids.includes(id) ? f.category_ids.filter(x=>x!==id) : [...f.category_ids, id] }));

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    const url    = editing ? `${BASE}/restaurant/menus/${editing}/` : `${BASE}/restaurant/menus/`;
    const method = editing ? 'PATCH' : 'POST';
    const r = await fetch(url, { method, headers: authHdr(), body: JSON.stringify(form) });
    if (r.ok) { await load(); setShowForm(false); }
    setSaving(false);
  };

  const del = async (id: number) => {
    if (!confirm('Delete this menu?')) return;
    await fetch(`${BASE}/restaurant/menus/${id}/`, { method:'DELETE', headers: authHdr() });
    load();
  };

  const toggleActive = async (m: ApiMenu) => {
    await fetch(`${BASE}/restaurant/menus/${m.id}/`, {
      method: 'PATCH', headers: authHdr(), body: JSON.stringify({ is_active: !m.is_active }),
    });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Named Menus</h1>
          <p className="text-gray-400 text-xs mt-0.5">Group categories into distinct menus (e.g. Breakfast, Dinner, Lounge) for scheduling across outlets</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors">
          <FaPlus className="text-[10px]" /> New Menu
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-4 py-3 rounded-xl">{error}</div>}

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_,i)=><div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : menus.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <FaBook className="text-5xl text-gray-200" />
          <p className="text-gray-400 text-sm">No menus yet</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Create First Menu</button>
        </div>
      ) : (
        <div className="space-y-3">
          {menus.map(m => (
            <div key={m.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <FaBook className="text-accent text-lg" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-gray-900">{m.name}</h3>
                  {!m.is_active && <span className="text-[9px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full uppercase tracking-wide">Inactive</span>}
                </div>
                {m.description && <p className="text-xs text-gray-400 mt-0.5">{m.description}</p>}
                <div className="flex gap-1 mt-1.5 flex-wrap">
                  {m.categories.map(c => (
                    <span key={c.id} className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                      {c.icon && `${c.icon} `}{c.name}
                    </span>
                  ))}
                  {m.categories.length === 0 && <span className="text-[9px] text-gray-300">No categories assigned</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => toggleActive(m)}
                  className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full ${m.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                  {m.is_active ? 'Active' : 'Inactive'}
                </button>
                <button onClick={() => openEdit(m)} className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors"><FaEdit className="text-xs"/></button>
                <button onClick={() => del(m.id)} className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><FaTrash className="text-xs"/></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={()=>setShowForm(false)}/>
          <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b sticky top-0 bg-white z-10">
              <h3 className="font-primary text-xl text-gray-900">{editing ? 'Edit Menu' : 'New Menu'}</h3>
              <button onClick={()=>setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Name *</label>
                <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" placeholder="e.g. Breakfast Menu"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
                <textarea value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}
                  rows={2} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent resize-none"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Categories</label>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {categories.map(c => (
                    <div key={c.id}
                      onClick={() => toggleCat(c.id)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer border transition-all
                        ${form.category_ids.includes(c.id) ? 'bg-accent/10 border-accent' : 'border-gray-100 hover:border-gray-200'}`}>
                      <span className="text-lg">{c.icon || '🍽️'}</span>
                      <span className="text-sm text-gray-700">{c.name}</span>
                      {form.category_ids.includes(c.id) && <FaCheck className="ml-auto text-accent text-xs"/>}
                    </div>
                  ))}
                </div>
              </div>
              <div className={`flex items-center gap-4 p-3 rounded-xl border-2 cursor-pointer transition-all ${form.is_active ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'}`}
                onClick={()=>setForm(f=>({...f,is_active:!f.is_active}))}>
                <div className={`relative w-10 h-5 rounded-full ${form.is_active ? 'bg-emerald-400' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.is_active ? 'left-5' : 'left-0.5'}`}/>
                </div>
                <span className="text-sm font-medium text-gray-700">{form.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3">
              <button onClick={save} disabled={saving || !form.name.trim()}
                className="w-full py-3.5 rounded-xl text-white font-bold text-sm uppercase tracking-widest disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
                {saving ? '…' : 'Save Menu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
