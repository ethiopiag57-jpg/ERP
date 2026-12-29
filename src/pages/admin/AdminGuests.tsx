import React, { useState, useEffect, useCallback } from 'react';
import { useBooking } from '../../context/BookingContext';
import type { Guest } from '../../types';
import * as api from '../../api';
import { FaSearch, FaTrash, FaEdit, FaCheck, FaTimes, FaSync, FaEye, FaDownload } from 'react-icons/fa';

// ── Avatar color palette (6 colors) ──────────────────────────────────────────
const AVATAR_COLORS = [
  'bg-accent',
  'bg-blue-500',
  'bg-emerald-500',
  'bg-violet-500',
  'bg-rose-500',
  'bg-teal-500',
];
function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffffffff;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ── Flag emoji lookup ─────────────────────────────────────────────────────────
const FLAG_MAP: Record<string, string> = {
  ethiopia: '🇪🇹', usa: '🇺🇸', 'united states': '🇺🇸', uk: '🇬🇧',
  'united kingdom': '🇬🇧', germany: '🇩🇪', france: '🇫🇷', china: '🇨🇳',
  india: '🇮🇳', kenya: '🇰🇪', nigeria: '🇳🇬', egypt: '🇪🇬', canada: '🇨🇦',
  australia: '🇦🇺', italy: '🇮🇹', spain: '🇪🇸', japan: '🇯🇵', brazil: '🇧🇷',
  sweden: '🇸🇪', norway: '🇳🇴', netherlands: '🇳🇱', switzerland: '🇨🇭',
  uae: '🇦🇪', 'united arab emirates': '🇦🇪', 'saudi arabia': '🇸🇦',
  turkey: '🇹🇷', ghana: '🇬🇭', tanzania: '🇹🇿', rwanda: '🇷🇼', 'south africa': '🇿🇦',
};
function flagEmoji(nationality: string): string {
  return FLAG_MAP[nationality.trim().toLowerCase()] ?? '';
}

type FilterType = 'all' | 'has-bookings' | 'no-bookings';

