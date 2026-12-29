import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import * as api from '../../api';
import type { ApiBooking } from '../../api';
import { useRoomContext } from '../../context/RoomContext';
import {
  FaBed, FaCalendarAlt, FaUser, FaCopy, FaCheck,
  FaTimes, FaArrowRight, FaSync, FaExclamationTriangle,
  FaHotel, FaMoneyBillWave, FaCreditCard, FaSearch,
  FaFilter, FaSortAmountDown, FaThLarge, FaList, FaChevronDown, FaChevronUp,
  FaFileInvoice, FaPrint, FaReceipt, FaExpand,
} from 'react-icons/fa';
import type { Booking } from '../../types';

// ── Status helpers ────────────────────────────────────────────────────────────
const STATUS_MAP: Record<Booking['status'], { label: string; bg: string; text: string; dot: string }> = {
  pending:       { label: 'Pending',     bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-400'   },
  confirmed:     { label: 'Confirmed',   bg: 'bg-green-50',   text: 'text-green-700',  dot: 'bg-green-500'   },
  'checked-in':  { label: 'Checked In',  bg: 'bg-blue-50',    text: 'text-blue-700',   dot: 'bg-blue-500'    },
  'checked-out': { label: 'Completed',   bg: 'bg-gray-100',   text: 'text-gray-500',   dot: 'bg-gray-400'    },
  cancelled:     { label: 'Cancelled',   bg: 'bg-red-50',     text: 'text-red-600',    dot: 'bg-red-400'     },
};

function StatusBadge({ status }: { status: Booking['status'] }) {
  const m = STATUS_MAP[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[1.5px] px-2.5 py-1 rounded-full ${m.bg} ${m.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.dot}`} />
      {m.label}
    </span>
  );
}

function PayBadge({ status }: { status: Booking['paymentStatus'] }) {
  if (status === 'paid')
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-green-600">
        <FaCreditCard className="text-[9px]" /> Paid
      </span>
    );
  if (status === 'refunded')
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-500">
        <FaSync className="text-[9px]" /> Refunded
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
      <FaMoneyBillWave className="text-[9px]" /> Pay on Arrival
    </span>
  );
}

// ── Full-Window Document Modal ───────────────────────────────────────────────
function DocumentModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'invoice' | 'folio' | 'receipt'>('invoice');

  // Folio charges from localStorage (matches AdminBookings pattern)
  const folioKey = `folio-${booking.id}`;
  const storedFolio = localStorage.getItem(folioKey);
  const folioLines: Array<{ cat: string; desc: string; amt: number }> = storedFolio ? JSON.parse(storedFolio) : [];
  const folioTotal = folioLines.reduce((s, ln) => s + ln.amt, 0);
  const grandTotal = booking.totalPrice + folioTotal;

  const clearFolio = () => {
    if (confirm('Clear all folio charges for this booking?')) {
      localStorage.removeItem(folioKey);
      window.location.reload(); // Refresh to show cleared state
    }
  };

  const printDocument = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-5xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="bg-gradient-to-r from-accent to-accent-hover px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <FaFileInvoice className="text-white text-xl" />
            <div>
              <h3 className="font-primary text-xl text-white">Booking Documents</h3>
              <p className="text-white/70 text-xs font-mono">{booking.confirmationCode}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            title="Close"
          >
            <FaTimes />
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex items-center gap-1 px-6 py-3 bg-gray-50 border-b border-gray-100 shrink-0">
          <button
            onClick={() => setActiveTab('invoice')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-tertiary uppercase tracking-[1.5px] transition-colors
              ${activeTab === 'invoice' ? 'bg-white text-accent shadow-sm' : 'text-gray-400 hover:text-accent'}`}
          >
            <FaFileInvoice className="text-[10px]" /> Invoice
          </button>
          <button
            onClick={() => setActiveTab('folio')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-tertiary uppercase tracking-[1.5px] transition-colors
              ${activeTab === 'folio' ? 'bg-white text-accent shadow-sm' : 'text-gray-400 hover:text-accent'}`}
          >
            <FaReceipt className="text-[10px]" /> Folio
            {folioLines.length > 0 && (
              <span className="bg-accent text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                {folioLines.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('receipt')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-tertiary uppercase tracking-[1.5px] transition-colors
              ${activeTab === 'receipt' ? 'bg-white text-accent shadow-sm' : 'text-gray-400 hover:text-accent'}`}
          >
            <FaPrint className="text-[10px]" /> Receipt
          </button>

          <div className="ml-auto flex items-center gap-2">
            {activeTab === 'folio' && folioLines.length > 0 && (
              <button
                onClick={clearFolio}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-red-400 hover:text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
              >
                <FaTimes className="text-[9px]" /> Clear Folio
              </button>
            )}
            <button
              onClick={printDocument}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-600 hover:text-accent border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FaPrint className="text-[9px]" /> Print
            </button>
          </div>
        </div>

        {/* Content area - scrollable */}
        <div className="flex-1 overflow-y-auto p-8 bg-white">
          {/* Invoice Tab */}
          {activeTab === 'invoice' && (
            <div className="max-w-3xl mx-auto">
              <div className="border border-gray-200 rounded-xl p-8">
                {/* Header */}
                <div className="flex items-start justify-between mb-6 pb-6 border-b border-gray-100">
                  <div>
                    <h1 className="font-primary text-3xl text-accent mb-1">INVOICE</h1>
                    <p className="text-xs text-gray-400">Bloom Addis Hotel</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-gray-400">Confirmation Code</p>
                    <p className="font-mono font-bold text-gray-700 text-base">{booking.confirmationCode}</p>
                    <p className="text-gray-400 mt-2">Booked on</p>
                    <p className="font-semibold text-gray-700">{booking.createdAt}</p>
                  </div>
                </div>

                {/* Guest details */}
                <div className="mb-6">
                  <p className="text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-2">Guest Information</p>
                  <p className="font-primary text-lg">{booking.guestName}</p>
                  <p className="text-sm text-gray-500">{booking.guestEmail}</p>
                  {booking.guestPhone && <p className="text-sm text-gray-500">{booking.guestPhone}</p>}
                </div>

                {/* Stay details */}
                <div className="mb-6">
                  <p className="text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-2">Stay Details</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-400">Room:</span>
                      <span className="font-semibold text-gray-700 ml-2">{booking.roomName}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Duration:</span>
                      <span className="font-semibold text-gray-700 ml-2">{booking.nights} night{booking.nights !== 1 ? 's' : ''}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Check-in:</span>
                      <span className="font-semibold text-gray-700 ml-2">{booking.checkIn}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Check-out:</span>
                      <span className="font-semibold text-gray-700 ml-2">{booking.checkOut}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Guests:</span>
                      <span className="font-semibold text-gray-700 ml-2">
                        {booking.adults} adult{booking.adults !== 1 ? 's' : ''}
                        {booking.kids > 0 ? `, ${booking.kids} child${booking.kids > 1 ? 'ren' : ''}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Status:</span>
                      <span className="ml-2"><StatusBadge status={booking.status} /></span>
                    </div>
                  </div>
                </div>

                {/* Line items */}
                <div className="mb-6">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400">Description</th>
                        <th className="text-right py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-3 text-gray-700">Room Charge ({booking.nights} nights @ ${(booking.totalPrice / booking.nights).toFixed(2)}/night)</td>
                        <td className="py-3 text-right font-semibold text-gray-700">${booking.totalPrice.toFixed(2)}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-300">
                        <td className="pt-3 font-primary text-lg text-gray-700">Total Amount</td>
                        <td className="pt-3 text-right font-primary text-2xl text-accent">${booking.totalPrice.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Payment status */}
                <div className={`rounded-xl px-4 py-3 text-sm ${
                  booking.paymentStatus === 'paid' ? 'bg-green-50 border border-green-100 text-green-700' : 'bg-amber-50 border border-amber-100 text-amber-700'
                }`}>
                  <PayBadge status={booking.paymentStatus} />
                  {booking.paymentStatus === 'unpaid' && (
                    <p className="mt-1 text-xs">Please present this confirmation code and a valid ID at check-in.</p>
                  )}
                </div>

                {booking.specialRequests && (
                  <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                    <p className="text-xs font-tertiary uppercase tracking-[1.5px] text-blue-400 mb-1">Special Requests</p>
                    <p className="text-sm text-blue-700 italic">"{booking.specialRequests}"</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Folio Tab */}
          {activeTab === 'folio' && (
            <div className="max-w-3xl mx-auto">
              <div className="border border-gray-200 rounded-xl p-8">
                <h2 className="font-primary text-2xl text-accent mb-4">Guest Folio</h2>
                <p className="text-xs text-gray-400 mb-6">Extra charges during stay</p>

                {folioLines.length === 0 ? (
                  <div className="py-12 text-center">
                    <FaReceipt className="text-5xl text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-400">No extra charges on this booking</p>
                  </div>
                ) : (
                  <>
                    <table className="w-full text-sm mb-6">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400">Category</th>
                          <th className="text-left py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400">Description</th>
                          <th className="text-right py-2 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-400">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {folioLines.map((ln, i) => (
                          <tr key={i} className="border-b border-gray-50">
                            <td className="py-3">
                              <span className="inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-[1px] rounded bg-accent/10 text-accent">
                                {ln.cat}
                              </span>
                            </td>
                            <td className="py-3 text-gray-700">{ln.desc}</td>
                            <td className="py-3 text-right font-semibold text-gray-700">${ln.amt.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-gray-200">
                          <td colSpan={2} className="pt-3 font-semibold text-gray-700">Extra Charges Subtotal</td>
                          <td className="pt-3 text-right font-semibold text-accent">${folioTotal.toFixed(2)}</td>
                        </tr>
                        <tr>
                          <td colSpan={2} className="py-2 text-gray-500">Room Charges</td>
                          <td className="py-2 text-right text-gray-700">${booking.totalPrice.toFixed(2)}</td>
                        </tr>
                        <tr className="border-t-2 border-gray-300">
                          <td colSpan={2} className="pt-3 font-primary text-lg text-gray-700">Grand Total</td>
                          <td className="pt-3 text-right font-primary text-2xl text-accent">${grandTotal.toFixed(2)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Receipt Tab */}
          {activeTab === 'receipt' && (
            <div className="max-w-3xl mx-auto">
              <div className="border border-gray-200 rounded-xl p-8 bg-gradient-to-br from-white to-gray-50">
                <div className="text-center mb-6">
                  <h1 className="font-primary text-4xl text-accent mb-2">Bloom Addis Hotel</h1>
                  <p className="text-sm text-gray-500">Official Receipt</p>
                  <p className="font-mono text-xs text-gray-400 mt-1">{booking.confirmationCode}</p>
                </div>

                <div className="border-t border-b border-gray-200 py-4 mb-6 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Guest Name:</span>
                    <span className="font-semibold text-gray-700">{booking.guestName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Room:</span>
                    <span className="font-semibold text-gray-700">{booking.roomName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Check-in:</span>
                    <span className="font-semibold text-gray-700">{booking.checkIn}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Check-out:</span>
                    <span className="font-semibold text-gray-700">{booking.checkOut}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Nights:</span>
                    <span className="font-semibold text-gray-700">{booking.nights}</span>
                  </div>
                </div>

                <div className="space-y-2 text-sm mb-6">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Room Charges:</span>
                    <span className="font-semibold text-gray-700">${booking.totalPrice.toFixed(2)}</span>
                  </div>
                  {folioLines.length > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Extra Charges:</span>
                      <span className="font-semibold text-gray-700">${folioTotal.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                <div className="border-t-2 border-gray-300 pt-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-primary text-xl text-gray-700">Total Amount:</span>
                    <span className="font-primary text-3xl text-accent">${(folioLines.length > 0 ? grandTotal : booking.totalPrice).toFixed(2)}</span>
                  </div>
                </div>

                <div className={`rounded-xl px-4 py-3 text-center text-sm ${
                  booking.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  <p className="font-bold mb-1">Payment Status</p>
                  <PayBadge status={booking.paymentStatus} />
                </div>

                <p className="text-center text-xs text-gray-400 mt-6">
                  Thank you for staying with Bloom Addis Hotel
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Cancel Modal ──────────────────────────────────────────────────────────────
function CancelModal({ booking, onClose, onConfirm, cancelling }: {
  booking: Booking;
  onClose: () => void;
  onConfirm: () => void;
  cancelling: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
      <div className="bg-white w-full max-w-md p-8 shadow-2xl rounded-2xl animate-fade-up">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <FaExclamationTriangle className="text-red-500 text-lg" />
          </div>
          <h3 className="font-primary text-xl">Cancel Booking?</h3>
        </div>
        <p className="text-sm text-gray-500 mb-2">
          You are about to cancel <strong className="text-gray-700">{booking.confirmationCode}</strong>.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm mb-6 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-gray-400">Room</span>
            <strong className="text-gray-700">{booking.roomName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Dates</span>
            <span className="text-gray-700">{booking.checkIn} → {booking.checkOut}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Total</span>
            <strong className="text-accent">${booking.totalPrice.toFixed(2)}</strong>
          </div>
          {booking.paymentStatus === 'paid' && (
            <p className="text-green-600 text-xs pt-1 border-t border-gray-100">
              A full refund will be processed to your original payment method.
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={cancelling}
            className="flex-1 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Keep Booking
          </button>
          <button
            onClick={onConfirm}
            disabled={cancelling}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {cancelling
              ? <><FaSync className="animate-spin text-[10px]" /> Cancelling…</>
              : <><FaTimes className="text-[10px]" /> Yes, Cancel</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Sort options ──────────────────────────────────────────────────────────────
type SortKey = 'checkIn' | 'checkOut' | 'totalPrice' | 'createdAt';
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'checkIn',    label: 'Check-In Date'  },
  { value: 'checkOut',   label: 'Check-Out Date' },
  { value: 'totalPrice', label: 'Price'          },
  { value: 'createdAt',  label: 'Booked On'      },
];

// ── Main Component ────────────────────────────────────────────────────────────
export default function GuestBookings() {
  const { currentGuest, getGuestBookings, cancelBooking, guestLogout } = useBooking();
  const navigate = useNavigate();
  const { rooms } = useRoomContext();

  const [search,       setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState<Booking['status'] | 'all'>('all');
  const [sortKey,      setSortKey]      = useState<SortKey>('checkIn');
  const [sortDesc,     setSortDesc]     = useState(false);
  const [copiedId,     setCopiedId]     = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling,   setCancelling]   = useState(false);
  const [cancelError,  setCancelError]  = useState<string | null>(null);
  const [refreshing,   setRefreshing]   = useState(false);
  const [viewMode,     setViewMode]     = useState<'cards' | 'table'>('cards');
  const [expandedRow,  setExpandedRow]  = useState<string | null>(null);
  const [docTarget,    setDocTarget]    = useState<Booking | null>(null);

  const [loading,      setLoading]      = useState(true);
  const [apiBookings,  setApiBookings]  = useState<Booking[]>([]);
  const [loadError,    setLoadError]    = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    api.fetchMyBookings()
      .then((items: ApiBooking[]) => {
        if (cancelled) return;
        const mapped: Booking[] = items.map(b => ({
          id:               String(b.id),
          roomId:           b.room,
          roomName:         b.room_name,
          roomImage:        b.room_image ?? '',
          pricePerNight:    parseFloat(b.price_per_night) || 0,
          checkIn:          b.check_in,
          checkOut:         b.check_out,
          nights:           b.nights,
          totalPrice:       Math.round((parseFloat(b.total_price) || 0) * 100) / 100,
          adults:           b.adults,
          kids:             b.kids,
          guestId:          b.guest ? String(b.guest) : `email:${(b.guest_email || '').toLowerCase()}`,
          guestName:        b.guest_name,
          guestEmail:       b.guest_email,
          guestPhone:       b.guest_phone,
          specialRequests:  b.special_requests,
          status:           b.status as Booking['status'],
          paymentStatus:    b.payment_status as Booking['paymentStatus'],
          createdAt:        b.created_at,
          confirmationCode: b.confirmation_code,
        }));
        setApiBookings(mapped);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.warn('[GuestBookings] fetchMyBookings failed:', err);
        // Fall back to context bookings
        const fallback = getGuestBookings(currentGuest?.id ?? '');
        setApiBookings(fallback.filter(b => !b.id.startsWith('local-')));
        const e = err as { status?: number };
        if (e?.status === 401) {
          setLoadError('Session expired — please sign out and sign in again.');
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []); // eslint-disable-line

  // Manual refresh
  const handleRefreshData = () => {
    setRefreshing(true);
    setLoadError('');
    api.fetchMyBookings()
      .then((items: ApiBooking[]) => {
        const mapped: Booking[] = items.map(b => ({
          id: String(b.id), roomId: b.room, roomName: b.room_name,
          roomImage: b.room_image ?? '', pricePerNight: parseFloat(b.price_per_night) || 0,
          checkIn: b.check_in, checkOut: b.check_out, nights: b.nights,
          totalPrice: Math.round((parseFloat(b.total_price) || 0) * 100) / 100,
          adults: b.adults, kids: b.kids,
          guestId: b.guest ? String(b.guest) : `email:${(b.guest_email||'').toLowerCase()}`,
          guestName: b.guest_name, guestEmail: b.guest_email, guestPhone: b.guest_phone,
          specialRequests: b.special_requests,
          status: b.status as Booking['status'],
          paymentStatus: b.payment_status as Booking['paymentStatus'],
          createdAt: b.created_at, confirmationCode: b.confirmation_code,
        }));
        setApiBookings(mapped);
      })
      .catch(() => {})
      .finally(() => setRefreshing(false));
  };

  const allBookings = apiBookings;
  const real = allBookings.filter(b => !b.id.startsWith('local-'));

  // ── Derived counts ──────────────────────────────────────────────────────────
  const counts: Record<Booking['status'] | 'all', number> = useMemo(() => ({
    all:          real.length,
    pending:      real.filter(b => b.status === 'pending').length,
    confirmed:    real.filter(b => b.status === 'confirmed').length,
    'checked-in': real.filter(b => b.status === 'checked-in').length,
    'checked-out':real.filter(b => b.status === 'checked-out').length,
    cancelled:    real.filter(b => b.status === 'cancelled').length,
  }), [real]);

  // ── Filter + search + sort ──────────────────────────────────────────────────
  const shown = useMemo(() => {
    let list = real;

    if (statusFilter !== 'all') {
      list = list.filter(b => b.status === statusFilter);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(b =>
        b.roomName.toLowerCase().includes(q) ||
        b.confirmationCode.toLowerCase().includes(q) ||
        b.checkIn.includes(q) ||
        b.checkOut.includes(q)
      );
    }

    list = [...list].sort((a, b) => {
      let va: string | number = a[sortKey] as string | number;
      let vb: string | number = b[sortKey] as string | number;
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return sortDesc ? 1 : -1;
      if (va > vb) return sortDesc ? -1 : 1;
      return 0;
    });

    return list;
  }, [real, statusFilter, search, sortKey, sortDesc]);

  const copyCode = (b: Booking) => {
    navigator.clipboard.writeText(b.confirmationCode).then(() => {
      setCopiedId(b.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleRefresh = () => { handleRefreshData(); };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelBooking(cancelTarget.id);
      setCancelTarget(null);
    } catch {
      setCancelError('Could not cancel this booking. Please try again or contact us.');
    } finally {
      setCancelling(false);
    }
  };

  // Status filter pill tabs
  const FILTER_TABS: { value: Booking['status'] | 'all'; label: string }[] = [
    { value: 'all',          label: 'All'         },
    { value: 'confirmed',    label: 'Confirmed'   },
    { value: 'pending',      label: 'Pending'     },
    { value: 'checked-in',   label: 'Checked In'  },
    { value: 'checked-out',  label: 'Completed'   },
    { value: 'cancelled',    label: 'Cancelled'   },
  ];

  return (
    <div>
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-primary text-3xl mb-1">My Bookings</h2>
          <p className="text-gray-400 text-sm">
            {real.length} total reservation{real.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setViewMode('cards')}
              title="Card view"
              className={`flex items-center gap-1.5 px-3 py-2 text-xs transition-colors
                ${viewMode === 'cards' ? 'bg-accent text-white' : 'text-gray-400 hover:text-accent'}`}
            >
              <FaThLarge className="text-[11px]" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              title="Table view"
              className={`flex items-center gap-1.5 px-3 py-2 text-xs transition-colors
                ${viewMode === 'table' ? 'bg-accent text-white' : 'text-gray-400 hover:text-accent'}`}
            >
              <FaList className="text-[11px]" />
            </button>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:text-accent transition-colors disabled:opacity-40"
          >
            <FaSync className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* ── Search + Sort bar ── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        {/* Search */}
        <div className="relative flex-1">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search room name or confirmation code…"
            className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors"
            >
              <FaTimes className="text-xs" />
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2 shrink-0">
          <FaSortAmountDown className="text-gray-300 text-sm shrink-0" />
          <select
            value={sortKey}
            onChange={e => setSortKey(e.target.value as SortKey)}
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-tertiary uppercase tracking-[1.5px] focus:outline-none focus:border-accent bg-white text-gray-600"
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <button
            onClick={() => setSortDesc(d => !d)}
            title={sortDesc ? 'Descending' : 'Ascending'}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs transition-colors
              ${sortDesc ? 'border-accent bg-accent/10 text-accent' : 'border-gray-200 text-gray-400 hover:border-accent hover:text-accent'}`}
          >
            {sortDesc ? '↓' : '↑'}
          </button>
        </div>
      </div>

      {/* ── Status filter pills ── */}
      <div className="flex items-center gap-2 flex-wrap mb-5">
        <FaFilter className="text-gray-300 text-xs shrink-0" />
        {FILTER_TABS.map(tab => {
          const count = counts[tab.value];
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[1.5px] transition-all border
                ${active
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-accent hover:text-accent'}`}
            >
              {tab.label}
              <span className={`text-[10px] font-bold min-w-[18px] text-center ${active ? 'text-white/80' : 'text-gray-400'}`}>
                {count}
              </span>
            </button>
          );
        })}
        {(search || statusFilter !== 'all') && (
          <button
            onClick={() => { setSearch(''); setStatusFilter('all'); }}
            className="flex items-center gap-1 text-[11px] font-bold text-red-400 hover:text-red-600 transition-colors px-2"
          >
            <FaTimes className="text-[9px]" /> Clear
          </button>
        )}
      </div>

      {/* ── Cancel error ── */}
      {cancelError && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 border-l-4 border-l-red-500 px-4 py-3 text-sm text-red-700 mb-5 rounded-xl">
          <FaExclamationTriangle className="shrink-0" />
          {cancelError}
          <button onClick={() => setCancelError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <FaTimes />
          </button>
        </div>
      )}

      {/* ── Loading spinner ── */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="flex gap-1.5">
              {[0, 1, 2].map(i => (
                <span key={i} className="w-3 h-3 rounded-full bg-accent/50 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            <p className="text-gray-400 text-xs font-tertiary uppercase tracking-[3px]">Loading your bookings…</p>
          </div>
        </div>
      )}

      {/* ── Load error banner ── */}
      {!loading && loadError && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-4 py-4 bg-amber-50 border border-amber-200 rounded-xl mb-4">
          <FaExclamationTriangle className="text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-amber-800 text-sm font-semibold">{loadError}</p>
            <p className="text-amber-600 text-xs mt-0.5">Your session may have expired. Sign out and sign back in to reload your bookings.</p>
          </div>
          <button
            onClick={() => {
              guestLogout();
              navigate('/guest/login');
            }}
            className="shrink-0 flex items-center gap-1.5 text-xs font-bold font-tertiary uppercase tracking-[2px] px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-colors"
          >
            Sign Out &amp; Sign In
          </button>
        </div>
      )}

      {/* ── Empty state ── */}
      {!loading && shown.length === 0 && (
        <div className="bg-white border border-dashed border-gray-200 rounded-2xl p-12 text-center">
          <FaBed className="text-5xl mx-auto mb-4 text-gray-200" />
          {search || statusFilter !== 'all' ? (
            <>
              <p className="text-gray-400 mb-2">No bookings match your search.</p>
              <button
                onClick={() => { setSearch(''); setStatusFilter('all'); }}
                className="text-xs text-accent hover:underline font-tertiary uppercase tracking-[2px]"
              >
                Clear Filters
              </button>
            </>
          ) : (
            <>
              <p className="text-gray-400 mb-4">You have no reservations yet.</p>
              <Link
                to="/rooms"
                className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors"
              >
                Browse Rooms <FaArrowRight className="text-[9px]" />
              </Link>
            </>
          )}
        </div>
      )}

      {/* ── Table view ── */}
      {!loading && viewMode === 'table' && shown.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-left">
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Code</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Room</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Dates</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Guests</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Total</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Status</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Payment</th>
                  <th className="px-4 py-3 font-tertiary uppercase tracking-[1.5px] text-[10px] text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(b => {
                  const isExpanded = expandedRow === b.id;
                  const imgSrc = b.roomImage || rooms.find(r => r.id === b.roomId)?.imageLg || '';
                  return (
                    <>
                      {/* Main row — click to expand, double-click for full doc modal */}
                      <tr
                        key={b.id}
                        onClick={() => setExpandedRow(isExpanded ? null : b.id)}
                        onDoubleClick={(e) => { e.stopPropagation(); setDocTarget(b); }}
                        className="border-t border-gray-50 hover:bg-[#faf8f5] cursor-pointer transition-colors group"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {/* Status dot */}
                            <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_MAP[b.status].dot}`} />
                            <span className="font-mono text-[11px] text-gray-500 group-hover:text-accent transition-colors">
                              {b.confirmationCode}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-800 max-w-[140px] truncate">
                          {b.roomName}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                          <span>{b.checkIn} → {b.checkOut}</span>
                          <p className="text-[10px] text-gray-400 mt-0.5">{b.nights} night{b.nights !== 1 ? 's' : ''}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">
                          {b.adults}A{b.kids > 0 ? `, ${b.kids}C` : ''}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-primary text-accent text-sm">${b.totalPrice.toFixed(2)}</span>
                          <p className="text-[10px] text-gray-400">${(b.totalPrice / b.nights).toFixed(2)}/n</p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3">
                          <PayBadge status={b.paymentStatus} />
                        </td>
                        <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            {/* Full doc modal */}
                            <button
                              onClick={() => setDocTarget(b)}
                              title="View documents"
                              className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:border-accent hover:text-accent transition-colors"
                            >
                              <FaExpand className="text-[10px]" />
                            </button>
                            {/* Copy */}
                            <button
                              onClick={() => copyCode(b)}
                              title="Copy confirmation code"
                              className={`p-1.5 rounded-lg border transition-colors
                                ${copiedId === b.id
                                  ? 'border-green-400 text-green-600 bg-green-50'
                                  : 'border-gray-200 text-gray-400 hover:border-accent hover:text-accent'}`}
                            >
                              {copiedId === b.id ? <FaCheck className="text-[10px]" /> : <FaCopy className="text-[10px]" />}
                            </button>
                            {/* Cancel */}
                            {(b.status === 'pending' || b.status === 'confirmed') && (
                              <button
                                onClick={() => { setCancelError(null); setCancelTarget(b); }}
                                title="Cancel booking"
                                className="p-1.5 rounded-lg border border-red-200 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                              >
                                <FaTimes className="text-[10px]" />
                              </button>
                            )}
                            {/* Review */}
                            {b.status === 'checked-out' && (
                              <Link
                                to="/guest/review"
                                title="Write review"
                                className="p-1.5 rounded-lg bg-accent/10 text-accent hover:bg-accent hover:text-white transition-colors"
                              >
                                <FaArrowRight className="text-[10px]" />
                              </Link>
                            )}
                            {/* Expand toggle */}
                            <button
                              onClick={() => setExpandedRow(isExpanded ? null : b.id)}
                              title={isExpanded ? 'Collapse' : 'View details'}
                              className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:border-accent hover:text-accent transition-colors"
                            >
                              {isExpanded
                                ? <FaChevronUp className="text-[10px]" />
                                : <FaChevronDown className="text-[10px]" />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded detail row */}
                      {isExpanded && (
                        <tr key={`${b.id}-detail`} className="border-t border-accent/10">
                          <td colSpan={8} className="px-0 py-0">
                            <div className="bg-[#faf8f5] border-l-4 border-accent px-6 py-5 flex flex-col sm:flex-row gap-5">
                              {/* Room image */}
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={b.roomName}
                                  className="w-full sm:w-40 h-32 object-cover rounded-xl shrink-0"
                                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                />
                              ) : (
                                <div className="w-full sm:w-40 h-32 bg-gray-200 flex items-center justify-center rounded-xl shrink-0">
                                  <FaHotel className="text-gray-300 text-3xl" />
                                </div>
                              )}

                              {/* Detail grid */}
                              <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Confirmation Code</p>
                                  <p className="font-mono font-semibold text-gray-700">{b.confirmationCode}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Room</p>
                                  <p className="font-semibold text-gray-700">{b.roomName}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Check-in</p>
                                  <p className="font-semibold text-gray-700">{b.checkIn}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Check-out</p>
                                  <p className="font-semibold text-gray-700">{b.checkOut}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Duration</p>
                                  <p className="font-semibold text-gray-700">{b.nights} night{b.nights !== 1 ? 's' : ''}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Guests</p>
                                  <p className="font-semibold text-gray-700">
                                    {b.adults} adult{b.adults !== 1 ? 's' : ''}
                                    {b.kids > 0 ? `, ${b.kids} child${b.kids > 1 ? 'ren' : ''}` : ''}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Total</p>
                                  <p className="font-primary text-accent text-base">${b.totalPrice.toFixed(2)}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Status</p>
                                  <StatusBadge status={b.status} />
                                </div>
                                {b.specialRequests && (
                                  <div className="col-span-2 sm:col-span-4">
                                    <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Special Requests</p>
                                    <p className="italic text-amber-700">"{b.specialRequests}"</p>
                                  </div>
                                )}
                              </div>

                              {/* Pay on arrival notice */}
                              {b.paymentStatus === 'unpaid' && b.status !== 'cancelled' && (
                                <div className="sm:self-end sm:text-right">
                                  <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                                    <FaMoneyBillWave className="text-[10px] shrink-0" />
                                    <span>Present <strong className="font-mono">{b.confirmationCode}</strong> + ID at check-in</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Table hint */}
          <div className="px-4 py-2 border-t border-gray-50 text-[10px] text-gray-300 font-tertiary uppercase tracking-[1.5px]">
            Double-click any row or use <FaExpand className="inline text-[9px]" /> button for full document view
          </div>
        </div>
      )}

      {/* ── Booking cards ── */}
      {!loading && viewMode === 'cards' && (
      <div className="space-y-4">
        {shown.map(b => {
          const imgSrc = b.roomImage || rooms.find(r => r.id === b.roomId)?.imageLg || '';
          const sm = STATUS_MAP[b.status];
          return (
            <div
              key={b.id}
              onDoubleClick={() => setDocTarget(b)}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden cursor-pointer"
            >
              {/* Top accent line based on status */}
              <div className={`h-1 w-full ${sm.dot}`} />

              <div className="flex flex-col sm:flex-row">
                {/* Room image */}
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={b.roomName}
                    className="w-full sm:w-40 h-36 sm:h-auto object-cover shrink-0"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full sm:w-40 h-36 sm:h-auto bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center shrink-0">
                    <FaHotel className="text-gray-300 text-3xl" />
                  </div>
                )}

                {/* Content */}
                <div className="flex-1 p-5">
                  {/* Title row */}
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div>
                      <h4 className="font-primary text-lg leading-tight">{b.roomName}</h4>
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-300 mt-0.5 font-mono">
                        {b.confirmationCode}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={b.status} />
                      <PayBadge status={b.paymentStatus} />
                    </div>
                  </div>

                  {/* Details grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-gray-500 mb-4">
                    <div className="flex items-start gap-1.5">
                      <FaCalendarAlt className="text-accent text-[10px] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[9px] text-gray-300 uppercase tracking-[1px]">Check-in</p>
                        <p className="font-semibold text-gray-700">{b.checkIn}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <FaCalendarAlt className="text-gray-300 text-[10px] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[9px] text-gray-300 uppercase tracking-[1px]">Check-out</p>
                        <p className="font-semibold text-gray-700">{b.checkOut}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <FaBed className="text-accent text-[10px] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[9px] text-gray-300 uppercase tracking-[1px]">Duration</p>
                        <p className="font-semibold text-gray-700">{b.nights} night{b.nights !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <FaUser className="text-accent text-[10px] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[9px] text-gray-300 uppercase tracking-[1px]">Guests</p>
                        <p className="font-semibold text-gray-700">
                          {b.adults} adult{b.adults !== 1 ? 's' : ''}
                          {b.kids > 0 ? `, ${b.kids} child${b.kids > 1 ? 'ren' : ''}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Special requests */}
                  {b.specialRequests && (
                    <p className="text-xs text-amber-600 italic mb-3 line-clamp-1">
                      "{b.specialRequests}"
                    </p>
                  )}

                  {/* Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-50">
                    <p className="font-primary text-2xl text-accent">${b.totalPrice.toFixed(2)}</p>

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* View documents */}
                      <button
                        onClick={() => setDocTarget(b)}
                        className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[2px] px-3 py-2 rounded-xl border border-accent/30 text-accent hover:bg-accent hover:text-white transition-colors"
                      >
                        <FaExpand className="text-[9px]" /> View Documents
                      </button>

                      {/* Copy code */}
                      <button
                        onClick={() => copyCode(b)}
                        title="Copy confirmation code"
                        className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[2px] px-3 py-2 rounded-xl border transition-colors
                          ${copiedId === b.id
                            ? 'border-green-400 text-green-600 bg-green-50'
                            : 'border-gray-200 text-gray-400 hover:border-accent hover:text-accent'}`}
                      >
                        {copiedId === b.id
                          ? <><FaCheck className="text-[9px]" /> Copied!</>
                          : <><FaCopy className="text-[9px]" /> Copy Code</>}
                      </button>

                      {/* Cancel */}
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <button
                          onClick={() => { setCancelError(null); setCancelTarget(b); }}
                          className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[2px] px-3 py-2 rounded-xl border border-red-200 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <FaTimes className="text-[9px]" /> Cancel
                        </button>
                      )}

                      {/* Review */}
                      {b.status === 'checked-out' && (
                        <Link
                          to="/guest/review"
                          className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[2px] px-3 py-2 rounded-xl bg-accent text-white hover:bg-accent-hover transition-colors"
                        >
                          Write Review <FaArrowRight className="text-[9px]" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pay on arrival footer bar */}
              {b.paymentStatus === 'unpaid' && b.status !== 'cancelled' && (
                <div className="bg-amber-50 border-t border-amber-100 px-5 py-2.5 text-xs text-amber-700 flex items-center gap-2 rounded-b-2xl">
                  <FaMoneyBillWave className="text-[10px] shrink-0" />
                  Present code <strong className="font-mono">{b.confirmationCode}</strong> and a valid ID at check-in to complete payment.
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* ── Results summary ── */}
      {shown.length > 0 && (search || statusFilter !== 'all') && (
        <p className="text-center text-xs text-gray-400 mt-4 font-tertiary uppercase tracking-[2px]">
          Showing {shown.length} of {real.length} booking{real.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* ── Book again CTA ── */}
      {real.length > 0 && (
        <div className="mt-8 bg-[#faf8f5] border border-accent/20 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-primary text-lg">Plan Your Next Stay</p>
            <p className="text-sm text-gray-400 mt-0.5">Browse our rooms and make a new reservation.</p>
          </div>
          <Link
            to="/rooms"
            className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors shrink-0"
          >
            Browse Rooms <FaArrowRight className="text-[9px]" />
          </Link>
        </div>
      )}

      {/* ── Cancel modal ── */}
      {cancelTarget && (
        <CancelModal
          booking={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleCancel}
          cancelling={cancelling}
        />
      )}

      {/* ── Document modal ── */}
      {docTarget && (
        <DocumentModal
          booking={docTarget}
          onClose={() => setDocTarget(null)}
        />
      )}
    </div>
  );
}
