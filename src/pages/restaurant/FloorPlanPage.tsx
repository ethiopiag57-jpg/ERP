/**
 * Floor Plan — drag-and-drop visual table layout editor.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { FaSave, FaSync } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Table { id:number; number:number; seats:number; status:string; outlet_name:string; pos_x:number; pos_y:number; shape:string; width:number; height:number; order_count:number; }

const STATUS_COLOUR: Record<string,string> = {
  available: '#22c55e', occupied: '#ef4444', reserved: '#f59e0b',
};

export default function FloorPlanPage() {
  const [tables,   setTables]   = useState<Table[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [dirty,    setDirty]    = useState(false);
  const [tooltip,  setTooltip]  = useState<{table:Table;x:number;y:number}|null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragging  = useRef<{id:number;startX:number;startY:number;origX:number;origY:number}|null>(null);

  const load = async () => {
    setLoading(true);
    const r = await fetch(`${BASE}/restaurant/tables/`, { headers: authHdr() });
    const d = await r.json();
    setTables(Array.isArray(d) ? d : (d.results ?? []));
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const onMouseDown = useCallback((e: React.MouseEvent, id: number) => {
    e.preventDefault();
    const t = tables.find(t => t.id === id);
    if (!t) return;
    dragging.current = { id, startX: e.clientX, startY: e.clientY, origX: t.pos_x, origY: t.pos_y };
    setTooltip(null);
  }, [tables]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging.current || !canvasRef.current) return;
    const rect  = canvasRef.current.getBoundingClientRect();
    const dx    = ((e.clientX - dragging.current.startX) / rect.width)  * 100;
    const dy    = ((e.clientY - dragging.current.startY) / rect.height) * 100;
    const newX  = Math.max(0, Math.min(90, dragging.current.origX + dx));
    const newY  = Math.max(0, Math.min(90, dragging.current.origY + dy));
    setTables(prev => prev.map(t => t.id === dragging.current!.id ? { ...t, pos_x: newX, pos_y: newY } : t));
    setDirty(true);
  }, []);

  const onMouseUp = useCallback(() => { dragging.current = null; }, []);

  const saveAll = async () => {
    setSaving(true);
    await Promise.all(tables.map(t =>
      fetch(`${BASE}/restaurant/tables/${t.id}/`, {
        method: 'PATCH', headers: authHdr(),
        body: JSON.stringify({ pos_x: t.pos_x, pos_y: t.pos_y }),
      })
    ));
    setSaving(false); setDirty(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Floor Plan</h1>
          <p className="text-gray-400 text-sm mt-1">Drag tables to set their positions</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={load} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-xs font-tertiary uppercase tracking-[2px] transition-colors">
            <FaSync className={loading?'animate-spin':''}/> Refresh
          </button>
          {dirty && (
            <button onClick={saveAll} disabled={saving}
              className="flex items-center gap-2 bg-accent text-white px-4 py-2.5 rounded-xl font-tertiary uppercase tracking-[2px] text-xs shadow-lg shadow-accent/30 disabled:opacity-50">
              <FaSave/> {saving?'Saving…':'Save Layout'}
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 bg-white rounded-2xl border border-gray-100 px-5 py-3">
        {Object.entries(STATUS_COLOUR).map(([status, colour]) => (
          <div key={status} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ background: colour }}/>
            <span className="text-xs font-tertiary uppercase tracking-[1px] text-gray-500 capitalize">{status}</span>
          </div>
        ))}
        <span className="text-xs text-gray-400 ml-auto">Hover = table info · Drag = reposition</span>
      </div>

      {/* Canvas */}
      {loading ? (
        <div className="h-[600px] bg-gray-100 rounded-2xl animate-pulse"/>
      ) : (
        <div
          ref={canvasRef}
          className="relative bg-white rounded-2xl border-2 border-gray-200 overflow-hidden select-none"
          style={{ height: '600px', cursor: dragging.current ? 'grabbing' : 'default' }}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}>

          {/* Grid dots */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="20" cy="20" r="1" fill="#9ca3af"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)"/>
          </svg>

          {tables.map(t => {
            const colour = STATUS_COLOUR[t.status] ?? '#6b7280';
            const isRound = t.shape === 'round';
            return (
              <div
                key={t.id}
                onMouseDown={e => onMouseDown(e, t.id)}
                onMouseEnter={e => {
                  const canvas = canvasRef.current;
                  if (!canvas || dragging.current) return;
                  const rect = canvas.getBoundingClientRect();
                  setTooltip({ table: t, x: e.clientX - rect.left, y: e.clientY - rect.top });
                }}
                onMouseLeave={() => setTooltip(null)}
                className="absolute cursor-grab active:cursor-grabbing flex flex-col items-center justify-center shadow-md hover:shadow-lg transition-shadow"
                style={{
                  left:    `${t.pos_x}%`,
                  top:     `${t.pos_y}%`,
                  width:   `${t.width * 8}px`,
                  height:  `${t.height * 8}px`,
                  borderRadius: isRound ? '50%' : t.shape === 'square' ? '8px' : '6px',
                  background:  colour + '22',
                  border:      `2.5px solid ${colour}`,
                  transform:   'translate(-50%, -50%)',
                }}>
                <span className="font-bold text-xs" style={{ color: colour }}>{t.number}</span>
                <span className="text-[8px] opacity-70" style={{ color: colour }}>{t.seats}p</span>
              </div>
            );
          })}

          {/* Tooltip */}
          {tooltip && (
            <div className="absolute z-20 bg-gray-900 text-white rounded-xl px-3 py-2 text-xs pointer-events-none shadow-2xl"
              style={{ left: `${tooltip.x + 12}px`, top: `${tooltip.y - 10}px` }}>
              <p className="font-bold">Table {tooltip.table.number}</p>
              <p className="text-gray-300">{tooltip.table.seats} seats · {tooltip.table.outlet_name || 'No outlet'}</p>
              <p className="capitalize" style={{ color: STATUS_COLOUR[tooltip.table.status] }}>{tooltip.table.status}</p>
              {tooltip.table.order_count > 0 && <p className="text-yellow-300">{tooltip.table.order_count} active order{tooltip.table.order_count>1?'s':''}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