export default function AdminGuests() {
  const { guests: ctxGuests, bookings, updateGuest, deleteGuest, refreshBookings, apiLoading } = useBooking();
  const [dbGuests,   setDbGuests]   = useState<Guest[]>([]);
  const [loadingDb,  setLoadingDb]  = useState(false);
  const [search,     setSearch]     = useState('');
  const [filter,     setFilter]     = useState<FilterType>('all');
  const [editing,    setEditing]    = useState<string | null>(null);
  const [editForm,   setEditForm]   = useState({ name: '', phone: '', nationality: '' });
  const [deleting,   setDeleting]   = useState<string | null>(null);
  const [deleteInProgress, setDeleteInProgress] = useState(false);
  const [detailGuest, setDetailGuest] = useState<Guest | null>(null);

  const loadGuestsFromDb = useCallback(async () => {
    setLoadingDb(true);
    try {
      const res = await api.fetchAdminUsers('guest');
      const mapped: Guest[] = (res?.results ?? []).map(u => ({
        id:          String(u.id),
        name:        u.name || u.email,
        email:       u.email,
        phone:       u.phone || '',
        nationality: u.nationality || '',
        password:    '',
        createdAt:   u.created_at || '',
      }));
      setDbGuests(mapped);
    } catch {
      // fallback to context guests
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => { loadGuestsFromDb(); }, [loadGuestsFromDb]);

  // Merge DB guests with any extra local context guests (deduped by email)
  const guests: Guest[] = (() => {
    if (dbGuests.length === 0) return ctxGuests;
    const emails = new Set(dbGuests.map(g => g.email.toLowerCase()));
    const extra  = ctxGuests.filter(g => g.email && !emails.has(g.email.toLowerCase()));
    return [...dbGuests, ...extra];
  })();

  // ── KPI calculations ─────────────────────────────────────────────────────────
  const thisMonth = new Date().toISOString().slice(0, 7);
  const matchGuestBooking = (g: Guest, b: typeof bookings[number]) =>
    String(b.guestId) === String(g.id) || (!!g.email && b.guestEmail?.toLowerCase() === g.email.toLowerCase());

  const guestsWithBookings = guests.filter(g =>
    bookings.some(b => matchGuestBooking(g, b))
  );
  const newThisMonth = guests.filter(g => g.createdAt?.startsWith(thisMonth)).length;
  const topSpender = guests.reduce<{ name: string; amount: number }>(
    (acc, g) => {
      const spent = bookings
        .filter(b => matchGuestBooking(g, b) && b.paymentStatus === 'paid')
        .reduce((s, b) => s + b.totalPrice, 0);
      return spent > acc.amount ? { name: g.name, amount: spent } : acc;
    },
    { name: '—', amount: 0 }
  );

  // ── Filtered list ────────────────────────────────────────────────────────────
  const shown = guests
    .filter(g => {
      if (!search) return true;
      return [g.name, g.email, g.phone, g.nationality].some(v => v?.toLowerCase().includes(search.toLowerCase()));
    })
    .filter(g => {
      if (filter === 'all') return true;
      const hasB = bookings.some(b => matchGuestBooking(g, b));
      return filter === 'has-bookings' ? hasB : !hasB;
    });

  const startEdit = (gId: string) => {
    const g = guests.find(x => x.id === gId)!;
    setEditForm({ name: g.name, phone: g.phone, nationality: g.nationality });
    setEditing(gId);
  };
  const saveEdit = async (gId: string) => {
    updateGuest(gId, editForm);
    setDbGuests(prev => prev.map(g => g.id === gId ? { ...g, ...editForm } : g));
    setEditing(null);
    const numId = Number(gId);
    if (!Number.isNaN(numId) && numId > 0) {
      try { await api.updateAdminUser(numId, editForm); } catch {}
    }
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Email', 'Phone', 'Nationality', 'Bookings', 'Total Spent ($)', 'Member Since'];
    const rows = shown.map(g => {
      const gb = bookings.filter(b => matchGuestBooking(g, b));
      const spent = gb.filter(b => b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0);
      return [g.name, g.email, g.phone || '', g.nationality || '', gb.length, spent.toFixed(2), g.createdAt?.slice(0, 10) || '']
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `guests_directory_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const FILTER_TABS: { value: FilterType; label: string }[] = [
    { value: 'all',          label: 'All' },
    { value: 'has-bookings', label: 'Has Bookings' },
    { value: 'no-bookings',  label: 'No Bookings' },
  ];

  const KPIs = [
    { label: 'Total Guests',       value: guests.length,                                                               sub: 'registered accounts', icon: '👥', bg: 'from-accent to-amber-700'       },
    { label: 'Guests w/ Bookings', value: guestsWithBookings.length,                                                   sub: `${Math.round((guestsWithBookings.length / (guests.length || 1)) * 100)}% of guests`, icon: '📋', bg: 'from-blue-600 to-blue-800' },
    { label: 'Top Spender ($)',    value: topSpender.amount > 0 ? `$${topSpender.amount.toLocaleString()}` : '—',      sub: topSpender.name,       icon: '🏆', bg: 'from-violet-600 to-violet-800' },
    { label: 'New This Month',     value: newThisMonth,                                                                sub: thisMonth,             icon: '✨', bg: 'from-emerald-600 to-emerald-800' },
  ];

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-gray-400 mb-0.5">People</p>
          <h1 className="font-primary text-3xl text-gray-900">Guest Directory</h1>
          <p className="text-sm text-gray-400 mt-1">
            {guests.length} registered {guests.length === 1 ? 'account' : 'accounts'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[2px] px-4 py-2 rounded-xl border border-emerald-200 text-emerald-600 hover:bg-emerald-50 transition-colors"
          >
            <FaDownload className="text-xs" /> Export CSV
          </button>
          <button
            onClick={() => { refreshBookings(); loadGuestsFromDb(); }}
            disabled={apiLoading || loadingDb}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[2px] px-4 py-2 rounded-xl border border-gray-200 text-gray-400 hover:text-accent hover:border-accent transition-colors disabled:opacity-40"
          >
            <FaSync className={`text-sm ${apiLoading || loadingDb ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* ── KPI cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {KPIs.map(({ label, value, sub, icon, bg }) => (
          <div key={label} className={`bg-gradient-to-br ${bg} rounded-2xl p-5 shadow-md text-white`}>
            <div className="flex items-center justify-between mb-3">
              <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-white/70">{label}</p>
              <span className="text-2xl">{icon}</span>
            </div>
            <p className="font-primary text-3xl leading-none mb-1">{value}</p>
            <p className="text-[10px] text-white/60 font-tertiary uppercase tracking-[1px] truncate">{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Search + filter tabs ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search guests…"
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <div className="flex gap-1.5">
          {FILTER_TABS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold uppercase tracking-[2px] transition-colors ${
                filter === value
                  ? 'bg-accent text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-400 hover:border-accent hover:text-accent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Guest', 'Email', 'Phone', 'Nationality', 'Bookings', 'Total Spent', 'Member Since', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <p className="text-5xl mb-3">🔍</p>
                    <p className="text-gray-400 font-tertiary text-sm">No guests found matching your search.</p>
                    <p className="text-gray-300 text-xs mt-1">Try a different search term or filter.</p>
                  </td>
                </tr>
              )}
              {shown.map((g, idx) => {
                const guestBookings = bookings.filter(b => matchGuestBooking(g, b));
                const totalSpent = guestBookings
                  .filter(b => b.paymentStatus === 'paid')
                  .reduce((s, b) => s + b.totalPrice, 0);
                const isEditing = editing === g.id;
                const color = avatarColor(g.name);

                return (
                  <React.Fragment key={g.id}>
                    {/* Delete confirmation row */}
                    {deleting === g.id && (
                      <tr className="bg-red-50 border-t border-red-100">
                        <td colSpan={8} className="px-4 py-3">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-sm text-red-600">
                              Delete <b>{g.name}</b> and all their data? This cannot be undone.
                            </span>
                            <div className="flex gap-2">
                              <button
                                onClick={async () => {
                                  setDeleteInProgress(true);
                                  const numId = Number(g.id);
                                  if (!Number.isNaN(numId) && numId > 0) {
                                    try { await api.deleteAdminUser(numId); } catch {}
                                  }
                                  setDbGuests(prev => prev.filter(x => x.id !== g.id));
                                  await deleteGuest(g.id);
                                  setDeleting(null);
                                  setDeleteInProgress(false);
                                }}
                                disabled={deleteInProgress}
                                className="text-[10px] font-bold uppercase tracking-[2px] bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 disabled:opacity-60 transition-colors"
                              >
                                {deleteInProgress ? 'Deleting…' : 'Confirm Delete'}
                              </button>
                              <button
                                onClick={() => setDeleting(null)}
                                className="text-[10px] font-bold uppercase tracking-[2px] border border-gray-300 text-gray-500 px-4 py-1.5 rounded-lg hover:border-gray-400 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Main row */}
                    <tr className={`border-t border-gray-50 hover:bg-gray-50/40 transition-colors ${idx % 2 !== 0 ? 'bg-gray-50/20' : ''}`}>

                      {/* Guest name */}
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <input
                            value={editForm.name}
                            onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                            className="border border-accent rounded-lg px-2 py-1 text-sm w-36 focus:outline-none"
                          />
                        ) : (
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-full ${color} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                              {g.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-sm text-gray-800">{g.name}</span>
                          </div>
                        )}
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3 text-xs text-gray-500">{g.email}</td>

                      {/* Phone */}
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {isEditing ? (
                          <input
                            value={editForm.phone}
                            onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))}
                            className="border border-accent rounded-lg px-2 py-1 text-sm w-32 focus:outline-none"
                          />
                        ) : (g.phone || '—')}
                      </td>

                      {/* Nationality */}
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {isEditing ? (
                          <input
                            value={editForm.nationality}
                            onChange={e => setEditForm(f => ({ ...f, nationality: e.target.value }))}
                            className="border border-accent rounded-lg px-2 py-1 text-sm w-28 focus:outline-none"
                          />
                        ) : (
                          g.nationality
                            ? <span>{flagEmoji(g.nationality)} {g.nationality}</span>
                            : <span className="text-gray-300">—</span>
                        )}
                      </td>

                      {/* Booking count badge */}
                      <td className="px-4 py-3">
                        {guestBookings.length > 0 ? (
                          <span className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded-full bg-accent/10 text-accent text-[10px] font-bold">
                            {guestBookings.length}
                          </span>
                        ) : (
                          <span className="text-gray-300 text-xs">0</span>
                        )}
                      </td>

                      {/* Total spent */}
                      <td className="px-4 py-3">
                        {totalSpent > 0 ? (
                          <span className="text-sm font-semibold text-emerald-600">${totalSpent.toLocaleString()}</span>
                        ) : (
                          <span className="text-gray-300 text-xs">—</span>
                        )}
                      </td>

                      {/* Member since */}
                      <td className="px-4 py-3 text-xs text-gray-400">{g.createdAt?.slice(0, 10) ?? '—'}</td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEdit(g.id)}
                                title="Save"
                                className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors"
                              >
                                <FaCheck className="text-[10px]" />
                              </button>
                              <button
                                onClick={() => setEditing(null)}
                                title="Cancel"
                                className="w-7 h-7 rounded-lg bg-gray-50 text-gray-400 hover:bg-gray-100 flex items-center justify-center transition-colors"
                              >
                                <FaTimes className="text-[10px]" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => setDetailGuest(g)}
                                title="View Bookings"
                                className="w-7 h-7 rounded-lg bg-amber-50 text-accent hover:bg-amber-100 flex items-center justify-center transition-colors"
                              >
                                <FaEye className="text-[10px]" />
                              </button>
                              <button
                                onClick={() => startEdit(g.id)}
                                title="Edit"
                                className="w-7 h-7 rounded-lg bg-blue-50 text-blue-500 hover:bg-blue-100 flex items-center justify-center transition-colors"
                              >
                                <FaEdit className="text-[10px]" />
                              </button>
                              <button
                                onClick={() => setDeleting(g.id)}
                                title="Delete"
                                className="w-7 h-7 rounded-lg bg-red-50 text-red-400 hover:bg-red-100 flex items-center justify-center transition-colors"
                              >
                                <FaTrash className="text-[10px]" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Guest Detail & Booking History Modal ── */}
      {detailGuest && (() => {
        const gb = bookings.filter(b => matchGuestBooking(detailGuest, b));
        const spent = gb.filter(b => b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0);
        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setDetailGuest(null)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-full ${avatarColor(detailGuest.name)} flex items-center justify-center text-white font-bold`}>
                    {detailGuest.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-primary text-xl text-gray-900">{detailGuest.name}</h3>
                    <p className="text-xs text-gray-400">{detailGuest.email} {detailGuest.phone ? `· ${detailGuest.phone}` : ''}</p>
                  </div>
                </div>
                <button onClick={() => setDetailGuest(null)} className="text-gray-400 hover:text-gray-700 p-1">
                  <FaTimes />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-[1.5px] text-gray-400">Bookings</p>
                  <p className="font-primary text-xl text-gray-900">{gb.length}</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-[1.5px] text-emerald-600">Total Spent</p>
                  <p className="font-primary text-xl text-emerald-700">${spent.toLocaleString()}</p>
                </div>
                <div className="bg-amber-50 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-[1.5px] text-amber-700">Nationality</p>
                  <p className="text-xs font-semibold text-gray-800 mt-1">{detailGuest.nationality || '—'}</p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-2">Booking History</p>
                {gb.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center bg-gray-50 rounded-xl">No bookings recorded for this guest.</p>
                ) : (
                  <div className="space-y-2">
                    {gb.map(b => (
                      <div key={b.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/50 text-xs">
                        <div>
                          <p className="font-semibold text-gray-800">{b.roomName || `Room #${b.roomId}`}</p>
                          <p className="text-[11px] text-gray-400">{b.checkIn} → {b.checkOut}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">${b.totalPrice.toLocaleString()}</p>
                          <span className="text-[10px] uppercase tracking-[1px] text-accent font-semibold">{b.status} · {b.paymentStatus}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
