/**
 * AdminBookings — light theme, server-side filtering, pagination,
 * live stats strip, detail drawer, new booking modal, bulk actions, CSV export.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRoomContext } from '../../context/RoomContext';
import { useBooking } from '../../context/BookingContext';
import * as api from '../../api';
import type { ApiBooking, AdminDashboardStats } from '../../api';
import {
  FaSearch, FaTrash, FaFilter, FaPlus,
  FaCreditCard, FaMoneyBillWave, FaSync, FaCheck, FaDownload,
  FaTimes, FaPrint, FaReceipt, FaEye, FaBed, FaUser,
  FaCalendarAlt, FaPhoneAlt, FaEnvelope, FaChevronRight,
  FaMoneyCheckAlt, FaRegClock, FaCheckCircle, FaBan, FaHotel,
  FaRulerCombined, FaUsers, FaConciergeBell, FaIdCard,
  FaMoon, FaTag, FaClipboardList, FaSortUp, FaSortDown, FaSort,
  FaEdit, FaHistory, FaLayerGroup, FaSignInAlt, FaSignOutAlt,
  FaEraser, FaPen, FaClock, FaDoorOpen, FaExclamationTriangle,
  FaPassport, FaChartBar,
} from 'react-icons/fa';
import type { BookingStatus, PaymentStatus } from '../../types';
import type { Room } from '../../types';

type B = ApiBooking;

// ─── Status & colour maps ─────────────────────────────────────────────────────
const STATUS_META: Record<BookingStatus, { label: string; sublabel?: string; bg: string; text: string; dot: string; border: string; icon: React.ReactNode }> = {
  pending:       { label: 'Pending',     sublabel: 'Awaiting confirmation', bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   border: 'border-amber-200',   icon: <FaRegClock /> },
  confirmed:     { label: 'Confirmed',   sublabel: 'Room reserved',         bg: 'bg-green-50',   text: 'text-green-700',   dot: 'bg-green-500',   border: 'border-green-200',   icon: <FaCheckCircle /> },
  'checked-in':  { label: 'In House',    sublabel: 'Currently staying',     bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-500',    border: 'border-blue-200',    icon: <FaHotel /> },
  'checked-out': { label: 'Checked Out', sublabel: 'Stay completed',        bg: 'bg-gray-100',   text: 'text-gray-500',    dot: 'bg-gray-400',    border: 'border-gray-200',    icon: <FaBed /> },
  cancelled:     { label: 'Cancelled',   sublabel: 'Booking cancelled',     bg: 'bg-red-50',     text: 'text-red-600',     dot: 'bg-red-400',     border: 'border-red-200',     icon: <FaBan /> },
};

const PAY_META: Record<PaymentStatus, { label: string; bg: string; text: string; border: string }> = {
  unpaid:   { label: 'Pay on Arrival', bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200'   },
  paid:     { label: 'Paid',           bg: 'bg-green-50',   text: 'text-green-700',   border: 'border-green-200'   },
  credit:   { label: 'Credit Bill',    bg: 'bg-purple-50',  text: 'text-purple-700',  border: 'border-purple-200'  },
  refunded: { label: 'Refunded',       bg: 'bg-sky-50',     text: 'text-sky-600',     border: 'border-sky-200'     },
};

const VALID_NEXT: Record<BookingStatus, BookingStatus[]> = {
  pending:       ['confirmed', 'cancelled'],
  confirmed:     ['checked-in', 'cancelled'],
  'checked-in':  ['checked-out'],
  'checked-out': [],
  cancelled:     [],
};

// ─── Reusable Badges ──────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: BookingStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${m.bg} ${m.text} ${m.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.dot}`} />{m.label}
    </span>
  );
}

function PayBadge({ status }: { status: PaymentStatus }) {
  const m = PAY_META[status] ?? PAY_META.unpaid;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${m.bg} ${m.text} ${m.border}`}>
      {status === 'paid'
        ? <FaCreditCard className="text-[9px]" />
        : status === 'credit'
          ? <FaReceipt className="text-[9px]" />
          : status === 'refunded'
            ? <FaSync className="text-[9px]" />
            : <FaMoneyBillWave className="text-[9px]" />}
      {m.label}
    </span>
  );
}

// ─── Cash Receipt Modal ───────────────────────────────────────────────────────
function CashReceiptModal({ booking, onClose, onMarkPaid }: {
  booking: B; onClose: () => void; onMarkPaid: () => void;
}) {
  const [cash,    setCash]    = useState(booking.total_price);
  const [notes,   setNotes]   = useState('');
  const [printed, setPrinted] = useState(false);
  const total    = parseFloat(booking.total_price);
  const subtotal = parseFloat(booking.price_per_night) * booking.nights;
  const tax      = total - subtotal;
  const change   = parseFloat(cash || '0') - total;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-green-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              <FaReceipt className="text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">Cash Receipt</p>
              <p className="text-green-100 text-xs font-mono">{booking.confirmation_code}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white"><FaTimes /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-center border-b border-dashed border-gray-200 pb-4">
            <p className="font-bold text-gray-800 text-lg">Bloom Addis Hotel</p>
            <p className="text-xs text-gray-400">Addis Ababa, Ethiopia</p>
            <p className="text-xs text-gray-400 mt-1">
              Receipt — {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
            {[
              { label: 'Guest',    val: booking.guest_name },
              { label: 'Room',     val: `${booking.room_name} (#${booking.room})` },
              { label: 'Check-In', val: booking.check_in },
              { label: 'Check-Out',val: booking.check_out },
              { label: 'Nights',   val: String(booking.nights) },
              { label: 'Guests',   val: `${booking.adults} adult${booking.adults !== 1 ? 's' : ''}${booking.kids > 0 ? ` + ${booking.kids}` : ''}` },
            ].map(({ label, val }) => (
              <div key={label} className="flex justify-between">
                <span className="text-gray-400">{label}</span>
                <span className="font-medium text-gray-800">{val}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 text-sm border-t border-dashed border-gray-200 pt-3">
            <div className="flex justify-between text-gray-400">
              <span>${booking.price_per_night}/night × {booking.nights}</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Tax &amp; Fees (15%)</span><span>${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-base border-t border-gray-300 pt-2">
              <span>Total Due</span>
              <span className="text-green-700">${total.toLocaleString()}</span>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">Cash Received ($)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                <input type="number" value={cash} onChange={e => setCash(e.target.value)}
                  className="w-full border-2 border-gray-200 focus:border-green-500 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none" />
              </div>
            </div>
            {change >= 0
              ? <div className="flex justify-between items-center bg-green-50 border border-green-200 rounded-xl px-4 py-2.5">
                  <span className="text-green-700 font-semibold text-sm">Change to return</span>
                  <span className="text-green-700 font-bold text-lg">${change.toFixed(2)}</span>
                </div>
              : <div className="flex justify-between items-center bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  <span className="text-red-600 font-semibold text-sm">Short by</span>
                  <span className="text-red-600 font-bold text-lg">${Math.abs(change).toFixed(2)}</span>
                </div>
            }
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder="Notes (optional)…"
              className="w-full border-2 border-gray-200 focus:border-green-500 rounded-xl px-4 py-2.5 text-sm outline-none resize-none" />
          </div>
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={() => { window.print(); setPrinted(true); }}
            className="flex-1 flex items-center justify-center gap-2 border-2 border-gray-200 rounded-xl py-2.5 text-sm font-bold text-gray-600 hover:border-gray-400">
            <FaPrint /> Print
          </button>
          <button onClick={() => { onMarkPaid(); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white rounded-xl py-2.5 text-sm font-bold">
            <FaCheck /> Mark Paid
          </button>
        </div>
        {printed && <p className="text-center text-xs text-green-600 pb-4">✓ Sent to printer</p>}
      </div>
    </div>
  );
}

// ─── Edit Charges Modal ───────────────────────────────────────────────────────
function EditChargesModal({ booking, onClose, onUpdated }: {
  booking: B; onClose: () => void; onUpdated: (b: B) => void;
}) {
  const [price,   setPrice]   = useState(booking.price_per_night);
  const [taxRate, setTaxRate] = useState('0.15');
  const [note,    setNote]    = useState('');
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState('');

  const rate     = parseFloat(price   || '0');
  const tax      = parseFloat(taxRate || '0.15');
  const subtotal = rate * booking.nights;
  const newTotal = subtotal * (1 + tax);

  const handleSave = async () => {
    setSaving(true); setError('');
    try {
      const updated = await api.updateBookingCharges(booking.id, { price_per_night: rate, tax_rate: tax, note });
      onUpdated(updated); onClose();
    } catch (err: unknown) {
      const e = err as { body?: { detail?: string } };
      setError(e?.body?.detail ?? 'Failed to update charges.');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-violet-600 px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-white font-bold text-sm">Edit Room Charges</p>
            <p className="text-violet-200 text-xs font-mono mt-0.5">{booking.confirmation_code}</p>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white"><FaTimes /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-xl p-3 text-sm">
              <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Current Rate</p>
              <p className="font-bold text-gray-700 text-lg">${booking.price_per_night}/night</p>
              <p className="text-xs text-gray-400">Total: ${booking.total_price}</p>
            </div>
            <div className="bg-violet-50 rounded-xl p-3 text-sm border border-violet-200">
              <p className="text-[10px] text-violet-500 font-bold uppercase mb-1">New Total</p>
              <p className="font-bold text-violet-700 text-lg">${newTotal.toFixed(2)}</p>
              <p className="text-xs text-violet-400">${rate.toFixed(2)}/night × {booking.nights}N</p>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">New Rate per Night ($) *</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
              <input type="number" min={0} step={0.01} value={price} onChange={e => setPrice(e.target.value)}
                className="w-full border-2 border-gray-200 focus:border-violet-500 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">Tax Rate</label>
            <div className="flex gap-2">
              {['0.00','0.10','0.15','0.20'].map(v => (
                <button key={v} onClick={() => setTaxRate(v)}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border-2 transition-colors
                    ${taxRate === v ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-gray-200 text-gray-500 hover:border-gray-400'}`}>
                  {(parseFloat(v)*100).toFixed(0)}%
                </button>
              ))}
            </div>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-500"><span>${rate.toFixed(2)}/night × {booking.nights} nights</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-gray-500"><span>Tax ({(tax*100).toFixed(0)}%)</span><span>${(subtotal * tax).toFixed(2)}</span></div>
            <div className="flex justify-between font-bold border-t border-gray-200 pt-2"><span>New Total</span><span className="text-violet-700">${newTotal.toFixed(2)}</span></div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">Reason / Note</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
              placeholder="e.g. Loyalty discount, group rate, corrected billing…"
              className="w-full border-2 border-gray-200 focus:border-violet-500 rounded-xl px-4 py-2.5 text-sm outline-none resize-none" />
          </div>
          {error && <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">{error}</div>}
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 border-2 border-gray-200 rounded-xl py-2.5 text-sm font-bold text-gray-600 hover:border-gray-400">Cancel</button>
          <button onClick={handleSave} disabled={saving || rate <= 0}
            className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-bold flex items-center justify-center gap-2">
            {saving ? <><FaSync className="animate-spin text-xs" /> Saving…</> : <><FaCheck /> Update Charges</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Guest Folio Panel ────────────────────────────────────────────────────────
type FolioCategory =
  | 'room_charge' | 'laundry' | 'service_charge'
  | 'restaurant'  | 'bar'     | 'spa'
  | 'minibar'     | 'other';

const FOLIO_CATS: { value: FolioCategory; label: string; color: string }[] = [
  { value: 'room_charge',    label: 'Room Charge',    color: 'bg-blue-100   text-blue-700'   },
  { value: 'laundry',        label: 'Laundry',        color: 'bg-sky-100    text-sky-700'    },
  { value: 'service_charge', label: 'Service Charge', color: 'bg-violet-100 text-violet-700' },
  { value: 'restaurant',     label: 'Restaurant',     color: 'bg-orange-100 text-orange-700' },
  { value: 'bar',            label: 'Bar',            color: 'bg-purple-100 text-purple-700' },
  { value: 'spa',            label: 'Spa',            color: 'bg-pink-100   text-pink-700'   },
  { value: 'minibar',        label: 'Minibar',        color: 'bg-amber-100  text-amber-700'  },
  { value: 'other',          label: 'Other',          color: 'bg-gray-100   text-gray-600'   },
];
const CAT_COLOR: Record<FolioCategory, string> = Object.fromEntries(
  FOLIO_CATS.map(c => [c.value, c.color])
) as Record<FolioCategory, string>;
const CAT_LABEL: Record<FolioCategory, string> = Object.fromEntries(
  FOLIO_CATS.map(c => [c.value, c.label])
) as Record<FolioCategory, string>;

function FolioPanel({ booking }: { booking: B }) {
  const roomTotal = parseFloat(booking.total_price);

  // ── API state ───────────────────────────────────────────────────────────────
  const [charges,    setCharges]   = useState<api.ApiFolioCharge[]>([]);
  const [loadingF,   setLoadingF]  = useState(true);
  const [apiErr,     setApiErr]    = useState('');

  // ── Add-form state ──────────────────────────────────────────────────────────
  const [cat,        setCat]       = useState<FolioCategory>('room_charge');
  const [desc,       setDesc]      = useState('');
  const [amount,     setAmount]    = useState('');
  const [addErr,     setAddErr]    = useState('');
  const [adding,     setAdding]    = useState(false);

  // ── Edit-in-place state ─────────────────────────────────────────────────────
  const [editId,     setEditId]    = useState<number | null>(null);
  const [editCat,    setEditCat]   = useState<FolioCategory>('other');
  const [editDesc,   setEditDesc]  = useState('');
  const [editAmt,    setEditAmt]   = useState('');
  const [editSaving, setEditSaving]= useState(false);

  const receiptRef = useRef<HTMLDivElement>(null);

  // ── Load charges from API ───────────────────────────────────────────────────
  const loadCharges = useCallback(async () => {
    setLoadingF(true); setApiErr('');
    try {
      const summary = await api.fetchFolioCharges(booking.id);
      setCharges(summary.charges);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: { detail?: string } };
      setApiErr(e?.body?.detail ?? `Could not load folio charges (${e?.status ?? 'network error'}).`);
    } finally { setLoadingF(false); }
  }, [booking.id]);

  useEffect(() => { loadCharges(); }, [loadCharges]);

  const extraTotal = charges.reduce((s, c) => s + parseFloat(c.amount), 0);
  const grandTotal = roomTotal + extraTotal;

  // ── Add charge ──────────────────────────────────────────────────────────────
  const addCharge = async () => {
    const amt = parseFloat(amount);
    if (!desc.trim()) { setAddErr('Description is required.'); return; }
    if (!amt || amt <= 0) { setAddErr('Enter a valid amount.'); return; }
    setAddErr(''); setAdding(true);
    try {
      const nc = await api.addFolioCharge(booking.id, { category: cat, description: desc.trim(), amount: amt });
      setCharges(p => [nc, ...p]);
      setDesc(''); setAmount('');
    } catch (err: unknown) {
      const e = err as { status?: number; body?: { detail?: string; booking_id?: string[]; [k: string]: unknown } };
      const msg =
        e?.body?.detail ??
        e?.body?.booking_id?.[0] ??
        (e?.body ? JSON.stringify(e.body) : null) ??
        `Server error (${e?.status ?? 'unknown'})`;
      setAddErr(msg);
    } finally { setAdding(false); }
  };

  // ── Start editing a charge ──────────────────────────────────────────────────
  const startEdit = (c: api.ApiFolioCharge) => {
    setEditId(c.id);
    setEditCat(c.category as FolioCategory);
    setEditDesc(c.description);
    setEditAmt(String(parseFloat(c.amount)));
  };

  // ── Save edited charge ──────────────────────────────────────────────────────
  const saveEdit = async () => {
    if (!editId) return;
    const amt = parseFloat(editAmt);
    if (!editDesc.trim() || !amt || amt <= 0) return;
    setEditSaving(true);
    try {
      const updated = await api.updateFolioCharge(editId, {
        category: editCat, description: editDesc.trim(), amount: amt,
      });
      setCharges(p => p.map(c => c.id === editId ? updated : c));
      setEditId(null);
    } catch { /* show nothing, just stay in edit mode */ }
    finally { setEditSaving(false); }
  };

  // ── Delete charge ───────────────────────────────────────────────────────────
  const deleteCharge = async (id: number) => {
    try {
      await api.deleteFolioCharge(id);
      setCharges(p => p.filter(c => c.id !== id));
      if (editId === id) setEditId(null);
    } catch { /* silent */ }
  };

  // ── Print folio ─────────────────────────────────────────────────────────────
  const printFolio = () => {
    if (!receiptRef.current) return;
    const win = window.open('', '_blank', 'width=720,height=960');
    if (!win) return;
    win.document.write(`<html><head><title>Folio – ${booking.confirmation_code}</title>
      <style>
        @page{size:A4 portrait;margin:12mm}
        body{font-family:Georgia,serif;padding:24px;color:#1a1a1a;max-width:186mm;margin:0 auto}
        h2{font-size:18px;margin:0 0 2px}.sub{color:#888;font-size:11px;margin-bottom:20px}
        table{width:100%;border-collapse:collapse;font-size:12px}
        th{text-align:left;padding:6px 8px;background:#f9fafb;border-bottom:2px solid #e5e7eb;font-size:10px;text-transform:uppercase;letter-spacing:1px}
        td{padding:6px 8px;border-bottom:1px solid #f3f4f6}
        .total-row td{font-weight:bold;font-size:14px;border-top:2px solid #111}
        .badge{display:inline-block;padding:2px 8px;border-radius:20px;font-size:9px;font-weight:bold;background:#f3f4f6;color:#374151}
        @media print{body{padding:0}}
      </style></head><body>${receiptRef.current.innerHTML}</body></html>`);
    win.document.close(); win.focus(); setTimeout(() => win.print(), 400);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

      {/* ── Add charge form (Left) ── */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Header with category badge buttons */}
        <div className="bg-gray-800 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2.5 flex items-center gap-1.5">
            <FaPlus className="text-gray-500" /> Select Charge Type
          </p>
          <div className="flex flex-wrap gap-1.5">
            {FOLIO_CATS.map(fc => (
              <button key={fc.value} onClick={() => setCat(fc.value)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border-2
                  ${cat === fc.value
                    ? `${fc.color} border-white/40 shadow-sm scale-105`
                    : 'bg-gray-700 text-gray-400 border-transparent hover:bg-gray-600 hover:text-gray-200'
                  }`}>
                {fc.label}
              </button>
            ))}
          </div>
        </div>
        {/* Amount + Description row */}
        <div className="p-4 space-y-2">
          {/* Quick Charge Presets */}
          <div className="flex flex-wrap gap-1.5 pb-2 border-b border-gray-100">
            {[
              { cat: 'dining',    desc: 'Breakfast',       amt: '15' },
              { cat: 'transport', desc: 'Airport Pickup',  amt: '25' },
              { cat: 'laundry',   desc: 'Laundry Service', amt: '12' },
              { cat: 'minibar',   desc: 'Mini Bar',        amt: '18' },
              { cat: 'room',      desc: 'Late Check-Out',  amt: '35' },
            ].map(q => (
              <button key={q.desc} type="button"
                onClick={() => { setCat(q.cat as FolioCategory); setDesc(q.desc); setAmount(q.amt); }}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-gray-50 border border-gray-200 text-gray-600 hover:border-accent hover:text-accent transition-colors">
                + {q.desc} (${q.amt})
              </button>
            ))}
          </div>
          <div className="flex gap-2 items-end">
            <div className="w-28 shrink-0">
              <label className="block text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Amount ($)</label>
              <input type="number" min="0" step="0.01" value={amount}
                onChange={e => setAmount(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addCharge(); }}
                placeholder="0.00"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div className="flex-1">
              <label className="block text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Description</label>
              <input value={desc} onChange={e => setDesc(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addCharge(); }}
                placeholder="e.g. 3 shirts ironed, massage session…"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
            </div>
            <button onClick={addCharge} disabled={adding}
              className="shrink-0 px-4 py-2 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-tertiary uppercase tracking-[2px] rounded-xl transition-colors flex items-center gap-1.5">
              {adding ? <FaSync className="animate-spin text-[10px]" /> : <FaPlus className="text-[10px]" />}
              {adding ? 'Saving…' : 'Add'}
            </button>
          </div>
          {addErr && (
            <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">{addErr}</p>
          )}
        </div>
      </div>

      {/* ── Folio lines (Right) ── */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Guest Account</p>
            {loadingF && <FaSync className="text-gray-300 text-[10px] animate-spin" />}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => {
              const rows = [
                ['Category', 'Description', 'Amount ($)'],
                ['Room', `${booking.room_name} x ${booking.nights}N`, roomTotal.toFixed(2)],
                ...charges.map(c => [CAT_LABEL[c.category as FolioCategory] ?? c.category, c.description, parseFloat(c.amount).toFixed(2)]),
                ['', 'Grand Total', grandTotal.toFixed(2)],
              ];
              const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
              const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
              const a = document.createElement('a'); a.href = url; a.download = `folio_${booking.confirmation_code}.csv`; a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
              className="flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[1.5px] text-emerald-600 hover:bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg transition-colors">
              <FaDownload className="text-[9px]" /> CSV
            </button>
            <button onClick={printFolio}
              className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-500 hover:text-accent border border-gray-200 hover:border-accent px-2.5 py-1.5 rounded-lg transition-colors">
              <FaPrint className="text-[9px]" /> Print A4
            </button>
          </div>
        </div>

        {/* Printable area */}
        <div ref={receiptRef} className="px-4 py-3">
          {/* Print-only header */}
          <div className="hidden">
            <h2>Addis Bright Hotel</h2>
            <p className="sub">Guest Account Folio · {booking.confirmation_code}</p>
            <p className="sub">{booking.guest_name} · {booking.room_name} · {booking.check_in} → {booking.check_out}</p>
            <table>
              <thead><tr><th>Category</th><th>Description</th><th>Date</th><th style={{textAlign:'right'}}>Amount</th></tr></thead>
              <tbody>
                <tr><td><span className="badge">Room</span></td><td>{booking.room_name} × {booking.nights} night{booking.nights!==1?'s':''}</td><td>{booking.check_in}</td><td style={{textAlign:'right'}}>${roomTotal.toFixed(2)}</td></tr>
                {charges.map(c => (
                  <tr key={c.id}><td><span className="badge">{CAT_LABEL[c.category as FolioCategory] ?? c.category}</span></td><td>{c.description}</td><td>{new Date(c.charged_at).toLocaleDateString('en-GB')}</td><td style={{textAlign:'right'}}>${parseFloat(c.amount).toFixed(2)}</td></tr>
                ))}
                <tr className="total-row"><td colSpan={3}>Grand Total</td><td style={{textAlign:'right'}}>${grandTotal.toFixed(2)}</td></tr>
              </tbody>
            </table>
          </div>

          {/* UI: room charge row */}
          <div className="flex items-center justify-between py-2.5 border-b border-gray-50 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Room</span>
              <span className="text-gray-700">{booking.room_name} × {booking.nights} night{booking.nights !== 1 ? 's' : ''}</span>
            </div>
            <span className="font-semibold text-gray-800">${roomTotal.toFixed(2)}</span>
          </div>

          {apiErr && <p className="text-center py-3 text-xs text-red-400">{apiErr}</p>}

          {/* UI: extra charge lines */}
          {!loadingF && charges.length === 0 && !apiErr && (
            <p className="text-center py-6 text-xs text-gray-300 font-tertiary uppercase tracking-[2px]">No extra charges yet</p>
          )}

          {charges.map(c => {
            const isEditing = editId === c.id;
            const catColor  = CAT_COLOR[c.category as FolioCategory] ?? 'bg-gray-100 text-gray-600';
            const catLabel  = CAT_LABEL[c.category as FolioCategory] ?? c.category;

            if (isEditing) return (
              <div key={c.id} className="py-2.5 border-b border-gray-50 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <select value={editCat} onChange={e => setEditCat(e.target.value as FolioCategory)}
                    className="border border-accent/40 rounded-lg px-2 py-1.5 text-xs focus:outline-none bg-white">
                    {FOLIO_CATS.map(fc => <option key={fc.value} value={fc.value}>{fc.label}</option>)}
                  </select>
                  <input type="number" min="0" step="0.01" value={editAmt}
                    onChange={e => setEditAmt(e.target.value)}
                    className="border border-accent/40 rounded-lg px-2 py-1.5 text-xs focus:outline-none text-right" />
                </div>
                <div className="flex gap-2">
                  <input value={editDesc} onChange={e => setEditDesc(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditId(null); }}
                    className="flex-1 border border-accent/40 rounded-lg px-2 py-1.5 text-xs focus:outline-none" />
                  <button onClick={saveEdit} disabled={editSaving}
                    className="px-3 py-1.5 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1">
                    {editSaving ? <FaSync className="animate-spin text-[9px]" /> : <FaCheck className="text-[9px]" />} Save
                  </button>
                  <button onClick={() => setEditId(null)}
                    className="px-3 py-1.5 border border-gray-200 text-gray-400 text-[10px] font-bold rounded-lg hover:bg-gray-50 transition-colors">
                    Cancel
                  </button>
                </div>
              </div>
            );

            return (
              <div key={c.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 text-sm group">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${catColor}`}>{catLabel}</span>
                  <span className="text-gray-700 truncate">{c.description}</span>
                  <span className="text-[10px] text-gray-300 shrink-0 hidden sm:inline">
                    {new Date(c.charged_at).toLocaleDateString('en-GB')}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-gray-800">${parseFloat(c.amount).toFixed(2)}</span>
                  {/* Edit + Delete — visible on hover */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <button onClick={() => startEdit(c)} title="Edit"
                      className="w-6 h-6 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-500 flex items-center justify-center transition-colors">
                      <FaEdit className="text-[9px]" />
                    </button>
                    <button onClick={() => deleteCharge(c.id)} title="Delete"
                      className="w-6 h-6 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 flex items-center justify-center transition-colors">
                      <FaTimes className="text-[9px]" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Totals */}
          <div className="mt-2 pt-2 space-y-1 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Room charges</span><span>${roomTotal.toFixed(2)}</span>
            </div>
            {extraTotal > 0 && (
              <div className="flex justify-between text-gray-500">
                <span>Extra charges ({charges.length} item{charges.length !== 1 ? 's' : ''})</span>
                <span>${extraTotal.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base border-t-2 border-gray-200 pt-2 mt-1">
              <span>Grand Total</span>
              <span className="text-accent">${grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Category breakdown ── */}
      {charges.length > 0 && (
        <div className="lg:col-span-12 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Charges by Category</p>
          <div className="space-y-1.5">
            {FOLIO_CATS.filter(fc => charges.some(c => c.category === fc.value)).map(fc => {
              const cTotal = charges.filter(c => c.category === fc.value).reduce((s, c) => s + parseFloat(c.amount), 0);
              const pct    = grandTotal > 0 ? (cTotal / grandTotal) * 100 : 0;
              return (
                <div key={fc.value}>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${fc.color}`}>{fc.label}</span>
                    <span className="text-gray-600 font-semibold">${cTotal.toFixed(2)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Booking Detail Drawer ────────────────────────────────────────────────────
function BookingDrawer({ bookingId, initialTab = 'overview', onClose, onRefresh }: {
  bookingId: number; initialTab?: 'overview'|'room'|'guest'|'payment'|'folio'; onClose: () => void; onRefresh: () => void;
}) {
  const { rooms } = useRoomContext();
  const [booking,        setBooking]        = useState<B | null>(null);
  const [loading,        setLoading]        = useState(true);
  const [showReceipt,    setShowReceipt]    = useState(false);
  const [showEditCharges,setShowEditCharges]= useState(false);
  const [confirmDelete,  setConfirmDelete]  = useState(false);
  const [saving,         setSaving]         = useState(false);
  const [activeTab,      setActiveTab]      = useState<'overview'|'room'|'guest'|'payment'|'folio'>(initialTab);
  const [guestHistory,   setGuestHistory]   = useState<B[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoaded,  setHistoryLoaded]  = useState(false);

  // ── Quick-action modal (check-in / check-out) inside the drawer ──────────
  const [qaMode,    setQaMode]    = useState<QAMode>('checkin');
  const [showQA,    setShowQA]    = useState(false);
  const openDrawerQA = (mode: QAMode) => { setQaMode(mode); setShowQA(true); };
  const closeDrawerQA = () => setShowQA(false);
  const doneDrawerQA  = () => {
    if (!booking) return;
    // Reload booking so badges + next-states update
    api.fetchAdminBooking(booking.id).then(b => setBooking(b)).catch(() => {});
    onRefresh();
  };

  useEffect(() => {
    setLoading(true);
    api.fetchAdminBooking(bookingId)
      .then(b => { setBooking(b); setLoading(false); })
      .catch(() => setLoading(false));
  }, [bookingId]);

  const patchStatus = async (newStatus: BookingStatus) => {
    if (!booking) return;
    setSaving(true);
    try { const u = await api.updateBookingStatus(booking.id, { status: newStatus }); setBooking(u); onRefresh(); }
    finally { setSaving(false); }
  };

  const patchPayment = async (newPay: PaymentStatus) => {
    if (!booking) return;
    setSaving(true);
    try { const u = await api.updateBookingStatus(booking.id, { payment_status: newPay }); setBooking(u); onRefresh(); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!booking) return;
    setSaving(true);
    try { await api.deleteBooking(booking.id); onRefresh(); onClose(); }
    finally { setSaving(false); }
  };

  useEffect(() => {
    if (activeTab !== 'guest' || historyLoaded || !booking) return;
    setHistoryLoading(true);
    const gId = booking.guest;
    const email = booking.guest_email;
    (gId
      ? api.fetchGuestBookingHistory(gId, email)
      : api.fetchAdminBookings({ guest_email: email, page_size: 20 }).then(r => r.results ?? (r as unknown as B[]))
    )
      .then(list => { setGuestHistory(list.filter(h => h.id !== booking.id)); setHistoryLoaded(true); })
      .catch(() => setHistoryLoaded(true))
      .finally(() => setHistoryLoading(false));
  }, [activeTab, historyLoaded, booking]);

  const Spinner = (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-2xl bg-white shadow-2xl flex items-center justify-center">
        <div className="text-center space-y-3">
          <FaSync className="text-4xl text-gray-300 mx-auto animate-spin" />
          <p className="text-gray-400 text-sm">Loading booking details…</p>
        </div>
      </div>
    </>
  );

  if (loading) return Spinner;
  if (!booking) return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-2xl bg-white shadow-2xl flex items-center justify-center">
        <div className="text-center p-8">
          <p className="text-red-400 font-semibold">Booking not found</p>
          <button onClick={onClose} className="text-xs text-gray-400 underline mt-2">Close</button>
        </div>
      </div>
    </>
  );

  const status     = booking.status as BookingStatus;
  const payStatus  = booking.payment_status as PaymentStatus;
  const sm         = STATUS_META[status];
  const pm         = PAY_META[payStatus];
  const nextStates = VALID_NEXT[status];
  const roomDetail: Room | undefined = rooms.find(r => r.id === booking.room);
  const checkInDate  = new Date(booking.check_in  + 'T00:00:00');
  const checkOutDate = new Date(booking.check_out + 'T00:00:00');
  const bookedOn     = new Date(booking.created_at);
  const daysUntilCI  = Math.ceil((checkInDate.getTime() - Date.now()) / 86400000);
  const subtotal     = parseFloat(booking.price_per_night) * booking.nights;
  const tax          = parseFloat(booking.total_price) - subtotal;

  const TABS = [
    { id: 'overview' as const, label: 'Overview', icon: <FaClipboardList /> },
    { id: 'room'     as const, label: 'Room',     icon: <FaBed /> },
    { id: 'guest'    as const, label: 'Guest',    icon: <FaUser /> },
    { id: 'payment'  as const, label: 'Payment',  icon: <FaTag /> },
    { id: 'folio'    as const, label: 'Folio',    icon: <FaReceipt /> },
  ];

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
        <div className="relative z-50 w-full max-w-5xl min-h-[680px] max-h-[94vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>

        {/* ── Hero strip (light) ── */}
        <div className={`shrink-0 px-6 pt-5 pb-4 border-b border-gray-100 ${sm.bg}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-1.5 mb-2">
                <StatusBadge status={status} />
                <PayBadge status={payStatus} />
              </div>
              <p className="font-primary text-2xl text-gray-900 truncate">{booking.room_name}</p>
              <p className={`text-xs font-mono mt-0.5 ${sm.text}`}>{booking.confirmation_code}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0 mt-1">
              {(status === 'checked-in' || status === 'confirmed') && (
                <button onClick={() => { setActiveTab('folio'); }} title="Add Charge to Folio"
                  className="flex items-center gap-1.5 text-[10px] font-bold px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white border border-white shadow-sm text-accent transition-colors">
                  <FaPlus className="text-[9px]" /> Add Charge
                </button>
              )}
              <button
                onClick={() => {
                  const win = window.open('', '_blank', 'width=800,height=900');
                  if (!win) return;
                  win.document.write(`<!DOCTYPE html><html><head><title>Registration Card - ${booking.confirmation_code}</title>
                    <style>
                      body { font-family: Arial, sans-serif; padding: 28px; color: #1e293b; max-width: 720px; margin: 0 auto; }
                      .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #c9a050; padding-bottom: 14px; margin-bottom: 18px; }
                      .brand { font-size: 20px; font-weight: 800; color: #1a2744; letter-spacing: 1px; }
                      .sub { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 2px; margin-top: 2px; }
                      .code { font-family: monospace; font-size: 14px; font-weight: 700; color: #9a7121; background: #fef3c7; padding: 6px 10px; border-radius: 6px; }
                      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
                      .box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
                      .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; margin-bottom: 4px; font-weight: 700; }
                      .val { font-size: 13px; font-weight: 600; color: #0f172a; }
                      .notes { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 22px; background: #f8fafc; font-size: 12px; line-height: 1.5; }
                      .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 38px; }
                      .sig { border-top: 1px solid #475569; padding-top: 6px; font-size: 11px; color: #475569; }
                    </style></head><body>
                    <div class="hdr">
                      <div><div class="brand">BLOOM ADDIS HOTEL</div><div class="sub">Guest Registration Card</div></div>
                      <div class="code">${booking.confirmation_code}</div>
                    </div>
                    <div class="grid">
                      <div class="box"><div class="lbl">Guest Name</div><div class="val">${booking.guest_name}</div></div>
                      <div class="box"><div class="lbl">Email / Phone</div><div class="val">${booking.guest_email || '—'} · ${booking.guest_phone || '—'}</div></div>
                      <div class="box"><div class="lbl">Room &amp; Unit</div><div class="val">${booking.room_name || `Room #${booking.room}`}${booking.assigned_unit_number ? ` · Unit ${booking.assigned_unit_number}` : ''}</div></div>
                      <div class="box"><div class="lbl">Stay Dates</div><div class="val">${booking.check_in} → ${booking.check_out} (${booking.nights} nights)</div></div>
                      <div class="box"><div class="lbl">Guests</div><div class="val">${booking.adults} Adults${booking.kids ? ` + ${booking.kids} Children` : ''}</div></div>
                      <div class="box"><div class="lbl">Total &amp; Payment</div><div class="val">$${parseFloat(booking.total_price).toFixed(2)} · ${booking.payment_status.toUpperCase()} (${booking.status.toUpperCase()})</div></div>
                    </div>
                    ${booking.special_requests ? `<div class="notes"><div class="lbl">Registration Details &amp; Notes</div>${booking.special_requests}</div>` : ''}
                    <div class="sigs">
                      <div class="sig">Guest Signature &amp; Date</div>
                      <div class="sig">Front Desk Officer</div>
                    </div>
                    </body></html>`);
                  win.document.close();
                  win.focus();
                  setTimeout(() => win.print(), 350);
                }}
                title="Print Guest Registration Card"
                className="flex items-center gap-1.5 text-[11px] font-bold bg-gray-800 hover:bg-gray-900 text-white px-2.5 py-1.5 rounded-lg transition-colors shadow-sm"
              >
                <FaPrint className="text-[9px]" /> Reg. Card
              </button>
              <button onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-gray-500 transition-colors shadow-sm border border-gray-200">
                <FaTimes className="text-sm" />
              </button>
            </div>
          </div>
          {/* Quick stats row */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[
              { lbl: 'Duration',  val: `${booking.nights}N` },
              { lbl: 'Guests',    val: `${booking.adults + booking.kids}` },
              { lbl: 'Total',     val: `$${parseFloat(booking.total_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
            ].map(({ lbl, val }) => (
              <div key={lbl} className="bg-white/70 rounded-xl px-3 py-2 border border-white shadow-sm">
                <p className={`text-[9px] font-bold uppercase tracking-widest mb-0.5 ${sm.text}`}>{lbl}</p>
                <p className="font-bold text-gray-800 text-sm">{val}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Tab nav ── */}
        <div className="flex border-b border-gray-100 shrink-0 bg-white">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-[11px] font-bold uppercase tracking-wider transition-colors border-b-2 -mb-px
                ${activeTab === t.id ? 'border-accent text-accent' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
              {t.icon}{t.label}
            </button>
          ))}
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50/60">

          {/* ══ OVERVIEW ══ */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left column: Timeline, Guest & Room, Special Requests */}
              <div className="lg:col-span-7 space-y-4">
                {/* Stay timeline */}
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                    <FaCalendarAlt className="text-gray-300" /> Stay Timeline
                  </p>
                  <div className="flex items-stretch rounded-xl overflow-hidden border border-gray-100">
                    <div className="flex-1 bg-green-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-green-600 mb-1">Check-In</p>
                      <p className="font-bold text-gray-800 text-sm">{checkInDate.toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short' })}</p>
                      <p className="text-[10px] text-gray-400">{checkInDate.getFullYear()}</p>
                      {daysUntilCI > 0 && <span className="mt-1.5 inline-block text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">in {daysUntilCI}d</span>}
                      {daysUntilCI <= 0 && daysUntilCI > -booking.nights && <span className="mt-1.5 inline-block text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">In-house</span>}
                    </div>
                    <div className="flex flex-col items-center justify-center bg-gray-800 text-white px-4">
                      <FaMoon className="text-[10px] mb-0.5" />
                      <p className="font-bold text-lg leading-none">{booking.nights}</p>
                      <p className="text-[9px] text-gray-300 mt-0.5">night{booking.nights !== 1 ? 's' : ''}</p>
                    </div>
                    <div className="flex-1 bg-gray-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">Check-Out</p>
                      <p className="font-bold text-gray-800 text-sm">{checkOutDate.toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short' })}</p>
                      <p className="text-[10px] text-gray-400">{checkOutDate.getFullYear()}</p>
                    </div>
                  </div>
                </div>

                {/* Quick-nav cards */}
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setActiveTab('guest')} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-left hover:border-accent/30 hover:shadow-md transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-bold uppercase text-gray-400">Guest</p>
                      <FaChevronRight className="text-gray-200 group-hover:text-accent text-xs transition-colors" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {booking.guest_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800 text-sm truncate">{booking.guest_name}</p>
                        <p className="text-[10px] text-gray-400 truncate">{booking.guest_email || '—'}</p>
                      </div>
                    </div>
                  </button>
                  <button onClick={() => setActiveTab('room')} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-left hover:border-accent/30 hover:shadow-md transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-bold uppercase text-gray-400">Room</p>
                      <FaChevronRight className="text-gray-200 group-hover:text-accent text-xs transition-colors" />
                    </div>
                    <p className="font-semibold text-gray-800 text-sm">{booking.room_name}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      ID #{booking.room}{booking.assigned_unit_number ? ` · Unit ${booking.assigned_unit_number}` : ''}
                    </p>
                    {roomDetail && (
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-400">
                        <span className="flex items-center gap-0.5"><FaRulerCombined />{roomDetail.size}m²</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5"><FaUsers />max {roomDetail.maxPerson}</span>
                      </div>
                    )}
                  </button>
                </div>

                {booking.special_requests && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase text-amber-700 mb-2 flex items-center gap-1.5"><FaConciergeBell /> Registration Details &amp; Notes</p>
                    <div className="flex flex-wrap gap-1.5">
                      {booking.special_requests.split(' · ').map((part, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-amber-200/80 text-xs font-medium text-amber-900">
                          {part}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column: Account & Folio Quick Summary + Booking Record */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1.5">
                      <FaReceipt className="text-accent" /> Guest Folio &amp; Account
                    </p>
                    <button onClick={() => setActiveTab('folio')}
                      className="text-[10px] font-bold text-accent hover:underline">
                      Open Full Folio →
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Room ({booking.nights}N × ${parseFloat(booking.price_per_night).toFixed(2)})</span>
                      <span className="font-semibold text-gray-800">${parseFloat(booking.total_price).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Extra Folio Charges</span>
                      <span className="font-semibold text-amber-600">${parseFloat(booking.folio_charges || '0').toFixed(2)}</span>
                    </div>
                    <div className="border-t border-gray-100 pt-2 flex justify-between text-sm">
                      <span className="font-bold text-gray-800">Grand Total</span>
                      <span className="font-bold text-emerald-600">
                        ${(parseFloat(booking.total_price) + parseFloat(booking.folio_charges || '0')).toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button onClick={() => setActiveTab('folio')}
                      className="py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-bold transition-colors">
                      + Add Folio Charge
                    </button>
                    <button onClick={() => setActiveTab('payment')}
                      className="py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-bold transition-colors">
                      Payment &amp; Receipt
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                  <p className="text-[10px] font-bold uppercase text-gray-400 mb-3 flex items-center gap-1.5"><FaIdCard className="text-gray-300" /> Booking Record</p>
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    {[
                      { label: 'Confirmation Code', val: booking.confirmation_code },
                      { label: 'Booking ID',        val: `#${booking.id}` },
                      { label: 'Booked On',         val: bookedOn.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) },
                      { label: 'Last Updated',      val: new Date(booking.updated_at).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) },
                    ].map(({ label, val }) => (
                      <div key={label}>
                        <p className="text-[10px] text-gray-400 font-medium">{label}</p>
                        <p className="font-semibold text-gray-700 text-xs mt-0.5 font-mono break-all">{val}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══ ROOM ══ */}
          {activeTab === 'room' && (<>
            {(booking.room_image || roomDetail?.imageLg) && (
              <div className="rounded-2xl overflow-hidden border border-gray-100 shadow-sm" style={{ height: 160 }}>
                <img src={booking.room_image || roomDetail?.imageLg} alt={booking.room_name} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Room Specifications</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: <FaBed />,          label: 'Room Name',     val: booking.room_name },
                  { icon: <FaTag />,           label: 'Room ID',       val: `#${booking.room}` },
                  { icon: <FaRulerCombined />, label: 'Size',          val: roomDetail ? `${roomDetail.size} m²` : '—' },
                  { icon: <FaUsers />,         label: 'Max Capacity',  val: roomDetail ? `${roomDetail.maxPerson} guests` : '—' },
                  { icon: <FaTag />,           label: 'Rate / Night',  val: `$${booking.price_per_night}` },
                  { icon: <FaConciergeBell />, label: 'Avail. Status', val: roomDetail ? (roomDetail.isAvailable ? '✓ Available' : '✗ Occupied') : '—' },
                ].map(({ icon, label, val }) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3 flex items-start gap-2">
                    <span className="text-gray-300 text-xs mt-0.5 shrink-0">{icon}</span>
                    <div><p className="text-[10px] text-gray-400 font-medium">{label}</p><p className="font-semibold text-gray-800 text-xs mt-0.5">{val}</p></div>
                  </div>
                ))}
              </div>
            </div>
            {roomDetail?.description && (
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-[10px] font-bold uppercase text-gray-400 mb-2">Description</p>
                <p className="text-sm text-gray-600 leading-relaxed">{roomDetail.description}</p>
              </div>
            )}
            {roomDetail?.facilities && roomDetail.facilities.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Facilities</p>
                <div className="flex flex-wrap gap-2">
                  {roomDetail.facilities.map(f => (
                    <span key={f.name} className="inline-flex items-center gap-1 text-xs font-medium bg-gray-50 border border-gray-200 text-gray-700 px-3 py-1.5 rounded-full">
                      <FaConciergeBell className="text-[9px] text-gray-300" />{f.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>)}

          {/* ══ GUEST ══ */}
          {activeTab === 'guest' && (<>
            <div className="bg-gradient-to-br from-accent to-accent-hover rounded-2xl p-5 text-white">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-3xl shrink-0">
                  {booking.guest_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-xl truncate">{booking.guest_name}</p>
                  <p className="text-white/70 text-sm mt-0.5">Hotel Guest</p>
                  {booking.guest
                    ? <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full"><FaCheckCircle className="text-green-300" /> Registered #{booking.guest}</span>
                    : <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-bold bg-white/10 text-white/60 px-2 py-0.5 rounded-full">Walk-in / No Account</span>
                  }
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Contact Information</p>
              <div className="space-y-2.5">
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                  <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 shrink-0"><FaEnvelope /></div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-gray-400 font-medium">Email</p>
                    {booking.guest_email
                      ? <a href={`mailto:${booking.guest_email}`} className="font-semibold text-sm text-gray-800 hover:text-blue-600 transition-colors truncate block">{booking.guest_email}</a>
                      : <p className="text-gray-400 text-sm italic">Not provided</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                  <div className="w-9 h-9 rounded-full bg-green-50 flex items-center justify-center text-green-500 shrink-0"><FaPhoneAlt /></div>
                  <div>
                    <p className="text-[10px] text-gray-400 font-medium">Phone</p>
                    {booking.guest_phone
                      ? <a href={`tel:${booking.guest_phone}`} className="font-semibold text-sm text-gray-800 hover:text-green-600 transition-colors">{booking.guest_phone}</a>
                      : <p className="text-gray-400 text-sm italic">Not provided</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Stay Preferences</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Adults',   val: booking.adults,                sub: 'person', accent: false },
                  { label: 'Children', val: booking.kids,                  sub: 'child',  accent: false },
                  { label: 'Total',    val: booking.adults + booking.kids, sub: 'guest',  accent: true  },
                ].map(({ label, val, sub, accent }) => (
                  <div key={label} className={`rounded-xl p-3 text-center ${accent ? 'bg-accent text-white' : 'bg-gray-50'}`}>
                    <p className={`text-[10px] font-medium mb-1 ${accent ? 'text-white/70' : 'text-gray-400'}`}>{label}</p>
                    <p className={`font-bold text-2xl ${accent ? '' : 'text-gray-800'}`}>{val}</p>
                    <p className={`text-[10px] ${accent ? 'text-white/70' : 'text-gray-400'}`}>{sub}{val !== 1 ? (sub === 'child' ? 'ren' : 's') : ''}</p>
                  </div>
                ))}
              </div>
            </div>

            {booking.special_requests && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                <p className="text-[10px] font-bold uppercase text-amber-600 mb-2 flex items-center gap-1.5"><FaConciergeBell /> Special Requests</p>
                <p className="text-sm text-amber-900 italic">"{booking.special_requests}"</p>
              </div>
            )}

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 flex items-center gap-1.5">
                  <FaHistory className="text-gray-300" /> Booking History
                </p>
                {historyLoading && <FaSync className="text-gray-300 text-xs animate-spin" />}
              </div>
              {historyLoading && (
                <div className="text-center py-4"><FaSync className="animate-spin text-gray-300 mx-auto mb-2" /><p className="text-xs text-gray-400">Loading…</p></div>
              )}
              {!historyLoading && historyLoaded && guestHistory.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-3 italic">No other bookings found for this guest.</p>
              )}
              {!historyLoading && guestHistory.length > 0 && (
                <div className="space-y-2">
                  {guestHistory.slice(0, 8).map(h => {
                    const hs = h.status as BookingStatus;
                    const hm = STATUS_META[hs];
                    return (
                      <div key={h.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 text-sm">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${hm.dot}`} />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 text-xs truncate">{h.room_name}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{h.check_in} → {h.check_out} · {h.nights}N</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-gray-800 text-xs">${parseFloat(h.total_price).toLocaleString()}</p>
                          <span className={`text-[10px] font-bold ${hm.text}`}>{hm.label}</span>
                        </div>
                      </div>
                    );
                  })}
                  {guestHistory.length > 8 && (
                    <p className="text-[10px] text-center text-gray-400 pt-1">+{guestHistory.length - 8} more bookings</p>
                  )}
                </div>
              )}
              {!historyLoading && historyLoaded && (
                <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-3 gap-2">
                  {[
                    { label: 'Total Stays',   val: guestHistory.length + 1 },
                    { label: 'Completed',     val: guestHistory.filter(h => h.status === 'checked-out').length + (booking.status === 'checked-out' ? 1 : 0) },
                    { label: 'Lifetime $',    val: `$${(guestHistory.reduce((a, h) => a + parseFloat(h.total_price), 0) + parseFloat(booking.total_price)).toFixed(0)}` },
                  ].map(({ label, val }) => (
                    <div key={label} className="text-center bg-gray-50 rounded-xl py-2">
                      <p className="font-bold text-gray-800 text-sm">{val}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>)}

          {/* ══ PAYMENT ══ */}
          {activeTab === 'payment' && (<>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="bg-gray-800 px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-bold">Invoice</p>
                  <p className="text-gray-400 text-xs font-mono mt-0.5">{booking.confirmation_code}</p>
                </div>
                <PayBadge status={payStatus} />
              </div>
              <div className="p-5 space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-500"><span>{booking.room_name}</span><span>${booking.price_per_night}/night</span></div>
                <div className="flex justify-between text-gray-500"><span>× {booking.nights} night{booking.nights !== 1 ? 's' : ''}</span><span>${subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between text-gray-500 border-t border-dashed border-gray-200 pt-2.5"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between text-gray-500"><span>Tax &amp; Fees (15%)</span><span>${tax.toFixed(2)}</span></div>
                <div className="flex justify-between font-bold text-base border-t-2 border-gray-200 pt-3">
                  <span>Total</span>
                  <span className="text-green-700 text-lg">${parseFloat(booking.total_price).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Payment Method</p>
              <div className={`flex items-center gap-3 p-3.5 rounded-xl border-2 ${pm.bg} ${pm.border}`}>
                <div className={`w-11 h-11 rounded-full flex items-center justify-center ${pm.bg}`}>
                  {payStatus === 'paid' ? <FaCreditCard className={`text-lg ${pm.text}`} />
                    : payStatus === 'credit' ? <FaReceipt className={`text-lg ${pm.text}`} />
                    : payStatus === 'refunded' ? <FaSync className={`text-lg ${pm.text}`} />
                    : <FaMoneyBillWave className={`text-lg ${pm.text}`} />}
                </div>
                <div>
                  <p className={`font-bold ${pm.text}`}>{pm.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {payStatus === 'paid' ? 'Payment successfully collected'
                      : payStatus === 'credit' ? 'Posted to Company Credit Bill (City Ledger — pay later)'
                      : payStatus === 'refunded' ? 'Full refund issued'
                      : 'Guest will pay at check-in'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-2.5">
              <p className="text-[10px] font-bold uppercase text-gray-400">Payment Actions</p>
              <button onClick={() => setShowEditCharges(true)}
                className="w-full flex items-center justify-center gap-2 border-2 border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-700 font-bold text-sm rounded-xl py-2.5 transition-colors">
                <FaEdit /> Edit Room Charges &amp; Rate
              </button>
              {payStatus !== 'paid' && payStatus !== 'refunded' && (
                <button onClick={() => setShowReceipt(true)} disabled={saving}
                  className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl py-3 transition-colors">
                  <FaReceipt /> {payStatus === 'credit' ? 'Mark Paid (Company Settled)' : 'Generate Cash Receipt & Mark Paid'}
                </button>
              )}
              {payStatus === 'unpaid' && (
                <button onClick={() => patchPayment('credit')} disabled={saving}
                  className="w-full flex items-center justify-center gap-2 border-2 border-purple-300 bg-purple-50 hover:bg-purple-100 disabled:opacity-50 text-purple-700 font-bold text-sm rounded-xl py-2.5 transition-colors">
                  <FaReceipt /> Post to Credit Bill (Company Pay Later)
                </button>
              )}
              {payStatus === 'paid' && (
                <button onClick={() => patchPayment('refunded')} disabled={saving}
                  className="w-full flex items-center justify-center gap-2 border-2 border-sky-300 bg-sky-50 hover:bg-sky-100 disabled:opacity-50 text-sky-700 font-bold text-sm rounded-xl py-3 transition-colors">
                  <FaCreditCard /> Issue Refund
                </button>
              )}
              {payStatus === 'refunded' && <p className="text-center text-sm text-gray-400 py-2 italic">Refund already issued.</p>}
            </div>
          </>)}

          {/* ══ STATUS ACTIONS (Overview only) ══ */}
          {activeTab === 'overview' && (
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
            <p className="text-[10px] font-bold uppercase text-gray-400">Booking Actions</p>
            {nextStates.length > 0
              ? <div className="flex gap-2 flex-wrap">
                  {nextStates.map(s => {
                    const m = STATUS_META[s];
                    // Check-in and checkout transitions open the full guided modal
                    if (s === 'checked-in') {
                      return (
                        <button key={s} onClick={() => openDrawerQA('checkin')} disabled={saving}
                          className="flex items-center gap-2 text-sm font-bold px-5 py-3 rounded-xl border-2 transition-all hover:shadow-md disabled:opacity-50 bg-green-50 text-green-700 border-green-300 hover:bg-green-100">
                          <FaSignInAlt /> Check In Guest
                        </button>
                      );
                    }
                    if (s === 'checked-out') {
                      return (
                        <button key={s} onClick={() => openDrawerQA('checkout')} disabled={saving}
                          className="flex items-center gap-2 text-sm font-bold px-5 py-3 rounded-xl border-2 transition-all hover:shadow-md disabled:opacity-50 bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100">
                          <FaSignOutAlt /> Check Out Guest
                        </button>
                      );
                    }
                    // All other transitions (confirm, cancel) use direct patch
                    return (
                      <button key={s} onClick={() => patchStatus(s)} disabled={saving}
                        className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl border-2 transition-all hover:shadow-sm disabled:opacity-50 ${m.bg} ${m.text} ${m.border}`}>
                        {m.icon} Move to {m.label}
                      </button>
                    );
                  })}
                </div>
              : <p className="text-xs text-gray-400 italic">No further transitions available.</p>
            }
            <div className="pt-3 border-t border-gray-100">
              {!confirmDelete
                ? <button onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-600 font-semibold transition-colors">
                    <FaTrash className="text-[10px]" /> Delete This Booking
                  </button>
                : <div className="bg-red-50 rounded-xl p-3 border border-red-200">
                    <p className="text-xs text-red-700 mb-3 font-medium">Permanently delete <strong>{booking.confirmation_code}</strong>?</p>
                    <div className="flex gap-2">
                      <button onClick={handleDelete} disabled={saving}
                        className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-bold py-2.5 rounded-xl transition-colors">
                        {saving ? 'Deleting…' : 'Yes, Delete'}
                      </button>
                      <button onClick={() => setConfirmDelete(false)}
                        className="flex-1 border-2 border-gray-200 text-xs font-bold py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
              }
            </div>
          </div>
          )}

          {/* ══ FOLIO ══ */}
          {activeTab === 'folio' && (
            <FolioPanel booking={booking} />
          )}

        </div>{/* /scroll */}

        {/* ── Sticky footer bar ── */}
        <div className="shrink-0 border-t border-gray-100 bg-white px-5 py-3 flex items-center justify-between gap-3">
          {/* Left: quick-action buttons for current status */}
          <div className="flex gap-2">
            {status === 'confirmed' && (
              <button onClick={() => openDrawerQA('checkin')} disabled={saving}
                className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-green-500 hover:bg-green-600 text-white transition-colors disabled:opacity-50 shadow-sm">
                <FaSignInAlt className="text-[10px]" /> Check In
              </button>
            )}
            {status === 'checked-in' && (
              <button onClick={() => openDrawerQA('checkout')} disabled={saving}
                className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-white transition-colors disabled:opacity-50 shadow-sm">
                <FaSignOutAlt className="text-[10px]" /> Check Out
              </button>
            )}
            {payStatus !== 'paid' && payStatus !== 'refunded' && status !== 'cancelled' && status !== 'checked-out' && (
              <button onClick={() => setShowReceipt(true)} disabled={saving}
                className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors disabled:opacity-50">
                <FaReceipt className="text-[10px]" /> Mark Paid
              </button>
            )}
          </div>
          {/* Right: close */}
          <button onClick={onClose}
            className="flex items-center gap-1.5 text-xs font-bold px-5 py-2 rounded-xl border-2 border-gray-200 text-gray-500 hover:bg-gray-50 hover:border-gray-300 transition-colors">
            <FaTimes className="text-[10px]" /> Close
          </button>
        </div>

      </div>{/* /drawer */}
      </div>{/* /backdrop */}

      {showReceipt && (
        <CashReceiptModal booking={booking} onClose={() => setShowReceipt(false)} onMarkPaid={() => patchPayment('paid')} />
      )}
      {showEditCharges && (
        <EditChargesModal booking={booking} onClose={() => setShowEditCharges(false)} onUpdated={u => { setBooking(u); onRefresh(); }} />
      )}
      {showQA && (
        <QuickActionModal
          booking={booking}
          mode={qaMode}
          onClose={closeDrawerQA}
          onDone={doneDrawerQA}
        />
      )}
    </>
  );
}

const ALL_NATIONALITIES = [
  'Ethiopian',
  'Afghan', 'Albanian', 'Algerian', 'American', 'Andorran', 'Angolan', 'Argentine', 'Armenian', 'Australian',
  'Austrian', 'Azerbaijani', 'Bahamian', 'Bahraini', 'Bangladeshi', 'Barbadian', 'Belarusian', 'Belgian',
  'Belizean', 'Beninese', 'Bhutanese', 'Bolivian', 'Bosnian', 'Botswanan', 'Brazilian', 'British', 'Bruneian',
  'Bulgarian', 'Burkinabe', 'Burmese', 'Burundian', 'Cambodian', 'Cameroonian', 'Canadian', 'Cape Verdean',
  'Central African', 'Chadian', 'Chilean', 'Chinese', 'Colombian', 'Comoran', 'Congolese', 'Costa Rican',
  'Croatian', 'Cuban', 'Cypriot', 'Czech', 'Danish', 'Djiboutian', 'Dominican', 'Dutch', 'Ecuadorian',
  'Egyptian', 'Emirati', 'Equatorial Guinean', 'Eritrean', 'Estonian', 'Fijian', 'Filipino', 'Finnish',
  'French', 'Gabonese', 'Gambian', 'Georgian', 'German', 'Ghanaian', 'Greek', 'Grenadian', 'Guatemalan',
  'Guinean', 'Guyanese', 'Haitian', 'Honduran', 'Hungarian', 'Icelandic', 'Indian', 'Indonesian', 'Iranian',
  'Iraqi', 'Irish', 'Israeli', 'Italian', 'Ivorian', 'Jamaican', 'Japanese', 'Jordanian', 'Kazakh', 'Kenyan',
  'Kuwaiti', 'Kyrgyz', 'Laotian', 'Latvian', 'Lebanese', 'Liberian', 'Libyan', 'Lithuanian', 'Luxembourgish',
  'Macedonian', 'Malagasy', 'Malawian', 'Malaysian', 'Maldivian', 'Malian', 'Maltese', 'Mauritanian',
  'Mauritian', 'Mexican', 'Moldovan', 'Mongolian', 'Montenegrin', 'Moroccan', 'Mozambican', 'Namibian',
  'Nepalese', 'New Zealander', 'Nicaraguan', 'Nigerian', 'Nigerien', 'North Korean', 'Norwegian', 'Omani',
  'Pakistani', 'Palestinian', 'Panamanian', 'Papua New Guinean', 'Paraguayan', 'Peruvian', 'Polish',
  'Portuguese', 'Qatari', 'Romanian', 'Russian', 'Rwandan', 'Salvadoran', 'Samoan', 'Saudi', 'Senegalese',
  'Serbian', 'Seychellois', 'Sierra Leonean', 'Singaporean', 'Slovak', 'Slovenian', 'Somali', 'South African',
  'South Korean', 'South Sudanese', 'Spanish', 'Sri Lankan', 'Sudanese', 'Surinamese', 'Swazi', 'Swedish',
  'Swiss', 'Syrian', 'Taiwanese', 'Tajik', 'Tanzanian', 'Thai', 'Togolese', 'Tongan', 'Trinidadian',
  'Tunisian', 'Turkish', 'Turkmen', 'Ugandan', 'Ukrainian', 'Uruguayan', 'Uzbek', 'Venezuelan',
  'Vietnamese', 'Yemeni', 'Zambian', 'Zimbabwean', 'Other',
];

// ─── New Booking Modal ────────────────────────────────────────────────────────
function NewBookingModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { rooms } = useRoomContext();
  const [step,           setStep]          = useState<1|2|3>(1);
  const [saving,         setSaving]        = useState(false);
  const [error,          setError]         = useState('');
  const [roomId,         setRoomId]        = useState<number|''>('');
  const [units,          setUnits]         = useState<api.PhysicalRoom[]>([]);
  const [assignedUnitId, setAssignedUnitId]= useState<number|''>('');
  const [bookingType,    setBookingType]   = useState<'guaranteed'|'waitlist'|'walk_in'|'corporate'>('guaranteed');
  const [guaranteeBy,    setGuaranteeBy]   = useState<'Credit Card'|'Advance Deposit'|'Company Letter'|'Travel Agent'>('Credit Card');
  const [waitlistPrio,   setWaitlistPrio]  = useState<'High'|'Normal'|'Flexible Dates'>('Normal');
  const [checkIn,        setCheckIn]       = useState('');
  const [checkOut,       setCheckOut]      = useState('');
  const [adults,         setAdults]        = useState(1);
  const [kids,           setKids]          = useState(0);
  const [priceOverride,  setPriceOverride] = useState('');
  const [guestQuery,     setGuestQuery]    = useState('');
  const [guestSearchOpen,setGuestSearchOpen]=useState(false);
  const [guestResults,   setGuestResults]  = useState<api.GuestSearchResult[]>([]);
  const [selectedGuest,  setSelectedGuest] = useState<api.GuestSearchResult | null>(null);
  const [savedCompanies, setSavedCompanies]= useState<Array<{
    name: string; tin?: string; contact?: string; email?: string; phone?: string; address?: string; discountPct?: number;
  }>>(() => {
    try {
      const raw = localStorage.getItem('abh_companies_list');
      return raw ? JSON.parse(raw) : [
        { name: 'Ethiopian Airlines', tin: '0011223344', contact: 'Corporate Travel Desk', email: 'corporate@ethiopianairlines.com', phone: '+251 11 517 8000', address: 'Bole, Addis Ababa', discountPct: 10 },
        { name: 'United Nations ECA', tin: '0099887766', contact: 'Travel Unit', email: 'travel@uneca.org', phone: '+251 11 544 5000', address: 'Menelik II Ave, Addis Ababa', discountPct: 15 },
        { name: 'African Union',      tin: '0055443322', contact: 'Protocol Office', email: 'protocol@africa-union.org', phone: '+251 11 551 7700', address: 'Addis Ababa', discountPct: 15 },
      ];
    } catch { return []; }
  });
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [newComp, setNewComp] = useState({ name: '', tin: '', contact: '', email: '', phone: '', address: '', discountPct: 0 });
  const [guestName,      setGuestName]     = useState('');
  const [guestEmail,     setGuestEmail]    = useState('');
  const [guestPhone,     setGuestPhone]    = useState('');
  const [guestIdNo,      setGuestIdNo]     = useState('');
  const [nationality,    setNationality]   = useState('');
  const [arrivalTime,    setArrivalTime]   = useState('');
  const [companyName,    setCompanyName]   = useState('');
  const [guestAddress,   setGuestAddress]  = useState('');
  const [purposeVisit,   setPurposeVisit]  = useState<'Leisure'|'Business'|'Conference'|'Transit'>('Leisure');
  const [bookingSource,  setBookingSource] = useState<'Walk-In'|'Phone'|'Website'|'Booking.com'|'Travel Agent'>('Walk-In');
  const [showMoreOpt,    setShowMoreOpt]   = useState(false);
  const [guestTitle,     setGuestTitle]    = useState('');
  const [guestDob,       setGuestDob]      = useState('');
  const [flightPlate,    setFlightPlate]   = useState('');
  const [emergContact,   setEmergContact]  = useState('');
  const [roomPrefs,      setRoomPrefs]     = useState<string[]>([]);
  const [payMethod,      setPayMethod]     = useState<'pay_on_arrival'|'pay_now'>('pay_on_arrival');
  const [paySchedule,    setPaySchedule]   = useState<'pay_now'|'partial'|'at_checkin'|'pay_later'>('at_checkin');
  const [payChannel,     setPayChannel]    = useState<'Cash'|'Card / POS'|'Bank Transfer'|'Telebirr'>('Cash');
  const [balanceDueWhen, setBalanceDueWhen]= useState<'At Check-In'|'At Check-Out'|'Post-Stay Invoice'>('At Check-In');
  const [corpBilling,    setCorpBilling]   = useState<'invoice'|'pay_on_arrival'|'pay_now'>('invoice');
  const [poReference,    setPoReference]   = useState('');
  const [depositAmt,     setDepositAmt]    = useState('');
  const [selectedExtras, setSelectedExtras]= useState<Array<{ category: string; description: string; amount: number }>>([]);
  const [initStatus,     setInitStatus]    = useState<'pending'|'confirmed'|'checked-in'>('confirmed');
  const [specialReq,     setSpecialReq]    = useState('');

  useEffect(() => {
    setAssignedUnitId('');
    if (!roomId) { setUnits([]); return; }
    api.fetchPhysicalUnits(Number(roomId)).then(setUnits).catch(() => setUnits([]));
  }, [roomId]);

  const room = rooms.find(r => r.id === Number(roomId));
  const nights = checkIn && checkOut
    ? Math.max(0, Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000))
    : 0;
  const rate     = priceOverride ? parseFloat(priceOverride) : (room?.price ?? 0);
  const subtotal = rate * nights;
  const total    = subtotal * 1.15;

  useEffect(() => {
    if (!guestSearchOpen && !guestQuery.trim()) { setGuestResults([]); return; }
    const t = setTimeout(() => api.searchGuests(guestQuery).then(setGuestResults).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [guestQuery, guestSearchOpen]);

  const matchingCompanies = savedCompanies.filter(c => {
    if (!guestQuery.trim()) return true;
    const q = guestQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.tin || '').toLowerCase().includes(q) ||
      (c.contact || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.address || '').toLowerCase().includes(q)
    );
  });

  const pickGuest = (g: api.GuestSearchResult) => {
    setSelectedGuest(g); setGuestName(g.name); setGuestEmail(g.email); setGuestPhone(g.phone);
    if (g.nationality) setNationality(g.nationality);
    setGuestQuery(''); setGuestResults([]); setGuestSearchOpen(false);
  };

  const pickCompany = (c: { name: string; tin?: string; contact?: string; email?: string; phone?: string; address?: string; discountPct?: number }) => {
    setCompanyName(c.name);
    if (c.email && !guestEmail) setGuestEmail(c.email);
    if (c.phone && !guestPhone) setGuestPhone(c.phone);
    if (c.address && !guestAddress) setGuestAddress(c.address);
    if (c.discountPct && room && !priceOverride) {
      setPriceOverride((room.price * (1 - c.discountPct / 100)).toFixed(2));
    }
    setBookingType('corporate');
    setPurposeVisit('Business');
    setGuestQuery(''); setGuestSearchOpen(false);
  };

  const handleRegisterCompany = () => {
    const trimmed = newComp.name.trim();
    if (!trimmed) return;
    const entry = {
      name: trimmed,
      tin: newComp.tin.trim() || undefined,
      contact: newComp.contact.trim() || undefined,
      email: newComp.email.trim() || undefined,
      phone: newComp.phone.trim() || undefined,
      address: newComp.address.trim() || undefined,
      discountPct: newComp.discountPct || 0,
    };
    const next = [entry, ...savedCompanies.filter(c => c.name.toLowerCase() !== trimmed.toLowerCase())].slice(0, 30);
    setSavedCompanies(next);
    try { localStorage.setItem('abh_companies_list', JSON.stringify(next)); } catch {}
    pickCompany(entry);
    setNewComp({ name: '', tin: '', contact: '', email: '', phone: '', address: '', discountPct: 0 });
    setShowCompanyForm(false);
  };

  const saveCurrentCompany = () => {
    const trimmed = companyName.trim();
    if (!trimmed) return;
    const entry = { name: trimmed, email: guestEmail || undefined, phone: guestPhone || undefined, address: guestAddress || undefined };
    const next = [entry, ...savedCompanies.filter(c => c.name.toLowerCase() !== trimmed.toLowerCase())].slice(0, 20);
    setSavedCompanies(next);
    try { localStorage.setItem('abh_companies_list', JSON.stringify(next)); } catch {}
  };

  const handleSubmit = async () => {
    setSaving(true); setError('');
    const effectivePayMethod = bookingType === 'corporate'
      ? (corpBilling === 'pay_now' ? 'pay_now' : 'pay_on_arrival')
      : (paySchedule === 'pay_now' ? 'pay_now' : 'pay_on_arrival');
    const extrasSum = selectedExtras.reduce((s, e) => s + e.amount, 0);
    const grandSum  = total + extrasSum;
    const paidVal   = (bookingType === 'corporate' ? corpBilling === 'pay_now' : paySchedule === 'pay_now')
      ? grandSum
      : (paySchedule === 'partial' || depositAmt)
        ? (parseFloat(depositAmt) || 0)
        : 0;
    const dueVal = Math.max(0, grandSum - paidVal);
    const metaParts = [
      bookingType === 'walk_in'
        ? '[Walk-In / Direct Check-In]'
        : bookingType === 'corporate'
          ? '[Corporate Booking]'
          : bookingType === 'waitlist'
            ? `[Waiting List · Priority: ${waitlistPrio}]`
            : `[Guaranteed Reservation · ${guaranteeBy}]`,
      bookingType === 'corporate' && corpBilling === 'invoice' ? 'Billing: Bill to Company (Invoice)' : '',
      poReference ? `PO/Ref: ${poReference}` : '',
      paidVal > 0 ? `Paid/Deposit: $${paidVal.toFixed(2)} (${payChannel})` : '',
      dueVal > 0 ? `Balance Due: $${dueVal.toFixed(2)} (${balanceDueWhen})` : 'Fully Paid',
      `Source: ${bookingSource}`,
      `Purpose: ${purposeVisit}`,
      guestIdNo ? `ID/Passport: ${guestIdNo}` : '',
      nationality ? `Nationality: ${nationality}` : '',
      companyName ? `Company: ${companyName}` : '',
      guestAddress ? `Address: ${guestAddress}` : '',
      arrivalTime ? `Arrival: ${arrivalTime}` : '',
      guestTitle ? `Title: ${guestTitle}` : '',
      guestDob ? `DOB: ${guestDob}` : '',
      flightPlate ? `Flight/Plate: ${flightPlate}` : '',
      emergContact ? `Emergency: ${emergContact}` : '',
      roomPrefs.length > 0 ? `Prefs: ${roomPrefs.join(', ')}` : '',
      specialReq.trim(),
    ].filter(Boolean);
    try {
      const created = await api.adminCreateBooking({
        room_id: Number(roomId), check_in: checkIn, check_out: checkOut,
        adults, kids, guest_name: guestName, guest_email: guestEmail, guest_phone: guestPhone,
        special_requests: metaParts.join(' · '), payment_method: effectivePayMethod, status: initStatus,
        price_override: priceOverride ? parseFloat(priceOverride) : null,
        guest_id: selectedGuest?.id ? selectedGuest.id : null,
        assigned_unit_id: assignedUnitId ? Number(assignedUnitId) : null,
      });
      if (created?.id && selectedExtras.length > 0) {
        await Promise.all(selectedExtras.map(ex =>
          api.addFolioCharge(created.id, { category: ex.category, description: ex.description, amount: ex.amount }).catch(() => null)
        ));
      }
      if (companyName.trim()) saveCurrentCompany();
      onCreated(); onClose();
    } catch (err: unknown) {
      const e = err as { body?: { non_field_errors?: string[]; detail?: string; [k: string]: unknown } };
      setError(e?.body?.non_field_errors?.[0] ?? e?.body?.detail ?? (e?.body ? JSON.stringify(e.body) : 'Failed to create booking.'));
    } finally { setSaving(false); }
  };

  const canNext1 = !!roomId && !!checkIn && !!checkOut && nights > 0;
  const canNext2 = !!guestName && !!guestEmail;

  const inp = 'w-full border-2 border-gray-200 focus:border-accent rounded-xl px-4 py-2.5 text-sm outline-none transition-colors';
  const lbl = 'block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-5xl min-h-[680px] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">

        {/* Header */}
        <div className="bg-accent px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <p className="text-white font-bold text-base">New Booking</p>
            <p className="text-white/70 text-xs mt-0.5">Step {step} of 3 — {['Room & Dates','Guest Info','Confirm'][step-1]}</p>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors"><FaTimes /></button>
        </div>

        {/* Step indicator */}
        <div className="flex border-b border-gray-100 shrink-0">
          {['Room & Dates','Guest Info','Confirm'].map((label, i) => (
            <div key={label} className={`flex-1 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider transition-colors border-b-2 -mb-px
              ${step === i+1 ? 'text-accent border-accent' : step > i+1 ? 'text-green-600 border-transparent' : 'text-gray-300 border-transparent'}`}>
              {step > i+1 ? '✓ ' : ''}{label}
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">

          {step === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Selection */}
              <div className="lg:col-span-7 space-y-4">
                {/* Booking Type */}
                <div>
                  <label className={lbl}>Booking Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {([
                      ['guaranteed', 'Guaranteed',      'Confirmed hold'],
                      ['waitlist',   'Waiting List',    'Pending / Queue'],
                      ['walk_in',    'Direct Check-In', 'Walk-in guest'],
                      ['corporate',  'Corporate',       'Company / Group'],
                    ] as const).map(([key, title, sub]) => (
                      <button key={key} type="button" onClick={() => {
                        setBookingType(key);
                        if (key === 'walk_in') {
                          const today = new Date().toISOString().slice(0, 10);
                          if (!checkIn) setCheckIn(today);
                          setInitStatus('checked-in');
                        } else if (key === 'waitlist') {
                          setInitStatus('pending');
                        } else {
                          setInitStatus('confirmed');
                        }
                      }}
                        className={`p-2.5 rounded-xl border-2 text-left transition-all ${
                          bookingType === key ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-accent/40'
                        }`}>
                        <p className={`text-xs font-bold ${bookingType === key ? 'text-accent' : 'text-gray-700'}`}>{title}</p>
                        <p className="text-[10px] text-gray-400">{sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={lbl}>Room Type *</label>
                    <select value={roomId} onChange={e => setRoomId(Number(e.target.value)||'')}
                      className={inp + ' bg-white'}>
                      <option value="">— Select a room —</option>
                      {rooms.map(r => <option key={r.id} value={r.id}>{r.name} — ${r.price}/night</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={lbl}>Room Number <span className="text-gray-400 font-normal normal-case">(optional)</span></label>
                    <select value={assignedUnitId} onChange={e => setAssignedUnitId(Number(e.target.value)||'')}
                      disabled={!roomId || units.length === 0}
                      className={inp + ' bg-white disabled:bg-gray-50 disabled:text-gray-400'}>
                      <option value="">{!roomId ? 'Select room type first' : units.length === 0 ? 'Assign at check-in' : '— Auto / Select Room # —'}</option>
                      {units.map(u => (
                        <option key={u.id} value={u.id} disabled={u.is_occupied || u.status === 'maintenance' || u.status === 'out_of_service'}>
                          Room {u.room_number} · Floor {u.floor} ({u.is_occupied ? 'occupied' : u.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {rooms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rooms.slice(0, 6).map(r => (
                      <button key={r.id} type="button" onClick={() => setRoomId(r.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                          Number(roomId) === r.id
                            ? 'bg-accent text-white border-accent shadow-sm'
                            : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-accent/50'
                        }`}>
                        {r.name} · ${r.price}
                      </button>
                    ))}
                  </div>
                )}

                {/* Quick Stay Presets */}
                <div>
                  <label className={lbl}>Quick Stay Dates</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 7].map(n => (
                      <button key={n} type="button" onClick={() => {
                        const start = checkIn ? new Date(checkIn) : new Date();
                        const end   = new Date(start);
                        end.setDate(end.getDate() + n);
                        if (!checkIn) setCheckIn(start.toISOString().slice(0, 10));
                        setCheckOut(end.toISOString().slice(0, 10));
                      }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                          nights === n ? 'bg-accent text-white border-accent' : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-accent/50'
                        }`}>
                        {n} Night{n > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lbl}>Check-In *</label><input type="date" value={checkIn} onChange={e => setCheckIn(e.target.value)} className={inp} /></div>
                  <div><label className={lbl}>Check-Out *</label><input type="date" value={checkOut} onChange={e => setCheckOut(e.target.value)} className={inp} /></div>
                  <div><label className={lbl}>Adults *</label><input type="number" min={1} max={20} value={adults} onChange={e => setAdults(Number(e.target.value))} className={inp} /></div>
                  <div><label className={lbl}>Children</label><input type="number" min={0} max={20} value={kids} onChange={e => setKids(Number(e.target.value))} className={inp} /></div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">
                      Price Override <span className="text-gray-400 font-normal normal-case">(or quick discount)</span>
                    </label>
                    {room && (
                      <div className="flex items-center gap-1">
                        {[0, 10, 15, 20].map(pct => (
                          <button key={pct} type="button"
                            onClick={() => setPriceOverride(pct === 0 ? '' : (room.price * (1 - pct / 100)).toFixed(2))}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100">
                            {pct === 0 ? 'Std' : `-${pct}%`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                    <input type="number" min={0} value={priceOverride} onChange={e => setPriceOverride(e.target.value)}
                      placeholder={room ? String(room.price) : '0.00'}
                      className={inp + ' pl-9'} />
                  </div>
                  {room && (adults + kids) > room.maxPerson && (
                    <p className="mt-1.5 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      ⚠ {adults + kids} guests exceeds {room.name} max capacity ({room.maxPerson} guests).
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Live Room Preview & Pricing Summary */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                {room ? (
                  <div className="bg-gray-50 rounded-xl overflow-hidden border border-gray-200">
                    {room.image && <img src={room.image} alt={room.name} className="w-full h-32 object-cover" />}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-gray-800 text-sm">{room.name}</p>
                        <span className="text-xs font-bold text-green-600 shrink-0">${room.price}/night</span>
                      </div>
                      <p className="text-gray-500 text-xs">{room.size}m² · Max {room.maxPerson} guests</p>
                      {room.facilities && room.facilities.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {room.facilities.slice(0, 5).map((f, i) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 bg-white border border-gray-200 rounded-full text-gray-600">
                              {typeof f === 'string' ? f : f.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-6 text-center text-gray-400 text-xs flex-1 flex flex-col items-center justify-center">
                    <FaBed className="text-2xl mb-2 text-gray-300" />
                    Select a room to preview amenities &amp; rate
                  </div>
                )}

                <div className="bg-gray-800 rounded-xl p-4 text-white space-y-2 text-xs">
                  <div className="flex justify-between text-gray-300">
                    <span>Stay Duration</span>
                    <span className="font-semibold text-white">{nights} night{nights !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex justify-between text-gray-300">
                    <span>Rate / Night</span>
                    <span className="font-semibold text-white">${rate.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-300">
                    <span>Subtotal</span>
                    <span className="font-semibold text-white">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-300">
                    <span>Tax (15%)</span>
                    <span className="font-semibold text-white">${(subtotal * 0.15).toFixed(2)}</span>
                  </div>
                  <div className="border-t border-gray-700 pt-2 flex justify-between text-sm">
                    <span className="font-bold">Total</span>
                    <span className="font-bold text-green-400 text-base">${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (<>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
              Search existing guests or fill in manually for walk-in / phone bookings.
            </div>
            <div>
              <label className={lbl}>Live Search — Guest Name, Email, Phone or Company</label>
              <div className="relative">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
                <input
                  value={guestQuery}
                  onFocus={() => setGuestSearchOpen(true)}
                  onChange={e => { setGuestQuery(e.target.value); setGuestSearchOpen(true); }}
                  placeholder="Type guest name, company (e.g. Ethiopian Airlines), email or phone…"
                  className={inp + ' pl-10 pr-8'}
                />
                {(guestQuery || guestSearchOpen) && (
                  <button type="button" onClick={() => { setGuestQuery(''); setGuestSearchOpen(false); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                    <FaTimes className="text-xs" />
                  </button>
                )}
              </div>
              {guestSearchOpen && (guestResults.length > 0 || matchingCompanies.length > 0) && (
                <div className="mt-1 border-2 border-gray-200 rounded-xl overflow-hidden shadow-lg max-h-64 overflow-y-auto bg-white">
                  {matchingCompanies.length > 0 && (
                    <div className="bg-amber-50/60 border-b border-gray-100">
                      <p className="px-4 py-1.5 text-[9px] font-bold uppercase tracking-[1.5px] text-amber-700">
                        Companies &amp; Organizations ({matchingCompanies.length})
                      </p>
                      {matchingCompanies.map(c => (
                        <button key={c.name} type="button" onClick={() => pickCompany(c)}
                          className="w-full flex items-center justify-between gap-3 px-4 py-2 hover:bg-amber-50 transition-colors border-t border-amber-100/60 text-left">
                          <div className="min-w-0">
                            <p className="font-semibold text-xs text-gray-800 truncate">🏢 {c.name}</p>
                            <p className="text-[11px] text-gray-400 truncate">{c.email || 'No email'} · {c.address || 'Addis Ababa'}</p>
                          </div>
                          <span className="text-[10px] font-bold text-accent shrink-0">Use Company</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {guestResults.length > 0 && (
                    <div>
                      <p className="px-4 py-1.5 text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400 bg-gray-50">
                        Guests ({guestResults.length})
                      </p>
                      {guestResults.map((g, gi) => (
                        <button key={`${g.id}-${g.email}-${gi}`} type="button" onClick={() => pickGuest(g)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors border-t border-gray-100 text-left">
                          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white font-bold text-xs shrink-0">
                            {g.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-gray-800 truncate">{g.name}</p>
                            <p className="text-xs text-gray-400 truncate">{g.email} · {g.phone || 'No phone'}</p>
                          </div>
                          <span className="text-[10px] font-bold text-accent shrink-0">Select</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            {selectedGuest && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-3">
                <FaCheckCircle className="text-green-500 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-800">Linked: {selectedGuest.name}</p>
                  <p className="text-xs text-gray-500">{selectedGuest.email} · Account #{selectedGuest.id}</p>
                </div>
                <button onClick={() => { setSelectedGuest(null); setGuestName(''); setGuestEmail(''); setGuestPhone(''); }} className="ml-auto text-gray-300 hover:text-red-400 transition-colors shrink-0"><FaTimes /></button>
              </div>
            )}
            <div className="border-t border-gray-200 pt-3 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Guest Details &amp; Additional Info</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div><label className={lbl}>Full Name *</label><input value={guestName} onChange={e => setGuestName(e.target.value)} className={inp} placeholder="e.g. Abebe Girma" /></div>
                <div><label className={lbl}>Email *</label><input type="email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} className={inp} placeholder="guest@example.com" /></div>
                <div><label className={lbl}>Phone</label><input value={guestPhone} onChange={e => setGuestPhone(e.target.value)} className={inp} placeholder="+251 911 000 000" /></div>
                <div><label className={lbl}>ID / Passport No.</label><input value={guestIdNo} onChange={e => setGuestIdNo(e.target.value)} className={inp} placeholder="e.g. EP1234567" /></div>
                <div>
                  <label className={lbl}>Nationality</label>
                  <select value={nationality} onChange={e => setNationality(e.target.value)} className={inp + ' bg-white'}>
                    <option value="">— Select Nationality —</option>
                    {ALL_NATIONALITIES.map(n => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div><label className={lbl}>Address / City</label><input value={guestAddress} onChange={e => setGuestAddress(e.target.value)} className={inp} placeholder="e.g. Bole, Addis Ababa" /></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Company / Organization</label>
                    <div className="flex items-center gap-2">
                      {companyName.trim() && (
                        <button type="button" onClick={saveCurrentCompany}
                          className="text-[10px] font-bold text-emerald-600 hover:underline">
                          ✓ Quick Save
                        </button>
                      )}
                      <button type="button" onClick={() => setShowCompanyForm(v => !v)}
                        className="text-[10px] font-bold text-accent hover:underline">
                        {showCompanyForm ? '✕ Close Form' : '+ Register New Company'}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={savedCompanies.some(c => c.name === companyName) ? companyName : ''}
                      onChange={e => {
                        const found = savedCompanies.find(c => c.name === e.target.value);
                        if (found) pickCompany(found);
                        else setCompanyName('');
                      }}
                      className={inp + ' bg-white'}
                    >
                      <option value="">— Select Registered Company —</option>
                      {savedCompanies.map(c => (
                        <option key={c.name} value={c.name}>
                          {c.name}{c.discountPct ? ` (-${c.discountPct}%)` : ''}{c.tin ? ` · TIN ${c.tin}` : ''}
                        </option>
                      ))}
                    </select>
                    <input value={companyName} onChange={e => setCompanyName(e.target.value)} className={inp} placeholder="Or type company name…" />
                  </div>
                </div>
                <div>
                  <label className={lbl}>Arrival Time</label>
                  <input type="time" value={arrivalTime} onChange={e => setArrivalTime(e.target.value)} className={inp} />
                </div>
              </div>

              {showCompanyForm && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-amber-800">Register New Company / Organization</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input value={newComp.name} onChange={e => setNewComp(c => ({ ...c, name: e.target.value }))}
                      placeholder="Company Name *" className="border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                    <input value={newComp.tin} onChange={e => setNewComp(c => ({ ...c, tin: e.target.value }))}
                      placeholder="TIN / Tax ID" className="border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                    <input value={newComp.contact} onChange={e => setNewComp(c => ({ ...c, contact: e.target.value }))}
                      placeholder="Contact Person" className="border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                    <input value={newComp.email} onChange={e => setNewComp(c => ({ ...c, email: e.target.value }))}
                      placeholder="Corporate Email" className="border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                    <input value={newComp.phone} onChange={e => setNewComp(c => ({ ...c, phone: e.target.value }))}
                      placeholder="Phone" className="border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                    <div className="flex gap-1.5">
                      <select value={newComp.discountPct} onChange={e => setNewComp(c => ({ ...c, discountPct: Number(e.target.value) }))}
                        className="flex-1 border border-amber-200 rounded-lg px-2 py-1.5 text-xs bg-white focus:outline-none focus:border-accent">
                        <option value={0}>0% Discount</option>
                        <option value={5}>5% Corp.</option>
                        <option value={10}>10% Corp.</option>
                        <option value={15}>15% Corp.</option>
                        <option value={20}>20% Corp.</option>
                      </select>
                      <button type="button" onClick={handleRegisterCompany} disabled={!newComp.name.trim()}
                        className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-bold hover:bg-accent-hover disabled:opacity-40 shrink-0">
                        Save
                      </button>
                    </div>
                  </div>
                  <input value={newComp.address} onChange={e => setNewComp(c => ({ ...c, address: e.target.value }))}
                    placeholder="Company Address / City (e.g. Bole, Addis Ababa)" className="w-full border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className={lbl}>Purpose of Visit</label>
                  <select value={purposeVisit} onChange={e => setPurposeVisit(e.target.value as typeof purposeVisit)} className={inp + ' bg-white'}>
                    <option value="Leisure">Leisure / Vacation</option>
                    <option value="Business">Business</option>
                    <option value="Conference">Conference / Event</option>
                    <option value="Transit">Transit / Layover</option>
                  </select>
                </div>
                <div>
                  <label className={lbl}>Booking Source</label>
                  <select value={bookingSource} onChange={e => setBookingSource(e.target.value as typeof bookingSource)} className={inp + ' bg-white'}>
                    <option value="Walk-In">Walk-In</option>
                    <option value="Phone">Phone</option>
                    <option value="Website">Direct Website</option>
                    <option value="Booking.com">Booking.com / OTA</option>
                    <option value="Travel Agent">Travel Agent</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={lbl}>Special Requests / Notes</label>
                  <input value={specialReq} onChange={e => setSpecialReq(e.target.value)} className={inp} placeholder="Airport pickup, late check-in, extra bed…" />
                </div>
              </div>

              {/* Collapsible Extra Optional Data */}
              <div className="pt-1">
                <button type="button" onClick={() => setShowMoreOpt(v => !v)}
                  className="text-[11px] font-bold text-accent hover:underline flex items-center gap-1.5">
                  <span>{showMoreOpt ? '▾ Hide Optional Data' : '▸ + More Optional Data (Title, DOB, Flight/Plate, Emergency, Preferences)'}</span>
                </button>
                {showMoreOpt && (
                  <div className="mt-2.5 p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className={lbl}>Title</label>
                        <select value={guestTitle} onChange={e => setGuestTitle(e.target.value)} className={inp + ' bg-white'}>
                          <option value="">—</option>
                          <option value="Mr.">Mr.</option>
                          <option value="Ms.">Ms.</option>
                          <option value="Mrs.">Mrs.</option>
                          <option value="Dr.">Dr.</option>
                          <option value="Prof.">Prof.</option>
                        </select>
                      </div>
                      <div>
                        <label className={lbl}>Date of Birth</label>
                        <input type="date" value={guestDob} onChange={e => setGuestDob(e.target.value)} className={inp} />
                      </div>
                      <div>
                        <label className={lbl}>Flight / Plate No.</label>
                        <input value={flightPlate} onChange={e => setFlightPlate(e.target.value)} className={inp} placeholder="e.g. ET-500 / AA-12345" />
                      </div>
                      <div>
                        <label className={lbl}>Emergency Contact</label>
                        <input value={emergContact} onChange={e => setEmergContact(e.target.value)} className={inp} placeholder="Name & phone" />
                      </div>
                    </div>
                    <div>
                      <label className={lbl}>Room Preferences</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['Non-Smoking', 'Quiet Room', 'High Floor', 'Early Check-In', 'Late Check-Out', 'Airport Pickup'].map(p => {
                          const on = roomPrefs.includes(p);
                          return (
                            <button key={p} type="button"
                              onClick={() => setRoomPrefs(prev => on ? prev.filter(x => x !== p) : [...prev, p])}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                on ? 'bg-accent text-white border-accent' : 'bg-white text-gray-600 border-gray-200 hover:border-accent/50'
                              }`}>
                              {on ? '✓ ' : '+ '}{p}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>)}

          {step === 3 && (() => {
            const extrasTotal = selectedExtras.reduce((s, e) => s + e.amount, 0);
            const grandTotal  = total + extrasTotal;
            const paidOrDep   = (bookingType === 'corporate' ? corpBilling === 'pay_now' : paySchedule === 'pay_now')
              ? grandTotal
              : (paySchedule === 'partial' || parseFloat(depositAmt) > 0)
                ? Math.min(grandTotal, parseFloat(depositAmt) || 0)
                : 0;
            const balanceDue  = Math.max(0, grandTotal - paidOrDep);
            const EXTRA_PRESETS = [
              { category: 'transport', description: 'Airport Pickup', amount: 25 },
              { category: 'dining',    description: 'Breakfast Package', amount: 15 },
              { category: 'room',      description: 'Extra Bed', amount: 30 },
              { category: 'spa',       description: 'Spa & Wellness Pass', amount: 40 },
            ];
            return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Booking & Financial Summary */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="bg-gray-800 px-4 py-3 flex items-center justify-between">
                  <p className="text-white font-bold text-sm">
                    {bookingType === 'corporate' ? 'Corporate Booking & Invoice Summary' : bookingType === 'walk_in' ? 'Direct Check-In & Folio Summary' : bookingType === 'waitlist' ? 'Waiting List Request Summary' : 'Guaranteed Reservation Summary'}
                  </p>
                  <span className="text-[10px] text-gray-300 font-tertiary uppercase tracking-[1px]">{nights} night{nights !== 1 ? 's' : ''}</span>
                </div>
                <div className="p-4 space-y-2 text-sm">
                  {[
                    { label: 'Category',   val: bookingType === 'walk_in' ? 'Direct Check-In (Walk-In)' : bookingType === 'corporate' ? 'Corporate Account' : bookingType === 'waitlist' ? `Waiting List (${waitlistPrio})` : `Guaranteed (${guaranteeBy})` },
                    { label: 'Room',       val: `${room?.name ?? '—'}${assignedUnitId ? ` · Room #${units.find(u => u.id === Number(assignedUnitId))?.room_number ?? assignedUnitId}` : ''}` },
                    { label: 'Dates',      val: `${checkIn} → ${checkOut}` },
                    { label: 'Guests',     val: `${adults} adult${adults!==1?'s':''}${kids>0?` + ${kids} child${kids!==1?'ren':''}`:''}` },
                    { label: 'Guest',      val: `${guestName} (${guestEmail})` },
                    ...(companyName ? [{ label: 'Company', val: companyName }] : []),
                    ...(poReference ? [{ label: 'PO / Ref #', val: poReference }] : []),
                    { label: 'Rate/Night', val: `$${rate.toFixed(2)}${priceOverride?' (adjusted)':''}` },
                    { label: 'Subtotal',   val: `$${subtotal.toFixed(2)}` },
                    { label: 'Tax (15%)',  val: `$${(subtotal*0.15).toFixed(2)}` },
                    ...(extrasTotal > 0 ? [{ label: 'Folio Extras', val: `+$${extrasTotal.toFixed(2)}` }] : []),
                    { label: 'Grand Total',val: `$${grandTotal.toFixed(2)}` },
                    ...(paidOrDep > 0 ? [{ label: `Paid / Deposit (${payChannel})`, val: `-$${paidOrDep.toFixed(2)}` }] : []),
                    { label: balanceDue === 0 ? 'Balance Due' : (corpBilling === 'invoice' && bookingType === 'corporate') ? 'Balance Due (Invoice)' : `Balance Due (${balanceDueWhen})`, val: `$${balanceDue.toFixed(2)}` },
                  ].map(({ label, val }) => (
                    <div key={label} className={`flex justify-between ${label === 'Grand Total' ? 'border-t border-gray-200 pt-2 mt-1' : ''}`}>
                      <span className="text-gray-400">{label}</span>
                      <span className={`font-semibold ${
                        label === 'Grand Total' ? 'text-gray-900 text-base' :
                        label.startsWith('Balance Due') ? (balanceDue === 0 ? 'text-green-600' : 'text-amber-700 font-bold') :
                        'text-gray-800'
                      }`}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Category-Specific Billing, Folio Extras & Status */}
              <div className="lg:col-span-5 space-y-4">
                {bookingType === 'corporate' ? (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2.5">
                    <label className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Corporate Billing Mode</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        ['invoice',        'Bill Company'],
                        ['pay_on_arrival', 'Pay Arrival'],
                        ['pay_now',        'Paid Now'],
                      ] as const).map(([val, label]) => (
                        <button key={val} type="button" onClick={() => setCorpBilling(val)}
                          className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition-all ${
                            corpBilling === val ? 'border-accent bg-accent text-white' : 'border-amber-200 bg-white text-gray-600'
                          }`}>
                          {label}
                        </button>
                      ))}
                    </div>
                    <input value={poReference} onChange={e => setPoReference(e.target.value)}
                      placeholder="PO / Authorization Ref # (optional)"
                      className="w-full border border-amber-200 rounded-lg px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                  </div>
                ) : (
                  <div className="space-y-2.5 bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <label className={lbl}>Payment Schedule &amp; Balance</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([
                        ['pay_now',    'Pay Full Now',     '100% settled'],
                        ['partial',    'Partial / Deposit','Pay some, rest later'],
                        ['at_checkin', 'Pay at Check-In',  'Collect on arrival'],
                        ['pay_later',  'Pay Later',        'Settle at check-out'],
                      ] as const).map(([val, label, sub]) => (
                        <button key={val} type="button" onClick={() => {
                          setPaySchedule(val);
                          setPayMethod(val === 'pay_now' ? 'pay_now' : 'pay_on_arrival');
                          if (val === 'pay_later') setBalanceDueWhen('At Check-Out');
                          if (val === 'at_checkin') setBalanceDueWhen('At Check-In');
                          if (val !== 'partial') setDepositAmt('');
                        }}
                          className={`p-2 rounded-xl text-left border-2 transition-all ${
                            paySchedule === val ? 'border-accent bg-white shadow-sm' : 'border-gray-200 bg-white/60 hover:border-gray-300'
                          }`}>
                          <p className={`text-[11px] font-bold ${paySchedule === val ? 'text-accent' : 'text-gray-700'}`}>{label}</p>
                          <p className="text-[9px] text-gray-400">{sub}</p>
                        </button>
                      ))}
                    </div>

                    {(paySchedule === 'partial' || paySchedule === 'pay_now') && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Channel</label>
                          <select value={payChannel} onChange={e => setPayChannel(e.target.value as typeof payChannel)}
                            className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-accent">
                            <option value="Cash">Cash</option>
                            <option value="Card / POS">Card / POS</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                            <option value="Telebirr">Telebirr / Mobile</option>
                          </select>
                        </div>
                        {paySchedule === 'partial' && (
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Pay Now ($)</label>
                              <div className="flex gap-1">
                                {[25, 50].map(pct => (
                                  <button key={pct} type="button"
                                    onClick={() => setDepositAmt((grandTotal * pct / 100).toFixed(2))}
                                    className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200">
                                    {pct}%
                                  </button>
                                ))}
                              </div>
                            </div>
                            <input type="number" min={0} max={grandTotal} value={depositAmt}
                              onChange={e => setDepositAmt(e.target.value)}
                              placeholder="0.00"
                              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                          </div>
                        )}
                      </div>
                    )}

                    {paySchedule === 'partial' && (
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Remaining Balance Due</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['At Check-In', 'At Check-Out'] as const).map(w => (
                            <button key={w} type="button" onClick={() => setBalanceDueWhen(w)}
                              className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                                balanceDueWhen === w ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-gray-600 border-gray-200'
                              }`}>
                              {w}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {bookingType === 'guaranteed' && (
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Guarantee Method</label>
                        <select value={guaranteeBy} onChange={e => setGuaranteeBy(e.target.value as typeof guaranteeBy)}
                          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none focus:border-accent">
                          <option value="Credit Card">Credit Card Hold</option>
                          <option value="Advance Deposit">Advance Deposit</option>
                          <option value="Company Letter">Company Guarantee Letter</option>
                          <option value="Travel Agent">Travel Agent Voucher</option>
                        </select>
                      </div>
                    )}
                    {bookingType === 'waitlist' && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 space-y-1.5">
                        <label className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Waitlist Priority</label>
                        <div className="grid grid-cols-3 gap-1">
                          {(['High', 'Normal', 'Flexible Dates'] as const).map(p => (
                            <button key={p} type="button" onClick={() => setWaitlistPrio(p)}
                              className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border ${
                                waitlistPrio === p ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-gray-600 border-amber-200'
                              }`}>
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Pre-Add Folio Extras */}
                <div>
                  <label className={lbl}>Add Folio Extras (Optional)</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {EXTRA_PRESETS.map(ex => {
                      const active = selectedExtras.some(s => s.description === ex.description);
                      return (
                        <button key={ex.description} type="button"
                          onClick={() => setSelectedExtras(prev =>
                            active ? prev.filter(s => s.description !== ex.description) : [...prev, ex]
                          )}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border text-left transition-all ${
                            active ? 'bg-accent/10 border-accent text-accent' : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-accent/40'
                          }`}>
                          {active ? '✓ ' : '+ '}{ex.description} (${ex.amount})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={lbl}>Initial Status</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([
                      ['pending',    'Pending'],
                      ['confirmed',  'Confirmed'],
                      ['checked-in', 'In House'],
                    ] as const).map(([val, label]) => (
                      <button key={val} type="button" onClick={() => setInitStatus(val)}
                        className={`py-2 px-2 rounded-xl text-[11px] font-bold border-2 transition-all ${
                          initStatus === val ? 'border-accent bg-accent text-white' : 'border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={lbl}>Special Requests</label>
                  <textarea value={specialReq} onChange={e => setSpecialReq(e.target.value)} rows={2}
                    placeholder="Airport pickup, early check-in, extra pillows…" className={inp + ' resize-none'} />
                </div>
                {error && <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">{error}</div>}
              </div>
            </div>
            );
          })()}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 pt-4 border-t border-gray-100 flex gap-3 shrink-0">
          {step > 1 && (
            <button onClick={() => setStep(s => (s-1) as 1|2|3)}
              className="flex-1 border-2 border-gray-200 rounded-xl py-2.5 text-sm font-bold text-gray-600 hover:border-gray-400 transition-colors">
              ← Back
            </button>
          )}
          {step < 3 && (
            <button onClick={() => setStep(s => (s+1) as 1|2|3)}
              disabled={step===1?!canNext1:!canNext2}
              className="flex-1 bg-accent hover:bg-accent-hover disabled:opacity-40 text-white rounded-xl py-2.5 text-sm font-bold transition-colors">
              Next →
            </button>
          )}
          {step === 3 && (
            <button onClick={handleSubmit} disabled={saving}
              className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-bold transition-colors flex items-center justify-center gap-2">
              {saving ? <><FaSync className="animate-spin" /> Creating…</> : <><FaCheck /> Create Booking</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Quick Action Modal ───────────────────────────────────────────────────────
// Handles: confirm / check-in (payment + registration + signature) / check-out
type QAMode = 'confirm' | 'checkin' | 'checkout';

interface QAProps {
  booking: B;
  mode: QAMode;
  onClose: () => void;
  onDone: () => void;
}

function nowTime() {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
function todayFull() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function QuickActionModal({ booking, mode, onClose, onDone }: QAProps) {
  // shared
  const [step,    setStep]    = useState(1);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState('');

  // payment
  const alreadyPaid          = booking.payment_status === 'paid';
  const [payConfirmed,  setPayConfirmed]  = useState(alreadyPaid);
  const [payMethod,     setPayMethod]     = useState<'cash'|'card'|'bank'|'telebirr'|'company'>('cash');
  const [payRef,        setPayRef]        = useState('');

  // registration (check-in only) — auto-prefill from booking notes if already entered
  const reqStr = booking.special_requests || '';
  const matchComp = reqStr.match(/Company:\s*([^·]+)/i)?.[1]?.trim() ?? '';
  const matchTin  = reqStr.match(/TIN:\s*([^·]+)/i)?.[1]?.trim() ?? '';
  const [creditCompany,  setCreditCompany]  = useState(matchComp);
  const [creditTin,      setCreditTin]      = useState(matchTin);
  const [creditTerms,    setCreditTerms]    = useState<7|15|30|60>(30);
  const [creditDueDate,  setCreditDueDate]  = useState(() => new Date(Date.now() + 30 * 86400000).toLocaleDateString('en-CA'));
  const [creditAuthBy,   setCreditAuthBy]   = useState('');
  const applyCreditTerms = (days: 7|15|30|60) => {
    setCreditTerms(days);
    setCreditDueDate(new Date(Date.now() + days * 86400000).toLocaleDateString('en-CA'));
  };
  const savedCompanyList: { name: string; tin?: string }[] = (() => {
    try { return JSON.parse(localStorage.getItem('abh_saved_companies') || '[]'); } catch { return []; }
  })();
  const matchId   = reqStr.match(/ID\/Passport:\s*([^·]+)/i)?.[1]?.trim() ?? '';
  const matchNat  = reqStr.match(/Nationality:\s*([^·]+)/i)?.[1]?.trim() ?? '';
  const matchArr  = reqStr.match(/Arrival:\s*(\d{2}:\d{2})/i)?.[1]?.trim() ?? '';
  const hasSavedReg = !!(matchId || matchNat);
  const [idType,      setIdType]      = useState('Passport');
  const [idNumber,    setIdNumber]    = useState(matchId);
  const [nationality, setNationality] = useState(matchNat);
  const [arrivalTime, setArrivalTime] = useState(matchArr || nowTime());

  // departure (check-out only)
  const [departureTime, setDepartureTime] = useState(nowTime());

  // signature
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const drawing    = useRef(false);
  const [sigEmpty, setSigEmpty]  = useState(true);
  const [sigUrl,   setSigUrl]    = useState('');

  // receipt ref
  const receiptRef = useRef<HTMLDivElement>(null);

  const total     = parseFloat(booking.total_price);
  const subtotal  = parseFloat(booking.price_per_night) * booking.nights;
  const tax       = total - subtotal;

  // ── Folio grand total (loaded when mode = checkout) ─────────────────────────
  const [folioExtra,        setFolioExtra]        = useState(0);
  const [folioLoading,      setFolioLoading]      = useState(false);
  const [folioCharges,      setFolioCharges]      = useState<api.ApiFolioCharge[]>([]);
  const [unpaidRoomOrders,  setUnpaidRoomOrders]  = useState<api.ApiOrder[]>([]);
  const [paySplitMode,      setPaySplitMode]      = useState<'full'|'partial'>('full');
  const [partialPayAmt,     setPartialPayAmt]     = useState('');
  const roomServiceDue = unpaidRoomOrders.reduce((s, o) => s + (parseFloat(String(o.total_amount ?? o.total ?? 0)) || 0), 0);
  const grandTotal = total + folioExtra + roomServiceDue;
  const amountDue  = (alreadyPaid ? 0 : total) + folioExtra + roomServiceDue;
  const payingNow  = paySplitMode === 'partial' ? Math.min(amountDue, Math.max(0, parseFloat(partialPayAmt) || 0)) : amountDue;
  const remainingDue = Math.max(0, amountDue - payingNow);

  useEffect(() => {
    if (mode !== 'checkout') return;
    setFolioLoading(true);
    const unitNum = booking.assigned_unit_number ? String(booking.assigned_unit_number).toLowerCase() : '';
    const roomStr = String(booking.room).toLowerCase();
    Promise.all([
      api.fetchFolioCharges(booking.id).catch(() => null),
      api.fetchRestaurantOrders().catch(() => [] as api.ApiOrder[]),
    ])
      .then(([summary, orders]) => {
        if (summary) {
          setFolioExtra(parseFloat(summary.folio_charges));
          setFolioCharges(summary.charges);
        }
        const unpaidRS = (orders || []).filter(o => {
          if (o.status === 'cancelled' || o.payment_status === 'paid') return false;
          const rn = String(o.room_number || '').toLowerCase();
          if (!rn) return false;
          return (unitNum && rn === unitNum) || rn === roomStr;
        });
        setUnpaidRoomOrders(unpaidRS);
      })
      .finally(() => setFolioLoading(false));
  }, [mode, booking.id, booking.assigned_unit_number, booking.room]);

  // ── canvas helpers ──────────────────────────────────────────────────────────
  const getCtx = () => canvasRef.current?.getContext('2d') ?? null;
  function getPos(e: React.MouseEvent | React.TouchEvent, c: HTMLCanvasElement) {
    const r = c.getBoundingClientRect();
    if ('touches' in e) return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
    return { x: (e as React.MouseEvent).clientX - r.left, y: (e as React.MouseEvent).clientY - r.top };
  }
  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    drawing.current = true;
    const ctx = getCtx(); if (!ctx) return;
    const { x, y } = getPos(e, canvasRef.current!);
    ctx.beginPath(); ctx.moveTo(x, y);
  };
  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing.current) return;
    const ctx = getCtx(); if (!ctx) return;
    e.preventDefault();
    const { x, y } = getPos(e, canvasRef.current!);
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#1a1a1a';
    ctx.lineTo(x, y); ctx.stroke(); setSigEmpty(false);
  };
  const stopDraw = () => { drawing.current = false; };
  const clearSig = () => {
    const ctx = getCtx(); if (!ctx || !canvasRef.current) return;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setSigEmpty(true); setSigUrl('');
  };

  // ── print ───────────────────────────────────────────────────────────────────
  const handlePrint = () => {
    if (!receiptRef.current) return;
    const win = window.open('', '_blank', 'width=720,height=960');
    if (!win) return;
    win.document.write(`<html><head><title>Receipt – ${booking.confirmation_code}</title>
      <style>
        body{font-family:Georgia,serif;padding:32px;color:#1a1a1a;max-width:600px;margin:0 auto}
        h2{font-size:20px;margin-bottom:2px} .sub{color:#888;font-size:11px;margin-bottom:20px}
        .row{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f0f0f0;font-size:12px}
        .label{color:#888} .val{font-weight:600}
        .total{font-size:16px;font-weight:bold;margin-top:8px}
        .badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:10px;font-weight:bold}
        .green{background:#dcfce7;color:#166534} .amber{background:#fef3c7;color:#92400e}
        img.sig{max-width:100%;height:70px;object-fit:contain;border:1px solid #e5e7eb;padding:4px;border-radius:4px}
        @media print{body{padding:12px}}
      </style></head><body>${receiptRef.current.innerHTML}</body></html>`);
    win.document.close(); win.focus(); setTimeout(() => win.print(), 400);
  };

  // ── confirm the actual API action ──────────────────────────────────────────
  const commit = async () => {
    setSaving(true); setError('');
    try {
      const isCreditBill = payMethod === 'company' && payConfirmed && !alreadyPaid;
      const creditNote = isCreditBill
        ? [
            `Credit Bill: Company Pay Later`,
            creditCompany.trim() ? `Company: ${creditCompany.trim()}` : '',
            creditTin.trim() ? `TIN: ${creditTin.trim()}` : '',
            payRef.trim() ? `PO/Ref: ${payRef.trim()}` : '',
            `Terms: Net ${creditTerms}`,
            creditDueDate ? `Due: ${creditDueDate}` : '',
            creditAuthBy.trim() ? `Auth By: ${creditAuthBy.trim()}` : '',
            `Amount: $${(mode === 'checkout' ? amountDue : total).toFixed(2)}`,
          ].filter(Boolean).join(' · ')
        : '';
      const mergedNotes = creditNote
        ? (booking.special_requests ? `${booking.special_requests} · ${creditNote}` : creditNote)
        : undefined;

      if (mode === 'confirm') {
        await api.updateBookingStatus(booking.id, { status: 'confirmed' });
      } else if (mode === 'checkin') {
        if (isCreditBill) {
          await api.updateBookingStatus(booking.id, { payment_status: 'credit', special_requests: mergedNotes });
        } else if (!alreadyPaid && payConfirmed) {
          await api.updateBookingStatus(booking.id, { payment_status: 'paid' });
        }
        await api.updateBookingStatus(booking.id, { status: 'checked-in' });
      } else {
        if (isCreditBill) {
          await api.updateBookingStatus(booking.id, { payment_status: 'credit', special_requests: mergedNotes });
        } else if (!alreadyPaid && payConfirmed && (paySplitMode === 'full' || remainingDue === 0)) {
          await api.updateBookingStatus(booking.id, { payment_status: 'paid' });
        }
        if (!isCreditBill && payConfirmed && (paySplitMode === 'full' || remainingDue === 0) && unpaidRoomOrders.length > 0) {
          await Promise.all(unpaidRoomOrders.map(ro =>
            api.updateRestaurantOrder(ro.id, { payment_status: 'paid' }).catch(() => null)
          ));
        }
        await api.updateBookingStatus(booking.id, { status: 'checked-out' });
      }
      onDone();
      // advance to receipt step
      if (mode === 'checkin') {
        const sig = sigEmpty ? '' : (canvasRef.current?.toDataURL('image/png') ?? '');
        setSigUrl(sig);
      }
      setStep(99); // receipt/done step
    } catch {
      setError('Action failed — please try again.');
    } finally { setSaving(false); }
  };

  // ── step definitions ────────────────────────────────────────────────────────
  // CONFIRM: step 1 = confirmation ask → commit → done
  // CHECKIN: step 1 = payment (if unpaid) OR skip → step 2 = registration+arrival → step 3 = signature → step 99 = receipt
  // CHECKOUT: step 1 = payment check → step 2 = departure time → step 99 = folio

  const checkinSteps = alreadyPaid
    ? ['Signature', 'Receipt']
    : ['Payment', 'Signature', 'Receipt'];
  const checkoutSteps = ['Payment', 'Folio'];

  const stepLabels = mode === 'checkin' ? checkinSteps
    : mode === 'checkout' ? checkoutSteps
    : ['Confirm'];

  const totalSteps = stepLabels.length;
  const visibleStep = step === 99 ? totalSteps : step;

  // colour theme per mode
  const theme = mode === 'confirm'
    ? { hdr: 'bg-green-500',  ring: 'focus:border-green-400',  btn: 'bg-green-500 hover:bg-green-600' }
    : mode === 'checkin'
    ? { hdr: step === 99 ? 'bg-green-600' : 'bg-green-500', ring: 'focus:border-green-400', btn: 'bg-green-500 hover:bg-green-600' }
    : { hdr: step === 99 ? 'bg-blue-600'  : 'bg-blue-500',  ring: 'focus:border-blue-400',  btn: 'bg-blue-500 hover:bg-blue-600'   };

  // ── helpers: next step logic ────────────────────────────────────────────────
  const next = () => {
    if (mode === 'confirm') { commit(); return; }

    if (mode === 'checkin') {
      // skip Registration step (already entered on booking)
      // unpaid:  1=payment, 2=signature → commit+99
      // paid:    1=signature → commit+99
      const maxStep = alreadyPaid ? 1 : 2;
      if (step < maxStep) { setStep(s => s + 1); return; }
      commit();
      return;
    }

    if (mode === 'checkout') {
      // 1=payment → commit directly to Folio receipt (no Departure Time step)
      commit();
      return;
    }
  };

  const canNext = () => {
    if (step === 1 && (mode === 'checkout' || (mode === 'checkin' && !alreadyPaid))) {
      // Need payment confirmation if: unpaid room OR has extra folio / room service charges
      const needsPayment = !alreadyPaid || (mode === 'checkout' && (folioExtra > 0 || roomServiceDue > 0));
      if (needsPayment) return payConfirmed;
    }
    return true;
  };

  const nextLabel = () => {
    if (mode === 'confirm') return saving ? 'Confirming…' : 'Yes, Confirm Booking';
    const isLast = mode === 'checkin'
      ? step === (alreadyPaid ? 1 : 2)
      : step === 1;
    if (isLast) return saving ? 'Processing…' : mode === 'checkin' ? 'Complete Check-In' : 'Complete Check-Out';
    return 'Continue →';
  };

  // ── registration step index helper (removed — already captured on booking) ─
  const regStep  = -1;
  const sigStep  = alreadyPaid ? 1 : 2;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6">
      <div className={`bg-white w-full shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[94vh] transition-all ${step === 99 ? 'max-w-4xl' : 'max-w-xl'}`}>

        {/* Header */}
        <div className={`${theme.hdr} px-5 py-3.5 flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3">
            {step === 99
              ? <FaCheck className="text-white text-lg" />
              : mode === 'confirm' ? <FaCheckCircle className="text-white text-lg" />
              : mode === 'checkin' ? <FaSignInAlt className="text-white text-lg" />
              : <FaSignOutAlt className="text-white text-lg" />}
            <div>
              <p className="text-white font-primary text-base leading-tight">
                {step === 99
                  ? mode === 'checkin' ? 'Checked In' : 'Checked Out'
                  : mode === 'confirm' ? 'Confirm Booking'
                  : mode === 'checkin' ? 'Check-In'
                  : 'Check-Out'}
              </p>
              <p className="text-white/70 text-xs">{booking.guest_name} · {booking.room_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* step dots */}
            {step !== 99 && totalSteps > 1 && (
              <div className="flex gap-1.5">
                {stepLabels.map((_, i) => (
                  <span key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    i + 1 < visibleStep ? 'bg-white' : i + 1 === visibleStep ? 'bg-white ring-2 ring-white/40' : 'bg-white/30'
                  }`} />
                ))}
              </div>
            )}
            <button onClick={onClose} className="text-white/70 hover:text-white transition-colors">
              <FaTimes />
            </button>
          </div>
        </div>

        {/* Step label strip */}
        {step !== 99 && totalSteps > 1 && (
          <div className={`border-b px-5 py-1.5 flex gap-4 text-[10px] font-tertiary uppercase tracking-[1.5px] shrink-0
            ${mode === 'checkin' ? 'bg-green-50 border-green-100' : 'bg-blue-50 border-blue-100'}`}>
            {stepLabels.map((lbl, i) => (
              <span key={lbl} className={i + 1 === visibleStep
                ? (mode === 'checkin' ? 'text-green-600 font-bold' : 'text-blue-600 font-bold')
                : 'text-gray-300'}>
                {i + 1}. {lbl}
              </span>
            ))}
          </div>
        )}

        {/* Booking summary bar */}
        <div className="bg-gray-50 border-b border-gray-100 px-5 py-2 flex flex-wrap gap-4 text-xs text-gray-500 shrink-0">
          <span><span className="text-gray-300 mr-1">Code</span><strong className="font-mono text-gray-700">{booking.confirmation_code}</strong></span>
          <span><span className="text-gray-300 mr-1">Dates</span>{booking.check_in} → {booking.check_out}</span>
          <span><span className="text-gray-300 mr-1">Nights</span>{booking.nights}</span>
          <span><span className="text-gray-300 mr-1">Total</span><strong className="text-accent">${total.toFixed(2)}</strong></span>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4">

          {/* ── CONFIRM ── */}
          {mode === 'confirm' && step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                  <FaCheckCircle className="text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Confirm this booking?</p>
                  <p className="text-xs text-gray-400">This will change the status from Pending → Confirmed</p>
                </div>
              </div>
              <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 space-y-2 text-sm">
                {[
                  ['Guest',    booking.guest_name],
                  ['Email',    booking.guest_email || '—'],
                  ['Room',     `${booking.room_name} (#${booking.room})`],
                  ['Check-In', booking.check_in],
                  ['Check-Out',booking.check_out],
                  ['Total',    `$${total.toFixed(2)}`],
                  ['Payment',  alreadyPaid ? 'Paid' : 'Pay on Arrival'],
                ].map(([l, v]) => (
                  <div key={l} className="flex justify-between">
                    <span className="text-gray-400">{l}</span>
                    <span className={`font-semibold ${l==='Payment' && !alreadyPaid ? 'text-amber-600' : 'text-gray-700'}`}>{v}</span>
                  </div>
                ))}
              </div>
              {!alreadyPaid && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-700">
                  <FaMoneyBillWave className="shrink-0" />
                  Payment will be collected at check-in.
                </div>
              )}
            </div>
          )}

          {/* ── CHECK-IN: Step 1 — payment (only if unpaid) ── */}
          {mode === 'checkin' && !alreadyPaid && step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <FaMoneyBillWave className="text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Collect Payment</p>
                  <p className="text-xs text-gray-400">Pay on Arrival booking — collect before check-in</p>
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm text-amber-800 font-semibold">Amount Due</span>
                  <span className="font-primary text-2xl text-amber-700">${total.toFixed(2)}</span>
                </div>
                <div className="text-xs text-amber-600 space-y-0.5 border-t border-amber-200 pt-2">
                  <div className="flex justify-between"><span>Room rate × {booking.nights}n</span><span>${subtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Tax (15%)</span><span>${tax.toFixed(2)}</span></div>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Payment method</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {([
                    ['cash',     '💵 Cash'],
                    ['card',     '💳 Card / POS'],
                    ['bank',     '🏦 Bank Transfer'],
                    ['telebirr', '📱 Telebirr'],
                    ['company',  '🏢 Credit Bill (Pay Later)'],
                  ] as const).map(([m, label]) => (
                    <button key={m} type="button" onClick={() => setPayMethod(m)}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors ${
                        payMethod === m
                          ? (m === 'company' ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-accent bg-accent/10 text-accent')
                          : 'border-gray-200 text-gray-500 hover:border-accent/50'
                      }`}>
                      {label}
                    </button>
                  ))}
                </div>
                {(payMethod === 'bank' || payMethod === 'telebirr') && (
                  <input value={payRef} onChange={e => setPayRef(e.target.value)}
                    placeholder="Transaction / Receipt Ref #"
                    className="mt-2 w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent" />
                )}
                {payMethod === 'company' && (
                  <div className="mt-2.5 bg-purple-50/70 border border-purple-200 rounded-xl p-3 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-purple-800">Company Credit Bill — Pay Later</p>
                    {savedCompanyList.length > 0 && (
                      <select
                        value={savedCompanyList.some(c => c.name === creditCompany) ? creditCompany : ''}
                        onChange={e => {
                          const found = savedCompanyList.find(c => c.name === e.target.value);
                          if (found) { setCreditCompany(found.name); if (found.tin) setCreditTin(found.tin); }
                        }}
                        className="w-full border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-gray-700 focus:outline-none focus:border-purple-500">
                        <option value="">— Pick Saved Company —</option>
                        {savedCompanyList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                      </select>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <input value={creditCompany} onChange={e => setCreditCompany(e.target.value)}
                        placeholder="Company Name *"
                        className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                      <input value={creditTin} onChange={e => setCreditTin(e.target.value)}
                        placeholder="TIN / Tax ID"
                        className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                      <input value={payRef} onChange={e => setPayRef(e.target.value)}
                        placeholder="PO / LPO / Approval Ref #"
                        className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                      <input value={creditAuthBy} onChange={e => setCreditAuthBy(e.target.value)}
                        placeholder="Authorized By"
                        className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        {([7, 15, 30, 60] as const).map(d => (
                          <button key={d} type="button" onClick={() => applyCreditTerms(d)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              creditTerms === d ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-purple-700 border-purple-200'
                            }`}>
                            Net {d}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-purple-700">Due:</span>
                        <input type="date" value={creditDueDate} onChange={e => setCreditDueDate(e.target.value)}
                          className="border border-purple-200 rounded-lg px-2 py-1 text-[11px] bg-white focus:outline-none focus:border-purple-500" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors
                ${payConfirmed ? (payMethod === 'company' ? 'border-purple-400 bg-purple-50' : 'border-green-400 bg-green-50') : 'border-gray-200 hover:border-green-300'}`}>
                <input type="checkbox" checked={payConfirmed} onChange={e => setPayConfirmed(e.target.checked)}
                  className={`w-4 h-4 cursor-pointer ${payMethod === 'company' ? 'accent-purple-600' : 'accent-green-500'}`} />
                <span className={`text-sm font-semibold ${payConfirmed ? (payMethod === 'company' ? 'text-purple-800' : 'text-green-700') : 'text-gray-500'}`}>
                  {payMethod === 'company'
                    ? (payConfirmed
                        ? `✓ Post $${total.toFixed(2)} as Credit Bill${creditCompany ? ` to ${creditCompany}` : ''} (Due ${creditDueDate})`
                        : `Approve Credit Bill / Company Pay Later ($${total.toFixed(2)})`)
                    : (payConfirmed ? `✓ $${total.toFixed(2)} collected via ${payMethod}` : 'Confirm payment collected')}
                </span>
              </label>
            </div>
          )}

          {/* ── CHECK-IN: Registration + Arrival time ── */}
          {mode === 'checkin' && step === regStep && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <FaIdCard className="text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800 flex items-center gap-2">
                    Guest Registration
                    {hasSavedReg && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                        ✓ Pre-filled
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400">
                    {hasSavedReg ? 'Loaded from booking — verify or edit if needed' : 'Record arrival time and ID details'}
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Arrival Time</label>
                <input type="time" value={arrivalTime} onChange={e => setArrivalTime(e.target.value)}
                  className={`w-full border border-gray-200 rounded-xl px-4 py-2.5 text-xl font-primary text-center outline-none ${theme.ring} transition-colors`} />
                <p className="text-center text-[10px] text-gray-400 mt-1">{todayFull()}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">ID Type</label>
                  <select value={idType} onChange={e => setIdType(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-green-400 bg-white">
                    {['Passport','National ID',"Driver's License",'Residence Permit'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">ID Number</label>
                  <input value={idNumber} onChange={e => setIdNumber(e.target.value)} placeholder="e.g. EP1234567"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-green-400" />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Nationality</label>
                  <select value={nationality} onChange={e => setNationality(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-green-400 bg-white">
                    <option value="">— Select Nationality —</option>
                    {ALL_NATIONALITIES.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── CHECK-IN: Signature ── */}
          {mode === 'checkin' && step === sigStep && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                  <FaPen className="text-purple-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Guest Signature</p>
                  <p className="text-xs text-gray-400">Guest acknowledges hotel terms & conditions</p>
                </div>
              </div>
              <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs text-gray-500 space-y-1">
                <p className="font-semibold text-gray-700 mb-1">Terms acknowledged on signing:</p>
                <p>• Check-out time is 12:00 noon. Late check-out subject to charges.</p>
                <p>• Smoking is not permitted in any room.</p>
                <p>• Guest is responsible for any damage to hotel property.</p>
                <p>• Lost room key/card: $10 replacement fee.</p>
                <p>• Hotel not liable for loss of valuables not deposited at front desk.</p>
              </div>
              <div className="relative bg-white border-2 border-dashed border-gray-200 rounded-xl" style={{ touchAction: 'none' }}>
                <canvas ref={canvasRef} width={460} height={140}
                  className="w-full h-[140px] rounded-xl cursor-crosshair touch-none block"
                  onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onMouseLeave={stopDraw}
                  onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={stopDraw} />
                {sigEmpty && (
                  <p className="absolute inset-0 flex items-center justify-center text-gray-300 text-sm pointer-events-none select-none">
                    Guest signs here
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between">
                <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1.5px]">{booking.guest_name} · {new Date().toLocaleDateString('en-GB')}</p>
                <button onClick={clearSig}
                  className="flex items-center gap-1.5 text-[10px] text-gray-400 hover:text-red-500 border border-gray-200 hover:border-red-300 px-3 py-1.5 rounded-lg transition-colors font-tertiary uppercase tracking-[1.5px]">
                  <FaEraser className="text-[9px]" /> Clear
                </button>
              </div>
            </div>
          )}

          {/* ── CHECK-OUT: Step 1 — payment ── */}
          {mode === 'checkout' && step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${alreadyPaid ? 'bg-green-100' : 'bg-amber-100'}`}>
                  <FaMoneyBillWave className={alreadyPaid ? 'text-green-600' : 'text-amber-600'} />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Payment Status</p>
                  <p className="text-xs text-gray-400">Verify all charges are settled before departure</p>
                </div>
              </div>
              {alreadyPaid && folioExtra === 0 && roomServiceDue === 0 ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                        <FaCheck className="text-white text-sm" />
                      </div>
                      <div>
                        <p className="font-semibold text-green-800">Fully paid — Verified</p>
                        <p className="text-xs text-green-700 mt-0.5">All room, folio, and room-service charges are settled.</p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-green-700 shrink-0">$0.00 due</span>
                  </div>
                  <div className="bg-white/80 rounded-lg border border-green-200/70 p-3 text-xs space-y-1.5">
                    <div className="flex justify-between text-gray-600">
                      <span>Room rate × {booking.nights} night{booking.nights !== 1 ? 's' : ''}</span>
                      <span className="font-medium">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Tax &amp; Service (15%)</span>
                      <span className="font-medium">${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Extra folio charges</span>
                      <span className="font-medium">{folioLoading ? 'Checking…' : '$0.00'}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Room Service / Restaurant</span>
                      <span className="font-medium">{folioLoading ? 'Checking…' : '$0.00'}</span>
                    </div>
                    <div className="flex justify-between font-bold text-gray-800 border-t border-green-200 pt-1.5 mt-1">
                      <span>Grand Total</span>
                      <span>${grandTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-green-700">
                      <span>Total Paid (at booking / check-in)</span>
                      <span>− ${total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-green-800 border-t border-green-200 pt-1.5">
                      <span>Balance Due</span>
                      <span>$0.00</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-green-700/80 flex items-center justify-between">
                    <span>Ref: <strong className="font-mono">{booking.confirmation_code}</strong></span>
                    <span>Status: <strong className="uppercase">{booking.payment_status}</strong></span>
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FaExclamationTriangle className="text-amber-500" />
                      <p className="text-sm font-semibold text-amber-800">
                        {folioLoading ? 'Calculating balance…' : 'Amount due at check-out'}
                      </p>
                    </div>
                    <p className="text-3xl font-primary text-amber-700 mb-3">
                      {folioLoading ? '…' : `$${amountDue.toFixed(2)}`}
                    </p>
                    <div className="text-xs text-amber-600 space-y-0.5 border-t border-amber-200 pt-2">
                      <div className="flex justify-between"><span>Room rate × {booking.nights}n</span><span>${subtotal.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span>Tax (15%)</span><span>${tax.toFixed(2)}</span></div>
                      {alreadyPaid && (
                        <div className="flex justify-between text-green-700 font-semibold"><span>Paid at check-in</span><span>− ${total.toFixed(2)}</span></div>
                      )}
                      {folioExtra > 0 && (
                        <div className="flex justify-between font-semibold border-t border-amber-200 pt-1 mt-1">
                          <span>Extra folio charges ({folioCharges.length} item{folioCharges.length !== 1 ? 's' : ''})</span>
                          <span>${folioExtra.toFixed(2)}</span>
                        </div>
                      )}
                      {roomServiceDue > 0 && (
                        <div className="flex justify-between font-semibold text-red-700 border-t border-amber-200 pt-1 mt-1">
                          <span>Unpaid Room Service ({unpaidRoomOrders.length} order{unpaidRoomOrders.length !== 1 ? 's' : ''})</span>
                          <span>${roomServiceDue.toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                    {/* Folio charge lines */}
                    {(folioCharges.length > 0 || unpaidRoomOrders.length > 0) && (
                      <div className="mt-3 space-y-1 border-t border-amber-200 pt-2">
                        {folioCharges.map(fc => (
                          <div key={fc.id} className="flex justify-between text-xs text-amber-700">
                            <span className="truncate max-w-[70%]">{fc.description}</span>
                            <span className="font-semibold">${parseFloat(fc.amount).toFixed(2)}</span>
                          </div>
                        ))}
                        {unpaidRoomOrders.map(ro => (
                          <div key={`rs-${ro.id}`} className="flex justify-between text-xs text-red-700">
                            <span className="truncate max-w-[70%]">🍽 Room Service #{ro.id} ({ro.status})</span>
                            <span className="font-semibold">${parseFloat(String(ro.total_amount ?? ro.total ?? 0)).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Payment method</p>
                      <div className="flex gap-1">
                        {([['full', 'Full Pay'], ['partial', 'Partial Pay']] as const).map(([m, lbl]) => (
                          <button key={m} type="button" onClick={() => setPaySplitMode(m)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              paySplitMode === m ? 'bg-accent text-white border-accent' : 'bg-white text-gray-500 border-gray-200'
                            }`}>
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {([
                        ['cash',     '💵 Cash'],
                        ['card',     '💳 Card / POS'],
                        ['bank',     '🏦 Bank Transfer'],
                        ['telebirr', '📱 Telebirr'],
                        ['company',  '🏢 Credit Bill (Pay Later)'],
                      ] as const).map(([m, label]) => (
                        <button key={m} type="button" onClick={() => setPayMethod(m)}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors ${
                            payMethod === m
                              ? (m === 'company' ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-accent bg-accent/10 text-accent')
                              : 'border-gray-200 text-gray-500 hover:border-accent/50'
                          }`}>
                          {label}
                        </button>
                      ))}
                    </div>
                    {(payMethod === 'bank' || payMethod === 'telebirr') && (
                      <input value={payRef} onChange={e => setPayRef(e.target.value)}
                        placeholder="Transaction / Receipt Ref #"
                        className="mt-2 w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent" />
                    )}
                    {payMethod === 'company' && (
                      <div className="mt-2.5 bg-purple-50/70 border border-purple-200 rounded-xl p-3 space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-purple-800">Company Credit Bill — Pay Later</p>
                        {savedCompanyList.length > 0 && (
                          <select
                            value={savedCompanyList.some(c => c.name === creditCompany) ? creditCompany : ''}
                            onChange={e => {
                              const found = savedCompanyList.find(c => c.name === e.target.value);
                              if (found) { setCreditCompany(found.name); if (found.tin) setCreditTin(found.tin); }
                            }}
                            className="w-full border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-gray-700 focus:outline-none focus:border-purple-500">
                            <option value="">— Pick Saved Company —</option>
                            {savedCompanyList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                          </select>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <input value={creditCompany} onChange={e => setCreditCompany(e.target.value)}
                            placeholder="Company Name *"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                          <input value={creditTin} onChange={e => setCreditTin(e.target.value)}
                            placeholder="TIN / Tax ID"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                          <input value={payRef} onChange={e => setPayRef(e.target.value)}
                            placeholder="PO / LPO / Approval Ref #"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                          <input value={creditAuthBy} onChange={e => setCreditAuthBy(e.target.value)}
                            placeholder="Authorized By"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                        </div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1">
                            {([7, 15, 30, 60] as const).map(d => (
                              <button key={d} type="button" onClick={() => applyCreditTerms(d)}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  creditTerms === d ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-purple-700 border-purple-200'
                                }`}>
                                Net {d}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-purple-700">Due:</span>
                            <input type="date" value={creditDueDate} onChange={e => setCreditDueDate(e.target.value)}
                              className="border border-purple-200 rounded-lg px-2 py-1 text-[11px] bg-white focus:outline-none focus:border-purple-500" />
                          </div>
                        </div>
                      </div>
                    )}
                    {paySplitMode === 'partial' && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 bg-gray-50 border border-gray-200 rounded-xl p-2.5">
                        <div>
                          <label className="text-[9px] font-bold uppercase text-gray-400 block mb-1">Paying Now ($)</label>
                          <input type="number" min={0} max={amountDue} step="0.01" value={partialPayAmt}
                            onChange={e => setPartialPayAmt(e.target.value)}
                            placeholder="0.00"
                            className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                        </div>
                        <div className="flex flex-col justify-center text-right">
                          <span className="text-[9px] font-bold uppercase text-gray-400">Remaining Due</span>
                          <span className="font-bold text-sm text-amber-700">${remainingDue.toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors
                    ${payConfirmed ? (payMethod === 'company' ? 'border-purple-400 bg-purple-50' : 'border-green-400 bg-green-50') : 'border-gray-200 hover:border-amber-300'}`}>
                    <input type="checkbox" checked={payConfirmed} onChange={e => setPayConfirmed(e.target.checked)}
                      className={`w-4 h-4 cursor-pointer ${payMethod === 'company' ? 'accent-purple-600' : 'accent-green-500'}`} />
                    <span className={`text-sm font-semibold ${payConfirmed ? (payMethod === 'company' ? 'text-purple-800' : 'text-green-700') : 'text-gray-500'}`}>
                      {payMethod === 'company'
                        ? (payConfirmed
                            ? `✓ Post $${amountDue.toFixed(2)} as Credit Bill${creditCompany ? ` to ${creditCompany}` : ''} (Due ${creditDueDate})`
                            : `Approve Credit Bill / Company Pay Later ($${amountDue.toFixed(2)})`)
                        : (payConfirmed
                            ? `✓ $${payingNow.toFixed(2)} settled via ${payMethod}${remainingDue > 0 ? ` ($${remainingDue.toFixed(2)} remaining)` : ''}`
                            : `Confirm $${payingNow.toFixed(2)} payment collected`)}
                    </span>
                  </label>
                </>
              )}
            </div>
          )}

          {/* ── CHECK-OUT: Step 2 — departure time ── */}
          {mode === 'checkout' && step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <FaClock className="text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Departure Time</p>
                  <p className="text-xs text-gray-400">Record the actual departure time</p>
                </div>
              </div>
              <input type="time" value={departureTime} onChange={e => setDepartureTime(e.target.value)}
                className={`w-full border border-gray-200 rounded-xl px-4 py-3 text-2xl font-primary text-center outline-none ${theme.ring} transition-colors`} />
              <p className="text-center text-[10px] text-gray-400">{todayFull()}</p>
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 space-y-1.5 text-xs">
                {[['Guest', booking.guest_name],['Room', booking.room_name],['Stay', `${booking.check_in} → ${booking.check_out}`],['Room Total', `$${total.toFixed(2)}`],
                  ...(folioExtra > 0 ? [['Extra Charges', `$${folioExtra.toFixed(2)}`],['Grand Total', `$${grandTotal.toFixed(2)}`]] : [])
                ].map(([l,v]) => (
                  <div key={l} className="flex justify-between"><span className="text-blue-400">{l}</span><strong className={`text-blue-700 ${l==='Grand Total' ? 'text-base text-accent' : ''}`}>{v}</strong></div>
                ))}
              </div>
            </div>
          )}

          {/* ── RECEIPT / FOLIO (step 99) ── */}
          {step === 99 && (
            <div>
              <div className="flex items-center justify-between gap-4 mb-4 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${mode==='checkin' ? 'bg-green-100' : 'bg-blue-100'}`}>
                    {mode==='checkin' ? <FaSignInAlt className="text-green-600 text-lg" /> : <FaDoorOpen className="text-blue-600 text-lg" />}
                  </div>
                  <div>
                    <p className="font-primary text-lg text-gray-900 leading-tight">{mode==='checkin' ? 'Guest Checked In' : 'Guest Checked Out'}</p>
                    <p className="text-xs text-gray-400">{todayFull()} at {mode==='checkin' ? arrivalTime : departureTime}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <button type="button"
                    onClick={() => {
                      const payload = {
                        confirmation_code: booking.confirmation_code,
                        status: mode === 'checkin' ? 'checked-in' : 'checked-out',
                        guest: { name: booking.guest_name, email: booking.guest_email, phone: booking.guest_phone },
                        stay: { room: booking.room_name, room_id: booking.room, unit: booking.assigned_unit_number, check_in: booking.check_in, check_out: booking.check_out, nights: booking.nights },
                        billing: { subtotal, tax, folio_extra: folioExtra, room_service_due: roomServiceDue, grand_total: grandTotal, amount_due: amountDue, pre_paid: alreadyPaid, payment_confirmed: payConfirmed, method: payMethod },
                        folio_charges: folioCharges,
                        unpaid_room_orders: unpaidRoomOrders,
                        exported_at: new Date().toISOString(),
                      };
                      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
                      const a = document.createElement('a'); a.href = url; a.download = `folio_${booking.confirmation_code}.json`; a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}
                    className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-white text-gray-700 border border-gray-200 hover:border-accent hover:text-accent">
                    <FaDownload className="text-[9px]" /> Save JSON
                  </button>
                  <button type="button"
                    onClick={() => {
                      const txt = [
                        `BLOOM ADDIS HOTEL — ${mode === 'checkin' ? 'Registration Card' : 'Departure Folio'}`,
                        `Confirmation: ${booking.confirmation_code}`,
                        `Guest: ${booking.guest_name} (${booking.guest_email || '—'})`,
                        `Room: ${booking.room_name} | ${booking.check_in} → ${booking.check_out} (${booking.nights}N)`,
                        `Grand Total: $${grandTotal.toFixed(2)} | Balance Due: $${payConfirmed ? '0.00' : amountDue.toFixed(2)}`,
                      ].join('\n');
                      navigator.clipboard?.writeText(txt).catch(() => {});
                    }}
                    className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-white text-gray-700 border border-gray-200 hover:border-accent hover:text-accent">
                    Copy Summary
                  </button>
                </div>
              </div>

              {/* Printable receipt — 2-column modern layout */}
              <div ref={receiptRef} className="border border-gray-200 rounded-xl overflow-hidden text-sm">
                <div className="bg-gray-800 px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-white font-primary text-base">Bloom Addis Hotel</p>
                    <p className="text-gray-400 text-xs">{mode==='checkin' ? 'Guest Registration Card' : 'Official Departure Folio & Statement'}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-300 bg-white/10 px-3 py-1 rounded-lg">{booking.confirmation_code}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100">
                  {/* Left: Guest & Stay Details */}
                  <div className="px-5 py-4 space-y-2">
                  {[
                    ['Confirmation',  booking.confirmation_code],
                    ['Guest',         booking.guest_name],
                    ['Email',         booking.guest_email || '—'],
                    ['Phone',         booking.guest_phone || '—'],
                    ['Room',          `${booking.room_name} (#${booking.room})`],
                    ['Check-In',      booking.check_in],
                    ['Check-Out',     booking.check_out],
                    ['Duration',      `${booking.nights} night${booking.nights!==1?'s':''}`],
                    ['Guests',        `${booking.adults}A${booking.kids>0?` + ${booking.kids}C`:''}`],
                    ...(mode==='checkin' ? [
                      ['Arrival Time',  arrivalTime],
                      ...(idNumber ? [['ID Type', idType],['ID Number', idNumber]] : []),
                      ...(nationality ? [['Nationality', nationality]] : []),
                    ] : [
                      ['Departure',     departureTime],
                    ]),
                    ...(booking.special_requests ? [['Special Requests', booking.special_requests]] : []),
                  ].map(([l,v]) => (
                    <div key={l} className="flex justify-between text-xs border-b border-gray-50 pb-1.5">
                      <span className="text-gray-400">{l}</span>
                      <span className={`font-semibold text-gray-700 text-right max-w-[58%] ${l==='Confirmation'?'font-mono':''}`}>{v}</span>
                    </div>
                  ))}
                  </div>
                  {/* Right: Billing & A4 Statement */}
                  <div className="bg-gray-50 px-5 py-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Billing &amp; A4 Statement</p>
                    <div className="flex items-center gap-1.5">
                      <button type="button"
                        onClick={() => {
                          const rows = [
                            ['Description', 'Amount ($)'],
                            [`Room Rate x ${booking.nights}N`, subtotal.toFixed(2)],
                            ['Tax & Service (15%)', tax.toFixed(2)],
                            ...folioCharges.map(fc => [fc.description, parseFloat(fc.amount).toFixed(2)]),
                            ['Grand Total', grandTotal.toFixed(2)],
                            ...(alreadyPaid ? [['Pre-paid', `-${total.toFixed(2)}`]] : []),
                            ...(mode === 'checkout' ? [[payConfirmed ? `Settled (${payMethod})` : 'Balance Due', amountDue.toFixed(2)]] : []),
                          ];
                          const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
                          const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
                          const a = document.createElement('a'); a.href = url; a.download = `statement_${booking.confirmation_code}.csv`; a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        }}
                        className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">
                        <FaDownload className="text-[9px]" /> Export CSV
                      </button>
                      <button type="button"
                        onClick={() => {
                          const win = window.open('', '_blank', 'width=840,height=1050');
                          if (!win) return;
                          let idx = 1;
                          const itemRows = [
                            `<tr>
                              <td style="text-align:center">${idx++}</td>
                              <td><span class="badge">Room</span></td>
                              <td>${booking.room_name} — ${booking.nights} night${booking.nights!==1?'s':''} × $${parseFloat(booking.price_per_night).toFixed(2)}</td>
                              <td>${booking.check_in}</td>
                              <td style="text-align:right">$${subtotal.toFixed(2)}</td>
                            </tr>`,
                            ...folioCharges.map(fc =>
                              `<tr>
                                <td style="text-align:center">${idx++}</td>
                                <td><span class="badge">${CAT_LABEL[fc.category as FolioCategory] ?? fc.category}</span></td>
                                <td>${fc.description}</td>
                                <td>${new Date(fc.charged_at).toLocaleDateString('en-GB')}</td>
                                <td style="text-align:right">$${parseFloat(fc.amount).toFixed(2)}</td>
                              </tr>`
                            ),
                            ...unpaidRoomOrders.map(ro =>
                              `<tr>
                                <td style="text-align:center">${idx++}</td>
                                <td><span class="badge">Room Service</span></td>
                                <td>Order #${ro.id} (${ro.status})</td>
                                <td>${ro.created_at ? new Date(ro.created_at).toLocaleDateString('en-GB') : '—'}</td>
                                <td style="text-align:right">$${parseFloat(String(ro.total_amount ?? ro.total ?? 0)).toFixed(2)}</td>
                              </tr>`
                            ),
                          ].join('');
                          const issuedAt = new Date().toLocaleString('en-GB');
                          win.document.write(`<!DOCTYPE html><html><head><title>A4 Tax Invoice & Folio - ${booking.confirmation_code}</title>
                            <style>
                              @page { size: A4 portrait; margin: 12mm; }
                              * { box-sizing: border-box; }
                              body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; max-width: 186mm; margin: 0 auto; padding: 16px; }
                              .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #c9a050; padding-bottom: 14px; margin-bottom: 16px; }
                              .brand { font-size: 22px; font-weight: 900; color: #1a2744; letter-spacing: 1px; margin: 0; }
                              .tag { font-size: 10px; color: #9a7121; text-transform: uppercase; letter-spacing: 2px; font-weight: 700; margin: 2px 0 6px; }
                              .hinfo { font-size: 11px; color: #475569; line-height: 1.5; }
                              .inv-box { text-align: right; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 8px; }
                              .inv-title { font-size: 12px; font-weight: 800; color: #1a2744; text-transform: uppercase; letter-spacing: 1px; }
                              .inv-code { font-family: monospace; font-size: 14px; font-weight: 800; color: #9a7121; margin: 3px 0; }
                              .inv-date { font-size: 10px; color: #64748b; }
                              .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
                              .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; font-size: 11.5px; line-height: 1.6; }
                              .card-ttl { font-size: 9.5px; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; font-weight: 800; margin-bottom: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; }
                              table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                              th { background: #1a2744; color: #fff; padding: 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; text-align: left; }
                              td { padding: 8px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
                              .badge { display: inline-block; padding: 2px 7px; border-radius: 99px; font-size: 9.5px; font-weight: 700; background: #e2e8f0; color: #1e293b; text-transform: uppercase; }
                              .summary-wrap { display: flex; justify-content: flex-end; margin-top: 14px; }
                              .summary { width: 290px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; font-size: 12px; }
                              .srow { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid #f1f5f9; }
                              .srow.grand { background: #1a2744; color: #fff; font-size: 14px; font-weight: 800; padding: 9px 12px; }
                              .srow.paid { color: #15803d; font-weight: 700; background: #f0fdf4; }
                              .srow.due { color: #92400e; font-weight: 800; background: #fffbeb; font-size: 13px; border-top: 1px solid #fde68a; }
                              .notes { margin-top: 14px; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; font-size: 11px; color: #475569; }
                              .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; margin-top: 38px; }
                              .sig { border-top: 1px solid #475569; padding-top: 6px; font-size: 11px; color: #475569; text-align: center; }
                              .ftr { margin-top: 28px; padding-top: 10px; border-top: 2px solid #c9a050; text-align: center; font-size: 10px; color: #64748b; line-height: 1.6; }
                              @media print { body { padding: 0; } }
                            </style></head><body>
                            <div class="hdr">
                              <div>
                                <h1 class="brand">BLOOM ADDIS HOTEL</h1>
                                <div class="tag">Luxury · Tradition · Excellence</div>
                                <div class="hinfo">
                                  Bole Road, Addis Ababa, Ethiopia<br/>
                                  Tel: +251 11 551 7777 · Email: info@bloomaddishotel.com<br/>
                                  Web: www.bloomaddishotel.com
                                </div>
                              </div>
                              <div class="inv-box">
                                <div class="inv-title">${mode === 'checkin' ? 'Registration Card' : 'Tax Invoice &amp; Folio'}</div>
                                <div class="inv-code">${booking.confirmation_code}</div>
                                <div class="inv-date">Issued: ${issuedAt}</div>
                                <div class="inv-date">Booking ID: #${booking.id}</div>
                              </div>
                            </div>

                            <div class="meta">
                              <div class="card">
                                <div class="card-ttl">Guest Information</div>
                                <div><strong>Name:</strong> ${booking.guest_name}</div>
                                <div><strong>Email:</strong> ${booking.guest_email || '—'}</div>
                                <div><strong>Phone:</strong> ${booking.guest_phone || '—'}</div>
                                <div><strong>Guests:</strong> ${booking.adults} Adult${booking.adults!==1?'s':''}${booking.kids?` + ${booking.kids} Child${booking.kids!==1?'ren':''}`:''}</div>
                              </div>
                              <div class="card">
                                <div class="card-ttl">Stay Details</div>
                                <div><strong>Room:</strong> ${booking.room_name}${booking.assigned_unit_number ? ` · Unit ${booking.assigned_unit_number}` : ''}</div>
                                <div><strong>Check-In:</strong> ${booking.check_in} ${mode==='checkin'?arrivalTime:''}</div>
                                <div><strong>Check-Out:</strong> ${booking.check_out} ${mode==='checkout'?departureTime:''}</div>
                                <div><strong>Duration:</strong> ${booking.nights} Night${booking.nights!==1?'s':''} · <strong>Status:</strong> ${(mode==='checkin'?'CHECKED IN':'CHECKED OUT')}</div>
                              </div>
                            </div>

                            <table>
                              <thead>
                                <tr>
                                  <th style="width:36px;text-align:center">#</th>
                                  <th style="width:110px">Category</th>
                                  <th>Service / Description</th>
                                  <th style="width:90px">Date</th>
                                  <th style="width:100px;text-align:right">Amount (USD)</th>
                                </tr>
                              </thead>
                              <tbody>${itemRows}</tbody>
                            </table>

                            <div class="summary-wrap">
                              <div class="summary">
                                <div class="srow"><span>Room Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
                                <div class="srow"><span>Extra Services &amp; Folio</span><span>$${(folioExtra + roomServiceDue).toFixed(2)}</span></div>
                                <div class="srow"><span>VAT &amp; Service Tax (15%)</span><span>$${tax.toFixed(2)}</span></div>
                                <div class="srow grand"><span>GRAND TOTAL</span><span>$${grandTotal.toFixed(2)}</span></div>
                                ${alreadyPaid ? `<div class="srow paid"><span>Pre-Paid / Check-In</span><span>− $${total.toFixed(2)}</span></div>` : ''}
                                ${payConfirmed ? `<div class="srow paid"><span>Paid at Check-Out (${payMethod.toUpperCase()})</span><span>− $${payingNow.toFixed(2)}</span></div>` : ''}
                                <div class="srow due"><span>BALANCE DUE</span><span>$${payConfirmed ? remainingDue.toFixed(2) : amountDue.toFixed(2)}</span></div>
                              </div>
                            </div>

                            ${booking.special_requests ? `<div class="notes"><strong>Registration Details &amp; Notes:</strong> ${booking.special_requests}</div>` : ''}

                            <div class="sigs">
                              <div class="sig">Guest Signature &amp; Date</div>
                              <div class="sig">Authorized Front Desk / Cashier</div>
                            </div>

                            <div class="ftr">
                              <strong>Thank you for staying with Bloom Addis Hotel!</strong><br/>
                              Bole Road, Addis Ababa, Ethiopia · +251 11 551 7777 · info@bloomaddishotel.com · www.bloomaddishotel.com<br/>
                              This is a computer-generated official folio statement. Retain for your records.
                            </div>
                            </body></html>`);
                          win.document.close(); win.focus(); setTimeout(() => win.print(), 350);
                        }}
                        className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg bg-gray-800 text-white hover:bg-gray-900">
                        <FaPrint className="text-[9px]" /> Print A4 / PDF
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-gray-500"><span>Room rate × {booking.nights}n</span><span>${subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between text-gray-500"><span>Tax &amp; Service (15%)</span><span>${tax.toFixed(2)}</span></div>
                    {folioCharges.map(fc => (
                      <div key={fc.id} className="flex justify-between text-amber-700"><span>{fc.description}</span><span>${parseFloat(fc.amount).toFixed(2)}</span></div>
                    ))}
                    <div className="flex justify-between font-bold text-gray-800 border-t border-gray-200 pt-1.5 mt-1 text-sm">
                      <span>Grand Total</span><span className="text-accent">${grandTotal.toFixed(2)}</span>
                    </div>
                    {alreadyPaid && (
                      <div className="flex justify-between text-green-700 font-semibold"><span>Pre-paid</span><span>−${total.toFixed(2)}</span></div>
                    )}
                    {mode === 'checkout' && (
                      <div className="flex justify-between font-bold text-gray-900">
                        <span>{payConfirmed ? `Settled (${payMethod})` : 'Balance Due'}</span>
                        <span>${amountDue.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-2">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                      (alreadyPaid && folioExtra === 0 && roomServiceDue === 0) || payConfirmed ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                    }`}>
                      {alreadyPaid && folioExtra === 0 && roomServiceDue === 0 ? '✓ Pre-paid at booking'
                        : payConfirmed ? `✓ $${amountDue.toFixed(2)} settled via ${payMethod}`
                        : `⚠ $${amountDue.toFixed(2)} balance outstanding`}
                    </span>
                  </div>
                </div>
                </div>{/* /2-col grid */}
                {/* Signature */}
                {sigUrl && (
                  <div className="px-5 py-3 border-t border-gray-100">
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Guest Signature</p>
                    <div className="border border-gray-200 rounded-lg p-2 bg-gray-50 inline-block">
                      <img src={sigUrl} alt="Signature" className="h-14 object-contain" />
                    </div>
                    <p className="text-[10px] text-gray-300 mt-1">{booking.guest_name} · {new Date().toLocaleDateString('en-GB')}</p>
                  </div>
                )}
                {/* Footer */}
                <div className="px-5 py-3 border-t border-gray-100 text-center">
                  {mode === 'checkin'
                    ? <><p className="text-[10px] text-gray-300">Welcome to Bloom Addis Hotel.</p>
                        <p className="text-[10px] text-gray-300">Wi-Fi: <strong className="text-gray-500">BloomGuest2026</strong> · Check-out: 12:00 noon</p></>
                    : <><p className="text-[10px] text-gray-300">Thank you for staying with us.</p>
                        <p className="text-[10px] text-gray-300">We hope to welcome you again soon.</p></>
                  }
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 mt-3">
              <FaExclamationTriangle className="shrink-0" /> {error}
            </div>
          )}
        </div>

        {/* Footer buttons */}
        <div className="px-5 py-3.5 border-t border-gray-100 flex gap-3 shrink-0">
          {step !== 99 ? (
            <>
              {step > 1
                ? <button onClick={() => setStep(s => s - 1)}
                    className="border border-gray-200 text-gray-400 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                    ← Back
                  </button>
                : <button onClick={onClose}
                    className="border border-gray-200 text-gray-400 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                    Cancel
                  </button>
              }
              <button
                onClick={next}
                disabled={saving || !canNext()}
                className={`flex-1 ${theme.btn} disabled:opacity-40 text-white font-tertiary uppercase tracking-[2px] text-xs py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2`}>
                {saving && <FaSync className="animate-spin text-[9px]" />}
                {nextLabel()}
              </button>
            </>
          ) : (
            <>
              <button onClick={handlePrint}
                className="flex items-center gap-2 border border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                <FaPrint className="text-[10px]" /> Print
              </button>
              <button onClick={onClose}
                className={`flex-1 ${theme.btn} text-white font-tertiary uppercase tracking-[2px] text-xs py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2`}>
                <FaCheck className="text-[10px]" /> Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminBookings() {
  const { bookings: ctxBookings, currentAdmin } = useBooking();
  const isDemoMode = !localStorage.getItem('abh_access_token') && !!currentAdmin;

  const [bookings,        setBookings]        = useState<B[]>([]);
  const [totalCount,      setTotalCount]      = useState(0);
  const [loading,         setLoading]         = useState(true);
  const [fetchError,      setFetchError]      = useState<string|null>(null);
  const [stats,           setStats]           = useState<AdminDashboardStats|null>(null);
  // ── Folio summary (loaded alongside bookings) ──────────────────────────────
  const [folioSummary, setFolioSummary] = useState<{
    inHouseWithCharges: number;
    totalExtraCharges:  number;
    totalGrandTotal:    number;
    unpaidFolioCount:   number;
  } | null>(null);
  const [lastRefreshed,   setLastRefreshed]   = useState<Date|null>(null);

  // Filters
  const [search,            setSearch]            = useState('');
  const [filter,            setFilter]            = useState('checked-in');
  const [payFilter,         setPayFilter]         = useState('');
  const [dateFrom,          setDateFrom]          = useState('');
  const [dateTo,            setDateTo]            = useState('');
  const [checkOutFrom,      setCheckOutFrom]      = useState('');
  const [checkOutTo,        setCheckOutTo]        = useState('');
  const [bookedFrom,        setBookedFrom]        = useState('');
  const [bookedTo,          setBookedTo]          = useState('');
  const [roomSearch,        setRoomSearch]        = useState('');  // room name/number filter
  const [roomIdFilter,      setRoomIdFilter]      = useState('');
  const [minPrice,          setMinPrice]          = useState('');
  const [maxPrice,          setMaxPrice]          = useState('');
  const [minNights,         setMinNights]         = useState('');
  const [maxNights,         setMaxNights]         = useState('');
  const [minAdults,         setMinAdults]         = useState('');
  const [hasKids,           setHasKids]           = useState<'' | 'true' | 'false'>('');
  const [hasFolio,          setHasFolio]          = useState<'' | 'true' | 'false'>('');
  const [overdueOnly,       setOverdueOnly]       = useState(false);
  const [bookingTypeFilter, setBookingTypeFilter] = useState('');
  const [ordering,          setOrdering]          = useState('-created_at');
  const [page,              setPage]              = useState(1);
  const [pageSize,          setPageSize]          = useState(10);

  const clearAllFilters = () => {
    setSearch('');
    setFilter('');
    setPayFilter('');
    setDateFrom('');
    setDateTo('');
    setCheckOutFrom('');
    setCheckOutTo('');
    setBookedFrom('');
    setBookedTo('');
    setRoomSearch('');
    setRoomIdFilter('');
    setMinPrice('');
    setMaxPrice('');
    setMinNights('');
    setMaxNights('');
    setMinAdults('');
    setHasKids('');
    setHasFolio('');
    setOverdueOnly(false);
    setBookingTypeFilter('');
    setPage(1);
  };

  // UI
  const { rooms } = useRoomContext();
  const [showFilters,     setShowFilters]     = useState(false);
  const [viewMode,        setViewMode]        = useState<'table'|'cards'>('table');
  const [showAnalytics,   setShowAnalytics]   = useState(false);
  const [drawerBookingId, setDrawerBookingId] = useState<number|null>(null);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'overview'|'folio'>('overview');
  const [showNewBooking,  setShowNewBooking]  = useState(false);

  // Quick action modal
  const [qaTarget, setQaTarget] = useState<B | null>(null);
  const [qaMode,   setQaMode]   = useState<QAMode>('confirm');
  const openQA = (b: B, mode: QAMode) => { setQaTarget(b); setQaMode(mode); };
  const closeQA = () => setQaTarget(null);
  const doneQA  = () => { fetchBookings(); api.fetchAdminDashboard().then(setStats).catch(() => {}); };

  // Bulk
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkRunning, setBulkRunning] = useState(false);

  const toggleSelect = (id: number) =>
    setSelectedIds(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  const selectAll  = () => setSelectedIds(new Set(bookings.map(b => b.id)));
  const selectNone = () => setSelectedIds(new Set());
  const allSelected = bookings.length > 0 && selectedIds.size === bookings.length;

  const runBulkAction = async (action: string) => {
    if (!selectedIds.size) return;
    setBulkRunning(true);
    try {
      const ids = Array.from(selectedIds);
      if (action === 'confirm') {
        await Promise.all(ids.filter(id => bookings.find(x => x.id===id)?.status==='pending').map(id => api.updateBookingStatus(id, { status: 'confirmed' })));
      } else if (action === 'checkin') {
        await Promise.all(ids.filter(id => bookings.find(x => x.id===id)?.status==='confirmed').map(id => api.updateBookingStatus(id, { status: 'checked-in' })));
      } else if (action === 'cancel') {
        await Promise.all(ids.filter(id => ['pending','confirmed'].includes(bookings.find(x => x.id===id)?.status??'')).map(id => api.updateBookingStatus(id, { status: 'cancelled' })));
      } else if (action === 'delete') {
        await Promise.all(ids.map(id => api.deleteBooking(id)));
      }
      setSelectedIds(new Set());
      fetchBookings();
      api.fetchAdminDashboard().then(setStats).catch(() => {});
    } finally { setBulkRunning(false); }
  };

  const searchTimer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setPage(1), 400);
  };

  const fetchBookings = useCallback(async () => {
    setLoading(true); setFetchError(null);
    if (isDemoMode) {
      const mapped = ctxBookings.map(b => ({
        id: parseInt(b.id)||0, room: b.roomId, room_name: b.roomName, room_image: b.roomImage,
        guest: null, guest_name: b.guestName, guest_email: b.guestEmail, guest_phone: b.guestPhone,
        special_requests: b.specialRequests, check_in: b.checkIn, check_out: b.checkOut,
        nights: b.nights, price_per_night: String(b.pricePerNight), total_price: String(b.totalPrice),
        adults: b.adults, kids: b.kids, status: b.status, payment_status: b.paymentStatus,
        confirmation_code: b.confirmationCode, created_at: b.createdAt, updated_at: b.createdAt,
      } as B));
      setBookings(mapped); setTotalCount(mapped.length); setLastRefreshed(new Date()); setLoading(false);
      return;
    }
    try {
      const result = await api.fetchAdminBookings({
        search:         search.trim() || undefined,
        room_search:    roomSearch.trim() || undefined,
        room_id:        roomIdFilter || undefined,
        status:         filter || undefined,
        payment_status: payFilter || undefined,
        check_in_from:  dateFrom || undefined,
        check_in_to:    dateTo || undefined,
        check_out_from: checkOutFrom || undefined,
        check_out_to:   checkOutTo || undefined,
        booked_from:    bookedFrom || undefined,
        booked_to:      bookedTo || undefined,
        min_price:      minPrice || undefined,
        max_price:      maxPrice || undefined,
        min_nights:     minNights || undefined,
        max_nights:     maxNights || undefined,
        min_adults:     minAdults || undefined,
        has_kids:       hasKids || undefined,
        has_folio:      hasFolio || undefined,
        overdue:        overdueOnly ? 'true' : undefined,
        booking_type:   bookingTypeFilter || undefined,
        ordering, page, page_size: pageSize,
      });
      const items = result.results ?? (result as unknown as B[]);
      setBookings(Array.isArray(items) ? items : []);
      setTotalCount(result.count ?? (Array.isArray(items) ? items.length : 0));
      setLastRefreshed(new Date());
    } catch (err: unknown) {
      const e = err as { status?: number };
      if (e?.status === 401) setFetchError('Session expired — please log out and log in again.');
      else if (e?.status === 403) setFetchError('Access denied — your account cannot view bookings.');
      else setFetchError('Could not load bookings. Check that the backend server is running.');
      setBookings([]);
    } finally { setLoading(false); }
    // Also fetch folio summary for in-house bookings
    try {
      const inHouseResp = await api.fetchAdminBookings({ status: 'checked-in', page_size: 100 });
      const inHouseList = inHouseResp.results ?? [];
      // Fetch folio for each in-house booking (up to 10 to avoid hammering)
      const folioResults = await Promise.allSettled(
        inHouseList.slice(0, 10).map(b => api.fetchFolioCharges(b.id))
      );
      let totalExtra = 0;
      let totalGrand = 0;
      let withCharges = 0;
      let unpaidCount = 0;
      folioResults.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          const extra = parseFloat(r.value.folio_charges);
          const grand = parseFloat(r.value.grand_total);
          if (extra > 0) withCharges++;
          if (extra > 0 && inHouseList[i]?.payment_status === 'unpaid') unpaidCount++;
          totalExtra += extra;
          totalGrand += grand;
        }
      });
      setFolioSummary({ inHouseWithCharges: withCharges, totalExtraCharges: totalExtra, totalGrandTotal: totalGrand, unpaidFolioCount: unpaidCount });
    } catch { /* folio summary is best-effort */ }
  }, [
    search, roomSearch, roomIdFilter, filter, payFilter,
    dateFrom, dateTo, checkOutFrom, checkOutTo, bookedFrom, bookedTo,
    minPrice, maxPrice, minNights, maxNights, minAdults,
    hasKids, hasFolio, overdueOnly, bookingTypeFilter,
    ordering, page, pageSize, isDemoMode, ctxBookings,
  ]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'abh_new_booking_ts') { setPage(1); setFilter(''); setSearch(''); setRoomSearch(''); fetchBookings(); api.fetchAdminDashboard().then(setStats).catch(() => {}); }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [fetchBookings]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (page===1 && !search && !roomSearch && !filter && !payFilter && !dateFrom && !dateTo) fetchBookings();
    }, 30_000);
    return () => clearInterval(interval);
  }, [fetchBookings, page, search, filter, payFilter, dateFrom, dateTo]);

  useEffect(() => {
    api.fetchAdminDashboard().then(setStats).catch(() => {});
    const interval = setInterval(() => api.fetchAdminDashboard().then(setStats).catch(() => {}), 60_000);
    return () => clearInterval(interval);
  }, []);

  const totalPages = Math.ceil(totalCount / pageSize);

  const handleSort = (field: string) => {
    setOrdering(prev => prev===field ? `-${field}` : prev===`-${field}` ? '-created_at' : field);
    setPage(1);
  };
  const SortIcon = ({ field }: { field: string }) => {
    if (ordering===field)        return <FaSortUp   className="text-[9px] inline ml-0.5 text-accent" />;
    if (ordering===`-${field}`)  return <FaSortDown className="text-[9px] inline ml-0.5 text-accent" />;
    return <FaSort className="text-[9px] inline ml-0.5 text-gray-300" />;
  };

  const exportCSV = async () => {
    try {
      const result = await api.fetchAdminBookings({
        search:         search.trim() || undefined,
        room_search:    roomSearch.trim() || undefined,
        room_id:        roomIdFilter || undefined,
        status:         filter || undefined,
        payment_status: payFilter || undefined,
        check_in_from:  dateFrom || undefined,
        check_in_to:    dateTo || undefined,
        check_out_from: checkOutFrom || undefined,
        check_out_to:   checkOutTo || undefined,
        booked_from:    bookedFrom || undefined,
        booked_to:      bookedTo || undefined,
        min_price:      minPrice || undefined,
        max_price:      maxPrice || undefined,
        min_nights:     minNights || undefined,
        max_nights:     maxNights || undefined,
        min_adults:     minAdults || undefined,
        has_kids:       hasKids || undefined,
        has_folio:      hasFolio || undefined,
        overdue:        overdueOnly ? 'true' : undefined,
        booking_type:   bookingTypeFilter || undefined,
        ordering, page_size: 5000,
      });
      const all = result.results ?? (result as unknown as B[]);
      const rows = [
        ['Code','Guest','Email','Phone','Room','Room ID','Check-In','Check-Out','Nights','Adults','Kids','Rate/Night','Total','Status','Payment','Booked On'],
        ...all.map(b => [b.confirmation_code, b.guest_name, b.guest_email, b.guest_phone,
          b.room_name, b.room, b.check_in, b.check_out, b.nights, b.adults, b.kids,
          b.price_per_night, b.total_price, b.status, b.payment_status, b.created_at.slice(0,10)]),
      ];
      const csv = rows.map(r => r.map(c => `"${String(c??'').replace(/"/g,'""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = `bookings-${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
    } catch { /* silent */ }
  };

  const activeFilterItems: { key: string; label: string; onRemove: () => void }[] = [
    ...(filter ? [{ key: 'status', label: `Status: ${STATUS_META[filter as BookingStatus]?.label ?? filter}`, onRemove: () => { setFilter(''); setPage(1); } }] : []),
    ...(payFilter ? [{ key: 'pay', label: `Payment: ${PAY_META[payFilter as PaymentStatus]?.label ?? payFilter}`, onRemove: () => { setPayFilter(''); setPage(1); } }] : []),
    ...(overdueOnly ? [{ key: 'overdue', label: 'Overdue Checkout', onRemove: () => { setOverdueOnly(false); setPage(1); } }] : []),
    ...(hasFolio ? [{ key: 'folio', label: hasFolio === 'true' ? 'Has Folio Charges' : 'No Folio Charges', onRemove: () => { setHasFolio(''); setPage(1); } }] : []),
    ...(bookingTypeFilter ? [{ key: 'btype', label: `Type: ${bookingTypeFilter}`, onRemove: () => { setBookingTypeFilter(''); setPage(1); } }] : []),
    ...(roomIdFilter ? [{ key: 'roomId', label: `Room: ${rooms.find(r => String(r.id) === roomIdFilter)?.name ?? `#${roomIdFilter}`}`, onRemove: () => { setRoomIdFilter(''); setPage(1); } }] : []),
    ...(roomSearch ? [{ key: 'roomSearch', label: `Room #: "${roomSearch}"`, onRemove: () => { setRoomSearch(''); setPage(1); } }] : []),
    ...(dateFrom || dateTo ? [{ key: 'ci', label: `Check-In: ${dateFrom || '…'} → ${dateTo || '…'}`, onRemove: () => { setDateFrom(''); setDateTo(''); setPage(1); } }] : []),
    ...(checkOutFrom || checkOutTo ? [{ key: 'co', label: `Check-Out: ${checkOutFrom || '…'} → ${checkOutTo || '…'}`, onRemove: () => { setCheckOutFrom(''); setCheckOutTo(''); setPage(1); } }] : []),
    ...(bookedFrom || bookedTo ? [{ key: 'booked', label: `Booked: ${bookedFrom || '…'} → ${bookedTo || '…'}`, onRemove: () => { setBookedFrom(''); setBookedTo(''); setPage(1); } }] : []),
    ...(minPrice || maxPrice ? [{ key: 'price', label: `Price: $${minPrice || '0'}–$${maxPrice || '∞'}`, onRemove: () => { setMinPrice(''); setMaxPrice(''); setPage(1); } }] : []),
    ...(minNights || maxNights ? [{ key: 'nights', label: `Stay: ${minNights || '1'}–${maxNights || '∞'}N`, onRemove: () => { setMinNights(''); setMaxNights(''); setPage(1); } }] : []),
    ...(minAdults ? [{ key: 'adults', label: `${minAdults}+ Adults`, onRemove: () => { setMinAdults(''); setPage(1); } }] : []),
    ...(hasKids ? [{ key: 'kids', label: hasKids === 'true' ? 'With Kids' : 'Adults Only', onRemove: () => { setHasKids(''); setPage(1); } }] : []),
    ...(search ? [{ key: 'search', label: `"${search}"`, onRemove: () => { setSearch(''); setPage(1); } }] : []),
  ];
  const activeFilters = activeFilterItems.map(i => i.label);

  // ── Stats data ────────────────────────────────────────────────────────────
  const todayStr = new Date().toLocaleDateString('en-CA');
  const STAT_CHIPS: { label: string; val: string | number; bg: string; text: string; border: string; badge?: string; active?: boolean; fn: () => void }[] = [
    { label: 'Total',       val: stats?.total_bookings ?? '—',                                         bg: 'bg-blue-50',   text: 'text-blue-600',   border: 'border-blue-200',   active: activeFilterItems.length === 0, fn: clearAllFilters },
    { label: 'Pending',     val: stats?.pending ?? '—',                                                bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-200',  active: filter === 'pending' && !dateFrom && !checkOutFrom && !overdueOnly, fn: () => { setFilter('pending'); setDateFrom(''); setDateTo(''); setCheckOutFrom(''); setCheckOutTo(''); setOverdueOnly(false); setPage(1); } },
    { label: 'Confirmed',   val: stats?.status_breakdown?.confirmed ?? '—',                            bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-200',  active: filter === 'confirmed' && !dateFrom && !checkOutFrom && !overdueOnly, fn: () => { setFilter('confirmed'); setDateFrom(''); setDateTo(''); setCheckOutFrom(''); setCheckOutTo(''); setOverdueOnly(false); setPage(1); } },
    { label: 'In House',    val: stats?.in_house ?? '—',                                               bg: 'bg-sky-50',    text: 'text-sky-700',    border: 'border-sky-200',    active: filter === 'checked-in' && !dateFrom && !checkOutFrom && !overdueOnly, fn: () => { setFilter('checked-in'); setDateFrom(''); setDateTo(''); setCheckOutFrom(''); setCheckOutTo(''); setOverdueOnly(false); setPage(1); } },
    { label: 'Arriving',    val: stats?.arrivals_today ?? '—',  badge: 'Today',                        bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-300', active: filter === 'confirmed' && dateFrom === todayStr && dateTo === todayStr, fn: () => { setFilter('confirmed'); setDateFrom(todayStr); setDateTo(todayStr); setCheckOutFrom(''); setCheckOutTo(''); setOverdueOnly(false); setPage(1); } },
    { label: 'Departing',   val: stats?.departures_today ?? '—', badge: 'Today',                       bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-300', active: filter === 'checked-in' && checkOutFrom === todayStr && checkOutTo === todayStr, fn: () => { setFilter('checked-in'); setDateFrom(''); setDateTo(''); setCheckOutFrom(todayStr); setCheckOutTo(todayStr); setOverdueOnly(false); setPage(1); } },
    { label: 'Checked Out', val: stats?.status_breakdown?.['checked-out'] ?? '—',                      bg: 'bg-gray-50',   text: 'text-gray-600',   border: 'border-gray-200',   active: filter === 'checked-out' && !dateFrom && !checkOutFrom && !overdueOnly, fn: () => { setFilter('checked-out'); setDateFrom(''); setDateTo(''); setCheckOutFrom(''); setCheckOutTo(''); setOverdueOnly(false); setPage(1); } },
    { label: 'Cancelled',   val: stats?.status_breakdown?.cancelled ?? '—',                            bg: 'bg-red-50',    text: 'text-red-600',    border: 'border-red-200',    active: filter === 'cancelled' && !dateFrom && !checkOutFrom && !overdueOnly, fn: () => { setFilter('cancelled'); setDateFrom(''); setDateTo(''); setCheckOutFrom(''); setCheckOutTo(''); setOverdueOnly(false); setPage(1); } },
    { label: 'Revenue',     val: stats ? ('$' + (stats.total_revenue / 1000).toFixed(1) + 'k') : '—',  bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200', fn: () => setShowAnalytics(a => !a) },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-[1440px] mx-auto space-y-3">

        {/* ══ HEADER ══════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl px-5 py-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-tertiary uppercase tracking-[5px] text-[9px] text-accent">Bloom Addis Hotel</p>
                </div>
                <h1 className="font-primary text-xl text-gray-900 leading-tight">Reservations</h1>
              </div>
              <p className="text-[11px] text-gray-400 border-l border-gray-100 pl-3 hidden sm:block">
                {loading
                  ? 'Synchronising…'
                  : `${activeFilterItems.length > 0 && stats?.total_bookings != null
                      ? `${totalCount.toLocaleString()} of ${stats.total_bookings.toLocaleString()} matching`
                      : `${totalCount.toLocaleString()} total`}${lastRefreshed ? ` · updated ${lastRefreshed.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}` : ''}`
                }
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
              <button onClick={() => setShowAnalytics(a => !a)}
                className={`flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[2px] px-3 py-2 border rounded-lg transition-colors ${
                  showAnalytics ? 'border-accent bg-accent/5 text-accent' : 'border-gray-200 text-gray-500 hover:border-accent hover:text-accent'
                }`}>
                <FaChartBar className="text-[9px]" /> Analytics
              </button>
              <button onClick={fetchBookings} disabled={loading}
                className="flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[2px] px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:border-accent hover:text-accent transition-colors disabled:opacity-40">
                <FaSync className={`text-[9px] ${loading?'animate-spin':''}`} /> Refresh
              </button>
              <button onClick={exportCSV}
                className="flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[2px] px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:border-accent hover:text-accent transition-colors">
                <FaDownload className="text-[9px]" /> Export CSV
              </button>
              <button onClick={() => setShowNewBooking(true)}
                className="flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[2px] px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors font-bold">
                <FaPlus className="text-[9px]" /> New Booking
              </button>
            </div>
          </div>
        </div>

        {/* Demo banner */}
        {isDemoMode && (
          <div className="flex items-center gap-4 px-5 py-4 bg-amber-50 border border-amber-200 rounded-2xl">
            <FaSync className="text-amber-500 text-sm shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-amber-800 text-sm">Demo Mode — Showing cached data only</p>
              <p className="text-xs text-amber-600 mt-0.5">Log in with real credentials to access live records.</p>
            </div>
            <a href="/admin/login" onClick={() => { localStorage.removeItem('abh_access_token'); localStorage.removeItem('abh_refresh_token'); localStorage.removeItem('abh_user'); }}
              className="text-xs font-bold font-tertiary uppercase tracking-[2px] px-4 py-2 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-colors shrink-0">
              Re-login
            </a>
          </div>
        )}

        {/* ══ STATS STRIP ═════════════════════════════════════════════════════ */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <div className="flex gap-2 min-w-max">
            {STAT_CHIPS.map(({ label, val, bg, text, border, badge, active, fn }) => (
              <button key={label} onClick={fn}
                className={`flex items-center gap-2 px-3 py-2 bg-white border rounded-xl shadow-sm hover:shadow-md transition-all hover:scale-[1.02] text-left shrink-0 ${border} ${active ? 'ring-2 ring-accent/40 ring-offset-1' : ''}`}>
                <p className={`font-bold text-base leading-none ${text}`}>{val}</p>
                <div>
                  <p className="font-tertiary uppercase tracking-[1px] text-[9px] text-gray-400 leading-tight">{label}</p>
                  {badge && <span className={`text-[8px] font-bold uppercase tracking-[1px] px-1.5 py-0.5 rounded-full ${text} bg-current/10`} style={{ backgroundColor: 'transparent' }}>
                    <span className={`inline-block px-1.5 py-0.5 rounded-full text-[8px] font-bold ${text} bg-white border ${border}`}>{badge}</span>
                  </span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ══ FOLIO CHARGES STRIP (Compact 1-row bar) ═════════════════════════ */}
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl px-4 py-2 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 shrink-0">
            <FaReceipt className="text-accent text-xs" />
            <span className="font-tertiary uppercase tracking-[2px] text-[9px] text-gray-400 font-bold">
              Live Folio
            </span>
          </div>
          <span className="w-px h-4 bg-gray-200 hidden sm:block" />
          <div className="flex items-center gap-2 flex-wrap flex-1">
            <button onClick={() => { setFilter('checked-in'); setPage(1); }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-blue-200 rounded-lg text-[11px] hover:bg-blue-100/70 transition-colors">
              <FaHotel className="text-blue-500 text-[10px]" />
              <span className="font-bold text-blue-700">{folioSummary?.inHouseWithCharges ?? '—'}</span>
              <span className="text-blue-500 text-[10px]">w/ Charges</span>
            </button>
            <button onClick={() => { setFilter('checked-in'); setPage(1); }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-[11px] hover:bg-amber-100/70 transition-colors">
              <FaConciergeBell className="text-amber-500 text-[10px]" />
              <span className="font-bold text-amber-700">{folioSummary ? `$${folioSummary.totalExtraCharges.toFixed(2)}` : '—'}</span>
              <span className="text-amber-500 text-[10px]">Extra</span>
            </button>
            <button onClick={() => { setFilter('checked-in'); setPage(1); }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-50 border border-green-200 rounded-lg text-[11px] hover:bg-green-100/70 transition-colors">
              <FaMoneyBillWave className="text-green-500 text-[10px]" />
              <span className="font-bold text-green-700">{folioSummary ? `$${folioSummary.totalGrandTotal.toFixed(2)}` : '—'}</span>
              <span className="text-green-600 text-[10px]">Folio Total</span>
            </button>
            <button onClick={() => { setFilter('checked-in'); setPayFilter('unpaid'); setPage(1); }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 border border-red-200 rounded-lg text-[11px] hover:bg-red-100/70 transition-colors">
              <FaExclamationTriangle className="text-red-400 text-[10px]" />
              <span className="font-bold text-red-600">{folioSummary?.unpaidFolioCount ?? '—'}</span>
              <span className="text-red-500 text-[10px]">Unpaid</span>
            </button>
          </div>
          <button onClick={() => { setFilter('checked-in'); setPage(1); }}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-accent/10 border border-accent/20 rounded-lg hover:bg-accent/15 transition-colors text-[10px] font-tertiary uppercase tracking-[1px] text-accent font-bold shrink-0">
            In-House Folios <FaChevronRight className="text-[8px]" />
          </button>
        </div>

        {/* ══ RESERVATIONS ANALYTICS ══════════════════════════════════════════ */}
        {showAnalytics && (() => {
          const totalRev    = bookings.reduce((s, b) => s + (parseFloat(b.total_price) || 0), 0);
          const paidCount   = bookings.filter(b => b.payment_status === 'paid').length;
          const paidRev     = bookings.filter(b => b.payment_status === 'paid').reduce((s, b) => s + (parseFloat(b.total_price) || 0), 0);
          const totalNights = bookings.reduce((s, b) => s + (b.nights || 0), 0);
          const avgNights   = bookings.length ? (totalNights / bookings.length).toFixed(1) : '0.0';
          const adr         = totalNights > 0 ? (totalRev / totalNights).toFixed(2) : '0.00';
          const avgBooking  = bookings.length ? (totalRev / bookings.length).toFixed(2) : '0.00';
          const collRate    = bookings.length ? Math.round((paidCount / bookings.length) * 100) : 0;

          const sb = stats?.status_breakdown ?? {};
          const statusRows = [
            { key: 'confirmed',   label: 'Confirmed',   count: sb.confirmed ?? 0,       color: 'bg-green-500'  },
            { key: 'checked-in',  label: 'In House',    count: sb['checked-in'] ?? 0,   color: 'bg-blue-500'   },
            { key: 'checked-out', label: 'Checked Out', count: sb['checked-out'] ?? 0,  color: 'bg-gray-400'   },
            { key: 'pending',     label: 'Pending',     count: sb.pending ?? 0,         color: 'bg-amber-400'  },
            { key: 'cancelled',   label: 'Cancelled',   count: sb.cancelled ?? 0,       color: 'bg-red-400'    },
          ];
          const sbTotal = statusRows.reduce((s, r) => s + r.count, 0) || 1;

          const roomMap = new Map<string, { name: string; count: number; rev: number }>();
          bookings.forEach(b => {
            const rName = b.room_name || rooms.find(r => r.id === b.room)?.name || `Room #${b.room}`;
            const cur = roomMap.get(rName) ?? { name: rName, count: 0, rev: 0 };
            cur.count += 1;
            cur.rev += parseFloat(b.total_price) || 0;
            roomMap.set(rName, cur);
          });
          const topRooms = Array.from(roomMap.values()).sort((a, b) => b.rev - a.rev).slice(0, 4);

          return (
            <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <FaChartBar className="text-accent text-sm" />
                  <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-gray-500 font-bold">
                    Reservations Analytics
                  </p>
                </div>
                <span className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">
                  Based on {bookings.length} loaded · {stats?.total_bookings ?? totalCount} total
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* 1. Status Breakdown */}
                <div className="bg-gray-50/70 rounded-xl p-3.5 border border-gray-100">
                  <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-2">Status Distribution</p>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-gray-200 mb-3">
                    {statusRows.filter(r => r.count > 0).map(r => (
                      <div key={r.key} className={r.color} style={{ width: `${(r.count / sbTotal) * 100}%` }} title={`${r.label}: ${r.count}`} />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                    {statusRows.map(r => (
                      <button key={r.key} onClick={() => { setFilter(r.key as BookingStatus); setPage(1); }}
                        className="flex items-center justify-between hover:text-accent transition-colors text-left">
                        <span className="flex items-center gap-1.5 text-gray-600">
                          <span className={`w-2 h-2 rounded-full ${r.color}`} />
                          {r.label}
                        </span>
                        <span className="font-semibold text-gray-800">{r.count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Stay & Revenue Metrics */}
                <div className="bg-gray-50/70 rounded-xl p-3.5 border border-gray-100 grid grid-cols-2 gap-2.5">
                  <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                    <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">Avg. Daily Rate</p>
                    <p className="font-bold text-base text-accent">${adr}</p>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                    <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">Avg. Stay</p>
                    <p className="font-bold text-base text-gray-800">{avgNights} nights</p>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                    <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">Avg. Booking</p>
                    <p className="font-bold text-base text-gray-800">${avgBooking}</p>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                    <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">Paid Rate</p>
                    <p className="font-bold text-base text-emerald-600">{collRate}% <span className="text-[10px] font-normal text-gray-400">(${paidRev.toLocaleString(undefined,{maximumFractionDigits:0})})</span></p>
                  </div>
                </div>

                {/* 3. Top Rooms */}
                <div className="bg-gray-50/70 rounded-xl p-3.5 border border-gray-100">
                  <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-2">Top Rooms (Page)</p>
                  {topRooms.length === 0 ? (
                    <p className="text-xs text-gray-400 py-4 text-center">No room data</p>
                  ) : (
                    <div className="space-y-1.5">
                      {topRooms.map(r => (
                        <div key={r.name} className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-gray-100">
                          <span className="font-medium text-gray-700 truncate max-w-[140px]">{r.name}</span>
                          <span className="text-gray-400 text-[10px]">{r.count}×</span>
                          <span className="font-bold text-emerald-600">${r.rev.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ══ SEARCH + DEEP FILTER PANEL ══════════════════════════════════════ */}
        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">

          {/* ── Top search bar ── */}
          <div className="px-5 py-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center border-b border-gray-100">
            {/* Search */}
            <div className="relative flex-1 min-w-0">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
              <input
                value={search}
                onChange={e => handleSearchChange(e.target.value)}
                placeholder="Search guest, company, ID/passport, confirmation code, room…"
                className="w-full border border-gray-200 rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
              />
              {search && (
                <button onClick={() => { setSearch(''); setPage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                  <FaTimes className="text-xs" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {/* Deep filter toggle */}
              <button onClick={() => setShowFilters(v => !v)}
                className={`flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] px-4 py-2.5 border rounded-xl transition-colors
                  ${showFilters ? 'border-accent bg-accent text-white shadow-sm' : 'border-gray-200 text-gray-500 hover:border-accent hover:text-accent'}`}>
                <FaFilter className="text-[9px]" />
                {showFilters ? 'Hide Filters' : 'Deep Filter'}
                {activeFilters.length > 0 && (
                  <span className={`w-5 h-5 text-[10px] font-bold flex items-center justify-center rounded-full
                    ${showFilters ? 'bg-white text-accent' : 'bg-accent text-white'}`}>
                    {activeFilters.length}
                  </span>
                )}
              </button>

              {/* View toggle */}
              <div className="flex border border-gray-200 rounded-xl overflow-hidden">
                {(['table','cards'] as const).map(v => (
                  <button key={v} onClick={() => setViewMode(v)}
                    className={`px-3 py-2.5 text-xs font-tertiary uppercase tracking-[2px] capitalize transition-colors
                      ${viewMode===v ? 'bg-accent text-white' : 'text-gray-400 hover:text-gray-600'}`}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Deep filter drawer ── */}
          {showFilters && (
            <div className="bg-gray-50/80 border-b border-gray-100 px-5 py-4 space-y-4">
              {/* Header + Clear All */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-500 flex items-center gap-2">
                    <FaFilter className="text-accent" /> Advanced Filters
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-500">
                    {totalCount} matching
                  </span>
                </div>
                {activeFilterItems.length > 0 && (
                  <button onClick={clearAllFilters}
                    className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 font-bold border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg transition-colors bg-white">
                    <FaTimes className="text-[9px]" /> Clear All ({activeFilterItems.length})
                  </button>
                )}
              </div>

              {/* Quick Front-Desk Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pb-3 border-b border-gray-200/70">
                <span className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mr-1">Quick Presets:</span>
                {[
                  { label: 'All Bookings', fn: () => clearAllFilters() },
                  { label: 'In House', fn: () => { clearAllFilters(); setFilter('checked-in'); } },
                  { label: 'Overdue Check-Out', fn: () => { clearAllFilters(); setOverdueOnly(true); } },
                  { label: 'Arrivals Today', fn: () => { clearAllFilters(); setFilter('confirmed'); setDateFrom(todayStr); setDateTo(todayStr); } },
                  { label: 'Departures Today', fn: () => { clearAllFilters(); setFilter('checked-in'); setCheckOutFrom(todayStr); setCheckOutTo(todayStr); } },
                  { label: 'Unpaid', fn: () => { clearAllFilters(); setPayFilter('unpaid'); } },
                  { label: 'Credit Bills', fn: () => { clearAllFilters(); setPayFilter('credit'); } },
                  { label: 'With Extra Folio', fn: () => { clearAllFilters(); setHasFolio('true'); } },
                  { label: 'With Kids', fn: () => { clearAllFilters(); setHasKids('true'); } },
                  { label: 'Long Stay (4+ N)', fn: () => { clearAllFilters(); setMinNights('4'); } },
                  { label: 'Corporate', fn: () => { clearAllFilters(); setBookingTypeFilter('Corporate'); } },
                ].map(p => (
                  <button key={p.label} onClick={p.fn}
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold border border-gray-200 bg-white text-gray-600 hover:border-accent hover:text-accent hover:bg-accent/5 transition-colors">
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Row 1: Status, Payment, Booking Type & Flags */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Booking Status */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-2">Booking Status</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['',...Object.keys(STATUS_META)] as (BookingStatus|'')[]).map(s => {
                      const m = s ? STATUS_META[s as BookingStatus] : null;
                      const active = filter === s;
                      return (
                        <button key={s||'all'} onClick={() => { setFilter(s as string); setOverdueOnly(false); setPage(1); }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all
                            ${active
                              ? (m ? `${m.bg} ${m.text} ${m.border} shadow-sm` : 'bg-gray-800 text-white border-gray-800')
                              : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}>
                          {s ? m!.label : 'All'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Status */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-2">Payment Status</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['',...Object.keys(PAY_META)] as (PaymentStatus|'')[]).map(s => {
                      const m = s ? PAY_META[s as PaymentStatus] : null;
                      const active = payFilter === s;
                      return (
                        <button key={s||'all'} onClick={() => { setPayFilter(s as string); setPage(1); }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all
                            ${active
                              ? (m ? `${m.bg} ${m.text} ${m.border} shadow-sm` : 'bg-gray-800 text-white border-gray-800')
                              : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}>
                          {s ? m!.label : 'All'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Booking Type */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-2">Booking Type / Tag</label>
                  <select value={bookingTypeFilter} onChange={e => { setBookingTypeFilter(e.target.value); setPage(1); }}
                    className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-accent">
                    <option value="">All Types</option>
                    <option value="Reservation">Reservation</option>
                    <option value="Guaranteed">Guaranteed</option>
                    <option value="Waiting List">Waiting List</option>
                    <option value="Direct Check-In">Direct Check-In</option>
                    <option value="Corporate">Corporate / Company</option>
                    <option value="Walk-In">Walk-In</option>
                  </select>
                </div>

                {/* Extra Flags */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400 mb-2">Special Flags</label>
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => { setOverdueOnly(v => !v); setPage(1); }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                        overdueOnly ? 'bg-red-600 text-white border-red-600 shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:border-red-300 hover:text-red-600'
                      }`}>
                      Overdue Out
                    </button>
                    <button onClick={() => { setHasFolio(v => v === 'true' ? '' : 'true'); setPage(1); }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                        hasFolio === 'true' ? 'bg-amber-600 text-white border-amber-600 shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:border-amber-300 hover:text-amber-700'
                      }`}>
                      Has Folio
                    </button>
                    <button onClick={() => { setHasFolio(v => v === 'false' ? '' : 'false'); setPage(1); }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                        hasFolio === 'false' ? 'bg-gray-700 text-white border-gray-700 shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
                      }`}>
                      No Folio
                    </button>
                    <button onClick={() => { setHasKids(v => v === 'true' ? '' : 'true'); setPage(1); }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                        hasKids === 'true' ? 'bg-violet-600 text-white border-violet-600 shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:border-violet-300 hover:text-violet-600'
                      }`}>
                      With Kids
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 2: Date Ranges (Check-In, Check-Out, Booked On) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                {/* Check-In Date Range */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Check-In Range</label>
                    {(dateFrom || dateTo) && (
                      <button onClick={() => { setDateFrom(''); setDateTo(''); setPage(1); }} className="text-[9px] text-red-400 hover:text-red-600 font-bold">Clear</button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }}
                      className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent text-gray-600 bg-white" />
                    <span className="text-gray-300 text-xs font-bold">→</span>
                    <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }}
                      className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent text-gray-600 bg-white" />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(() => {
                      const d = new Date();
                      const yest = new Date(d.getTime() - 86400000).toLocaleDateString('en-CA');
                      const weekAgo = new Date(d.getTime() - 7 * 86400000).toLocaleDateString('en-CA');
                      const monthStart = `${todayStr.slice(0, 7)}-01`;
                      const last30 = new Date(d.getTime() - 30 * 86400000).toLocaleDateString('en-CA');
                      return [
                        ['Today', todayStr, todayStr],
                        ['Yesterday', yest, yest],
                        ['Last 7d', weekAgo, todayStr],
                        ['This Month', monthStart, todayStr],
                        ['Last 30d', last30, todayStr],
                      ].map(([label, from, to]) => (
                        <button key={label} onClick={() => { setDateFrom(from); setDateTo(to); setPage(1); }}
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all
                            ${dateFrom === from && dateTo === to ? 'bg-violet-600 text-white border-violet-600' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-violet-300 hover:text-violet-600'}`}>
                          {label}
                        </button>
                      ));
                    })()}
                  </div>
                </div>

                {/* Check-Out Date Range */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Check-Out Range</label>
                    {(checkOutFrom || checkOutTo) && (
                      <button onClick={() => { setCheckOutFrom(''); setCheckOutTo(''); setPage(1); }} className="text-[9px] text-red-400 hover:text-red-600 font-bold">Clear</button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input type="date" value={checkOutFrom} onChange={e => { setCheckOutFrom(e.target.value); setPage(1); }}
                      className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent text-gray-600 bg-white" />
                    <span className="text-gray-300 text-xs font-bold">→</span>
                    <input type="date" value={checkOutTo} onChange={e => { setCheckOutTo(e.target.value); setPage(1); }}
                      className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent text-gray-600 bg-white" />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(() => {
                      const d = new Date();
                      const tmrw = new Date(d.getTime() + 86400000).toLocaleDateString('en-CA');
                      const yest = new Date(d.getTime() - 86400000).toLocaleDateString('en-CA');
                      const next7 = new Date(d.getTime() + 7 * 86400000).toLocaleDateString('en-CA');
                      return [
                        ['Today', todayStr, todayStr],
                        ['Tomorrow', tmrw, tmrw],
                        ['Before Today', '', yest],
                        ['Next 7d', todayStr, next7],
                      ].map(([label, from, to]) => (
                        <button key={label} onClick={() => { setCheckOutFrom(from); setCheckOutTo(to); setPage(1); }}
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all
                            ${checkOutFrom === from && checkOutTo === to ? 'bg-orange-500 text-white border-orange-500' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-orange-300 hover:text-orange-600'}`}>
                          {label}
                        </button>
                      ));
                    })()}
                  </div>
                </div>

                {/* Booked / Created Date Range */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Booked On Range</label>
                    {(bookedFrom || bookedTo) && (
                      <button onClick={() => { setBookedFrom(''); setBookedTo(''); setPage(1); }} className="text-[9px] text-red-400 hover:text-red-600 font-bold">Clear</button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input type="date" value={bookedFrom} onChange={e => { setBookedFrom(e.target.value); setPage(1); }}
                      className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent text-gray-600 bg-white" />
                    <span className="text-gray-300 text-xs font-bold">→</span>
                    <input type="date" value={bookedTo} onChange={e => { setBookedTo(e.target.value); setPage(1); }}
                      className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent text-gray-600 bg-white" />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(() => {
                      const d = new Date();
                      const weekAgo = new Date(d.getTime() - 7 * 86400000).toLocaleDateString('en-CA');
                      const monthStart = `${todayStr.slice(0, 7)}-01`;
                      return [
                        ['Booked Today', todayStr, todayStr],
                        ['Last 7d', weekAgo, todayStr],
                        ['This Month', monthStart, todayStr],
                      ].map(([label, from, to]) => (
                        <button key={label} onClick={() => { setBookedFrom(from); setBookedTo(to); setPage(1); }}
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all
                            ${bookedFrom === from && bookedTo === to ? 'bg-sky-600 text-white border-sky-600' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-sky-300 hover:text-sky-600'}`}>
                          {label}
                        </button>
                      ));
                    })()}
                  </div>
                </div>
              </div>

              {/* Row 3: Room, Party & Stay, Price, Sort & Per Page */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Room Type & Unit */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <label className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400 flex items-center gap-1.5">
                    <FaBed className="text-gray-300 text-[9px]" /> Room Type & Unit
                  </label>
                  <select value={roomIdFilter} onChange={e => { setRoomIdFilter(e.target.value); setPage(1); }}
                    className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-accent">
                    <option value="">All Room Types</option>
                    {rooms.map(r => (
                      <option key={r.id} value={String(r.id)}>{r.name}</option>
                    ))}
                  </select>
                  <div className="relative">
                    <input
                      value={roomSearch}
                      onChange={e => { setRoomSearch(e.target.value); setPage(1); }}
                      placeholder="Room # or name (e.g. 101, Delux)"
                      className="w-full border border-gray-200 rounded-lg pl-2.5 pr-7 py-1.5 text-xs focus:outline-none focus:border-accent text-gray-600 bg-white"
                    />
                    {roomSearch && (
                      <button onClick={() => { setRoomSearch(''); setPage(1); }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                        <FaTimes className="text-[9px]" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Stay Length & Adults */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Stay Length (Nights) & Adults</label>
                  <div className="flex items-center gap-1.5">
                    <input type="number" min="1" value={minNights} onChange={e => { setMinNights(e.target.value); setPage(1); }}
                      placeholder="Min N" className="w-1/3 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-accent bg-white" />
                    <input type="number" min="1" value={maxNights} onChange={e => { setMaxNights(e.target.value); setPage(1); }}
                      placeholder="Max N" className="w-1/3 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-accent bg-white" />
                    <input type="number" min="1" value={minAdults} onChange={e => { setMinAdults(e.target.value); setPage(1); }}
                      placeholder="Min A" className="w-1/3 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-accent bg-white" />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      ['1N', '1', '1'],
                      ['2–3N', '2', '3'],
                      ['4+N', '4', ''],
                      ['7+N', '7', ''],
                    ].map(([lbl, min, max]) => (
                      <button key={lbl} onClick={() => { setMinNights(min); setMaxNights(max); setPage(1); }}
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all
                          ${minNights === min && maxNights === max ? 'bg-gray-800 text-white border-gray-800' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300'}`}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Total Price Range */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Total Price Range ($)</label>
                  <div className="flex items-center gap-1.5">
                    <input type="number" min="0" value={minPrice} onChange={e => { setMinPrice(e.target.value); setPage(1); }}
                      placeholder="Min $" className="w-1/2 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-accent bg-white" />
                    <span className="text-gray-300 text-xs font-bold">→</span>
                    <input type="number" min="0" value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1); }}
                      placeholder="Max $" className="w-1/2 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-accent bg-white" />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      ['< $100', '', '100'],
                      ['$100–$300', '100', '300'],
                      ['$300–$600', '300', '600'],
                      ['$600+', '600', ''],
                    ].map(([lbl, min, max]) => (
                      <button key={lbl} onClick={() => { setMinPrice(min); setMaxPrice(max); setPage(1); }}
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all
                          ${minPrice === min && maxPrice === max ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-emerald-300 hover:text-emerald-600'}`}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sort & Per Page */}
                <div className="bg-white border border-gray-200/80 rounded-xl p-3 space-y-2">
                  <label className="block text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Sort By & Rows</label>
                  <select value={ordering} onChange={e => { setOrdering(e.target.value); setPage(1); }}
                    className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-accent">
                    <option value="-created_at">Newest Booked</option>
                    <option value="created_at">Oldest Booked</option>
                    <option value="check_in">Check-In (Earliest)</option>
                    <option value="-check_in">Check-In (Latest)</option>
                    <option value="check_out">Check-Out (Earliest)</option>
                    <option value="-check_out">Check-Out (Latest)</option>
                    <option value="-total_price">Total Price (High → Low)</option>
                    <option value="total_price">Total Price (Low → High)</option>
                    <option value="-nights">Longest Stay</option>
                    <option value="nights">Shortest Stay</option>
                    <option value="guest_name">Guest Name (A–Z)</option>
                    <option value="-guest_name">Guest Name (Z–A)</option>
                  </select>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold uppercase tracking-[1px] text-gray-400">Rows:</span>
                    {[10, 25, 50, 100].map(n => (
                      <button key={n} onClick={() => { setPageSize(n); setPage(1); }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all
                          ${pageSize === n ? 'bg-gray-800 text-white border-gray-800 shadow-sm' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300'}`}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Active filter pills (individually removable) ── */}
          {activeFilterItems.length > 0 && (
            <div className="px-5 py-2.5 flex flex-wrap items-center gap-2 border-b border-gray-50 bg-accent/3">
              {activeFilterItems.map(item => (
                <button key={item.key} onClick={item.onRemove} title="Click to remove filter"
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold pl-3 pr-2 py-1 bg-accent/10 text-accent border border-accent/20 rounded-full hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors">
                  <FaFilter className="text-[8px]" />
                  <span>{item.label}</span>
                  <FaTimes className="text-[9px] opacity-70" />
                </button>
              ))}
              {activeFilterItems.length > 1 && (
                <button onClick={clearAllFilters}
                  className="text-[10px] font-bold text-gray-400 hover:text-red-500 underline underline-offset-2 ml-1">
                  Clear all
                </button>
              )}
            </div>
          )}
        </div>

        {/* ══ CONTENT ══════════════════════════════════════════════════════════ */}
        <div className="space-y-4">

          {/* Loading */}
          {loading && (
            <div className="bg-white border border-gray-100 rounded-2xl p-16 text-center shadow-sm">
              <FaSync className="text-3xl animate-spin mx-auto mb-3 text-accent" />
              <p className="text-gray-400 text-sm font-tertiary uppercase tracking-[2px]">Loading reservations…</p>
            </div>
          )}

          {/* Error */}
          {!loading && fetchError && (
            <div className="bg-white border border-red-100 rounded-2xl p-12 text-center shadow-sm">
              <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <FaTimes className="text-2xl text-red-400" />
              </div>
              <p className="font-primary text-xl text-gray-800 mb-2">Could not load bookings</p>
              <p className="text-sm text-red-500 mb-6">{fetchError}</p>
              <button onClick={fetchBookings}
                className="flex items-center gap-2 font-tertiary uppercase tracking-[2px] text-xs px-6 py-3 bg-accent text-white rounded-xl mx-auto hover:bg-accent-hover transition-colors">
                <FaSync /> Retry
              </button>
            </div>
          )}

          {/* Bulk action bar */}
          {selectedIds.size > 0 && (
            <div className="bg-white border border-accent/20 rounded-2xl px-5 py-3.5 flex items-center gap-4 shadow-sm">
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={selectNone} className="text-gray-400 hover:text-gray-600 transition-colors"><FaTimes className="text-sm" /></button>
                <span className="text-gray-800 font-bold text-sm">{selectedIds.size} selected</span>
              </div>
              <div className="h-5 w-px bg-gray-200" />
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={() => runBulkAction('confirm')} disabled={bulkRunning}
                  className="flex items-center gap-1.5 text-[11px] font-bold bg-green-100 text-green-700 hover:bg-green-200 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-colors">
                  <FaCheckCircle className="text-[9px]" /> Confirm All
                </button>
                <button onClick={() => runBulkAction('checkin')} disabled={bulkRunning}
                  className="flex items-center gap-1.5 text-[11px] font-bold bg-blue-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-colors">
                  <FaHotel className="text-[9px]" /> Check In All
                </button>
                <button onClick={() => runBulkAction('cancel')} disabled={bulkRunning}
                  className="flex items-center gap-1.5 text-[11px] font-bold bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-colors">
                  <FaBan className="text-[9px]" /> Cancel All
                </button>
                <button onClick={() => { if (window.confirm(`Delete ${selectedIds.size} booking(s)?`)) runBulkAction('delete'); }} disabled={bulkRunning}
                  className="flex items-center gap-1.5 text-[11px] font-bold bg-red-100 text-red-600 hover:bg-red-200 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-colors">
                  <FaTrash className="text-[9px]" /> Delete All
                </button>
              </div>
              {bulkRunning && <FaSync className="ml-auto text-accent animate-spin shrink-0" />}
            </div>
          )}

          {/* ── Cards view ── */}
          {!loading && !fetchError && viewMode === 'cards' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookings.length === 0 && (
                <div className="col-span-3 bg-white border border-dashed border-gray-200 rounded-2xl py-16 text-center">
                  <FaBed className="text-5xl mx-auto mb-3 text-gray-200" />
                  <p className="text-gray-400 text-sm">No reservations match your filters</p>
                </div>
              )}
              {bookings.map(b => {
                const sm2 = STATUS_META[b.status as BookingStatus];
                return (
                  <div key={b.id}
                    className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden">
                    <div className={`h-1 ${sm2.dot}`} />
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-primary text-lg shrink-0">
                            {b.guest_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">{b.guest_name}</p>
                            <p className="text-[9px] text-accent font-tertiary uppercase tracking-[1.5px]">{b.confirmation_code}</p>
                          </div>
                        </div>
                        <button onClick={() => setDrawerBookingId(b.id)}
                          className="w-7 h-7 rounded-full bg-gray-50 hover:bg-accent/10 flex items-center justify-center text-gray-400 hover:text-accent transition-colors border border-gray-200">
                          <FaEye className="text-[10px]" />
                        </button>
                      </div>
                      <p className="text-xs font-semibold text-gray-700 mb-0.5">
                        {b.room_name || rooms.find(r => r.id === b.room)?.name || `Room #${b.room}`}
                      </p>
                      <p className="text-[10px] text-gray-400 mb-3">{b.check_in} → {b.check_out} · {b.nights}N</p>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-1.5 flex-wrap">
                          <StatusBadge status={b.status as BookingStatus} />
                          <PayBadge status={b.payment_status as PaymentStatus} />
                        </div>
                        <span className="font-bold text-gray-800">
                          ${parseFloat(b.total_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      {(b.status === 'pending' || b.payment_status === 'unpaid') && b.status !== 'cancelled' && (
                        <div className="mt-3 pt-3 border-t border-gray-100 flex gap-2">
                          {b.status === 'pending' && (
                            <button onClick={async e => { e.stopPropagation(); await api.updateBookingStatus(b.id, { status: 'confirmed' }); fetchBookings(); api.fetchAdminDashboard().then(setStats).catch(()=>{}); }}
                              className="flex-1 flex items-center justify-center gap-1 text-[11px] font-bold bg-green-50 text-green-700 hover:bg-green-100 rounded-xl py-1.5 transition-colors">
                              <FaCheck className="text-[9px]" /> Confirm
                            </button>
                          )}
                          {b.payment_status === 'unpaid' && (
                            <button onClick={e => { e.stopPropagation(); setDrawerBookingId(b.id); }}
                              className="flex-1 flex items-center justify-center gap-1 text-[11px] font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-xl py-1.5 transition-colors">
                              <FaMoneyCheckAlt className="text-[9px]" /> Collect
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Table view ── */}
          {!loading && !fetchError && viewMode === 'table' && (
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
              {/* Top bar: record count + rows-per-page + pagination — always visible */}
              <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                {/* Left: count + hint */}
                <span className="flex items-center gap-2 text-xs text-gray-400 font-tertiary uppercase tracking-[1.5px]">
                  <FaLayerGroup className="text-gray-300" />
                  {totalCount.toLocaleString()} total · click row or <FaEye className="inline text-[9px] mx-1 text-accent" /> for full details
                </span>

                {/* Right: rows-per-page + page nav */}
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Rows per page */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-gray-400 font-tertiary uppercase tracking-[1px]">Rows</span>
                    <select
                      value={pageSize}
                      onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
                      className="border border-gray-200 rounded-lg px-2 py-1 text-[11px] text-gray-600 focus:outline-none focus:border-accent bg-white"
                    >
                      {[5, 10, 20, 50, 100].map(n => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>

                  {/* Divider */}
                  <span className="w-px h-4 bg-gray-200" />

                  {/* Page info */}
                  <span className="text-[11px] text-gray-500 font-tertiary tabular-nums">
                    {totalCount === 0 ? '0' : ((page - 1) * pageSize + 1)}–{Math.min(page * pageSize, totalCount)} of {totalCount}
                  </span>

                  {/* Nav buttons */}
                  <div className="flex items-center gap-1">
                    <button onClick={() => setPage(1)} disabled={page === 1}
                      className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-[11px] text-gray-400 hover:border-accent hover:text-accent disabled:opacity-30 transition-colors">
                      «
                    </button>
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                      className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-[11px] text-gray-400 hover:border-accent hover:text-accent disabled:opacity-30 transition-colors">
                      ‹
                    </button>
                    {Array.from({ length: Math.min(5, Math.max(1, totalPages)) }, (_, i) => {
                      const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                      const pg = start + i;
                      return pg <= totalPages ? (
                        <button key={pg} onClick={() => setPage(pg)}
                          className={`w-7 h-7 rounded-lg border text-[11px] font-bold transition-colors
                            ${pg === page ? 'border-accent bg-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent hover:text-accent'}`}>
                          {pg}
                        </button>
                      ) : null;
                    })}
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                      className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-[11px] text-gray-400 hover:border-accent hover:text-accent disabled:opacity-30 transition-colors">
                      ›
                    </button>
                    <button onClick={() => setPage(totalPages)} disabled={page >= totalPages}
                      className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-[11px] text-gray-400 hover:border-accent hover:text-accent disabled:opacity-30 transition-colors">
                      »
                    </button>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[1100px]">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="px-4 py-3 w-10">
                        <span className={`flex items-center justify-center w-5 h-5 mx-auto cursor-pointer rounded border-2 transition-all
                          ${allSelected ? 'bg-accent border-accent' : 'border-gray-300 bg-white hover:border-accent'}`}
                          onClick={e => { e.stopPropagation(); allSelected ? selectNone() : selectAll(); }}>
                          {allSelected && <FaCheck className="text-[8px] text-white" />}
                        </span>
                      </th>
                      <th className="px-4 py-3 w-10"></th>
                      {[
                        { label: 'Code',     field: 'confirmation_code' },
                        { label: 'Guest',    field: 'guest_name'        },
                        { label: 'Room',     field: null                },
                        { label: 'Dates',    field: 'check_in'          },
                        { label: 'Guests',   field: null                },
                        { label: 'Total',    field: 'total_price'       },
                        { label: 'Status',   field: null                },
                        { label: 'Payment',  field: null                },
                        { label: 'Actions',  field: null                },
                      ].map(({ label, field }) => (
                        <th key={label}
                          onClick={() => field && handleSort(field)}
                          className={`px-4 py-3 text-left text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400 whitespace-nowrap ${field ? 'cursor-pointer hover:text-accent' : ''}`}>
                          {label}{field && <SortIcon field={field} />}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.length === 0 && (
                      <tr><td colSpan={11} className="py-16 text-center">
                        <FaBed className="text-4xl mx-auto mb-3 text-gray-200" />
                        <p className="text-gray-400 text-sm">No reservations match your filters</p>
                      </td></tr>
                    )}
                    {bookings.map(b => {
                      const isSelected = selectedIds.has(b.id);
                      return (
                        <tr key={b.id}
                          onClick={() => setDrawerBookingId(b.id)}
                          className={`cursor-pointer border-t border-gray-50 transition-colors ${isSelected ? 'bg-accent/5' : 'hover:bg-gray-50/80'}`}>
                          {/* Checkbox */}
                          <td className="px-4 py-3.5" onClick={e => { e.stopPropagation(); toggleSelect(b.id); }}>
                            <span className={`flex items-center justify-center w-5 h-5 mx-auto cursor-pointer rounded border-2 transition-all
                              ${isSelected ? 'bg-accent border-accent' : 'border-gray-300 bg-white hover:border-accent'}`}>
                              {isSelected && <FaCheck className="text-[8px] text-white" />}
                            </span>
                          </td>
                          {/* Avatar */}
                          <td className="px-4 py-3.5">
                            <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-accent font-bold text-xs border border-accent/20">
                              {b.guest_name.charAt(0).toUpperCase()}
                            </div>
                          </td>
                          {/* Code */}
                          <td className="px-4 py-3.5">
                            <span className="text-[10px] font-mono text-accent font-semibold">{b.confirmation_code}</span>
                          </td>
                          {/* Guest */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="font-semibold text-gray-800 text-sm">{b.guest_name}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{b.guest_email}</p>
                          </td>
                          {/* Room */}
                          <td className="px-4 py-3.5">
                            <p className="text-sm text-gray-700 font-medium">
                              {b.room_name || rooms.find(r => r.id === b.room)?.name || `Room #${b.room}`}
                            </p>
                            <p className="text-[10px] text-gray-400">#{b.room}</p>
                          </td>
                          {/* Dates */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="text-xs text-gray-700">{b.check_in} → {b.check_out}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{b.nights} night{b.nights!==1?'s':''}</p>
                          </td>
                          {/* Guests */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="text-xs text-gray-600">{b.adults}A{b.kids>0?` + ${b.kids}C`:''}</p>
                          </td>
                          {/* Total */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="font-bold text-accent">
                              ${parseFloat(b.total_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              ${parseFloat(b.price_per_night).toFixed(2)}/n
                              {parseFloat(b.folio_charges || '0') > 0 && (
                                <span className="ml-1 text-amber-600 font-semibold">+${parseFloat(b.folio_charges!).toFixed(2)} folio</span>
                              )}
                            </p>
                          </td>
                          {/* Status */}
                          <td className="px-4 py-3.5">
                            <StatusBadge status={b.status as BookingStatus} />
                          </td>
                          {/* Payment */}
                          <td className="px-4 py-3.5">
                            <div className="flex flex-col items-start gap-1">
                              <PayBadge status={b.payment_status as PaymentStatus} />
                              {b.payment_status === 'paid' && parseFloat(b.folio_charges || '0') > 0 && b.status !== 'checked-out' && (
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                  +${parseFloat(b.folio_charges!).toFixed(2)} Folio Due
                                </span>
                              )}
                            </div>
                          </td>
                          {/* Actions */}
                          <td className="px-4 py-3.5 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-1.5">
                              {/* View */}
                              <button onClick={() => { setDrawerInitialTab('overview'); setDrawerBookingId(b.id); }} title="View details"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold transition-colors">
                                <FaEye className="text-[9px]" /> View
                              </button>
                              {/* Confirm (pending → confirmed) */}
                              {b.status === 'pending' && (
                                <button onClick={() => openQA(b, 'confirm')}
                                  title="Confirm reservation"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold shadow-sm transition-colors">
                                  <FaCheck className="text-[9px]" /> Confirm
                                </button>
                              )}
                              {/* Check In (confirmed → checked-in) */}
                              {b.status === 'confirmed' && (
                                <button onClick={() => openQA(b, 'checkin')}
                                  title="Check in guest"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold shadow-sm transition-colors">
                                  <FaSignInAlt className="text-[9px]" /> Check In
                                </button>
                              )}
                              {/* Check Out (checked-in → checked-out) */}
                              {b.status === 'checked-in' && (() => {
                                const isDeparting = b.check_out === new Date().toLocaleDateString('en-CA');
                                return (
                                  <button onClick={() => openQA(b, 'checkout')}
                                    title={isDeparting ? 'Departing today — check out' : 'Check out guest'}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-white text-[10px] font-bold shadow-sm transition-colors
                                      ${isDeparting
                                        ? 'bg-orange-500 hover:bg-orange-600'
                                        : 'bg-slate-800 hover:bg-slate-900'}`}>
                                    <FaSignOutAlt className="text-[9px]" /> Check Out
                                  </button>
                                );
                              })()}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </div>
          )}
        </div>

      </div>

      {/* Drawer */}
      {drawerBookingId !== null && (
        <BookingDrawer
          bookingId={drawerBookingId}
          initialTab={drawerInitialTab}
          onClose={() => { setDrawerBookingId(null); setDrawerInitialTab('overview'); }}
          onRefresh={() => { fetchBookings(); api.fetchAdminDashboard().then(setStats).catch(() => {}); }}
        />
      )}

      {/* New booking modal */}
      {showNewBooking && (
        <NewBookingModal
          onClose={() => setShowNewBooking(false)}
          onCreated={() => { fetchBookings(); api.fetchAdminDashboard().then(setStats).catch(() => {}); }}
        />
      )}

      {/* Quick action modal — confirm / check-in / check-out */}
      {qaTarget && (
        <QuickActionModal
          booking={qaTarget}
          mode={qaMode}
          onClose={closeQA}
          onDone={doneQA}
        />
      )}
    </div>
  );
}
