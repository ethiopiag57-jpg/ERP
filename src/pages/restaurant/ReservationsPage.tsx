/**
 * Reservations — manage table reservations with status tracking.
 */
import { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaEdit, FaCalendarAlt } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Reservation { id:number; table_numbers:number[]; outlet_name:string; reservation_date:string; reservation_time:string; party_size:number; guest_name:string; guest_phone:string; special_requests:string; status:string; }
interface Table { id:number; number:number; seats:number; }

const STATUS_META: Record<string,{bg:string;dot:string}> = {
  pending:   {bg:'bg-yellow-100 text-yellow-700', dot:'bg-yellow-500'},
  confirmed: {bg:'bg-emerald-100 text-emerald-700', dot:'bg-emerald-500'},
  cancelled: {bg:'bg-red-100 text-red-600', dot:'bg-red-500'},
  seated:    {bg:'bg-blue-100 text-blue-700', dot:'bg-blue-500'},
  no_show:   {bg:'bg-gray-100 text-gray-600', dot:'bg-gray-400'},
};

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables,  setTables]  = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [editing,   setEditing]   = useState<number|null>(null);
  const [dateFilter, setDateFilter] = useState('');
  const [form, setForm] = useState({
    tables: [] as number[], reservation_date:'', reservation_time:'12:00',
    party_size:2, guest_name:'', guest_phone:'', special_requests:'', status:'pending',
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const q = dateFilter ? `?date=${dateFilter}` : '';
    const [rr, tr] = await Promise.all([
      fetch(`${BASE}/restaurant/reservations/${q}`, {headers:authHdr()}),
      fetch(`${BASE}/restaurant/tables/`, {headers:authHdr()}),
    ]);
    const [rd, td] = await Promise.all([rr.json(), tr.json()]);
    setReservations(Array.isArray(rd)?rd:(rd.results??[]));
    setTables(Array.isArray(td)?td:(td.results??[]));
    setLoading(false);
  };
  useEffect(() => { load(); }, [dateFilter]);

  const openNew  = () => { setForm({tables:[],reservation_date:new Date().toISOString().slice(0,10),reservation_time:'12:00',party_size:2,guest_name:'',guest_phone:'',special_requests:'',status:'pending'}); setEditing(null); setShowForm(true); };
  const openEdit = (r:Reservation) => { setForm({tables:r.table_numbers,reservation_date:r.reservation_date,reservation_time:r.reservation_time,party_size:r.party_size,guest_name:r.guest_name,guest_phone:r.guest_phone,special_requests:r.special_requests,status:r.status}); setEditing(r.id); setShowForm(true); };

  const toggleTable = (id:number) => setForm(f=>({ ...f, tables: f.tables.includes(id) ? f.tables.filter(x=>x!==id) : [...f.tables, id] }));

  const save = async () => {
    if (!form.guest_name.trim() || !form.reservation_date) return;
    setSaving(true);
    const url = editing ? `${BASE}/restaurant/reservations/${editing}/` : `${BASE}/restaurant/reservations/`;
    await fetch(url, {method:editing?'PATCH':'POST',headers:authHdr(),body:JSON.stringify(form)});
    await load(); setShowForm(false); setSaving(false);
  };

  const updateStatus = async (id:number, status:string) => {
    await fetch(`${BASE}/restaurant/reservations/${id}/`, {method:'PATCH',headers:authHdr(),body:JSON.stringify({status})});
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Reservations</h1>
          <p className="text-gray-400 text-sm mt-1">Manage table bookings and guest arrivals</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent"/>
          {dateFilter && <button onClick={()=>setDateFilter('')} className="text-gray-400 hover:text-gray-600 text-xs font-tertiary uppercase tracking-[1px]">Clear</button>}
          <button onClick={openNew} className="flex items-center gap-2 bg-accent text-white px-4 py-2.5 rounded-xl font-tertiary uppercase tracking-[2px] text-xs">
            <FaPlus/> New Booking
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_,i)=><div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : reservations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <FaCalendarAlt className="text-5xl text-gray-200"/>
          <p className="text-gray-400 text-sm">{dateFilter ? 'No reservations on this date' : 'No reservations yet'}</p>
          <button onClick={openNew} className="bg-accent text-white px-6 py-2.5 rounded-xl text-sm font-bold">Add Reservation</button>
        </div>
      ) : (
        <div className="space-y-3">
          {reservations.map(r => {
            const meta = STATUS_META[r.status] ?? STATUS_META.pending;
            return (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow">
                <div className="w-12 h-12 rounded-xl bg-gray-50 flex flex-col items-center justify-center shrink-0">
                  <p className="text-xs font-bold text-gray-700">{r.reservation_time}</p>
                  <p className="text-[9px] text-gray-400">{new Date(r.reservation_date+'T12:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}</p>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900">{r.guest_name}</p>
                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full flex items-center gap-1 ${meta.bg}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`}/>{r.status.replace('_',' ')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    👥 {r.party_size} guests · Tables: {r.table_numbers.join(', ') || 'None'}
                    {r.guest_phone && ` · 📞 ${r.guest_phone}`}
                  </p>
                  {r.special_requests && <p className="text-xs text-amber-600 mt-0.5">💬 {r.special_requests}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select value={r.status} onChange={e=>updateStatus(r.id,e.target.value)}
                    className="text-xs border border-gray-200 rounded-xl px-2 py-1.5 focus:outline-none focus:border-accent">
                    {Object.keys(STATUS_META).map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
                  </select>
                  <button onClick={()=>openEdit(r)} className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-accent transition-colors">
                    <FaEdit className="text-xs"/>
                  </button>
                </div>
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
              <h3 className="font-primary text-xl">{editing?'Edit':'New'} Reservation</h3>
              <button onClick={()=>setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Date *</label>
                  <input type="date" value={form.reservation_date} onChange={e=>setForm(f=>({...f,reservation_date:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Time *</label>
                  <input type="time" value={form.reservation_time} onChange={e=>setForm(f=>({...f,reservation_time:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Guest Name *</label>
                <input value={form.guest_name} onChange={e=>setForm(f=>({...f,guest_name:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"/>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Phone</label>
                  <input value={form.guest_phone} onChange={e=>setForm(f=>({...f,guest_phone:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Party Size</label>
                  <input type="number" min="1" value={form.party_size} onChange={e=>setForm(f=>({...f,party_size:Number(e.target.value)}))} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"/>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Tables</label>
                <div className="flex flex-wrap gap-2">
                  {tables.map(t => (
                    <button key={t.id} onClick={()=>toggleTable(t.number)}
                      className={`w-10 h-10 rounded-xl text-sm font-bold border-2 transition-all ${form.tables.includes(t.number)?'bg-accent border-accent text-white':'border-gray-200 text-gray-600 hover:border-accent/40'}`}>
                      {t.number}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Special Requests</label>
                <textarea value={form.special_requests} onChange={e=>setForm(f=>({...f,special_requests:e.target.value}))} rows={2} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent resize-none"/>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Status</label>
                <select value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent">
                  {Object.keys(STATUS_META).map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3">
              <button onClick={save} disabled={saving || !form.guest_name || !form.reservation_date} className="w-full py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40" style={{background:'linear-gradient(135deg,#c9a84c,#e8c060)'}}>
                {saving?'…':'Save Reservation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
