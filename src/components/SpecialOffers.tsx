import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaTag, FaSpinner } from 'react-icons/fa';
import type { ApiPackage } from '../api';
import { useReveal } from '../hooks/useReveal';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export default function SpecialOffers() {
  const ref = useReveal<HTMLElement>();
  const [packages, setPackages] = useState<ApiPackage[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  useEffect(() => {
    // Use plain fetch so we bypass the JWT auth layer entirely — packages is public
    fetch(`${API_BASE}/packages/`)
      .then(r => (r.ok ? r.json() : []))
      .then((data: ApiPackage[] | { results: ApiPackage[] }) => {
        const list: ApiPackage[] = Array.isArray(data) ? data : (data?.results ?? []);
        // Normalise image URLs through the Vite /media proxy
        list.forEach(p => {
          if (p.image_url && p.image_url.startsWith('http://localhost:8000')) {
            p.image_url = p.image_url.replace('http://localhost:8000', '');
          }
        });
        setPackages(list);
      })
      .catch(err => {
        console.error('SpecialOffers fetch error:', err);
        setError('Failed to load');
      })
      .finally(() => setLoading(false));
  }, []);

  // Don't render the section at all if there are no active packages and not loading
  if (!loading && packages.length === 0 && !error) return null;

  return (
    <section ref={ref} className="py-12 sm:py-16 lg:py-20 bg-[#faf7f2]">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Section heading */}
        <div className="reveal text-center mb-8 sm:mb-10">
          <span className="section-label">Limited Time</span>
          <h2 className="font-primary text-3xl sm:text-4xl lg:text-[45px]">Special Offers</h2>
          <div className="title-divider" />
          <p className="text-gray-500 max-w-2xl mx-auto -mt-4 text-sm">
            Exceptional value curated for every kind of traveller — from early planners to romantic getaways and extended business stays.
          </p>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="flex items-center justify-center py-16 text-gray-300 gap-3">
            <FaSpinner className="animate-spin text-accent text-xl" />
          </div>
        )}

        {/* Offer cards */}
        {!loading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {packages.map((pkg, i) => (
              <div
                key={pkg.id}
                className="group relative flex flex-col rounded-2xl overflow-hidden border border-[#ede8e0] shadow-md bg-white hover:shadow-xl hover:border-accent/40 transition-all duration-300 animate-fade-up"
                style={{ animationDelay: `${i * 120}ms`, animationFillMode: 'both' }}
              >
                {/* Image */}
                <div className="relative h-56 overflow-hidden bg-[#f3f0eb]">
                  {pkg.image_url ? (
                    <img
                      src={pkg.image_url}
                      alt={pkg.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-600"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FaTag className="text-5xl text-[#d4c9bc]" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f05]/55 to-transparent" />

                  {/* Badge */}
                  {pkg.badge && (
                    <div className="absolute top-4 right-4 bg-accent px-3 py-1">
                      <span className="font-tertiary uppercase tracking-[2px] text-[10px] text-white font-semibold">
                        {pkg.badge}
                      </span>
                    </div>
                  )}

                  {/* Icon bottom-left */}
                  <div className="absolute bottom-4 left-5">
                    <div className="w-9 h-9 bg-accent flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <FaTag className="text-white text-sm" />
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="flex flex-col flex-1 p-8 group-hover:bg-[#faf8f5] transition-colors duration-300">
                  {pkg.subtitle && (
                    <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-accent mb-2">
                      {pkg.subtitle}
                    </p>
                  )}
                  <h3 className="font-primary text-2xl mb-3">{pkg.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed flex-1 mb-4">{pkg.description}</p>

                  {/* Pricing */}
                  {(pkg.original_price || pkg.discounted_price) && (
                    <div className="flex items-baseline gap-2 mb-5">
                      {pkg.discounted_price && (
                        <span className="font-primary text-2xl text-accent">
                          ${pkg.discounted_price}
                          <span className="text-gray-400 text-xs font-tertiary">/night</span>
                        </span>
                      )}
                      {pkg.original_price && pkg.discounted_price && (
                        <span className="text-gray-300 text-sm line-through">${pkg.original_price}</span>
                      )}
                      {pkg.original_price && !pkg.discounted_price && (
                        <span className="font-primary text-2xl text-accent">
                          ${pkg.original_price}
                          <span className="text-gray-400 text-xs font-tertiary">/night</span>
                        </span>
                      )}
                    </div>
                  )}

                  <Link
                    to="/rooms"
                    className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-xs text-accent hover:gap-4 transition-all group/link"
                  >
                    Book Now
                    <FaArrowRight className="text-[10px] group-hover/link:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom CTA */}
        {!loading && packages.length > 0 && (
          <div className="text-center mt-12">
            <Link
              to="/rooms"
              className="inline-flex items-center gap-3 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-8 py-4 hover:bg-accent/90 transition-colors duration-300"
            >
              View All Rooms & Rates
              <FaArrowRight className="text-[10px]" />
            </Link>
          </div>
        )}

      </div>
    </section>
  );
}
