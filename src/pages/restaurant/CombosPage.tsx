/**
 * Combos & Packages — bundle items at a combined price.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaLayerGroup, FaMinus } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface ComboComponent { id:number; menu_item:number; item_name:string; item_price:string; quantity:number; }
interface Combo { id:number; name:string; description:string; price:string; is_active:boolean; components:ComboComponent[]; saving:number; }
interface MenuItem { id:number; name:string; price:string; }

export default function CombosPage() {
  const [combos,   setCombos]   = useState<Combo[]>([]);
  const [items,    setItems]    = useState<MenuItem[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string|null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing,  setEditing]  = useState<number|null>(null);
  const [form, setForm] = useState({
    name: '', description: '', price: '', is_active: true,
    components: [] as { menu_item: number; quantity: number }[],
  });
  const [pickItem, setPickItem] = useState<number>(0);
  const [saving,   setSaving]   = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [cr, ir] = await Promise.all([
        fetch(`${BASE}/restaurant/combos/`, { headers: authHdr() }),
        fetch(`${BASE}/restaurant/menu-items/?page_size=200`, { headers: authHdr() }),
      ]);
      if (!cr.ok || !ir.ok) throw new Error('Failed to load combos');
      const [cd, id_] = await Promise.all([cr.json(), ir.json()]);
      const loadedItems: MenuItem[] = Array.isArray(id_) ? id_ : (id_.results ?? []);
      setCombos(Array.isArray(cd) ? cd : (cd.results ?? []));
      setItems(loadedItems);
      if (loadedItems.length > 0 && !pickItem) setPickItem(loadedItems[0].id);
    } catch {
      setError('Could not load combos. Please try again.');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const openNew = () => {
    setForm({ name:'', description:'', price:'', is_active:true, components:[] });
    if (items.length > 0) setPickItem(items[0].id);
    setEditing(null); setShowForm(true);
  };
  const openEdit = (c: Combo) => {
    setForm({
      name: c.name, description: c.description, price: c.price, is_active: c.is_active,
      components: c.components.map(cp => ({ menu_item: cp.menu_item, quantity: cp.quantity })),
    });
    if (items.length > 0) setPickItem(items[0].id);
    setEditing(c.id); setShowForm(true);
  };

  const addComponent = () => {
    if (!pickItem) return;
    setForm(f => {
      const existing = f.components.find(c => c.menu_item === pickItem);
      if (existing) {
        return { ...f, components: f.components.map(c => c.menu_item === pickItem ? { ...c, quantity: c.quantity + 1 } : c) };
      }
      return { ...f, components: [...f.components, { menu_item: pickItem, quantity: 1 }] };
    });
  };

  const updateComponentQty = (menuItemId: number, delta: number) => {
    setForm(f => ({
      ...f,
      components: f.components
        .map(c => c.menu_item === menuItemId ? { ...c, quantity: c.quantity + delta } : c)
        .filter(c => c.quantity > 0),
    }));
  };

  const componentsValue = form.components.reduce((sum, c) => {
    const it = items.find(i => i.id === c.menu_item);
    return sum + (it ? parseFloat(it.price) * c.quantity : 0);
  }, 0);

  const save = async () => {
    if (!form.name.trim() || !form.price) return;
    setSaving(true); setError(null);
    try {
      const url = editing ? `${BASE}/restaurant/combos/${editing}/` : `${BASE}/restaurant/combos/`;
      const r = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: authHdr(),
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          price: form.price,
          is_active: form.is_active,
          components_input: form.components,
        }),
      });
      if (!r.ok) throw new Error('Save failed');
      await load(); setShowForm(false);
    } catch {
      setError('Failed to save combo. Check all fields and try again.');
    } finally { setSaving(false); }
  };

  const del = async (id: number) => {
    if (!confirm('Delete combo?')) return;
    await fetch(`${BASE}/restaurant/combos/${id}/`, { method:'DELETE', headers: authHdr() });
    load();
  };

  const toggleActive = async (c: Combo) => {
    await fetch(`${BASE}/restaurant/combos/${c.id}/`, {
      method: 'PATCH', headers: authHdr(), body: JSON.stringify({ is_active: !c.is_active }),
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Combos & Packages</h1>
          <p className="text-gray-400 text-xs mt-0.5">Bundle menu items together at a special combined price with automatic savings</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors">
          <FaPlus className="text-[10px]" /> New Combo
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-4 py-3 rounded-xl">{error}</div>}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : combos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <FaLayerGroup className="text-5xl text-gray-200"/>
          <p className="text-gray-400 text-sm">No combos yet</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Create First Combo</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {combos.map(c => (
            <div key={c.id} className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all p-5 flex flex-col ${c.is_active ? 'border-gray-200/80' : 'border-gray-200 opacity-65'}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">{c.name}</h3>
                  {c.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{c.description}</p>}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={()=>openEdit(c)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent transition-colors"><FaEdit className="text-xs"/></button>
                  <button onClick={()=>del(c.id)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"><FaTrash className="text-xs"/></button>
                </div>
              </div>
              <div className="space-y-1.5 mb-4 flex-1">
                {c.components.map(comp => (
                  <div key={comp.id} className="flex items-center gap-2 text-xs text-gray-600">
                    <span className="w-5 h-5 rounded-full bg-accent/10 text-accent font-bold flex items-center justify-center text-[10px]">{comp.quantity}</span>
                    <span className="flex-1 truncate">{comp.item_name}</span>
                    <span className="text-gray-400">${parseFloat(comp.item_price).toFixed(2)}</span>
                  </div>
                ))}
                {c.components.length === 0 && <p className="text-xs text-gray-400 italic">No dishes added yet — click edit to add items</p>}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div>
                  <p className="text-accent font-bold text-xl">${parseFloat(c.price).toFixed(2)}</p>
                  {c.saving > 0 && <p className="text-xs text-emerald-600 font-medium">Save ${c.saving.toFixed(2)}</p>}
                </div>
                <button onClick={() => toggleActive(c)}
                  className={`text-[10px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full transition-colors ${c.is_active ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                  {c.is_active ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-primary text-xl">{editing ? 'Edit' : 'New'} Combo</h3>
              <button onClick={()=>setShowForm(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Name *</label>
              <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Family Combo" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
              <textarea value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={2} placeholder="Describe what's included in this combo…" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent resize-none"/>
            </div>

            {/* Component Items Builder */}
            <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500">Included Dishes</label>
                {componentsValue > 0 && (
                  <span className="text-[11px] text-gray-500">Value: <strong className="text-gray-800">${componentsValue.toFixed(2)}</strong></span>
                )}
              </div>
              <div className="flex gap-2">
                <select value={pickItem} onChange={e => setPickItem(Number(e.target.value))}
                  className="flex-1 border border-gray-200 bg-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent">
                  {items.map(it => <option key={it.id} value={it.id}>{it.name} (${parseFloat(it.price).toFixed(2)})</option>)}
                </select>
                <button type="button" onClick={addComponent}
                  className="px-3 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 shrink-0">
                  + Add
                </button>
              </div>
              {form.components.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {form.components.map(c => {
                    const it = items.find(i => i.id === c.menu_item);
                    return (
                      <div key={c.menu_item} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-100 text-xs">
                        <span className="font-medium text-gray-800 truncate flex-1">{it?.name ?? `Item #${c.menu_item}`}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" onClick={() => updateComponentQty(c.menu_item, -1)} className="w-6 h-6 rounded-md bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"><FaMinus className="text-[9px]"/></button>
                          <span className="w-5 text-center font-bold">{c.quantity}</span>
                          <button type="button" onClick={() => updateComponentQty(c.menu_item, 1)} className="w-6 h-6 rounded-md bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"><FaPlus className="text-[9px]"/></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Combined Price ($) *</label>
              <input type="number" step="0.01" min="0" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              {componentsValue > 0 && form.price && parseFloat(form.price) < componentsValue && (
                <p className="text-xs text-emerald-600 mt-1 font-medium">Guests save ${(componentsValue - parseFloat(form.price)).toFixed(2)}</p>
              )}
            </div>

            <div className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer ${form.is_active ? 'border-emerald-200 bg-emerald-50' : 'border-gray-100'}`} onClick={()=>setForm(f=>({...f,is_active:!f.is_active}))}>
              <div className={`w-10 h-5 rounded-full ${form.is_active ? 'bg-emerald-400' : 'bg-gray-300'} relative`}>
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.is_active ? 'left-5' : 'left-0.5'}`}/>
              </div>
              <span className="text-sm font-medium">{form.is_active ? 'Active' : 'Inactive'}</span>
            </div>
            <button onClick={save} disabled={saving || !form.name || !form.price} className="w-full py-3 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
              {saving ? '…' : 'Save Combo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
