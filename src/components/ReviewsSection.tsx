import { useState, useEffect } from 'react';
import { FaStar, FaQuoteLeft, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { useReveal } from '../hooks/useReveal';
import * as api from '../api';

export default function ReviewsSection() {
  const ref = useReveal<HTMLElement>();
  const [reviews, setReviews] = useState<api.ApiReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    api.fetchPublicReviews()
      .then(data => {
        setReviews(data.slice(0, 10)); // Show max 10 reviews
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0
    ? (reviews.reduce((sum, r) => sum + parseFloat(r.overall_rating), 0) / totalReviews).toFixed(1)
    : '0.0';

  const nextReview = () => {
    setCurrentIndex((prev) => (prev + 1) % totalReviews);
  };

  const prevReview = () => {
    setCurrentIndex((prev) => (prev - 1 + totalReviews) % totalReviews);
  };

  if (loading) {
    return (
      <section ref={ref} className="py-16 sm:py-20 lg:py-28 bg-gray-50">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8 xl:px-0">
          <div className="text-center text-gray-400">Loading reviews...</div>
        </div>
      </section>
    );
  }

  if (totalReviews === 0) {
    return null; // Don't show section if no reviews
  }

  const currentReview = reviews[currentIndex];

  return (
    <section ref={ref} className="py-16 sm:py-20 lg:py-28 bg-gray-50 overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 lg:px-8 xl:px-0">
        
        {/* ── Section header ── */}
        <div className="text-center mb-12">
          <span className="section-label">Guest Reviews</span>
          <h2 className="font-primary text-3xl sm:text-4xl lg:text-[42px] leading-tight mt-2">
            What Our <span className="text-gold">Guests Say</span>
          </h2>
          
          {/* Overall rating */}
          <div className="flex items-center justify-center gap-4 mt-6">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <FaStar
                  key={star}
                  className={`text-2xl ${parseFloat(avgRating) >= star ? 'text-accent' : 'text-gray-200'}`}
                />
              ))}
            </div>
            <div>
              <span className="font-primary text-4xl text-accent">{avgRating}</span>
              <span className="text-gray-400 text-sm"> / 5.0</span>
            </div>
            <div className="text-gray-400 text-sm">
              · {totalReviews}+ Review{totalReviews !== 1 ? 's' : ''}
            </div>
          </div>
        </div>

        {/* ── Featured review carousel ── */}
        <div className="relative max-w-4xl mx-auto">
          
          {/* Navigation buttons */}
          {totalReviews > 1 && (
            <>
              <button
                onClick={prevReview}
                className="absolute left-2 sm:left-0 top-1/2 -translate-y-1/2 sm:-translate-x-12 
                  w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white shadow-lg border border-[#ede8e0] flex items-center justify-center
                  text-accent hover:bg-accent hover:text-white transition-all z-10
                  disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Previous review"
              >
                <FaChevronLeft />
              </button>
              
              <button
                onClick={nextReview}
                className="absolute right-2 sm:right-0 top-1/2 -translate-y-1/2 sm:translate-x-12
                  w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white shadow-lg border border-[#ede8e0] flex items-center justify-center
                  text-accent hover:bg-accent hover:text-white transition-all z-10
                  disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Next review"
              >
                <FaChevronRight />
              </button>
            </>
          )}

          {/* Review card */}
          <div className="bg-white rounded-2xl border border-[#ede8e0] shadow-xl p-6 sm:p-12 relative">
            {/* Quote icon */}
            <div className="absolute top-8 left-8 w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
              <FaQuoteLeft className="text-accent text-xl" />
            </div>

            {/* Review content */}
            <div className="pt-8">
              {/* Stars */}
              <div className="flex gap-1 mb-4 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <FaStar
                    key={star}
                    className={`text-xl ${parseFloat(currentReview.overall_rating) >= star ? 'text-accent' : 'text-gray-200'}`}
                  />
                ))}
              </div>

              {/* Title */}
              <h3 className="font-primary text-2xl text-center mb-4">
                {currentReview.title}
              </h3>

              {/* Body */}
              <p className="text-gray-600 text-center leading-relaxed mb-6 max-w-2xl mx-auto">
                "{currentReview.body}"
              </p>

              {/* Divider */}
              <div className="flex items-center gap-3 my-6">
                <div className="h-px flex-1 bg-gray-100" />
                <div className="w-2 h-2 rounded-full bg-accent/40" />
                <div className="h-px flex-1 bg-gray-100" />
              </div>

              {/* Author info */}
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center text-accent font-primary text-2xl mx-auto mb-3">
                  {currentReview.guest_name.charAt(0).toUpperCase()}
                </div>
                <p className="font-primary text-lg">{currentReview.guest_name}</p>
                <p className="text-gray-400 text-sm font-tertiary uppercase tracking-[2px]">
                  Stayed in {currentReview.room_name}
                </p>
                <p className="text-gray-300 text-xs mt-1">
                  {new Date(currentReview.created_at).toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>

              {/* Category ratings */}
              <div className="mt-8 pt-6 border-t border-gray-100">
                <p className="font-tertiary uppercase tracking-[3px] text-xs text-gray-400 text-center mb-4">
                  Detailed Ratings
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Room Comfort', value: currentReview.rating_room_comfort },
                    { label: 'Cleanliness', value: currentReview.rating_cleanliness },
                    { label: 'Service', value: currentReview.rating_service },
                    { label: 'Food & Dining', value: currentReview.rating_food_dining },
                    { label: 'Location', value: currentReview.rating_location },
                    { label: 'Value', value: currentReview.rating_value },
                  ].filter(r => r.value > 0).map((rating) => (
                    <div key={rating.label} className="text-center">
                      <p className="text-xs text-gray-500 mb-1">{rating.label}</p>
                      <div className="flex gap-0.5 justify-center">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <FaStar
                            key={star}
                            className={`text-sm ${rating.value >= star ? 'text-accent' : 'text-gray-200'}`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Pagination dots */}
          {totalReviews > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {reviews.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    idx === currentIndex
                      ? 'bg-accent w-8'
                      : 'bg-gray-300 hover:bg-accent/50'
                  }`}
                  aria-label={`Go to review ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── All reviews grid (optional - show a few more) ── */}
        {totalReviews > 3 && (
          <div className="mt-16">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.slice(0, 6).map((review) => (
                <div
                  key={review.id}
                  className="bg-white p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-50"
                >
                  {/* Stars */}
                  <div className="flex gap-1 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <FaStar
                        key={star}
                        className={`text-sm ${parseFloat(review.overall_rating) >= star ? 'text-accent' : 'text-gray-200'}`}
                      />
                    ))}
                  </div>

                  {/* Title */}
                  <h4 className="font-primary text-lg mb-2 line-clamp-1">
                    {review.title}
                  </h4>

                  {/* Body */}
                  <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-3">
                    {review.body}
                  </p>

                  {/* Author */}
                  <div className="flex items-center gap-3 pt-4 border-t border-gray-50">
                    <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-accent font-primary text-sm shrink-0">
                      {review.guest_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{review.guest_name}</p>
                      <p className="text-xs text-gray-400 truncate">{review.room_name}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
