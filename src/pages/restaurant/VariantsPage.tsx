/**
 * Variants — manage size/portion options per menu item.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaSearch } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Variant { id:number; menu_item:number; label:string; price:string; is_active:boolean; sort_order:number; }
interface MenuItem { id:number; name:string; category_name:string; }

export default function VariantsPage() {
  const [items,    setItems]    = useState<MenuItem[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selItem,  setSelItem]  = useState<number|null>(null);
  const [itemSearch, setItemSearch] = useState('');
  const [error,    setError]    = useState<string|null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing,  setEditing]  = useState<number|null>(null);
  const [form, setForm] = useState({ menu_item: 0, label: '', price: '', is_active: true, sort_order: 0 });
  const [saving, setSaving] = useState(false);

  const loadItems = async () => {
    try {
      const r = await fetch(`${BASE}/restaurant/menu-items/?page_size=200`, { headers: authHdr() });
      if (!r.ok) throw new Error('Failed');
      const d = await r.json();
      const list: MenuItem[] = Array.isArray(d) ? d : (d.results ?? []);
      setItems(list);
      if (list.length > 0 && selItem === null) {
        setSelItem(list[0].id);
        loadVariants(list[0].id);
      }
    } catch { setError('Could not load menu items.'); }
  };
  const loadVariants = async (itemId?: number) => {
    try {
      const q = itemId ? `?menu_item=${itemId}` : '';
      const r = await fetch(`${BASE}/restaurant/variants/${q}`, { headers: authHdr() });
      if (!r.ok) throw new Error('Failed');
      const d = await r.json();
      setVariants(Array.isArray(d) ? d : (d.results ?? []));
    } catch { setError('Could not load variants.'); }
  };

  useEffect(() => { loadItems(); }, []); // eslint-disable-line

  const selectItem = (id: number) => { setSelItem(id); loadVariants(id); };

  const openNew  = () => { setForm({ menu_item: selItem ?? 0, label:'', price:'', is_active:true, sort_order:0 }); setEditing(null); setShowForm(true); };
  const openEdit = (v: Variant) => { setForm({ menu_item:v.menu_item, label:v.label, price:v.price, is_active:v.is_active, sort_order:v.sort_order }); setEditing(v.id); setShowForm(true); };

  const save = async () => {
    if (!form.label.trim() || !form.price) return;
    setSaving(true); setError(null);
    try {
      const url    = editing ? `${BASE}/restaurant/variants/${editing}/` : `${BASE}/restaurant/variants/`;
      const method = editing ? 'PATCH' : 'POST';
      const r = await fetch(url, { method, headers: authHdr(), body: JSON.stringify(form) });
      if (!r.ok) throw new Error('Save failed');
      await loadVariants(selItem ?? undefined);
      setShowForm(false);
    } catch { setError('Failed to save variant.'); }
    finally { setSaving(false); }
  };

  const toggleActive = async (v: Variant) => {
    await fetch(`${BASE}/restaurant/variants/${v.id}/`, {
      method: 'PATCH', headers: authHdr(), body: JSON.stringify({ is_active: !v.is_active }),
    });
    loadVariants(selItem ?? undefined);
  };

  const del = async (id: number) => {
    if (!confirm('Delete variant?')) return;
    await fetch(`${BASE}/restaurant/variants/${id}/`, { method:'DELETE', headers: authHdr() });
    loadVariants(selItem ?? undefined);
  };

  const displayed = selItem ? variants.filter(v => v.menu_item === selItem) : variants;
  const filteredItems = items.filter(i => i.name.toLowerCase().includes(itemSearch.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Item Variants</h1>
          <p className="text-gray-400 text-xs mt-0.5">Configure size, portion, and price options (e.g. Small / Regular / Large) for each dish</p>
        </div>
        {selItem && (
          <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors">
            <FaPlus className="text-[10px]" /> Add Variant
          </button>
        )}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-4 py-3 rounded-xl">{error}</div>}

      <div className="grid lg:grid-cols-4 gap-5">
        {/* Item selector */}
        <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 space-y-1 overflow-y-auto max-h-[65vh] admin-scroll">
          <div className="relative mb-2">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
            <input value={itemSearch} onChange={e => setItemSearch(e.target.value)} placeholder="Search dishes…"
              className="w-full border border-gray-200 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-accent" />
          </div>
          {filteredItems.map(item => (
            <button key={item.id} onClick={() => selectItem(item.id)}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${selItem === item.id ? 'bg-gray-900 text-white shadow-sm' : 'hover:bg-gray-50 text-gray-700'}`}>
              <p className="font-medium truncate text-xs">{item.name}</p>
              <p className={`text-[10px] ${selItem === item.id ? 'text-white/70' : 'text-gray-400'}`}>{item.category_name}</p>
            </button>
          ))}
        </div>

        {/* Variants list */}
        <div className="lg:col-span-3 space-y-3">
          {!selItem ? (
            <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-3">
              <p className="text-gray-400 text-sm">Select a menu item to manage its variants</p>
            </div>
          ) : displayed.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100 gap-3">
              <p className="text-gray-400 text-sm">No variants yet for this item</p>
              <button onClick={openNew} className="bg-accent text-white px-5 py-2 rounded-xl text-xs font-semibold">Add Variant</button>
            </div>
          ) : displayed.map(v => (
            <div key={v.id} className="bg-white rounded-2xl border border-gray-200/80 p-4 flex items-center gap-4 shadow-sm">
              <div className={`w-2 h-10 rounded-full ${v.is_active ? 'bg-emerald-400' : 'bg-gray-200'}`}/>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{v.label}</p>
                <p className="text-xs text-gray-400">Sort order: {v.sort_order}</p>
              </div>
              <p className="text-accent font-bold text-lg">${parseFloat(v.price).toFixed(2)}</p>
              <button onClick={() => toggleActive(v)}
                className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full ${v.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                {v.is_active ? 'Active' : 'Inactive'}
              </button>
              <button onClick={() => openEdit(v)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent transition-colors"><FaEdit className="text-xs"/></button>
              <button onClick={() => del(v.id)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"><FaTrash className="text-xs"/></button>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-primary text-xl text-gray-900">{editing ? 'Edit' : 'New'} Variant</h3>
              <button onClick={() => setShowForm(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Label *</label>
              <input value={form.label} onChange={e=>setForm(f=>({...f,label:e.target.value}))}
                placeholder="e.g. Small / Medium / Large"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Price ($) *</label>
              <input type="number" step="0.01" min="0" value={form.price}
                onChange={e=>setForm(f=>({...f,price:e.target.value}))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Sort Order</label>
                <input type="number" min="0" value={form.sort_order} onChange={e=>setForm(f=>({...f,sort_order:Number(e.target.value)}))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
              <div className={`flex items-end pb-0.5`}>
                <div className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer w-full ${form.is_active ? 'border-emerald-200 bg-emerald-50' : 'border-gray-100'}`}
                  onClick={()=>setForm(f=>({...f,is_active:!f.is_active}))}>
                  <div className={`w-8 h-4 rounded-full ${form.is_active ? 'bg-emerald-400' : 'bg-gray-300'} relative`}>
                    <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-all ${form.is_active ? 'left-4' : 'left-0.5'}`}/>
                  </div>
                  <span className="text-xs font-medium">{form.is_active ? 'Active' : 'Off'}</span>
                </div>
              </div>
            </div>
            <button onClick={save} disabled={saving || !form.label || !form.price}
              className="w-full py-3 rounded-xl text-white font-bold text-sm disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
              {saving ? '…' : 'Save'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
