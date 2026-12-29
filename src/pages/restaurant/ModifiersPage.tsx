/**
 * Modifiers & Add-ons — manage modifier groups and modifiers per menu item.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaChevronDown, FaChevronRight, FaSearch } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Modifier { id:number; group:number; name:string; price_delta:string; is_active:boolean; sort_order:number; }
interface ModGroup  { id:number; menu_item:number; name:string; required:boolean; min_select:number; max_select:number; sort_order:number; modifiers:Modifier[]; }
interface MenuItem  { id:number; name:string; category_name:string; }

export default function ModifiersPage() {
  const [items,   setItems]   = useState<MenuItem[]>([]);
  const [groups,  setGroups]  = useState<ModGroup[]>([]);
  const [selItem, setSelItem] = useState<number|null>(null);
  const [itemSearch, setItemSearch] = useState('');
  const [error,   setError]   = useState<string|null>(null);
  const [openGroups, setOpenGroups] = useState<Set<number>>(new Set());

  // Group form
  const [showGrpForm,  setShowGrpForm]  = useState(false);
  const [editingGrp,   setEditingGrp]   = useState<number|null>(null);
  const [grpForm, setGrpForm] = useState({ menu_item:0, name:'', required:false, min_select:0, max_select:1, sort_order:0 });

  // Modifier form
  const [showModForm, setShowModForm] = useState(false);
  const [editingMod,  setEditingMod]  = useState<number|null>(null);
  const [modForm, setModForm] = useState({ group:0, name:'', price_delta:'0', is_active:true, sort_order:0 });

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
        loadGroups(list[0].id);
      }
    } catch { setError('Could not load menu items.'); }
  };
  const loadGroups = async (itemId?: number) => {
    try {
      const q = itemId ? `?menu_item=${itemId}` : '';
      const r = await fetch(`${BASE}/restaurant/modifier-groups/${q}`, { headers: authHdr() });
      if (!r.ok) throw new Error('Failed');
      const d = await r.json();
      const list: ModGroup[] = Array.isArray(d) ? d : (d.results ?? []);
      setGroups(list);
      setOpenGroups(new Set(list.map(g => g.id)));
    } catch { setError('Could not load modifier groups.'); }
  };
  useEffect(() => { loadItems(); }, []); // eslint-disable-line

  const selectItem = (id: number) => { setSelItem(id); loadGroups(id); };
  const toggleGroup = (id: number) => setOpenGroups(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const openNewGrp  = () => { setGrpForm({ menu_item: selItem ?? 0, name:'', required:false, min_select:0, max_select:1, sort_order:0 }); setEditingGrp(null); setShowGrpForm(true); };
  const openEditGrp = (g: ModGroup) => { setGrpForm({ menu_item:g.menu_item, name:g.name, required:g.required, min_select:g.min_select, max_select:g.max_select, sort_order:g.sort_order }); setEditingGrp(g.id); setShowGrpForm(true); };

  const saveGrp = async () => {
    if (!grpForm.name.trim()) return;
    setSaving(true);
    const url = editingGrp ? `${BASE}/restaurant/modifier-groups/${editingGrp}/` : `${BASE}/restaurant/modifier-groups/`;
    await fetch(url, { method: editingGrp ? 'PATCH' : 'POST', headers: authHdr(), body: JSON.stringify(grpForm) });
    await loadGroups(selItem ?? undefined);
    setShowGrpForm(false); setSaving(false);
  };
  const delGrp = async (id: number) => {
    if (!confirm('Delete group + all modifiers?')) return;
    await fetch(`${BASE}/restaurant/modifier-groups/${id}/`, { method:'DELETE', headers: authHdr() });
    loadGroups(selItem ?? undefined);
  };

  const openNewMod  = (groupId: number) => { setModForm({ group:groupId, name:'', price_delta:'0', is_active:true, sort_order:0 }); setEditingMod(null); setShowModForm(true); };
  const openEditMod = (m: Modifier) => { setModForm({ group:m.group, name:m.name, price_delta:m.price_delta, is_active:m.is_active, sort_order:m.sort_order }); setEditingMod(m.id); setShowModForm(true); };

  const saveMod = async () => {
    if (!modForm.name.trim()) return;
    setSaving(true);
    const url = editingMod ? `${BASE}/restaurant/modifiers/${editingMod}/` : `${BASE}/restaurant/modifiers/`;
    await fetch(url, { method: editingMod ? 'PATCH' : 'POST', headers: authHdr(), body: JSON.stringify(modForm) });
    await loadGroups(selItem ?? undefined);
    setShowModForm(false); setSaving(false);
  };
  const delMod = async (id: number) => {
    if (!confirm('Delete modifier?')) return;
    await fetch(`${BASE}/restaurant/modifiers/${id}/`, { method:'DELETE', headers: authHdr() });
    loadGroups(selItem ?? undefined);
  };

  const displayed = selItem ? groups.filter(g => g.menu_item === selItem) : groups;
  const filteredItems = items.filter(i => i.name.toLowerCase().includes(itemSearch.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Modifiers & Add-ons</h1>
          <p className="text-gray-400 text-xs mt-0.5">Create customisable option groups (e.g. Extra Toppings, Cooking Style) and add-on pricing per dish</p>
        </div>
        {selItem && (
          <button onClick={openNewGrp} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors">
            <FaPlus className="text-[10px]" /> Add Group
          </button>
        )}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-4 py-3 rounded-xl">{error}</div>}

      <div className="grid lg:grid-cols-4 gap-5">
        {/* Item selector */}
        <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 overflow-y-auto max-h-[65vh] space-y-1 admin-scroll">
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

        {/* Groups & modifiers */}
        <div className="lg:col-span-3 space-y-4">
          {!selItem ? (
            <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100"><p className="text-gray-400 text-sm">Select a menu item</p></div>
          ) : displayed.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100 gap-3">
              <p className="text-gray-400 text-sm">No modifier groups yet</p>
              <button onClick={openNewGrp} className="bg-accent text-white px-5 py-2 rounded-xl text-sm">Add Group</button>
            </div>
          ) : displayed.map(g => (
            <div key={g.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => toggleGroup(g.id)}>
                {openGroups.has(g.id) ? <FaChevronDown className="text-gray-400 text-xs shrink-0"/> : <FaChevronRight className="text-gray-400 text-xs shrink-0"/>}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900">{g.name}</p>
                    {g.required && <span className="text-[9px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase tracking-wide">Required</span>}
                  </div>
                  <p className="text-xs text-gray-400">Select {g.min_select}–{g.max_select} · {g.modifiers.length} options</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={e=>{e.stopPropagation();openEditGrp(g)}} className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 hover:text-accent transition-colors"><FaEdit className="text-[10px]"/></button>
                  <button onClick={e=>{e.stopPropagation();delGrp(g.id)}} className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"><FaTrash className="text-[10px]"/></button>
                  <button onClick={e=>{e.stopPropagation();openNewMod(g.id)}} className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white hover:bg-accent-hover transition-colors"><FaPlus className="text-[10px]"/></button>
                </div>
              </div>
              {openGroups.has(g.id) && (
                <div className="border-t border-gray-50 divide-y divide-gray-50">
                  {g.modifiers.map(m => (
                    <div key={m.id} className="flex items-center gap-3 px-5 py-2.5">
                      <span className={`w-2 h-2 rounded-full ${m.is_active ? 'bg-emerald-400' : 'bg-gray-200'}`}/>
                      <span className="flex-1 text-sm text-gray-700">{m.name}</span>
                      <span className={`text-sm font-bold ${parseFloat(m.price_delta) > 0 ? 'text-accent' : parseFloat(m.price_delta) < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                        {parseFloat(m.price_delta) > 0 ? '+' : ''}{parseFloat(m.price_delta).toFixed(2) === '0.00' ? 'Free' : `$${Math.abs(parseFloat(m.price_delta)).toFixed(2)}`}
                      </span>
                      <button onClick={()=>openEditMod(m)} className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent transition-colors"><FaEdit className="text-[9px]"/></button>
                      <button onClick={()=>delMod(m.id)} className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"><FaTrash className="text-[9px]"/></button>
                    </div>
                  ))}
                  {g.modifiers.length === 0 && <p className="px-5 py-3 text-xs text-gray-300 italic">No modifiers yet — click + to add</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Group form */}
      {showGrpForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-primary text-xl">{editingGrp ? 'Edit' : 'New'} Modifier Group</h3>
              <button onClick={()=>setShowGrpForm(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Group Name *</label>
              <input value={grpForm.name} onChange={e=>setGrpForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Extras, Sides" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Min Select</label>
                <input type="number" min="0" value={grpForm.min_select} onChange={e=>setGrpForm(f=>({...f,min_select:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Max Select</label>
                <input type="number" min="1" value={grpForm.max_select} onChange={e=>setGrpForm(f=>({...f,max_select:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${grpForm.required ? 'border-red-200 bg-red-50' : 'border-gray-100'}`} onClick={()=>setGrpForm(f=>({...f,required:!f.required}))}>
              <div className={`w-10 h-5 rounded-full ${grpForm.required ? 'bg-red-400' : 'bg-gray-300'} relative`}>
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${grpForm.required ? 'left-5' : 'left-0.5'}`}/>
              </div>
              <span className="text-sm font-medium">{grpForm.required ? '✓ Required' : 'Optional'}</span>
            </div>
            <button onClick={saveGrp} disabled={saving || !grpForm.name} className="w-full py-3 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
              {saving ? '…' : 'Save Group'}
            </button>
          </div>
        </div>
      )}

      {/* Modifier form */}
      {showModForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-primary text-xl">{editingMod ? 'Edit' : 'New'} Modifier</h3>
              <button onClick={()=>setShowModForm(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Option Name *</label>
              <input value={modForm.name} onChange={e=>setModForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Add egg, No onions" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Price Delta ($) — use negative for discounts</label>
              <input type="number" step="0.01" value={modForm.price_delta} onChange={e=>setModForm(f=>({...f,price_delta:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
            </div>
            <button onClick={saveMod} disabled={saving || !modForm.name} className="w-full py-3 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
              {saving ? '…' : 'Save Modifier'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
