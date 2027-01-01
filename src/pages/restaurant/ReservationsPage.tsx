/**
 * Reservations — manage table reservations with priority tags (VIP, Owner, Corporate, etc.),
 * modern filterable cards, status tracking, and printable "RESERVED FOR..." table tent cards.
 */
import { useState, useEffect, useMemo } from 'react';
import {
  FaPlus, FaTimes, FaEdit, FaCalendarAlt, FaPrint,
  FaCrown, FaBuilding, FaBed, FaBirthdayCake, FaUserTie,
  FaUser, FaGlobeAfrica, FaSearch, FaUsers, FaPhoneAlt,
} from 'react-icons/fa';

const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Reservation {
  id: number;
  table_numbers: number[];
  outlet_name: string;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  guest_name: string;
  guest_phone: string;
  special_requests: string;
  status: string;
}

interface Table {
  id: number;
  number: number;
  seats: number;
}

type TagKey = 'vip' | 'owner' | 'hotel_guest' | 'corporate' | 'birthday' | 'diplomat' | 'regular';

interface TagMeta {
  key: TagKey;
  label: string;
  printLabel: string;
  badgeCls: string;
  chipCls: string;
  accentHex: string;
  icon: React.ComponentType<{ className?: string }>;
}

const RESERVATION_TAGS: TagMeta[] = [
  {
    key: 'vip',
    label: 'VIP',
    printLabel: 'VIP RESERVATION',
    badgeCls: 'bg-amber-100 text-amber-800 border-amber-300',
    chipCls: 'bg-amber-500 text-white border-amber-500',
    accentHex: '#b45309',
    icon: FaCrown,
  },
  {
    key: 'owner',
    label: 'Owner / Family',
    printLabel: "OWNER'S TABLE",
    badgeCls: 'bg-[#1a140d] text-[#e8c57a] border-[#a37d4c]/60',
    chipCls: 'bg-[#1a140d] text-[#e8c57a] border-[#1a140d]',
    accentHex: '#a37d4c',
    icon: FaUserTie,
  },
  {
    key: 'hotel_guest',
    label: 'Hotel Guest',
    printLabel: 'IN-HOUSE GUEST',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    chipCls: 'bg-emerald-600 text-white border-emerald-600',
    accentHex: '#047857',
    icon: FaBed,
  },
  {
    key: 'corporate',
    label: 'Corporate',
    printLabel: 'CORPORATE GUEST',
    badgeCls: 'bg-blue-50 text-blue-700 border-blue-200',
    chipCls: 'bg-blue-600 text-white border-blue-600',
    accentHex: '#1d4ed8',
    icon: FaBuilding,
  },
  {
    key: 'birthday',
    label: 'Celebration',
    printLabel: 'SPECIAL CELEBRATION',
    badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
    chipCls: 'bg-rose-600 text-white border-rose-600',
    accentHex: '#be123c',
    icon: FaBirthdayCake,
  },
  {
    key: 'diplomat',
    label: 'Diplomat',
    printLabel: 'DISTINGUISHED GUEST',
    badgeCls: 'bg-purple-50 text-purple-700 border-purple-200',
    chipCls: 'bg-purple-600 text-white border-purple-600',
    accentHex: '#7e22ce',
    icon: FaGlobeAfrica,
  },
  {
    key: 'regular',
    label: 'Regular',
    printLabel: 'RESERVED TABLE',
    badgeCls: 'bg-gray-100 text-gray-600 border-gray-200',
    chipCls: 'bg-gray-700 text-white border-gray-700',
    accentHex: '#4b5563',
    icon: FaUser,
  },
];

const TAG_MAP: Record<TagKey, TagMeta> = Object.fromEntries(
  RESERVATION_TAGS.map(t => [t.key, t])
) as Record<TagKey, TagMeta>;

const TAG_PREFIX_RE = /^\[TAG:([a-z_]+)\]\s*/i;

