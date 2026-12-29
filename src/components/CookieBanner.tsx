import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaCookieBite, FaTimes } from 'react-icons/fa';

/**
 * GDPR-style cookie consent banner — shown once per session until accepted/declined.
 */
export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem('abh_cookies');
    if (!accepted) setTimeout(() => setVisible(true), 1500);
  }, []);

  const accept = () => { localStorage.setItem('abh_cookies', 'accepted'); setVisible(false); };
  const decline = () => { localStorage.setItem('abh_cookies', 'declined'); setVisible(false); };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-primary border-t border-white/10 shadow-2xl">
      <div className="container mx-auto max-w-7xl px-4 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <FaCookieBite className="text-accent text-2xl shrink-0 mt-0.5" />
          <div>
            <p className="text-white font-primary text-base mb-1">We use cookies</p>
            <p className="text-white/50 text-xs leading-relaxed max-w-xl">
              Bloom Addis Hotel uses cookies to enhance your browsing experience, analyse site traffic, and personalise content.
              By clicking "Accept", you consent to our use of cookies.{' '}
              <Link to="/contact" className="text-accent hover:underline">Learn more</Link>.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={decline}
            className="font-tertiary uppercase tracking-[3px] text-xs text-white/40 hover:text-white transition-colors px-4 py-2 border border-white/10 hover:border-white/30">
            Decline
          </button>
          <button onClick={accept}
            className="font-tertiary uppercase tracking-[3px] text-xs bg-accent text-white hover:bg-accent-hover transition-colors px-6 py-2">
            Accept All
          </button>
          <button onClick={decline} aria-label="Close" className="text-white/30 hover:text-white transition-colors ml-1">
            <FaTimes />
          </button>
        </div>
      </div>
    </div>
  );
}
