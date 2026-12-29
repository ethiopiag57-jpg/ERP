/**
 * HRIdCard — Employee ID Card Generator
 * Portrait CR80 (54 × 85.6 mm)
 * FRONT: navy header + photo + name + title + 2-col info grid + QR panel
 * BACK : navy header + magnetic stripe + return address + lost-card + barcode + QR panel
 *
 * Data source: fetches directly from /api/v1/hr/employees/ on mount.
 * Also merges any employees already in HRContext cache for instant display.
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useHR } from '../../context/HRContext';
import type { Employee } from '../../types/hr';
import * as api from '../../api';
import { QRCodeSVG } from 'qrcode.react';
import {
  FaArrowLeft, FaUser, FaPrint, FaDownload, FaIdCard,
  FaSearch, FaChevronLeft, FaChevronRight, FaSpinner,
  FaCheckCircle, FaLayerGroup, FaExclamationTriangle, FaSync,
  FaFileImage, FaFilePdf, FaChevronDown, FaSlidersH,
} from 'react-icons/fa';

/* ── Portrait card at 96 dpi (54 mm ≈ 204 px, 85.6 mm ≈ 323 px) ──── */
const CW = 204;
const CH = 323;

const CARD_THEMES = {
  navy: {
    label:  'Navy Gold',
    swatch: '#1a2744',
    header: 'linear-gradient(135deg, #15203b 0%, #1a2744 60%, #24365c 100%)',
    accent: '#c9a050',
    accentD:'#a37d2e',
    footer: 'linear-gradient(135deg, #b8892a 0%, #dfc073 50%, #c9a050 100%)',
    ink:    '#1a2744',
  },
  obsidian: {
    label:  'Obsidian',
    swatch: '#111827',
    header: 'linear-gradient(135deg, #090d16 0%, #111827 55%, #1f2937 100%)',
    accent: '#f5d07a',
    accentD:'#b8892a',
    footer: 'linear-gradient(135deg, #b8892a 0%, #f5d07a 50%, #c9a84c 100%)',
    ink:    '#0f172a',
  },
  emerald: {
    label:  'Emerald',
    swatch: '#064e3b',
    header: 'linear-gradient(135deg, #022c22 0%, #064e3b 60%, #065f46 100%)',
    accent: '#d4af37',
    accentD:'#9a7b1c',
    footer: 'linear-gradient(135deg, #b8892a 0%, #e6c665 50%, #c9a050 100%)',
    ink:    '#064e3b',
  },
  burgundy: {
    label:  'Burgundy',
    swatch: '#58111a',
    header: 'linear-gradient(135deg, #3b0811 0%, #58111a 60%, #7f1d2d 100%)',
    accent: '#e6c665',
    accentD:'#a37d2e',
    footer: 'linear-gradient(135deg, #b8892a 0%, #f0d788 50%, #c9a050 100%)',
    ink:    '#4c0519',
  },
  royal: {
    label:  'Sapphire',
    swatch: '#1e3a8a',
    header: 'linear-gradient(135deg, #172554 0%, #1e3a8a 60%, #1d4ed8 100%)',
    accent: '#f5d07a',
    accentD:'#b8892a',
    footer: 'linear-gradient(135deg, #c9a050 0%, #fde68a 50%, #d4af37 100%)',
    ink:    '#172554',
  },
  platinum: {
    label:  'Platinum',
    swatch: '#334155',
    header: 'linear-gradient(135deg, #1e293b 0%, #334155 60%, #475569 100%)',
    accent: '#e2e8f0',
    accentD:'#64748b',
    footer: 'linear-gradient(135deg, #cbd5e1 0%, #f1f5f9 50%, #94a3b8 100%)',
    ink:    '#1e293b',
  },
  champagne: {
    label:  'Champagne',
    swatch: '#785a28',
    header: 'linear-gradient(135deg, #3b2a10 0%, #5c4318 60%, #785a28 100%)',
    accent: '#fde68a',
    accentD:'#92400e',
    footer: 'linear-gradient(135deg, #d4af37 0%, #fef08a 50%, #b8892a 100%)',
    ink:    '#451a03',
  },
  rosegold: {
    label:  'Rose Gold',
    swatch: '#6b2140',
    header: 'linear-gradient(135deg, #3f1024 0%, #6b2140 60%, #882d52 100%)',
    accent: '#f5c2c7',
    accentD:'#9f1239',
    footer: 'linear-gradient(135deg, #d4949c 0%, #f9d5d8 50%, #c07882 100%)',
    ink:    '#4c0519',
  },
  oceanteal: {
    label:  'Ocean Teal',
    swatch: '#0f4c5c',
    header: 'linear-gradient(135deg, #082f3a 0%, #0f4c5c 60%, #155e75 100%)',
    accent: '#f5d07a',
    accentD:'#b8892a',
    footer: 'linear-gradient(135deg, #b8892a 0%, #f5d07a 50%, #c9a050 100%)',
    ink:    '#083344',
  },
  crimson: {
    label:  'Crimson VIP',
    swatch: '#7f1d1d',
    header: 'linear-gradient(135deg, #450a0a 0%, #7f1d1d 60%, #991b1b 100%)',
    accent: '#fde047',
    accentD:'#a16207',
    footer: 'linear-gradient(135deg, #ca8a04 0%, #fef08a 50%, #eab308 100%)',
    ink:    '#450a0a',
  },
} as const;
type CardThemeKey = keyof typeof CARD_THEMES;

interface CardOptions {
  badgeLabel:     'Employee' | 'Staff' | 'Management' | 'Security' | 'VIP' | 'Guest' | 'Visitor' | 'Contractor' | 'Event' | 'Coupon' | 'Voucher' | 'Spa' | 'Delegate';
  pattern:        'mesh' | 'waves' | 'diamonds' | 'guilloche' | 'minimal';
  photoShape:     'circle' | 'rounded';
  validityText:   'Valid while employed' | '2026 – 2027' | 'Authorized Staff' | 'Temporary Pass' | 'VIP Access' | 'Valid During Stay' | 'Day Pass' | 'Event Entry Only' | 'Valid for 1 Use' | 'Complimentary Pass';
  showQr:         boolean;
  showPhone:      boolean;
  showEmail:      boolean;
  showDob:        boolean;
  showHole:       boolean;
  customValue?:   string;
  customQr?:      string;
  customBackNote?:string;
}

const DEFAULT_CARD_OPTIONS: CardOptions = {
  badgeLabel:   'Employee',
  pattern:      'mesh',
  photoShape:   'circle',
  validityText: 'Valid while employed',
  showQr:       true,
  showPhone:    true,
  showEmail:    true,
  showDob:      true,
  showHole:     true,
};

/* ── Palette ──────────────────────────────────────────────────────── */
const C = {
  navy:  '#1a2744',
  gold:  '#c9a050',
  goldD: '#a37d2e',
  white: '#ffffff',
  gray1: '#f2f4f7',
  gray2: '#e2e6ed',
  gray3: '#8896a8',
  dark:  '#1a2744',
  mid:   '#4a5568',
};

/* ── Barcode SVG ──────────────────────────────────────────────────── */
function Barcode({ value, w = 160, h = 24 }: { value: string; w?: number; h?: number }) {
  let s = value.split('').reduce((a, c) => a + c.charCodeAt(0), 31);
  const bars: { x: number; bw: number }[] = [];
  let x = 0;
  while (x < w) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const bw = ((s >>> 0) % 3) + 1;
    bars.push({ x, bw });
    x += bw + 1;
  }
  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      {bars.map((b, i) =>
        i % 2 === 0 ? <rect key={i} x={b.x} y={0} width={b.bw} height={h} fill={C.dark} /> : null
      )}
    </svg>
  );
}

/* ── QR code — uses qrcode.react (reliable, offline, prints perfectly) ── */
function QR({ value, size = 60, fgColor = '#1a2744', bgColor = '#ffffff' }:
  { value: string; size?: number; fgColor?: string; bgColor?: string }) {
  return (
    <QRCodeSVG
      value={value || ' '}
      size={size}
      fgColor={fgColor}
      bgColor={bgColor}
      level="M"
      style={{ display: 'block' }}
    />
  );
}