function parseTagAndNotes(raw: string): { tag: TagKey; notes: string } {
  const safe = raw ?? '';
  const m = safe.match(TAG_PREFIX_RE);
  if (m) {
    const key = m[1].toLowerCase() as TagKey;
    if (key in TAG_MAP) {
      return { tag: key, notes: safe.slice(m[0].length).trim() };
    }
  }
  return { tag: 'regular', notes: safe.trim() };
}

function serializeTagAndNotes(tag: TagKey, notes: string): string {
  const clean = notes.trim();
  if (tag === 'regular') return clean;
  return clean ? `[TAG:${tag}] ${clean}` : `[TAG:${tag}]`;
}

const STATUS_META: Record<string, { bg: string; dot: string }> = {
  pending:   { bg: 'bg-yellow-100 text-yellow-700',   dot: 'bg-yellow-500' },
  confirmed: { bg: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  cancelled: { bg: 'bg-red-100 text-red-600',         dot: 'bg-red-500' },
  seated:    { bg: 'bg-blue-100 text-blue-700',       dot: 'bg-blue-500' },
  no_show:   { bg: 'bg-gray-100 text-gray-600',       dot: 'bg-gray-400' },
};

function formatDateNice(dateStr: string): string {
  if (!dateStr) return '—';
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeNice(timeStr: string): string {
  if (!timeStr) return '—';
  const [hh, mm] = timeStr.split(':');
  const h = Number(hh);
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${mm ?? '00'} ${suffix}`;
}

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [dateFilter, setDateFilter] = useState('');
  const [tagFilter, setTagFilter] = useState<TagKey | 'all'>('all');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Print preview modal
  const [printRes, setPrintRes] = useState<Reservation | null>(null);
  const [printLayout, setPrintLayout] = useState<'single' | 'tent'>('tent');

  // Dynamic hotel branding/contact info (falls back to Bloom Addis defaults)
  const [hotelInfo, setHotelInfo] = useState({
    name: 'Bloom Addis Hotel',
    tagline: '4-Star Luxury · Addis Ababa',
    address: 'Bole Road, Near Friendship Square, Addis Ababa, Ethiopia',
    phone: '+251 11 551 7777',
    email: 'info@addisbloomhotel.com',
    website: 'www.addisbloomhotel.com',
    logo: '/logo.jpg',
  });

  useEffect(() => {
    fetch(`${BASE}/config/hotel-settings/`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!d) return;
        const addrParts = [d.address, d.city, d.country].filter(Boolean);
        setHotelInfo(prev => ({
          name: d.hotel_name || prev.name,
          tagline: d.tagline || prev.tagline,
          address: addrParts.length > 0 ? addrParts.join(', ') : prev.address,
          phone: d.phone || prev.phone,
          email: d.email || prev.email,
          website: d.website || prev.website,
          logo: d.logo_image_url || d.logo_url || prev.logo,
        }));
      })
      .catch(() => { /* keep defaults silently */ });
  }, []);

  const [form, setForm] = useState({
    tables: [] as number[],
    reservation_date: '',
    reservation_time: '12:00',
    party_size: 2,
    guest_name: '',
    guest_phone: '',
    special_requests: '',
    tag: 'vip' as TagKey,
    status: 'confirmed',
  });

  const load = async () => {
    setLoading(true);
    try {
      const q = dateFilter ? `?date=${dateFilter}` : '';
      const [rr, tr] = await Promise.all([
        fetch(`${BASE}/restaurant/reservations/${q}`, { headers: authHdr() }),
        fetch(`${BASE}/restaurant/tables/`, { headers: authHdr() }),
      ]);
      const [rd, td] = await Promise.all([rr.json(), tr.json()]);
      setReservations(Array.isArray(rd) ? rd : (rd.results ?? []));
      setTables(Array.isArray(td) ? td : (td.results ?? []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [dateFilter]);

  const parsedReservations = useMemo(
    () => reservations.map(r => ({ ...r, ...parseTagAndNotes(r.special_requests) })),
    [reservations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parsedReservations.filter(r => {
      if (tagFilter !== 'all' && r.tag !== tagFilter) return false;
      if (!q) return true;
      return (
        r.guest_name.toLowerCase().includes(q) ||
        (r.guest_phone ?? '').toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        r.table_numbers.join(', ').includes(q)
      );
    });
  }, [parsedReservations, tagFilter, search]);

  const stats = useMemo(() => ({
    total: parsedReservations.length,
    confirmed: parsedReservations.filter(r => r.status === 'confirmed').length,
    seated: parsedReservations.filter(r => r.status === 'seated').length,
    priority: parsedReservations.filter(r => r.tag === 'vip' || r.tag === 'owner' || r.tag === 'diplomat').length,
  }), [parsedReservations]);

  const openNew = () => {
    setForm({
      tables: [],
      reservation_date: new Date().toISOString().slice(0, 10),
      reservation_time: '12:00',
      party_size: 2,
      guest_name: '',
      guest_phone: '',
      special_requests: '',
      tag: 'vip',
      status: 'confirmed',
    });
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (r: Reservation) => {
    const parsed = parseTagAndNotes(r.special_requests);
    setForm({
      tables: r.table_numbers,
      reservation_date: r.reservation_date,
      reservation_time: r.reservation_time,
      party_size: r.party_size,
      guest_name: r.guest_name,
      guest_phone: r.guest_phone,
      special_requests: parsed.notes,
      tag: parsed.tag,
      status: r.status,
    });
    setEditing(r.id);
    setShowForm(true);
  };

  const toggleTable = (num: number) =>
    setForm(f => ({
      ...f,
      tables: f.tables.includes(num) ? f.tables.filter(x => x !== num) : [...f.tables, num],
    }));

  const save = async () => {
    if (!form.guest_name.trim() || !form.reservation_date) return;
    setSaving(true);
    try {
      const payload = {
        tables: form.tables,
        reservation_date: form.reservation_date,
        reservation_time: form.reservation_time,
        party_size: form.party_size,
        guest_name: form.guest_name.trim(),
        guest_phone: form.guest_phone.trim(),
        special_requests: serializeTagAndNotes(form.tag, form.special_requests),
        status: form.status,
      };
      const url = editing
        ? `${BASE}/restaurant/reservations/${editing}/`
        : `${BASE}/restaurant/reservations/`;
      await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: authHdr(),
        body: JSON.stringify(payload),
      });
      await load();
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await fetch(`${BASE}/restaurant/reservations/${id}/`, {
      method: 'PATCH',
      headers: authHdr(),
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handlePrintCard = (r: Reservation) => {
    const parsed = parseTagAndNotes(r.special_requests);
    const meta = TAG_MAP[parsed.tag];
    const tableText = r.table_numbers.length > 0 ? `Table ${r.table_numbers.join(', ')}` : 'Reserved Table';
    const dateText = formatDateNice(r.reservation_date);
    const timeText = formatTimeNice(r.reservation_time);
    const outletText = r.outlet_name || 'Restaurant & Lounge';
    const absoluteLogo = /^https?:\/\//i.test(hotelInfo.logo)
      ? hotelInfo.logo
      : `${window.location.origin}${hotelInfo.logo.startsWith('/') ? '' : '/'}${hotelInfo.logo}`;
    const safeName = r.guest_name.replace(/</g, '&lt;');
    const safeHotel = hotelInfo.name.replace(/</g, '&lt;');
    const safeTagline = hotelInfo.tagline.replace(/</g, '&lt;');
    const safeAddr = hotelInfo.address.replace(/</g, '&lt;');
    const safePhone = hotelInfo.phone.replace(/</g, '&lt;');
    const safeEmail = hotelInfo.email.replace(/</g, '&lt;');
    const safeWeb = hotelInfo.website.replace(/</g, '&lt;');

    const cardHtml = (flipped = false) => `
      <div class="card ${flipped ? 'flipped' : ''}">
        <div class="inner-border">
          <div class="brand-row">
            <img src="${absoluteLogo}" alt="${safeHotel}" class="brand-logo" />
            <div class="brand-text">
              <div class="stars">★ ★ ★ ★</div>
              <div class="hotel">${safeHotel}</div>
              <div class="outlet">${outletText} · ${safeTagline}</div>
            </div>
          </div>
          <div class="tag" style="background:${meta.accentHex};">${meta.printLabel}</div>
          <div class="reserved-word">RESERVED</div>
          <div class="rule"></div>
          <div class="for-label">RESERVED FOR</div>
          <div class="guest-name">${safeName}</div>
          <div class="meta-grid">
            <div><span class="m-lbl">TABLE</span><span class="m-val">${tableText}</span></div>
            <div><span class="m-lbl">DATE</span><span class="m-val">${dateText}</span></div>
            <div><span class="m-lbl">TIME</span><span class="m-val">${timeText}</span></div>
            <div><span class="m-lbl">GUESTS</span><span class="m-val">${r.party_size} Guest${r.party_size !== 1 ? 's' : ''}</span></div>
          </div>
          ${parsed.notes ? `<div class="note">${parsed.notes.replace(/</g, '&lt;')}</div>` : ''}
          <div class="footer">
            <div class="footer-welcome">We look forward to welcoming you</div>
            <div class="footer-info">${safeAddr}</div>
            <div class="footer-contact">${safePhone} &nbsp;·&nbsp; ${safeEmail}${safeWeb ? ` &nbsp;·&nbsp; ${safeWeb}` : ''}</div>
          </div>
        </div>
      </div>
    `;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Reserved — ${r.guest_name.replace(/</g, '&lt;')}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; }
          body {
            margin: 0; padding: 0; background: #fff;
            font-family: Georgia, "Times New Roman", serif;
            color: #14100c;
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            min-height: 100vh;
          }
          .sheet { width: 100%; max-width: 186mm; margin: 0 auto; }
          .card {
            border: 3px solid #a37d4c;
            padding: 6mm;
            background: #fdfbf7;
            text-align: center;
            page-break-inside: avoid;
            margin: 0 auto;
            ${printLayout === 'single' ? 'min-height: 130mm;' : 'height: 124mm;'}
            display: flex; align-items: stretch; justify-content: stretch;
          }
          .card.flipped { transform: rotate(180deg); }
          .inner-border {
            width: 100%;
            border: 1px solid #d4b88c;
            padding: 8mm 10mm;
            display: flex; flex-direction: column; align-items: center; justify-content: center;
          }
          .fold-line {
            border-top: 1px dashed #9ca3af;
            margin: 5mm 0;
            text-align: center;
            position: relative;
          }
          .fold-line span {
            background: #fff; padding: 0 8px; font-family: Arial, sans-serif;
            font-size: 9px; letter-spacing: 2px; color: #9ca3af; position: relative; top: -7px;
          }
          .brand-row {
            display: flex; align-items: center; justify-content: center; gap: 10px;
          }
          .brand-logo {
            width: 44px; height: 44px; border-radius: 50%; object-fit: cover;
            border: 2px solid #a37d4c; background: #fff; flex-shrink: 0;
          }
          .brand-text { text-align: left; }
          .stars { color: #a37d4c; font-size: 10px; letter-spacing: 3px; line-height: 1; margin-bottom: 2px; }
          .hotel { font-family: Arial, sans-serif; font-size: 12px; letter-spacing: 2.5px; color: #1a140d; font-weight: 700; text-transform: uppercase; }
          .outlet { font-family: Arial, sans-serif; font-size: 8.5px; letter-spacing: 1.5px; color: #8c7a60; margin-top: 2px; text-transform: uppercase; }
          .tag {
            display: inline-block; margin: 4mm 0 2.5mm;
            padding: 3.5px 14px; border-radius: 999px; color: #fff;
            font-family: Arial, sans-serif; font-size: 9.5px; font-weight: 700; letter-spacing: 2.5px;
          }
          .reserved-word { font-size: 36px; letter-spacing: 8px; color: #0f0c09; line-height: 1.05; }
          .rule { width: 55px; height: 2px; background: #a37d4c; margin: 3mm auto; }
          .for-label { font-family: Arial, sans-serif; font-size: 8.5px; letter-spacing: 3px; color: #a37d4c; font-weight: 700; }
          .guest-name { font-size: 28px; color: #1a140d; margin: 1.5mm 0 4mm; font-weight: 400; }
          .meta-grid {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
            width: 100%; border-top: 1px solid #e7dcc8; border-bottom: 1px solid #e7dcc8;
            padding: 3mm 0; margin-bottom: 2mm;
          }
          .m-lbl { display: block; font-family: Arial, sans-serif; font-size: 8px; letter-spacing: 2px; color: #9ca3af; margin-bottom: 2px; }
          .m-val { display: block; font-family: Arial, sans-serif; font-size: 11.5px; font-weight: 700; color: #1f1a14; }
          .note { font-style: italic; font-size: 11.5px; color: #6b5b45; margin-top: 1.5mm; }
          .footer { margin-top: auto; padding-top: 2.5mm; font-family: Arial, sans-serif; line-height: 1.45; }
          .footer-welcome { font-size: 9px; letter-spacing: 1.5px; color: #a37d4c; font-weight: 700; text-transform: uppercase; margin-bottom: 1.5px; }
          .footer-info { font-size: 8.5px; color: #5c4b32; }
          .footer-contact { font-size: 8.5px; color: #78716c; margin-top: 1px; }
          @media print {
            body { min-height: auto; }
            .card { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="sheet">
          ${printLayout === 'tent' ? `${cardHtml(true)}<div class="fold-line"><span>✂ FOLD HERE FOR TABLE TENT</span></div>${cardHtml(false)}` : cardHtml(false)}
        </div>
        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 200); };
        </script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Reservations</h1>
          <p className="text-gray-400 text-sm mt-0.5">
            Manage table bookings, priority tags, and printable reserved table cards
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-gray-400 hover:text-gray-700 text-xs font-tertiary uppercase tracking-[1px]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-4 py-2.5 rounded-xl font-tertiary uppercase tracking-[2px] text-xs shadow-sm transition-colors"
          >
            <FaPlus /> New Booking
          </button>
        </div>
      </div>

      {/* Summary Stat Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Bookings', value: stats.total, color: 'text-gray-900' },
          { label: 'Confirmed', value: stats.confirmed, color: 'text-emerald-600' },
          { label: 'Seated', value: stats.seated, color: 'text-blue-600' },
          { label: 'VIP / Priority', value: stats.priority, color: 'text-amber-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 px-4 py-3.5 shadow-sm">
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{s.label}</p>
            <p className={`font-primary text-2xl mt-0.5 leading-none ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search + Tag Filter Pills */}
      <div className="bg-white rounded-2xl border border-gray-100 p-3 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative lg:w-64 shrink-0">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search guest, phone, table..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setTagFilter('all')}
            className={`px-3 py-1.5 rounded-full text-[10px] font-tertiary uppercase tracking-[1.5px] border transition-colors ${
              tagFilter === 'all'
                ? 'bg-accent text-white border-accent'
                : 'bg-white text-gray-500 border-gray-200 hover:border-accent/40'
            }`}
          >
            All ({parsedReservations.length})
          </button>
          {RESERVATION_TAGS.map(t => {
            const Icon = t.icon;
            const count = parsedReservations.filter(r => r.tag === t.key).length;
            const active = tagFilter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTagFilter(t.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-tertiary uppercase tracking-[1.5px] border transition-colors ${
                  active ? t.chipCls : 'bg-white text-gray-600 border-gray-200 hover:border-accent/40'
                }`}
              >
                <Icon className="text-[9px]" />
                <span>{t.label}</span>
                {count > 0 && <span className="opacity-75">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reservation List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 gap-3">
          <FaCalendarAlt className="text-5xl text-gray-200" />
          <p className="text-gray-400 text-sm">
            {dateFilter || tagFilter !== 'all' || search
              ? 'No reservations match your filters'
              : 'No reservations yet'}
          </p>
          <button
            type="button"
            onClick={openNew}
            className="bg-accent text-white px-6 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px]"
          >
            Add Reservation
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => {
            const meta = STATUS_META[r.status] ?? STATUS_META.pending;
            const tagMeta = TAG_MAP[r.tag];
            const TagIcon = tagMeta.icon;
            return (
              <div
                key={r.id}
                className={`bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-md transition-all ${
                  r.tag === 'vip'
                    ? 'border-amber-300/80'
                    : r.tag === 'owner'
                    ? 'border-[#a37d4c]/60'
                    : 'border-gray-100'
                }`}
              >
                {/* Time & Date Box */}
                <div className="w-16 h-14 rounded-xl bg-[#faf7f2] border border-[#ede8e0] flex flex-col items-center justify-center shrink-0">
                  <p className="text-xs font-bold text-gray-800 leading-tight">{r.reservation_time.slice(0, 5)}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {new Date(`${r.reservation_date}T12:00:00`).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </p>
                </div>

                {/* Guest Info & Tags */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">
                      Reserved for
                    </span>
                    <p className="font-semibold text-gray-900 text-base">{r.guest_name}</p>
                    <span
                      className={`inline-flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1.5px] px-2.5 py-0.5 rounded-full border ${tagMeta.badgeCls}`}
                    >
                      <TagIcon className="text-[9px]" /> {tagMeta.label}
                    </span>
                    <span
                      className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${meta.bg}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <FaUsers className="text-accent text-[10px]" /> {r.party_size} guests
                    </span>
                    <span className="text-gray-300">·</span>
                    <span className="font-medium text-gray-700">
                      Tables: {r.table_numbers.join(', ') || 'Unassigned'}
                    </span>
                    {r.guest_phone && (
                      <>
                        <span className="text-gray-300">·</span>
                        <span className="inline-flex items-center gap-1">
                          <FaPhoneAlt className="text-accent text-[9px]" /> {r.guest_phone}
                        </span>
                      </>
                    )}
                  </div>
                  {r.notes && (
                    <p className="text-xs text-amber-700 bg-amber-50/70 inline-block px-2.5 py-1 rounded-lg mt-1.5">
                      {r.notes}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPrintRes(r)}
                    title="Print Reserved Table Card"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-accent/40 bg-accent/10 text-accent hover:bg-accent hover:text-white text-xs font-tertiary uppercase tracking-[1.5px] transition-colors"
                  >
                    <FaPrint className="text-[11px]" />
                    <span>Print Card</span>
                  </button>
                  <select
                    value={r.status}
                    onChange={e => updateStatus(r.id, e.target.value)}
                    className="text-xs border border-gray-200 rounded-xl px-2.5 py-1.5 bg-white focus:outline-none focus:border-accent"
                  >
                    {Object.keys(STATUS_META).map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    aria-label="Edit reservation"
                    className="w-8 h-8 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-500 hover:text-accent hover:border-accent/40 transition-colors"
                  >
                    <FaEdit className="text-xs" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New / Edit Reservation Drawer */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b sticky top-0 bg-white z-10">
              <h3 className="font-primary text-xl">{editing ? 'Edit' : 'New'} Reservation</h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"
              >
                <FaTimes />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Tag Selector */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">
                  Reservation Tag / Priority
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {RESERVATION_TAGS.map(t => {
                    const Icon = t.icon;
                    const active = form.tag === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setForm(f => ({ ...f, tag: t.key }))}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                          active
                            ? `${t.chipCls} shadow-sm`
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-accent/40'
                        }`}
                      >
                        <Icon className="text-[11px] shrink-0" />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={form.reservation_date}
                    onChange={e => setForm(f => ({ ...f, reservation_date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    Time *
                  </label>
                  <input
                    type="time"
                    value={form.reservation_time}
                    onChange={e => setForm(f => ({ ...f, reservation_time: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  Reserved For (Guest / Group Name) *
                </label>
                <input
                  value={form.guest_name}
                  onChange={e => setForm(f => ({ ...f, guest_name: e.target.value }))}
                  placeholder="e.g. Mr. Dawit Bekele / Ambassador..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    Phone
                  </label>
                  <input
                    value={form.guest_phone}
                    onChange={e => setForm(f => ({ ...f, guest_phone: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    Party Size
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.party_size}
                    onChange={e => setForm(f => ({ ...f, party_size: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">
                  Tables
                </label>
                <div className="flex flex-wrap gap-2">
                  {tables.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTable(t.number)}
                      className={`w-10 h-10 rounded-xl text-sm font-bold border-2 transition-all ${
                        form.tables.includes(t.number)
                          ? 'bg-accent border-accent text-white'
                          : 'border-gray-200 text-gray-600 hover:border-accent/40'
                      }`}
                    >
                      {t.number}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  Special Requests / Note
                </label>
                <textarea
                  value={form.special_requests}
                  onChange={e => setForm(f => ({ ...f, special_requests: e.target.value }))}
                  rows={2}
                  placeholder="Window seat, birthday cake, owner hosting..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
                >
                  {Object.keys(STATUS_META).map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-6 pb-6 border-t pt-3 flex gap-2.5">
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    const current = reservations.find(x => x.id === editing);
                    if (current) setPrintRes({
                      ...current,
                      guest_name: form.guest_name,
                      guest_phone: form.guest_phone,
                      party_size: form.party_size,
                      reservation_date: form.reservation_date,
                      reservation_time: form.reservation_time,
                      table_numbers: form.tables,
                      special_requests: serializeTagAndNotes(form.tag, form.special_requests),
                    });
                  }}
                  className="px-4 py-3.5 rounded-xl border border-accent/40 text-accent hover:bg-accent hover:text-white transition-colors flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1.5px]"
                >
                  <FaPrint /> Print
                </button>
              )}
              <button
                type="button"
                onClick={save}
                disabled={saving || !form.guest_name || !form.reservation_date}
                className="flex-1 py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}
              >
                {saving ? 'Saving…' : 'Save Reservation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Reserved Table Card Preview Modal */}
      {printRes && (() => {
        const parsed = parseTagAndNotes(printRes.special_requests);
        const tagMeta = TAG_MAP[parsed.tag];
        const tableText = printRes.table_numbers.length > 0
          ? `Table ${printRes.table_numbers.join(', ')}`
          : 'Reserved Table';
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setPrintRes(null)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b flex items-center justify-between bg-gray-50">
                <div>
                  <h3 className="font-primary text-lg text-gray-900">Printable Table Reservation Card</h3>
                  <p className="text-[11px] text-gray-400">Print as a foldable table tent or single table card</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintRes(null)}
                  className="w-8 h-8 rounded-full bg-gray-200/70 hover:bg-gray-200 flex items-center justify-center text-gray-600"
                >
                  <FaTimes className="text-xs" />
                </button>
              </div>

              {/* Layout Toggle */}
              <div className="px-5 pt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintLayout('tent')}
                  className={`px-4 py-1.5 rounded-full text-[10px] font-tertiary uppercase tracking-[2px] border transition-colors ${
                    printLayout === 'tent'
                      ? 'bg-[#0f0c09] text-accent border-[#0f0c09]'
                      : 'border-gray-200 text-gray-500 hover:border-accent/40'
                  }`}
                >
                  Foldable Table Tent (2-Sided)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintLayout('single')}
                  className={`px-4 py-1.5 rounded-full text-[10px] font-tertiary uppercase tracking-[2px] border transition-colors ${
                    printLayout === 'single'
                      ? 'bg-[#0f0c09] text-accent border-[#0f0c09]'
                      : 'border-gray-200 text-gray-500 hover:border-accent/40'
                  }`}
                >
                  Single Card
                </button>
              </div>

              {/* Live Luxury Card Preview */}
              <div className="p-5">
                <div className="border-[3px] border-[#a37d4c] bg-[#fdfbf7] p-3">
                  <div className="border border-[#d4b88c] px-5 py-6 text-center">
                    <div className="flex items-center justify-center gap-3 mb-2">
                      <img
                        src={hotelInfo.logo}
                        alt={hotelInfo.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#a37d4c] bg-white shrink-0 shadow-sm"
                      />
                      <div className="text-left">
                        <p className="text-[#a37d4c] text-[10px] tracking-[3px] leading-none mb-1">★ ★ ★ ★</p>
                        <p className="font-tertiary uppercase tracking-[2.5px] text-xs text-[#1a140d] font-bold leading-tight">
                          {hotelInfo.name}
                        </p>
                        <p className="font-tertiary uppercase tracking-[1.5px] text-[9px] text-[#8c7a60] mt-0.5">
                          {printRes.outlet_name || 'Restaurant & Lounge'} · {hotelInfo.tagline}
                        </p>
                      </div>
                    </div>
                    <div
                      className="inline-block mt-2.5 mb-2 px-4 py-1 rounded-full text-white text-[10px] font-tertiary uppercase tracking-[2.5px] font-bold"
                      style={{ backgroundColor: tagMeta.accentHex }}
                    >
                      {tagMeta.printLabel}
                    </div>
                    <h4 className="font-primary text-3xl sm:text-4xl tracking-[6px] text-[#0f0c09] mt-1">
                      RESERVED
                    </h4>
                    <div className="w-14 h-[2px] bg-[#a37d4c] mx-auto my-3" />
                    <p className="font-tertiary uppercase tracking-[3px] text-[9px] text-[#a37d4c] font-bold">
                      Reserved For
                    </p>
                    <p className="font-primary text-2xl sm:text-3xl text-[#1a140d] mt-1 mb-4">
                      {printRes.guest_name}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[#e7dcc8] py-3 text-center">
                      <div>
                        <p className="text-[8px] font-tertiary uppercase tracking-[2px] text-gray-400">Table</p>
                        <p className="text-xs font-bold text-gray-900 mt-0.5">{tableText}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-tertiary uppercase tracking-[2px] text-gray-400">Date</p>
                        <p className="text-xs font-bold text-gray-900 mt-0.5">{formatDateNice(printRes.reservation_date)}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-tertiary uppercase tracking-[2px] text-gray-400">Time</p>
                        <p className="text-xs font-bold text-gray-900 mt-0.5">{formatTimeNice(printRes.reservation_time)}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-tertiary uppercase tracking-[2px] text-gray-400">Party</p>
                        <p className="text-xs font-bold text-gray-900 mt-0.5">{printRes.party_size} Guest{printRes.party_size !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    {parsed.notes && (
                      <p className="text-xs italic text-[#6b5b45] mt-3">{parsed.notes}</p>
                    )}
                    <div className="mt-4 pt-3 border-t border-[#e7dcc8]/70 space-y-0.5">
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-[#a37d4c] font-bold">
                        We look forward to welcoming you
                      </p>
                      <p className="text-[10px] text-[#5c4b32]">{hotelInfo.address}</p>
                      <p className="text-[10px] text-gray-500">
                        {hotelInfo.phone} · {hotelInfo.email}{hotelInfo.website ? ` · ${hotelInfo.website}` : ''}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 flex gap-2.5 justify-end">
                <button
                  type="button"
                  onClick={() => setPrintRes(null)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-xs font-tertiary uppercase tracking-[2px] hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintCard(printRes)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-xs font-tertiary uppercase tracking-[2px] shadow-md hover:opacity-95 transition-opacity"
                  style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}
                >
                  <FaPrint /> Print Card
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
