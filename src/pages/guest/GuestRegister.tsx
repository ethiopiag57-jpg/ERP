/**
 * GuestRegister — Create account with Google (one click) or manual form.
 * Google Client ID: 115805151517-gj2nsd80q340pd3tc84m7qakt20u0der.apps.googleusercontent.com
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useGoogleLogin } from '@react-oauth/google';
import {
  FaArrowRight, FaCheckCircle,
  FaUser, FaEnvelope, FaPhone, FaGlobe, FaLock,
} from 'react-icons/fa';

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

export default function GuestRegister() {
  const { guestRegister, guestLoginGoogle, apiError, apiLoading, currentGuest } = useBooking();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/guest';

  // Navigate to the page they came from (or /guest) once registered
  useEffect(() => {
    if (currentGuest) navigate(from, { replace: true });
  }, [currentGuest, navigate, from]);

  // ── Google sign-up ─────────────────────────────────────────────────────────
  const startGoogle = useGoogleLogin({
    flow: 'implicit',
    onSuccess: async (token) => {
      try {
        const res     = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${token.access_token}` },
        });
        const profile = await res.json() as { sub: string; email: string; name: string; picture: string };
        setGoogleOk(true);
        const payload = btoa(JSON.stringify(profile));
        guestLoginGoogle(`h.${payload}.s`);
      } catch {
        setErrors({ google: 'Google sign-up failed. Please try again.' });
      }
    },
    onError: () => setErrors({ google: 'Google sign-up was cancelled.' }),
  });

  // ── Manual form ────────────────────────────────────────────────────────────
  const [googleOk, setGoogleOk] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', nationality: '', password: '', confirm: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const change = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim())                        errs.name     = 'Required';
    if (!/\S+@\S+\.\S+/.test(form.email))         errs.email    = 'Valid email required';
    if (!form.phone.trim())                        errs.phone    = 'Required';
    if (form.password.length < 6)                 errs.password = 'Min 6 characters';
    if (form.password !== form.confirm)            errs.confirm  = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    guestRegister({ name: form.name, email: form.email, phone: form.phone, nationality: form.nationality, password: form.password });
  };

  // Field component
  const F = ({ icon: Icon, label, name, type = 'text', placeholder, req = false }: {
    icon: React.ElementType; label: string; name: keyof typeof form;
    type?: string; placeholder?: string; req?: boolean;
  }) => (
    <div>
      <label className="block text-[11px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-1.5">
        {label}{req && ' *'}
      </label>
      <div className="relative">
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm pointer-events-none" />
        <input
          type={type} name={name} value={form[name]} onChange={change}
          placeholder={placeholder} autoComplete={name}
          className={`w-full border pl-11 pr-4 py-3 text-sm
            focus:outline-none focus:border-accent transition-colors
            ${errors[name] ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}
        />
      </div>
      {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]}</p>}
    </div>
  );

  const busy = apiLoading;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f9f7f4] flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-3">Bloom Addis Hotel</p>
          <h1 className="font-primary text-[38px] mb-1">Create Account</h1>
          <p className="text-gray-400 text-sm">Join our guest programme — free &amp; instant</p>
        </div>

        {/* ── Google sign-up ── */}
        <div className="bg-white shadow-sm border border-gray-100 p-6 mb-4">
          <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-gray-400 mb-4 text-center">
            Fastest way — no form needed
          </p>

          {googleOk ? (
            <div className="flex items-center justify-center gap-3 py-3 text-green-600">
              <FaCheckCircle className="text-xl" />
              <span className="font-tertiary uppercase tracking-[3px] text-sm">Account created with Google!</span>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { setErrors({}); startGoogle(); }}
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
                  Sign up with Google
                </span>
              </button>
              {errors.google && (
                <p className="text-red-500 text-xs text-center mt-2">{errors.google}</p>
              )}
            </>
          )}

          <p className="text-center text-[10px] text-gray-300 font-tertiary uppercase tracking-[2px] mt-3">
            Uses your Google name &amp; email · No password needed
          </p>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-[11px] font-tertiary uppercase tracking-[3px] text-gray-300">
            or create with email
          </span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* ── Manual form ── */}
        <div className="bg-white p-7 shadow-sm border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            <F icon={FaUser}     label="Full Name"        name="name"        placeholder="Your full name"      req />
            <F icon={FaEnvelope} label="Email"            name="email"       type="email"   placeholder="email@example.com" req />
            <F icon={FaPhone}    label="Phone"            name="phone"       type="tel"     placeholder="+251 …"            req />
            <F icon={FaGlobe}    label="Nationality"      name="nationality" placeholder="e.g. Ethiopian" />
            <F icon={FaLock}     label="Password"         name="password"    type="password" placeholder="Min 6 characters" req />
            <F icon={FaLock}     label="Confirm Password" name="confirm"     type="password" placeholder="Repeat password"  req />

            {apiError && (
              <div className="bg-red-50 border border-red-100 px-4 py-3 text-xs text-red-600">
                {apiError}
              </div>
            )}

            <button
              type="submit" disabled={busy}
              className="btn btn-primary btn-lg w-full gap-2 disabled:opacity-60"
            >
              {busy ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account…
                </span>
              ) : (
                <>Create Account <FaArrowRight className="text-xs" /></>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-400 mt-5">
            Already have an account?{' '}
            <Link to="/guest/login" className="text-accent hover:underline font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