/* ── Status dot ──────────────────────────────────────────────────── */
function Dot({ status }: { status: string }) {
  const m: Record<string, string> = {
    active: '#22c55e', inactive: '#94a3b8', on_leave: '#a855f7',
    terminated: '#ef4444', probation: '#eab308',
  };
  return (
    <span style={{ display: 'inline-block', width: 7, height: 7,
      borderRadius: '50%', background: m[status] ?? '#94a3b8', flexShrink: 0 }} />
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Hotel branding passed down to both cards
═══════════════════════════════════════════════════════════════════ */
interface HotelInfo {
  name:     string;   // e.g. "Bloom Addis Hotel"
  website:  string;   // e.g. "bloomaddishotel.com"
  address:  string;
  phone:    string;
  email:    string;
  logoUrl:  string | null;  // absolute URL or data-URL; null = show text fallback
}

const HOTEL_DEFAULTS: HotelInfo = {
  name:    '',
  website: '',
  address: '',
  phone:   '',
  email:   '',
  logoUrl: null,
};

/* ── Shared logo element: circular logo + name on one line ───────── */
function HotelLogo({ hotel, height, s }: { hotel: HotelInfo; height: number; s: number }) {
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = !!(hotel.logoUrl && !imgFailed);
  const circleSize = height;          // circle diameter = full header height allotment
  const nameFontSize = 6.8 * s;
  const initial = (hotel.name || '?').charAt(0).toUpperCase();

  return (
    <div style={{
      display:     'flex',
      alignItems:  'center',
      gap:         Math.round(6 * s),
    }}>

      {/* ── Circular logo / initial badge ─────────────────────────── */}
      <div style={{
        width:           circleSize,
        height:          circleSize,
        borderRadius:    '50%',
        flexShrink:      0,
        overflow:        'hidden',
        border:          `${1.5 * s}px solid rgba(201,160,80,0.6)`,
        boxShadow:       `0 0 0 ${1 * s}px rgba(201,160,80,0.2)`,
        background:      showImage ? 'transparent' : 'rgba(201,160,80,0.18)',
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
      }}>
        {showImage ? (
          <img
            src={hotel.logoUrl!}
            alt={hotel.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span style={{
            fontSize:      Math.round(circleSize * 0.5),
            fontWeight:    900,
            color:         C.gold,
            lineHeight:    1,
            userSelect:    'none',
          }}>
            {initial}
          </span>
        )}
      </div>

      {/* ── Hotel name — single line beside the circle ──────────────── */}
      <span style={{
        fontSize:      nameFontSize,
        fontWeight:    900,
        color:         C.white,
        textTransform: 'uppercase',
        letterSpacing: 0.7,
        lineHeight:    1.25,
        whiteSpace:    'nowrap',
        padding:       `${1 * s}px 0`,
      }}>
        {hotel.name}
      </span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   CARD FRONT
   navy header · photo straddles boundary · name/title · 2-col info
   grid · barcode · gold bottom panel with QR
═══════════════════════════════════════════════════════════════════ */
function CardFront({ emp, scale: sc = 1, hotel = HOTEL_DEFAULTS, themeKey = 'navy', opts = DEFAULT_CARD_OPTIONS }: { emp: Employee; scale?: number; hotel?: HotelInfo; themeKey?: CardThemeKey; opts?: CardOptions }) {
  const th = CARD_THEMES[themeKey] ?? CARD_THEMES.navy;
  const s = sc;
  const w = Math.round(CW * s);
  const h = Math.round(CH * s);
  const hdrH      = Math.round(82 * s);
  const photoSize = Math.round(58 * s);
  const photoLeft = Math.round((w - photoSize) / 2);
  const photoTop  = Math.round(hdrH - photoSize * 0.52);
  const qrSize    = Math.round(68 * s);   // large — in white body column
  const panelH    = Math.round(36 * s);

  // QR encodes: Custom QR override OR Name + Employee ID (+ Value if set)
  const qrData = opts.customQr?.trim()
    ? opts.customQr.trim()
    : opts.customValue?.trim()
      ? `${emp.name}\n${emp.employeeId}\n${opts.customValue.trim()}`
      : `${emp.name}\n${emp.employeeId}`;

  const rows: { label: string; value?: string | null; mono?: boolean }[] = [
    { label: 'ID',          value: emp.employeeId,  mono: true },
    { label: 'Phone',       value: opts.showPhone ? emp.phone : null },
    { label: 'Email',       value: opts.showEmail ? emp.email : null },
    { label: 'DOB',         value: opts.showDob   ? emp.dob   : null },
    { label: 'Hire Date',   value: emp.hireDate                },
    { label: 'Nationality', value: emp.nationality             },
  ].filter(r => r.value);

  return (
    <div style={{ width: w, height: h, borderRadius: Math.round(12*s),
      overflow: 'hidden', background: C.white,
      boxShadow: '0 8px 32px rgba(26,39,68,0.22)',
      fontFamily: '"Barlow Condensed",Barlow,sans-serif',
      display: 'flex', flexDirection: 'column' }}>

      {/* NAVY HEADER */}
      <div style={{ height: hdrH, flexShrink: 0, background: th.header,
        position: 'relative', padding: `${7*s}px ${11*s}px 0` }}>

        {/* Abstract modern geometric + diagonal security mesh (header) */}
        <svg viewBox="0 0 204 88" preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {opts.pattern === 'mesh' && (
            <>
              <defs>
                <pattern id={`mesh-h-${themeKey}`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                  <line x1="0" y1="0" x2="0" y2="16" stroke="rgba(255,255,255,0.04)" strokeWidth="0.8" />
                </pattern>
              </defs>
              <rect width="204" height="88" fill={`url(#mesh-h-${themeKey})`} />
              <circle cx="185" cy="14" r="46" fill="none" stroke="rgba(245,208,122,0.16)" strokeWidth="1" />
              <circle cx="185" cy="14" r="30" fill="rgba(201,160,80,0.09)" />
            </>
          )}
          {opts.pattern === 'waves' && (
            <>
              <path d="M-10,68 Q55,22 125,58 T220,30" fill="none" stroke="rgba(245,208,122,0.18)" strokeWidth="1.3" />
              <path d="M-10,80 Q75,38 145,70 T220,48" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
              <circle cx="24" cy="20" r="32" fill="rgba(255,255,255,0.04)" />
            </>
          )}
          {opts.pattern === 'diamonds' && (
            <>
              <defs>
                <pattern id={`dia-h-${themeKey}`} width="18" height="18" patternUnits="userSpaceOnUse">
                  <path d="M9 0 L18 9 L9 18 L0 9 Z" fill="none" stroke="rgba(245,208,122,0.12)" strokeWidth="0.7" />
                </pattern>
              </defs>
              <rect width="204" height="88" fill={`url(#dia-h-${themeKey})`} />
            </>
          )}
          {opts.pattern === 'guilloche' && (
            <>
              {[18, 28, 38, 48, 58, 68].map(r => (
                <circle key={r} cx="176" cy="20" r={r} fill="none" stroke="rgba(245,208,122,0.13)" strokeWidth="0.7" />
              ))}
              {[22, 34, 46].map(r => (
                <circle key={`l-${r}`} cx="20" cy="74" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.7" />
              ))}
            </>
          )}
          {opts.pattern === 'minimal' && (
            <circle cx="186" cy="18" r="40" fill="rgba(255,255,255,0.04)" />
          )}
        </svg>

        {/* Hole punch */}
        {opts.showHole ? (
          <div style={{ width: 16*s, height: 5*s, background: 'rgba(255,255,255,0.15)',
            borderRadius: 3*s, border: '1px solid rgba(255,255,255,0.25)',
            margin: `0 auto ${5*s}px` }} />
        ) : (
          <div style={{ height: 5*s, margin: `0 auto ${5*s}px` }} />
        )}

        {/* Logo + chip row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6*s }}>
            {/* Dynamic hotel logo / name */}
            <div style={{ height: 28*s, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
              <HotelLogo hotel={hotel} height={28*s} s={s} />
            </div>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(201,160,80,0.18)', borderRadius: 3*s,
            padding: `${2.2*s}px ${5.5*s}px`, border: `1px solid ${th.accent}66`, flexShrink: 0 }}>
            <span style={{ color: th.accent, fontSize: 5*s, fontWeight: 700,
              letterSpacing: 1, textTransform: 'uppercase', lineHeight: 1 }}>{opts.badgeLabel}</span>
          </div>
        </div>

        {/* Photo — straddles header/body */}
        <div style={{ position: 'absolute', top: photoTop, left: photoLeft, zIndex: 3,
          width: photoSize, height: photoSize,
          borderRadius: opts.photoShape === 'circle' ? '50%' : Math.round(10 * s),
          border: `${3*s}px solid ${th.accent}`,
          boxShadow: `0 0 0 ${2*s}px rgba(201,160,80,0.28), 0 6px 16px rgba(15,23,42,0.32)`,
          background: C.gray1, overflow: 'hidden',
          display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {emp.photo
            ? <img src={emp.photo} alt={emp.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span style={{ fontSize: 22*s, fontWeight: 700, color: C.gold }}>
                {(emp.name||'?').charAt(0).toUpperCase()}
              </span>}
        </div>
        {/* Gold foil accent stripe at header bottom */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2.5*s,
          background: 'linear-gradient(90deg, #a37d2e, #f5d07a, #c9a050)' }} />
      </div>

      {/* WHITE BODY */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden',
        padding: `0 ${11*s}px ${5*s}px`, background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)', minHeight: 0 }}>

        {/* Abstract subtle geometric watermark (body) */}
        <svg viewBox="0 0 204 200" preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <circle cx="190" cy="180" r="78" fill="rgba(201,160,80,0.055)" />
          <circle cx="190" cy="180" r="56" fill="none" stroke="rgba(26,39,68,0.05)" strokeWidth="1" />
          <circle cx="10" cy="110" r="44" fill="rgba(26,39,68,0.03)" />
          <path d="M-10,165 Q80,120 214,155" fill="none" stroke="rgba(201,160,80,0.10)" strokeWidth="1" />
        </svg>

        {/* Spacer for photo overlap */}
        <div style={{ height: photoSize * 0.48 + 4*s }} />

        {/* Name */}
        <div style={{ textAlign: 'center', fontSize: 11.2*s, fontWeight: 900,
          color: C.dark, textTransform: 'uppercase', letterSpacing: 0.6,
          lineHeight: 1.15, marginBottom: 2.5*s }}>
          {emp.name}
        </div>

        {/* Title Pill + Department */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 2*s }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 6.6*s, fontWeight: 800,
            color: '#9a7121', textTransform: 'uppercase', letterSpacing: 0.8,
            background: 'rgba(201,160,80,0.14)', border: '1px solid rgba(201,160,80,0.35)',
            borderRadius: 999, padding: `${2.2*s}px ${7*s}px`, lineHeight: 1 }}>
            {emp.positionTitle || emp.role || '—'}
          </span>
        </div>
        {emp.departmentName && (
          <div style={{ textAlign: 'center', fontSize: 6*s, color: C.mid,
            marginBottom: opts.customValue ? 2.5*s : 4*s, fontWeight: 600 }}>
            {emp.departmentName}
          </div>
        )}
        {opts.customValue && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 3.5*s }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 6.4*s, fontWeight: 900, color: C.white, background: th.ink,
              letterSpacing: 0.9, textTransform: 'uppercase', lineHeight: 1,
              padding: `${2*s}px ${7*s}px`, borderRadius: 4*s,
              border: `1px solid ${th.accent}` }}>
              {opts.customValue}
            </span>
          </div>
        )}

        {/* ── TWO-COLUMN: info left  ·  large QR right ── */}
        <div style={{ borderTop: `1px solid ${C.gray2}`, paddingTop: 5*s,
          display: 'flex', gap: 8*s, flex: 1, minHeight: 0 }}>

          {/* LEFT — info rows */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {rows.map((r, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.gray2}`,
                paddingBottom: 1.7*s, paddingTop: 1.7*s }}>
                <div style={{ fontSize: 4.5*s, fontWeight: 700, color: C.goldD,
                  textTransform: 'uppercase', letterSpacing: 0.4,
                  lineHeight: 1.2, marginBottom: 0.5*s }}>
                  {r.label}
                </div>
                <div style={{ fontSize: r.mono ? 6*s : 5.8*s,
                  fontWeight: r.mono ? 800 : 600, color: C.dark,
                  fontFamily: r.mono ? 'monospace' : 'inherit',
                  letterSpacing: r.mono ? 0.6 : 0,
                  lineHeight: 1.2, wordBreak: 'break-all' }}>
                  {r.value}
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT — large QR + ID label */}
          {opts.showQr && (
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 3*s }}>
              <div style={{ background: C.white, borderRadius: 6*s, padding: 3.5*s,
                border: `1.5px solid ${th.accent}88`,
                boxShadow: '0 4px 12px rgba(26,39,68,0.1)' }}>
                <QR value={qrData} size={qrSize} fgColor={th.ink} />
              </div>
              <span style={{ fontSize: 5.5*s, fontWeight: 800, color: th.ink,
                fontFamily: 'monospace', letterSpacing: 1.2, textAlign: 'center' }}>
                {emp.employeeId}
              </span>
              <span style={{ fontSize: 4*s, color: C.gray3, letterSpacing: 0.4, textTransform: 'uppercase' }}>
                Scan to verify
              </span>
            </div>
          )}
        </div>
      </div>

      {/* GOLD FOIL BOTTOM PANEL */}
      <div style={{ background: th.footer, height: panelH, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: `0 ${11*s}px` }}>
        <div>
          <div style={{ fontSize: 6.5*s, fontWeight: 800, color: C.navy,
            textTransform: 'uppercase', letterSpacing: 0.8, lineHeight: 1.2 }}>
            {hotel.name}
          </div>
          <div style={{ fontSize: 5*s, color: 'rgba(26,39,68,0.6)',
            marginTop: 1*s, letterSpacing: 0.3 }}>
            {hotel.website}
          </div>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3*s,
          background: 'rgba(26,39,68,0.13)', borderRadius: 3*s,
          padding: `${2.2*s}px ${5.5*s}px` }}>
          <span style={{ width: 4*s, height: 4*s, borderRadius: '50%',
            background: C.navy, display: 'inline-block', flexShrink: 0 }} />
          <span style={{ fontSize: 4.5*s, fontWeight: 700, color: C.navy,
            textTransform: 'uppercase', letterSpacing: 0.8, lineHeight: 1 }}>
            {opts.validityText}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   CARD BACK
   navy header + magnetic stripe · gold divider · return address ·
   lost card · barcode · gold bottom panel with QR
═══════════════════════════════════════════════════════════════════ */
function CardBack({ emp, scale: sc = 1, hotel = HOTEL_DEFAULTS, themeKey = 'navy', opts = DEFAULT_CARD_OPTIONS }: { emp: Employee; scale?: number; hotel?: HotelInfo; themeKey?: CardThemeKey; opts?: CardOptions }) {
  const th = CARD_THEMES[themeKey] ?? CARD_THEMES.navy;
  const s = sc;
  const w = Math.round(CW * s);
  const h = Math.round(CH * s);
  const panelH  = Math.round(42 * s);
  const bcW     = Math.round(156 * s);
  const bcH     = Math.round(20 * s);

  return (
    <div style={{ width: w, height: h, borderRadius: Math.round(12*s),
      overflow: 'hidden', background: C.white,
      boxShadow: '0 8px 32px rgba(26,39,68,0.22)',
      fontFamily: '"Barlow Condensed",Barlow,sans-serif',
      display: 'flex', flexDirection: 'column' }}>

      {/* NAVY HEADER */}
      <div style={{ background: th.header, flexShrink: 0,
        padding: `${9*s}px ${11*s}px ${7*s}px`, position: 'relative', overflow: 'hidden' }}>
        <svg viewBox="0 0 204 60" preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <circle cx="188" cy="12" r="36" fill="rgba(201,160,80,0.09)" />
          <circle cx="188" cy="12" r="48" fill="none" stroke="rgba(245,208,122,0.14)" strokeWidth="1" />
        </svg>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7*s, marginBottom: 6*s }}>
          {/* Dynamic hotel logo / name */}
          <div style={{ height: 26*s, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <HotelLogo hotel={hotel} height={26*s} s={s} />
          </div>
        </div>
        {/* Magnetic stripe */}
        <div style={{ background: '#0d1829', borderRadius: 2*s, height: 16*s,
          display: 'flex', alignItems: 'center', paddingLeft: 6*s }}>
          <div style={{ height: 9*s, width: 100*s, background: C.white, borderRadius: s,
            display: 'flex', alignItems: 'center', paddingLeft: 5*s }}>
            <span style={{ fontSize: 5*s, color: C.gray3,
              fontFamily: 'Georgia,serif', fontStyle: 'italic' }}>
              Authorized Signature
            </span>
          </div>
        </div>
      </div>

      {/* GOLD DIVIDER */}
      <div style={{ height: Math.round(3*s), background: C.gold, flexShrink: 0 }} />

      {/* BODY */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column',
        padding: `${7*s}px ${11*s}px ${5*s}px`, gap: 6*s, minHeight: 0 }}>

        {/* Top info box — tailored by card type */}
        {(() => {
          const b = opts.badgeLabel;
          const isCoupon = b === 'Coupon' || b === 'Voucher';
          const isEvent  = b === 'Event';
          const isGuest  = b === 'VIP' || b === 'Guest' || b === 'Visitor';
          const boxTitle = isCoupon
            ? 'Offer & Redemption'
            : isEvent
              ? 'Event & Venue'
              : isGuest
                ? 'Guest Concierge'
                : 'Return Address';
          const lines = isCoupon
            ? [
                { t: hotel.name,                     b: true  },
                { t: opts.customValue || emp.positionTitle || 'Special Offer', b: true },
                { t: emp.departmentName || 'Restaurant & Spa', b: false },
                { t: hotel.phone,                    b: false },
                { t: hotel.website,                  b: false },
              ]
            : isEvent
              ? [
                  { t: emp.name,                       b: true  },
                  { t: emp.positionTitle || 'Event Entry', b: false },
                  { t: emp.departmentName || hotel.name, b: false },
                  { t: emp.hireDate ? `Date: ${emp.hireDate}` : '', b: false },
                  { t: hotel.address,                  b: false },
                ]
              : isGuest
                ? [
                    { t: hotel.name,                   b: true  },
                    { t: '24/7 Front Desk & Concierge',b: false },
                    { t: emp.departmentName || '',     b: false },
                    { t: hotel.phone,                  b: false },
                    { t: hotel.email,                  b: false },
                  ]
                : [
                    { t: hotel.name,    b: true  },
                    { t: 'HR Department',         b: false },
                    { t: hotel.address,           b: false },
                    { t: hotel.phone,             b: false },
                    { t: hotel.email,             b: false },
                  ];
          return (
            <div style={{ background: C.gray1, borderRadius: 6*s,
              border: `1px solid ${C.gray2}`, padding: `${5*s}px ${7*s}px` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5*s, marginBottom: 4*s }}>
                <div style={{ width: 3*s, height: 10*s, background: th.accent,
                  borderRadius: 2*s, flexShrink: 0 }} />
                <span style={{ fontSize: 5.8*s, fontWeight: 800, color: C.dark,
                  textTransform: 'uppercase', letterSpacing: 1 }}>{boxTitle}</span>
              </div>
              {lines.filter(l => l.t).map((l, i) => (
                <div key={i} style={{ fontSize: (l.b ? 6.5 : 6)*s,
                  fontWeight: l.b ? 700 : 400, color: l.b ? C.dark : C.mid,
                  lineHeight: 1.65 }}>{l.t}</div>
              ))}
            </div>
          );
        })()}

        {/* Lost card / Custom Terms */}
        <div style={{ background: opts.customBackNote ? C.gray1 : '#fff5f5', borderRadius: 6*s,
          border: `1px solid ${opts.customBackNote ? C.gray2 : '#fecaca'}`, padding: `${5*s}px ${7*s}px` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5*s, marginBottom: 3*s }}>
            <div style={{ width: 3*s, height: 10*s, background: opts.customBackNote ? th.accentD : '#dc2626',
              borderRadius: 2*s, flexShrink: 0 }} />
            <span style={{ fontSize: 5.8*s, fontWeight: 800, color: opts.customBackNote ? C.dark : '#dc2626',
              textTransform: 'uppercase', letterSpacing: 1 }}>
              {opts.customBackNote ? 'Terms & Conditions' : 'If Found, Please Return'}
            </span>
          </div>
          <div style={{ fontSize: 5.8*s, color: opts.customBackNote ? C.mid : '#7f1d1d', lineHeight: 1.65 }}>
            {opts.customBackNote
              ? opts.customBackNote
              : `Property of ${hotel.name}. Non-transferable. Return to any hotel reception or post box — postage guaranteed.`}
          </div>
        </div>

        {/* Barcode */}
        <div style={{ display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 2*s, paddingTop: 2*s }}>
          <Barcode value={emp.employeeId} w={bcW} h={bcH} />
          <span style={{ fontSize: 5.2*s, color: C.gray3,
            letterSpacing: 2, fontFamily: 'monospace' }}>{emp.employeeId}</span>
        </div>
      </div>

      {/* GOLD BOTTOM PANEL — no QR on back */}
      <div style={{ background: th.footer, height: panelH, flexShrink: 0,
        display: 'flex', alignItems: 'center',
        padding: `0 ${10*s}px` }}>
        <div>
          <div style={{ fontSize: 5.5*s, color: C.navy, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: 0.8 }}>{hotel.website}</div>
          <div style={{ fontSize: 5*s, color: 'rgba(26,39,68,0.6)',
            marginTop: s, letterSpacing: 0.4 }}>Not valid without official stamp</div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════════════ */

/** Map ApiHREmployee → the Employee shape expected by CardFront/CardBack */
function mapApiEmployee(e: api.ApiHREmployee): Employee {
  return {
    id:              e.id,
    employeeId:      e.employee_id,
    firstName:       (e as any).first_name  ?? '',
    middleName:      (e as any).middle_name ?? '',
    lastName:        (e as any).last_name   ?? '',
    name:            e.name,
    email:           e.email,
    phone:           e.phone,
    personalEmail:   (e as any).personal_email   ?? '',
    phoneAlt:        (e as any).phone_alt        ?? '',
    workPhoneExt:    (e as any).work_phone_ext   ?? '',
    gender:          e.gender,
    dob:             e.dob ?? '',
    placeOfBirth:    (e as any).place_of_birth   ?? '',
    nationality:     e.nationality,
    nationalId:      (e as any).national_id      ?? '',
    maritalStatus:   (e as any).marital_status   ?? '',
    religion:        (e as any).religion         ?? '',
    bloodType:       (e as any).blood_type       ?? '',
    disabilityStatus:(e as any).disability_status ?? false,
    address:         e.address,
    subCityZone:     (e as any).sub_city_zone    ?? '',
    emergencyContactName:  (e as any).emergency_contact_name  ?? '',
    emergencyContactPhone: (e as any).emergency_contact_phone ?? '',
    department:      e.department,
    departmentName:  e.department_name,
    position:        e.position,
    positionTitle:   e.position_title,
    role:            (e as any).role             ?? 'staff',
    supervisorId:    (e as any).supervisor       ?? null,
    supervisorName:  (e as any).supervisor_name  ?? '',
    hireDate:        e.hire_date,
    terminationDate: (e as any).termination_date ?? '',
    probationEndDate:(e as any).probation_end_date ?? '',
    confirmationDate:(e as any).confirmation_date  ?? '',
    contractType:    (e as any).contract_type    ?? '',
    employmentType:  (e as any).employment_type  ?? '',
    workLocation:    (e as any).work_location    ?? '',
    costCenterCode:  (e as any).cost_center_code ?? '',
    legalEntity:     (e as any).legal_entity     ?? '',
    status:          e.status as Employee['status'],
    basicSalary:     parseFloat(e.basic_salary) || 0,
    allowanceTransport:   (e as any).allowance_transport  ?? 0,
    allowanceHousing:     (e as any).allowance_housing    ?? 0,
    payGradeLevel:   (e as any).pay_grade_level  ?? '',
    salaryCurrency:  (e as any).salary_currency  ?? 'ETB',
    paymentMethod:   (e as any).payment_method   ?? '',
    bankCode:        (e as any).bank_code        ?? '',
    bankAccountNumber: (e as any).bank_account_number ?? '',
    bankBranchName:  (e as any).bank_branch_name ?? '',
    taxIdTin:        (e as any).tax_id_tin       ?? '',
    pensionNumber:   (e as any).pension_number   ?? '',
    prevPensionNumber: (e as any).prev_pension_number ?? '',
    incomeTaxExempt: (e as any).income_tax_exempt ?? false,
    overtimePolicy:  (e as any).overtime_policy  ?? '',
    photo:           e.photo_url,
    fingerprintId:   e.fingerprint_id ?? null,
    rfidCard:        e.rfid_card      ?? null,
    telegramChatId:  (e as any).telegram_chat_id ?? '',
    isArchived:      (e as any).is_archived      ?? false,
    customAttributes:(e as any).custom_attributes ?? {},
    documents:       (e.documents ?? []).map(d => ({
      id: d.id, employeeId: e.id,
      type: d.doc_type as any,
      name: d.name,
      url:  d.url ?? d.file,
      uploadedAt: d.uploaded_at,
    })),
  } as unknown as Employee;
}

export default function HRIdCard() {
  const navigate       = useNavigate();
  const [searchParams] = useSearchParams();
  // HRContext — used as an instant-display cache; we refresh from API ourselves
  const { employees: ctxEmployees } = useHR();

  // ── Own API state ────────────────────────────────────────────────────────
  const [dbEmployees, setDbEmployees] = useState<Employee[]>([]);
  const [loadingDb,   setLoadingDb]   = useState(true);
  const [dbError,     setDbError]     = useState<string | null>(null);

  // ── Hotel settings ───────────────────────────────────────────────────────
  const [hotel, setHotel] = useState<HotelInfo>(HOTEL_DEFAULTS);

  const loadFromDb = useCallback(async () => {
    setLoadingDb(true);
    setDbError(null);
    try {
      // Load employees + hotel settings in parallel
      const [raw, hs] = await Promise.all([
        api.fetchHREmployees({ status: undefined }),
        api.fetchHotelSettings().catch(() => null),
      ]);
      setDbEmployees(raw.map(mapApiEmployee));
      if (hs) {
        // Strip protocol from website for display (e.g. "https://..." → "example.com")
        const website = (hs.website || '')
          .replace(/^https?:\/\//, '')
          .replace(/\/$/, '');

        // Resolve logo URL — try in order:
        // 1. logo_image_url  (absolute URL built by backend with request context)
        // 2. logo_url        (manually entered URL in settings)
        // 3. logo_image path (relative media path — prepend backend origin)
        let resolvedLogo: string | null = null;
        if (hs.logo_image_url) {
          resolvedLogo = hs.logo_image_url;
        } else if (hs.logo_url && hs.logo_url.startsWith('http')) {
          resolvedLogo = hs.logo_url;
        } else if (hs.logo_image) {
          // Construct absolute URL from relative media path
          const backendOrigin = import.meta.env.DEV
            ? `${window.location.protocol}//${window.location.hostname}:8000`
            : `${window.location.protocol}//${window.location.host}`;
          const path = String(hs.logo_image).startsWith('/')
            ? hs.logo_image
            : `/${hs.logo_image}`;
          resolvedLogo = `${backendOrigin}${path}`;
        } else if (hs.logo_url) {
          resolvedLogo = hs.logo_url; // data-URL or relative URL
        }

        setHotel({
          name:    hs.hotel_name    || HOTEL_DEFAULTS.name,
          website: website          || HOTEL_DEFAULTS.website,
          address: hs.address       || HOTEL_DEFAULTS.address,
          phone:   hs.phone         || HOTEL_DEFAULTS.phone,
          email:   hs.events_email  || hs.email || HOTEL_DEFAULTS.email,
          logoUrl: resolvedLogo,
        });
      }
    } catch (err: any) {
      console.error('[HRIdCard] Failed to load employees from API:', err);
      setDbError(
        typeof err?.body === 'object'
          ? (err.body?.detail ?? JSON.stringify(err.body))
          : err?.body ?? err?.message ?? 'Could not load employees from the database.'
      );
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => { loadFromDb(); }, [loadFromDb]);

  // Merge: db data takes priority; show context cache immediately while loading
  const employees = loadingDb && dbEmployees.length === 0
    ? ctxEmployees          // show cached data instantly while API call is in flight
    : dbEmployees.length > 0
      ? dbEmployees          // real DB data
      : ctxEmployees;        // fallback to context if DB returned nothing

  // Force backgrounds to print correctly in all browsers
  useEffect(() => {
    const id = '__idc_global_print__';
    if (!document.getElementById(id)) {
      const s = document.createElement('style');
      s.id = id;
      s.textContent = `@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}}`;
      document.head.appendChild(s);
    }
    return () => { document.getElementById('__idc_global_print__')?.remove(); };
  }, []);

  const initId = searchParams.get('id') ? Number(searchParams.get('id')) : null;
  const [selectedId, setSelectedId] = useState<number | null>(initId);
  const [sidebarMode, setSidebarMode] = useState<'employees' | 'custom'>('employees');
  const [customData,  setCustomData]  = useState({
    preset:      'vip' as 'vip' | 'guest' | 'visitor' | 'contractor' | 'event' | 'coupon' | 'spa' | 'conference',
    name:        'Daniel Mekonnen',
    employeeId:  'VIP-2026-01',
    position:    'VIP Guest · Presidential Suite',
    department:  'All Access · Lounge & Spa',
    phone:       '+251 911 000 888',
    email:       'guest@bloomaddishotel.com',
    dob:         '',
    hireDate:    '2026-12-28',
    nationality: 'Ethiopian',
    photo:       '' as string,
    valueBadge:  '',
    customQr:    '',
    backNote:    '',
  });
  const [advOpen,    setAdvOpen]    = useState(false);
  const [batchCount, setBatchCount] = useState<3 | 6 | 9 | 12>(6);
  const [batchBoth,  setBatchBoth]  = useState(false);
  const [savedPasses, setSavedPasses] = useState<Array<{
    id: string;
    preset: 'vip' | 'guest' | 'visitor' | 'contractor' | 'event' | 'coupon' | 'spa' | 'conference';
    name: string;
    employeeId: string;
    position: string;
    department: string;
    phone: string;
    email: string;
    dob: string;
    hireDate: string;
    nationality: string;
    photo: string;
    valueBadge?: string;
    customQr?: string;
    backNote?: string;
    themeKey: CardThemeKey;
    badgeLabel: CardOptions['badgeLabel'];
    validityText: CardOptions['validityText'];
  }>>(() => {
    try {
      const raw = localStorage.getItem('hr_id_saved_passes');
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem('hr_id_saved_passes', JSON.stringify(savedPasses)); } catch {}
  }, [savedPasses]);

  const [search,     setSearch]     = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [side,       setSide]       = useState<'front' | 'back'>('front');
  const [themeKey,   setThemeKey]   = useState<CardThemeKey>(() => {
    try {
      const saved = localStorage.getItem('hr_id_card_theme') as CardThemeKey | null;
      return saved && saved in CARD_THEMES ? saved : 'navy';
    } catch { return 'navy'; }
  });
  const [cardOpts,   setCardOpts]   = useState<CardOptions>(() => {
    try {
      const raw = localStorage.getItem('hr_id_card_options');
      return raw ? { ...DEFAULT_CARD_OPTIONS, ...JSON.parse(raw) } : DEFAULT_CARD_OPTIONS;
    } catch { return DEFAULT_CARD_OPTIONS; }
  });
  const [optsOpen,   setOptsOpen]   = useState(false);
  const [view,       setView]       = useState<'single' | 'both' | 'triple'>('single');
  const [printing,   setPrinting]   = useState(false);
  const [saved,      setSaved]      = useState(false);
  const printRef  = useRef<HTMLDivElement>(null);
  const print3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { localStorage.setItem('hr_id_card_theme', themeKey); } catch {}
  }, [themeKey]);
  useEffect(() => {
    try { localStorage.setItem('hr_id_card_options', JSON.stringify(cardOpts)); } catch {}
  }, [cardOpts]);

  const active      = employees.filter(e => !e.isArchived);
  const departments = Array.from(new Set(active.map(e => e.departmentName).filter(Boolean) as string[])).sort();
  const filtered    = active.filter(e => {
    if (deptFilter !== 'all' && e.departmentName !== deptFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      (e.employeeId || '').toLowerCase().includes(q) ||
      (e.positionTitle ?? '').toLowerCase().includes(q) ||
      (e.departmentName ?? '').toLowerCase().includes(q)
    );
  });
  const selectedEmployee = selectedId ? employees.find(e => e.id === selectedId) ?? null : null;
  const customEmp: Employee = {
    id:             -1,
    employeeId:     customData.employeeId || 'PASS-001',
    firstName:      customData.name.split(' ')[0] || 'Guest',
    lastName:       customData.name.split(' ').slice(1).join(' ') || '',
    name:           customData.name || 'Custom Pass',
    role:           customData.position,
    position:       0,
    positionTitle:  customData.position,
    department:     0,
    departmentName: customData.department,
    phone:          customData.phone,
    email:          customData.email,
    dob:            customData.dob,
    hireDate:       customData.hireDate,
    nationality:    customData.nationality,
    photo:          customData.photo || null,
    status:         'active',
    isArchived:     false,
    basicSalary:    0,
    documents:      [],
  } as unknown as Employee;
  const emp  = sidebarMode === 'custom' ? customEmp : selectedEmployee;

  const activeOpts: CardOptions = sidebarMode === 'custom'
    ? {
        ...cardOpts,
        customValue:    customData.valueBadge,
        customQr:       customData.customQr,
        customBackNote: customData.backNote,
      }
    : { ...cardOpts, customValue: undefined, customQr: undefined, customBackNote: undefined };

  const applyCustomPreset = (preset: 'vip' | 'guest' | 'visitor' | 'contractor' | 'event' | 'coupon' | 'spa' | 'conference') => {
    const num = String(Math.floor(100 + Math.random() * 900));
    const map = {
      vip: {
        badge: 'VIP' as const, theme: 'obsidian' as const, validity: 'VIP Access' as const,
        name: 'Daniel Mekonnen', idPrefix: 'VIP',
        position: 'VIP Guest · Presidential Suite', department: 'All Access · Lounge & Spa',
        phone: '+251 911 000 888', email: 'vip@bloomaddishotel.com', nationality: 'VIP Member',
        valueBadge: 'VIP ACCESS',
        backNote: 'Complimentary VIP Lounge, Spa & Valet access. Present at concierge.',
      },
      guest: {
        badge: 'Guest' as const, theme: 'royal' as const, validity: 'Valid During Stay' as const,
        name: 'Sara Tadesse', idPrefix: 'GST',
        position: 'Hotel Guest · Suite 402', department: 'Hotel · Pool · Breakfast',
        phone: '+251 911 224 410', email: 'guest@bloomaddishotel.com', nationality: 'Suite 402',
        valueBadge: 'ROOM 402',
        backNote: 'Valid for the duration of your stay at Bloom Addis Hotel.',
      },
      visitor: {
        badge: 'Visitor' as const, theme: 'navy' as const, validity: 'Day Pass' as const,
        name: 'Dawit Bekele', idPrefix: 'VIS',
        position: 'Day Visitor Pass', department: 'Lobby & Restaurant Only',
        phone: '+251 912 330 190', email: 'reception@bloomaddishotel.com', nationality: 'Day Guest',
        valueBadge: 'DAY PASS',
        backNote: 'Visitor pass valid for today only. Please sign out at reception.',
      },
      contractor: {
        badge: 'Contractor' as const, theme: 'emerald' as const, validity: 'Temporary Pass' as const,
        name: 'Ethio Tech Services', idPrefix: 'CTR',
        position: 'Authorized Vendor / Staff', department: 'Service & Maintenance Zone',
        phone: '+251 913 550 720', email: 'ops@bloomaddishotel.com', nationality: 'Vendor',
        valueBadge: 'VENDOR PASS',
        backNote: 'Authorized contractor access. Must be worn visibly at all times.',
      },
      event: {
        badge: 'Event' as const, theme: 'oceanteal' as const, validity: 'Event Entry Only' as const,
        name: 'Addis Luxury Gala 2026', idPrefix: 'EVT',
        position: 'VIP Gala Entry · Table 4', department: 'Grand Ballroom · 7:00 PM',
        phone: '+251 11 551 7777', email: 'events@bloomaddishotel.com', nationality: 'Table 4',
        valueBadge: 'FREE ENTRY',
        backNote: 'Admits one guest to the Grand Ballroom. Present QR at entrance.',
      },
      coupon: {
        badge: 'Coupon' as const, theme: 'champagne' as const, validity: 'Valid for 1 Use' as const,
        name: 'Bloom Dining & Spa', idPrefix: 'CPN',
        position: '20% Off Fine Dining & Spa', department: 'Restaurant · Lounge · Spa',
        phone: '+251 11 551 7777', email: 'dining@bloomaddishotel.com', nationality: 'Gift Voucher',
        valueBadge: '20% OFF',
        backNote: 'Redeemable once before expiry. Not combinable with other offers.',
      },
      spa: {
        badge: 'Spa' as const, theme: 'rosegold' as const, validity: 'Day Pass' as const,
        name: 'Bloom Wellness & Spa', idPrefix: 'SPA',
        position: 'Thermal Pool · Sauna · Massage', department: 'Wellness Sanctuary · Floor 2',
        phone: '+251 11 551 7777', email: 'spa@bloomaddishotel.com', nationality: 'Wellness',
        valueBadge: 'SPA ACCESS',
        backNote: 'Includes thermal pool, sauna, and locker access for the day.',
      },
      conference: {
        badge: 'Delegate' as const, theme: 'crimson' as const, validity: 'Event Entry Only' as const,
        name: 'East Africa Summit 2026', idPrefix: 'CNF',
        position: 'Executive Delegate Pass', department: 'Conference Hall A · Keynote',
        phone: '+251 11 551 7777', email: 'events@bloomaddishotel.com', nationality: 'Delegate',
        valueBadge: 'ALL SESSIONS',
        backNote: 'Grants access to Conference Hall A, networking lounge, and lunch.',
      },
    }[preset];
    setCustomData(d => ({
      ...d,
      preset,
      name:        map.name,
      employeeId:  `${map.idPrefix}-${num}`,
      position:    map.position,
      department:  map.department,
      phone:       map.phone,
      email:       map.email,
      nationality: map.nationality,
      valueBadge:  map.valueBadge,
      backNote:    map.backNote,
    }));
    setThemeKey(map.theme);
    setCardOpts(o => ({ ...o, badgeLabel: map.badge, validityText: map.validity }));
  };

  const handleExportCsv = () => {
    setExportOpen(false);
    const list = sidebarMode === 'custom'
      ? (savedPasses.length > 0 ? savedPasses : [{ ...customData, badgeLabel: cardOpts.badgeLabel, validityText: cardOpts.validityText }])
      : filtered;
    const header = ['ID', 'Name', 'Title/Offer', 'Department/Zone', 'Phone', 'Email', 'Date', 'Nationality/Org'];
    const rows = list.map((item: any) => [
      item.employeeId || '',
      item.name || '',
      item.positionTitle || item.position || item.role || '',
      item.departmentName || item.department || '',
      item.phone || '',
      item.email || '',
      item.hireDate || '',
      item.nationality || '',
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sidebarMode === 'custom' ? 'custom_passes' : 'employees_id_list'}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportJson = () => {
    setExportOpen(false);
    const payload = sidebarMode === 'custom'
      ? { activeCard: { ...customData, themeKey, opts: activeOpts }, savedPasses }
      : { employee: emp, themeKey, opts: activeOpts };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${emp?.employeeId || 'id_card'}_data.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportQrSvg = () => {
    setExportOpen(false);
    const svg = cardFrontRef.current?.querySelector('svg[role="img"], svg:not([viewBox="0 0 204 88"]):not([viewBox="0 0 204 200"])');
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${emp?.employeeId || 'qr'}_code.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveCustomPass = () => {
    const entry = {
      id: `${Date.now()}`,
      ...customData,
      themeKey,
      badgeLabel: cardOpts.badgeLabel,
      validityText: cardOpts.validityText,
    };
    setSavedPasses(prev => [entry, ...prev.filter(p => p.employeeId !== customData.employeeId)].slice(0, 12));
  };

  const openPrintWindow = (title: string, node: React.ReactNode, orientation: 'portrait' | 'landscape' = 'portrait') => {
    setPrinting(true);
    const PRINT_ID = '__idc_print_batch__';
    document.getElementById(PRINT_ID)?.remove();
    const container = document.createElement('div');
    container.id = PRINT_ID;
    container.setAttribute('aria-label', title);
    container.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;pointer-events:none;visibility:hidden;';
    document.body.appendChild(container);

    const styleId = '__idc_print_batch_style__';
    document.getElementById(styleId)?.remove();
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `@media print{@page{size:A4 ${orientation};margin:8mm}body>*:not(#${PRINT_ID}){display:none!important}#${PRINT_ID}{visibility:visible!important;position:static!important;width:100%!important}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}}`;
    document.head.appendChild(st);

    const root = createRoot(container);
    root.render(node);
    setTimeout(() => {
      container.style.visibility = 'visible';
      window.print();
      setTimeout(() => {
        root.unmount();
        container.remove();
        st.remove();
        setPrinting(false);
      }, 300);
    }, 350);
  };

  const handleBatchPrintCustom = () => {
    const baseMatch = (customData.employeeId || 'PASS-100').match(/^(.*?)(\d+)$/);
    const prefix = baseMatch ? baseMatch[1] : `${customData.employeeId || 'PASS'}-`;
    const startNum = baseMatch ? Number(baseMatch[2]) : 101;
    const batchEmps: Employee[] = Array.from({ length: batchCount }, (_, i) => ({
      ...customEmp,
      id: -(i + 1),
      employeeId: `${prefix}${startNum + i}`,
    }));
    openPrintWindow(
      `${customEmp.name} — ${batchCount}× Batch`,
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '10px', justifyContent: 'center' }}>
          {batchEmps.map(e => (
            <CardFront key={e.employeeId} emp={e} scale={0.95} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
          ))}
        </div>
        {batchBoth && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '10px', justifyContent: 'center', pageBreakBefore: 'always' }}>
            {batchEmps.map(e => (
              <CardBack key={`b-${e.employeeId}`} emp={e} scale={0.95} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
            ))}
          </div>
        )}
      </div>,
      'portrait'
    );
  };

  const handlePrintSavedPasses = () => {
    if (savedPasses.length === 0) return;
    openPrintWindow(
      `Saved Passes (${savedPasses.length})`,
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '10px', justifyContent: 'center' }}>
        {savedPasses.map(sp => {
          const spEmp: Employee = {
            ...customEmp,
            employeeId: sp.employeeId,
            name: sp.name,
            role: sp.position,
            positionTitle: sp.position,
            departmentName: sp.department,
            phone: sp.phone,
            email: sp.email,
            dob: sp.dob,
            hireDate: sp.hireDate,
            nationality: sp.nationality,
            photo: sp.photo || null,
          };
          const spOpts: CardOptions = {
            ...cardOpts,
            badgeLabel: sp.badgeLabel,
            validityText: sp.validityText,
            customValue: sp.valueBadge,
            customQr: sp.customQr,
            customBackNote: sp.backNote,
          };
          return <CardFront key={sp.id} emp={spEmp} scale={0.95} hotel={hotel} themeKey={sp.themeKey} opts={spOpts} />;
        })}
      </div>,
      'portrait'
    );
  };
  const idx  = selectedId ? filtered.findIndex(e => e.id === selectedId) : -1;
  const prev = () => { if (idx > 0)                   setSelectedId(filtered[idx - 1].id); };
  const next = () => { if (idx < filtered.length - 1) setSelectedId(filtered[idx + 1].id); };

  // Keyboard shortcuts: Left/Right arrows navigate employees, F flips side
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft')  { e.preventDefault(); if (idx > 0) setSelectedId(filtered[idx - 1].id); }
      if (e.key === 'ArrowRight') { e.preventDefault(); if (idx < filtered.length - 1) setSelectedId(filtered[idx + 1].id); }
      if (e.key === 'f' || e.key === 'F') { setSide(s => s === 'front' ? 'back' : 'front'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, filtered]);

  const tripleEmps: Employee[] = (() => {
    if (!emp) return [];
    const start = Math.max(0, Math.min(idx - 1, filtered.length - 3));
    return filtered.slice(start, start + 3);
  })();

  const handlePrint = useCallback(() => {
    if (!emp) return;
    setPrinting(true);

    const PRINT_ID = '__idc_print_root__';
    document.getElementById(PRINT_ID)?.remove();
    const container = document.createElement('div');
    container.id = PRINT_ID;
    container.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;pointer-events:none;visibility:hidden;';
    document.body.appendChild(container);

    const styleId = '__idc_print_style__';
    document.getElementById(styleId)?.remove();
    const st = document.createElement('style');
    st.id = styleId;
    // Print both sides side-by-side on A4 (margin: 0 hides browser date/URL headers)
    st.textContent = `
      @media print {
        @page { size: A4 portrait; margin: 0; }
        body > *:not(#${PRINT_ID}) { display: none !important; }
        #${PRINT_ID} {
          visibility: visible !important;
          position: fixed !important;
          inset: 0 !important;
          width: 210mm !important;
          height: 297mm !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          background: #ffffff !important;
        }
        #${PRINT_ID} .card-sheet {
          display: flex !important;
          gap: 12mm !important;
          align-items: center !important;
          justify-content: center !important;
        }
        #${PRINT_ID} .card-slot {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          gap: 3mm !important;
        }
        #${PRINT_ID} .card-label {
          font-size: 9pt !important;
          font-weight: 700 !important;
          letter-spacing: 2px !important;
          color: #64748b !important;
          text-transform: uppercase !important;
        }
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
      }
    `;
    document.head.appendChild(st);

    const root = createRoot(container);
    root.render(
      <div className="card-sheet">
        <div className="card-slot">
          <div className="card-label">Front · CR80 (54 × 85.6 mm)</div>
          <CardFront emp={emp} scale={1.35} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
        </div>
        <div className="card-slot">
          <div className="card-label">Back · CR80 (54 × 85.6 mm)</div>
          <CardBack emp={emp} scale={1.35} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
        </div>
      </div>
    );

    // QR is now inline SVG (no network) — 200ms is enough for React to render
    setTimeout(() => {
      container.style.visibility = 'visible';
      window.print();
      setTimeout(() => {
        root.unmount();
        container.remove();
        st.remove();
        setPrinting(false);
      }, 300);
    }, 200);
  }, [emp, hotel, themeKey, activeOpts]);

  const handlePrint3 = useCallback(() => {
    if (!tripleEmps.length) return;
    setPrinting(true);

    const PRINT_ID = '__idc_print3_root__';
    document.getElementById(PRINT_ID)?.remove();
    const container = document.createElement('div');
    container.id = PRINT_ID;
    container.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;pointer-events:none;visibility:hidden;';
    document.body.appendChild(container);

    const styleId = '__idc_print3_style__';
    document.getElementById(styleId)?.remove();
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `@media print{@page{size:A4 portrait;margin:10mm}body>*:not(#${PRINT_ID}){display:none!important}#${PRINT_ID}{visibility:visible!important;position:fixed!important;top:0!important;left:0!important;width:100vw!important;height:100vh!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:14px!important;background:white!important;padding:20px!important;box-sizing:border-box!important}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}}`;
    document.head.appendChild(st);

    const root = createRoot(container);
    root.render(
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        {/* 3 fronts */}
        <div style={{ display: 'flex', gap: 14 }}>
          {tripleEmps.map(e => <CardFront key={`f-${e.id}`} emp={e} scale={1} hotel={hotel} themeKey={themeKey} opts={activeOpts} />)}
        </div>
        {/* 3 backs */}
        <div style={{ display: 'flex', gap: 14 }}>
          {tripleEmps.map(e => <CardBack key={`b-${e.id}`} emp={e} scale={1} hotel={hotel} themeKey={themeKey} opts={activeOpts} />)}
        </div>
      </div>
    );

    setTimeout(() => {
      container.style.visibility = 'visible';
      window.print();
      setTimeout(() => {
        root.unmount();
        container.remove();
        st.remove();
        setPrinting(false);
      }, 300);
    }, 200);
  }, [tripleEmps, hotel, themeKey, activeOpts]);

  // Print BOTH sides — front on page 1, back on page 2
  const handlePrintBoth = useCallback(() => {
    if (!emp) return;
    setPrinting(true);

    const PRINT_ID = '__idc_print_both__';
    document.getElementById(PRINT_ID)?.remove();
    const container = document.createElement('div');
    container.id = PRINT_ID;
    container.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;pointer-events:none;visibility:hidden;';
    document.body.appendChild(container);

    const styleId = '__idc_print_both_style__';
    document.getElementById(styleId)?.remove();
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `@media print{@page{size:A4 portrait;margin:0}body>*:not(#${PRINT_ID}){display:none!important}#${PRINT_ID}{visibility:visible!important;position:fixed!important;inset:0!important;width:210mm!important;height:297mm!important;display:flex!important;align-items:center!important;justify-content:center!important;background:#fff!important}#${PRINT_ID} .idc-sheet{display:flex!important;gap:12mm!important;align-items:center!important;justify-content:center!important}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}}`;
    document.head.appendChild(st);

    const root = createRoot(container);
    root.render(
      <div className="idc-sheet">
        <CardFront emp={emp} scale={1.35} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
        <CardBack  emp={emp} scale={1.35} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
      </div>
    );

    setTimeout(() => {
      container.style.visibility = 'visible';
      window.print();
      setTimeout(() => {
        root.unmount();
        container.remove();
        st.remove();
        setPrinting(false);
      }, 300);
    }, 200);
  }, [emp, hotel, themeKey, activeOpts]);

  const handleSave = useCallback(() => {
    if (view === 'triple') handlePrint3();
    else if (view === 'both') handlePrintBoth();
    else handlePrint();
    setSaved(true); setTimeout(() => setSaved(false), 3000);
  }, [handlePrint, handlePrint3, handlePrintBoth, view]);

  // ── Export dropdown state ────────────────────────────────────────────────
  const [exportOpen, setExportOpen] = useState(false);

  // ── JPEG Export — CR80 card at 300 DPI (638×1011 px) ──────────────────
  // ── JPEG Export — uses browser print → canvas approach ─────────────────
  // Strategy: render card in a visible print container, use window.print()
  // for PDF export. For JPEG: render in a visible iframe and use canvas.
  const cardFrontRef = useRef<HTMLDivElement>(null);
  const cardBackRef  = useRef<HTMLDivElement>(null);

  const handlePrintAllEmployees = useCallback(() => {
    if (filtered.length === 0) return;
    setPrinting(true);
    const PRINT_ID = '__idc_print_all__';
    document.getElementById(PRINT_ID)?.remove();
    const container = document.createElement('div');
    container.id = PRINT_ID;
    container.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;pointer-events:none;visibility:hidden;';
    document.body.appendChild(container);

    const styleId = '__idc_print_all_style__';
    document.getElementById(styleId)?.remove();
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `@media print{@page{size:A4 portrait;margin:8mm}body>*:not(#${PRINT_ID}){display:none!important}#${PRINT_ID}{visibility:visible!important;position:static!important;width:100%!important}#${PRINT_ID} .emp-row{display:flex!important;gap:10mm!important;align-items:center!important;justify-content:center!important;padding:6mm 0!important;border-bottom:1px dashed #cbd5e1!important;page-break-inside:avoid!important;break-inside:avoid!important}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}}`;
    document.head.appendChild(st);

    const root = createRoot(container);
    root.render(
      <div>
        {filtered.map(e => (
          <div key={e.id} className="emp-row">
            <CardFront emp={e} scale={1.15} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
            <CardBack  emp={e} scale={1.15} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
          </div>
        ))}
      </div>
    );

    setTimeout(() => {
      container.style.visibility = 'visible';
      window.print();
      setTimeout(() => {
        root.unmount();
        container.remove();
        st.remove();
        setPrinting(false);
      }, 300);
    }, 350);
  }, [filtered, hotel, themeKey, activeOpts]);

  const handleExportImage = useCallback(async (
    target: 'front' | 'back' | 'both' | 'combined',
    format: 'jpeg' | 'png' = 'jpeg',
  ) => {
    if (!emp) return;
    setExportOpen(false);
    setSaved(false);

    // Render DOM at 300 DPI (638×1011 CSS px) so fonts are 14–36px (no subpixel shift),
    // then capture at 2× for crisp 600 DPI (1276 × 2022 px) CR80 output.
    const REN_W = 638;
    const REN_H = 1011;
    const REN_SCALE = REN_W / CW;
    const OUT_W = 1276;
    const OUT_H = 2022;
    const mime  = format === 'png' ? 'image/png' : 'image/jpeg';
    const ext   = format === 'png' ? 'png' : 'jpg';

    const renderToCanvas = async (Component: typeof CardFront | typeof CardBack): Promise<HTMLCanvasElement | null> => {
      let h2c: typeof import('html2canvas').default;
      try {
        h2c = (await import('html2canvas')).default;
      } catch {
        console.warn('[HRIdCard] html2canvas not available, falling back to print dialog');
        handlePrintBoth();
        return null;
      }

      // Render into a fixed container pushed off-viewport to the left
      const wrapper = document.createElement('div');
      wrapper.style.cssText =
        `position:fixed;` +
        `left:-${REN_W + 100}px;top:0;` +
        `width:${REN_W}px;height:${REN_H}px;` +
        `overflow:hidden;background:#ffffff;` +
        `z-index:99998;pointer-events:none;`;
      document.body.appendChild(wrapper);

      const reactRoot = createRoot(wrapper);
      reactRoot.render(<Component emp={emp} scale={REN_SCALE} hotel={hotel} themeKey={themeKey} opts={activeOpts} />);

      // Wait for React render + fonts + images
      await new Promise(r => setTimeout(r, 1200));

      try {
        wrapper.style.left = '0px';
        wrapper.style.top  = '0px';
        await new Promise(r => requestAnimationFrame(r));
        await new Promise(r => requestAnimationFrame(r));

        const canvas = await h2c(wrapper, {
          scale:           2,
          useCORS:         true,
          allowTaint:      false,
          backgroundColor: '#ffffff',
          logging:         false,
          imageTimeout:    15000,
          width:           REN_W,
          height:          REN_H,
          windowWidth:     REN_W,
          windowHeight:    REN_H,
          x:               0,
          y:               0,
          foreignObjectRendering: false,
        });

        wrapper.style.left = `-${REN_W + 100}px`;
        if (canvas.width === 0 || canvas.height === 0) throw new Error('Empty canvas captured');

        const out = document.createElement('canvas');
        out.width  = OUT_W;
        out.height = OUT_H;
        const ctx = out.getContext('2d')!;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(canvas, 0, 0, OUT_W, OUT_H);
        return out;
      } finally {
        reactRoot.unmount();
        try { document.body.removeChild(wrapper); } catch {}
      }
    };

    const downloadCanvas = async (canvas: HTMLCanvasElement, suffix: string) => {
      const a = document.createElement('a');
      a.href     = canvas.toDataURL(mime, 0.98);
      a.download = `${emp.employeeId}_${suffix}_600dpi.${ext}`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { try { document.body.removeChild(a); } catch {} }, 800);
      await new Promise(r => setTimeout(r, 350));
    };

    try {
      setPrinting(true);
      if (target === 'combined') {
        const fCanvas = await renderToCanvas(CardFront);
        const bCanvas = await renderToCanvas(CardBack);
        if (fCanvas && bCanvas) {
          const gap = 60;
          const sheet = document.createElement('canvas');
          sheet.width  = OUT_W * 2 + gap;
          sheet.height = OUT_H;
          const sctx = sheet.getContext('2d')!;
          sctx.fillStyle = '#ffffff';
          sctx.fillRect(0, 0, sheet.width, sheet.height);
          sctx.drawImage(fCanvas, 0, 0);
          sctx.drawImage(bCanvas, OUT_W + gap, 0);
          await downloadCanvas(sheet, 'front_back_sheet');
        }
      } else {
        if (target === 'front' || target === 'both') {
          const c = await renderToCanvas(CardFront);
          if (c) await downloadCanvas(c, 'front');
        }
        if (target === 'back' || target === 'both') {
          const c = await renderToCanvas(CardBack);
          if (c) await downloadCanvas(c, 'back');
        }
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('[HRIdCard] Image export failed:', err);
      alert('Image export failed. Opening print dialog instead — use "Save as PDF" to save the card.');
      handlePrintBoth();
    } finally {
      setPrinting(false);
    }
  }, [emp, hotel, themeKey, activeOpts, handlePrintBoth]);

  const SCALE  = 2.05;
  const SCALE3 = 0.96;

  return (
    <div className="flex flex-col min-h-full bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">

      {/* Loading / Error banner */}
      {loadingDb && dbEmployees.length === 0 && (
        <div className="shrink-0 flex items-center gap-3 px-6 py-2.5 bg-accent/5 border-b border-accent/20 text-sm text-slate-500">
          <FaSpinner className="animate-spin text-accent text-xs" />
          <span className="font-tertiary uppercase tracking-[2px] text-[11px]">Loading employees from database…</span>
        </div>
      )}
      {dbError && (
        <div className="shrink-0 flex items-center gap-3 px-6 py-2.5 bg-red-50 border-b border-red-200 text-sm text-red-600">
          <FaExclamationTriangle className="text-xs shrink-0" />
          <span className="flex-1 text-[11px]">{dbError}</span>
          <button onClick={loadFromDb}
            className="flex items-center gap-1.5 text-[11px] font-tertiary uppercase tracking-[1.5px] text-red-500 hover:text-red-700 transition-colors">
            <FaSync className="text-[9px]" /> Retry
          </button>
        </div>
      )}

      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/admin/hr-employees')}
            className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-all">
            <FaArrowLeft className="text-xs" />
          </button>
          <button onClick={loadFromDb} disabled={loadingDb}
            title="Refresh from database"
            className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:text-accent hover:border-accent transition-all disabled:opacity-40">
            <FaSync className={`text-xs ${loadingDb ? 'animate-spin' : ''}`} />
          </button>
          <div>
            <p className="font-tertiary uppercase tracking-[3px] text-accent text-[9px] leading-none mb-0.5">HR Module</p>
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-primary text-xl text-slate-900">Employee ID Cards</h1>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                CR80 · 54 × 85.6 mm
                {dbEmployees.length > 0 && (
                  <span className="ml-1.5 text-emerald-500">· {dbEmployees.length}</span>
                )}
              </span>
            </div>
          </div>
        </div>
        {emp && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Theme Switcher & Card Options */}
            <div className="flex items-center gap-0.5 bg-slate-100 rounded-xl p-1">
                  {(Object.keys(CARD_THEMES) as CardThemeKey[]).map(k => (
                    <button key={k} onClick={() => setThemeKey(k)} title={CARD_THEMES[k].label}
                      className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all ${
                        themeKey === k ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'
                      }`}>
                      <span className="w-3 h-3 rounded-full shrink-0 border border-black/10" style={{ background: CARD_THEMES[k].swatch }} />
                    </button>
                  ))}
                </div>

                {/* Card Options Popover */}
                <div className="relative">
                  <button onClick={() => setOptsOpen(o => !o)}
                    className={`flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1.5px] border px-3 py-2 rounded-xl transition-all ${
                      optsOpen ? 'border-accent text-accent bg-accent/5' : 'border-slate-200 text-slate-600 hover:border-accent hover:text-accent'
                    }`}>
                    <FaSlidersH className="text-xs" />
                    Options
                  </button>
                  {optsOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setOptsOpen(false)} />
                  <div className="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-40 p-3.5 space-y-3">
                    <div>
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400 mb-1.5">Badge Label</p>
                      <div className="flex flex-wrap gap-1">
                        {(['Employee', 'Staff', 'Management', 'Security', 'VIP', 'Guest', 'Visitor', 'Contractor', 'Event', 'Coupon', 'Voucher', 'Spa', 'Delegate'] as const).map(lbl => (
                          <button key={lbl} onClick={() => setCardOpts(o => ({ ...o, badgeLabel: lbl }))}
                            className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-all ${
                              cardOpts.badgeLabel === lbl ? 'bg-accent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}>
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400 mb-1.5">Background Pattern</p>
                      <div className="grid grid-cols-3 gap-1">
                        {(['mesh', 'waves', 'diamonds', 'guilloche', 'minimal'] as const).map(pat => (
                          <button key={pat} onClick={() => setCardOpts(o => ({ ...o, pattern: pat }))}
                            className={`px-2 py-1 rounded-md text-[10px] font-semibold capitalize transition-all ${
                              cardOpts.pattern === pat ? 'bg-accent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}>
                            {pat}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400 mb-1.5">Photo Frame</p>
                      <div className="grid grid-cols-2 gap-1">
                        <div>
                <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">
                  Value / Offer / Access Badge
                </label>
                <input
                  value={customData.valueBadge}
                  onChange={e => setCustomData(d => ({ ...d, valueBadge: e.target.value }))}
                  placeholder="e.g. 20% OFF, $50 CREDIT, FREE ENTRY"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-accent bg-white mb-1.5"
                />
                <div className="flex flex-wrap gap-1">
                  {['20% OFF', '$50 CREDIT', 'FREE ENTRY', 'VIP ACCESS'].map(v => (
                    <button key={v} type="button" onClick={() => setCustomData(d => ({ ...d, valueBadge: v }))}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border transition-colors ${
                        customData.valueBadge === v ? 'bg-accent text-white border-accent' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-accent/50'
                      }`}>
                      {v}
                    </button>
                  ))}
                  {customData.valueBadge && (
                    <button type="button" onClick={() => setCustomData(d => ({ ...d, valueBadge: '' }))}
                      className="px-1.5 py-0.5 rounded text-[9px] text-red-500 hover:bg-red-50">
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {(['circle', 'rounded'] as const).map(sh => (
                          <button key={sh} onClick={() => setCardOpts(o => ({ ...o, photoShape: sh }))}
                            className={`px-2 py-1 rounded-md text-[10px] font-semibold capitalize transition-all ${
                              cardOpts.photoShape === sh ? 'bg-accent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}>
                            {sh}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400 mb-1.5">Footer Validity</p>
                      <select value={cardOpts.validityText}
                        onChange={e => setCardOpts(o => ({ ...o, validityText: e.target.value as CardOptions['validityText'] }))}
                        className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 text-slate-700 focus:outline-none focus:border-accent">
                        <option value="Valid while employed">Valid while employed</option>
                        <option value="2026 – 2027">2026 – 2027</option>
                        <option value="Authorized Staff">Authorized Staff</option>
                        <option value="Temporary Pass">Temporary Pass</option>
                        <option value="VIP Access">VIP Access</option>
                        <option value="Valid During Stay">Valid During Stay</option>
                        <option value="Day Pass">Day Pass</option>
                        <option value="Event Entry Only">Event Entry Only</option>
                        <option value="Valid for 1 Use">Valid for 1 Use</option>
                        <option value="Complimentary Pass">Complimentary Pass</option>
                      </select>
                    </div>
                    <div>
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400 mb-1.5">Card Fields</p>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                        {([
                          ['showQr', 'QR Code'],
                          ['showPhone', 'Phone'],
                          ['showEmail', 'Email'],
                          ['showDob', 'DOB'],
                          ['showHole', 'Slot Hole'],
                        ] as const).map(([key, label]) => (
                          <label key={key} className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input type="checkbox" checked={cardOpts[key]}
                              onChange={e => setCardOpts(o => ({ ...o, [key]: e.target.checked }))}
                              className="accent-accent rounded" />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="pt-1 border-t border-slate-100 flex justify-end">
                      <button onClick={() => { setCardOpts(DEFAULT_CARD_OPTIONS); setThemeKey('navy'); }}
                        className="text-[10px] font-semibold text-slate-400 hover:text-accent transition-colors">
                        Reset to Defaults
                      </button>
                    </div>
                  </div>
                </>
              )}
                </div>
            {/* View toggle — 1× / Both sides / 3× */}
            <div className="flex items-center gap-0.5 bg-slate-100 rounded-xl p-1">
              {(['single','both','triple'] as const).map(v => (
                <button key={v} onClick={() => setView(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-tertiary uppercase tracking-[1px] transition-all ${view === v ? 'bg-white text-accent shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>
                  {v === 'single' ? '1×' : v === 'both' ? '2 sides' : '3×'}
                </button>
              ))}
            </div>

            {/* Flip front/back (single view only) */}
            {view === 'single' && (
              <button onClick={() => setSide(s => s === 'front' ? 'back' : 'front')}
                className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] border border-slate-200 px-4 py-2.5 rounded-xl text-slate-500 hover:border-accent hover:text-accent transition-all">
                <FaLayerGroup className="text-xs" />
                {side === 'front' ? 'View Back' : 'View Front'}
              </button>
            )}

            {/* Print Both Sides — always visible */}
            <button onClick={handlePrintBoth} disabled={printing}
              className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] border border-accent/40 px-4 py-2.5 rounded-xl text-accent hover:bg-accent/5 transition-all disabled:opacity-50">
              {printing ? <FaSpinner className="text-xs animate-spin" /> : <FaPrint className="text-xs" />}
              Print Both
            </button>

            {/* Export dropdown */}
            <div className="relative">
              <button
                onClick={() => setExportOpen(o => !o)}
                disabled={printing}
                className={`flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] px-5 py-2.5 rounded-xl transition-all text-white shadow-sm disabled:opacity-50 ${saved ? 'bg-emerald-500' : 'bg-accent hover:bg-accent/90'}`}>
                {printing
                  ? <FaSpinner className="text-xs animate-spin" />
                  : saved
                    ? <FaCheckCircle className="text-xs" />
                    : <FaDownload className="text-xs" />}
                {saved ? 'Done!' : 'Export'}
                {!saved && !printing && <FaChevronDown className="text-[9px] ml-0.5" />}
              </button>

              {exportOpen && !saved && !printing && (
                <>
                  {/* Click-away overlay */}
                  <div className="fixed inset-0 z-30" onClick={() => setExportOpen(false)} />
                  <div className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden py-1">

                    {/* ── Print section ── */}
                    <div className="px-3 py-1.5">
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400">Print</p>
                    </div>
                    <button onClick={() => { setExportOpen(false); handlePrint(); }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaIdCard className="text-slate-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">Print Current Card</p>
                        <p className="text-[10px] text-slate-400">Front + Back CR80 sheet</p>
                      </div>
                    </button>
                    <button onClick={() => { setExportOpen(false); handlePrintBoth(); }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaLayerGroup className="text-accent text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-accent">Print Both Sides (A4)</p>
                        <p className="text-[10px] text-slate-400">Front + Back side-by-side</p>
                      </div>
                    </button>
                    <button onClick={() => { setExportOpen(false); handlePrintAllEmployees(); }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaPrint className="text-slate-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">Print All Employees ({filtered.length})</p>
                        <p className="text-[10px] text-slate-400">Batch A4 sheet (Front + Back)</p>
                      </div>
                    </button>
                    {view === 'triple' && (
                      <button onClick={() => { setExportOpen(false); handlePrint3(); }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                        <FaPrint className="text-slate-400 text-sm shrink-0" />
                        <div>
                          <p className="text-xs font-medium">Print × 3</p>
                          <p className="text-[10px] text-slate-400">3 cards on A4</p>
                        </div>
                      </button>
                    )}

                    {/* ── Download section ── */}
                    <div className="border-t border-slate-100 mt-1 px-3 py-1.5">
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400">Download (600 DPI · CR80 · 1276×2022)</p>
                    </div>
                    <button onClick={() => { setExportOpen(false); handleSave(); }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFilePdf className="text-red-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">Download PDF</p>
                        <p className="text-[10px] text-slate-400">Side-by-side · printable</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('combined', 'png')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-blue-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">PNG — Combined Sheet</p>
                        <p className="text-[10px] text-slate-400">Front + Back in 1 lossless file</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('combined', 'jpeg')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-indigo-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">JPEG — Combined Sheet</p>
                        <p className="text-[10px] text-slate-400">Front + Back in 1 file · 600 DPI</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('front', 'png')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-sky-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">PNG — Front Only</p>
                        <p className="text-[10px] text-slate-400">1276×2022 px · 600 DPI</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('back', 'png')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-sky-400 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">PNG — Back Only</p>
                        <p className="text-[10px] text-slate-400">1276×2022 px · 600 DPI</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('both', 'png')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-teal-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">PNG — Both Sides (2 files)</p>
                        <p className="text-[10px] text-slate-400">Lossless Front + Back · 1276×2022</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('front', 'jpeg')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-orange-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">JPEG — Front Only</p>
                        <p className="text-[10px] text-slate-400">1276×2022 px · 600 DPI</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('back', 'jpeg')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-orange-400 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">JPEG — Back Only</p>
                        <p className="text-[10px] text-slate-400">1276×2022 px · 600 DPI</p>
                      </div>
                    </button>
                    <button onClick={() => handleExportImage('both', 'jpeg')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaFileImage className="text-emerald-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">JPEG — Both Sides (2 files)</p>
                        <p className="text-[10px] text-slate-400">Two files: front + back · 600 DPI</p>
                      </div>
                    </button>

                    {/* ── Data & Vector section ── */}
                    <div className="border-t border-slate-100 mt-1 px-3 py-1.5">
                      <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-slate-400">Data &amp; Vector</p>
                    </div>
                    <button onClick={handleExportQrSvg}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaDownload className="text-purple-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">SVG — QR Code Vector</p>
                        <p className="text-[10px] text-slate-400">Scalable QR graphic</p>
                      </div>
                    </button>
                    <button onClick={handleExportCsv}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaDownload className="text-emerald-600 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">CSV — Export List</p>
                        <p className="text-[10px] text-slate-400">Spreadsheet of cards/employees</p>
                      </div>
                    </button>
                    <button onClick={handleExportJson}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left">
                      <FaDownload className="text-slate-500 text-sm shrink-0" />
                      <div>
                        <p className="text-xs font-medium">JSON — Card Data Backup</p>
                        <p className="text-[10px] text-slate-400">Save card &amp; passes data</p>
                      </div>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* Employee list / Custom Card Maker */}
        <div className="shrink-0 flex flex-col bg-white border-r border-slate-100 overflow-hidden" style={{ width: 270 }}>
          {/* Mode Tabs */}
          <div className="p-2 border-b border-slate-100 bg-slate-50 grid grid-cols-2 gap-1">
            <button onClick={() => setSidebarMode('employees')}
              className={`py-1.5 rounded-lg text-[10px] font-tertiary uppercase tracking-[1.2px] font-semibold transition-all ${
                sidebarMode === 'employees' ? 'bg-white text-accent shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}>
              Employees ({active.length})
            </button>
            <button onClick={() => setSidebarMode('custom')}
              className={`py-1.5 rounded-lg text-[10px] font-tertiary uppercase tracking-[1.2px] font-semibold transition-all ${
                sidebarMode === 'custom' ? 'bg-white text-accent shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}>
              ✦ Custom / VIP
            </button>
          </div>

          {sidebarMode === 'custom' ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div>
                <p className="text-[9px] font-tertiary uppercase tracking-[1.8px] text-slate-400 mb-1.5">Quick Pass Preset</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {([
                    ['vip', 'VIP Guest'],
                    ['guest', 'Hotel Guest'],
                    ['visitor', 'Normal / Visitor'],
                    ['contractor', 'Contractor'],
                    ['event', 'Event Entry'],
                    ['coupon', 'Coupon / Voucher'],
                    ['spa', 'Spa & Pool'],
                    ['conference', 'Conference'],
                  ] as const).map(([key, label]) => (
                    <button key={key} onClick={() => applyCustomPreset(key)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        customData.preset === key
                          ? 'bg-accent text-white border-accent shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-accent/50'
                      }`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">Photo</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 text-center py-1.5 px-2 rounded-lg border border-dashed border-slate-300 text-[11px] text-slate-600 hover:border-accent hover:text-accent cursor-pointer transition-colors bg-slate-50">
                    Upload Photo
                    <input type="file" accept="image/*" className="hidden" onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => setCustomData(d => ({ ...d, photo: String(reader.result || '') }));
                      reader.readAsDataURL(file);
                    }} />
                  </label>
                  {customData.photo && (
                    <button onClick={() => setCustomData(d => ({ ...d, photo: '' }))}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-[10px] text-red-500 hover:bg-red-50">
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">
                  Value / Offer / Access Badge
                </label>
                <input
                  value={customData.valueBadge}
                  onChange={e => setCustomData(d => ({ ...d, valueBadge: e.target.value }))}
                  placeholder="e.g. 20% OFF, $50 CREDIT, FREE ENTRY"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-accent bg-white mb-1.5"
                />
                <div className="flex flex-wrap gap-1">
                  {['20% OFF', '$50 CREDIT', 'FREE ENTRY', 'VIP ACCESS'].map(v => (
                    <button key={v} type="button" onClick={() => setCustomData(d => ({ ...d, valueBadge: v }))}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border transition-colors ${
                        customData.valueBadge === v ? 'bg-accent text-white border-accent' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-accent/50'
                      }`}>
                      {v}
                    </button>
                  ))}
                  {customData.valueBadge && (
                    <button type="button" onClick={() => setCustomData(d => ({ ...d, valueBadge: '' }))}
                      className="px-1.5 py-0.5 rounded text-[9px] text-red-500 hover:bg-red-50">
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {([
                ['name',        'Full Name / Event',  'e.g. Daniel Mekonnen'],
                ['employeeId',  'Card / Coupon Code', 'e.g. CPN-2026-01'],
                ['position',    'Title / Offer / Room','e.g. 20% Off Dining'],
                ['department',  'Access Zone / Venue','e.g. Grand Ballroom'],
                ['phone',       'Phone',              '+251 ...'],
                ['email',       'Email',              'guest@bloomaddishotel.com'],
                ['hireDate',    'Event / Valid Date', '2026-12-28'],
                ['nationality', 'Nationality / Org',  'Ethiopian'],
              ] as const).map(([field, label, ph]) => (
                <div key={field}>
                  <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">{label}</label>
                  <div className="flex gap-1">
                    <input
                      value={customData[field]}
                      onChange={e => setCustomData(d => ({ ...d, [field]: e.target.value }))}
                      placeholder={ph}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-accent bg-white"
                    />
                    {field === 'employeeId' && (
                      <button type="button" title="Generate New Code"
                        onClick={() => {
                          const prefix = customData.preset === 'coupon' ? 'CPN' : customData.preset === 'event' ? 'EVT' : customData.preset === 'vip' ? 'VIP' : 'PASS';
                          setCustomData(d => ({ ...d, employeeId: `${prefix}-${String(Math.floor(1000 + Math.random() * 9000))}` }));
                        }}
                        className="px-2 py-1 text-[10px] font-semibold border border-slate-200 rounded-lg bg-slate-50 text-slate-600 hover:border-accent hover:text-accent">
                        ↻
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="pt-1 border-t border-slate-100">
                <button type="button" onClick={() => setAdvOpen(o => !o)}
                  className="w-full flex items-center justify-between text-[10px] font-tertiary uppercase tracking-[1.5px] text-slate-500 hover:text-accent py-1">
                  <span>⚙ Advanced Options</span>
                  <span>{advOpen ? '▲' : '▼'}</span>
                </button>
                {advOpen && (
                  <div className="space-y-2.5 pt-2">
                    <div>
                      <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">Custom QR URL / Text</label>
                      <input
                        value={customData.customQr}
                        onChange={e => setCustomData(d => ({ ...d, customQr: e.target.value }))}
                        placeholder="Leave empty for Name + ID + Value"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-accent bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">Back Terms / Note</label>
                      <textarea rows={2}
                        value={customData.backNote}
                        onChange={e => setCustomData(d => ({ ...d, backNote: e.target.value }))}
                        placeholder="e.g. Redeemable once at Bloom Addis Restaurant & Spa."
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-accent bg-white resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">Batch Print Copies</label>
                      <div className="grid grid-cols-4 gap-1 mb-1.5">
                        {([3, 6, 9, 12] as const).map(n => (
                          <button key={n} type="button" onClick={() => setBatchCount(n)}
                            className={`py-1 rounded text-[10px] font-semibold border ${
                              batchCount === n ? 'bg-accent text-white border-accent' : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}>
                            {n}×
                          </button>
                        ))}
                      </div>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                        <input type="checkbox" checked={batchBoth} onChange={e => setBatchBoth(e.target.checked)}
                          className="accent-accent rounded" />
                        <span>Include Back Sides (2nd page)</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-1.5">
                <button type="button" onClick={handleSaveCustomPass}
                  className="py-1.5 px-2 rounded-lg bg-slate-900 text-white text-[10px] font-semibold hover:bg-slate-800 transition-colors">
                  Save
                </button>
                <button type="button" onClick={handleBatchPrintCustom}
                  className="py-1.5 px-2 rounded-lg bg-accent text-white text-[10px] font-semibold hover:bg-accent/90 transition-colors">
                  Print {batchCount}×
                </button>
                <button type="button"
                  onClick={() => setCustomData({
                    preset: customData.preset, name: '', employeeId: '', position: '',
                    department: '', phone: '', email: '', dob: '', hireDate: '',
                    nationality: '', photo: '', valueBadge: '', customQr: '', backNote: '',
                  })}
                  className="py-1.5 px-2 rounded-lg border border-slate-200 text-slate-600 text-[10px] font-semibold hover:border-red-300 hover:text-red-500 transition-colors">
                  Clear
                </button>
              </div>

              {savedPasses.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400">
                      Saved Passes ({savedPasses.length})
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={handlePrintSavedPasses}
                        className="text-[9px] font-semibold text-emerald-600 hover:underline">
                        Print All
                      </button>
                      <button type="button" onClick={handleExportJson}
                        className="text-[9px] font-semibold text-accent hover:underline">
                        Export
                      </button>
                      <label className="text-[9px] font-semibold text-slate-500 hover:text-accent cursor-pointer">
                        Import
                        <input type="file" accept=".json" className="hidden" onChange={e => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () => {
                            try {
                              const parsed = JSON.parse(String(r.result || '{}'));
                              if (Array.isArray(parsed.savedPasses)) setSavedPasses(parsed.savedPasses);
                            } catch {}
                          };
                          r.readAsText(f);
                        }} />
                      </label>
                    </div>
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {savedPasses.map(sp => (
                      <div key={sp.id} className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[10px]">
                        <button type="button"
                          onClick={() => {
                            setCustomData({
                              preset: sp.preset, name: sp.name, employeeId: sp.employeeId,
                              position: sp.position, department: sp.department, phone: sp.phone,
                              email: sp.email, dob: sp.dob, hireDate: sp.hireDate,
                              nationality: sp.nationality, photo: sp.photo,
                              valueBadge: sp.valueBadge ?? '', customQr: sp.customQr ?? '', backNote: sp.backNote ?? '',
                            });
                            setThemeKey(sp.themeKey);
                            setCardOpts(o => ({ ...o, badgeLabel: sp.badgeLabel, validityText: sp.validityText }));
                          }}
                          className="flex-1 text-left truncate hover:text-accent font-medium text-slate-700">
                          {sp.name} · <span className="text-slate-400 font-mono">{sp.employeeId}</span>
                        </button>
                        <button type="button"
                          onClick={() => setSavedPasses(prev => prev.filter(x => x.id !== sp.id))}
                          className="text-slate-400 hover:text-red-500 px-1">
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="p-3 border-b border-slate-100 bg-slate-50 space-y-2">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-xs" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Search name or ID…"
                    className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-accent bg-white placeholder-slate-300" />
                </div>
                {departments.length > 0 && (
                  <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[11px] border border-slate-200 rounded-lg bg-white text-slate-600 focus:outline-none focus:border-accent">
                    <option value="all">All Departments ({active.length})</option>
                    {departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
                {filtered.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-300">
                    {loadingDb
                      ? <><FaSpinner className="text-3xl animate-spin text-accent" /><span className="text-xs text-slate-400">Loading…</span></>
                      : dbError
                        ? <><FaExclamationTriangle className="text-4xl text-red-300" /><span className="text-xs text-red-400">Load failed</span><button onClick={loadFromDb} className="text-[10px] text-accent underline">Retry</button></>
                        : <><FaUser className="text-4xl" /><span className="text-xs">No employees</span></>
                    }
                  </div>
                )}
                {filtered.map(e => (
                  <button key={e.id}
                    onClick={() => { setSelectedId(e.id); setSide('front'); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all border-l-2 hover:bg-slate-50 ${selectedId === e.id ? 'bg-accent/5 border-l-accent' : 'border-l-transparent'}`}>
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 border-2 border-white shadow-sm">
                      {e.photo
                        ? <img src={e.photo} alt={e.name} className="w-full h-full object-cover" />
                        : <span className="text-accent font-bold text-sm">{(e.name||'?').charAt(0).toUpperCase()}</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-700 truncate">{e.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{e.positionTitle || e.role}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Dot status={e.status} />
                        <span className="text-[9px] font-tertiary uppercase tracking-[0.5px] text-slate-400">{e.employeeId}</span>
                      </div>
                    </div>
                    {selectedId === e.id && <div className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
                  </button>
                ))}
              </div>
              <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[1px]">
                  {filtered.length} employee{filtered.length !== 1 ? 's' : ''}
                  {loadingDb && <FaSpinner className="inline ml-1.5 animate-spin text-accent text-[8px]" />}
                </span>
                <div className="flex items-center gap-2">
                  {dbEmployees.length > 0 && (
                    <span className="text-[9px] text-emerald-500 font-tertiary uppercase tracking-[0.5px]">● DB</span>
                  )}
                  {idx >= 0 && <span className="text-[10px] text-accent font-tertiary uppercase tracking-[1px]">{idx+1} / {filtered.length}</span>}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Preview area */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-auto gap-5 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px] bg-slate-50/70">

          {/* Empty state */}
          {!emp && (
            <div className="flex flex-col items-center gap-5 text-center max-w-sm px-6 py-10 rounded-2xl bg-white border border-slate-100 shadow-sm">
              <div className="w-20 h-20 rounded-2xl bg-accent/8 flex items-center justify-center">
                <FaIdCard className="text-accent/50 text-4xl" />
              </div>
              <div>
                <p className="font-primary text-xl text-slate-700 mb-1">No employee selected</p>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Pick an employee from the list on the left to preview and print their ID card.
                </p>
              </div>
              {filtered.length > 0 && (
                <button
                  onClick={() => setSelectedId(filtered[0].id)}
                  className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] bg-accent text-white px-5 py-2.5 rounded-xl hover:bg-accent/90 transition-all shadow-sm">
                  <FaUser className="text-xs" />
                  Show First Employee
                </button>
              )}
            </div>
          )}

          {/* Single view */}
          {emp && view === 'single' && (
            <>
              <div className="flex items-center gap-4">
                <button onClick={prev} disabled={idx <= 0}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-accent hover:text-accent disabled:opacity-25 transition-all">
                  <FaChevronLeft className="text-xs" />
                </button>
                <span className="text-xs text-slate-400 font-tertiary uppercase tracking-[1.5px]">{idx+1} / {filtered.length}</span>
                <button onClick={next} disabled={idx >= filtered.length-1}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-accent hover:text-accent disabled:opacity-25 transition-all">
                  <FaChevronRight className="text-xs" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[2px]">CR80 · 54×85.6mm</span>
                <span className="text-[10px] bg-accent/10 text-accent px-2.5 py-0.5 rounded-full font-tertiary uppercase tracking-[1px]">{side}</span>
              </div>

              {/* Lanyard + card */}
              <div className="flex flex-col items-center select-none">
                <div className="flex flex-col items-center">
                  <div className="w-4 h-8 rounded-t-full" style={{ background: '#c9a050' }} />
                  <div className="w-5 h-3 rounded-b-sm" style={{ background: '#a0834a', borderTop: '2px solid #d4a843' }} />
                  <div className="w-3 h-3 rounded-full border-2 border-slate-400 bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  </div>
                </div>
                <div ref={printRef} style={{ marginTop: 2 }}>
                  {side === 'front'
                    ? <div ref={cardFrontRef}><CardFront emp={emp} scale={SCALE} hotel={hotel} themeKey={themeKey} opts={activeOpts} /></div>
                    : <div ref={cardBackRef}><CardBack  emp={emp} scale={SCALE} hotel={hotel} themeKey={themeKey} opts={activeOpts} /></div>}
                </div>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                <div>
                <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-slate-400 mb-1">
                  Value / Offer / Access Badge
                </label>
                <input
                  value={customData.valueBadge}
                  onChange={e => setCustomData(d => ({ ...d, valueBadge: e.target.value }))}
                  placeholder="e.g. 20% OFF, $50 CREDIT, FREE ENTRY"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-accent bg-white mb-1.5"
                />
                <div className="flex flex-wrap gap-1">
                  {['20% OFF', '$50 CREDIT', 'FREE ENTRY', 'VIP ACCESS'].map(v => (
                    <button key={v} type="button" onClick={() => setCustomData(d => ({ ...d, valueBadge: v }))}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border transition-colors ${
                        customData.valueBadge === v ? 'bg-accent text-white border-accent' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-accent/50'
                      }`}>
                      {v}
                    </button>
                  ))}
                  {customData.valueBadge && (
                    <button type="button" onClick={() => setCustomData(d => ({ ...d, valueBadge: '' }))}
                      className="px-1.5 py-0.5 rounded text-[9px] text-red-500 hover:bg-red-50">
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {(['front','back'] as const).map(s => (
                  <button key={s} onClick={() => setSide(s)}
                    className={`px-7 py-2 rounded-lg text-xs font-tertiary uppercase tracking-[1.5px] transition-all ${side === s ? 'bg-white text-accent shadow-sm font-semibold' : 'text-slate-400 hover:text-slate-600'}`}>
                    {s === 'front' ? '◀ Front' : 'Back ▶'}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[1.5px]">
                Arrows to navigate · Print or Download PDF
              </p>
            </>
          )}

          {/* Both-sides view */}
          {emp && view === 'both' && (
            <>
              <div className="flex items-center gap-4">
                <button onClick={prev} disabled={idx <= 0}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-accent hover:text-accent disabled:opacity-25 transition-all">
                  <FaChevronLeft className="text-xs" />
                </button>
                <span className="text-xs text-slate-400 font-tertiary uppercase tracking-[1.5px]">{idx+1} / {filtered.length}</span>
                <button onClick={next} disabled={idx >= filtered.length-1}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-accent hover:text-accent disabled:opacity-25 transition-all">
                  <FaChevronRight className="text-xs" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[2px]">Both sides · CR80 54 × 85.6 mm</span>
              </div>

              {/* Front + Back side by side */}
              <div className="flex items-start gap-8 select-none">
                {/* Front */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-8 rounded-t-full" style={{ background: '#c9a050' }} />
                    <div className="w-5 h-3 rounded-b-sm" style={{ background: '#a0834a', borderTop: '2px solid #d4a843' }} />
                    <div className="w-3 h-3 rounded-full border-2 border-slate-400 bg-slate-300 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    </div>
                  </div>
                  <div ref={cardFrontRef}>
                    <CardFront emp={emp} scale={SCALE} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
                  </div>
                  <span className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[2px] mt-1">
                    ◀ Front
                  </span>
                </div>

                {/* Divider */}
                <div className="flex flex-col items-center justify-center self-center gap-2 text-slate-300">
                  <div className="w-px h-16 bg-slate-200" />
                  <span className="text-[9px] font-tertiary uppercase tracking-[1px]">flip</span>
                  <div className="w-px h-16 bg-slate-200" />
                </div>

                {/* Back */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-8 rounded-t-full" style={{ background: '#c9a050' }} />
                    <div className="w-5 h-3 rounded-b-sm" style={{ background: '#a0834a', borderTop: '2px solid #d4a843' }} />
                    <div className="w-3 h-3 rounded-full border-2 border-slate-400 bg-slate-300 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    </div>
                  </div>
                  <div ref={cardBackRef}>
                    <CardBack emp={emp} scale={SCALE} hotel={hotel} themeKey={themeKey} opts={activeOpts} />
                  </div>
                  <span className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[2px] mt-1">
                    Back ▶
                  </span>
                </div>
              </div>

              <button onClick={handlePrintBoth} disabled={printing}
                className={`flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] px-6 py-2.5 rounded-xl transition-all text-white shadow-sm ${printing ? 'bg-accent/60' : 'bg-accent hover:bg-accent/90'}`}>
                {printing ? <FaSpinner className="text-xs animate-spin" /> : <FaPrint className="text-xs" />}
                Print Both Sides
              </button>

              <p className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[1.5px]">
                Arrows to navigate · "Print Both Sides" sends front + back as 2 pages
              </p>
            </>
          )}

          {/* Triple view */}
          {emp && view === 'triple' && (
            <>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[2px]">3 cards — front side</span>
                <span className="text-[10px] bg-accent/10 text-accent px-2.5 py-0.5 rounded-full font-tertiary uppercase tracking-[1px]">{tripleEmps.length} shown</span>
              </div>

              <div ref={print3Ref} style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
                {tripleEmps.map(e => (
                  <div key={e.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                    {/* Mini lanyard */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ width: 9, height: 18, borderRadius: '4px 4px 0 0', background: '#c9a050' }} />
                      <div style={{ width: 11, height: 7, background: '#a0834a', borderTop: '2px solid #d4a843', borderRadius: '0 0 2px 2px' }} />
                      <div style={{ width: 9, height: 9, borderRadius: '50%', border: '2px solid #9ca3af', background: '#d1d5db', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#9ca3af' }} />
                      </div>
                    </div>
                    <div onClick={() => { setSelectedId(e.id); setView('single'); }}
                      style={{ marginTop: 2, cursor: 'pointer',
                        outline: e.id === selectedId ? `2px solid #c9a050` : '2px solid transparent',
                        borderRadius: Math.round(12 * SCALE3),
                        transition: 'outline 0.15s' }}>
                      <CardFront emp={e} scale={SCALE3} hotel={hotel} themeKey={themeKey} opts={cardOpts} />
                    </div>
                    <div style={{ marginTop: 6, textAlign: 'center', maxWidth: Math.round(CW * SCALE3) }}>
                      <div className="text-[10px] font-semibold text-slate-700 truncate">{e.name}</div>
                      <div className="text-[9px] text-slate-400 font-tertiary uppercase tracking-[0.5px]">{e.employeeId}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-4">
                <button onClick={prev} disabled={idx <= 0}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-accent hover:text-accent disabled:opacity-25 transition-all">
                  <FaChevronLeft className="text-xs" />
                </button>
                <span className="text-xs text-slate-400 font-tertiary uppercase tracking-[1.5px]">{idx+1} / {filtered.length}</span>
                <button onClick={next} disabled={idx >= filtered.length-1}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:border-accent hover:text-accent disabled:opacity-25 transition-all">
                  <FaChevronRight className="text-xs" />
                </button>
              </div>
              <p className="text-[10px] text-slate-400 font-tertiary uppercase tracking-[1.5px]">
                Click a card to zoom · Print 3 prints all three
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
