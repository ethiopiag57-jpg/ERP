/**
 * QR Code Manager — luxury branded QR cards + print config panel.
 * /restaurant/qrcodes  (admin) and /admin/restaurant-qrcodes
 */
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useRestaurant } from '../../context/RestaurantContext';
import type { ApiRestaurantTable, PhysicalRoom } from '../../api';
import * as api from '../../api';
import { LogoPng } from '../../assets';
import {
  FaQrcode, FaDownload, FaSync, FaExternalLinkAlt,
  FaTimes, FaPlus, FaPrint, FaExpand, FaCog, FaSave,
  FaCheck, FaRegCalendarAlt, FaGlobe, FaPhone, FaMapMarkerAlt,
  FaEnvelope, FaPalette, FaLink, FaCheckSquare,
} from 'react-icons/fa';

// ─── QR image URL (via api.qrserver.com) ─────────────────────────────────────
function qrUrl(data: string, size = 220) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}&color=000000&bgcolor=ffffff&margin=6&qzone=1`;
}

// ─── Resolve URL encoded inside the QR image ─────────────────────────────────
function getBaseOrigin(lanIp: string): string {
  const { protocol, hostname, port } = window.location;
  const p = port ? `:${port}` : '';
  if ((hostname === 'localhost' || hostname === '127.0.0.1') && lanIp) {
    return `${protocol}//${lanIp}${p}`;
  }
  return `${protocol}//${hostname}${p}`;
}

function resolveQrData(table: ApiRestaurantTable, baseOrigin: string): string {
  return `${baseOrigin}/restaurant/table/${table.number}`;
}

// ─── Build clickable open-menu link ──────────────────────────────────────────
function menuUrl(tableNumber: number, direct = false, baseOrigin = ''): string {
  const origin = baseOrigin || `${window.location.protocol}//${window.location.host}`;
  return `${origin}/restaurant/table/${tableNumber}${direct ? '?direct=1' : ''}`;
}

function roomMenuUrl(roomNumber: string, baseOrigin = ''): string {
  const origin = baseOrigin || `${window.location.protocol}//${window.location.host}`;
  return `${origin}/restaurant/room/${encodeURIComponent(roomNumber)}`;
}

// ─── Card config stored in localStorage ──────────────────────────────────────
interface CardConfig {
  hotelName: string;
  tagline: string;
  website: string;
  phone: string;
  address: string;
  email: string;
  validFrom: string;
  validTo: string;
  customNote: string;
  theme: 'dark' | 'light' | 'gold';
  logoUrl: string;   // base64 data URL or remote URL or empty string
}

const CONFIG_KEY = 'qr_card_config';
const LOGO_KEY = 'qr_card_logo';   // stored separately — base64 can be large

function defaultConfig(): CardConfig {
  return {
    hotelName: 'Bloom Addis Hotel',
    tagline: 'Luxury · Tradition · Excellence',
    website: 'www.bloomaddishotel.com',
    phone: '+251 11 123 4567',
    address: 'Bole Road, Addis Ababa, Ethiopia',
    email: 'info@bloomaddishotel.com',
    validFrom: '',
    validTo: '',
    customNote: 'Scan & order from your phone — no app needed',
    theme: 'dark',
    logoUrl: LogoPng,
  };
}

function loadConfig(): CardConfig {
  try {
    const s = localStorage.getItem(CONFIG_KEY);
    const cfg = s ? { ...defaultConfig(), ...JSON.parse(s) } : defaultConfig();
    // Logo stored separately to avoid 5MB localStorage limit
    const logo = localStorage.getItem(LOGO_KEY) || LogoPng;
    return { ...cfg, logoUrl: logo };
  } catch { /* */ }
  return defaultConfig();
}

function saveConfig(cfg: CardConfig) {
  try {
    const { logoUrl, ...rest } = cfg;
    localStorage.setItem(CONFIG_KEY, JSON.stringify(rest));
    // Store logo separately (base64 strings can be very large)
    if (logoUrl) {
      localStorage.setItem(LOGO_KEY, logoUrl);
    } else {
      localStorage.removeItem(LOGO_KEY);
    }
  } catch (e) {
    console.warn('Could not save QR config:', e);
  }
}

