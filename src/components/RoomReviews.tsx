import { useState, useEffect } from 'react';
import { FaStar } from 'react-icons/fa';
import * as api from '../api';

interface RoomReviewsProps {
  roomId: number;
  roomName: string;
}

export default function RoomReviews({ roomId, roomName }: RoomReviewsProps) {
  const [reviews, setReviews] = useState<api.ApiReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchPublicReviews(roomId)
      .then(data => {
        setReviews(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [roomId]);

  if (loading) {
    return (
      <div className="py-8 text-center text-gray-400 text-sm">
        Loading reviews...
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="bg-gray-50 border border-gray-100 p-8 text-center">
        <FaStar className="text-gray-200 text-4xl mx-auto mb-3" />
        <p className="text-gray-400 text-sm">
          No reviews yet for {roomName}.
        </p>
        <p className="text-gray-300 text-xs mt-1">
          Be the first to share your experience!
        </p>
      </div>
    );
  }

  const avgRating = (reviews.reduce((sum, r) => sum + parseFloat(r.overall_rating), 0) / reviews.length).toFixed(1);

  return (
    <div>
      {/* Header with average rating */}
      <div className="flex items-center gap-6 mb-8 pb-6 border-b border-gray-100">
        <div className="text-center">
          <div className="font-primary text-5xl text-accent mb-1">{avgRating}</div>
          <div className="flex gap-1 mb-1 justify-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <FaStar
                key={star}
                className={`text-sm ${parseFloat(avgRating) >= star ? 'text-accent' : 'text-gray-200'}`}
              />
            ))}
          </div>
          <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
            {reviews.length} Review{reviews.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Category averages */}
        <div className="flex-1 grid grid-cols-2 gap-3">
          {[
            { label: 'Comfort', key: 'rating_room_comfort' },
            { label: 'Cleanliness', key: 'rating_cleanliness' },
            { label: 'Service', key: 'rating_service' },
            { label: 'Value', key: 'rating_value' },
          ].map(({ label, key }) => {
            const avg = reviews.reduce((sum, r) => sum + (Number(r?.[key as keyof api.ApiReview]) || 0), 0) / reviews.length;
            const nonZero = reviews.filter(r => (Number(r?.[key as keyof api.ApiReview]) || 0) > 0).length;
            if (nonZero === 0) return null;
            return (
              <div key={key} className="flex items-center justify-between">
                <span className="text-xs text-gray-500">{label}</span>
                <div className="flex items-center gap-1.5">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <FaStar
                        key={s}
                        className={`text-[10px] ${avg >= s ? 'text-accent' : 'text-gray-200'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-400 font-medium">{avg.toFixed(1)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reviews list */}
      <div className="space-y-6">
        {reviews.map((review) => (
          <div key={review.id} className="border-b border-gray-50 pb-6 last:border-0 last:pb-0">
            {/* Review header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center text-accent font-primary text-lg shrink-0">
                  {review.guest_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-sm">{review.guest_name}</p>
                  <p className="text-xs text-gray-400">
                    {new Date(review.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <FaStar
                    key={star}
                    className={`text-sm ${parseFloat(review.overall_rating) >= star ? 'text-accent' : 'text-gray-200'}`}
                  />
                ))}
              </div>
            </div>

            {/* Review title */}
            <h4 className="font-primary text-lg mb-2">{review.title}</h4>

            {/* Review body */}
            <p className="text-gray-600 text-sm leading-relaxed">{review.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
