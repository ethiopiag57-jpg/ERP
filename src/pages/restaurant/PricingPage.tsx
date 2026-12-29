/**
 * Pricing Rules — outlet-specific and happy-hour price overrides.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaTag } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface PriceRule { id:number; menu_item:number; item_name:string; outlet:number|null; outlet_name:string; rule_type:string; price:string|null; discount_pct:number|null; start_time:string; end_time:string; days_of_week:string; is_active:boolean; }
interface MenuItem { id:number; name:string; }
interface Outlet   { id:number; name:string; }

const DAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

export default function PricingPage() {
  const [rules,   setRules]   = useState<PriceRule[]>([]);
  const [items,   setItems]   = useState<MenuItem[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing,  setEditing]  = useState<number|null>(null);
  const [form, setForm] = useState({
    menu_item:0, outlet:'' as number|'', rule_type:'happy_hour',
    price:'' as string, discount_pct:'' as number|string,
    start_time:'17:00', end_time:'19:00', days_of_week:'0,1,2,3,4,5,6', is_active:true,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const [rr,ir,or_] = await Promise.all([
      fetch(`${BASE}/restaurant/price-rules/`, {headers:authHdr()}),
      fetch(`${BASE}/restaurant/menu-items/?page_size=200`, {headers:authHdr()}),
      fetch(`${BASE}/restaurant/outlets/`, {headers:authHdr()}),
    ]);
    const [rd,id_,od] = await Promise.all([rr.json(),ir.json(),or_.json()]);
    setRules(Array.isArray(rd)?rd:(rd.results??[]));
    setItems(Array.isArray(id_)?id_:(id_.results??[]));
    setOutlets(Array.isArray(od)?od:(od.results??[]));
    setLoading(false);
  };
  useEffect(()=>{load();},[]);

  const openNew = () => { setForm({menu_item:items[0]?.id??0,outlet:'',rule_type:'happy_hour',price:'',discount_pct:'',start_time:'17:00',end_time:'19:00',days_of_week:'0,1,2,3,4,5,6',is_active:true}); setEditing(null); setShowForm(true); };
  const openEdit = (r:PriceRule) => { setForm({menu_item:r.menu_item,outlet:r.outlet??'',rule_type:r.rule_type,price:r.price??'',discount_pct:r.discount_pct??'',start_time:r.start_time,end_time:r.end_time,days_of_week:r.days_of_week,is_active:r.is_active}); setEditing(r.id); setShowForm(true); };

  const save = async () => {
    setSaving(true);
    const payload = {...form, outlet: form.outlet === '' ? null : form.outlet, price: form.price || null, discount_pct: form.discount_pct === '' ? null : form.discount_pct };
    const url = editing ? `${BASE}/restaurant/price-rules/${editing}/` : `${BASE}/restaurant/price-rules/`;
    await fetch(url, {method: editing?'PATCH':'POST', headers:authHdr(), body: JSON.stringify(payload)});
    await load(); setShowForm(false); setSaving(false);
  };

  const del = async (id:number) => {
    if(!confirm('Delete rule?')) return;
    await fetch(`${BASE}/restaurant/price-rules/${id}/`, {method:'DELETE',headers:authHdr()});
    load();
  };

  const toggleDay = (d:number) => {
    const days = form.days_of_week ? form.days_of_week.split(',').map(Number) : [];
    const next = days.includes(d) ? days.filter(x=>x!==d) : [...days,d];
    setForm(f=>({...f, days_of_week: next.sort((a,b)=>a-b).join(',')}));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Pricing Rules</h1>
          <p className="text-gray-400 text-xs mt-0.5">Set outlet-specific price overrides, happy-hour discounts, and day/time pricing rules</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors"><FaPlus className="text-[10px]" /> New Rule</button>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_,i)=><div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <FaTag className="text-5xl text-gray-200"/>
          <p className="text-gray-400 text-sm">No pricing rules yet</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Add First Rule</button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Item','Outlet','Type','Price / Discount','Time','Days',''].map(h=><th key={h} className="text-left px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rules.map(r=>(
                <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{r.item_name}</td>
                  <td className="px-4 py-3 text-gray-500">{r.outlet_name || 'All'}</td>
                  <td className="px-4 py-3"><span className={`text-[9px] px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide ${r.rule_type==='happy_hour'?'bg-amber-100 text-amber-700':'bg-blue-100 text-blue-700'}`}>{r.rule_type.replace('_',' ')}</span></td>
                  <td className="px-4 py-3 text-accent font-bold">{r.price?`$${r.price}`:r.discount_pct?`${r.discount_pct}% off`:'—'}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{r.start_time}–{r.end_time}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-0.5">
                      {DAY_LABELS.map((d,i)=><span key={i} className={`w-5 h-5 rounded flex items-center justify-center text-[8px] font-bold ${r.days_of_week?.includes(String(i))?'bg-accent text-white':'bg-gray-100 text-gray-400'}`}>{d[0]}</span>)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={()=>openEdit(r)} className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent transition-colors"><FaEdit className="text-[10px]"/></button>
                      <button onClick={()=>del(r.id)} className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"><FaTrash className="text-[10px]"/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={()=>setShowForm(false)}/>
          <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b sticky top-0 bg-white z-10">
              <h3 className="font-primary text-xl">{editing?'Edit':'New'} Price Rule</h3>
              <button onClick={()=>setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Menu Item *</label>
                <select value={form.menu_item} onChange={e=>setForm(f=>({...f,menu_item:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent">
                  {items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Outlet (leave blank = all outlets)</label>
                <select value={form.outlet} onChange={e=>setForm(f=>({...f,outlet:e.target.value===''?'':Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent">
                  <option value="">All Outlets</option>
                  {outlets.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Rule Type</label>
                <div className="flex gap-2">
                  {['outlet_override','happy_hour'].map(t=>(
                    <button key={t} onClick={()=>setForm(f=>({...f,rule_type:t}))} className={`flex-1 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all ${form.rule_type===t?'bg-accent border-accent text-white':'border-gray-200 text-gray-500'}`}>
                      {t.replace('_',' ')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Override Price ($)</label>
                  <input type="number" step="0.01" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value,discount_pct:''}))} placeholder="0.00" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Discount %</label>
                  <input type="number" min="0" max="100" value={form.discount_pct} onChange={e=>setForm(f=>({...f,discount_pct:e.target.value,price:''}))} placeholder="20" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Start Time</label>
                  <input type="time" value={form.start_time} onChange={e=>setForm(f=>({...f,start_time:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">End Time</label>
                  <input type="time" value={form.end_time} onChange={e=>setForm(f=>({...f,end_time:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Active Days</label>
                <div className="flex gap-2">
                  {DAY_LABELS.map((d,i)=>(
                    <button key={i} onClick={()=>toggleDay(i)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border-2 transition-all ${form.days_of_week?.includes(String(i))?'bg-accent border-accent text-white':'border-gray-200 text-gray-400'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3">
              <button onClick={save} disabled={saving} className="w-full py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
                {saving ? '…' : 'Save Rule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
