import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useRoomContext } from '../../context/RoomContext';
import { FaStar, FaCheck, FaSpinner } from 'react-icons/fa';
import * as api from '../../api';

const CATEGORIES: { key: keyof api.ReviewPayload; label: string }[] = [
  { key: 'rating_room_comfort', label: 'Room Comfort'    },
  { key: 'rating_cleanliness',  label: 'Cleanliness'     },
  { key: 'rating_service',      label: 'Service'         },
  { key: 'rating_food_dining',  label: 'Food & Dining'   },
  { key: 'rating_location',     label: 'Location'        },
  { key: 'rating_value',        label: 'Value for Money' },
];

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

export default function GuestReview() {
  const { currentGuest, getGuestBookings } = useBooking();
  const { rooms } = useRoomContext();
  const navigate = useNavigate();

  // Only bookings with status "checked-out" AND a real backend ID are eligible
  const bookings = getGuestBookings(currentGuest?.id ?? '').filter(
    b => b.status === 'checked-out' && !isNaN(parseInt(b.id, 10))
  );

  const [selectedBooking, setSelectedBooking] = useState(bookings[0]?.id ?? '');

  // Keep selectedBooking synced when guest bookings finish loading asynchronously
  useEffect(() => {
    if (!selectedBooking && bookings.length > 0) {
      setSelectedBooking(bookings[0].id);
    }
  }, [bookings, selectedBooking]);
  const [ratings, setRatings] = useState<Record<string, number>>(
    Object.fromEntries(CATEGORIES.map(c => [c.key, 0]))
  );
  const [hovered, setHovered] = useState<Record<string, number>>({});
  const [title, setTitle]     = useState('');
  const [body,  setBody]      = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  const overallRating = (() => {
    const vals = Object.values(ratings).filter(v => v > 0);
    if (!vals.length) return 0;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  })();

  // Rounded value used only for star display
  const overallRatingRounded = Math.round(overallRating);

  const canSubmit = !!selectedBooking && !isNaN(parseInt(selectedBooking, 10)) && title.trim() && body.trim() && overallRating > 0 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setSubmitting(true);

    const bookingNumId = parseInt(selectedBooking, 10);

    try {
      await api.submitReview({
        booking_id:           bookingNumId,
        title:                title.trim(),
        body:                 body.trim(),
        rating_room_comfort:  ratings['rating_room_comfort']  ?? 0,
        rating_cleanliness:   ratings['rating_cleanliness']   ?? 0,
        rating_service:       ratings['rating_service']       ?? 0,
        rating_food_dining:   ratings['rating_food_dining']   ?? 0,
        rating_location:      ratings['rating_location']      ?? 0,
        rating_value:         ratings['rating_value']         ?? 0,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: Record<string, string[]> };
      const msg =
        e?.body?.non_field_errors?.[0] ??
        e?.body?.booking_id?.[0] ??
        e?.body?.detail ??
        (e?.status === 403
          ? 'You can only review your own bookings.'
          : e?.status === 400
          ? 'Invalid submission. Please check your inputs.'
          : 'Could not submit review. Please try again.');
      setError(String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Success state ─────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
          <FaCheck className="text-green-500 text-3xl" />
        </div>
        <h2 className="font-primary text-3xl mb-2">Thank You!</h2>
        <p className="text-gray-400 mb-8">
          Your review has been submitted and will appear on our website after moderation.
        </p>
        <button onClick={() => navigate('/guest')} className="btn btn-primary btn-lg px-10">
          Back to Dashboard
        </button>
      </div>
    );
  }

  // ── No eligible bookings ──────────────────────────────────────────────────
  if (bookings.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400 mb-2">You need a completed stay to leave a review.</p>
        <p className="text-gray-300 text-sm mb-6">
          Reviews are available once your booking status is&nbsp;<em>checked-out</em>.
        </p>
        <button onClick={() => navigate('/rooms')} className="btn btn-primary btn-lg px-10">
          Browse Rooms
        </button>
      </div>
    );
  }

  // ── Review form ───────────────────────────────────────────────────────────
  return (
    <div>
      <h2 className="font-primary text-3xl mb-1">Write a Review</h2>
      <p className="text-gray-400 text-sm mb-8">Share your experience at Bloom Addis Hotel.</p>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 max-w-2xl">

        {/* Select booking */}
        <div className="bg-white shadow-sm p-6">
          <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-400 mb-3">
            Select Your Stay
          </label>
          <div className="space-y-3">
            {bookings.map(b => (
              <label
                key={b.id}
                className={`flex items-center gap-4 p-4 border cursor-pointer transition-all
                  ${selectedBooking === b.id
                    ? 'border-accent bg-accent/5'
                    : 'border-gray-100 hover:border-gray-200'}`}
              >
                <input
                  type="radio"
                  name="booking"
                  value={b.id}
                  checked={selectedBooking === b.id}
                  onChange={() => setSelectedBooking(b.id)}
                  className="accent-[#a37d4c]"
                />
                {b.roomImage || rooms.find(r => r.id === b.roomId)?.imageLg ? (
                  <img
                    src={b.roomImage || rooms.find(r => r.id === b.roomId)?.imageLg}
                    alt={b.roomName}
                    className="w-16 h-12 object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : null}
                <div>
                  <p className="font-primary text-sm">{b.roomName}</p>
                  <p className="text-gray-400 text-xs">
                    {b.checkIn} → {b.checkOut} · {b.nights} nights
                  </p>
                  <p className="text-gray-300 text-[10px] font-tertiary uppercase tracking-[1px] mt-0.5">
                    {b.confirmationCode}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Category ratings */}
        <div className="bg-white shadow-sm p-6">
          <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-400 mb-5">
            Rate Your Experience
          </label>
          <div className="space-y-5">
            {CATEGORIES.map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <span className="text-sm text-gray-600 w-36">{label}</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHovered(h => ({ ...h, [key]: star }))}
                      onMouseLeave={() => setHovered(h => ({ ...h, [key]: 0 }))}
                      onClick={() => setRatings(r => ({ ...r, [key]: star }))}
                      className="transition-transform hover:scale-110"
                      aria-label={`Rate ${label} ${star} stars`}
                    >
                      <FaStar
                        className={`text-2xl transition-colors
                          ${(hovered[key] || ratings[key]) >= star
                            ? 'text-accent'
                            : 'text-gray-200'}`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs text-gray-300 font-tertiary w-16 text-right">
                  {ratings[key] > 0 ? LABELS[ratings[key]] : ''}
                </span>
              </div>
            ))}
          </div>

          {overallRating > 0 && (
            <div className="mt-5 pt-4 border-t border-gray-100 flex items-center gap-3">
              <span className="font-tertiary uppercase tracking-[3px] text-xs text-gray-400">
                Overall Rating:
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(s => (
                  <FaStar
                    key={s}
                    className={`text-lg ${overallRatingRounded >= s ? 'text-accent' : 'text-gray-200'}`}
                  />
                ))}
              </div>
              <span className="text-accent font-primary text-xl">{overallRating.toFixed(1)}</span>
            </div>
          )}
        </div>

        {/* Review text */}
        <div className="bg-white shadow-sm p-6 space-y-4">
          <div>
            <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-400 mb-2">
              Review Title *
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              maxLength={200}
              placeholder="Summarise your stay in one line"
              className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition"
            />
          </div>
          <div>
            <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-400 mb-2">
              Your Review *
            </label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              required
              rows={5}
              maxLength={2000}
              placeholder="Tell other guests about your experience…"
              className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition resize-none"
            />
            <p className="text-[10px] text-gray-300 mt-1">{body.length}/2000 characters</p>
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="btn btn-primary btn-lg px-12 disabled:opacity-40 flex items-center gap-3"
        >
          {submitting ? (
            <>
              <FaSpinner className="animate-spin" />
              Submitting…
            </>
          ) : (
            'Submit Review'
          )}
        </button>
      </form>
    </div>
  );
}
