/**
 * GuestLogin — Sign in with Google (one click) or email + password.
 * Google Client ID: 115805151517-gj2nsd80q340pd3tc84m7qakt20u0der.apps.googleusercontent.com
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useGoogleLogin } from '@react-oauth/google';
import { FaEnvelope, FaLock, FaArrowRight, FaCheckCircle } from 'react-icons/fa';

// ── Google logo (official SVG) ─────────────────────────────────────────────────
function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.2l6.7-6.7C35.7 2.4 30.2 0 24 0 14.6 0 6.6 5.5 2.8 13.5l7.8 6C12.4 13.2 17.8 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.5 2.9-2.2 5.4-4.7 7.1l7.3 5.7c4.3-3.9 6.7-9.7 6.7-16.8z"/>
      <path fill="#FBBC05" d="M10.6 28.4A14.5 14.5 0 0 1 9.5 24c0-1.5.3-3 .7-4.4l-7.8-6A23.9 23.9 0 0 0 0 24c0 3.9.9 7.5 2.8 10.5l7.8-6.1z"/>
      <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.3-5.7c-2 1.4-4.6 2.2-7.9 2.2-6.2 0-11.5-4.2-13.4-9.9l-7.8 6C6.5 42.4 14.6 48 24 48z"/>
    </svg>
  );
}

const DEMO = [
  { name: 'Abebe Girma',    email: 'abebe@example.com', password: 'guest123', flag: '🇪🇹' },
  { name: 'Sara Tadesse',   email: 'sara@example.com',  password: 'guest123', flag: '🇪🇹' },
  { name: 'James Thornton', email: 'james@example.com', password: 'guest123', flag: '🇬🇧' },
];

export default function GuestLogin() {
  const { guestLogin, guestLoginGoogle, apiError, apiLoading, currentGuest } = useBooking();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/guest';

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [localErr, setLocalErr] = useState('');
  const [googleOk, setGoogleOk] = useState(false);

  // Redirect back to the page they tried to access (or /guest as fallback)
  useEffect(() => {
    if (currentGuest) navigate(from, { replace: true });
  }, [currentGuest, navigate, from]);

  // ── Google login ───────────────────────────────────────────────────────────
  const startGoogle = useGoogleLogin({
    flow: 'implicit',
    onSuccess: async (token) => {
      try {
        const res     = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${token.access_token}` },
        });
        const profile = await res.json() as { sub: string; email: string; name: string; picture: string };
        setGoogleOk(true);
        // Encode profile as fake JWT payload so guestLoginGoogle can parse it
        const payload = btoa(JSON.stringify(profile));
        guestLoginGoogle(`h.${payload}.s`);
      } catch {
        setLocalErr('Google sign-in failed. Please try again.');
      }
    },
    onError: () => setLocalErr('Google sign-in was cancelled.'),
  });

  // ── Manual login ───────────────────────────────────────────────────────────
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr('');
    guestLogin(email.trim(), password);
  };

  // ── Demo one-click ─────────────────────────────────────────────────────────
  const loginDemo = (acc: typeof DEMO[0]) => {
    setLocalErr('');
    setEmail(acc.email);
    setPassword(acc.password);
    guestLogin(acc.email, acc.password);
  };

  const error = localErr || apiError || '';
  const busy  = apiLoading;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f9f7f4] flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-3">Bloom Addis Hotel</p>
          <h1 className="font-primary text-[38px] mb-1">Welcome Back</h1>
          <p className="text-gray-400 text-sm">Sign in to manage your reservations</p>
        </div>

        {/* ── Google button ── */}
        <div className="bg-white shadow-sm border border-gray-100 p-6 mb-4">
          {googleOk ? (
            <div className="flex items-center justify-center gap-3 py-3 text-green-600">
              <FaCheckCircle className="text-xl" />
              <span className="font-tertiary uppercase tracking-[3px] text-sm">Signed in with Google!</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => { setLocalErr(''); startGoogle(); }}
              disabled={busy}
              className="w-full flex items-center justify-center gap-3
                border-2 border-gray-200 bg-white py-3.5 px-6
                hover:border-[#4285F4] hover:bg-[#f8f9ff]
                active:scale-[0.98] transition-all duration-200
                disabled:opacity-50 disabled:cursor-not-allowed
                shadow-sm hover:shadow-md"
              style={{ borderRadius: 4 }}
            >
              <GoogleLogo />
              <span className="font-sans font-medium text-[15px]" style={{ color: '#3c4043' }}>
                Continue with Google
              </span>
            </button>
          )}
          <p className="text-center text-[10px] text-gray-300 font-tertiary uppercase tracking-[2px] mt-3">
            One click · No password needed · Secure
          </p>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-[11px] font-tertiary uppercase tracking-[3px] text-gray-300">or</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* ── Demo accounts ── */}
        <div className="bg-white border border-accent/20 shadow-sm mb-4">
          <div className="px-5 pt-4 pb-3">
            <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-accent mb-3">
              ✦ Demo accounts — click to login instantly
            </p>
            <div className="space-y-2">
              {DEMO.map(acc => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => loginDemo(acc)}
                  disabled={busy}
                  className="w-full flex items-center justify-between gap-3
                    bg-[#faf8f5] px-4 py-3 text-left
                    hover:bg-accent/5 transition-colors group
                    disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{acc.flag}</span>
                    <div>
                      <p className="text-sm font-medium text-primary leading-tight">{acc.name}</p>
                      <p className="text-[11px] text-gray-400 font-tertiary">{acc.email}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-accent
                    flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Login <FaArrowRight className="text-[8px]" />
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-300 font-tertiary mt-2">
              Password: <b className="text-gray-400">guest123</b>
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-[11px] font-tertiary uppercase tracking-[3px] text-gray-300">
            or sign in with email
          </span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* ── Email/password form ── */}
        <div className="bg-white p-7 shadow-sm border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">
                Email Address
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm pointer-events-none" />
                <input
                  type="email" required value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com" autoComplete="email"
                  className="w-full border border-gray-200 pl-11 pr-4 py-3 text-sm
                    focus:outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">
                Password
              </label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm pointer-events-none" />
                <input
                  type="password" required value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" autoComplete="current-password"
                  className="w-full border border-gray-200 pl-11 pr-4 py-3 text-sm
                    focus:outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-100 px-4 py-3 text-xs text-red-600 flex gap-2">
                <span className="shrink-0">⚠</span><span>{error}</span>
              </div>
            )}

            <button
              type="submit" disabled={busy}
              className="btn btn-primary btn-lg w-full gap-2 disabled:opacity-60"
            >
              {busy ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </span>
              ) : (
                <>Sign In <FaArrowRight className="text-xs" /></>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-400 mt-5">
            No account?{' '}
            <Link to="/guest/register" className="text-accent hover:underline font-medium">
              Create one free
            </Link>
          </p>
        </div>

        <div className="flex justify-end mt-5">
          <Link to="/admin/login"
            className="text-[11px] font-tertiary uppercase tracking-[3px] text-gray-400 hover:text-accent transition-colors">
            Staff / Admin Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
