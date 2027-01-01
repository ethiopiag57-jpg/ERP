import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ScrollToTop } from '../components';
import { useBooking } from '../context/BookingContext';
import { useRoomContext } from '../context/RoomContext';
import {
  FaCheck, FaArrowRight, FaArrowLeft,
  FaUser, FaBed, FaCalendarAlt, FaCreditCard,
  FaCopy, FaCircle, FaMoneyBillWave, FaLock, FaSpinner,
  FaExclamationTriangle, FaPhone, FaEnvelope,
  FaConciergeBell, FaShieldAlt, FaGlobe, FaUniversity, FaUpload, FaTimes,
} from 'react-icons/fa';
import { createStripeCheckoutSession, verifyStripeSession } from '../api';
import type { Booking } from '../types';

type PaymentMethod = 'pay_now' | 'local_payment' | 'pay_on_arrival';

const LOCAL_PROVIDERS = [
  { key: 'CBE',       label: 'CBE (Commercial Bank)', account: '1000 1234 5678 9', holder: 'Bloom Addis Hotel PLC' },
  { key: 'Telebirr',  label: 'Telebirr Wallet',       account: '+251 91 100 0000', holder: 'Bloom Addis Hotel' },
  { key: 'Abyssinia', label: 'Bank of Abyssinia',     account: '2000 9876 5432 1', holder: 'Bloom Addis Hotel PLC' },
  { key: 'Awash',     label: 'Awash Bank',            account: '0130 4567 8901 0', holder: 'Bloom Addis Hotel PLC' },
  { key: 'Dashen',    label: 'Dashen Bank',           account: '5011 2233 4455 6', holder: 'Bloom Addis Hotel PLC' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function daysBetween(a: string, b: string) {
  return Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
}
function today() { return new Date().toISOString().split('T')[0]; }
function addDays(d: string, n: number) {
  const dt = new Date(d); dt.setDate(dt.getDate() + n);
  return dt.toISOString().split('T')[0];
}

// ── Live Confirmation Component ───────────────────────────────────────────────
/**
 * Animated booking confirmation with live status timeline.
 * Simulates the backend processing sequence:
 *   Received → Verifying → Processing payment → Confirmed ✓
 */
const CONFIRMATION_STEPS = [
  { label: 'Booking received',        delay: 0   },
  { label: 'Verifying availability',  delay: 200 },
  { label: 'Processing payment',      delay: 400 },
  { label: 'Booking confirmed',       delay: 600 },
];

function LiveConfirmation({
  booking, email, paymentMethod, localWarning, onHome, onBookings, isGuest,
}: {
  booking: Booking | null;
  email: string;
  paymentMethod: PaymentMethod;
  localWarning?: string | null;
  onHome: () => void;
  onBookings: () => void;
  isGuest: boolean;
}) {
  const [stepsReached, setStepsReached] = useState(0);
  const [copied, setCopied]             = useState(false);

  useEffect(() => {
    const timers = CONFIRMATION_STEPS.map((s, i) =>
      setTimeout(() => setStepsReached(i + 1), s.delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const isComplete = stepsReached >= CONFIRMATION_STEPS.length;
  const payLabel =
    paymentMethod === 'pay_now'
      ? 'Paid by card (Stripe)'
      : paymentMethod === 'local_payment'
      ? 'Local payment submitted (pending verification)'
      : 'Pay on arrival';

  const copyCode = () => {
    if (!booking) return;
    navigator.clipboard.writeText(booking.confirmationCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="py-8">
      {/* Animated check + title */}
      <div className="text-center mb-10">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 transition-all duration-700
          ${isComplete ? 'bg-green-500 scale-100' : 'bg-green-200 scale-90'}`}>
          <FaCheck className={`text-white text-3xl transition-all duration-500 ${isComplete ? 'opacity-100' : 'opacity-40'}`} />
        </div>
        <h3 className="font-primary text-3xl mb-2">
          {isComplete ? 'Booking Confirmed!' : 'Processing your booking…'}
        </h3>
        <p className="text-gray-400 text-sm">
          {isComplete
            ? 'Your reservation at Bloom Addis Hotel is confirmed.'
            : 'Please wait while we confirm your reservation.'}
        </p>
      </div>

      {/* Live processing timeline */}
      <div className="max-w-sm mx-auto mb-10">
        {CONFIRMATION_STEPS.map((step, i) => {
          const done    = stepsReached > i;
          const current = stepsReached === i;
          return (
            <div key={step.label} className="flex items-center gap-4 mb-4">
              {/* Circle indicator */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-500 border-2
                ${done    ? 'bg-green-500 border-green-500 text-white scale-100'
                  : current ? 'border-accent text-accent bg-accent/10 scale-110 animate-pulse'
                  : 'border-gray-200 text-gray-200'}`}>
                {done
                  ? <FaCheck className="text-[10px]" />
                  : <FaCircle className="text-[8px]" />}
              </div>
              {/* Label */}
              <span className={`text-sm font-tertiary uppercase tracking-[2px] transition-colors duration-300
                ${done ? 'text-green-600' : current ? 'text-accent' : 'text-gray-300'}`}>
                {step.label}
              </span>
              {/* Spinner on current step */}
              {current && (
                <div className="ml-auto flex gap-1">
                  {[0,1,2].map(d => (
                    <span key={d} className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce"
                      style={{ animationDelay: `${d * 150}ms` }} />
                  ))}
                </div>
              )}
              {done && i === CONFIRMATION_STEPS.length - 1 && (
                <span className="ml-auto text-[10px] font-tertiary uppercase tracking-[2px] bg-green-100 text-green-700 px-2 py-0.5">
                  ✓ Done
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirmation card — shown after complete */}
      {isComplete && booking && (
        <div className="animate-fade-up bg-[#faf8f5] border border-accent/20 p-8 mb-8 max-w-lg mx-auto">
          {/* Code row */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-accent/10">
            <div>
              <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-1">Confirmation Code</p>
              <p className="font-primary text-2xl text-accent tracking-wider">{booking.confirmationCode}</p>
            </div>
            <button
              onClick={copyCode}
              title="Copy confirmation code"
              className={`flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[2px] px-3 py-2 border transition-colors
                ${copied ? 'border-green-400 text-green-600 bg-green-50' : 'border-gray-200 text-gray-400 hover:border-accent hover:text-accent'}`}>
              <FaCopy className="text-[10px]" />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-gray-600">
            {[
              ['Room',     booking.roomName],
              ['Guest',    booking.guestName],
              ['Check-in', booking.checkIn],
              ['Check-out',booking.checkOut],
              ['Nights',   String(booking.nights)],
              ['Guests',   `${booking.adults} adult${booking.adults > 1 ? 's' : ''}${booking.kids > 0 ? `, ${booking.kids} child${booking.kids > 1 ? 'ren' : ''}` : ''}`],
              ['Total',    `$${typeof booking.totalPrice === 'number' ? booking.totalPrice.toFixed(2) : booking.totalPrice}`],
              ['Payment',  payLabel],
            ].map(([l, v]) => (
              <div key={l}>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-0.5">{l}</p>
                <p className={`font-medium ${l === 'Payment' ? 'text-accent' : ''}`}>{v}</p>
              </div>
            ))}
          </div>

          {/* Email notice */}
          <div className="mt-6 pt-4 border-t border-accent/10 text-xs text-gray-400 text-center">
            A confirmation email with your booking details has been sent to{' '}
            <strong className="text-gray-600">{email}</strong>
            {paymentMethod === 'local_payment' && (
              <p className="mt-1 text-emerald-700">
                Our front office team will verify your FT / transaction reference and confirm your booking shortly.
              </p>
            )}
            {paymentMethod === 'pay_on_arrival' && (
              <p className="mt-1 text-amber-600">
                Present your confirmation code at check-in to complete payment.
              </p>
            )}
            {localWarning && (
              <p className="mt-2 text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                ⚠ {localWarning}
              </p>
            )}
          </div>

          {/* ── Contact & concierge section ── */}
          <div className="mt-6 pt-5 border-t border-accent/10">
            <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 text-center mb-4">
              Need help? Contact us
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Phone */}
              <a href="tel:+251115517777"
                className="flex flex-col items-center gap-1.5 p-3 bg-white border border-gray-100 hover:border-accent/40 hover:shadow-sm transition-all rounded-lg group text-center">
                <div className="w-9 h-9 rounded-full bg-accent/10 group-hover:bg-accent flex items-center justify-center transition-colors">
                  <FaPhone className="text-accent group-hover:text-white text-sm transition-colors" />
                </div>
                <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Call Us</p>
                <p className="text-xs font-semibold text-gray-700">+251 11 551 7777</p>
                <p className="text-[10px] text-gray-400">24 hours</p>
              </a>

              {/* Email */}
              <a href="mailto:info@addisbloomhotel.com"
                className="flex flex-col items-center gap-1.5 p-3 bg-white border border-gray-100 hover:border-accent/40 hover:shadow-sm transition-all rounded-lg group text-center">
                <div className="w-9 h-9 rounded-full bg-blue-50 group-hover:bg-blue-500 flex items-center justify-center transition-colors">
                  <FaEnvelope className="text-blue-500 group-hover:text-white text-sm transition-colors" />
                </div>
                <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Email Us</p>
                <p className="text-xs font-semibold text-gray-700 break-all">info@addisbloomhotel.com</p>
                <p className="text-[10px] text-gray-400">Reply in 2 hrs</p>
              </a>

              {/* Concierge */}
              <div className="flex flex-col items-center gap-1.5 p-3 bg-white border border-gray-100 rounded-lg text-center">
                <div className="w-9 h-9 rounded-full bg-green-50 flex items-center justify-center">
                  <FaConciergeBell className="text-green-600 text-sm" />
                </div>
                <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Live Chat</p>
                <p className="text-xs font-semibold text-gray-700">Concierge</p>
                <p className="text-[10px] text-gray-400">Available bottom-right ↘</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CTAs */}
      {isComplete && (
        <div className="flex flex-wrap gap-3 justify-center animate-fade-up" style={{ animationDelay: '0.2s' }}>
          <button onClick={onHome} className="btn btn-secondary btn-lg px-8">Back to Home</button>
          {isGuest && (
            <button onClick={onBookings} className="btn btn-primary btn-lg px-8">
              View My Bookings <FaArrowRight className="text-xs ml-1" />
            </button>
          )}
          {!isGuest && (
            <button onClick={onBookings} className="btn btn-primary btn-lg px-8">
              Sign In to View Booking <FaArrowRight className="text-xs ml-1" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Step definitions ──────────────────────────────────────────────────────────
const STEPS = [
  { label: 'Dates',    icon: FaCalendarAlt },
  { label: 'Details',  icon: FaUser },
  { label: 'Payment',  icon: FaCreditCard },
  { label: 'Done',     icon: FaCheck },
];

// ─────────────────────────────────────────────────────────────────────────────
export default function BookingPage() {
  const { id }        = useParams<{ id: string }>();
  const [searchParams]= useSearchParams();
  const navigate      = useNavigate();
  const { currentGuest, createBooking } = useBooking();
  const { rooms, loading: roomsLoading } = useRoomContext();

  // Pre-fill dates from query params passed by Reserve Now on RoomDetails
  const paramCheckIn  = searchParams.get('checkIn');
  const paramCheckOut = searchParams.get('checkOut');

  // Prefer live room data from the API; fall back gracefully while loading
  const room = rooms.find(r => r.id === Number(id));

  const [step,           setStep]           = useState(0);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [bookingError,   setBookingError]   = useState<string | null>(null);
  const [checkIn,        setCheckIn]        = useState(() => {
    const ci = paramCheckIn && paramCheckIn >= today() ? paramCheckIn : today();
    return ci;
  });
  const [checkOut,       setCheckOut]       = useState(() => {
    const ci = paramCheckIn && paramCheckIn >= today() ? paramCheckIn : today();
    const co = paramCheckOut && paramCheckOut > ci ? paramCheckOut : addDays(ci, 1);
    return co;
  });
  const [adults,         setAdults]         = useState(1);
  const [kids,           setKids]           = useState(0);
  const [name,           setName]           = useState(currentGuest?.name  ?? '');
  const [email,          setEmail]          = useState(currentGuest?.email ?? '');
  const [phone,          setPhone]          = useState(currentGuest?.phone ?? '');
  const [showLoginGate,  setShowLoginGate]  = useState(false);
  const [requests,       setRequests]       = useState('');
  const [errors,         setErrors]         = useState<Record<string, string>>({});
  const [paymentMethod,  setPaymentMethod]  = useState<PaymentMethod>('pay_now');
  const [localProvider,  setLocalProvider]  = useState('CBE');
  const [ftRef,          setFtRef]          = useState('');
  const [receiptFile,    setReceiptFile]    = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [copiedAcct,     setCopiedAcct]     = useState(false);
  const [submitting,     setSubmitting]     = useState(false);
  const [verifyingStripe, setVerifyingStripe] = useState(false);
  const [stripeNotice,   setStripeNotice]   = useState<string | null>(null);

  // ── Handle Stripe Checkout return (?stripe_session_id=... or ?stripe_cancelled=1) ──
  useEffect(() => {
    const sessionId = searchParams.get('stripe_session_id');
    const code = searchParams.get('booking_code') ?? undefined;
    const cancelled = searchParams.get('stripe_cancelled');

    if (cancelled === '1') {
      setStripeNotice(
        `Payment was cancelled${code ? ` (ref ${code})` : ''}. You can retry with Stripe or choose Pay on Arrival.`
      );
      setStep(2);
      return;
    }

    if (!sessionId) return;
    setVerifyingStripe(true);
    setBookingError(null);
    verifyStripeSession({ session_id: sessionId, confirmation_code: code })
      .then(res => {
        if (res.paid && res.booking) {
          const ab = res.booking;
          const mapped: Booking = {
            id: String(ab.id),
            confirmationCode: ab.confirmation_code,
            roomId: ab.room ?? (room?.id ?? 1),
            roomName: ab.room_name,
            roomImage: room?.imageLg ?? '',
            pricePerNight: parseFloat(ab.price_per_night),
            checkIn: ab.check_in,
            checkOut: ab.check_out,
            nights: ab.nights,
            totalPrice: parseFloat(ab.total_price),
            adults: ab.adults,
            kids: ab.kids,
            guestId: currentGuest?.id ?? 'guest',
            guestName: ab.guest_name,
            guestEmail: ab.guest_email,
            guestPhone: ab.guest_phone,
            specialRequests: ab.special_requests ?? '',
            paymentStatus: 'paid',
            status: 'confirmed',
            createdAt: ab.created_at,
          };
          setEmail(ab.guest_email || email);
          setPaymentMethod('pay_now');
          setCreatedBooking(mapped);
          setStep(3);
        } else {
          setStripeNotice('Payment is still pending. Please retry or choose Pay on Arrival.');
          setStep(2);
        }
      })
      .catch(() => {
        setStripeNotice('Could not verify your Stripe payment automatically. Please contact our front desk with your reference code.');
        setStep(2);
      })
      .finally(() => setVerifyingStripe(false));
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reactively fill guest details when login state changes ────────────────
  useEffect(() => {
    if (currentGuest) {
      if (!name.trim())  setName(currentGuest.name  ?? '');
      if (!email.trim()) setEmail(currentGuest.email ?? '');
      if (!phone.trim()) setPhone(currentGuest.phone ?? '');
    }
  }, [currentGuest]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Verifying Stripe Checkout return ──────────────────────────────────────
  if (verifyingStripe) return (
    <div className="min-h-screen flex items-center justify-center pt-24 bg-[#faf7f2]">
      <div className="bg-white border border-[#ede8e0] rounded-2xl shadow-lg px-8 py-10 text-center max-w-md mx-4">
        <FaSpinner className="animate-spin text-accent text-3xl mx-auto mb-4" />
        <h2 className="font-primary text-2xl text-gray-900 mb-2">Verifying Payment</h2>
        <p className="text-sm text-gray-500">
          Confirming your international card payment with Stripe. Please do not close this page…
        </p>
      </div>
    </div>
  );

  // ── Still loading rooms — show spinner, not "not found" ─────────────────
  if (roomsLoading && !room) return (
    <div className="min-h-screen flex items-center justify-center pt-24">
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-1.5">
          {[0,1,2].map(i => (
            <span key={i} className="w-3 h-3 rounded-full bg-accent/50 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
        <p className="text-gray-400 font-tertiary uppercase tracking-[3px] text-xs">Loading room…</p>
      </div>
    </div>
  );

  // ── Room not found (after loading completed) ──────────────────────────────
  if (!room) return (
    <div className="min-h-screen flex items-center justify-center pt-24">
      <div className="text-center">
        <p className="text-gray-500 mb-4">Room not found.</p>
        <button onClick={() => navigate('/rooms')} className="btn btn-primary btn-lg px-10">
          Browse Rooms
        </button>
      </div>
    </div>
  );

  const nights   = daysBetween(checkIn, checkOut);
  const subtotal = room.price * nights;
  const tax      = Math.round(subtotal * 0.15);
  const total    = subtotal + tax;

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (step === 0) {
      if (!checkIn)                    e.checkIn  = 'Required';
      else if (checkIn < today())      e.checkIn  = 'Check-in cannot be in the past — please select today or a future date.';
      if (!checkOut)                   e.checkOut = 'Required';
      if (checkOut <= checkIn)         e.checkOut = 'Must be after check-in';
      if (adults + kids > room.maxPerson) e.adults = `Max ${room.maxPerson} guests`;
    }
    if (step === 1) {
      if (!name.trim())           e.name  = 'Required';
      if (!email.trim())          e.email = 'Required';
      if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Invalid email';
      if (!phone.trim())          e.phone = 'Required';
    }
    if (step === 2) {
      if (paymentMethod === 'local_payment') {
        if (!ftRef.trim()) e.ftRef = 'Please enter the FT / transaction reference number';
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Login gate: intercept "Continue" on Details step if not logged in ──────
  const handleNext = async () => {
    if (!validate()) return;

    // Step 1 (Details): show login gate only if the gate hasn't been dismissed yet
    if (step === 1 && !currentGuest && !showLoginGate) {
      setShowLoginGate(true);
      return;
    }

    if (step === 2) {
      setSubmitting(true);
      setBookingError(null);
      setStripeNotice(null);
      try {
        const localPayNote =
          paymentMethod === 'local_payment'
            ? `[LOCAL PAY: ${localProvider} | FT/REF: ${ftRef.trim()}${receiptFile ? ` | RECEIPT: ${receiptFile.name}` : ''}]`
            : '';
        const mergedRequests = [localPayNote, requests.trim()].filter(Boolean).join('\n');

        // Always create booking as 'unpaid' first; Stripe or Front Office verification marks it 'paid'
        const b = await createBooking({
          roomId: room.id, roomName: room.name, roomImage: room.imageLg,
          pricePerNight: room.price, checkIn, checkOut, nights, totalPrice: total,
          adults, kids,
          guestId:         currentGuest?.id    ?? 'guest',
          guestName:       name,
          guestEmail:      email,
          guestPhone:      phone,
          specialRequests: mergedRequests,
          paymentStatus:   'unpaid',
        });
        const isLocal = b.confirmationCode.startsWith('ABH-LOCAL-');

        if (paymentMethod === 'pay_now' && !isLocal) {
          try {
            const session = await createStripeCheckoutSession({
              booking_id: b.id,
              confirmation_code: b.confirmationCode,
              return_origin: window.location.origin,
            });
            if (session.checkout_url) {
              window.location.href = session.checkout_url;
              return;
            }
          } catch (stripeErr: unknown) {
            const se = stripeErr as { status?: number; body?: { detail?: string; code?: string } };
            const msg = se?.body?.detail ?? 'Online card checkout is currently unavailable.';
            setCreatedBooking(b);
            setStripeNotice(
              `Your reservation (${b.confirmationCode}) was saved. ${msg}`
            );
            setBookingError(msg);
            setSubmitting(false);
            return;
          }
        }

        setCreatedBooking(b);
        setStep(s => s + 1);
        if (isLocal) {
          setTimeout(() => setBookingError('Note: Your booking was saved locally. Please contact us to confirm.'), 0);
        }
      } catch (err: unknown) {
        const e = err as { status?: number; body?: { detail?: string; non_field_errors?: string[]; [key: string]: unknown } };
        // Extract the most useful message from DRF error responses
        const bodyErrors = e?.body;
        const message =
          (typeof bodyErrors === 'string' ? bodyErrors : null) ??
          bodyErrors?.detail ??
          bodyErrors?.non_field_errors?.[0] ??
          (bodyErrors ? Object.values(bodyErrors).flat().find(v => typeof v === 'string') as string : null) ??
          'Something went wrong. Please try again.';

        // If the error is about check-in date being in the past, silently fix and restart
        if (
          typeof message === 'string' &&
          message.toLowerCase().includes('check-in') &&
          message.toLowerCase().includes('past')
        ) {
          setCheckIn(today());
          setCheckOut(addDays(today(), 1));
          setBookingError(null);
          setStep(0);
        } else {
          setBookingError(message);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }
    setStep(s => s + 1);
    setBookingError(null);
  };

  const Err = ({ field }: { field: string }) =>
    errors[field] ? <p className="text-red-500 text-xs mt-1">{errors[field]}</p> : null;

  const inputCls = (field: string) =>
    `w-full border px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors
     ${errors[field] ? 'border-red-400 bg-red-50' : 'border-gray-200'}`;

  // ── Step content ──────────────────────────────────────────────────────────

  const StepDates = (
    <div className="space-y-5">
      <div>
        <h3 className="font-primary text-2xl mb-1">Select Your Dates</h3>
        <p className="text-gray-400 text-sm">
          Booking: <span className="text-primary font-semibold">{room.name}</span>
          <span className="ml-2 text-accent">${room.price}/night</span>
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Check-In *</label>
          <input type="date" value={checkIn} min={today()} onChange={e => setCheckIn(e.target.value)} className={inputCls('checkIn')} />
          <Err field="checkIn" />
        </div>
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Check-Out *</label>
          <input type="date" value={checkOut} min={addDays(checkIn, 1)} onChange={e => setCheckOut(e.target.value)} className={inputCls('checkOut')} />
          <Err field="checkOut" />
        </div>
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Adults *</label>
          <select value={adults} onChange={e => setAdults(+e.target.value)} className={inputCls('adults')}>
            {[1,2,3,4].map(n => <option key={n} value={n}>{n} Adult{n>1?'s':''}</option>)}
          </select>
          <Err field="adults" />
        </div>
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Children</label>
          <select value={kids} onChange={e => setKids(+e.target.value)} className={inputCls('kids')}>
            {[0,1,2,3].map(n => <option key={n} value={n}>{n === 0 ? 'No children' : `${n} Child${n>1?'ren':''}`}</option>)}
          </select>
        </div>
      </div>
      <div className="bg-accent/8 border border-accent/20 px-6 py-4 grid grid-cols-4 gap-4 text-center">
        {[['Nights', nights],['Subtotal',`$${subtotal}`],['Tax 15%',`$${tax}`],['Total',`$${total}`]].map(([l,v]) => (
          <div key={l as string}>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{l}</p>
            <p className="font-primary text-lg text-accent">{v}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const StepDetails = (
    <div className="space-y-5">
      <div>
        <h3 className="font-primary text-2xl mb-1">Your Details</h3>
        <p className="text-gray-400 text-sm">Provide accurate information for your confirmation.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Full Name *</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" className={inputCls('name')} />
          <Err field="name" />
        </div>
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Email *</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com" className={inputCls('email')} />
          <Err field="email" />
        </div>
      </div>
      <div>
        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Phone *</label>
        <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+251 ..." className={inputCls('phone')} />
        <Err field="phone" />
      </div>
      <div>
        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Special Requests</label>
        <textarea value={requests} onChange={e => setRequests(e.target.value)} rows={3}
          placeholder="Dietary requirements, room preferences, accessibility needs..."
          className={inputCls('requests') + ' resize-none'} />
      </div>
      {currentGuest ? (
        <div className="bg-green-50 border border-green-200 p-4 text-sm text-green-700 flex items-center gap-3">
          <FaCheck className="text-green-500 shrink-0" />
          <span>Signed in as <strong>{currentGuest.name}</strong> — your details have been filled in automatically.</span>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 border-l-4 border-l-amber-400 p-4 text-sm text-amber-800 flex items-start gap-3">
          <span className="shrink-0 font-bold mt-0.5">!</span>
          <span>
            You are not signed in. Click <strong>Continue</strong> and you'll be asked to{' '}
            <button onClick={() => navigate('/guest/login', { state: { from: { pathname: `/book/${room?.id}` } } })} className="underline font-semibold">sign in or register</button>
            {' '}before completing your booking.
          </span>
        </div>
      )}
    </div>
  );

  const StepPayment = (
    <div className="space-y-5">
      <div>
        <h3 className="font-primary text-2xl mb-1">Payment</h3>
        <p className="text-gray-400 text-sm">Choose how you'd like to pay for your stay.</p>
      </div>

      {/* Order summary */}
      <div className="bg-[#faf8f5] border border-gray-200 p-5 text-sm space-y-1.5">
        {[
          ['Room',      room.name],
          ['Dates',     `${checkIn} → ${checkOut}`],
          ['Guests',    `${adults} adults${kids > 0 ? `, ${kids} children` : ''}`],
          ['Subtotal',  `$${subtotal}`],
          ['Tax (15%)', `$${tax}`],
        ].map(([l, v]) => (
          <div key={l} className="flex justify-between">
            <span className="text-gray-500">{l}</span><span>{v}</span>
          </div>
        ))}
        <div className="flex justify-between font-semibold text-base border-t border-gray-200 pt-2 mt-2">
          <span>Total Due</span><span className="text-accent">${total}</span>
        </div>
      </div>

      {/* Payment method toggle */}
      <div>
        <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-3">
          Select Payment Method
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {/* Pay Now — International Card */}
          <button
            type="button"
            onClick={() => setPaymentMethod('pay_now')}
            className={`flex flex-col items-start gap-2 p-4 rounded-xl border-2 text-left transition-all
              ${paymentMethod === 'pay_now'
                ? 'border-accent bg-accent/5'
                : 'border-gray-200 hover:border-gray-300 bg-white'}`}
          >
            <div className={`w-9 h-9 rounded-full flex items-center justify-center
              ${paymentMethod === 'pay_now' ? 'bg-accent text-white' : 'bg-gray-100 text-gray-400'}`}>
              <FaCreditCard className="text-sm" />
            </div>
            <div>
              <p className="font-primary text-base leading-tight">International Card</p>
              <p className="text-gray-400 text-[11px] mt-0.5">
                Visa, Mastercard, Apple Pay via Stripe.
              </p>
            </div>
            {paymentMethod === 'pay_now' && (
              <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent flex items-center gap-1">
                <FaCheck className="text-[9px]" /> Selected
              </span>
            )}
          </button>

          {/* Local Payment — Bank / Telebirr */}
          <button
            type="button"
            onClick={() => setPaymentMethod('local_payment')}
            className={`flex flex-col items-start gap-2 p-4 rounded-xl border-2 text-left transition-all
              ${paymentMethod === 'local_payment'
                ? 'border-accent bg-accent/5'
                : 'border-gray-200 hover:border-gray-300 bg-white'}`}
          >
            <div className={`w-9 h-9 rounded-full flex items-center justify-center
              ${paymentMethod === 'local_payment' ? 'bg-accent text-white' : 'bg-gray-100 text-gray-400'}`}>
              <FaUniversity className="text-sm" />
            </div>
            <div>
              <p className="font-primary text-base leading-tight">Local Payment</p>
              <p className="text-gray-400 text-[11px] mt-0.5">
                Telebirr / CBE / Bank + FT &amp; receipt.
              </p>
            </div>
            {paymentMethod === 'local_payment' && (
              <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent flex items-center gap-1">
                <FaCheck className="text-[9px]" /> Selected
              </span>
            )}
          </button>

          {/* Pay on Arrival */}
          <button
            type="button"
            onClick={() => setPaymentMethod('pay_on_arrival')}
            className={`flex flex-col items-start gap-2 p-4 rounded-xl border-2 text-left transition-all
              ${paymentMethod === 'pay_on_arrival'
                ? 'border-accent bg-accent/5'
                : 'border-gray-200 hover:border-gray-300 bg-white'}`}
          >
            <div className={`w-9 h-9 rounded-full flex items-center justify-center
              ${paymentMethod === 'pay_on_arrival' ? 'bg-accent text-white' : 'bg-gray-100 text-gray-400'}`}>
              <FaMoneyBillWave className="text-sm" />
            </div>
            <div>
              <p className="font-primary text-base leading-tight">Pay on Arrival</p>
              <p className="text-gray-400 text-[11px] mt-0.5">
                Reserve now, pay at check-in.
              </p>
            </div>
            {paymentMethod === 'pay_on_arrival' && (
              <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent flex items-center gap-1">
                <FaCheck className="text-[9px]" /> Selected
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Stripe notice banner (cancelled / awaiting key) */}
      {stripeNotice && (
        <div className="bg-amber-50 border border-amber-200 border-l-4 border-l-amber-500 rounded-xl px-4 py-3.5 text-xs sm:text-sm text-amber-800">
          <p className="font-semibold mb-0.5">Payment Notice</p>
          <p>{stripeNotice}</p>
        </div>
      )}

      {/* Stripe International Checkout info — shown for Pay Now */}
      {paymentMethod === 'pay_now' && (
        <div className="rounded-2xl border border-[#e5dfd6] bg-[#faf7f2] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs text-gray-700 font-tertiary uppercase tracking-[2px] font-semibold">
              <FaLock className="text-[11px] text-accent" />
              <span>Secure International Checkout</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[1.5px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <FaShieldAlt className="text-[9px]" /> Powered by Stripe
            </span>
          </div>

          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            You will be redirected to Stripe&apos;s encrypted checkout page to pay{' '}
            <strong className="text-gray-900">${total} USD</strong> safely with your international card or digital wallet.
            Your booking is confirmed instantly once payment succeeds.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {['VISA', 'Mastercard', 'AMEX', 'Apple Pay', 'Google Pay'].map(brand => (
              <span
                key={brand}
                className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-[10px] font-bold tracking-wider text-gray-700 shadow-sm"
              >
                {brand}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 text-[10px] text-gray-400 ml-1">
              <FaGlobe className="text-accent text-[10px]" /> Global Cards Accepted
            </span>
          </div>

          <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
            <FaLock className="text-[9px] text-accent shrink-0" />
            PCI-DSS Level 1 encrypted · 3D Secure supported · Card details never touch our server.
          </p>
        </div>
      )}

      {/* Local Payment — Bank / Telebirr + FT ref + Receipt upload */}
      {paymentMethod === 'local_payment' && (() => {
        const prov = LOCAL_PROVIDERS.find(p => p.key === localProvider) ?? LOCAL_PROVIDERS[0];
        return (
          <div className="rounded-2xl border border-[#e5dfd6] bg-[#faf7f2] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs text-gray-700 font-tertiary uppercase tracking-[2px] font-semibold">
                <FaUniversity className="text-[11px] text-accent" />
                <span>Local Bank / Telebirr Transfer</span>
              </div>
              <span className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                Manual Verification
              </span>
            </div>

            {/* Provider selector */}
            <div className="flex flex-wrap gap-2">
              {LOCAL_PROVIDERS.map(p => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => { setLocalProvider(p.key); setCopiedAcct(false); }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    localProvider === p.key
                      ? 'bg-accent border-accent text-white shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-accent/40'
                  }`}
                >
                  {p.key}
                </button>
              ))}
            </div>

            {/* Account details */}
            <div className="bg-white rounded-xl border border-[#ede8e0] p-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{prov.label}</p>
                <p className="font-mono text-base font-bold text-gray-900 mt-0.5">{prov.account}</p>
                <p className="text-xs text-gray-500">{prov.holder}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(prov.account.replace(/\s+/g, '')).catch(() => {});
                  setCopiedAcct(true);
                  setTimeout(() => setCopiedAcct(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-tertiary uppercase tracking-[1.5px] text-gray-600 hover:border-accent hover:text-accent transition-colors"
              >
                {copiedAcct ? <><FaCheck className="text-emerald-600 text-[10px]" /> Copied</> : <><FaCopy className="text-[10px]" /> Copy</>}
              </button>
            </div>

            {/* FT / Transaction Reference */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-600 mb-1.5">
                FT / Transaction Reference Number *
              </label>
              <input
                value={ftRef}
                onChange={e => { setFtRef(e.target.value); setErrors(prev => ({ ...prev, ftRef: '' })); }}
                placeholder="e.g. FT27001ABC123 or Telebirr Transaction ID"
                className={inputCls('ftRef') + ' rounded-xl bg-white'}
              />
              <Err field="ftRef" />
            </div>

            {/* Receipt upload */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-600 mb-1.5">
                Upload Payment Receipt / Screenshot (optional)
              </label>
              {!receiptFile ? (
                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 hover:border-accent bg-white rounded-xl p-5 cursor-pointer transition-colors text-center">
                  <FaUpload className="text-accent text-lg" />
                  <span className="text-xs font-medium text-gray-700">Click to attach receipt image or PDF</span>
                  <span className="text-[10px] text-gray-400">JPG, PNG, or PDF up to 5 MB</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setReceiptFile(f);
                      if (f.type.startsWith('image/')) {
                        const reader = new FileReader();
                        reader.onload = () => setReceiptPreview(String(reader.result));
                        reader.readAsDataURL(f);
                      } else {
                        setReceiptPreview(null);
                      }
                    }}
                  />
                </label>
              ) : (
                <div className="flex items-center gap-3 bg-white border border-emerald-200 rounded-xl p-3">
                  {receiptPreview ? (
                    <img src={receiptPreview} alt="Receipt preview" className="w-14 h-14 object-cover rounded-lg border border-gray-200 shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
                      PDF
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{receiptFile.name}</p>
                    <p className="text-[10px] text-emerald-600">{(receiptFile.size / 1024).toFixed(1)} KB · Attached</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setReceiptFile(null); setReceiptPreview(null); }}
                    className="w-8 h-8 rounded-full bg-gray-100 hover:bg-red-50 text-gray-500 hover:text-red-500 flex items-center justify-center"
                    aria-label="Remove receipt"
                  >
                    <FaTimes className="text-xs" />
                  </button>
                </div>
              )}
            </div>

            <p className="text-[11px] text-gray-500">
              After submitting, our front office will verify your FT reference and update your booking to <strong>Paid &amp; Confirmed</strong>.
            </p>
          </div>
        );
      })()}

      {/* Pay on arrival info banner */}
      {paymentMethod === 'pay_on_arrival' && (
        <div className="bg-amber-50 border border-amber-200 border-l-4 border-l-amber-400 px-5 py-4 text-sm text-amber-800 space-y-1">
          <p className="font-semibold">Reserve Now, Pay at the Hotel</p>
          <p>Your room is reserved with no charge today. Please present your confirmation code and a valid ID at check-in. Payment can be made in cash (ETB/USD) or by card.</p>
        </div>
      )}
    </div>
  );

  const StepConfirmed = (
    <LiveConfirmation
      booking={createdBooking}
      email={email}
      paymentMethod={paymentMethod}
      localWarning={bookingError?.startsWith('Note:') ? bookingError : null}
      onHome={() => navigate('/')}
      onBookings={() => currentGuest ? navigate('/guest/bookings') : navigate('/guest/login')}
      isGuest={!!currentGuest}
    />
  );

  const stepContent = [StepDates, StepDetails, StepPayment, StepConfirmed];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#faf8f5] pb-16">
      <ScrollToTop />

      {/* ── Login Gate Modal ─────────────────────────────────────────────── */}
      {showLoginGate && (
        <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white max-w-md w-full p-8 shadow-2xl animate-fade-up">
            <h3 className="font-primary text-2xl mb-2">Sign In to Continue</h3>
            <p className="text-gray-500 text-sm mb-6">
              Please sign in or create an account to complete your booking. Your details will be saved so you can manage your reservation from the Guest Portal.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => {
                  setShowLoginGate(false);
                  navigate('/guest/login', { state: { from: { pathname: `/book/${room.id}` } } });
                }}
                className="btn btn-primary btn-lg w-full flex items-center justify-center gap-2"
              >
                <FaUser className="text-sm" /> Sign In
              </button>
              <button
                onClick={() => {
                  setShowLoginGate(false);
                  navigate('/guest/register', { state: { from: { pathname: `/book/${room.id}` } } });
                }}
                className="btn btn-secondary btn-lg w-full"
              >
                Create Account
              </button>
              <button
                onClick={() => { setShowLoginGate(false); setStep(s => s + 1); }}
                className="w-full text-center text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:text-gray-600 py-2 transition-colors"
              >
                Continue as Guest (no account)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dark header banner — below fixed nav */}
      <div className="bg-primary pt-[72px]">
        <div className="container mx-auto max-w-5xl px-4 py-6">
          <p className="font-tertiary uppercase tracking-[6px] text-accent text-[10px] mb-1">
            Bloom Addis Hotel
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h1 className="font-primary text-2xl text-white">Complete Your Booking</h1>
            <button onClick={() => navigate(`/room/${room.id}`)}
              className="flex items-center gap-2 text-white/40 hover:text-accent font-tertiary uppercase tracking-[3px] text-[10px] transition-colors">
              <FaArrowLeft className="text-[9px]" /> Back to Room
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-5xl px-4 py-8">

        {/* Step progress bar */}
        <div className="flex items-center justify-center mb-10">
          {STEPS.map(({ label, icon: Icon }, i) => (
            <div key={label} className="flex items-center">
              <div className={`flex flex-col items-center gap-1 ${i <= step ? 'text-accent' : 'text-gray-300'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${i < step  ? 'bg-accent border-accent text-white' :
                    i === step ? 'border-accent text-accent bg-accent/10' :
                    'border-gray-200 text-gray-300'}`}>
                  {i < step ? <FaCheck className="text-sm" /> : <Icon className="text-sm" />}
                </div>
                <span className="font-tertiary uppercase tracking-[2px] text-[10px] hidden sm:block">{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-12 sm:w-20 h-px mx-2 transition-colors duration-300 ${i < step ? 'bg-accent' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Main grid */}
        <div className="grid lg:grid-cols-3 gap-8">

          {/* Form panel */}
          <div className="lg:col-span-2 bg-white p-8 shadow-sm">
            {stepContent[step]}

            {step < 3 && (
              <div className="mt-8 pt-6 border-t border-gray-100">
                {/* Booking error / warning banner — shown on payment step */}
                {bookingError && step === 2 && (
                  <div className={`flex items-start gap-3 border border-l-4 px-4 py-3 text-sm mb-4
                    ${bookingError.startsWith('Note:')
                      ? 'bg-amber-50 border-amber-200 border-l-amber-400 text-amber-800'
                      : 'bg-red-50 border-red-200 border-l-red-500 text-red-700'}`}>
                    <FaExclamationTriangle className="shrink-0 mt-0.5" />
                    <span>{bookingError}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <button
                    onClick={() => { if (step === 0) navigate(`/room/${room.id}`); else { setStep(s => s - 1); setBookingError(null); } }}
                    className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-xs text-gray-400 hover:text-primary transition-colors"
                  >
                    <FaArrowLeft className="text-[9px]" />
                    {step === 0 ? 'Back to Room' : 'Previous'}
                  </button>
                  <button onClick={handleNext}
                    disabled={submitting}
                    className="btn btn-primary btn-lg px-10 flex-none gap-2 disabled:opacity-60 flex items-center">
                    {submitting ? (
                      <><FaSpinner className="animate-spin text-sm" /> Confirming…</>
                    ) : (
                      <>{step === 2
                        ? paymentMethod === 'pay_now'
                          ? 'Pay Securely with Stripe'
                          : paymentMethod === 'local_payment'
                          ? 'Submit Payment Proof'
                          : 'Confirm Reservation'
                        : 'Continue'} <FaArrowRight className="text-xs" /></>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar summary */}
          {step < 3 && (
            <div className="lg:col-span-1">
              <div className="bg-white shadow-sm overflow-hidden sticky top-24">
                <img src={room.imageLg} alt={room.name} className="w-full h-44 object-cover" />
                <div className="p-5">
                  <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-accent mb-1">Your Selection</p>
                  <h4 className="font-primary text-xl mb-4">{room.name}</h4>
                  <div className="space-y-2 text-sm text-gray-500 mb-5">
                    <div className="flex items-center gap-2">
                      <FaCalendarAlt className="text-accent text-xs shrink-0" />
                      {checkIn} → {checkOut}
                    </div>
                    <div className="flex items-center gap-2">
                      <FaUser className="text-accent text-xs shrink-0" />
                      {adults} adults{kids > 0 ? `, ${kids} children` : ''}
                    </div>
                    <div className="flex items-center gap-2">
                      <FaBed className="text-accent text-xs shrink-0" />
                      {room.size}m² · max {room.maxPerson} guests
                    </div>
                  </div>
                  <div className="border-t border-gray-100 pt-4 space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">${room.price} × {nights} nights</span>
                      <span>${subtotal}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Tax (15%)</span>
                      <span>${tax}</span>
                    </div>
                    <div className="flex justify-between font-semibold pt-1 border-t border-gray-100">
                      <span>Total</span>
                      <span className="text-accent text-lg">${total}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
