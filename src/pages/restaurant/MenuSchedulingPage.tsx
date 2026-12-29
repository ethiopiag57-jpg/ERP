/**
 * Menu Scheduling — assign menus to outlets with time windows.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaTrash, FaClock } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Schedule { id:number; menu:number; outlet:number; start_time:string; end_time:string; days_of_week:string; is_default:boolean; }
interface Menu   { id:number; name:string; }
interface Outlet { id:number; name:string; type:string; }

const DAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

export default function MenuSchedulingPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [menus,     setMenus]     = useState<Menu[]>([]);
  const [outlets,   setOutlets]   = useState<Outlet[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [editing,   setEditing]   = useState<number|null>(null);
  const [form, setForm] = useState({ menu:0, outlet:0, start_time:'06:00', end_time:'10:00', days_of_week:'0,1,2,3,4,5,6', is_default:false });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const [sr,mr,or_] = await Promise.all([
      fetch(`${BASE}/restaurant/menu-schedules/`, {headers:authHdr()}),
      fetch(`${BASE}/restaurant/menus/`, {headers:authHdr()}),
      fetch(`${BASE}/restaurant/outlets/`, {headers:authHdr()}),
    ]);
    const [sd,md,od] = await Promise.all([sr.json(),mr.json(),or_.json()]);
    setSchedules(Array.isArray(sd)?sd:(sd.results??[]));
    setMenus(Array.isArray(md)?md:(md.results??[]));
    setOutlets(Array.isArray(od)?od:(od.results??[]));
    setLoading(false);
  };
  useEffect(()=>{load();},[]);

  const openNew = () => { setForm({menu:menus[0]?.id??0,outlet:outlets[0]?.id??0,start_time:'06:00',end_time:'10:00',days_of_week:'0,1,2,3,4,5,6',is_default:false}); setEditing(null); setShowForm(true); };
  const openEdit = (s:Schedule) => { setForm({menu:s.menu,outlet:s.outlet,start_time:s.start_time,end_time:s.end_time,days_of_week:s.days_of_week,is_default:s.is_default}); setEditing(s.id); setShowForm(true); };

  const toggleDay = (d:number) => {
    const days = form.days_of_week ? form.days_of_week.split(',').map(Number) : [];
    const next = days.includes(d) ? days.filter(x=>x!==d) : [...days,d];
    setForm(f=>({...f,days_of_week:next.sort((a,b)=>a-b).join(',')}));
  };

  const save = async () => {
    setSaving(true);
    const url = editing ? `${BASE}/restaurant/menu-schedules/${editing}/` : `${BASE}/restaurant/menu-schedules/`;
    await fetch(url, {method:editing?'PATCH':'POST',headers:authHdr(),body:JSON.stringify(form)});
    await load(); setShowForm(false); setSaving(false);
  };
  const del = async (id:number) => {
    if (!confirm('Delete schedule?')) return;
    await fetch(`${BASE}/restaurant/menu-schedules/${id}/`, {method:'DELETE',headers:authHdr()});
    load();
  };

  const menuName   = (id:number) => menus.find(m=>m.id===id)?.name  ?? `Menu #${id}`;
  const outletName = (id:number) => outlets.find(o=>o.id===id)?.name ?? `Outlet #${id}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-sm">
        <div>
          <h1 className="font-primary text-2xl text-gray-900">Menu Scheduling</h1>
          <p className="text-gray-400 text-xs mt-0.5">Automatically switch which Named Menu is active at each outlet by day and time window</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl font-semibold text-xs hover:bg-accent-hover transition-colors"><FaPlus className="text-[10px]"/> New Schedule</button>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_,i)=><div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : schedules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <FaClock className="text-5xl text-gray-200"/>
          <p className="text-gray-400 text-sm">No schedules yet</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Add Schedule</button>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map(s => (
            <div key={s.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <FaClock className="text-accent text-lg"/>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-gray-900">{menuName(s.menu)}</p>
                  <span className="text-gray-400 text-xs">→</span>
                  <p className="text-gray-600 text-sm">{outletName(s.outlet)}</p>
                  {s.is_default && <span className="text-[9px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide">Default</span>}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-gray-500">🕐 {s.start_time} – {s.end_time}</span>
                  <div className="flex gap-0.5">
                    {DAY_LABELS.map((d,i)=><span key={i} className={`w-5 h-5 rounded text-[8px] font-bold flex items-center justify-center ${s.days_of_week?.includes(String(i))?'bg-accent text-white':'bg-gray-100 text-gray-400'}`}>{d[0]}</span>)}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={()=>openEdit(s)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent"><FaEdit className="text-xs"/></button>
                <button onClick={()=>del(s.id)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500"><FaTrash className="text-xs"/></button>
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
              <h3 className="font-primary text-xl">{editing?'Edit':'New'} Schedule</h3>
              <button onClick={()=>setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Menu *</label>
                <select value={form.menu} onChange={e=>setForm(f=>({...f,menu:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent">
                  {menus.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Outlet *</label>
                <select value={form.outlet} onChange={e=>setForm(f=>({...f,outlet:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent">
                  {outlets.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Start</label>
                  <input type="time" value={form.start_time} onChange={e=>setForm(f=>({...f,start_time:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">End</label>
                  <input type="time" value={form.end_time} onChange={e=>setForm(f=>({...f,end_time:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Active Days</label>
                <div className="flex gap-1.5">
                  {DAY_LABELS.map((d,i)=>(
                    <button key={i} onClick={()=>toggleDay(i)} className={`flex-1 py-2 rounded-xl text-xs font-bold border-2 transition-all ${form.days_of_week?.includes(String(i))?'bg-accent border-accent text-white':'border-gray-200 text-gray-400'}`}>{d}</button>
                  ))}
                </div>
              </div>
              <div className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer ${form.is_default?'border-blue-200 bg-blue-50':'border-gray-100'}`} onClick={()=>setForm(f=>({...f,is_default:!f.is_default}))}>
                <div className={`w-10 h-5 rounded-full ${form.is_default?'bg-blue-400':'bg-gray-300'} relative`}>
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.is_default?'left-5':'left-0.5'}`}/>
                </div>
                <div>
                  <p className="text-sm font-medium">{form.is_default?'✓ Default Menu':'Not Default'}</p>
                  <p className="text-[10px] text-gray-400">Used when no other schedule matches</p>
                </div>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3">
              <button onClick={save} disabled={saving} className="w-full py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
                {saving?'…':'Save Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
