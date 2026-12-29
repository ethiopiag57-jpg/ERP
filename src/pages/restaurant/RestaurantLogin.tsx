/**
 * Restaurant Manager login page.
 * Works with OR without the Django backend.
 * Demo credentials are accepted locally — no API call needed.
 */
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { FaUtensils, FaEnvelope, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';

// ── Demo accounts that work without a backend ─────────────────────────────────
const DEMO_RESTAURANT_ACCOUNTS: Record<string, { password: string; name: string; role: string }> = {
  'restaurant@addisbloom.com': { password: 'Demo@1234', name: 'Restaurant Manager', role: 'restaurant_manager' },
};

export default function RestaurantLogin() {
  const { adminLogin, currentAdmin, apiLoading, apiError } = useBooking();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/restaurant';

  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [showPass,   setShowPass]   = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading,    setLoading]    = useState(false);

  // Redirect if already logged in — role-based destination
  useEffect(() => {
    if (!currentAdmin) return;
    if (currentAdmin.role === 'restaurant_manager') {
      navigate(from, { replace: true });
    } else if (['admin', 'manager'].includes(currentAdmin.role)) {
      // admin/manager don't belong in the restaurant portal
      navigate('/admin', { replace: true });
    }
  }, [currentAdmin, from, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLoading(true);

    // 1. Try demo/local accounts first (works without backend)
    const demo = DEMO_RESTAURANT_ACCOUNTS[email.toLowerCase().trim()];
    if (demo && demo.password === password) {
      // Store admin in localStorage so the app treats them as logged in
      const fakeUser = {
        id:         999,
        email:      email.toLowerCase().trim(),
        name:       demo.name,
        phone:      '',
        nationality: '',
        role:       demo.role,
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('abh_user', JSON.stringify(fakeUser));
      localStorage.setItem('abh_access_token', 'demo-token-restaurant');
      // Only restaurant_manager belongs here; others go to admin portal
      const dest = demo.role === 'restaurant_manager' ? from : '/admin';
      window.location.href = dest;
      return;
    }

    // 2. Fall back to real backend authentication
    adminLogin(email, password);
    setLoading(false);
  };

  const fillDemo = () => {
    setEmail('restaurant@addisbloom.com');
    setPassword('Demo@1234');
  };

  const displayError = localError ?? apiError;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0f0c09] to-[#1a1208] p-4">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <FaUtensils className="text-white text-2xl" />
          </div>
          <p className="font-tertiary uppercase tracking-[4px] text-accent text-[11px] mb-1">Bloom Addis Hotel</p>
          <h1 className="font-primary text-white text-3xl">Restaurant Portal</h1>
          <p className="text-white/40 text-sm mt-1">Sign in as Restaurant Manager</p>
        </div>

        {/* Card */}
        <form onSubmit={handleSubmit}
          className="bg-white/5 border border-white/10 backdrop-blur-sm p-8 space-y-5">

          {displayError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3">
              {displayError}
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-white/50 mb-2">
              Email Address
            </label>
            <div className="relative">
              <FaEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-sm" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="restaurant@addisbloom.com"
                className="w-full bg-white/5 border border-white/10 text-white placeholder-white/20
                  pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-white/50 mb-2">
              Password
            </label>
            <div className="relative">
              <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-sm" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 text-white placeholder-white/20
                  pl-10 pr-10 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
              />
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                {showPass ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button type="submit" disabled={loading || apiLoading}
            className="w-full bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs
              py-3.5 hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {(loading || apiLoading) ? 'Signing In…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-white/20 text-xs mt-6 font-tertiary">
          Bloom Addis Hotel · Restaurant Management System
        </p>

        {/* Demo credentials */}
        <div className="mt-4 border border-accent/20 bg-accent/5 p-4 text-center space-y-2">
          <p className="font-tertiary uppercase tracking-[3px] text-accent text-[9px]">Demo Account</p>
          <button type="button" onClick={fillDemo}
            className="block w-full text-white/50 hover:text-white text-xs font-tertiary transition-colors">
            restaurant@addisbloom.com
          </button>
          <p className="text-white/30 text-[10px]">Password: Demo@1234 · click to fill</p>
        </div>
      </div>
    </div>
  );
}
