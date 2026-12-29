/**
 * Promotions — discount codes, BOGO, percentage & fixed discounts.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaPercent } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Promo { id:number; name:string; discount_type:string; discount_value:string; code:string|null; valid_from:string; valid_until:string; max_usage:number; usage_count:number; is_active:boolean; }

const TYPE_META: Record<string,{label:string;colour:string}> = {
  percentage:   { label:'% Off',  colour:'bg-blue-100 text-blue-700'    },
  fixed_amount: { label:'$ Off',  colour:'bg-emerald-100 text-emerald-700'},
  bogo:         { label:'BOGO',   colour:'bg-purple-100 text-purple-700' },
};

export default function PromotionsPage() {
  const [promos,  setPromos]  = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing,  setEditing]  = useState<number|null>(null);
  const [form, setForm] = useState({ name:'', discount_type:'percentage', discount_value:'', code:'', valid_from:'', valid_until:'', max_usage:0, is_active:true });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const r = await fetch(`${BASE}/restaurant/promotions/`, { headers: authHdr() });
    const d = await r.json();
    setPromos(Array.isArray(d) ? d : (d.results ?? []));
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openNew  = () => { setForm({name:'',discount_type:'percentage',discount_value:'',code:'',valid_from:'',valid_until:'',max_usage:0,is_active:true}); setEditing(null); setShowForm(true); };
  const openEdit = (p:Promo) => { setForm({name:p.name,discount_type:p.discount_type,discount_value:p.discount_value,code:p.code??'',valid_from:p.valid_from,valid_until:p.valid_until,max_usage:p.max_usage,is_active:p.is_active}); setEditing(p.id); setShowForm(true); };

  const save = async () => {
    if (!form.name.trim() || !form.discount_value || !form.valid_from || !form.valid_until) return;
    setSaving(true);
    const payload = { ...form, code: form.code || null };
    const url = editing ? `${BASE}/restaurant/promotions/${editing}/` : `${BASE}/restaurant/promotions/`;
    await fetch(url, { method: editing?'PATCH':'POST', headers: authHdr(), body: JSON.stringify(payload) });
    await load(); setShowForm(false); setSaving(false);
  };
  const del = async (id:number) => {
    if (!confirm('Delete promotion?')) return;
    await fetch(`${BASE}/restaurant/promotions/${id}/`, { method:'DELETE', headers: authHdr() });
    load();
  };

  const today = new Date().toISOString().slice(0,10);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Promotions</h1>
          <p className="text-gray-400 text-xs mt-0.5">Create promo codes, BOGO deals, percentage discounts, and usage limits for guests</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors"><FaPlus className="text-[10px]" /> New Promo</button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><div key={i} className="h-40 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : promos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <FaPercent className="text-5xl text-gray-200"/>
          <p className="text-gray-400 text-sm">No promotions yet</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Create First Promo</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {promos.map(p => {
            const expired = p.valid_until < today;
            const meta = TYPE_META[p.discount_type] ?? TYPE_META.percentage;
            const usagePct = p.max_usage > 0 ? Math.min(p.usage_count / p.max_usage * 100, 100) : 0;
            return (
              <div key={p.id} className={`bg-white rounded-2xl border shadow-sm p-5 ${expired || !p.is_active ? 'opacity-60 border-gray-200' : 'border-gray-100 hover:shadow-md'} transition-all`}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${meta.colour}`}>{meta.label}</span>
                      {expired && <span className="text-[9px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide">Expired</span>}
                    </div>
                    <h3 className="font-semibold text-gray-900">{p.name}</h3>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={()=>openEdit(p)} className="w-7 h-7 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent"><FaEdit className="text-[10px]"/></button>
                    <button onClick={()=>del(p.id)} className="w-7 h-7 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500"><FaTrash className="text-[10px]"/></button>
                  </div>
                </div>
                <p className="text-accent font-bold text-2xl mb-1">
                  {p.discount_type === 'percentage' ? `${p.discount_value}%` : p.discount_type === 'fixed_amount' ? `$${p.discount_value}` : 'Buy 1 Get 1'}
                </p>
                {p.code && <div className="bg-gray-50 rounded-xl px-3 py-1.5 mb-2 inline-block"><p className="font-mono text-xs font-bold text-gray-700 tracking-widest">{p.code}</p></div>}
                <p className="text-xs text-gray-400 mb-2">📅 {p.valid_from} → {p.valid_until}</p>
                {p.max_usage > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>{p.usage_count} used</span><span>{p.max_usage} max</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-accent rounded-full" style={{width:`${usagePct}%`}}/>
                    </div>
                  </div>
                )}
                {p.max_usage === 0 && <p className="text-[10px] text-gray-400">{p.usage_count} used · Unlimited</p>}
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={()=>setShowForm(false)}/>
          <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b sticky top-0 bg-white z-10">
              <h3 className="font-primary text-xl">{editing?'Edit':'New'} Promotion</h3>
              <button onClick={()=>setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Promo Name *</label>
                <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Weekend Special" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Discount Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['percentage','fixed_amount','bogo'] as const).map(t=>(
                    <button key={t} onClick={()=>setForm(f=>({...f,discount_type:t}))} className={`py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all ${form.discount_type===t?'bg-accent border-accent text-white':'border-gray-200 text-gray-500'}`}>
                      {t==='percentage'?'% Off':t==='fixed_amount'?'$ Off':'BOGO'}
                    </button>
                  ))}
                </div>
              </div>
              {form.discount_type !== 'bogo' && (
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Value *</label>
                  <input type="number" min="0" step="0.01" value={form.discount_value} onChange={e=>setForm(f=>({...f,discount_value:e.target.value}))} placeholder={form.discount_type==='percentage'?'20':'5.00'} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Redemption Code (optional)</label>
                <input value={form.code} onChange={e=>setForm(f=>({...f,code:e.target.value.toUpperCase()}))} placeholder="BLOOM20" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-accent"/>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Valid From *</label>
                  <input type="date" value={form.valid_from} onChange={e=>setForm(f=>({...f,valid_from:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Valid Until *</label>
                  <input type="date" value={form.valid_until} onChange={e=>setForm(f=>({...f,valid_until:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Max Usage (0 = unlimited)</label>
                <input type="number" min="0" value={form.max_usage} onChange={e=>setForm(f=>({...f,max_usage:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3">
              <button onClick={save} disabled={saving} className="w-full py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
                {saving?'…':'Save Promotion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
