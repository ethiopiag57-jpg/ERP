import { useBooking } from '../../context/BookingContext';
import { useRoomContext } from '../../context/RoomContext';
import { FaArrowUp, FaArrowDown, FaSync, FaMinus } from 'react-icons/fa';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const BAR_COLORS = ['#6366f1','#0ea5e9','#f59e0b','#10b981','#ec4899','#8b5cf6','#f97316','#14b8a6'];

export default function AdminAnalytics() {
  const { bookings, guests, refreshBookings, apiLoading } = useBooking();
  const { rooms } = useRoomContext();

  const paid        = bookings.filter(b => b.paymentStatus === 'paid');
  const totalRev    = paid.reduce((s,b) => s+b.totalPrice, 0);
  const avgRev      = paid.length ? Math.round(totalRev/paid.length) : 0;
  const totalNights = paid.reduce((s,b) => s+b.nights, 0);
  const adr         = totalNights ? Math.round(totalRev/totalNights) : 0;
  const revpar      = rooms.length ? Math.round(totalRev/rooms.length) : 0;
  const cancelled   = bookings.filter(b => b.status==='cancelled').length;
  const cancelRate  = bookings.length ? Math.round((cancelled/bookings.length)*100) : 0;

  const today = new Date().toISOString().split('T')[0];
  const occupiedToday = new Set(
    bookings.filter(b => (b.status==='confirmed'||b.status==='checked-in') && b.checkIn<=today && b.checkOut>today).map(b=>b.roomId)
  ).size;
  const occupancyPct = Math.round((occupiedToday/(rooms.length||1))*100);

  const revenueByMonth = MONTHS.map((_,mi) =>
    paid.filter(b => new Date(b.checkIn).getMonth()===mi).reduce((s,b) => s+b.totalPrice, 0)
  );
  const maxMonthly = Math.max(...revenueByMonth, 1);

  const curMonth  = new Date().getMonth();
  const prevMonth = curMonth===0?11:curMonth-1;
  const revTrend  = revenueByMonth[prevMonth]===0 ? 0 : Math.round(((revenueByMonth[curMonth]-revenueByMonth[prevMonth])/revenueByMonth[prevMonth])*100);

  const revenueByRoom = rooms.map(r => ({
    name: r.name,
    rev:  paid.filter(b => b.roomId===r.id||b.roomName===r.name).reduce((s,b)=>s+b.totalPrice,0),
    cnt:  bookings.filter(b => b.roomId===r.id||b.roomName===r.name).length,
    color: BAR_COLORS[rooms.indexOf(r) % BAR_COLORS.length],
  })).sort((a,b) => b.rev-a.rev);
  const maxRoom = Math.max(...revenueByRoom.map(r=>r.rev), 1);

  const statuses = ['pending','confirmed','checked-in','checked-out','cancelled'] as const;
  const STATUS_COLORS: Record<string,string> = {
    pending:'#f59e0b', confirmed:'#10b981', 'checked-in':'#3b82f6', 'checked-out':'#6b7280', cancelled:'#ef4444',
  };

  const natMap: Record<string,number> = {};
  guests.forEach(g => { if(g.nationality) natMap[g.nationality]=(natMap[g.nationality]??0)+1; });
  const topNat = Object.entries(natMap).sort((a,b)=>b[1]-a[1]).slice(0,6);

  function Trend({ pct, positive=true }: { pct:number; positive?:boolean }) {
    if(pct===0) return <FaMinus className="text-gray-300 text-xs" />;
    const up=pct>0; const good=positive?up:!up;
    return <span className={`flex items-center gap-0.5 text-xs font-bold ${good?'text-green-500':'text-red-400'}`}>
      {up?<FaArrowUp className="text-[9px]" />:<FaArrowDown className="text-[9px]" />}{Math.abs(pct)}%
    </span>;
  }

  const KPIs = [
    { label:'Total Revenue',     value:`$${totalRev.toLocaleString()}`,  sub:`${paid.length} paid bookings`,          trend:<Trend pct={revTrend} />,          bg:'from-accent to-amber-700'     },
    { label:'ADR',               value:`$${adr.toLocaleString()}`,        sub:'avg daily rate',                         trend:<Trend pct={0} />,                 bg:'from-blue-600 to-blue-800'    },
    { label:'Occupancy Today',   value:`${occupancyPct}%`,                 sub:`${occupiedToday}/${rooms.length} rooms`, trend:<Trend pct={occupancyPct>50?3:-2}/>,bg:'from-slate-600 to-slate-800'  },
    { label:'Cancellation Rate', value:`${cancelRate}%`,                   sub:`${cancelled} cancelled`,                 trend:<Trend pct={cancelRate>20?5:-3} positive={false} />, bg:'from-rose-600 to-rose-800' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-0.5">Insights</p>
          <h1 className="font-primary text-3xl text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-400 mt-1">Revenue &amp; performance overview</p>
        </div>
        <button onClick={refreshBookings} disabled={apiLoading}
          className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[2px] px-4 py-2 rounded-xl border border-gray-200 text-gray-400 hover:text-accent hover:border-accent transition-colors disabled:opacity-40">
          <FaSync className={`text-sm ${apiLoading?'animate-spin':''}`} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {KPIs.map(({label,value,sub,trend,bg}) => (
          <div key={label} className={`bg-gradient-to-br ${bg} rounded-2xl p-5 shadow-md text-white`}>
            <div className="flex items-start justify-between mb-3">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-white/70">{label}</p>
              {trend}
            </div>
            <p className="font-primary text-3xl leading-none mb-1">{value}</p>
            <p className="text-[10px] text-white/60">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { label:'RevPAR', value:`$${revpar.toLocaleString()}`, sub:'Revenue per Available Room', color:'text-accent', bg:'bg-accent/8' },
          { label:'Avg Booking Value', value:`$${avgRev.toLocaleString()}`, sub:`across ${paid.length} paid bookings`, color:'text-blue-600', bg:'bg-blue-50' },
        ].map(m => (
          <div key={m.label} className={`${m.bg} rounded-2xl border border-white/60 p-5 flex items-center gap-4`}>
            <div className="flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-1">{m.label}</p>
              <p className={`font-primary text-3xl font-bold ${m.color}`}>{m.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{m.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-5">Monthly Revenue</p>
          <div className="space-y-3">
            {MONTHS.map((m,i) => {
              const val = revenueByMonth[i];
              const pct = maxMonthly>0 ? (val/maxMonthly)*100 : 0;
              const isCur = i===curMonth;
              return (
                <div key={m}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs ${isCur?'font-bold text-accent':'text-gray-600'}`}>{m}</span>
                    <span className="text-xs font-bold text-gray-800">${val.toLocaleString()}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{width:`${pct}%`, backgroundColor:isCur?'#a37d4c':'#e5e7eb'}} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-5">Booking Status Breakdown</p>
          <div className="space-y-3.5">
            {statuses.map(s => {
              const count = bookings.filter(b=>b.status===s).length;
              const pct   = bookings.length ? (count/bookings.length)*100 : 0;
              return (
                <div key={s}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{backgroundColor:STATUS_COLORS[s]}} />
                      <span className="text-xs text-gray-600 capitalize">{s.replace('-',' ')}</span>
                    </div>
                    <span className="text-xs font-bold text-gray-700">{count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{width:`${pct}%`, backgroundColor:STATUS_COLORS[s]}} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-5">Revenue by Room Type</p>
          <div className="space-y-3">
            {revenueByRoom.map(({name,rev,cnt,color}) => (
              <div key={name}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{backgroundColor:color}} />
                    <span className="text-xs text-gray-700 font-medium truncate max-w-[140px]">{name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-gray-800">${rev.toLocaleString()}</span>
                    <span className="text-[10px] text-gray-400 ml-1">({cnt})</span>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{width:`${(rev/maxRoom)*100}%`, backgroundColor:color}} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-5">Top Guest Nationalities</p>
          {topNat.length===0 ? (
            <p className="text-center py-8 text-xs text-gray-300">No nationality data yet</p>
          ) : (
            <div className="space-y-3">
              {topNat.map(([nat,count],i) => (
                <div key={nat}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{backgroundColor:BAR_COLORS[i%BAR_COLORS.length]}} />
                      <span className="text-xs text-gray-700">{nat}</span>
                    </div>
                    <span className="text-xs font-bold text-gray-700">{count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{width:`${(count/topNat[0][1])*100}%`, backgroundColor:BAR_COLORS[i%BAR_COLORS.length]}} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}