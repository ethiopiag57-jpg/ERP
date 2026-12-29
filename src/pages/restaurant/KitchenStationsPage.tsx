/**
 * Kitchen Stations — define stations and route menu categories to them.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaCheck } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Station { id:number; name:string; description:string; colour:string; is_active:boolean; categories:{id:number;name:string}[]; }
interface Category { id:number; name:string; icon:string; }

const PRESET_COLOURS = ['#ef4444','#f97316','#eab308','#22c55e','#3b82f6','#8b5cf6','#ec4899','#6b7280'];

export default function KitchenStationsPage() {
  const [stations,   setStations]   = useState<Station[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [editing,    setEditing]    = useState<number|null>(null);
  const [form, setForm] = useState({ name:'', description:'', colour:'#ef4444', is_active:true, category_ids:[] as number[] });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const [sr, cr] = await Promise.all([
      fetch(`${BASE}/restaurant/kitchen-stations/`, { headers: authHdr() }),
      fetch(`${BASE}/restaurant/categories/`, { headers: authHdr() }),
    ]);
    const [sd, cd] = await Promise.all([sr.json(), cr.json()]);
    setStations(Array.isArray(sd) ? sd : (sd.results ?? []));
    setCategories(Array.isArray(cd) ? cd : (cd.results ?? []));
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openNew  = () => { setForm({ name:'', description:'', colour:'#ef4444', is_active:true, category_ids:[] }); setEditing(null); setShowForm(true); };
  const openEdit = (s:Station) => { setForm({ name:s.name, description:s.description, colour:s.colour, is_active:s.is_active, category_ids:s.categories.map(c=>c.id) }); setEditing(s.id); setShowForm(true); };
  const toggleCat = (id:number) => setForm(f => ({ ...f, category_ids: f.category_ids.includes(id) ? f.category_ids.filter(x=>x!==id) : [...f.category_ids, id] }));

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    const url = editing ? `${BASE}/restaurant/kitchen-stations/${editing}/` : `${BASE}/restaurant/kitchen-stations/`;
    await fetch(url, { method: editing?'PATCH':'POST', headers: authHdr(), body: JSON.stringify(form) });
    await load(); setShowForm(false); setSaving(false);
  };
  const del = async (id:number) => {
    if (!confirm('Delete station?')) return;
    await fetch(`${BASE}/restaurant/kitchen-stations/${id}/`, { method:'DELETE', headers: authHdr() });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Kitchen Stations</h1>
          <p className="text-gray-400 text-sm mt-1">Route menu categories to kitchen stations for the KDS</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2.5 rounded-xl font-tertiary uppercase tracking-[2px] text-xs">
          <FaPlus/> Add Station
        </button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><div key={i} className="h-40 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : stations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <span className="text-6xl">🍳</span>
          <p className="text-gray-400 text-sm">No stations yet — orders will go to "General"</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Add Station</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.map(s => (
            <div key={s.id} className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all p-5 ${!s.is_active ? 'opacity-60' : ''}`}
              style={{ borderTopWidth:'4px', borderTopColor: s.colour }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: s.colour + '22' }}>🍳</span>
                  <div>
                    <h3 className="font-semibold text-gray-900">{s.name}</h3>
                    {!s.is_active && <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 rounded-full">Inactive</span>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={()=>openEdit(s)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent"><FaEdit className="text-xs"/></button>
                  <button onClick={()=>del(s.id)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500"><FaTrash className="text-xs"/></button>
                </div>
              </div>
              {s.description && <p className="text-xs text-gray-400 mb-3">{s.description}</p>}
              <div>
                <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-1.5">Routed Categories</p>
                <div className="flex gap-1 flex-wrap">
                  {s.categories.map(c => (
                    <span key={c.id} className="text-[9px] px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide" style={{ background: s.colour + '22', color: s.colour }}>{c.name}</span>
                  ))}
                  {s.categories.length === 0 && <span className="text-[9px] text-gray-300">No categories assigned</span>}
                </div>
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
              <h3 className="font-primary text-xl">{editing?'Edit':'New'} Station</h3>
              <button onClick={()=>setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Station Name *</label>
                <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Grill, Cold Station, Pastry" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
                <textarea value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={2} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent resize-none"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Colour</label>
                <div className="flex gap-2 flex-wrap">
                  {PRESET_COLOURS.map(c => (
                    <button key={c} onClick={()=>setForm(f=>({...f,colour:c}))}
                      className={`w-9 h-9 rounded-xl border-4 transition-all ${form.colour===c?'border-gray-800 scale-110':'border-transparent hover:border-gray-300'}`}
                      style={{ background: c }}/>
                  ))}
                  <input type="color" value={form.colour} onChange={e=>setForm(f=>({...f,colour:e.target.value}))}
                    className="w-9 h-9 rounded-xl cursor-pointer border border-gray-200"/>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Route Categories</label>
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {categories.map(c => (
                    <div key={c.id} onClick={()=>toggleCat(c.id)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer border transition-all ${form.category_ids.includes(c.id)?'border-accent bg-accent/10':'border-gray-100 hover:border-gray-200'}`}>
                      <span className="text-base">{c.icon||'🍽️'}</span>
                      <span className="text-sm flex-1">{c.name}</span>
                      {form.category_ids.includes(c.id) && <FaCheck className="text-accent text-xs"/>}
                    </div>
                  ))}
                </div>
              </div>
              <div className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer ${form.is_active?'border-emerald-200 bg-emerald-50':'border-gray-100'}`} onClick={()=>setForm(f=>({...f,is_active:!f.is_active}))}>
                <div className={`w-10 h-5 rounded-full ${form.is_active?'bg-emerald-400':'bg-gray-300'} relative`}>
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.is_active?'left-5':'left-0.5'}`}/>
                </div>
                <span className="text-sm font-medium">{form.is_active?'Active':'Inactive'}</span>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3">
              <button onClick={save} disabled={saving || !form.name} className="w-full py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
                {saving?'…':'Save Station'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