// ─── Config Panel ─────────────────────────────────────────────────────────────
function ConfigPanel({ config, onSave, onClose, onSyncSettings }: {
  config: CardConfig;
  onSave: (c: CardConfig) => void;
  onClose: () => void;
  onSyncSettings: () => Promise<void>;
}) {
  const [form, setForm] = useState<CardConfig>(config);
  const [saved, setSaved] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Keep form in sync when parent config changes (e.g. after auto-sync on mount)
  useEffect(() => { setForm(config); }, [config]);
  const set = (k: keyof CardConfig) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = () => {
    saveConfig(form);
    onSave(form);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1200);
  };

  const Field = ({ label, icon: Icon, k, type = 'text', placeholder = '' }: {
    label: string; icon: React.ElementType; k: keyof CardConfig; type?: string; placeholder?: string;
  }) => (
    <div>
      <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5 flex items-center gap-1.5">
        <Icon className="text-accent text-[9px]" /> {label}
      </label>
      <input type={type} value={form[k] as string} onChange={set(k)} placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors bg-white" />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#c9a84c,#f5d07a)' }}>
              <FaCog className="text-white text-sm" />
            </div>
            <div>
              <h3 className="font-primary text-xl text-gray-900">QR Card Config</h3>
              <p className="text-xs text-gray-400">Customize what prints on every card</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
            <FaTimes className="text-xs" />
          </button>
        </div>

        {/* Sync banner */}
        <div className="mx-6 mt-4 mb-1 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <FaLink className="text-blue-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-blue-800">Auto-sync from Hotel Settings</p>
            <p className="text-[10px] text-blue-500 mt-0.5">Pull hotel name, logo, contact info from Admin → Settings</p>
          </div>
          <button
            onClick={async () => {
              setSyncing(true);
              await onSyncSettings();
              // Refresh form with latest config (wait for async base64 conversion)
              setTimeout(() => {
                try {
                  const s = localStorage.getItem('qr_card_config');
                  const logo = localStorage.getItem('qr_card_logo') ?? '';
                  if (s) setForm(f => ({ ...f, ...JSON.parse(s), logoUrl: logo }));
                } catch { /* */ }
                setSyncing(false);
              }, 2000);
            }}
            disabled={syncing}
            className="shrink-0 flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors disabled:opacity-50">
            {syncing ? <><FaSync className="animate-spin text-[10px]" /> Syncing…</> : <><FaLink className="text-[10px]" /> Sync Now</>}
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Hotel identity */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-500 mb-1">Hotel Identity</p>
            <Field label="Hotel / Restaurant Name" icon={FaGlobe} k="hotelName" placeholder="Bloom Addis Hotel" />
            <Field label="Tagline" icon={FaPalette} k="tagline" placeholder="Luxury · Tradition · Excellence" />
            {/* Logo upload */}
            <div>
              <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                <FaPalette className="text-accent text-[9px]" /> Hotel Logo (for printed cards)
              </label>
              <div className="flex items-center gap-3">
                {form.logoUrl && (
                  <div className="w-14 h-14 rounded-full border-2 border-yellow-400 flex items-center justify-center overflow-hidden shrink-0 shadow-md"
                    style={{ background: 'linear-gradient(135deg,#c9a84c,#f5d07a)', padding: '3px' }}>
                    <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
                      <img src={form.logoUrl} alt="logo" className="w-10 h-10 object-contain" />
                    </div>
                  </div>
                )}
                <label className="flex-1 cursor-pointer">
                  <div className="border-2 border-dashed border-gray-200 rounded-lg px-3 py-2.5 text-center text-xs text-gray-400 hover:border-accent hover:text-accent transition-colors">
                    {form.logoUrl ? '📷 Change logo' : '📷 Upload logo (PNG / JPG / SVG)'}
                  </div>
                  <input type="file" accept="image/*" className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = ev => setForm(f => ({ ...f, logoUrl: ev.target?.result as string }));
                      reader.readAsDataURL(file);
                    }} />
                </label>
                {form.logoUrl && (
                  <button onClick={() => setForm(f => ({ ...f, logoUrl: '' }))}
                    className="text-gray-300 hover:text-red-400 transition-colors text-xs">
                    ✕ Remove
                  </button>
                )}
              </div>
              <p className="text-[10px] text-gray-300 mt-1.5">Logo appears at the top of every printed QR card</p>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-500 mb-1">Contact Info</p>
            <Field label="Website" icon={FaGlobe} k="website" placeholder="www.bloomaddishotel.com" />
            <Field label="Phone" icon={FaPhone} k="phone" placeholder="+251 11 123 4567" />
            <Field label="Address" icon={FaMapMarkerAlt} k="address" placeholder="Bole Road, Addis Ababa" />
            <Field label="Email" icon={FaEnvelope} k="email" placeholder="info@bloomaddishotel.com" />
          </div>

          {/* Validity dates */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-500 mb-1">Validity Period (optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <FaRegCalendarAlt className="text-accent text-[9px]" /> Valid From
                </label>
                <input type="date" value={form.validFrom} onChange={set('validFrom')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <FaRegCalendarAlt className="text-accent text-[9px]" /> Valid Until
                </label>
                <input type="date" value={form.validTo} onChange={set('validTo')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
              </div>
            </div>
          </div>

          {/* Custom note + theme */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-500 mb-1">Card Appearance</p>
            <div>
              <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                <FaPalette className="text-accent text-[9px]" /> Scan Instruction Text
              </label>
              <textarea value={form.customNote} onChange={set('customNote')} rows={2}
                placeholder="Scan & order from your phone — no app needed"
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent resize-none" />
            </div>
            <div>
              <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                <FaPalette className="text-accent text-[9px]" /> Card Theme
              </label>
              <div className="flex gap-2">
                {(['dark', 'light', 'gold'] as const).map(t => (
                  <button key={t} onClick={() => setForm(f => ({ ...f, theme: t }))}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wide border-2 transition-all
                      ${form.theme === t ? 'border-accent text-accent' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    {t === 'dark' ? '⚫ Dark' : t === 'light' ? '⚪ Light' : '🟡 Gold'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-5">
          <button onClick={handleSave}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-bold text-sm uppercase tracking-widest shadow-lg shadow-accent/30 transition-all"
            style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
            {saved ? <><FaCheck /> Saved!</> : <><FaSave /> Save & Apply</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── QR Card (screen) ─────────────────────────────────────────────────────────
function QRCard({ table, config, baseOrigin, selected, onToggleSelect, onEnlarge, onPrintSingle }: {
  table: ApiRestaurantTable;
  config: CardConfig;
  baseOrigin: string;
  selected: boolean;
  onToggleSelect: (id: number) => void;
  onEnlarge: (t: ApiRestaurantTable) => void;
  onPrintSingle: (t: ApiRestaurantTable) => void;
}) {
  const qrData = resolveQrData(table, baseOrigin);
  const qr = qrUrl(qrData, 200);
  const isAvail = table.status === 'available';
  const isOcc = table.status === 'occupied';

  return (
    <div className={`relative rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group flex flex-col
      ${selected ? 'ring-2 ring-accent' : ''}
      ${config.theme === 'light' ? 'bg-[#faf8f4] border border-yellow-100' : config.theme === 'gold' ? 'bg-[#1a0e00]' : 'bg-[#0f0f0f]'}`}
      style={{ minHeight: '320px' }}>

      {/* Multi-select checkbox */}
      <button
        type="button"
        onClick={() => onToggleSelect(table.id)}
        title={selected ? 'Deselect table' : 'Select table for batch print'}
        className={`absolute top-3 left-3 z-20 w-6 h-6 rounded-lg flex items-center justify-center shadow transition-all ${selected ? 'bg-accent text-white opacity-100' : 'bg-white/90 text-gray-400 opacity-0 group-hover:opacity-100'
          }`}
      >
        <FaCheckSquare className="text-[11px]" />
      </button>

      {/* Gold top stripe */}
      <div className="h-1.5 w-full shrink-0" style={{ background: 'linear-gradient(90deg,transparent,#c9a84c,#f5d07a,#c9a84c,transparent)' }} />

      {/* Brand header */}
      <div className={`px-4 pt-3 pb-2 text-center border-b shrink-0
        ${config.theme === 'light' ? 'border-yellow-100 bg-[#faf8f4]' : 'border-white/5 bg-black/20'}`}>
        {config.logoUrl ? (
          <div className="flex justify-center mb-1.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-yellow-400/60 bg-white/10 flex items-center justify-center p-1">
              <img src={config.logoUrl} alt="logo" className="w-full h-full object-contain" />
            </div>
          </div>
        ) : (
          <div className="flex justify-center mb-1.5">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-black"
              style={{ background: 'linear-gradient(135deg,#c9a84c,#f5d07a)', color: '#0a0a0a' }}>
              {config.hotelName.charAt(0)}
            </div>
          </div>
        )}
        <p className="font-bold text-[10px] tracking-[3px] uppercase" style={{ color: '#f5d07a' }}>{config.hotelName}</p>
        <p className="text-[7px] tracking-[1.5px] uppercase mt-0.5" style={{ color: '#c9a84c99' }}>{config.tagline}</p>
      </div>

      {/* QR section */}
      <div className={`flex-1 flex flex-col items-center justify-center px-4 py-3 gap-2
        ${config.theme === 'light' ? 'bg-[#f5f0e8]' : 'bg-[#0d0d0d]'}`}>
        <p className="text-[7px] font-bold tracking-[2px] uppercase" style={{ color: '#c9a84c' }}>↓ Scan to Order ↓</p>
        <button onClick={() => onEnlarge(table)} className="relative group/qr" title="Enlarge">
          {/* Corner decorations */}
          <div className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-yellow-500/70 rounded-tl" />
          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-yellow-500/70 rounded-tr" />
          <div className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-yellow-500/70 rounded-bl" />
          <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-yellow-500/70 rounded-br" />
          <div className="p-1.5 rounded-xl" style={{ background: 'linear-gradient(135deg,#c9a84c44,#f5d07a33)' }}>
            <div className="bg-white rounded-lg p-1">
              <img src={qr} alt={`QR Table ${table.number}`} className="w-28 h-28 object-contain" />
            </div>
          </div>
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/qr:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
            <FaExpand className="text-white text-base" />
          </div>
        </button>

        {/* Table number badge */}
        <div className="text-center mt-1">
          <p className={`font-primary text-xl leading-none ${config.theme === 'light' ? 'text-gray-900' : 'text-white'}`}>Table {table.number}</p>
          <p className="text-[8px] tracking-[1.5px] uppercase mt-0.5" style={{ color: '#c9a84c' }}>
            {table.seats} seats{table.note ? ` · ${table.note}` : ''}
          </p>
        </div>

        {/* Status */}
        <span className={`text-[8px] font-bold uppercase tracking-[2px] px-2.5 py-0.5 rounded-full
          ${isAvail ? 'bg-emerald-100 text-emerald-700' : isOcc ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
          {table.status}
        </span>

        {/* Custom note */}
        <p className="text-[7px] text-center mt-0.5 leading-relaxed" style={{ color: config.theme === 'light' ? '#888' : '#ffffff55' }}>
          {config.customNote}
        </p>
      </div>

      {/* Contact footer */}
      <div className={`px-3 py-2 shrink-0 text-center space-y-0.5 border-t
        ${config.theme === 'light' ? 'border-yellow-100 bg-[#faf8f4]' : 'border-white/5 bg-black/30'}`}>
        {config.website && <p className="text-[7px] tracking-[.5px]" style={{ color: '#c9a84c' }}>🌐 {config.website}</p>}
        {config.phone && <p className="text-[7px]" style={{ color: config.theme === 'light' ? '#555' : '#aaa' }}>📞 {config.phone}</p>}
        {config.address && <p className="text-[7px]" style={{ color: config.theme === 'light' ? '#888' : '#777' }}>📍 {config.address}</p>}
      </div>

      {/* Gold bottom stripe */}
      <div className="h-1 w-full shrink-0" style={{ background: 'linear-gradient(90deg,transparent,#c9a84c,#f5d07a,#c9a84c,transparent)' }} />

      {/* Action bar — revealed on hover */}
      <div className="absolute bottom-6 inset-x-0 flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity px-3">
        <a href={qrUrl(qrData, 400)} download={`bloom-table-${table.number}-qr.png`} target="_blank" rel="noreferrer"
          className="flex items-center gap-1 py-1.5 px-3 rounded-lg text-white text-[9px] font-bold uppercase tracking-wide shadow-lg"
          style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
          <FaDownload className="text-[8px]" /> QR
        </a>
        <button onClick={() => onPrintSingle(table)}
          className="flex items-center gap-1 py-1.5 px-3 rounded-lg bg-gray-900 text-white text-[9px] font-bold uppercase tracking-wide shadow-lg hover:bg-gray-700 transition-colors">
          <FaPrint className="text-[8px]" /> Print
        </button>
        <a href={menuUrl(table.number, true, baseOrigin)} target="_blank" rel="noreferrer"
          className="flex items-center justify-center w-7 bg-white/90 text-gray-700 rounded-lg hover:text-accent transition-colors shadow-lg">
          <FaExternalLinkAlt className="text-[9px]" />
        </a>
      </div>
    </div>
  );
}

// ─── Enlarged Modal ───────────────────────────────────────────────────────────
function EnlargeModal({ table, baseOrigin, onClose }: { table: ApiRestaurantTable; baseOrigin: string; onClose: () => void }) {
  const qrData = resolveQrData(table, baseOrigin);
  const qrLarge = qrUrl(qrData, 400);
  const openUrl = menuUrl(table.number, true, baseOrigin);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl overflow-hidden shadow-2xl max-w-sm w-full" onClick={e => e.stopPropagation()}>
        <div className="h-2" style={{ background: 'linear-gradient(90deg,#c9a84c,#f5d07a,#c9a84c)' }} />
        <div className="p-6 flex flex-col items-center gap-4">
          <div className="flex items-center justify-between w-full">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[3px] text-gray-400">Bloom Addis Hotel</p>
              <h3 className="font-primary text-xl text-gray-900">Table {table.number}</h3>
            </div>
            <button onClick={onClose} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
              <FaTimes className="text-xs" />
            </button>
          </div>
          <div className="relative p-3 border-2 border-yellow-200 rounded-xl bg-gray-50">
            <div className="absolute top-1 left-1 w-5 h-5 border-t-2 border-l-2 border-yellow-500 rounded-tl-lg" />
            <div className="absolute top-1 right-1 w-5 h-5 border-t-2 border-r-2 border-yellow-500 rounded-tr-lg" />
            <div className="absolute bottom-1 left-1 w-5 h-5 border-b-2 border-l-2 border-yellow-500 rounded-bl-lg" />
            <div className="absolute bottom-1 right-1 w-5 h-5 border-b-2 border-r-2 border-yellow-500 rounded-br-lg" />
            <img src={qrLarge} alt={`QR Table ${table.number}`} className="w-56 h-56 object-contain" />
          </div>
          <div className="text-center">
            <p className="text-xs text-gray-500 font-medium">{table.seats} seats{table.note ? ` · ${table.note}` : ''}</p>
            <p className="text-[9px] text-gray-400 mt-1 break-all font-tertiary">{openUrl}</p>
          </div>
          <div className="flex gap-3 w-full">
            <a href={qrLarge} download={`bloom-table-${table.number}-qr.png`} target="_blank" rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white font-bold text-xs uppercase tracking-widest shadow-lg"
              style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
              <FaDownload /> Download
            </a>
            <a href={openUrl} target="_blank" rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 text-gray-600 font-bold text-xs uppercase tracking-widest hover:border-accent hover:text-accent transition-colors">
              <FaExternalLinkAlt className="text-[10px]" /> Open Menu
            </a>
          </div>
        </div>
        <div className="h-1.5" style={{ background: 'linear-gradient(90deg,#c9a84c,#f5d07a,#c9a84c)' }} />
      </div>
    </div>
  );
}

// ─── Print HTML generator ─────────────────────────────────────────────────────
interface PrintableQrItem {
  id: number;
  title: string;
  subtitle: string;
  pillText: string;
  url: string;
  filename: string;
}

function buildPrintHtml(items: PrintableQrItem[], cfg: CardConfig): string {
  const T = {
    dark: { bg: '#0a0a0a', bg2: '#131313', bg3: '#0d0d0d', text: '#ffffff', textSub: '#ffffffaa', gold: '#f5d07a', goldDim: '#c9a84c', pill: '#c9a84c22', pillBorder: '#c9a84c88', contact: '#cccccc', contactDim: '#888888' },
    light: { bg: '#fffef9', bg2: '#f8f4ec', bg3: '#f2ede3', text: '#1a1208', textSub: '#1a120899', gold: '#b8902c', goldDim: '#9a7820', pill: '#fef3c7', pillBorder: '#c9a84c', contact: '#333333', contactDim: '#777777' },
    gold: { bg: '#140a00', bg2: '#1f1000', bg3: '#180c00', text: '#fff8e7', textSub: '#fff8e7aa', gold: '#f5d07a', goldDim: '#c9a84c', pill: '#c9a84c2a', pillBorder: '#f5d07a77', contact: '#e8d5a3', contactDim: '#b8902c' },
  }[cfg.theme];

  const fmt = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const dateRange = cfg.validFrom || cfg.validTo
    ? `${cfg.validFrom ? fmt(cfg.validFrom) : ''}${cfg.validFrom && cfg.validTo ? ' – ' : ''}${cfg.validTo ? fmt(cfg.validTo) : ''}`
    : '';

  const cards = items.map(t => {
    const qrImg = qrUrl(t.url, 520);
    const logoBlock = cfg.logoUrl
      ? `<div class="logo-wrap"><div class="logo-ring"><img src="${cfg.logoUrl}" class="logo-img" alt="logo"/></div></div>`
      : `<div class="monogram">${cfg.hotelName.charAt(0).toUpperCase()}</div>`;
    return `
<div class="card">
  <!-- Top accent stripe -->
  <div class="stripe-top"></div>

  <!-- ① Hotel brand header -->
  <div class="brand-hdr">
    ${logoBlock}
    <div class="hdr-text">
      <div class="hotel-name">${cfg.hotelName}</div>
      <div class="hotel-tagline">${cfg.tagline}</div>
    </div>
  </div>

  <!-- ② QR code — centre focus -->
  <div class="qr-zone">
    <p class="scan-label">&#9660;&ensp;Scan to Order&ensp;&#9660;</p>
    <div class="qr-frame">
      <div class="corner tl"></div><div class="corner tr"></div>
      <div class="corner bl"></div><div class="corner br"></div>
      <div class="qr-inner"><img src="${qrImg}" alt="QR ${t.title}"/></div>
    </div>
    <p class="scan-sub">${cfg.customNote}</p>
  </div>

  <!-- ③ Table/Room badge -->
  <div class="table-zone">
    <div class="table-label">${t.subtitle}</div>
    <div class="table-pill">
      ${t.pillText}
    </div>
    ${dateRange ? `<div class="validity">&#x1F4C5;&ensp;${dateRange}</div>` : ''}
  </div>

  <!-- ④ Divider -->
  <div class="rule"></div>

  <!-- ⑤ Contact footer -->
  <div class="contact-zone">
    ${cfg.website ? `<div class="c-row">&#x1F310;&ensp;${cfg.website}</div>` : ''}
    ${cfg.phone ? `<div class="c-row">&#x1F4DE;&ensp;${cfg.phone}</div>` : ''}
    ${cfg.address ? `<div class="c-row">&#x1F4CD;&ensp;${cfg.address}</div>` : ''}
    ${cfg.email ? `<div class="c-row dim">&#x2709;&ensp;${cfg.email}</div>` : ''}
  </div>

  <!-- Bottom accent stripe -->
  <div class="stripe-bot"></div>
</div>`;
  }).join('');

  /* ── Styles ── */
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>QR Table Cards — ${cfg.hotelName}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;}
@page{size:A4 portrait;margin:6mm;}
html,body{
  font-family:'Segoe UI',Helvetica,Arial,sans-serif;
  background:#e5e7eb;
  -webkit-print-color-adjust:exact;
  print-color-adjust:exact;
  color-adjust:exact;
}
/* ── Screen-only notice ── */
.notice{
  display:flex;align-items:center;justify-content:center;gap:12px;
  padding:10px 16px;margin-bottom:8px;
  background:#111827;color:#f3f4f6;font-size:12px;
}
.notice b{color:#f5d07a;}
.print-btn{
  background:linear-gradient(135deg,#c9a84c,#e8c060);color:#fff;border:none;
  padding:6px 14px;border-radius:8px;font-weight:700;font-size:11px;cursor:pointer;
}
@media print{.notice{display:none;} html,body{background:#fff;}}

/* ── A4 sheet: exact 2×2 grid inside 198×285mm printable area ── */
.sheet{
  display:grid;
  grid-template-columns:repeat(2, 96mm);
  grid-auto-rows:138mm;
  gap:4mm;
  width:196mm;
  margin:0 auto;
}

/* ── Card (96×138 mm) ── */
.card{
  width:96mm; height:138mm;
  background:${T.bg};
  border-radius:4mm;
  overflow:hidden;
  display:flex;
  flex-direction:column;
  page-break-inside:avoid;
  break-inside:avoid;
  border:.25mm solid ${T.goldDim}44;
}
@media screen{.card{box-shadow:0 6px 30px rgba(0,0,0,.45);}}

/* Top & bottom gold stripes */
.stripe-top{
  height:2mm;flex-shrink:0;
  background:linear-gradient(90deg,transparent 5%,${T.goldDim} 25%,${T.gold} 50%,${T.goldDim} 75%,transparent 95%);
}
.stripe-bot{
  height:1.5mm;flex-shrink:0;
  background:linear-gradient(90deg,transparent 5%,${T.goldDim} 30%,${T.gold} 50%,${T.goldDim} 70%,transparent 95%);
}

/* ① Brand header */
.brand-hdr{
  background:${T.bg2};
  padding:3mm 5mm 2.5mm;
  text-align:center;
  flex-shrink:0;
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:1.5mm;
}
.logo-wrap{display:flex;justify-content:center;}
.logo-ring{
  width:18mm;height:18mm;border-radius:50%;
  background:${T.bg};
  border:.5mm solid ${T.goldDim};
  box-shadow:0 0 4mm rgba(201,168,76,.45);
  display:flex;align-items:center;justify-content:center;
  padding:1.8mm;overflow:hidden;
}
.logo-img{
  width:13mm;height:13mm;object-fit:contain;
  filter:${cfg.theme === 'light' ? 'none' : 'brightness(0) invert(1) sepia(1) saturate(3) hue-rotate(5deg)'};
}
.monogram{
  width:10mm;height:10mm;border-radius:50%;
  background:linear-gradient(135deg,${T.goldDim},${T.gold});
  color:${T.bg};font-size:15px;font-weight:900;
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 0 3.5mm rgba(201,168,76,.6);
}
.hdr-text{display:flex;flex-direction:column;align-items:center;gap:.5mm;}
.hotel-name{
  font-size:11px;font-weight:800;
  letter-spacing:4px;
  color:${T.gold};
  text-transform:uppercase;
  font-family:Georgia,'Times New Roman',serif;
  line-height:1.1;
}
.hotel-tagline{
  font-size:5px;letter-spacing:2px;
  color:${T.goldDim};text-transform:uppercase;font-weight:700;
}

/* ② QR zone */
.qr-zone{
  flex:1;background:${T.bg3};
  display:flex;flex-direction:column;
  align-items:center;justify-content:center;
  padding:2.5mm 5mm 2mm;
  gap:1.5mm;
  position:relative;
  overflow:hidden;
}
/* subtle radial glow */
.qr-zone::before{
  content:'';position:absolute;inset:0;
  background:radial-gradient(ellipse at center, ${T.goldDim}0f 0%, transparent 70%);
  pointer-events:none;
}
.scan-label{
  font-size:6px;font-weight:700;letter-spacing:2px;
  text-transform:uppercase;color:${T.goldDim};
}
.qr-frame{
  position:relative;
  padding:.8mm;
  border-radius:2mm;
  background:linear-gradient(135deg,${T.goldDim},${T.gold},${T.goldDim});
  box-shadow:0 0 7mm rgba(201,168,76,.4);
}
/* Corner decorations */
.corner{position:absolute;width:4mm;height:4mm;}
.corner.tl{top:-1mm;left:-1mm;border-top:1px solid ${T.gold};border-left:1px solid ${T.gold};}
.corner.tr{top:-1mm;right:-1mm;border-top:1px solid ${T.gold};border-right:1px solid ${T.gold};}
.corner.bl{bottom:-1mm;left:-1mm;border-bottom:1px solid ${T.gold};border-left:1px solid ${T.gold};}
.corner.br{bottom:-1mm;right:-1mm;border-bottom:1px solid ${T.gold};border-right:1px solid ${T.gold};}
.qr-inner{background:#ffffff;border-radius:2mm;padding:2.2mm;}
.qr-inner img{width:54mm;height:54mm;display:block;image-rendering:crisp-edges;}
.scan-sub{
  font-size:6px;color:${T.textSub};letter-spacing:.6px;
  text-align:center;line-height:1.4;max-width:82mm;
}

/* ③ Table/Room badge */
.table-zone{
  background:${T.bg};
  padding:2mm 4mm 1.5mm;
  text-align:center;flex-shrink:0;
}
.table-label{
  font-size:16px;font-weight:700;
  color:${T.text};
  font-family:Georgia,'Times New Roman',serif;
  letter-spacing:1.2px;line-height:1.1;
}
.table-pill{
  display:inline-block;margin-top:1.5mm;
  background:${T.pill};border:.3mm solid ${T.pillBorder};
  color:${T.gold};font-size:6.5px;font-weight:800;
  letter-spacing:2.5px;text-transform:uppercase;
  padding:.8mm 4mm;border-radius:20mm;
}
.validity{
  font-size:5.5px;color:${T.goldDim};
  margin-top:1mm;letter-spacing:.8px;
}

/* ④ Rule */
.rule{
  width:80%;height:.2mm;flex-shrink:0;
  background:linear-gradient(90deg,transparent,${T.goldDim}88,transparent);
  margin:1.5mm auto;
}

/* ⑤ Contact footer */
.contact-zone{
  background:${T.bg2};
  padding:1mm 5mm 2.5mm;
  flex-shrink:0;
  display:flex;flex-direction:column;gap:.9mm;
}
.c-row{
  font-size:6.5px;color:${T.contact};
  letter-spacing:.3px;text-align:center;line-height:1.5;
}
.c-row.dim{color:${T.contactDim};font-size:6px;}
</style>
</head>
<body>
<div class="notice">
  <span>A4 Print Preview &mdash; <b>4 cards per page</b> (${items.length} total) &nbsp;&middot;&nbsp; Cut along card borders</span>
  <button class="print-btn" onclick="window.print()">Print Now</button>
</div>
<div class="sheet">${cards}</div>
</body>
</html>`;
}

// ─── Room Service QR Card (screen) ───────────────────────────────────────────
function RoomQRCard({ room, config, baseOrigin, selected, onToggleSelect, onEnlarge, onPrintSingle }: {
  room: PhysicalRoom;
  config: CardConfig;
  baseOrigin: string;
  selected: boolean;
  onToggleSelect: (id: number) => void;
  onEnlarge: (item: PrintableQrItem) => void;
  onPrintSingle: (item: PrintableQrItem) => void;
}) {
  const url = roomMenuUrl(room.room_number, baseOrigin);
  const qr = qrUrl(url, 200);
  const item: PrintableQrItem = {
    id: room.id,
    title: `Room ${room.room_number}`,
    subtitle: 'Room Service Menu',
    pillText: `ROOM&nbsp;${room.room_number}&ensp;&#183;&ensp;${room.room_type_name}${room.floor != null ? `&ensp;&#183;&ensp;FLOOR ${room.floor}` : ''}`,
    url,
    filename: `bloom-room-${room.room_number}-qr.png`,
  };

  return (
    <div className={`relative rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group flex flex-col
      ${selected ? 'ring-2 ring-accent' : ''}
      ${config.theme === 'light' ? 'bg-[#faf8f4] border border-yellow-100' : config.theme === 'gold' ? 'bg-[#1a0e00]' : 'bg-[#0f0f0f]'}`}
      style={{ minHeight: '320px' }}>

      <button
        type="button"
        onClick={() => onToggleSelect(room.id)}
        title={selected ? 'Deselect room' : 'Select room for batch print'}
        className={`absolute top-3 left-3 z-20 w-6 h-6 rounded-lg flex items-center justify-center shadow transition-all ${selected ? 'bg-accent text-white opacity-100' : 'bg-white/90 text-gray-400 opacity-0 group-hover:opacity-100'
          }`}
      >
        <FaCheckSquare className="text-[11px]" />
      </button>

      <div className="h-1.5 w-full shrink-0" style={{ background: 'linear-gradient(90deg,transparent,#c9a84c,#f5d07a,#c9a84c,transparent)' }} />

      <div className={`px-4 pt-3 pb-2 text-center border-b shrink-0
        ${config.theme === 'light' ? 'border-yellow-100 bg-[#faf8f4]' : 'border-white/5 bg-black/20'}`}>
        <div className="flex justify-center mb-1.5">
          {config.logoUrl ? (
            <div className="w-9 h-9 rounded-full overflow-hidden border border-yellow-400/60 bg-white/10 flex items-center justify-center p-1">
              <img src={config.logoUrl} alt="logo" className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-black"
              style={{ background: 'linear-gradient(135deg,#c9a84c,#f5d07a)', color: '#0a0a0a' }}>
              {config.hotelName.charAt(0)}
            </div>
          )}
        </div>
        <p className="font-bold text-[10px] tracking-[3px] uppercase" style={{ color: '#f5d07a' }}>{config.hotelName}</p>
        <p className="text-[7px] tracking-[1.5px] uppercase mt-0.5" style={{ color: '#c9a84c99' }}>Room Service</p>
      </div>

      <div className={`flex-1 flex flex-col items-center justify-center px-4 py-3 gap-2
        ${config.theme === 'light' ? 'bg-[#f5f0e8]' : 'bg-[#0d0d0d]'}`}>
        <p className="text-[7px] font-bold tracking-[2px] uppercase" style={{ color: '#c9a84c' }}>↓ Scan to Order ↓</p>
        <button onClick={() => onEnlarge(item)} className="relative group/qr" title="Enlarge">
          <div className="p-2 bg-white rounded-xl shadow-lg">
            <img src={qr} alt={`QR Room ${room.room_number}`} className="w-28 h-28 object-contain" />
          </div>
          <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover/qr:opacity-100 transition-opacity flex items-center justify-center">
            <FaExpand className="text-white text-base" />
          </div>
        </button>
        <p className={`font-primary text-lg leading-none mt-1 ${config.theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
          Room {room.room_number}
        </p>
        <p className="text-[9px] text-center uppercase tracking-wider" style={{ color: '#c9a84cbb' }}>
          {room.room_type_name}{room.floor != null ? ` · Floor ${room.floor}` : ''}
        </p>
        <span className={`text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${room.is_occupied ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
          }`}>
          {room.is_occupied ? 'Occupied' : 'Vacant'}
        </span>
      </div>

      <div className={`px-3 py-2.5 flex items-center justify-between gap-1.5 border-t shrink-0
        ${config.theme === 'light' ? 'border-yellow-100 bg-[#faf8f4]' : 'border-white/5 bg-black/30'}`}>
        <a href={url} target="_blank" rel="noreferrer"
          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-semibold bg-white/10 hover:bg-white/20 transition-colors"
          style={{ color: config.theme === 'light' ? '#78551a' : '#f5d07a' }}>
          <FaExternalLinkAlt className="text-[8px]" /> Menu
        </a>
        <a href={qrUrl(url, 400)} download={item.filename} target="_blank" rel="noreferrer"
          className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors"
          style={{ color: config.theme === 'light' ? '#78551a' : '#f5d07a' }} title="Download QR">
          <FaDownload className="text-[10px]" />
        </a>
        <button onClick={() => onPrintSingle(item)}
          className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors"
          style={{ color: config.theme === 'light' ? '#78551a' : '#f5d07a' }} title="Print Card">
          <FaPrint className="text-[10px]" />
        </button>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function QRCodeManager() {
  const { tables, loading, loadTables } = useRestaurant();
  const [qrMode, setQrMode] = useState<'tables' | 'rooms'>('tables');
  const [rooms, setRooms] = useState<PhysicalRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'available' | 'occupied' | 'reserved'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [enlarged, setEnlarged] = useState<ApiRestaurantTable | null>(null);
  const [enlargedRoom, setEnlargedRoom] = useState<PrintableQrItem | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [cardConfig, setCardConfig] = useState<CardConfig>(loadConfig);
  const [lanIp, setLanIp] = useState('');

  const baseOrigin = getBaseOrigin(lanIp);

  const loadRooms = useCallback(async () => {
    setRoomsLoading(true);
    try {
      const list = await api.fetchPhysicalUnits();
      setRooms(list);
    } catch { /* silent */ }
    finally { setRoomsLoading(false); }
  }, []);

  useEffect(() => {
    const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
    fetch(`${BASE}/restaurant/network-info/`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.lan_ip) setLanIp(d.lan_ip); })
      .catch(() => { });
  }, []);

  // ── Sync card config from hotel settings backend ──────────────────────────
  const fetchAndSyncSettings = useCallback(async (force = false) => {
    try {
      const hs = await api.fetchHotelSettings();

      // ── Convert logo URL → base64 before touching state ──────────────────
      let logoB64 = '';
      const rawLogo = hs.logo_image_url || hs.logo_url || '';
      if (rawLogo) {
        try {
          const resp = await fetch(rawLogo);
          if (resp.ok) {
            const blob = await resp.blob();
            logoB64 = await new Promise<string>(res => {
              const r = new FileReader();
              r.onload = () => res(r.result as string);
              r.readAsDataURL(blob);
            });
          }
        } catch {
          logoB64 = rawLogo; // fallback: use URL as-is
        }
      }

      setCardConfig(prev => {
        const def = defaultConfig();
        const updated = { ...prev };

        if (force || prev.hotelName === def.hotelName || prev.hotelName === '')
          updated.hotelName = hs.hotel_name || prev.hotelName;

        if (force || prev.website === def.website || prev.website === '')
          updated.website = hs.website ? hs.website.replace(/^https?:\/\//, '') : prev.website;

        if (force || prev.phone === def.phone || prev.phone === '')
          updated.phone = hs.phone || prev.phone;

        if (force || prev.address === def.address || prev.address === '')
          updated.address = [hs.address, hs.city, hs.country].filter(Boolean).join(', ') || prev.address;

        if (force || prev.email === def.email || prev.email === '')
          updated.email = hs.email || prev.email;

        if ((force || !prev.logoUrl) && logoB64)
          updated.logoUrl = logoB64;

        // Save: keep logo separate to avoid 5MB localStorage JSON limit
        try {
          const { logoUrl: logo, ...rest } = updated;
          localStorage.setItem(CONFIG_KEY, JSON.stringify(rest));
          if (logo) localStorage.setItem(LOGO_KEY, logo);
          else localStorage.removeItem(LOGO_KEY);
        } catch { /* quota exceeded — silent */ }
        return updated;
      });
    } catch {
      // backend unavailable — keep existing config silently
    }
  }, []);

  useEffect(() => {
    loadTables();
    loadRooms();
    fetchAndSyncSettings(false);
  }, []); // eslint-disable-line

  const shown = filter === 'all' ? tables : tables.filter(t => t.status === filter);
  const toggleSelect = (id: number) => setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const activeListLength = qrMode === 'tables' ? shown.length : rooms.length;
  const selectAllShown = () => {
    if (selectedIds.size === activeListLength && activeListLength > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(qrMode === 'tables' ? shown.map(t => t.id) : rooms.map(r => r.id)));
    }
  };

  const toTablePrintItem = (t: ApiRestaurantTable): PrintableQrItem => ({
    id: t.id,
    title: `Table ${t.number}`,
    subtitle: 'Digital Menu',
    pillText: `TABLE&nbsp;${t.number}&ensp;&#183;&ensp;${t.seats}&nbsp;SEATS${t.note ? '&ensp;&#183;&ensp;' + t.note : ''}`,
    url: menuUrl(t.number, false, baseOrigin),
    filename: `bloom-table-${t.number}-qr.png`,
  });

  const toRoomPrintItem = (r: PhysicalRoom): PrintableQrItem => ({
    id: r.id,
    title: `Room ${r.room_number}`,
    subtitle: 'Room Service Menu',
    pillText: `ROOM&nbsp;${r.room_number}&ensp;&#183;&ensp;${r.room_type_name}${r.floor != null ? `&ensp;&#183;&ensp;FLOOR ${r.floor}` : ''}`,
    url: roomMenuUrl(r.room_number, baseOrigin),
    filename: `bloom-room-${r.room_number}-qr.png`,
  });

  const printSingleItem = async (item: PrintableQrItem) => {
    let printCfg = cardConfig;
    if (cardConfig.logoUrl && !cardConfig.logoUrl.startsWith('data:')) {
      try {
        const resp = await fetch(cardConfig.logoUrl);
        const blob = await resp.blob();
        const b64 = await new Promise<string>(resolve => {
          const r = new FileReader(); r.onload = () => resolve(r.result as string); r.readAsDataURL(blob);
        });
        printCfg = { ...cardConfig, logoUrl: b64 };
      } catch { /* use as-is */ }
    }
    const win = window.open('', '_blank', 'width=700,height=600');
    if (!win) return;
    win.document.write(buildPrintHtml([item], printCfg));
    win.document.close();
    const imgs = Array.from(win.document.querySelectorAll('img')) as HTMLImageElement[];
    let loaded = 0;
    const tryPrint = () => { if (++loaded >= imgs.length) win.print(); };
    if (imgs.length === 0) setTimeout(() => win.print(), 400);
    else { imgs.forEach(img => { img.addEventListener('load', tryPrint); img.addEventListener('error', tryPrint); }); setTimeout(() => win.print(), 4000); }
  };

  const printSingle = (table: ApiRestaurantTable) => printSingleItem(toTablePrintItem(table));

  const printItems = async (targetItems: PrintableQrItem[]) => {
    if (targetItems.length === 0) return;
    // If logo is a remote URL (not base64), convert it first so it works in the print window
    let printCfg = cardConfig;
    if (cardConfig.logoUrl && !cardConfig.logoUrl.startsWith('data:')) {
      try {
        const resp = await fetch(cardConfig.logoUrl);
        const blob = await resp.blob();
        const b64 = await new Promise<string>(resolve => {
          const r = new FileReader();
          r.onload = () => resolve(r.result as string);
          r.readAsDataURL(blob);
        });
        printCfg = { ...cardConfig, logoUrl: b64 };
        // Cache it using the split-key pattern
        setCardConfig(printCfg);
        saveConfig(printCfg);
      } catch {
        // Keep remote URL — may still work in some browsers
      }
    }

    const win = window.open('', '_blank', 'width=980,height=740');
    if (!win) return;
    const html = buildPrintHtml(targetItems, printCfg);
    /* eslint-disable-next-line deprecation/deprecation */
    win.document.write(html);
    win.document.close();
    // Wait for all images to load before triggering print
    const imgs = Array.from(win.document.querySelectorAll('img')) as HTMLImageElement[];
    let loaded = 0;
    const tryPrint = () => { if (++loaded >= imgs.length) win.print(); };
    if (imgs.length === 0) setTimeout(() => win.print(), 500);
    else {
      imgs.forEach(img => { img.addEventListener('load', tryPrint); img.addEventListener('error', tryPrint); });
      setTimeout(() => win.print(), 5000); // safety fallback
    }
  };

  const counts = {
    all: tables.length,
    available: tables.filter(t => t.status === 'available').length,
    occupied: tables.filter(t => t.status === 'occupied').length,
    reserved: tables.filter(t => t.status === 'reserved').length,
  };

  return (
    <div>
      {/* Unified Modern Header */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm px-5 py-3 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-primary text-2xl text-gray-900 leading-none">QR Codes</h2>

          {/* Tables vs Room Service switcher */}
          <div className="inline-flex bg-gray-100/90 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => { setQrMode('tables'); setSelectedIds(new Set()); }}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${qrMode === 'tables' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-500 hover:text-gray-800'
                }`}
            >
              Tables <span className="opacity-70">({tables.length})</span>
            </button>
            <button
              type="button"
              onClick={() => { setQrMode('rooms'); setSelectedIds(new Set()); }}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${qrMode === 'rooms' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-500 hover:text-gray-800'
                }`}
            >
              Room Service <span className="opacity-70">({rooms.length})</span>
            </button>
          </div>

          {/* Inline table status filter pills */}
          {qrMode === 'tables' && (
            <div className="inline-flex flex-wrap items-center gap-1 bg-gray-100/90 p-1 rounded-xl">
              {(['all', 'available', 'occupied', 'reserved'] as const).map(s => {
                const dot = s === 'available' ? 'bg-emerald-500' : s === 'occupied' ? 'bg-red-500' : s === 'reserved' ? 'bg-amber-500' : 'bg-gray-500';
                const active = filter === s;
                return (
                  <button key={s} type="button" onClick={() => setFilter(s)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-all ${active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
                      }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                    <span>{s}</span>
                    <span className={`text-[11px] font-semibold px-1 rounded ${active ? 'bg-gray-100 text-gray-900' : 'text-gray-400'}`}>
                      {counts[s]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1.5 rounded-xl" title="QR codes point to this network address">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {baseOrigin.replace(/^https?:\/\//, '')}
          </span>
          {/* Compact Card Settings pill */}
          <button onClick={() => setShowConfig(true)}
            className="inline-flex items-center gap-1.5 border border-gray-200 text-gray-600 text-xs font-medium px-3 py-2 rounded-xl hover:border-accent hover:text-accent transition-colors">
            <FaCog className="text-[11px]" />
            <span className="capitalize">{cardConfig.theme}</span>
            {cardConfig.logoUrl && <span className="w-2 h-2 rounded-full bg-emerald-500" title="Logo configured" />}
          </button>

          {/* Print button */}
          <button
            onClick={() => {
              if (qrMode === 'tables') {
                const list = selectedIds.size > 0 ? tables.filter(t => selectedIds.has(t.id)) : tables;
                printItems(list.map(toTablePrintItem));
              } else {
                const list = selectedIds.size > 0 ? rooms.filter(r => selectedIds.has(r.id)) : rooms;
                printItems(list.map(toRoomPrintItem));
              }
            }}
            className="inline-flex items-center gap-1.5 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-sm transition-colors"
            style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
            <FaPrint className="text-[11px]" /> {selectedIds.size > 0 ? `Print Selected (${selectedIds.size})` : 'Print All'}
          </button>

          {/* Refresh */}
          <button onClick={() => { loadTables(); loadRooms(); }} disabled={loading || roomsLoading} title="Refresh"
            className="w-9 h-9 inline-flex items-center justify-center border border-gray-200 text-gray-400 hover:text-accent hover:border-gray-300 rounded-xl transition-colors disabled:opacity-40">
            <FaSync className={`text-xs ${(loading || roomsLoading) ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Empty state */}
      {qrMode === 'tables' && tables.length === 0 && !loading && (
        <div className="bg-white rounded-2xl p-16 text-center shadow-sm">
          <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FaQrcode className="text-4xl text-gray-300" />
          </div>
          <p className="font-semibold text-gray-500 mb-1">No tables yet</p>
          <p className="text-gray-400 text-sm mb-5">Create tables first to generate QR codes.</p>
          <Link to="/admin/restaurant-tables"
            className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-accent-hover transition-colors rounded">
            <FaPlus /> Manage Tables
          </Link>
        </div>
      )}

      {qrMode === 'rooms' && rooms.length === 0 && !roomsLoading && (
        <div className="bg-white rounded-2xl p-16 text-center shadow-sm">
          <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FaQrcode className="text-4xl text-gray-300" />
          </div>
          <p className="font-semibold text-gray-500 mb-1">No physical room units found</p>
          <p className="text-gray-400 text-sm mb-5">Add room units in Rooms management to generate Room Service QR codes.</p>
          <Link to="/admin/rooms"
            className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-accent-hover transition-colors rounded">
            <FaPlus /> Manage Rooms
          </Link>
        </div>
      )}

      {/* Multi-select toolbar */}
      {activeListLength > 0 && (
        <div className="flex items-center justify-between mb-3 px-1">
          <button type="button" onClick={selectAllShown}
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${selectedIds.size === activeListLength && activeListLength > 0 ? 'text-accent' : 'text-gray-400 hover:text-gray-700'
              }`}>
            <FaCheckSquare />
            {selectedIds.size === activeListLength && activeListLength > 0 ? 'Deselect All' : `Select All (${activeListLength})`}
          </button>
          {selectedIds.size > 0 && (
            <button type="button" onClick={() => setSelectedIds(new Set())} className="text-xs text-gray-400 hover:text-gray-700">
              Clear ({selectedIds.size})
            </button>
          )}
        </div>
      )}

      {/* QR cards grid */}
      {qrMode === 'tables' && shown.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {shown.map(table => (
            <QRCard key={table.id} table={table} config={cardConfig} baseOrigin={baseOrigin}
              selected={selectedIds.has(table.id)}
              onToggleSelect={toggleSelect}
              onEnlarge={setEnlarged} onPrintSingle={printSingle} />
          ))}
        </div>
      )}
      {qrMode === 'rooms' && rooms.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {rooms.map(room => (
            <RoomQRCard key={room.id} room={room} config={cardConfig} baseOrigin={baseOrigin}
              selected={selectedIds.has(room.id)}
              onToggleSelect={toggleSelect}
              onEnlarge={setEnlargedRoom}
              onPrintSingle={printSingleItem} />
          ))}
        </div>
      )}
      {qrMode === 'tables' && shown.length === 0 && tables.length > 0 && (
        <div className="bg-white rounded-xl p-10 text-center text-gray-300 text-sm">No tables match this filter.</div>
      )}

      {/* Enlarged modal */}
      {enlarged && <EnlargeModal table={enlarged} baseOrigin={baseOrigin} onClose={() => setEnlarged(null)} />}
      {enlargedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setEnlargedRoom(null)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-2xl max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="h-2" style={{ background: 'linear-gradient(90deg,#c9a84c,#f5d07a,#c9a84c)' }} />
            <div className="p-6 flex flex-col items-center gap-4">
              <div className="flex items-center justify-between w-full">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[3px] text-gray-400">{cardConfig.hotelName}</p>
                  <h3 className="font-primary text-xl text-gray-900">{enlargedRoom.title}</h3>
                </div>
                <button onClick={() => setEnlargedRoom(null)} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
                  <FaTimes className="text-xs" />
                </button>
              </div>
              <div className="p-3 border-2 border-yellow-200 rounded-xl bg-gray-50">
                <img src={qrUrl(enlargedRoom.url, 400)} alt={enlargedRoom.title} className="w-56 h-56 object-contain" />
              </div>
              <p className="text-[10px] text-gray-400 break-all text-center">{enlargedRoom.url}</p>
              <div className="flex gap-3 w-full">
                <a href={qrUrl(enlargedRoom.url, 400)} download={enlargedRoom.filename} target="_blank" rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white font-bold text-xs uppercase tracking-widest shadow-lg"
                  style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
                  <FaDownload /> Download
                </a>
                <a href={enlargedRoom.url} target="_blank" rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 text-gray-600 font-bold text-xs uppercase tracking-widest hover:border-accent hover:text-accent transition-colors">
                  <FaExternalLinkAlt className="text-[10px]" /> Open Menu
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Config panel */}
      {showConfig && (
        <ConfigPanel
          config={cardConfig}
          onSave={setCardConfig}
          onClose={() => setShowConfig(false)}
          onSyncSettings={() => fetchAndSyncSettings(true)}
        />
      )}
    </div>
  );
}
