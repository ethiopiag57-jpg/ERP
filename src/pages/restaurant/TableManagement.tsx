/**
 * Table Management — visual floor-plan grid with status, QR slide-over, inline form.
 */
import { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { ApiRestaurantTable } from '../../api';
import {
  FaPlus, FaEdit, FaTrash, FaQrcode, FaCheck, FaTimes, FaSync,
  FaChair, FaDownload, FaExternalLinkAlt,
} from 'react-icons/fa';

const STATUS_META: Record<string, { bg: string; border: string; text: string; dot: string; label: string }> = {
  available: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Available' },
  occupied:  { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     dot: 'bg-red-500',     label: 'Occupied'  },
  reserved:  { bg: 'bg-yellow-50',  border: 'border-yellow-200',  text: 'text-yellow-700',  dot: 'bg-yellow-500',  label: 'Reserved'  },
};

// ── QR Slide-over ─────────────────────────────────────────────────────────────
function QRPanel({ table, onClose }: { table: ApiRestaurantTable; onClose: () => void }) {
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(table.qr_url)}`;
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-sm h-full bg-white shadow-2xl flex flex-col">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-gray-400">QR Code</p>
            <h3 className="font-primary text-2xl text-gray-900">Table {table.number}</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors">
            <FaTimes />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
          <div className="p-4 bg-white rounded-2xl shadow-lg border border-gray-100">
            <img src={qrUrl} alt={`QR Table ${table.number}`} className="w-56 h-56" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-semibold text-gray-800">Table {table.number} · {table.seats} seats</p>
            <p className="text-xs text-gray-400 break-all px-4">{table.qr_url}</p>
          </div>
          <div className="flex flex-col gap-2 w-full">
            <a href={qrUrl} download={`table-${table.number}-qr.png`} target="_blank" rel="noreferrer"
              className="flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors">
              <FaDownload /> Download PNG
            </a>
            <a href={table.qr_url + '?direct=1'} target="_blank" rel="noreferrer"
              className="flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:border-accent hover:text-accent transition-colors">
              <FaExternalLinkAlt className="text-xs" /> Preview Menu
            </a>
            <button onClick={onClose}
              className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-gray-200 transition-colors">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Table Form Slide-over ─────────────────────────────────────────────────────
function TableFormPanel({ initial, onSave, onClose }: {
  initial?: Partial<ApiRestaurantTable>; onSave: (d: Partial<ApiRestaurantTable>) => void; onClose: () => void;
}) {
  const [number, setNumber] = useState<number|''>(initial?.number ?? '');
  const [seats,  setSeats]  = useState(initial?.seats ?? 2);
  const [status, setStatus] = useState<'available'|'occupied'|'reserved'>(initial?.status ?? 'available');
  const [note,   setNote]   = useState(initial?.note ?? '');

  const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all bg-white';

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-sm h-full bg-white shadow-2xl flex flex-col">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-primary text-xl text-gray-900">{initial?.id ? `Edit Table ${initial.number}` : 'New Table'}</h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Table Number *</label>
            <input type="number" min={1} value={number} onChange={e => setNumber(e.target.value === '' ? '' : Number(e.target.value))} className={inputCls} placeholder="e.g. 5" />
          </div>
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Seats</label>
            <div className="flex gap-2 flex-wrap">
              {[2,4,6,8,10].map(n => (
                <button key={n} type="button" onClick={() => setSeats(n)}
                  className={`w-12 h-10 rounded-xl text-sm font-semibold border-2 transition-all
                    ${seats === n ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent/40'}`}>
                  {n}
                </button>
              ))}
              <input type="number" min={1} max={30} value={seats} onChange={e => setSeats(Number(e.target.value))} className={`${inputCls} w-16 text-center`} />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Status</label>
            <div className="flex flex-col gap-2">
              {(['available','occupied','reserved'] as const).map(s => {
                const m = STATUS_META[s];
                return (
                  <button key={s} type="button" onClick={() => setStatus(s)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left
                      ${status === s ? `${m.bg} ${m.border} ${m.text}` : 'border-gray-100 hover:border-gray-200'}`}>
                    <span className={`w-3 h-3 rounded-full ${m.dot} shrink-0`} />
                    <span className="text-sm font-medium">{m.label}</span>
                    {status === s && <FaCheck className="ml-auto text-xs" />}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Note</label>
            <input value={note} onChange={e => setNote(e.target.value)} className={inputCls} placeholder="e.g. Window seat, outdoor…" />
          </div>
        </div>
        <div className="shrink-0 px-6 py-4 border-t border-gray-100 flex gap-3">
          <button onClick={() => onSave({ number: Number(number), seats, status, note })} disabled={!number}
            className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
            <FaCheck /> Save Table
          </button>
          <button onClick={onClose}
            className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-5 py-3 rounded-xl hover:bg-gray-200 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Table Tile (floor plan) ───────────────────────────────────────────────────
function TableTile({ table, onEdit, onDelete, onQR }: {
  table: ApiRestaurantTable;
  onEdit: () => void; onDelete: () => void; onQR: () => void;
}) {
  const meta = STATUS_META[table.status];
  return (
    <div className={`group relative rounded-2xl border-2 p-5 flex flex-col gap-3 transition-all hover:shadow-md ${meta.bg} ${meta.border}`}>
      {/* Table number */}
      <div className="flex items-center justify-between">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-primary text-2xl font-bold ${meta.text} bg-white/60`}>
          {table.number}
        </div>
        <span className={`flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full bg-white/80 ${meta.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${table.status === 'occupied' ? 'animate-pulse' : ''}`} />
          {meta.label}
        </span>
      </div>

      {/* Info */}
      <div>
        <div className="flex items-center gap-1.5">
          <FaChair className={`text-xs ${meta.text} opacity-70`} />
          <span className="text-xs text-gray-600">{table.seats} seats</span>
          {table.order_count > 0 && (
            <span className="ml-auto text-[9px] font-tertiary uppercase tracking-[1px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">
              {table.order_count} order{table.order_count > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {table.note && <p className="text-[10px] text-gray-400 mt-1 truncate">{table.note}</p>}
      </div>

      {/* Actions — show on hover */}
      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={onQR} title="QR Code"
          className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white/80 hover:bg-white rounded-lg text-xs text-gray-600 hover:text-accent font-tertiary uppercase tracking-[1px] transition-colors">
          <FaQrcode className="text-xs" /> QR
        </button>
        <button onClick={onEdit} title="Edit"
          className="w-8 flex items-center justify-center bg-white/80 hover:bg-white rounded-lg text-gray-500 hover:text-accent transition-colors">
          <FaEdit className="text-xs" />
        </button>
        <button onClick={onDelete} title="Delete"
          className="w-8 flex items-center justify-center bg-white/80 hover:bg-white rounded-lg text-gray-500 hover:text-red-500 transition-colors">
          <FaTrash className="text-xs" />
        </button>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function TableManagement() {
  const { tables, loading, loadTables, saveTable, removeTable } = useRestaurant();
  const [formTable, setFormTable] = useState<Partial<ApiRestaurantTable>|null>(null);
  const [qrTable,   setQrTable]   = useState<ApiRestaurantTable|null>(null);
  const [statusFilter, setFilter] = useState('');

  useEffect(() => { loadTables(); }, []); // eslint-disable-line

  const handleSave = async (data: Partial<ApiRestaurantTable>) => {
    await saveTable(data, (formTable as ApiRestaurantTable)?.id);
    setFormTable(null);
  };

  const available = tables.filter(t => t.status === 'available').length;
  const occupied  = tables.filter(t => t.status === 'occupied').length;
  const reserved  = tables.filter(t => t.status === 'reserved').length;

  const filtered = statusFilter ? tables.filter(t => t.status === statusFilter) : tables;

  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ── Dark Header ── */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Restaurant Portal</p>
            <h1 className="font-primary text-3xl text-gray-900">Table Management</h1>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={loadTables} disabled={loading}
              className="flex items-center gap-2 text-gray-400 hover:text-white text-xs font-tertiary uppercase tracking-[2px] transition-colors">
              <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button onClick={() => setFormTable({})}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors shadow-lg">
              <FaPlus /> Add Table
            </button>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Available', value: available, color: 'text-emerald-400', glow: 'bg-emerald-500/20', dot: 'bg-emerald-500' },
            { label: 'Occupied',  value: occupied,  color: 'text-red-400',     glow: 'bg-red-500/20',     dot: 'bg-red-500'     },
            { label: 'Reserved',  value: reserved,  color: 'text-yellow-400',  glow: 'bg-yellow-500/20',  dot: 'bg-yellow-500'  },
          ].map(({ label, value, color, dot }) => (
            <div key={label} className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-1">
                <div className={`w-3 h-3 rounded-full ${dot} ${label === 'Occupied' ? 'animate-pulse' : ''}`} />
                <p className={`font-primary text-3xl ${color}`}>{value}</p>
              </div>
              <p className="text-gray-400 text-[10px] font-tertiary uppercase tracking-[2px]">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 p-5 lg:p-6 bg-gray-50">

        {/* Status filter */}
        <div className="flex gap-2 mb-5 flex-wrap">
          {['', 'available', 'occupied', 'reserved'].map(s => {
            const meta = s ? STATUS_META[s] : null;
            const cnt  = s ? tables.filter(t => t.status === s).length : tables.length;
            return (
              <button key={s} onClick={() => setFilter(s)}
                className={`flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] px-4 py-2 rounded-xl border-2 transition-all
                  ${statusFilter === s
                    ? `${meta?.bg ?? 'bg-gray-800'} ${meta?.border ?? 'border-gray-800'} ${meta?.text ?? 'text-white'}`
                    : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'}`}>
                {meta && <span className={`w-2 h-2 rounded-full ${meta.dot}`} />}
                {s || 'All'} ({cnt})
              </button>
            );
          })}
        </div>

        {/* Floor plan grid */}
        {filtered.length === 0
          ? <div className="flex flex-col items-center justify-center py-24 gap-4">
              <FaChair className="text-5xl text-gray-200" />
              <h3 className="font-primary text-xl text-gray-600">No tables yet</h3>
              <p className="text-gray-400 text-sm">Add your first table to get started.</p>
              <button onClick={() => setFormTable({})}
                className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors mt-2">
                <FaPlus /> Add First Table
              </button>
            </div>
          : <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {filtered.map(table => (
                <TableTile key={table.id} table={table}
                  onEdit={() => setFormTable(table)}
                  onDelete={() => { if (confirm(`Delete Table ${table.number}?`)) removeTable(table.id); }}
                  onQR={() => setQrTable(table)} />
              ))}
            </div>}
      </div>

      {formTable !== null && (
        <TableFormPanel initial={formTable} onSave={handleSave} onClose={() => setFormTable(null)} />
      )}
      {qrTable && <QRPanel table={qrTable} onClose={() => setQrTable(null)} />}
    </div>
  );
}
