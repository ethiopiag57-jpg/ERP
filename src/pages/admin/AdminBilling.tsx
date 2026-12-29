/**
 * AdminBilling — Guest Folio & Billing Management
 * Shows all folio charges across all bookings.
 * Supports: per-booking charge list, add/edit/delete charges,
 * category + date + booking filters, summary stats, print invoice.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as api from '../../api';
import type { ApiBooking } from '../../api';
import {
  FaSearch, FaFilter, FaTimes, FaPlus, FaSync, FaEdit,
  FaTrash, FaReceipt, FaPrint, FaCheck, FaDownload,
  FaMoneyBillWave, FaLayerGroup, FaCalendarAlt, FaUser,
  FaBed, FaChevronDown, FaChevronUp, FaFileInvoiceDollar,
  FaExclamationTriangle,
} from 'react-icons/fa';

// ── Category config (mirrors FolioPanel) ──────────────────────────────────────
const CATS: { value: string; label: string; color: string; bg: string }[] = [
  { value: 'room_charge',    label: 'Room Charge',    color: 'text-blue-700',   bg: 'bg-blue-100'   },
  { value: 'laundry',        label: 'Laundry',        color: 'text-sky-700',    bg: 'bg-sky-100'    },
  { value: 'service_charge', label: 'Service Charge', color: 'text-violet-700', bg: 'bg-violet-100' },
  { value: 'restaurant',     label: 'Restaurant',     color: 'text-orange-700', bg: 'bg-orange-100' },
  { value: 'bar',            label: 'Bar',            color: 'text-purple-700', bg: 'bg-purple-100' },
  { value: 'spa',            label: 'Spa',            color: 'text-pink-700',   bg: 'bg-pink-100'   },
  { value: 'minibar',        label: 'Minibar',        color: 'text-amber-700',  bg: 'bg-amber-100'  },
  { value: 'other',          label: 'Other',          color: 'text-gray-600',   bg: 'bg-gray-100'   },
];
const catMeta = (v: string) => CATS.find(c => c.value === v) ?? CATS[CATS.length - 1];

// ── Types ─────────────────────────────────────────────────────────────────────
interface BillingRow {
  booking:  ApiBooking;
  summary:  api.ApiFolioSummary;
}

// ── Add/Edit charge modal ─────────────────────────────────────────────────────
interface ChargeModalProps {
  booking:   ApiBooking;
  charge?:   api.ApiFolioCharge;   // undefined = add mode
  onClose:   () => void;
  onSaved:   (updated: api.ApiFolioCharge) => void;
}
function ChargeModal({ booking, charge, onClose, onSaved }: ChargeModalProps) {
  const isEdit = !!charge;
  const [cat,     setCat]     = useState(charge?.category    ?? 'laundry');
  const [desc,    setDesc]    = useState(charge?.description ?? '');
  const [amount,  setAmount]  = useState(charge ? String(parseFloat(charge.amount)) : '');
  const [notes,   setNotes]   = useState(charge?.notes       ?? '');
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState('');

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!desc.trim())       { setErr('Description is required.'); return; }
    if (!amt || amt <= 0)   { setErr('Enter a valid amount.'); return; }
    setSaving(true); setErr('');
    try {
      let saved: api.ApiFolioCharge;
      if (isEdit) {
        saved = await api.updateFolioCharge(charge!.id, { category: cat, description: desc.trim(), amount: amt, notes });
      } else {
        saved = await api.addFolioCharge(booking.id, { category: cat, description: desc.trim(), amount: amt, notes });
      }
      onSaved(saved);
    } catch (e: unknown) {
      const ex = e as { body?: { detail?: string } };
      setErr(ex?.body?.detail ?? 'Failed to save. Try again.');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className={`px-5 py-4 flex items-center justify-between ${isEdit ? 'bg-violet-600' : 'bg-gray-800'}`}>
          <div>
            <p className="text-white font-bold text-sm">{isEdit ? 'Edit Charge' : 'Add Charge'}</p>
            <p className="text-white/60 text-xs font-mono mt-0.5">{booking.confirmation_code} · {booking.guest_name}</p>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white transition-colors"><FaTimes /></button>
        </div>

        {/* Category badges */}
        <div className="bg-gray-50 px-5 py-3 border-b border-gray-100">
          <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-2">Category</p>
          <div className="flex flex-wrap gap-1.5">
            {CATS.map(c => (
              <button key={c.value} onClick={() => setCat(c.value)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border-2 transition-all
                  ${cat === c.value ? `${c.bg} ${c.color} border-current scale-105 shadow-sm` : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fields */}
        <div className="px-5 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-1">Description *</label>
              <input value={desc} onChange={e => setDesc(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSave(); }}
                placeholder="e.g. 3 shirts ironed, spa session…"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-1">Amount ($) *</label>
              <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSave(); }}
                placeholder="0.00"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-1">Date</label>
              <p className="text-xs text-gray-400 mt-2">{new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' })}</p>
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-1">Notes (optional)</label>
              <input value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="Internal notes…"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
          </div>
          {err && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">{err}</p>}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 flex gap-3">
          <button onClick={onClose}
            className="flex-1 border-2 border-gray-200 text-gray-500 font-bold text-sm py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className={`flex-1 text-white font-bold text-sm py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50
              ${isEdit ? 'bg-violet-600 hover:bg-violet-700' : 'bg-accent hover:bg-accent-hover'}`}>
            {saving ? <FaSync className="animate-spin text-xs" /> : <FaCheck className="text-xs" />}
            {saving ? 'Saving…' : isEdit ? 'Update Charge' : 'Add Charge'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Print Invoice ─────────────────────────────────────────────────────────────
function printInvoice(booking: ApiBooking, summary: api.ApiFolioSummary) {
  const catLabel = (v: string) => catMeta(v).label;
  const rows = summary.charges.map(c =>
    `<tr><td>${catLabel(c.category)}</td><td>${c.description}</td><td>${new Date(c.charged_at).toLocaleDateString('en-GB')}</td><td style="text-align:right">$${parseFloat(c.amount).toFixed(2)}</td></tr>`
  ).join('');

  const win = window.open('', '_blank', 'width=760,height=1000');
  if (!win) return;
  win.document.write(`<html><head><title>Invoice – ${booking.confirmation_code}</title>
  <style>
    *{box-sizing:border-box}
    body{font-family:Georgia,serif;padding:40px;color:#111;max-width:680px;margin:0 auto}
    .hotel{font-size:22px;font-weight:bold;letter-spacing:2px;margin-bottom:2px}
    .sub{color:#888;font-size:11px;margin-bottom:28px}
    .invoice-title{font-size:18px;font-weight:bold;margin-bottom:4px}
    .code{font-family:monospace;font-size:13px;color:#666;margin-bottom:24px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;font-size:12px;margin-bottom:28px}
    .grid-label{color:#888}
    .grid-val{font-weight:600}
    table{width:100%;border-collapse:collapse;font-size:12px;margin-top:16px}
    th{text-align:left;padding:7px 10px;background:#f3f4f6;border-bottom:2px solid #e5e7eb;font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#374151}
    td{padding:7px 10px;border-bottom:1px solid #f9fafb}
    .total-row td{font-weight:bold;font-size:14px;border-top:2px solid #111;padding-top:12px}
    .badge{display:inline-block;padding:2px 8px;border-radius:20px;font-size:9px;font-weight:bold;background:#f3f4f6;color:#374151}
    .paid{background:#dcfce7;color:#166534}
    .footer{margin-top:40px;text-align:center;font-size:10px;color:#aaa;border-top:1px solid #f0f0f0;padding-top:16px}
    @media print{body{padding:16px}}
  </style></head><body>
  <div class="hotel">ADDIS BRIGHT HOTEL</div>
  <div class="sub">Guest Invoice &amp; Folio Statement</div>
  <div class="invoice-title">Tax Invoice</div>
  <div class="code">${booking.confirmation_code}</div>
  <div class="grid">
    <div class="grid-label">Guest Name</div>   <div class="grid-val">${booking.guest_name}</div>
    <div class="grid-label">Email</div>         <div class="grid-val">${booking.guest_email}</div>
    <div class="grid-label">Room</div>          <div class="grid-val">${booking.room_name}</div>
    <div class="grid-label">Check-In</div>      <div class="grid-val">${booking.check_in}</div>
    <div class="grid-label">Check-Out</div>     <div class="grid-val">${booking.check_out}</div>
    <div class="grid-label">Duration</div>      <div class="grid-val">${booking.nights} night${booking.nights !== 1 ? 's' : ''}</div>
    <div class="grid-label">Payment Status</div><div class="grid-val"><span class="badge ${booking.payment_status === 'paid' ? 'paid' : ''}">${booking.payment_status.toUpperCase()}</span></div>
    <div class="grid-label">Invoice Date</div>  <div class="grid-val">${new Date().toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' })}</div>
  </div>
  <table>
    <thead><tr><th>Category</th><th>Description</th><th>Date</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>
      <tr><td><span class="badge">Room Stay</span></td><td>${booking.room_name} × ${booking.nights} night${booking.nights !== 1 ? 's' : ''}</td><td>${booking.check_in}</td><td style="text-align:right">$${parseFloat(summary.room_charges).toFixed(2)}</td></tr>
      ${rows}
      <tr class="total-row"><td colspan="3">Grand Total</td><td style="text-align:right">$${parseFloat(summary.grand_total).toFixed(2)}</td></tr>
    </tbody>
  </table>
  <div class="footer">Thank you for staying at Addis Bright Hotel · Addis Ababa, Ethiopia</div>
  </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

// ── Booking Billing Card ──────────────────────────────────────────────────────
interface BillingCardProps {
  row:       BillingRow;
  catFilter: string;
  onRefresh: (bookingId: number) => void;
}
function BillingCard({ row, catFilter, onRefresh }: BillingCardProps) {
  const { booking, summary } = row;
  const [expanded,   setExpanded]   = useState(false);
  const [chargeModal, setChargeModal] = useState<api.ApiFolioCharge | null | 'new'>(null);
  const [deleting,   setDeleting]   = useState<number | null>(null);

  const visibleCharges = catFilter
    ? summary.charges.filter(c => c.category === catFilter)
    : summary.charges;

  const roomTotal  = parseFloat(summary.room_charges);
  const folioTotal = parseFloat(summary.folio_charges);
  const grandTotal = parseFloat(summary.grand_total);

  const statusColors: Record<string, string> = {
    'checked-in':  'bg-blue-100 text-blue-700',
    'checked-out': 'bg-gray-100 text-gray-600',
    'confirmed':   'bg-green-100 text-green-700',
    'pending':     'bg-amber-100 text-amber-700',
    'cancelled':   'bg-red-100 text-red-600',
  };
  const payColors: Record<string, string> = {
    paid:     'bg-green-100 text-green-700',
    unpaid:   'bg-amber-100 text-amber-700',
    refunded: 'bg-sky-100 text-sky-700',
  };

  const handleDelete = async (chargeId: number) => {
    setDeleting(chargeId);
    try {
      await api.deleteFolioCharge(chargeId);
      onRefresh(booking.id);
    } catch { /* silent */ }
    finally { setDeleting(null); }
  };

  const handleSaved = () => {
    setChargeModal(null);
    onRefresh(booking.id);
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Card header */}
        <div className="px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm">
              {booking.guest_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-gray-800 text-sm truncate">{booking.guest_name}</p>
              <p className="text-[10px] text-gray-400 font-mono">{booking.confirmation_code}</p>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${statusColors[booking.status] ?? 'bg-gray-100 text-gray-500'}`}>
                  {booking.status.replace('-', ' ').toUpperCase()}
                </span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${payColors[booking.payment_status] ?? 'bg-gray-100 text-gray-500'}`}>
                  {booking.payment_status.toUpperCase()}
                </span>
                <span className="text-[9px] text-gray-400 flex items-center gap-1">
                  <FaBed className="text-[8px]" />{booking.room_name}
                </span>
                <span className="text-[9px] text-gray-400 flex items-center gap-1">
                  <FaCalendarAlt className="text-[8px]" />{booking.check_in} → {booking.check_out}
                </span>
              </div>
            </div>
          </div>

          {/* Amounts */}
          <div className="text-right shrink-0">
            <p className="text-xl font-bold text-accent">${grandTotal.toFixed(2)}</p>
            <p className="text-[10px] text-gray-400">Grand Total</p>
            {folioTotal > 0 && (
              <p className="text-[10px] text-gray-400 mt-0.5">
                Room ${roomTotal.toFixed(2)} + Extra ${folioTotal.toFixed(2)}
              </p>
            )}
          </div>
        </div>

        {/* Action bar */}
        <div className="px-5 pb-3 flex items-center gap-2 flex-wrap border-t border-gray-50 pt-3">
          <button onClick={() => setChargeModal('new')}
            className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors">
            <FaPlus className="text-[9px]" /> Add Charge
          </button>
          <button onClick={() => printInvoice(booking, summary)}
            className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 border border-gray-200 text-gray-600 rounded-xl hover:border-accent hover:text-accent transition-colors">
            <FaPrint className="text-[9px]" /> Print Invoice
          </button>
          <button onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 border border-gray-200 text-gray-500 rounded-xl hover:border-gray-300 transition-colors ml-auto">
            {expanded ? <FaChevronUp className="text-[9px]" /> : <FaChevronDown className="text-[9px]" />}
            {summary.charges.length} charge{summary.charges.length !== 1 ? 's' : ''}
          </button>
        </div>

        {/* Charge lines */}
        {expanded && (
          <div className="border-t border-gray-100">
            {/* Room line */}
            <div className="flex items-center justify-between px-5 py-2.5 bg-blue-50/50 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Room Stay</span>
                <span className="text-gray-700 text-xs">{booking.room_name} × {booking.nights} night{booking.nights !== 1 ? 's' : ''}</span>
              </div>
              <span className="font-semibold text-gray-800 text-xs">${roomTotal.toFixed(2)}</span>
            </div>

            {visibleCharges.length === 0 ? (
              <p className="text-center py-6 text-xs text-gray-300 font-tertiary uppercase tracking-[2px]">
                {catFilter ? `No ${catMeta(catFilter).label} charges` : 'No extra charges'}
              </p>
            ) : visibleCharges.map(c => {
              const cm = catMeta(c.category);
              return (
                <div key={c.id} className="flex items-center justify-between px-5 py-2.5 border-t border-gray-50 text-sm group hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${cm.bg} ${cm.color}`}>{cm.label}</span>
                    <span className="text-gray-700 text-xs truncate">{c.description}</span>
                    <span className="text-[10px] text-gray-300 shrink-0 hidden sm:inline">
                      {new Date(c.charged_at).toLocaleDateString('en-GB', { day:'numeric', month:'short' })}
                    </span>
                    {c.notes && <span className="text-[9px] text-gray-300 italic hidden lg:inline truncate max-w-[120px]">{c.notes}</span>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-gray-800 text-xs">${parseFloat(c.amount).toFixed(2)}</span>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      <button onClick={() => setChargeModal(c)} title="Edit"
                        className="w-6 h-6 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-500 flex items-center justify-center">
                        <FaEdit className="text-[9px]" />
                      </button>
                      <button onClick={() => handleDelete(c.id)} disabled={deleting === c.id} title="Delete"
                        className="w-6 h-6 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 flex items-center justify-center disabled:opacity-50">
                        {deleting === c.id ? <FaSync className="text-[9px] animate-spin" /> : <FaTrash className="text-[9px]" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Totals row */}
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-8 text-sm">
              <div className="text-right">
                <p className="text-[10px] text-gray-400">Room</p>
                <p className="font-semibold text-gray-700">${roomTotal.toFixed(2)}</p>
              </div>
              {folioTotal > 0 && (
                <div className="text-right">
                  <p className="text-[10px] text-gray-400">Extra ({summary.charges.length})</p>
                  <p className="font-semibold text-gray-700">${folioTotal.toFixed(2)}</p>
                </div>
              )}
              <div className="text-right">
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[1px]">Grand Total</p>
                <p className="font-bold text-accent text-base">${grandTotal.toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Charge modal */}
      {chargeModal && (
        <ChargeModal
          booking={booking}
          charge={chargeModal === 'new' ? undefined : chargeModal}
          onClose={() => setChargeModal(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminBilling() {
  const [rows,        setRows]        = useState<BillingRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [fetchErr,    setFetchErr]    = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // Filters
  const [search,     setSearch]     = useState('');
  const [catFilter,  setCatFilter]  = useState('');
  const [statusF,    setStatusF]    = useState('checked-in');  // default: in-house guests only
  const [payF,       setPayF]       = useState('');
  const [dateFrom,   setDateFrom]   = useState('');
  const [dateTo,     setDateTo]     = useState('');
  const [showFilter, setShowFilter] = useState(false);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Load: fetch checked-in + recent bookings then load their folios ────────
  const loadBillingData = useCallback(async () => {
    setLoading(true); setFetchErr('');
    try {
      // Fetch bookings that can have folio charges
      const params: Parameters<typeof api.fetchAdminBookings>[0] = {
        page_size: 100,
        ordering:  '-check_in',
      };
      if (statusF)   params.status          = statusF;
      if (payF)      params.payment_status  = payF;
      if (dateFrom)  params.check_in_from   = dateFrom;
      if (dateTo)    params.check_in_to     = dateTo;
      if (search)    params.search          = search;

      const result = await api.fetchAdminBookings(params);
      const bookings: ApiBooking[] = result.results ?? (result as unknown as ApiBooking[]);

      // Load folios in parallel (batch of 10 at a time to avoid overload)
      const loaded: BillingRow[] = [];
      const BATCH = 10;
      for (let i = 0; i < bookings.length; i += BATCH) {
        const batch = bookings.slice(i, i + BATCH);
        const folios = await Promise.allSettled(
          batch.map(b => api.fetchFolioCharges(b.id))
        );
        folios.forEach((res, idx) => {
          if (res.status === 'fulfilled') {
            loaded.push({ booking: batch[idx], summary: res.value });
          }
        });
      }

      setRows(loaded);
      setLastRefresh(new Date());
    } catch (e: unknown) {
      const ex = e as { status?: number };
      if (ex?.status === 401) setFetchErr('Session expired — please log in again.');
      else if (ex?.status === 403) setFetchErr('Access denied.');
      else setFetchErr('Could not load billing data. Check that the backend is running.');
    } finally { setLoading(false); }
  }, [search, statusF, payF, dateFrom, dateTo]);

  useEffect(() => { loadBillingData(); }, [loadBillingData]);

  // Refresh single booking's folio without full reload
  const refreshBooking = useCallback(async (bookingId: number) => {
    try {
      const summary = await api.fetchFolioCharges(bookingId);
      setRows(prev => prev.map(r => r.booking.id === bookingId ? { ...r, summary } : r));
    } catch { /* silent */ }
  }, []);

  // Debounce search
  const handleSearch = (val: string) => {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {}, 0); // filter is reactive via useEffect dep
  };

  // ── Derived stats ─────────────────────────────────────────────────────────
  const totalGrand   = rows.reduce((s, r) => s + parseFloat(r.summary.grand_total), 0);
  const totalExtra   = rows.reduce((s, r) => s + parseFloat(r.summary.folio_charges), 0);
  const totalRoom    = rows.reduce((s, r) => s + parseFloat(r.summary.room_charges), 0);
  const totalCharges = rows.reduce((s, r) => s + r.summary.charges.length, 0);
  const unpaidCount  = rows.filter(r => r.booking.payment_status !== 'paid').length;

  // Category breakdown
  const catBreakdown = CATS.map(c => ({
    ...c,
    total: rows.reduce((s, r) =>
      s + r.summary.charges.filter(ch => ch.category === c.value)
           .reduce((a, ch) => a + parseFloat(ch.amount), 0), 0),
    count: rows.reduce((s, r) => s + r.summary.charges.filter(ch => ch.category === c.value).length, 0),
  })).filter(c => c.total > 0);

  // ── Export CSV ────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const hdrs = ['Confirmation', 'Guest', 'Email', 'Room', 'Check-In', 'Check-Out', 'Nights', 'Booking Status', 'Payment', 'Category', 'Description', 'Amount', 'Date', 'Added By', 'Notes'];
    const dataRows: string[][] = [];
    rows.forEach(r => {
      r.summary.charges.forEach(c => {
        dataRows.push([
          r.booking.confirmation_code, r.booking.guest_name, r.booking.guest_email,
          r.booking.room_name, r.booking.check_in, r.booking.check_out, String(r.booking.nights),
          r.booking.status, r.booking.payment_status,
          catMeta(c.category).label, c.description, String(parseFloat(c.amount).toFixed(2)),
          new Date(c.charged_at).toLocaleDateString('en-GB'),
          c.added_by_name, c.notes,
        ]);
      });
      if (r.summary.charges.length === 0) {
        dataRows.push([
          r.booking.confirmation_code, r.booking.guest_name, r.booking.guest_email,
          r.booking.room_name, r.booking.check_in, r.booking.check_out, String(r.booking.nights),
          r.booking.status, r.booking.payment_status,
          '—', '(Room only)', String(parseFloat(r.summary.room_charges).toFixed(2)), r.booking.check_in, '—', '—',
        ]);
      }
    });
    const csv = [hdrs, ...dataRows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `billing-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const todayStr = new Date().toLocaleDateString('en-CA');

  // Client-side category filter (already server-filtered for all others)
  const displayRows = catFilter
    ? rows.filter(r => r.summary.charges.some(c => c.category === catFilter) || !catFilter)
    : rows;

  // Active filters — don't count 'checked-in' as an active override since it's the default
  const activeFilterCount = [
    statusF !== 'checked-in' ? statusF : '',
    payF, dateFrom, dateTo, catFilter, search,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-[1440px] mx-auto space-y-4 p-4">

        {/* ══ HEADER ══ */}
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl px-5 py-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <FaFileInvoiceDollar className="text-accent text-lg" />
              </div>
              <div>
                <p className="font-tertiary uppercase tracking-[4px] text-[9px] text-accent">Addis Bright Hotel</p>
                <h1 className="font-primary text-xl text-gray-900 leading-tight">Billing & Folio Charges</h1>
                <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1.5px]">In-House Guests</p>
              </div>
              {lastRefresh && (
                <p className="text-[11px] text-gray-400 border-l border-gray-100 pl-3 hidden sm:block">
                  {loading ? 'Loading…' : `${displayRows.length} booking${displayRows.length !== 1 ? 's' : ''} · updated ${lastRefresh.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={loadBillingData} disabled={loading}
                className="flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[2px] px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:border-accent hover:text-accent transition-colors disabled:opacity-40">
                <FaSync className={`text-[9px] ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button onClick={exportCSV}
                className="flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[2px] px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:border-accent hover:text-accent transition-colors">
                <FaDownload className="text-[9px]" /> Export CSV
              </button>
            </div>
          </div>
        </div>

        {/* ══ STATS STRIP ══ */}
        {!loading && rows.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Grand Total',     val: `$${totalGrand.toFixed(2)}`,   sub: `${rows.length} bookings`,            bg: 'bg-accent',      text: 'text-white', sub2: 'text-white/70' },
              { label: 'Room Charges',    val: `$${totalRoom.toFixed(2)}`,    sub: 'Base accommodation',                  bg: 'bg-blue-50',     text: 'text-blue-700', sub2: 'text-blue-400' },
              { label: 'Extra Charges',   val: `$${totalExtra.toFixed(2)}`,   sub: `${totalCharges} line item${totalCharges !== 1 ? 's' : ''}`, bg: 'bg-violet-50',   text: 'text-violet-700', sub2: 'text-violet-400' },
              { label: 'Unpaid Accounts', val: unpaidCount,                   sub: 'Need settlement',                     bg: unpaidCount > 0 ? 'bg-amber-50' : 'bg-green-50', text: unpaidCount > 0 ? 'text-amber-700' : 'text-green-700', sub2: unpaidCount > 0 ? 'text-amber-400' : 'text-green-400' },
              { label: 'Charge Types',    val: catBreakdown.length,           sub: `of ${CATS.length} categories used`,  bg: 'bg-gray-50',     text: 'text-gray-700', sub2: 'text-gray-400' },
            ].map(s => (
              <div key={s.label} className={`${s.bg} rounded-2xl p-4 border border-white/50 shadow-sm`}>
                <p className={`font-bold text-xl leading-none ${s.text}`}>{s.val}</p>
                <p className={`text-[10px] font-bold uppercase tracking-[1px] mt-1 ${s.text}`}>{s.label}</p>
                <p className={`text-[10px] mt-0.5 ${s.sub2}`}>{s.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* ══ CATEGORY BREAKDOWN BAR ══ */}
        {!loading && catBreakdown.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-3 flex items-center gap-2">
              <FaLayerGroup className="text-gray-300" /> Charges by Category
            </p>
            <div className="flex flex-wrap gap-2">
              {catBreakdown.sort((a, b) => b.total - a.total).map(c => (
                <button key={c.value}
                  onClick={() => setCatFilter(catFilter === c.value ? '' : c.value)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all text-xs font-bold
                    ${catFilter === c.value ? `${c.bg} ${c.color} border-current shadow-sm scale-105` : 'bg-gray-50 text-gray-500 border-gray-100 hover:border-gray-200'}`}>
                  <span className={`w-2 h-2 rounded-full ${c.bg.replace('bg-', 'bg-').replace('100', '400')}`} />
                  {c.label}
                  <span className={`font-mono text-[10px] ${catFilter === c.value ? c.color : 'text-gray-400'}`}>
                    ${c.total.toFixed(0)} · {c.count}×
                  </span>
                </button>
              ))}
              {catFilter && (
                <button onClick={() => setCatFilter('')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-red-200 bg-red-50 text-red-500 text-xs font-bold hover:border-red-300 transition-all">
                  <FaTimes className="text-[9px]" /> Show All
                </button>
              )}
            </div>
          </div>
        )}

        {/* ══ SEARCH + FILTER PANEL ══ */}
        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">
          {/* Search bar */}
          <div className="px-5 py-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center border-b border-gray-100">
            <div className="relative flex-1 min-w-0">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
              <input
                value={search}
                onChange={e => handleSearch(e.target.value)}
                placeholder="Search guest name, email, confirmation code, room…"
                className="w-full border border-gray-200 rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                  <FaTimes className="text-xs" />
                </button>
              )}
            </div>
            <button onClick={() => setShowFilter(v => !v)}
              className={`flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 border rounded-xl transition-colors shrink-0
                ${showFilter ? 'border-accent bg-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent hover:text-accent'}`}>
              <FaFilter className="text-[9px]" />
              {showFilter ? 'Hide Filters' : 'Filters'}
              {activeFilterCount > 0 && (
                <span className={`w-5 h-5 text-[10px] font-bold flex items-center justify-center rounded-full ${showFilter ? 'bg-white text-accent' : 'bg-accent text-white'}`}>
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Deep filter drawer */}
          {showFilter && (
            <div className="bg-gray-50/80 px-5 py-4 border-b border-gray-100 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400">Filters</p>
                {activeFilterCount > 0 && (
                  <button onClick={() => { setStatusF('checked-in'); setPayF(''); setDateFrom(''); setDateTo(''); setCatFilter(''); setSearch(''); }}
                    className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-600 font-bold border border-red-200 bg-white px-3 py-1.5 rounded-lg transition-colors">
                    <FaTimes className="text-[9px]" /> Clear All
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Booking status */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-1.5">Booking Status</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[['','All'],['checked-in','In House'],['checked-out','Checked Out'],['confirmed','Confirmed'],['pending','Pending']].map(([v,l]) => (
                      <button key={v||'all'} onClick={() => setStatusF(v)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all
                          ${statusF===v ? 'bg-gray-800 text-white border-gray-800 shadow-sm' : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payment */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-1.5">Payment Status</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[['','All'],['unpaid','Unpaid'],['paid','Paid'],['refunded','Refunded']].map(([v,l]) => (
                      <button key={v||'all'} onClick={() => setPayF(v)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all
                          ${payF===v ? 'bg-gray-800 text-white border-gray-800 shadow-sm' : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date range */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-1.5">Check-In Range</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                      className="border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent bg-white text-gray-600" />
                    <span className="text-gray-300 text-xs">→</span>
                    <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                      className="border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent bg-white text-gray-600" />
                    <button onClick={() => { setDateFrom(todayStr); setDateTo(todayStr); }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all
                        ${dateFrom===todayStr && dateTo===todayStr ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-gray-400 border-gray-200 hover:border-violet-300'}`}>
                      Today
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ══ CONTENT ══ */}
        {loading && (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center shadow-sm">
            <FaSync className="text-3xl animate-spin mx-auto mb-3 text-accent" />
            <p className="text-gray-400 text-sm font-tertiary uppercase tracking-[2px]">Loading billing data…</p>
          </div>
        )}

        {!loading && fetchErr && (
          <div className="bg-white rounded-2xl border border-red-100 p-12 text-center shadow-sm">
            <FaExclamationTriangle className="text-3xl text-red-300 mx-auto mb-3" />
            <p className="font-bold text-gray-700 mb-1">Could not load billing data</p>
            <p className="text-sm text-red-500 mb-4">{fetchErr}</p>
            <button onClick={loadBillingData}
              className="flex items-center gap-2 text-xs font-bold font-tertiary uppercase tracking-[2px] px-5 py-2.5 bg-accent text-white rounded-xl mx-auto hover:bg-accent-hover transition-colors">
              <FaSync /> Retry
            </button>
          </div>
        )}

        {!loading && !fetchErr && displayRows.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center shadow-sm">
            <FaFileInvoiceDollar className="text-4xl text-gray-200 mx-auto mb-3" />
            <p className="font-bold text-gray-500">No billing records found</p>
            <p className="text-xs text-gray-400 mt-1">Adjust your filters or add charges to bookings.</p>
          </div>
        )}

        {!loading && !fetchErr && displayRows.length > 0 && (
          <>
            {/* Unpaid warning */}
            {unpaidCount > 0 && (
              <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
                <FaExclamationTriangle className="text-amber-500 shrink-0" />
                <p className="text-sm text-amber-800 font-semibold">
                  {unpaidCount} booking{unpaidCount !== 1 ? 's' : ''} with outstanding balance —
                  <span className="text-amber-600 font-bold"> ${(displayRows.filter(r => r.booking.payment_status !== 'paid').reduce((s, r) => s + parseFloat(r.summary.grand_total), 0)).toFixed(2)} total due</span>
                </p>
              </div>
            )}

            {/* Billing cards */}
            <div className="space-y-3">
              {displayRows.map(row => (
                <BillingCard
                  key={row.booking.id}
                  row={row}
                  catFilter={catFilter}
                  onRefresh={refreshBooking}
                />
              ))}
            </div>

            {/* Bottom summary */}
            <div className="bg-gray-800 rounded-2xl p-5 text-white">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px] mb-1">Billing Summary</p>
                  <p className="text-2xl font-bold">${totalGrand.toFixed(2)}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{displayRows.length} bookings · {totalCharges} extra charges</p>
                </div>
                <div className="flex gap-6 text-sm">
                  <div className="text-right">
                    <p className="text-gray-400 text-xs">Room Charges</p>
                    <p className="font-bold">${totalRoom.toFixed(2)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-400 text-xs">Extra Charges</p>
                    <p className="font-bold text-violet-300">${totalExtra.toFixed(2)}</p>
                  </div>
                  {unpaidCount > 0 && (
                    <div className="text-right">
                      <p className="text-amber-400 text-xs">Outstanding</p>
                      <p className="font-bold text-amber-300">{unpaidCount} unpaid</p>
                    </div>
                  )}
                </div>
                <button onClick={exportCSV}
                  className="flex items-center gap-2 text-xs font-bold font-tertiary uppercase tracking-[2px] px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors border border-white/20">
                  <FaDownload className="text-[10px]" /> Export CSV
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
