import { useState } from 'react';
import { useBooking } from '../../context/BookingContext';
import { FaCheck, FaExclamationTriangle, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import * as api from '../../api';

export default function GuestProfile() {
  const { currentGuest, updateGuest, apiLoading } = useBooking();
  const [form, setForm] = useState({
    name:        currentGuest?.name        ?? '',
    phone:       currentGuest?.phone       ?? '',
    nationality: currentGuest?.nationality ?? '',
  });
  const [saved, setSaved]   = useState(false);
  const [error, setError]   = useState<string | null>(null);

  // Change password state
  const [pwForm,   setPwForm]   = useState({ old_password: '', new_password: '', confirm: '' });
  const [showOld,  setShowOld]  = useState(false);
  const [showNew,  setShowNew]  = useState(false);
  const [pwSaved,  setPwSaved]  = useState(false);
  const [pwError,  setPwError]  = useState<string | null>(null);
  const [pwLoading,setPwLoading]= useState(false);

  if (!currentGuest) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!form.name.trim()) { setError('Name is required.'); return; }
    updateGuest(currentGuest.id, form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSaved(false);
    if (pwForm.new_password !== pwForm.confirm) { setPwError('New passwords do not match.'); return; }
    if (pwForm.new_password.length < 8) { setPwError('New password must be at least 8 characters.'); return; }
    setPwLoading(true);
    try {
      await api.changePassword(pwForm.old_password, pwForm.new_password);
      setPwSaved(true);
      setPwForm({ old_password: '', new_password: '', confirm: '' });
      setTimeout(() => setPwSaved(false), 3000);
    } catch (err: unknown) {
      const e = err as { body?: { old_password?: string[]; detail?: string } };
      setPwError(e?.body?.old_password?.[0] ?? e?.body?.detail ?? 'Could not change password.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div>
      <h2 className="font-primary text-3xl mb-2">My Profile</h2>
      <p className="text-gray-400 text-sm mb-8">Update your personal information.</p>

      <div className="space-y-6 max-w-lg">
        {/* Profile form */}
        <div className="bg-white shadow-sm p-8">
          {saved && (
            <div className="flex items-center gap-2 bg-green-50 text-green-600 px-4 py-3 mb-6 text-sm">
              <FaCheck /> Profile updated successfully.
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-3 mb-6 text-sm">
              <FaExclamationTriangle /> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Full Name *</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                required
                className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition" />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Email</label>
              <input value={currentGuest.email} disabled
                className="w-full border border-gray-100 px-4 py-3 text-sm bg-gray-50 text-gray-400 cursor-not-allowed" />
              <p className="text-xs text-gray-300 mt-1">Email cannot be changed.</p>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Phone</label>
              <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition" />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Nationality</label>
              <input value={form.nationality} onChange={e => setForm(f => ({ ...f, nationality: e.target.value }))}
                className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition" />
            </div>
            <button type="submit" disabled={apiLoading} className="btn btn-primary btn-lg px-10 disabled:opacity-60">
              {apiLoading ? 'Saving…' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Change password */}
        <div className="bg-white shadow-sm p-8">
          <h3 className="font-primary text-xl mb-1 flex items-center gap-2">
            <FaLock className="text-accent text-base" /> Change Password
          </h3>
          <p className="text-gray-400 text-xs font-tertiary uppercase tracking-[2px] mb-6">Update your account password</p>

          {pwSaved && (
            <div className="flex items-center gap-2 bg-green-50 text-green-600 px-4 py-3 mb-5 text-sm">
              <FaCheck /> Password changed successfully.
            </div>
          )}
          {pwError && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-3 mb-5 text-sm">
              <FaExclamationTriangle /> {pwError}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Current Password *</label>
              <div className="relative">
                <input type={showOld ? 'text' : 'password'} value={pwForm.old_password}
                  onChange={e => setPwForm(f => ({ ...f, old_password: e.target.value }))}
                  required className="w-full border border-gray-200 px-4 py-3 pr-10 text-sm focus:outline-none focus:border-accent transition" />
                <button type="button" onClick={() => setShowOld(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showOld ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">New Password *</label>
              <div className="relative">
                <input type={showNew ? 'text' : 'password'} value={pwForm.new_password}
                  onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))}
                  required minLength={8} className="w-full border border-gray-200 px-4 py-3 pr-10 text-sm focus:outline-none focus:border-accent transition" />
                <button type="button" onClick={() => setShowNew(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showNew ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              <p className="text-xs text-gray-300 mt-1">Minimum 8 characters.</p>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-500 mb-2">Confirm New Password *</label>
              <input type="password" value={pwForm.confirm}
                onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                required className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition" />
            </div>
            <button type="submit" disabled={pwLoading || !pwForm.old_password || !pwForm.new_password}
              className="btn btn-primary px-8 disabled:opacity-60">
              {pwLoading ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
