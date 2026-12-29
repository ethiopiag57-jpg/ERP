import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useBooking } from '../../context/BookingContext';
import { useChat } from '../../context/ChatContext';
import { useRoomContext } from '../../context/RoomContext';
import {
  FaSignInAlt, FaSignOutAlt, FaBed, FaWrench,
  FaConciergeBell, FaCheck, FaTimes,
  FaPlus, FaSearch,
  FaComments, FaPaperPlane, FaRobot, FaUserTie, FaCircle,
  FaExclamationTriangle, FaEnvelope, FaTrash, FaTelegram, FaReply,
  FaEye, FaSync, FaClock, FaMoneyBillWave, FaPen, FaEraser,
  FaIdCard, FaDoorOpen, FaKey, FaSpinner, FaDownload, FaPrint,
} from 'react-icons/fa';
import { MdRoomService } from 'react-icons/md';
import * as api from '../../api';
import type { PhysicalRoom } from '../../api';

// ── Types ────────────────────────────────────────────────────────────────────
type MaintenanceStatus = 'open' | 'in-progress' | 'resolved' | 'deferred';
type MaintenancePriority = 'low' | 'medium' | 'high' | 'urgent';
interface MaintenanceTicket {
  id: string; roomId: number | null; roomName: string;
  issue: string; description: string;
  status: MaintenanceStatus; priority: MaintenancePriority;
  reportedBy: string; assignedTo: string;
  createdAt: string; resolvedAt: string | null;
}
type RoomServiceStatus = 'new' | 'preparing' | 'delivered' | 'cancelled';
interface RoomServiceOrder {
  id: string; roomId: number; roomName: string; guestName: string;
  items: string; totalAmount: number;
  status: RoomServiceStatus; notes: string; createdAt: string;
}
type ConciergeStatus = 'pending' | 'in-progress' | 'completed' | 'cancelled';
interface ConciergeRequest {
  id: string; guestName: string; roomName: string;
  type: string; description: string;
  status: ConciergeStatus; assignedTo: string;
  createdAt: string; dueBy: string;
}

// ── Persistence helpers ───────────────────────────────────────────────────────
function loadLocal<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function saveLocal<T>(key: string, value: T) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota exceeded */ }
}

// ── Seed data ─────────────────────────────────────────────────────────────────
const MAINTENANCE_STAFF = ['Dawit M.', 'Yonas T.', 'Solomon B.'];
const CONCIERGE_STAFF   = ['Meron A.', 'Hiwot G.', 'Natnael Y.'];

function genId() { return `${Date.now()}-${Math.random().toString(36).slice(2,6)}`; }
function now()    { return new Date().toLocaleTimeString('en-GB',{ hour:'2-digit',minute:'2-digit' }); }
function today()  { return new Date().toISOString().split('T')[0]; }

const SEED_MT: MaintenanceTicket[] = [
  { id:'mt1', roomId:2, roomName:'Twin Room', issue:'AC not cooling', description:'Guest reports AC unit making noise and not cooling properly.', status:'open', priority:'high', reportedBy:'Front Desk', assignedTo:'Dawit M.', createdAt:today(), resolvedAt:null },
  { id:'mt2', roomId:5, roomName:'Family Suite', issue:'Shower drain blocked', description:'Slow drainage in main bathroom shower.', status:'in-progress', priority:'medium', reportedBy:'Housekeeping', assignedTo:'Yonas T.', createdAt:today(), resolvedAt:null },
  { id:'mt3', roomId:null, roomName:'Lobby', issue:'Elevator door slow', description:'Elevator 2 door takes 8+ seconds to close. Safety concern.', status:'open', priority:'urgent', reportedBy:'Security', assignedTo:'Solomon B.', createdAt:today(), resolvedAt:null },
  { id:'mt4', roomId:7, roomName:'Executive Suite', issue:'TV remote missing', description:'Remote control not in room.', status:'resolved', priority:'low', reportedBy:'Housekeeping', assignedTo:'Dawit M.', createdAt:today(), resolvedAt:now() },
];

const SEED_RS: RoomServiceOrder[] = [
  { id:'rs1', roomId:3, roomName:'Delux Room', guestName:'Abebe Girma', items:'1x Club Sandwich, 1x Fresh Juice, 1x Coffee', totalAmount:28, status:'new', notes:'No onion please.', createdAt:now() },
  { id:'rs2', roomId:7, roomName:'Executive Suite', guestName:'James Thornton', items:'2x Doro Wat, 1x Tej (Honey Wine), 1x Tiramisu', totalAmount:74, status:'preparing', notes:'For 2 persons. Celebratory meal.', createdAt:now() },
  { id:'rs3', roomId:1, roomName:'Standard Room', guestName:'Sara Tadesse', items:'1x Ethiopian Breakfast', totalAmount:18, status:'delivered', notes:'', createdAt:now() },
];

const SEED_CR: ConciergeRequest[] = [
  { id:'cr1', guestName:'James Thornton', roomName:'Executive Suite', type:'Airport Transfer', description:'Need transfer to Bole Airport on 25 Jul at 06:00.', status:'pending', assignedTo:'Meron A.', createdAt:now(), dueBy:'25 Jul 05:30' },
  { id:'cr2', guestName:'Abebe Girma', roomName:'Delux Room', type:'Restaurant Reservation', description:'Table for 3 at Entoto Restaurant, 20:00 tonight.', status:'completed', assignedTo:'Hiwot G.', createdAt:now(), dueBy:'19:45 today' },
  { id:'cr3', guestName:'Sara Tadesse', roomName:'Delux Room', type:'Spa Booking', description:'Book signature massage for tomorrow 10:00.', status:'in-progress', assignedTo:'Natnael Y.', createdAt:now(), dueBy:'Tomorrow 09:45' },
  { id:'cr4', guestName:'VIP Guest', roomName:'Presidential Suite', type:'Special Arrangement', description:'Champagne and roses in room before 15:00 check-in. Anniversary.', status:'pending', assignedTo:'Meron A.', createdAt:now(), dueBy:'14:45 today' },
];

// ── Housekeeping types + seed ─────────────────────────────────────────────────
type HousekeepingStatus = 'dirty' | 'cleaning' | 'clean' | 'inspected' | 'checkout' | 'out-of-order';
type HousekeepingPriority = 'normal' | 'rush' | 'vip';
type RoomCategory = 'Standard' | 'Twin' | 'Delux' | 'Family' | 'Suite' | 'Executive' | 'Presidential';
interface HousekeepingTask {
  id: string; roomId: number; roomNo: string; category: RoomCategory;
  status: HousekeepingStatus; priority: HousekeepingPriority;
  notes: string; updatedAt: string;
}

const HK_META: Record<HousekeepingStatus, { label: string; bg: string; text: string; border: string; dot: string }> = {
  dirty:          { label: 'Dirty',        bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-300',    dot: 'bg-red-500'    },
  cleaning:       { label: 'Cleaning',     bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-300',   dot: 'bg-blue-500'   },
  clean:          { label: 'Clean',        bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-300',  dot: 'bg-green-500'  },
  inspected:      { label: 'Inspected',    bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-300', dot: 'bg-purple-500' },
  checkout:       { label: 'Check-Out',    bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-300',  dot: 'bg-amber-500'  },
  'out-of-order': { label: 'Out of Order', bg: 'bg-gray-100',  text: 'text-gray-500',   border: 'border-gray-300',   dot: 'bg-gray-400'   },
};

const CAT_COLORS: Record<RoomCategory, string> = {
  Standard:    'bg-slate-100  text-slate-700',
  Twin:        'bg-sky-100    text-sky-700',
  Delux:       'bg-indigo-100 text-indigo-700',
  Family:      'bg-orange-100 text-orange-700',
  Suite:       'bg-pink-100   text-pink-700',
  Executive:   'bg-violet-100 text-violet-700',
  Presidential:'bg-yellow-100 text-yellow-700',
};



const SEED_HK: HousekeepingTask[] = [
  { id:'hk01', roomId:1, roomNo:'101', category:'Standard', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk02', roomId:1, roomNo:'102', category:'Standard', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk03', roomId:1, roomNo:'103', category:'Standard', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk04', roomId:1, roomNo:'104', category:'Standard', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk05', roomId:1, roomNo:'105', category:'Standard', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk06', roomId:1, roomNo:'106', category:'Standard', status:'dirty', priority:'normal', notes:'Deep clean', updatedAt:now() },
  { id:'hk07', roomId:1, roomNo:'107', category:'Standard', status:'checkout', priority:'normal', notes:'Express turndown', updatedAt:now() },
  { id:'hk08', roomId:1, roomNo:'108', category:'Standard', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk09', roomId:1, roomNo:'109', category:'Standard', status:'inspected', priority:'normal', notes:'Pending inspection', updatedAt:now() },
  { id:'hk10', roomId:1, roomNo:'110', category:'Standard', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk11', roomId:2, roomNo:'201', category:'Twin', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk12', roomId:2, roomNo:'202', category:'Twin', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk13', roomId:2, roomNo:'203', category:'Twin', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk14', roomId:2, roomNo:'204', category:'Twin', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk15', roomId:2, roomNo:'205', category:'Twin', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk16', roomId:2, roomNo:'206', category:'Twin', status:'dirty', priority:'normal', notes:'Deep clean', updatedAt:now() },
  { id:'hk17', roomId:2, roomNo:'207', category:'Twin', status:'checkout', priority:'normal', notes:'Express turndown', updatedAt:now() },
  { id:'hk18', roomId:2, roomNo:'208', category:'Twin', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk19', roomId:3, roomNo:'301', category:'Delux', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk20', roomId:3, roomNo:'302', category:'Delux', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk21', roomId:3, roomNo:'303', category:'Delux', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk22', roomId:3, roomNo:'304', category:'Delux', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk23', roomId:3, roomNo:'305', category:'Delux', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk24', roomId:3, roomNo:'306', category:'Delux', status:'dirty', priority:'normal', notes:'Deep clean', updatedAt:now() },
  { id:'hk25', roomId:4, roomNo:'401', category:'Family', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk26', roomId:4, roomNo:'402', category:'Family', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk27', roomId:4, roomNo:'403', category:'Family', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk28', roomId:4, roomNo:'404', category:'Family', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk29', roomId:4, roomNo:'405', category:'Family', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk30', roomId:5, roomNo:'501', category:'Suite', status:'dirty', priority:'vip', notes:'Late checkout', updatedAt:now() },
  { id:'hk31', roomId:5, roomNo:'502', category:'Suite', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk32', roomId:5, roomNo:'503', category:'Suite', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk33', roomId:5, roomNo:'504', category:'Suite', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk34', roomId:6, roomNo:'601', category:'Suite', status:'dirty', priority:'vip', notes:'Late checkout', updatedAt:now() },
  { id:'hk35', roomId:6, roomNo:'602', category:'Suite', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk36', roomId:6, roomNo:'603', category:'Suite', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk37', roomId:6, roomNo:'604', category:'Suite', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk38', roomId:7, roomNo:'701', category:'Executive', status:'dirty', priority:'vip', notes:'Late checkout', updatedAt:now() },
  { id:'hk39', roomId:7, roomNo:'702', category:'Executive', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk40', roomId:7, roomNo:'703', category:'Executive', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk41', roomId:8, roomNo:'801', category:'Presidential', status:'dirty', priority:'vip', notes:'Late checkout', updatedAt:now() },
  { id:'hk42', roomId:8, roomNo:'802', category:'Presidential', status:'clean', priority:'vip', notes:'', updatedAt:now() },
  { id:'hk43', roomId:1, roomNo:'111', category:'Standard', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk44', roomId:1, roomNo:'112', category:'Standard', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk45', roomId:1, roomNo:'113', category:'Standard', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk46', roomId:1, roomNo:'114', category:'Standard', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk47', roomId:1, roomNo:'115', category:'Standard', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk48', roomId:1, roomNo:'116', category:'Standard', status:'dirty', priority:'normal', notes:'Deep clean', updatedAt:now() },
  { id:'hk49', roomId:1, roomNo:'117', category:'Standard', status:'checkout', priority:'normal', notes:'Express turndown', updatedAt:now() },
  { id:'hk50', roomId:1, roomNo:'118', category:'Standard', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk51', roomId:1, roomNo:'119', category:'Standard', status:'inspected', priority:'normal', notes:'Pending inspection', updatedAt:now() },
  { id:'hk52', roomId:1, roomNo:'120', category:'Standard', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk53', roomId:2, roomNo:'211', category:'Twin', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk54', roomId:2, roomNo:'212', category:'Twin', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk55', roomId:2, roomNo:'213', category:'Twin', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk56', roomId:2, roomNo:'214', category:'Twin', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk57', roomId:2, roomNo:'215', category:'Twin', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk58', roomId:2, roomNo:'216', category:'Twin', status:'dirty', priority:'normal', notes:'Deep clean', updatedAt:now() },
  { id:'hk59', roomId:2, roomNo:'217', category:'Twin', status:'checkout', priority:'normal', notes:'Express turndown', updatedAt:now() },
  { id:'hk60', roomId:2, roomNo:'218', category:'Twin', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk61', roomId:3, roomNo:'311', category:'Delux', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk62', roomId:3, roomNo:'312', category:'Delux', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk63', roomId:3, roomNo:'313', category:'Delux', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk64', roomId:3, roomNo:'314', category:'Delux', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk65', roomId:3, roomNo:'315', category:'Delux', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk66', roomId:3, roomNo:'316', category:'Delux', status:'dirty', priority:'normal', notes:'Deep clean', updatedAt:now() },
  { id:'hk67', roomId:4, roomNo:'411', category:'Family', status:'dirty', priority:'normal', notes:'Late checkout', updatedAt:now() },
  { id:'hk68', roomId:4, roomNo:'412', category:'Family', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk69', roomId:4, roomNo:'413', category:'Family', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk70', roomId:4, roomNo:'414', category:'Family', status:'inspected', priority:'normal', notes:'VIP setup', updatedAt:now() },
  { id:'hk71', roomId:6, roomNo:'605', category:'Executive', status:'dirty', priority:'vip', notes:'Late checkout', updatedAt:now() },
  { id:'hk72', roomId:6, roomNo:'606', category:'Executive', status:'clean', priority:'normal', notes:'', updatedAt:now() },
  { id:'hk73', roomId:6, roomNo:'607', category:'Executive', status:'cleaning', priority:'normal', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk74', roomId:6, roomNo:'608', category:'Executive', status:'inspected', priority:'vip', notes:'VIP setup', updatedAt:now() },
  { id:'hk75', roomId:6, roomNo:'609', category:'Executive', status:'clean', priority:'rush', notes:'', updatedAt:now() },
  { id:'hk76', roomId:7, roomNo:'704', category:'Presidential', status:'dirty', priority:'vip', notes:'Late checkout', updatedAt:now() },
  { id:'hk77', roomId:7, roomNo:'705', category:'Presidential', status:'clean', priority:'vip', notes:'', updatedAt:now() },
  { id:'hk78', roomId:7, roomNo:'706', category:'Presidential', status:'cleaning', priority:'vip', notes:'New guest 14:00', updatedAt:now() },
  { id:'hk79', roomId:7, roomNo:'707', category:'Presidential', status:'inspected', priority:'vip', notes:'VIP setup', updatedAt:now() },
  { id:'hk80', roomId:7, roomNo:'708', category:'Presidential', status:'clean', priority:'vip', notes:'', updatedAt:now() },
];

// ── Status color maps ─────────────────────────────────────────────────────────
const MT_COLORS: Record<MaintenanceStatus, string> = {  open:         'bg-red-100    text-red-700',
  'in-progress':'bg-yellow-100 text-yellow-700',
  resolved:     'bg-green-100  text-green-700',
  deferred:     'bg-gray-100   text-gray-500',
};
const MT_PRI: Record<MaintenancePriority, string> = {
  low:    'bg-gray-100   text-gray-500',
  medium: 'bg-blue-100   text-blue-600',
  high:   'bg-orange-100 text-orange-600',
  urgent: 'bg-red-500    text-white',
};
const RS_COLORS: Record<RoomServiceStatus, string> = {
  new:       'bg-yellow-100 text-yellow-700',
  preparing: 'bg-blue-100   text-blue-700',
  delivered: 'bg-green-100  text-green-700',
  cancelled: 'bg-gray-100   text-gray-500',
};
const CR_COLORS: Record<ConciergeStatus, string> = {
  pending:     'bg-yellow-100 text-yellow-700',
  'in-progress':'bg-blue-100  text-blue-700',
  completed:   'bg-green-100  text-green-700',
  cancelled:   'bg-gray-100   text-gray-500',
};

// ── Guest Registration Card ───────────────────────────────────────────────────
interface GuestRegCardProps {
  booking: {
    guestName: string; roomName: string; confirmationCode: string;
    totalPrice: number; checkIn: string; checkOut: string; nights: number;
    adults: number; kids: number; paymentStatus: string; specialRequests?: string;
  };
  arrivalTime:        string;
  idType:             string;
  idNumber:           string;
  nationality:        string;
  signatureDataUrl:   string;
  assignedRoomNumber: string | null;
  assignedFloor:      number | null;
  paymentCollected:   boolean;
  paymentMethod:      string;
  hotelSettings:      api.ApiHotelSettings | null;
}

const GuestRegistrationCard = React.forwardRef<HTMLDivElement, GuestRegCardProps>(
  function GuestRegistrationCard(
    { booking, arrivalTime, idType, idNumber, nationality,
      signatureDataUrl, assignedRoomNumber, assignedFloor,
      paymentCollected, paymentMethod, hotelSettings },
    ref
  ) {
    const h           = hotelSettings;
    const hotelName   = h?.hotel_name    ?? 'Bloom Addis Hotel';
    const address     = h?.address       ?? '';
    const phone       = h?.phone         ?? '';
    const phone2      = h?.phone2        ?? '';
    const hotelEmail  = h?.email         ?? '';
    const website     = h?.website       ?? '';
    const checkInT    = h?.check_in_from ?? '14:00';
    const checkOutT   = h?.check_out_by  ?? '12:00';
    const wifiPass    = h?.wifi_pass     ?? '';
    const logoUrl     = h?.logo_image_url ?? h?.logo_url ?? '';

    const fmtDate = (d: string) => {
      try {
        return new Date(d).toLocaleDateString('en-GB', {
          day: '2-digit', month: '2-digit', year: 'numeric',
        });
      } catch { return d; }
    };

    const payLabel =
      !booking.paymentStatus || booking.paymentStatus === 'paid'
        ? '✓ Pre-paid at booking'
        : paymentCollected
        ? `Paid at check-in (${paymentMethod})`
        : 'Pay on departure';

    const field = (label: string, value: string, style?: React.CSSProperties) => (
      <td style={{ border: '1px solid #333', padding: '5px 7px', verticalAlign: 'top', ...style }}>
        <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>{label}</div>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#000' }}>{value || '—'}</div>
      </td>
    );

    return (
      <div
        ref={ref}
        style={{
          fontFamily: "'Times New Roman', Times, serif",
          fontSize: '11px',
          color: '#000',
          background: '#fff',
          padding: '20px 24px',
          maxWidth: '740px',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}
      >
        {/* ── HEADER ── */}
        <div style={{ textAlign: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '2px solid #000' }}>
          {logoUrl ? (
            <img src={logoUrl} alt={hotelName}
              style={{ maxHeight: '56px', maxWidth: '200px', display: 'block', margin: '0 auto 4px', objectFit: 'contain' }} />
          ) : (
            <div style={{ fontSize: '22px', fontWeight: 900, letterSpacing: '4px', textTransform: 'uppercase', marginBottom: '2px' }}>
              {hotelName}
            </div>
          )}
          {logoUrl && (
            <div style={{ fontSize: '18px', fontWeight: 900, letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '2px' }}>
              {hotelName}
            </div>
          )}
          {address && <div style={{ fontSize: '10px', color: '#444', marginTop: '2px' }}>{address}</div>}
          <div style={{ fontSize: '10px', color: '#444', marginTop: '2px' }}>
            {phone && <span>☎ {phone}</span>}
            {phone2 && <span style={{ marginLeft: '14px' }}>☎ {phone2}</span>}
            {hotelEmail && <span style={{ marginLeft: '14px' }}>✉ {hotelEmail}</span>}
            {website && <span style={{ marginLeft: '14px' }}>🌐 {website}</span>}
          </div>
          <div style={{
            fontSize: '16px', fontWeight: 900, marginTop: '10px',
            letterSpacing: '4px', textTransform: 'uppercase',
            borderTop: '1px solid #ccc', paddingTop: '8px',
          }}>
            GUEST REGISTRATION CARD
          </div>
        </div>

        {/* ── ROW 1: Dates & Room Info ── */}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              {field('Arrival Date', fmtDate(booking.checkIn), { width: '22%' })}
              {field('Arrival Time', arrivalTime, { width: '14%' })}
              {field('Departure Date', fmtDate(booking.checkOut), { width: '22%' })}
              {field('Nights', String(booking.nights), { width: '10%' })}
              {field('Room No.', assignedRoomNumber ?? '—', { width: '16%' })}
              {field('Floor', assignedFloor !== null ? String(assignedFloor) : '—', { width: '16%' })}
            </tr>
            <tr>
              {field('No. of Guests', `${booking.adults} Adult${booking.adults !== 1 ? 's' : ''}${booking.kids ? ` + ${booking.kids} Child${booking.kids > 1 ? 'ren' : ''}` : ''}`, { width: '22%' })}
              <td colSpan={2} style={{ border: '1px solid #333', padding: '5px 7px', verticalAlign: 'top', width: '28%' }}>
                <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Room Type</div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#000' }}>{booking.roomName}</div>
              </td>
              {field('Room Rate/Night', `$${(booking.totalPrice / 1.15 / booking.nights).toFixed(2)}`, { width: '18%' })}
              {field('Total Amount', `$${booking.totalPrice.toFixed(2)}`, { width: '16%' })}
              {field('Confirmation No.', booking.confirmationCode, { width: '16%' })}
            </tr>
          </tbody>
        </table>

        {/* ── ROW 2: Guest Details ── */}
        <table style={{ width: '100%', borderCollapse: 'collapse', borderTop: 'none' }}>
          <tbody>
            <tr>
              <td colSpan={3} style={{ border: '1px solid #333', borderTop: 'none', padding: '5px 7px', width: '50%' }}>
                <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>
                  Guest Full Name / Nama Lengkap Tamu
                </div>
                <div style={{ fontSize: '15px', fontWeight: 900, color: '#000', letterSpacing: '1px' }}>{booking.guestName}</div>
              </td>
              <td colSpan={3} style={{ border: '1px solid #333', borderTop: 'none', padding: '5px 7px' }}>
                <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>
                  Special Requests / Permintaan Khusus
                </div>
                <div style={{ fontSize: '11px', color: '#000' }}>{booking.specialRequests || '—'}</div>
              </td>
            </tr>
            <tr>
              {field('ID Type', idType || 'Passport', { width: '18%' })}
              {field('ID / Passport No.', idNumber || '—', { width: '28%' })}
              {field('Nationality', nationality || '—', { width: '20%' })}
              {field('Date of Check-In', fmtDate(booking.checkIn), { width: '18%' })}
              {field('Check-Out', fmtDate(booking.checkOut), { width: '16%' })}
            </tr>
          </tbody>
        </table>

        {/* ── ROW 3: Payment Method ── */}
        <table style={{ width: '100%', borderCollapse: 'collapse', borderTop: 'none' }}>
          <tbody>
            <tr>
              <td colSpan={4} style={{ border: '1px solid #333', borderTop: 'none', padding: '6px 8px' }}>
                <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '5px' }}>
                  Method of Payment / Metode Pembayaran
                </div>
                <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap' }}>
                  {[
                    { label: 'Cash / Tunai', match: 'cash' },
                    { label: 'Card / POS', match: 'card' },
                    { label: "Traveller's Cheque", match: 'cheque' },
                    { label: 'Voucher', match: 'voucher' },
                    { label: 'Company Account', match: 'company' },
                    { label: 'Others', match: 'other' },
                  ].map(({ label, match }) => {
                    const checked =
                      (match === 'cash' && paymentMethod === 'cash') ||
                      (match === 'card' && paymentMethod === 'card') ||
                      (booking.paymentStatus === 'paid' && !paymentCollected && match === 'card');
                    return (
                      <label key={label} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', cursor: 'default' }}>
                        <span style={{
                          display: 'inline-block', width: '13px', height: '13px',
                          border: '1.5px solid #333',
                          background: checked ? '#222' : '#fff',
                          flexShrink: 0,
                          position: 'relative',
                        }}>
                          {checked && (
                            <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '9px', fontWeight: 900 }}>✓</span>
                          )}
                        </span>
                        {label}
                      </label>
                    );
                  })}
                </div>
                <div style={{ marginTop: '4px', fontSize: '10px', color: '#333' }}>
                  Status: <strong>{payLabel}</strong>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── TERMS & CONDITIONS ── */}
        <div style={{
          border: '1px solid #333', borderTop: 'none',
          padding: '7px 9px', fontSize: '8.5px',
          lineHeight: '1.6', color: '#222',
        }}>
          <strong style={{ fontSize: '9px' }}>Dear Guest, please note the following terms and conditions:</strong>
          <ul style={{ margin: '4px 0 0 14px', padding: 0, listStyle: 'disc' }}>
            <li>Check-in time starts at <strong>{checkInT}</strong>. Check-out time is <strong>{checkOutT}</strong>.</li>
            <li>Hotel assumes no responsibility for forgotten, lost or stolen money, jewels, or any other valuables, unless placed in the Hotel safe deposit box.</li>
            <li>Room rates are subject to applicable service charge and prevailing government tax.</li>
            <li>Smoking is strictly prohibited in non-smoking rooms. A penalty fee will be applied on your room folio if smoking is evidenced.</li>
            <li>You agree to be responsible for any damage to hotel property during your stay.</li>
            <li>Lost key/card replacement fee: <strong>$10 per card</strong>.</li>
            <li>All offers, promotions, coupons and discounts cannot be combined.</li>
            {wifiPass && <li>Wi-Fi Password: <strong>{wifiPass}</strong></li>}
            <li>My signature is an authorization for the hotel to use credit card imprint for the payment of my account.</li>
          </ul>
        </div>

        {/* ── SIGNATURE ROW ── */}
        <table style={{ width: '100%', borderCollapse: 'collapse', borderTop: 'none' }}>
          <tbody>
            <tr>
              {/* Guest signature */}
              <td style={{ border: '1px solid #333', borderTop: 'none', padding: '8px', width: '38%', verticalAlign: 'bottom' }}>
                <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', marginBottom: '6px' }}>
                  Guest Signature / Tanda Tangan Tamu
                </div>
                {signatureDataUrl ? (
                  <img src={signatureDataUrl} alt="Guest Signature"
                    style={{ height: '55px', maxWidth: '100%', objectFit: 'contain', display: 'block', marginBottom: '4px' }} />
                ) : (
                  <div style={{ height: '55px', borderBottom: '1.5px solid #000', width: '80%', marginBottom: '4px' }} />
                )}
                <div style={{ fontSize: '9px', color: '#555', borderTop: '1px solid #ccc', paddingTop: '3px' }}>
                  {booking.guestName} · {fmtDate(booking.checkIn)}
                </div>
              </td>

              {/* Front Office */}
              <td style={{ border: '1px solid #333', borderTop: 'none', padding: '8px', width: '32%', verticalAlign: 'bottom' }}>
                <div style={{ fontSize: '8px', color: '#666', fontWeight: 700, textTransform: 'uppercase', marginBottom: '6px' }}>
                  Front Office / Petugas Resepsi
                </div>
                <div style={{ height: '55px', borderBottom: '1.5px solid #000', width: '80%', marginBottom: '4px' }} />
                <div style={{ fontSize: '9px', color: '#555', borderTop: '1px solid #ccc', paddingTop: '3px' }}>
                  Authorized Staff · {arrivalTime}
                </div>
              </td>

              {/* Hotel Use Only */}
              <td style={{ border: '1px solid #333', borderTop: 'none', padding: '8px', width: '30%', verticalAlign: 'top', background: '#f9f9f9' }}>
                <div style={{ fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', marginBottom: '8px', textAlign: 'center', letterSpacing: '1px' }}>
                  Hotel Use Only / Hanya diisi oleh petugas Hotel
                </div>
                <div style={{ fontSize: '9px', color: '#555', lineHeight: '1.8' }}>
                  <div>Payment: <strong style={{ color: '#000' }}>{payLabel}</strong></div>
                  <div style={{ marginTop: '4px' }}>Processed by: _______________</div>
                  <div style={{ marginTop: '4px' }}>Check-in Time: {arrivalTime}</div>
                  <div style={{ marginTop: '4px' }}>Remark / Keterangan:</div>
                  <div style={{ height: '28px', borderBottom: '1px solid #aaa', width: '100%', marginTop: '4px' }} />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── FOOTER ── */}
        <div style={{
          textAlign: 'center', fontSize: '9px', color: '#666',
          marginTop: '8px', borderTop: '1px solid #ccc', paddingTop: '5px',
          letterSpacing: '0.5px',
        }}>
          {[address, phone && `Tel: ${phone}`, phone2, hotelEmail, website].filter(Boolean).join('  ·  ')}
        </div>
      </div>
    );
  }
);


// ── Check-In Modal ────────────────────────────────────────────────────────────
interface CheckInModalProps {
  booking: { id: string; guestName: string; roomName: string; roomId: number; confirmationCode: string; totalPrice: number; checkIn: string; checkOut: string; nights: number; adults: number; kids: number; paymentStatus: string; specialRequests?: string };
  onClose: () => void;
  onConfirm: (arrivalTime: string, paymentCollected: boolean, signatureDataUrl: string, unitId: number | null) => void;
}

function CheckInModal({ booking, onClose, onConfirm }: CheckInModalProps) {
  const [arrivalTime,      setArrivalTime]      = useState(now());
  const [paymentCollected, setPaymentCollected] = useState(booking.paymentStatus === 'paid');
  const [paymentMethod,    setPaymentMethod]    = useState<'cash' | 'card'>('cash');
  const [idType,           setIdType]           = useState('Passport');
  const [idNumber,         setIdNumber]         = useState('');
  const [nationality,      setNationality]      = useState('');
  const [signatureEmpty,   setSignatureEmpty]   = useState(true);
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [availUnits,      setAvailUnits]      = useState<PhysicalRoom[]>([]);
  const [loadingUnits,    setLoadingUnits]    = useState(false);
  const [selectedUnitId,  setSelectedUnitId]  = useState<number | null>(null);
  const [unitLoadErr,     setUnitLoadErr]     = useState<string | null>(null);
  // 1=arrival+guest info, 2=room assignment, 3=payment(if needed), 4=signature, 5=receipt
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing   = useRef(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  const needsPayment = booking.paymentStatus !== 'paid';
  // step sequence: 1 → 2 → (3 if unpaid) → 4 → 5
  const stepNum    = step;

  // Fetch available physical units for the booking's room type
  useEffect(() => {
    setLoadingUnits(true);
    setUnitLoadErr(null);
    api.fetchAvailableUnits(booking.roomId, booking.checkIn, booking.checkOut)
      .then(units => { setAvailUnits(units); setLoadingUnits(false); })
      .catch(() => { setUnitLoadErr('Could not load available rooms.'); setLoadingUnits(false); });
  }, [booking.roomId, booking.checkIn, booking.checkOut]);

  // ── canvas drawing ──────────────────────────────────────────────────────
  const getCtx = () => canvasRef.current?.getContext('2d') ?? null;

  const startDraw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    drawing.current = true;
    const ctx = getCtx(); if (!ctx) return;
    const { x, y } = getPos(e, canvasRef.current!);
    ctx.beginPath(); ctx.moveTo(x, y);
  }, []);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing.current) return;
    const ctx = getCtx(); if (!ctx) return;
    e.preventDefault();
    const { x, y } = getPos(e, canvasRef.current!);
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#1a1a1a';
    ctx.lineTo(x, y); ctx.stroke();
    setSignatureEmpty(false);
  }, []);

  const stopDraw = useCallback(() => { drawing.current = false; }, []);

  const clearSig = () => {
    const ctx = getCtx(); if (!ctx || !canvasRef.current) return;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setSignatureEmpty(true); setSignatureDataUrl('');
  };

  function getPos(e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top };
  }

  const advanceFromSignature = () => {
    const sig = signatureEmpty ? '' : (canvasRef.current?.toDataURL('image/png') ?? '');
    setSignatureDataUrl(sig);
    // fire the actual status update, then show receipt
    onConfirm(arrivalTime, needsPayment ? paymentCollected : true, sig, selectedUnitId);
    setStep(5);
  };

  const nextStep = () => {
    if (step === 1) { setStep(2); return; }
    if (step === 2) { setStep(needsPayment ? 3 : 4); return; }
    if (step === 3) { setStep(4); return; }
    if (step === 4) { advanceFromSignature(); return; }
  };

  const handlePrint = () => {
    if (!receiptRef.current) return;
    const win = window.open('', '_blank', 'width=700,height=900');
    if (!win) return;
    win.document.write(`
      <html><head><title>Check-In Receipt – ${booking.confirmationCode}</title>
      <style>
        body { font-family: Georgia, serif; padding: 32px; color: #1a1a1a; max-width: 600px; margin: 0 auto; }
        h1 { font-size: 22px; margin-bottom: 4px; } .sub { color: #888; font-size: 12px; margin-bottom: 24px; }
        .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f0f0f0; font-size: 13px; }
        .label { color: #888; } .value { font-weight: 600; }
        .total { font-size: 18px; font-weight: bold; margin-top: 12px; }
        .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; }
        .green { background: #dcfce7; color: #166534; }
        .sig-box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px; margin-top: 16px; }
        .sig-box img { max-width: 100%; height: 80px; object-fit: contain; }
        .sig-label { font-size: 10px; color: #aaa; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }
        .footer { margin-top: 32px; text-align: center; font-size: 11px; color: #aaa; }
        @media print { body { padding: 16px; } }
      </style></head><body>
      ${receiptRef.current.innerHTML}
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
  };

  const STEP_LABELS = needsPayment
    ? ['Arrival', 'Room', 'Payment', 'Signature', 'Receipt']
    : ['Arrival', 'Room', 'Signature', 'Receipt'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6">
      <div className="bg-white w-full max-w-lg shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* ── Header ── */}
        <div className={`px-6 py-4 flex items-center justify-between shrink-0 ${step === 5 ? 'bg-green-600' : 'bg-green-500'}`}>
          <div className="flex items-center gap-3">
            {step === 5
              ? <FaCheck className="text-white text-xl" />
              : <FaSignInAlt className="text-white text-lg" />}
            <div>
              <p className="text-white font-primary text-lg leading-tight">
                {step === 5 ? 'Checked In Successfully' : 'Check-In'}
              </p>
              <p className="text-green-100 text-xs">{booking.guestName} · {booking.roomName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {step < 5 && (
              <div className="flex items-center gap-1.5">
                {STEP_LABELS.map((_, i) => (
                  <span key={i} className={`w-2 h-2 rounded-full transition-colors ${
                    i + 1 < stepNum ? 'bg-white' : i + 1 === stepNum ? 'bg-white ring-2 ring-white/40' : 'bg-green-300'
                  }`} />
                ))}
              </div>
            )}
            <button onClick={onClose} className="text-green-100 hover:text-white transition-colors ml-2">
              <FaTimes />
            </button>
          </div>
        </div>

        {/* ── Step label strip ── */}
        {step < 5 && (
          <div className="bg-green-50 border-b border-green-100 px-6 py-2 flex gap-4 text-[10px] font-tertiary uppercase tracking-[1.5px] shrink-0">
            {STEP_LABELS.map((label, i) => (
              <span key={label} className={i + 1 === stepNum ? 'text-green-600 font-bold' : 'text-gray-300'}>
                {i + 1}. {label}
              </span>
            ))}
          </div>
        )}

        {/* ── Summary bar (matches Reservations) ── */}
        <div className="bg-white border-b border-gray-100 px-6 py-2 flex items-center gap-4 text-[11px] flex-wrap shrink-0">
          <span><span className="text-gray-400 mr-1">Code</span><strong className="font-mono text-gray-800">{booking.confirmationCode}</strong></span>
          <span><span className="text-gray-400 mr-1">Dates</span><strong className="text-gray-700">{booking.checkIn} → {booking.checkOut}</strong></span>
          <span><span className="text-gray-400 mr-1">Nights</span><strong className="text-gray-700">{booking.nights}</strong></span>
          <span><span className="text-gray-400 mr-1">Total</span><strong className="text-accent">${(Number(booking.totalPrice) || 0).toFixed(2)}</strong></span>
        </div>

        {/* ── Scrollable body ── */}
        <div className="overflow-y-auto flex-1 px-6 py-5">

          {/* ── Step 1: Arrival time + Guest ID ── */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <FaClock className="text-green-600 text-sm" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">Arrival Time</p>
                    <p className="text-xs text-gray-400">Record the actual arrival time</p>
                  </div>
                </div>
                <input
                  type="time" value={arrivalTime} onChange={e => setArrivalTime(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-2xl font-primary text-center focus:outline-none focus:border-green-400 transition-colors"
                />
                <p className="text-center text-xs text-gray-400 mt-1">
                  {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <FaIdCard className="text-blue-600 text-sm" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">Guest ID Verification</p>
                    <p className="text-xs text-gray-400">Record guest's identification details</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">ID Type</label>
                    <select value={idType} onChange={e => setIdType(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-green-400 bg-white">
                      {['Passport', 'National ID', "Driver's License", 'Residence Permit'].map(t =>
                        <option key={t} value={t}>{t}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">ID Number</label>
                    <input value={idNumber} onChange={e => setIdNumber(e.target.value)}
                      placeholder="e.g. EP1234567"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-green-400" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Nationality</label>
                    <input value={nationality} onChange={e => setNationality(e.target.value)}
                      placeholder="e.g. Ethiopian"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-green-400" />
                  </div>
                </div>
              </div>

              {/* Booking quick-ref */}
              <div className="bg-gray-50 rounded-xl border border-gray-100 px-4 py-3 grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Confirmation', booking.confirmationCode],
                  ['Room',         booking.roomName],
                  ['Check-In',     booking.checkIn],
                  ['Check-Out',    booking.checkOut],
                  ['Nights',       String(booking.nights)],
                  ['Guests',       `${booking.adults}A${booking.kids ? `, ${booking.kids}C` : ''}`],
                ].map(([l, v]) => (
                  <div key={l}>
                    <p className="text-[9px] text-gray-300 uppercase tracking-[1px]">{l}</p>
                    <p className="font-semibold text-gray-700 font-mono">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Step 2: Room Assignment ── */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <FaKey className="text-accent text-sm" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Assign Room</p>
                  <p className="text-xs text-gray-400">Select an available room for this guest</p>
                </div>
              </div>

              {loadingUnits && (
                <div className="flex items-center gap-2 text-gray-400 py-4">
                  <FaSpinner className="animate-spin text-accent" />
                  <span className="text-sm">Loading available rooms…</span>
                </div>
              )}

              {unitLoadErr && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
                  {unitLoadErr}
                </div>
              )}

              {!loadingUnits && !unitLoadErr && availUnits.length === 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-4 text-center">
                  <p className="text-sm font-semibold text-amber-700">No available rooms</p>
                  <p className="text-xs text-amber-600 mt-1">All physical units for this room type are occupied or under maintenance.</p>
                  <p className="text-xs text-amber-500 mt-2">You can still check in — room will be assigned later.</p>
                </div>
              )}

              {!loadingUnits && availUnits.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availUnits.map(unit => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedUnitId(unit.id === selectedUnitId ? null : unit.id)}
                      className={`flex flex-col items-center gap-1 px-3 py-3 rounded-xl border-2 transition-all
                        ${selectedUnitId === unit.id
                          ? 'border-green-500 bg-green-50 shadow-sm'
                          : 'border-gray-200 bg-white hover:border-green-300'}`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center
                        ${selectedUnitId === unit.id ? 'bg-green-500' : 'bg-gray-100'}`}>
                        <FaDoorOpen className={`text-sm ${selectedUnitId === unit.id ? 'text-white' : 'text-gray-400'}`} />
                      </div>
                      <p className={`font-primary text-lg leading-tight ${selectedUnitId === unit.id ? 'text-green-700' : 'text-gray-800'}`}>
                        {unit.room_number}
                      </p>
                      {unit.floor !== null && (
                        <p className="text-[10px] text-gray-400 font-tertiary">Floor {unit.floor}</p>
                      )}
                      <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-green-100 text-green-700">
                        Available
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedUnitId && (
                <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-3">
                  <FaCheck className="text-green-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-green-700">
                      Room {availUnits.find(u => u.id === selectedUnitId)?.room_number} selected
                    </p>
                    {availUnits.find(u => u.id === selectedUnitId)?.floor !== null && (
                      <p className="text-xs text-green-600">
                        Floor {availUnits.find(u => u.id === selectedUnitId)?.floor}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Step 3: Payment (only if unpaid) ── */}
          {step === 3 && needsPayment && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <FaMoneyBillWave className="text-amber-600 text-sm" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Collect Payment</p>
                  <p className="text-xs text-gray-400">This guest has a <strong>Pay on Arrival</strong> booking</p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-sm text-amber-800 font-semibold">Amount Due</span>
                  <span className="font-primary text-3xl text-amber-700">${booking.totalPrice.toFixed(2)}</span>
                </div>
                <div className="text-xs text-amber-600 space-y-0.5">
                  <div className="flex justify-between">
                    <span>Room rate × {booking.nights} night{booking.nights !== 1 ? 's' : ''}</span>
                    <span>${(booking.totalPrice / 1.15).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax (15%)</span>
                    <span>${(booking.totalPrice - booking.totalPrice / 1.15).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold border-t border-amber-200 pt-1 mt-1">
                    <span>Total</span>
                    <span>${booking.totalPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Payment method</p>
                <div className="flex gap-3">
                  {(['cash', 'card'] as const).map(m => (
                    <button key={m} onClick={() => setPaymentMethod(m)}
                      className={`flex-1 py-3 rounded-xl border text-sm font-tertiary uppercase tracking-[2px] transition-colors
                        ${paymentMethod === m ? 'border-accent bg-accent/10 text-accent' : 'border-gray-200 text-gray-400 hover:border-accent'}`}>
                      {m === 'cash' ? '💵 Cash' : '💳 Card / POS'}
                    </button>
                  ))}
                </div>
              </div>

              <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors
                ${paymentCollected ? 'border-green-400 bg-green-50' : 'border-gray-200 hover:border-green-300'}`}>
                <input type="checkbox" checked={paymentCollected} onChange={e => setPaymentCollected(e.target.checked)}
                  className="w-4 h-4 accent-green-500 cursor-pointer" />
                <span className={`text-sm font-semibold ${paymentCollected ? 'text-green-700' : 'text-gray-500'}`}>
                  {paymentCollected ? `✓ $${booking.totalPrice.toFixed(2)} collected via ${paymentMethod}` : 'Confirm payment has been collected'}
                </span>
              </label>
            </div>
          )}

          {/* ── Step 4: Guest Signature ── */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <FaPen className="text-blue-600 text-sm" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Guest Signature</p>
                  <p className="text-xs text-gray-400">Guest signs to acknowledge room terms & conditions</p>
                </div>
              </div>

              {/* Terms preview */}
              <div className="bg-gray-50 rounded-xl border border-gray-100 px-4 py-3 text-xs text-gray-500 space-y-1">
                <p className="font-semibold text-gray-700 mb-1">Terms acknowledged:</p>
                <p>• Check-out time is 12:00 noon. Late check-out subject to charges.</p>
                <p>• Smoking is not permitted in any room. A cleaning fee applies for violations.</p>
                <p>• Guest is responsible for any damage to hotel property during the stay.</p>
                <p>• Lost room key/card replacement: $10 per card.</p>
                <p>• The hotel is not liable for loss of valuables not deposited at the front desk.</p>
              </div>

              <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 relative" style={{ touchAction: 'none' }}>
                <canvas
                  ref={canvasRef}
                  width={460} height={150}
                  className="w-full h-[150px] rounded-xl touch-none cursor-crosshair block"
                  onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onMouseLeave={stopDraw}
                  onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={stopDraw}
                />
                {signatureEmpty && (
                  <p className="absolute inset-0 flex items-center justify-center text-gray-300 text-sm pointer-events-none select-none">
                    Guest signs here
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-gray-500 font-tertiary uppercase tracking-[1.5px]">{booking.guestName}</p>
                  <p className="text-[10px] text-gray-300">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                </div>
                <button onClick={clearSig}
                  className="flex items-center gap-1.5 text-[10px] text-gray-400 hover:text-red-500 border border-gray-200 hover:border-red-300 px-3 py-1.5 rounded-lg transition-colors font-tertiary uppercase tracking-[1.5px]">
                  <FaEraser className="text-[9px]" /> Clear Signature
                </button>
              </div>
            </div>
          )}

          {/* ── Step 5: Confirmation Receipt ── */}
          {step === 5 && (
            <div>
              {/* Success banner */}
              <div className="text-center mb-5">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                  <FaCheck className="text-green-500 text-2xl" />
                </div>
                <p className="font-primary text-xl text-gray-800">Guest Checked In</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} at {arrivalTime}
                </p>
              </div>

              {/* Printable receipt */}
              <div ref={receiptRef} className="border border-gray-200 rounded-xl overflow-hidden text-sm">
                {/* Receipt header */}
                <div className="bg-gray-800 px-5 py-4 text-center">
                  <p className="text-white font-primary text-lg">Addis Bright Hotel</p>
                  <p className="text-gray-400 text-xs mt-0.5">Guest Registration Card</p>
                </div>

                {/* Guest + booking details */}
                <div className="px-5 py-4 space-y-2">
                  {[
                    ['Confirmation Code', booking.confirmationCode],
                    ['Guest Name',        booking.guestName],
                    ['Room',              booking.roomName],
                    ['Check-In Date',     booking.checkIn],
                    ['Check-Out Date',    booking.checkOut],
                    ['Duration',          `${booking.nights} night${booking.nights !== 1 ? 's' : ''}`],
                    ['Guests',            `${booking.adults} adult${booking.adults !== 1 ? 's' : ''}${booking.kids ? `, ${booking.kids} child${booking.kids > 1 ? 'ren' : ''}` : ''}`],
                    ['Arrival Time',      arrivalTime],
                    ...(idNumber ? [['ID Type', idType], ['ID Number', idNumber]] : []),
                    ...(nationality ? [['Nationality', nationality]] : []),
                    ...(booking.specialRequests ? [['Special Requests', booking.specialRequests]] : []),
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-xs border-b border-gray-50 pb-1.5">
                      <span className="text-gray-400">{l}</span>
                      <span className={`font-semibold text-gray-700 text-right max-w-[55%] ${l === 'Confirmation Code' ? 'font-mono' : ''}`}>{v}</span>
                    </div>
                  ))}
                </div>

                {/* Folio */}
                <div className="bg-gray-50 px-5 py-4 border-t border-gray-100">
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">Billing Summary</p>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-gray-500">
                      <span>Room rate × {booking.nights} night{booking.nights !== 1 ? 's' : ''}</span>
                      <span>${(booking.totalPrice / 1.15).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Tax &amp; Service (15%)</span>
                      <span>${(booking.totalPrice - booking.totalPrice / 1.15).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-gray-800 border-t border-gray-200 pt-2 mt-1 text-sm">
                      <span>Total</span>
                      <span className="text-accent">${booking.totalPrice.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${needsPayment && !paymentCollected ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                      {needsPayment ? (paymentCollected ? `✓ Paid via ${paymentMethod}` : 'Pay on Departure') : '✓ Pre-paid'}
                    </span>
                  </div>
                </div>

                {/* Signature */}
                {signatureDataUrl && (
                  <div className="px-5 py-3 border-t border-gray-100">
                    <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Guest Signature</p>
                    <div className="border border-gray-200 rounded-lg p-2 bg-gray-50">
                      <img src={signatureDataUrl} alt="Signature" className="h-16 object-contain" />
                    </div>
                    <p className="text-[10px] text-gray-300 mt-1">{booking.guestName} · {new Date().toLocaleDateString('en-GB')}</p>
                  </div>
                )}

                {/* Footer */}
                <div className="px-5 py-3 border-t border-gray-100 text-center">
                  <p className="text-[10px] text-gray-300">Thank you for choosing Addis Bright Hotel.</p>
                  <p className="text-[10px] text-gray-300">Wi-Fi password: <strong className="text-gray-500">ABH@Guest2026</strong> · Check-out: 12:00 noon</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer buttons ── */}
        <div className="px-6 py-4 border-t border-gray-100 flex gap-3 shrink-0">
          {step < 5 ? (
            <>
              <button onClick={onClose}
                className="border border-gray-200 text-gray-400 font-tertiary uppercase tracking-[2px] text-xs px-5 py-3 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={nextStep}
                disabled={
                  (step === 3 && needsPayment && !paymentCollected) ||
                  (step === 2 && availUnits.length > 0 && selectedUnitId === null)
                }
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {step === 4
                  ? <><FaSignInAlt className="text-[10px]" /> {signatureEmpty ? 'Check In (Skip Sig.)' : 'Confirm Check-In'}</>
                  : <>Continue <span className="text-[10px]">→</span></>}
              </button>
            </>
          ) : (
            <>
              <button onClick={handlePrint}
                className="flex items-center gap-2 border border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-5 py-3 rounded-xl hover:bg-gray-50 transition-colors">
                🖨 Print Receipt
              </button>
              <button onClick={onClose}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                <FaCheck className="text-[10px]" /> Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Check-Out Modal (matches Reservations 2-step flow: Payment → Folio) ──────
interface CheckOutModalProps {
  booking: { id: string; guestName: string; guestEmail?: string; guestPhone?: string; roomName: string; confirmationCode: string; totalPrice: number; checkIn: string; checkOut: string; nights: number; adults: number; kids: number; paymentStatus: string; specialRequests?: string };
  onClose: () => void;
  onConfirm: (departureTime: string, paymentCollected: boolean, extra?: { paymentStatus?: 'paid' | 'credit'; specialRequests?: string; unpaidRoomOrderIds?: number[] }) => void;
}

function CheckOutModal({ booking, onClose, onConfirm }: CheckOutModalProps) {
  const departureTime = now();
  const alreadyPaid = booking.paymentStatus === 'paid';
  const [paymentConfirmed, setPaymentConfirmed] = useState(alreadyPaid);
  const [paymentMethod,    setPaymentMethod]    = useState<'cash' | 'card' | 'bank' | 'telebirr' | 'company'>('cash');
  const [payRef,           setPayRef]           = useState('');
  const [paySplitMode,     setPaySplitMode]     = useState<'full' | 'partial'>('full');
  const [partialPayAmt,    setPartialPayAmt]    = useState('');
  const [step,             setStep]             = useState<1 | 2>(1);
  const [saving,           setSaving]           = useState(false);

  // Live folio & unpaid room service charges
  const [folioExtra,       setFolioExtra]       = useState(0);
  const [folioLoading,     setFolioLoading]     = useState(false);
  const [folioItems,       setFolioItems]       = useState<api.ApiFolioCharge[]>([]);
  const [unpaidRoomOrders, setUnpaidRoomOrders] = useState<api.ApiOrder[]>([]);

  // Credit Bill (Company Pay Later) state
  const reqStr = booking.specialRequests || '';
  const matchComp = reqStr.match(/Company:\s*([^·]+)/i)?.[1]?.trim() ?? '';
  const matchTin  = reqStr.match(/TIN:\s*([^·]+)/i)?.[1]?.trim() ?? '';
  const [creditCompany, setCreditCompany] = useState(matchComp);
  const [creditTin,     setCreditTin]     = useState(matchTin);
  const [creditTerms,   setCreditTerms]   = useState<7 | 15 | 30 | 60>(30);
  const [creditDueDate, setCreditDueDate] = useState(() => new Date(Date.now() + 30 * 86400000).toLocaleDateString('en-CA'));
  const [creditAuthBy,  setCreditAuthBy]  = useState('');
  const applyCreditTerms = (days: 7 | 15 | 30 | 60) => {
    setCreditTerms(days);
    setCreditDueDate(new Date(Date.now() + days * 86400000).toLocaleDateString('en-CA'));
  };
  const savedCompanyList: { name: string; tin?: string }[] = (() => {
    try { return JSON.parse(localStorage.getItem('abh_saved_companies') || '[]'); } catch { return []; }
  })();

  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const numId = Number(booking.id);
    if (isNaN(numId)) return;
    setFolioLoading(true);
    Promise.all([
      api.fetchFolioCharges(numId).catch(() => null),
      api.fetchRestaurantOrders({ order_type: 'room_service', page_size: 100 }).catch(() => null),
    ]).then(([folioResp, ordersResp]) => {
      if (folioResp) {
        setFolioExtra(parseFloat(folioResp.folio_charges) || 0);
        setFolioItems(folioResp.charges ?? []);
      }
      if (ordersResp) {
        const list: api.ApiOrder[] = Array.isArray(ordersResp)
          ? ordersResp
          : ((ordersResp as { results?: api.ApiOrder[] }).results ?? []);
        const roomNameLow = (booking.roomName || '').toLowerCase();
        const guestNameLow = (booking.guestName || '').toLowerCase();
        const matched = list.filter(o => {
          if (o.payment_status === 'paid' || o.status === 'cancelled') return false;
          const tbl = String(o.table_number ?? '').toLowerCase();
          const gname = String(o.guest_name ?? '').toLowerCase();
          const note = String(o.notes ?? '').toLowerCase();
          if (roomNameLow && (tbl.includes(roomNameLow) || note.includes(roomNameLow))) return true;
          if (guestNameLow && gname && gname === guestNameLow) return true;
          return false;
        });
        setUnpaidRoomOrders(matched);
      }
    }).finally(() => setFolioLoading(false));
  }, [booking.id, booking.roomName, booking.guestName]);

  const total          = Number(booking.totalPrice) || 0;
  const subtotal       = total / 1.15;
  const tax            = total - subtotal;
  const roomServiceDue = unpaidRoomOrders.reduce((s, o) => s + (parseFloat(String(o.total_amount ?? o.total ?? 0)) || 0), 0);
  const grandTotal     = total + folioExtra + roomServiceDue;
  const amountDue      = (alreadyPaid ? 0 : total) + folioExtra + roomServiceDue;
  const payingNow      = paySplitMode === 'partial' ? Math.min(amountDue, Math.max(0, parseFloat(partialPayAmt) || 0)) : amountDue;
  const remainingDue   = Math.max(0, amountDue - payingNow);
  const hasOutstandingPayment = amountDue > 0.009;

  const handleConfirm = async () => {
    setSaving(true);
    try {
      const isCreditBill = paymentMethod === 'company' && paymentConfirmed && hasOutstandingPayment;
      let mergedNotes: string | undefined;
      if (isCreditBill) {
        const creditNote = [
          'Credit Bill: Company Pay Later',
          creditCompany.trim() ? `Company: ${creditCompany.trim()}` : '',
          creditTin.trim() ? `TIN: ${creditTin.trim()}` : '',
          payRef.trim() ? `PO/Ref: ${payRef.trim()}` : '',
          `Terms: Net ${creditTerms}`,
          creditDueDate ? `Due: ${creditDueDate}` : '',
          creditAuthBy.trim() ? `Auth By: ${creditAuthBy.trim()}` : '',
          `Amount: $${amountDue.toFixed(2)}`,
        ].filter(Boolean).join(' · ');
        mergedNotes = booking.specialRequests ? `${booking.specialRequests} · ${creditNote}` : creditNote;
      }
      const nextPayStatus: 'paid' | 'credit' | undefined = isCreditBill
        ? 'credit'
        : (!alreadyPaid && paymentConfirmed && (paySplitMode === 'full' || remainingDue === 0))
          ? 'paid'
          : undefined;
      const roomOrderIdsToSettle = (!isCreditBill && paymentConfirmed && (paySplitMode === 'full' || remainingDue === 0))
        ? unpaidRoomOrders.map(o => o.id)
        : [];

      await onConfirm(departureTime, nextPayStatus === 'paid', {
        paymentStatus: nextPayStatus,
        specialRequests: mergedNotes,
        unpaidRoomOrderIds: roomOrderIdsToSettle,
      });
      setStep(2);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    if (!receiptRef.current) return;
    const win = window.open('', '_blank', 'width=760,height=960');
    if (!win) return;
    win.document.write(`<html><head><title>Departure Folio – ${booking.confirmationCode}</title>
      <style>
        body { font-family: Georgia, serif; padding: 32px; color: #1a1a1a; max-width: 680px; margin: 0 auto; }
        .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f0f0f0; font-size: 13px; }
        .label { color: #888; } .value { font-weight: 600; }
        @media print { body { padding: 16px; } }
      </style></head><body>${receiptRef.current.innerHTML}</body></html>`);
    win.document.close(); win.focus();
    setTimeout(() => win.print(), 400);
  };

  const STEP_LABELS = ['Payment', 'Folio'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6">
      <div className={`bg-white w-full ${step === 2 ? 'max-w-3xl' : 'max-w-lg'} shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[92vh]`}>

        {/* ── Header ── */}
        <div className={`px-6 py-4 flex items-center justify-between shrink-0 ${step === 2 ? 'bg-blue-600' : 'bg-blue-500'}`}>
          <div className="flex items-center gap-3">
            {step === 2
              ? <FaCheck className="text-white text-xl" />
              : <FaSignOutAlt className="text-white text-lg" />}
            <div>
              <p className="text-white font-primary text-lg leading-tight">
                {step === 2 ? 'Checked Out Successfully' : 'Check-Out'}
              </p>
              <p className="text-blue-100 text-xs">{booking.guestName} · {booking.roomName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {step < 2 && (
              <div className="flex items-center gap-1.5">
                {STEP_LABELS.map((_, i) => (
                  <span key={i} className={`w-2 h-2 rounded-full transition-colors ${
                    i + 1 < step ? 'bg-white' : i + 1 === step ? 'bg-white ring-2 ring-white/40' : 'bg-blue-300'
                  }`} />
                ))}
              </div>
            )}
            <button onClick={onClose} className="text-blue-100 hover:text-white transition-colors ml-2">
              <FaTimes />
            </button>
          </div>
        </div>

        {/* ── Step label strip ── */}
        {step < 2 && (
          <div className="bg-blue-50 border-b border-blue-100 px-6 py-2 flex gap-4 text-[10px] font-tertiary uppercase tracking-[1.5px] shrink-0">
            {STEP_LABELS.map((label, i) => (
              <span key={label} className={i + 1 === step ? 'text-blue-600 font-bold' : 'text-gray-300'}>
                {i + 1}. {label}
              </span>
            ))}
          </div>
        )}

        {/* ── Summary bar (matches Reservations) ── */}
        <div className="bg-white border-b border-gray-100 px-6 py-2 flex items-center gap-4 text-[11px] flex-wrap shrink-0">
          <span><span className="text-gray-400 mr-1">Code</span><strong className="font-mono text-gray-800">{booking.confirmationCode}</strong></span>
          <span><span className="text-gray-400 mr-1">Dates</span><strong className="text-gray-700">{booking.checkIn} → {booking.checkOut}</strong></span>
          <span><span className="text-gray-400 mr-1">Nights</span><strong className="text-gray-700">{booking.nights}</strong></span>
          <span><span className="text-gray-400 mr-1">Total</span><strong className="text-accent">${(Number(booking.totalPrice) || 0).toFixed(2)}</strong></span>
        </div>

        {/* ── Scrollable body ── */}
        <div className="overflow-y-auto flex-1 px-6 py-5">

          {/* ── Step 1: Payment check (matches Reservations) ── */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${hasOutstandingPayment ? 'bg-amber-100' : 'bg-green-100'}`}>
                  <FaMoneyBillWave className={`text-sm ${hasOutstandingPayment ? 'text-amber-600' : 'text-green-600'}`} />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Payment Status</p>
                  <p className="text-xs text-gray-400">Verify all charges are settled before departure</p>
                </div>
              </div>

              {!hasOutstandingPayment && !folioLoading ? (
                <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                      <FaCheck className="text-white text-sm" />
                    </div>
                    <div>
                      <p className="font-semibold text-green-700">Fully paid</p>
                      <p className="text-xs text-green-600 mt-0.5">${total.toFixed(2)} collected. No outstanding balance.</p>
                    </div>
                  </div>
                  <div className="bg-white/80 border border-green-200/80 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex justify-between text-gray-600"><span>Room rate × {booking.nights}n</span><span className="font-medium">${subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between text-gray-600"><span>Tax &amp; Service (15%)</span><span className="font-medium">${tax.toFixed(2)}</span></div>
                    <div className="flex justify-between text-gray-600"><span>Extra folio charges</span><span className="font-medium">$0.00</span></div>
                    <div className="flex justify-between text-gray-600"><span>Room Service / Restaurant</span><span className="font-medium">$0.00</span></div>
                    <div className="flex justify-between font-bold text-gray-800 border-t border-green-200 pt-1.5 mt-1"><span>Grand Total</span><span>${grandTotal.toFixed(2)}</span></div>
                    <div className="flex justify-between font-semibold text-green-700"><span>Total Paid</span><span>− ${total.toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-green-800 border-t border-green-200 pt-1.5"><span>Balance Due</span><span>$0.00</span></div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FaExclamationTriangle className="text-amber-500 text-sm" />
                      <p className="text-sm font-semibold text-amber-800">
                        {folioLoading ? 'Calculating balance…' : 'Amount due at check-out'}
                      </p>
                    </div>
                    <p className="text-3xl font-primary text-amber-700 mb-3">
                      {folioLoading ? '…' : `$${amountDue.toFixed(2)}`}
                    </p>
                    <div className="text-xs text-amber-600 space-y-0.5 border-t border-amber-200 pt-2">
                      <div className="flex justify-between"><span>Room rate × {booking.nights}n</span><span>${subtotal.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span>Tax (15%)</span><span>${tax.toFixed(2)}</span></div>
                      {alreadyPaid && (
                        <div className="flex justify-between text-green-700 font-semibold"><span>Paid at check-in</span><span>− ${total.toFixed(2)}</span></div>
                      )}
                      {folioExtra > 0 && (
                        <div className="flex justify-between font-semibold border-t border-amber-200 pt-1 mt-1">
                          <span>Extra folio charges ({folioItems.length})</span>
                          <span>${folioExtra.toFixed(2)}</span>
                        </div>
                      )}
                      {roomServiceDue > 0 && (
                        <div className="flex justify-between font-semibold text-red-700 border-t border-amber-200 pt-1 mt-1">
                          <span>Unpaid Room Service ({unpaidRoomOrders.length})</span>
                          <span>${roomServiceDue.toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                    {(folioItems.length > 0 || unpaidRoomOrders.length > 0) && (
                      <div className="mt-3 space-y-1 border-t border-amber-200 pt-2">
                        {folioItems.map(fc => (
                          <div key={fc.id} className="flex justify-between text-xs text-amber-700">
                            <span className="truncate max-w-[70%]">{fc.description}</span>
                            <span className="font-semibold">${parseFloat(fc.amount).toFixed(2)}</span>
                          </div>
                        ))}
                        {unpaidRoomOrders.map(ro => (
                          <div key={`rs-${ro.id}`} className="flex justify-between text-xs text-red-700">
                            <span className="truncate max-w-[70%]">🍽 Room Service #{ro.id} ({ro.status})</span>
                            <span className="font-semibold">${parseFloat(String(ro.total_amount ?? ro.total ?? 0)).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Payment method</p>
                      <div className="flex gap-1">
                        {([['full', 'Full Pay'], ['partial', 'Partial Pay']] as const).map(([m, lbl]) => (
                          <button key={m} type="button" onClick={() => setPaySplitMode(m)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              paySplitMode === m ? 'bg-accent text-white border-accent' : 'bg-white text-gray-500 border-gray-200'
                            }`}>
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {([
                        ['cash',     '💵 Cash'],
                        ['card',     '💳 Card / POS'],
                        ['bank',     '🏦 Bank Transfer'],
                        ['telebirr', '📱 Telebirr'],
                        ['company',  '🏢 Credit Bill (Pay Later)'],
                      ] as const).map(([m, label]) => (
                        <button key={m} type="button" onClick={() => setPaymentMethod(m)}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors ${
                            paymentMethod === m
                              ? (m === 'company' ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-accent bg-accent/10 text-accent')
                              : 'border-gray-200 text-gray-500 hover:border-accent/50'
                          }`}>
                          {label}
                        </button>
                      ))}
                    </div>

                    {(paymentMethod === 'bank' || paymentMethod === 'telebirr') && (
                      <input value={payRef} onChange={e => setPayRef(e.target.value)}
                        placeholder="Transaction / Receipt Ref #"
                        className="mt-2 w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-accent" />
                    )}

                    {paymentMethod === 'company' && (
                      <div className="mt-2.5 bg-purple-50/70 border border-purple-200 rounded-xl p-3 space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-purple-800">Company Credit Bill — Pay Later</p>
                        {savedCompanyList.length > 0 && (
                          <select
                            value={savedCompanyList.some(c => c.name === creditCompany) ? creditCompany : ''}
                            onChange={e => {
                              const found = savedCompanyList.find(c => c.name === e.target.value);
                              if (found) { setCreditCompany(found.name); if (found.tin) setCreditTin(found.tin); }
                            }}
                            className="w-full border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-gray-700 focus:outline-none focus:border-purple-500">
                            <option value="">— Pick Saved Company —</option>
                            {savedCompanyList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                          </select>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <input value={creditCompany} onChange={e => setCreditCompany(e.target.value)}
                            placeholder="Company Name *"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                          <input value={creditTin} onChange={e => setCreditTin(e.target.value)}
                            placeholder="TIN / Tax ID"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                          <input value={payRef} onChange={e => setPayRef(e.target.value)}
                            placeholder="PO / LPO / Approval Ref #"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                          <input value={creditAuthBy} onChange={e => setCreditAuthBy(e.target.value)}
                            placeholder="Authorized By"
                            className="border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-purple-500" />
                        </div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1">
                            {([7, 15, 30, 60] as const).map(d => (
                              <button key={d} type="button" onClick={() => applyCreditTerms(d)}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  creditTerms === d ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-purple-700 border-purple-200'
                                }`}>
                                Net {d}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-purple-700">Due:</span>
                            <input type="date" value={creditDueDate} onChange={e => setCreditDueDate(e.target.value)}
                              className="border border-purple-200 rounded-lg px-2 py-1 text-[11px] bg-white focus:outline-none focus:border-purple-500" />
                          </div>
                        </div>
                      </div>
                    )}

                    {paySplitMode === 'partial' && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 bg-gray-50 border border-gray-200 rounded-xl p-2.5">
                        <div>
                          <label className="text-[9px] font-bold uppercase text-gray-400 block mb-1">Paying Now ($)</label>
                          <input type="number" min={0} max={amountDue} step="0.01" value={partialPayAmt}
                            onChange={e => setPartialPayAmt(e.target.value)}
                            placeholder="0.00"
                            className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-accent" />
                        </div>
                        <div className="flex flex-col justify-center text-right">
                          <span className="text-[9px] font-bold uppercase text-gray-400">Remaining Due</span>
                          <span className="font-bold text-sm text-amber-700">${remainingDue.toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors
                    ${paymentConfirmed ? (paymentMethod === 'company' ? 'border-purple-400 bg-purple-50' : 'border-green-400 bg-green-50') : 'border-gray-200 hover:border-amber-300'}`}>
                    <input type="checkbox" checked={paymentConfirmed} onChange={e => setPaymentConfirmed(e.target.checked)}
                      className={`w-4 h-4 cursor-pointer ${paymentMethod === 'company' ? 'accent-purple-600' : 'accent-green-500'}`} />
                    <span className={`text-sm font-semibold ${paymentConfirmed ? (paymentMethod === 'company' ? 'text-purple-800' : 'text-green-700') : 'text-gray-500'}`}>
                      {paymentMethod === 'company'
                        ? (paymentConfirmed
                            ? `✓ Post $${amountDue.toFixed(2)} as Credit Bill${creditCompany ? ` to ${creditCompany}` : ''} (Due ${creditDueDate})`
                            : `Approve Credit Bill / Company Pay Later ($${amountDue.toFixed(2)})`)
                        : (paymentConfirmed
                            ? `✓ $${payingNow.toFixed(2)} settled via ${paymentMethod}${remainingDue > 0 ? ` ($${remainingDue.toFixed(2)} remaining)` : ''}`
                            : `Confirm $${payingNow.toFixed(2)} payment collected`)}
                    </span>
                  </label>
                </>
              )}
            </div>
          )}

          {/* ── Step 2: Official A4 Departure Folio & Tax Invoice (matches Reservations design) ── */}
          {step === 2 && (
            <div ref={receiptRef} className="space-y-4">
              {/* Top status strip with Save JSON & Copy Summary */}
              <div className="flex items-center justify-between gap-3 flex-wrap bg-white border border-gray-100 rounded-xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <FaDoorOpen className="text-blue-600 text-lg" />
                  </div>
                  <div>
                    <p className="font-primary text-lg text-gray-900 leading-tight">Guest Checked Out</p>
                    <p className="text-xs text-gray-400">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} at {departureTime}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button type="button"
                    onClick={() => {
                      const payload = {
                        confirmation_code: booking.confirmationCode,
                        status: 'checked-out',
                        guest: { name: booking.guestName, email: booking.guestEmail || '', phone: booking.guestPhone || '' },
                        stay: { room: booking.roomName, check_in: booking.checkIn, check_out: booking.checkOut, nights: booking.nights, departure_time: departureTime },
                        billing: {
                          subtotal, tax, folio_extra: folioExtra, room_service_due: roomServiceDue,
                          grand_total: grandTotal, amount_due: amountDue, pre_paid: alreadyPaid,
                          payment_confirmed: paymentConfirmed, method: paymentMethod,
                          credit_bill: paymentMethod === 'company' && hasOutstandingPayment ? {
                            company: creditCompany, tin: creditTin, ref: payRef,
                            terms: `Net ${creditTerms}`, due_date: creditDueDate, authorized_by: creditAuthBy,
                          } : null,
                        },
                        folio_charges: folioItems,
                        unpaid_room_orders: unpaidRoomOrders,
                        exported_at: new Date().toISOString(),
                      };
                      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
                      const a = document.createElement('a'); a.href = url; a.download = `folio_${booking.confirmationCode}.json`; a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-50">
                    <FaDownload className="text-[9px]" /> Save JSON
                  </button>
                  <button type="button"
                    onClick={() => {
                      const isCredit = paymentMethod === 'company' && hasOutstandingPayment;
                      const txt = [
                        `Bloom Addis Hotel — Departure Folio`,
                        `Confirmation: ${booking.confirmationCode}`,
                        `Guest: ${booking.guestName}`,
                        `Room: ${booking.roomName}`,
                        `Stay: ${booking.checkIn} → ${booking.checkOut} (${booking.nights} night${booking.nights !== 1 ? 's' : ''})`,
                        `Departure: ${departureTime}`,
                        `Grand Total: $${grandTotal.toFixed(2)}`,
                        `Status: ${isCredit ? `Credit Bill (${creditCompany || 'Company'}) Due ${creditDueDate}` : (alreadyPaid || paymentConfirmed ? `Paid (${paymentMethod})` : 'Pending')}`,
                      ].join('\n');
                      navigator.clipboard?.writeText(txt).catch(() => {});
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-50">
                    Copy Summary
                  </button>
                </div>
              </div>

              {/* Official Dark-Header Folio Card */}
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
                <div className="bg-slate-800 px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-primary text-lg text-white leading-tight">Bloom Addis Hotel</p>
                    <p className="text-[11px] text-slate-300">Official Departure Folio &amp; Statement</p>
                  </div>
                  <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-slate-700 text-amber-300 border border-slate-600">
                    {booking.confirmationCode}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2">
                  {/* Left: Guest & Stay Details */}
                  <div className="px-5 py-4 space-y-2 text-xs bg-white border-b md:border-b-0 md:border-r border-gray-100">
                    {[
                      ['Confirmation', booking.confirmationCode],
                      ['Guest', booking.guestName],
                      ['Email', booking.guestEmail || '—'],
                      ['Phone', booking.guestPhone || '—'],
                      ['Room', booking.roomName],
                      ['Check-In', booking.checkIn],
                      ['Check-Out', booking.checkOut],
                      ['Duration', `${booking.nights} night${booking.nights !== 1 ? 's' : ''}`],
                      ['Guests', `${booking.adults}A${booking.kids ? ` + ${booking.kids}C` : ''}`],
                      ['Departure', departureTime],
                    ].map(([l, v]) => (
                      <div key={l} className="flex justify-between py-1 border-b border-gray-50">
                        <span className="text-gray-400">{l}</span>
                        <span className={`font-semibold text-gray-800 text-right max-w-[60%] ${l === 'Confirmation' ? 'font-mono' : ''}`}>{v}</span>
                      </div>
                    ))}
                  </div>

                  {/* Right: Billing & A4 Statement */}
                  <div className="px-5 py-4 bg-gray-50/70 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Billing &amp; A4 Statement</p>
                        <div className="flex items-center gap-1.5">
                          <button type="button"
                            onClick={() => {
                              const isCredit = paymentMethod === 'company' && hasOutstandingPayment;
                              const rows = [
                                ['Category', 'Description', 'Amount ($)'],
                                ['Room', `${booking.roomName} x ${booking.nights}N`, subtotal.toFixed(2)],
                                ['Tax', 'VAT & Service Tax (15%)', tax.toFixed(2)],
                                ...folioItems.map(fc => [fc.category, fc.description, parseFloat(fc.amount).toFixed(2)]),
                                ...unpaidRoomOrders.map(ro => ['Room Service', `Order #${ro.id} (${ro.status})`, parseFloat(String(ro.total_amount ?? ro.total ?? 0)).toFixed(2)]),
                                ['Total', 'Grand Total', grandTotal.toFixed(2)],
                                ...(alreadyPaid ? [['Payment', 'Pre-paid', `-${total.toFixed(2)}`]] : []),
                                ['Settlement', isCredit ? `Credit Bill${creditCompany ? ` - ${creditCompany}` : ''} (Due ${creditDueDate})` : paymentConfirmed ? `Paid (${paymentMethod})` : 'Balance Due', isCredit ? amountDue.toFixed(2) : (paymentConfirmed ? `-${payingNow.toFixed(2)}` : amountDue.toFixed(2))],
                              ];
                              const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
                              const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
                              const a = document.createElement('a'); a.href = url; a.download = `statement_${booking.confirmationCode}.csv`; a.click();
                              setTimeout(() => URL.revokeObjectURL(url), 1000);
                            }}
                            className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">
                            <FaDownload className="text-[9px]" /> Export CSV
                          </button>
                          <button type="button"
                            onClick={() => {
                              const isCredit = paymentMethod === 'company' && hasOutstandingPayment;
                              const win = window.open('', '_blank', 'width=840,height=1050');
                              if (!win) return;
                              let idx = 1;
                              const itemRows = [
                                `<tr>
                                  <td style="text-align:center">${idx++}</td>
                                  <td><span class="badge">Room</span></td>
                                  <td>${booking.roomName} — ${booking.nights} night${booking.nights !== 1 ? 's' : ''}</td>
                                  <td>${booking.checkIn}</td>
                                  <td style="text-align:right">$${subtotal.toFixed(2)}</td>
                                </tr>`,
                                ...folioItems.map(fc =>
                                  `<tr>
                                    <td style="text-align:center">${idx++}</td>
                                    <td><span class="badge">${fc.category}</span></td>
                                    <td>${fc.description}</td>
                                    <td>${fc.charged_at ? new Date(fc.charged_at).toLocaleDateString('en-GB') : '—'}</td>
                                    <td style="text-align:right">$${parseFloat(fc.amount).toFixed(2)}</td>
                                  </tr>`
                                ),
                                ...unpaidRoomOrders.map(ro =>
                                  `<tr>
                                    <td style="text-align:center">${idx++}</td>
                                    <td><span class="badge">Room Service</span></td>
                                    <td>Order #${ro.id} (${ro.status})</td>
                                    <td>${ro.created_at ? new Date(ro.created_at).toLocaleDateString('en-GB') : '—'}</td>
                                    <td style="text-align:right">$${parseFloat(String(ro.total_amount ?? ro.total ?? 0)).toFixed(2)}</td>
                                  </tr>`
                                ),
                              ].join('');
                              const issuedAt = new Date().toLocaleString('en-GB');
                              win.document.write(`<!DOCTYPE html><html><head><title>A4 Tax Invoice & Folio - ${booking.confirmationCode}</title>
                                <style>
                                  @page { size: A4 portrait; margin: 12mm; }
                                  * { box-sizing: border-box; }
                                  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; max-width: 186mm; margin: 0 auto; padding: 16px; }
                                  .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #c9a050; padding-bottom: 14px; margin-bottom: 16px; }
                                  .brand { font-size: 22px; font-weight: 900; color: #1a2744; letter-spacing: 1px; margin: 0; }
                                  .tag { font-size: 10px; color: #9a7121; text-transform: uppercase; letter-spacing: 2px; font-weight: 700; margin: 2px 0 6px; }
                                  .hinfo { font-size: 11px; color: #475569; line-height: 1.5; }
                                  .inv-box { text-align: right; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 8px; }
                                  .inv-title { font-size: 12px; font-weight: 800; color: #1a2744; text-transform: uppercase; letter-spacing: 1px; }
                                  .inv-code { font-family: monospace; font-size: 14px; font-weight: 800; color: #9a7121; margin: 3px 0; }
                                  .inv-date { font-size: 10px; color: #64748b; }
                                  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
                                  .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; font-size: 11.5px; line-height: 1.6; }
                                  .card-ttl { font-size: 9.5px; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; font-weight: 800; margin-bottom: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; }
                                  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                                  th { background: #1a2744; color: #fff; padding: 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; text-align: left; }
                                  td { padding: 8px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
                                  .badge { display: inline-block; padding: 2px 7px; border-radius: 99px; font-size: 9.5px; font-weight: 700; background: #e2e8f0; color: #1e293b; text-transform: uppercase; }
                                  .summary-wrap { display: flex; justify-content: flex-end; margin-top: 14px; }
                                  .summary { width: 300px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; font-size: 12px; }
                                  .srow { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid #f1f5f9; }
                                  .srow.grand { background: #1a2744; color: #fff; font-size: 14px; font-weight: 800; padding: 9px 12px; }
                                  .srow.paid { color: #15803d; font-weight: 700; background: #f0fdf4; }
                                  .srow.credit { color: #6b21a8; font-weight: 700; background: #faf5ff; }
                                  .srow.due { color: #92400e; font-weight: 800; background: #fffbeb; font-size: 13px; border-top: 1px solid #fde68a; }
                                  .notes { margin-top: 14px; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; font-size: 11px; color: #475569; }
                                  .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; margin-top: 38px; }
                                  .sig { border-top: 1px solid #475569; padding-top: 6px; font-size: 11px; color: #475569; text-align: center; }
                                  .ftr { margin-top: 28px; padding-top: 10px; border-top: 2px solid #c9a050; text-align: center; font-size: 10px; color: #64748b; line-height: 1.6; }
                                  @media print { body { padding: 0; } }
                                </style></head><body>
                                <div class="hdr">
                                  <div>
                                    <h1 class="brand">BLOOM ADDIS HOTEL</h1>
                                    <div class="tag">Luxury · Tradition · Excellence</div>
                                    <div class="hinfo">
                                      Bole Road, Addis Ababa, Ethiopia<br/>
                                      Tel: +251 11 551 7777 · Email: info@bloomaddishotel.com<br/>
                                      Web: www.bloomaddishotel.com
                                    </div>
                                  </div>
                                  <div class="inv-box">
                                    <div class="inv-title">${isCredit ? 'Credit Bill Invoice' : 'Tax Invoice &amp; Folio'}</div>
                                    <div class="inv-code">${booking.confirmationCode}</div>
                                    <div class="inv-date">Issued: ${issuedAt}</div>
                                    <div class="inv-date">Booking ID: #${booking.id}</div>
                                  </div>
                                </div>
                                <div class="meta">
                                  <div class="card">
                                    <div class="card-ttl">${isCredit ? 'Bill To (Company / Guest)' : 'Guest Information'}</div>
                                    <div><strong>Guest:</strong> ${booking.guestName}</div>
                                    <div><strong>Email:</strong> ${booking.guestEmail || '—'}</div>
                                    <div><strong>Phone:</strong> ${booking.guestPhone || '—'}</div>
                                    ${isCredit && creditCompany ? `<div><strong>Company:</strong> ${creditCompany}</div>` : ''}
                                    ${isCredit && creditTin ? `<div><strong>TIN / Tax ID:</strong> ${creditTin}</div>` : ''}
                                    ${isCredit && payRef ? `<div><strong>PO / Ref:</strong> ${payRef}</div>` : ''}
                                  </div>
                                  <div class="card">
                                    <div class="card-ttl">Stay Details</div>
                                    <div><strong>Room:</strong> ${booking.roomName}</div>
                                    <div><strong>Check-In:</strong> ${booking.checkIn}</div>
                                    <div><strong>Check-Out:</strong> ${booking.checkOut} · ${departureTime}</div>
                                    <div><strong>Duration:</strong> ${booking.nights} Night${booking.nights !== 1 ? 's' : ''} · <strong>Status:</strong> CHECKED OUT</div>
                                  </div>
                                </div>
                                <table>
                                  <thead>
                                    <tr>
                                      <th style="width:36px;text-align:center">#</th>
                                      <th style="width:110px">Category</th>
                                      <th>Service / Description</th>
                                      <th style="width:90px">Date</th>
                                      <th style="width:100px;text-align:right">Amount (USD)</th>
                                    </tr>
                                  </thead>
                                  <tbody>${itemRows}</tbody>
                                </table>
                                <div class="summary-wrap">
                                  <div class="summary">
                                    <div class="srow"><span>Room Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
                                    <div class="srow"><span>Extra Services &amp; Folio</span><span>$${(folioExtra + roomServiceDue).toFixed(2)}</span></div>
                                    <div class="srow"><span>VAT &amp; Service Tax (15%)</span><span>$${tax.toFixed(2)}</span></div>
                                    <div class="srow grand"><span>GRAND TOTAL</span><span>$${grandTotal.toFixed(2)}</span></div>
                                    ${alreadyPaid ? `<div class="srow paid"><span>Pre-Paid / Check-In</span><span>− $${total.toFixed(2)}</span></div>` : ''}
                                    ${isCredit
                                      ? `<div class="srow credit"><span>CREDIT BILL (NET ${creditTerms})</span><span>Due ${creditDueDate}</span></div>`
                                      : (paymentConfirmed ? `<div class="srow paid"><span>Paid (${paymentMethod.toUpperCase()})</span><span>− $${payingNow.toFixed(2)}</span></div>` : '')}
                                    <div class="srow due"><span>BALANCE DUE</span><span>$${isCredit ? amountDue.toFixed(2) : (paymentConfirmed ? remainingDue.toFixed(2) : amountDue.toFixed(2))}</span></div>
                                  </div>
                                </div>
                                ${(booking.specialRequests || isCredit) ? `<div class="notes"><strong>Notes:</strong> ${booking.specialRequests || ''}${isCredit ? ` · Credit Bill Terms: Net ${creditTerms} · Due: ${creditDueDate}${creditAuthBy ? ` · Authorized By: ${creditAuthBy}` : ''}` : ''}</div>` : ''}
                                <div class="sigs">
                                  <div class="sig">Guest / Company Signature &amp; Date</div>
                                  <div class="sig">Authorized Front Desk / Cashier</div>
                                </div>
                                <div class="ftr">
                                  <strong>Thank you for staying with Bloom Addis Hotel!</strong><br/>
                                  Bole Road, Addis Ababa, Ethiopia · +251 11 551 7777 · info@bloomaddishotel.com · www.bloomaddishotel.com<br/>
                                  This is a computer-generated official folio statement. Retain for your records.
                                </div>
                                </body></html>`);
                              win.document.close(); win.focus(); setTimeout(() => win.print(), 350);
                            }}
                            className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-800 text-white hover:bg-slate-900">
                            <FaPrint className="text-[9px]" /> Print A4 / PDF
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs pt-2">
                        <div className="flex justify-between text-gray-500"><span>Room rate × {booking.nights}n</span><span>${subtotal.toFixed(2)}</span></div>
                        <div className="flex justify-between text-gray-500"><span>Tax &amp; Service (15%)</span><span>${tax.toFixed(2)}</span></div>
                        {folioExtra > 0 && (
                          <div className="flex justify-between text-gray-600"><span>Extra folio ({folioItems.length})</span><span>${folioExtra.toFixed(2)}</span></div>
                        )}
                        {roomServiceDue > 0 && (
                          <div className="flex justify-between text-red-600"><span>Room Service ({unpaidRoomOrders.length})</span><span>${roomServiceDue.toFixed(2)}</span></div>
                        )}
                        <div className="flex justify-between pt-2 mt-1 border-t border-gray-200 text-sm font-bold text-gray-900">
                          <span>Grand Total</span>
                          <span className="text-accent">${grandTotal.toFixed(2)}</span>
                        </div>
                        {alreadyPaid && (
                          <div className="flex justify-between text-green-700 font-semibold"><span>Pre-paid</span><span>−${total.toFixed(2)}</span></div>
                        )}
                        <div className="flex justify-between font-bold text-gray-800">
                          <span>{paymentMethod === 'company' && hasOutstandingPayment ? `Credit Bill (Net ${creditTerms})` : `Settled (${paymentMethod})`}</span>
                          <span>${(paymentMethod === 'company' && hasOutstandingPayment ? amountDue : (paymentConfirmed ? remainingDue : amountDue)).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full ${
                        paymentMethod === 'company' && hasOutstandingPayment
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {paymentMethod === 'company' && hasOutstandingPayment
                          ? `🏢 Credit Bill${creditCompany ? ` · ${creditCompany}` : ''} (Due ${creditDueDate})`
                          : alreadyPaid && !folioExtra && !roomServiceDue
                            ? '✓ Pre-paid at booking'
                            : paymentConfirmed
                              ? `✓ Settled via ${paymentMethod}`
                              : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-gray-100 text-center text-[11px] text-gray-400 bg-white">
                  <p>Thank you for staying with us.</p>
                  <p>We hope to welcome you again soon.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer buttons ── */}
        <div className="px-6 py-4 border-t border-gray-100 flex gap-3 shrink-0">
          {step === 1 && (
            <>
              <button onClick={onClose}
                className="border border-gray-200 text-gray-400 font-tertiary uppercase tracking-[2px] text-xs px-5 py-3 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={saving || folioLoading || (hasOutstandingPayment && !paymentConfirmed)}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
              >
                <FaDoorOpen className="text-[10px]" /> {saving ? 'Checking Out…' : 'Complete Check-Out'}
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <button onClick={handlePrint}
                className="flex items-center gap-2 border border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-5 py-3 rounded-xl hover:bg-gray-50 transition-colors">
                🖨 Print Folio
              </button>
              <button onClick={onClose}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                <FaCheck className="text-[10px]" /> Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Check-In / Check-Out tab ──────────────────────────────────────────────────
// ── Folio types & presets (module-level) ─────────────────────────────────────
interface FolioCharge {
  id:          string;
  category:    string;
  description: string;
  amount:      number;
  addedAt:     string;
}

const CHARGE_PRESETS = [
  { category: 'Room Service',   icon: '🍽️' },
  { category: 'Minibar',        icon: '🍷' },
  { category: 'Laundry',        icon: '👔' },
  { category: 'Spa & Wellness', icon: '💆' },
  { category: 'Telephone',      icon: '📞' },
  { category: 'Parking',        icon: '🚗' },
  { category: 'Late Check-out', icon: '🕐' },
  { category: 'Damage',         icon: '⚠️' },
  { category: 'Other',          icon: '📋' },
];

function CheckInOut() {
  const { bookings, updateBookingStatus, updatePaymentStatus, createBooking, refreshBookings } = useBooking();
  const { rooms } = useRoomContext();
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all'|'inhouse'|'overdue'|'unpaid'|'arrivals'|'departures'>('all');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const todayStr = today();

  // ── Assigned unit tracking (bookingId → unit) ─────────────────────────────
  // This is local UI state — it gets cleared on refresh, but assignUnitToBooking
  // persists the assignment on the backend so it will be visible via the backend admin.
  const [assignedUnits, setAssignedUnits] = useState<Record<string, PhysicalRoom>>({});
  const [assigningId,   setAssigningId]   = useState<string | null>(null);   // booking being auto-assigned
  const [changeRoomId,  setChangeRoomId]  = useState<string | null>(null);   // booking showing dropdown

  // ── Folio charges (local state per booking) ───────────────────────────────
  const [folioCharges,  setFolioCharges]  = useState<Record<string, FolioCharge[]>>({});
  const [openFolioId,   setOpenFolioId]   = useState<string | null>(null);
  const [newCategory,   setNewCategory]   = useState(CHARGE_PRESETS[0].category);
  const [newDesc,       setNewDesc]       = useState('');
  const [newAmount,     setNewAmount]     = useState('');
  const [chargeErr,     setChargeErr]     = useState<string | null>(null);

  const toggleFolio = (bookingId: string) => {
    setOpenFolioId(prev => prev === bookingId ? null : bookingId);
    setChargeErr(null);
    setNewDesc('');
    setNewAmount('');
  };

  const addCharge = (bookingId: string) => {
    const amt = parseFloat(newAmount);
    if (!newAmount || isNaN(amt) || amt <= 0) { setChargeErr('Enter a valid amount.'); return; }
    const charge: FolioCharge = {
      id:          `${Date.now()}`,
      category:    newCategory,
      description: newDesc.trim() || newCategory,
      amount:      amt,
      addedAt:     new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    setFolioCharges(prev => ({ ...prev, [bookingId]: [...(prev[bookingId] ?? []), charge] }));
    setNewDesc('');
    setNewAmount('');
    setChargeErr(null);
  };

  const removeCharge = (bookingId: string, chargeId: string) => {
    setFolioCharges(prev => ({
      ...prev,
      [bookingId]: (prev[bookingId] ?? []).filter(c => c.id !== chargeId),
    }));
  };


  // ── Modal state ───────────────────────────────────────────────────────────
  type ModalBooking = typeof bookings[number];
  const [checkInTarget,  setCheckInTarget]  = useState<ModalBooking | null>(null);
  const [checkOutTarget, setCheckOutTarget] = useState<ModalBooking | null>(null);

  const handleCheckInConfirm = async (bookingId: string, paymentCollected: boolean, unitId: number | null) => {
    if (paymentCollected) updatePaymentStatus(bookingId, 'paid');
    updateBookingStatus(bookingId, 'checked-in');
    setTimeout(refreshBookings, 800);
    setCheckInTarget(null);

    // Assign the selected physical unit
    const numId = Number(bookingId);
    if (!isNaN(numId) && unitId) {
      setAssigningId(bookingId);
      try {
        await api.assignUnitToBooking(numId, unitId);
        const booking = bookings.find(b => b.id === bookingId);
        if (booking) {
          const units = await api.fetchPhysicalUnits(booking.roomId);
          const unit = units.find(u => u.id === unitId);
          if (unit) setAssignedUnits(prev => ({ ...prev, [bookingId]: unit }));
        }
      } catch {
        // best-effort
      } finally {
        setAssigningId(null);
      }
    }
  };

  const handleCheckOutConfirm = async (
    bookingId: string,
    paymentCollected: boolean,
    extra?: { paymentStatus?: 'paid' | 'credit'; specialRequests?: string; unpaidRoomOrderIds?: number[] }
  ) => {
    const numId = Number(bookingId);
    if (!isNaN(numId)) {
      if (extra?.paymentStatus) {
        await api.updateBookingStatus(numId, {
          payment_status: extra.paymentStatus,
          ...(extra.specialRequests ? { special_requests: extra.specialRequests } : {}),
        }).catch(() => {});
      } else if (paymentCollected) {
        updatePaymentStatus(bookingId, 'paid');
      }
      if (extra?.unpaidRoomOrderIds?.length) {
        await Promise.all(
          extra.unpaidRoomOrderIds.map(oid => api.updateRestaurantOrder(oid, { payment_status: 'paid' }).catch(() => null))
        );
      }
    }
    updateBookingStatus(bookingId, 'checked-out');
    // Clear any local unit assignment
    setAssignedUnits(prev => { const n = { ...prev }; delete n[bookingId]; return n; });
    setTimeout(refreshBookings, 800);
    // don't close — the modal advances to the folio step internally
  };

  const openChangeRoom = (booking: ModalBooking) => {
    setChangeRoomId(prev => prev === booking.id ? null : booking.id);
  };

  const reassignCategory = async (booking: ModalBooking, roomTypeId: number) => {
    const numId = Number(booking.id);
    if (isNaN(numId)) return;
    setChangeRoomId(null);
    setAssigningId(booking.id);
    try {
      await api.assignUnitToBooking(numId);   // backend auto-picks first free unit of the booking's room type
      // Refresh assigned unit badge
      const units = await api.fetchPhysicalUnits(roomTypeId);
      const unit = units.find(u => u.is_occupied && u.current_guest?.booking_id === numId)
        ?? units.find(u => u.is_occupied);
      if (unit) setAssignedUnits(prev => ({ ...prev, [booking.id]: unit }));
    } catch (err) {
      const e = err as { body?: { detail?: string } | string };
      const detail = typeof e?.body === 'string' ? e.body : (e?.body as { detail?: string })?.detail;
      alert(detail ?? 'Could not assign room.');
    } finally {
      setAssigningId(null);
    }
  };

  // Auto-refresh every 30s so new guest bookings appear without manual reload
  useEffect(() => {
    const id = setInterval(() => refreshBookings(), 30000);
    return () => clearInterval(id);
  }, [refreshBookings]);

  // Cross-tab: refresh immediately when a guest completes a booking
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'abh_new_booking_ts') refreshBookings();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshBookings]);

  // ── Walk-in booking form state ────────────────────────────────────────────
  const [wiRoom,     setWiRoom]     = useState(rooms[0]?.id ?? 1);
  const [wiCheckIn,  setWiCheckIn]  = useState(todayStr);
  const [wiCheckOut, setWiCheckOut] = useState(addDays(todayStr, 1));
  const [wiName,     setWiName]     = useState('');
  const [wiEmail,    setWiEmail]    = useState('');
  const [wiPhone,    setWiPhone]    = useState('');
  const [wiAdults,   setWiAdults]   = useState(1);
  const [wiKids,     setWiKids]     = useState(0);
  const [wiRequests, setWiRequests] = useState('');
  const [wiPayment,  setWiPayment]  = useState<'paid' | 'unpaid'>('paid');
  const [wiErrors,   setWiErrors]   = useState<Record<string, string>>({});

  function addDays(d: string, n: number) {
    const dt = new Date(d); dt.setDate(dt.getDate() + n);
    return dt.toISOString().split('T')[0];
  }

  function daysBetween(a: string, b: string) {
    return Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
  }

  const room = rooms.find(r => r.id === wiRoom) ?? rooms[0];
  const wiNights   = daysBetween(wiCheckIn, wiCheckOut);
  const wiSubtotal = room ? room.price * wiNights : 0;
  const wiTax      = Math.round(wiSubtotal * 0.15);
  const wiTotal    = wiSubtotal + wiTax;

  const validateWalkIn = () => {
    const e: Record<string, string> = {};
    if (!wiName.trim())  e.wiName  = 'Required';
    if (!wiEmail.trim()) e.wiEmail = 'Required';
    else if (!/\S+@\S+\.\S+/.test(wiEmail)) e.wiEmail = 'Invalid email';
    if (!wiPhone.trim()) e.wiPhone = 'Required';
    if (wiCheckOut <= wiCheckIn) e.wiCheckOut = 'Must be after check-in';
    setWiErrors(e);
    return Object.keys(e).length === 0;
  };

  const submitWalkIn = async () => {
    if (!validateWalkIn() || !room) return;
    const booking = await createBooking({
      roomId:          room.id,
      roomName:        room.name,
      roomImage:       room.imageLg,
      pricePerNight:   room.price,
      checkIn:         wiCheckIn,
      checkOut:        wiCheckOut,
      nights:          wiNights,
      totalPrice:      wiTotal,
      adults:          wiAdults,
      kids:            wiKids,
      guestId:         'walkin',
      guestName:       wiName,
      guestEmail:      wiEmail,
      guestPhone:      wiPhone,
      specialRequests: wiRequests,
      paymentStatus:   wiPayment,
    });
    // Walk-in bookings are always immediately confirmed (guest is physically present)
    updateBookingStatus(booking.id, 'confirmed');
    // Reset form
    setWiName(''); setWiEmail(''); setWiPhone(''); setWiRequests('');
    setWiAdults(1); setWiKids(0); setWiPayment('paid');
    setWiCheckIn(todayStr); setWiCheckOut(addDays(todayStr, 1));
    setShowWalkIn(false);
  };

  const wiInput = (field: string) =>
    `w-full border px-3 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors
     ${wiErrors[field] ? 'border-red-400 bg-red-50' : 'border-gray-200'}`;

  const arrivals   = bookings.filter(b => b.checkIn  === todayStr && (b.status === 'confirmed' || b.status === 'pending'));
  const departures = bookings.filter(b => b.checkOut === todayStr && (b.status === 'confirmed' || b.status === 'checked-in'));
  const inHouse    = bookings.filter(b => b.status === 'checked-in');
  const overdue    = inHouse.filter(b => b.checkOut < todayStr);
  const unpaidOrCredit = bookings.filter(b => (b.paymentStatus === 'unpaid' || b.paymentStatus === 'credit') && b.status !== 'cancelled' && b.status !== 'checked-out');

  const filtered = (list: typeof bookings) => list.filter(b => {
    const matchSearch = !search || [b.guestName, b.roomName, b.confirmationCode, b.guestPhone, b.guestEmail].some(v => (v || '').toLowerCase().includes(search.toLowerCase()));
    if (!matchSearch) return false;
    if (quickFilter === 'overdue') return b.status === 'checked-in' && b.checkOut < todayStr;
    if (quickFilter === 'unpaid') return b.paymentStatus === 'unpaid' || b.paymentStatus === 'credit';
    return true;
  });

  const Section = ({ title, items, onAction, actionLabel, actionColor, icon: Icon }:
    { title: string; items: typeof bookings; onAction: (b: typeof bookings[number]) => void; actionLabel: string; actionColor: string; icon: React.ElementType }) => (
    <div className="bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-50">
        <Icon className="text-accent" />
        <h3 className="font-primary text-lg">{title}</h3>
        <span className="ml-auto text-xs font-tertiary uppercase tracking-[2px] bg-accent/10 text-accent px-2 py-1">{items.length}</span>
      </div>
      {filtered(items).length === 0 ? (
        <p className="text-center py-8 text-gray-300 text-sm">No {title.toLowerCase()} right now</p>
      ) : (
        <div className="divide-y divide-gray-50">
          {filtered(items).map(b => {
            const assigned = assignedUnits[b.id];
            const isAssigning = assigningId === b.id;
            const showingChange = changeRoomId === b.id;
            const isInHouse = b.status === 'checked-in';

            return (
              <div key={b.id} className="flex flex-col gap-2 px-5 py-4 hover:bg-gray-50/50 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-medium text-sm">{b.guestName}</span>
                      <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-gray-100 text-gray-500">{b.confirmationCode}</span>
                      {b.paymentStatus === 'unpaid' && (
                        <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">
                          Pay on Arrival
                        </span>
                      )}
                      {b.paymentStatus === 'credit' && (
                        <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full">
                          Credit Bill
                        </span>
                      )}
                      {b.paymentStatus === 'paid' && (
                        <span className="text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                          Paid
                        </span>
                      )}
                      {isInHouse && b.checkOut < todayStr && (
                        <span className="text-[10px] font-bold uppercase tracking-[1px] px-2 py-0.5 bg-red-100 text-red-700 rounded-full">
                          Overdue Out
                        </span>
                      )}
                      {/* Assigned physical room badge */}
                      {isAssigning && (
                        <span className="flex items-center gap-1 text-[10px] font-tertiary px-2 py-0.5 bg-blue-50 text-blue-500">
                          <FaSpinner className="animate-spin text-[8px]" /> Assigning room…
                        </span>
                      )}
                      {!isAssigning && assigned && (
                        <span className="flex items-center gap-1 text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-accent/10 text-accent border border-accent/20">
                          <FaKey className="text-[8px]" /> Room {assigned.room_number}
                          {assigned.floor !== null && ` · Floor ${assigned.floor}`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">{b.roomName} · {b.nights} night{b.nights !== 1 ? 's' : ''} · {b.adults} adult{b.adults !== 1 ? 's' : ''}{b.kids ? `, ${b.kids} children` : ''}</p>
                    <p className="text-xs text-gray-400">{b.checkIn} → {b.checkOut} · <span className="font-semibold text-accent">${Number(b.totalPrice).toFixed(2)}</span></p>
                    {b.specialRequests && <p className="text-xs text-accent mt-0.5 italic">"{b.specialRequests}"</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {b.guestPhone && (
                      <a href={`tel:${b.guestPhone}`} title={`Call ${b.guestPhone}`}
                        className="flex items-center gap-1 border border-gray-200 text-gray-500 text-[10px] font-bold px-2.5 py-2 hover:border-emerald-400 hover:text-emerald-600 transition-colors rounded">
                        📞
                      </a>
                    )}
                    {isInHouse && (
                      <button
                        onClick={() => openChangeRoom(b)}
                        className="flex items-center gap-1.5 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-[10px] px-3 py-2 hover:border-accent hover:text-accent transition-colors"
                      >
                        <FaKey className="text-[9px]" /> {assigned ? 'Change Room' : 'Assign Room'}
                      </button>
                    )}
                    {/* Folio charges button */}
                    <button
                      onClick={() => toggleFolio(b.id)}
                      className={`flex items-center gap-1.5 font-tertiary uppercase tracking-[2px] text-[10px] px-3 py-2 border transition-colors
                        ${openFolioId === b.id
                          ? 'border-amber-400 bg-amber-50 text-amber-700'
                          : 'border-gray-200 text-gray-500 hover:border-amber-400 hover:text-amber-600'}`}
                    >
                      <span className="text-[10px]">💰</span>
                      Folio
                      {(folioCharges[b.id]?.length ?? 0) > 0 && (
                        <span className="ml-0.5 bg-amber-500 text-white text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                          {folioCharges[b.id].length}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => onAction(b)}
                      className={`${actionColor} text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2 hover:opacity-90 transition-opacity flex items-center gap-1.5`}
                    >
                      {actionLabel}
                    </button>
                  </div>
                </div>

                {/* Change Room dropdown — staff picks a category, backend auto-assigns a unit */}
                {showingChange && (
                  <div className="bg-gray-50 border border-gray-200 px-3 py-2.5 text-xs">
                    <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-2">
                      Select room category to reassign
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {rooms.map(r => (
                        <button
                          key={r.id}
                          onClick={() => reassignCategory(b, r.id)}
                          className={`flex items-center gap-1.5 font-tertiary uppercase tracking-[1.5px] text-[10px] px-3 py-1.5 transition-colors border
                            ${r.id === b.roomId
                              ? 'border-accent bg-accent text-white'
                              : 'border-gray-200 bg-white text-gray-600 hover:border-accent hover:text-accent'}`}
                        >
                          <FaBed className="text-[8px]" />
                          {r.name}
                          {r.id === b.roomId && <span className="text-[8px] opacity-70 ml-0.5">(current)</span>}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setChangeRoomId(null)}
                      className="mt-2 text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      × Close
                    </button>
                  </div>
                )}

                {/* ── Folio Charges Panel ── */}
                {openFolioId === b.id && (
                  <div className="bg-amber-50/60 border border-amber-200 px-4 py-4 space-y-4">

                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-tertiary uppercase tracking-[2px] text-amber-700 font-bold">
                          💰 Billing & Folio Charges
                        </p>
                        <p className="text-[10px] text-amber-600 mt-0.5">{b.guestName} · {b.confirmationCode}</p>
                      </div>
                      <button
                        onClick={() => toggleFolio(b.id)}
                        className="text-amber-400 hover:text-amber-700 text-lg transition-colors"
                      >×</button>
                    </div>

                    {/* Existing charges list */}
                    <div>
                      {/* Base room charge */}
                      <div className="bg-white border border-amber-100 divide-y divide-amber-50">
                        <div className="flex items-center justify-between px-3 py-2 text-xs">
                          <div className="flex items-center gap-2 text-gray-500">
                            <span>🛏️</span>
                            <span>Room charge · {b.nights} night{b.nights !== 1 ? 's' : ''} ({b.roomName})</span>
                          </div>
                          <span className="font-semibold text-gray-700">${(b.totalPrice / 1.15).toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 text-xs">
                          <span className="text-gray-400 pl-6">Tax & Service (15%)</span>
                          <span className="text-gray-400">${(b.totalPrice - b.totalPrice / 1.15).toFixed(2)}</span>
                        </div>

                        {/* Extra charges */}
                        {(folioCharges[b.id] ?? []).map(charge => (
                          <div key={charge.id} className="flex items-center justify-between px-3 py-2 text-xs group">
                            <div className="flex items-center gap-2 text-gray-600">
                              <span>{CHARGE_PRESETS.find(p => p.category === charge.category)?.icon ?? '📋'}</span>
                              <div>
                                <span className="font-medium">{charge.description}</span>
                                <span className="text-gray-400 ml-1.5 text-[10px]">· {charge.category} · {charge.addedAt}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-amber-700">${charge.amount.toFixed(2)}</span>
                              <button
                                onClick={() => removeCharge(b.id, charge.id)}
                                className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 text-[10px]"
                              >✕</button>
                            </div>
                          </div>
                        ))}

                        {/* Running total */}
                        <div className="flex items-center justify-between px-3 py-2.5 bg-amber-100/60">
                          <span className="text-[11px] font-tertiary uppercase tracking-[2px] text-amber-800 font-bold">
                            Total Folio
                          </span>
                          <span className="font-primary text-lg text-amber-800 font-bold">
                            ${(b.totalPrice + (folioCharges[b.id] ?? []).reduce((s, c) => s + c.amount, 0)).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Add new charge */}
                    <div className="bg-white border border-amber-200 px-3 py-3 space-y-2.5">
                      <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-amber-600 font-bold mb-1">
                        + Add Charge
                      </p>

                      {/* Category dropdown */}
                      <div>
                        <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Charge Type</label>
                        <select
                          value={newCategory}
                          onChange={e => { setNewCategory(e.target.value); setChargeErr(null); }}
                          className="w-full border border-gray-200 px-2.5 py-2 text-xs focus:outline-none focus:border-amber-400 bg-white transition-colors"
                        >
                          {CHARGE_PRESETS.map(p => (
                            <option key={p.category} value={p.category}>
                              {p.icon} {p.category}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Description + Amount side by side */}
                      <div className="grid grid-cols-5 gap-2">
                        <div className="col-span-3">
                          <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Description</label>
                          <input
                            value={newDesc}
                            onChange={e => { setNewDesc(e.target.value); setChargeErr(null); }}
                            placeholder={`e.g. ${newCategory} details…`}
                            className="w-full border border-gray-200 px-2.5 py-2 text-xs focus:outline-none focus:border-amber-400 transition-colors"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1">Amount (USD)</label>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={newAmount}
                            onChange={e => { setNewAmount(e.target.value); setChargeErr(null); }}
                            placeholder="0.00"
                            className="w-full border border-gray-200 px-2.5 py-2 text-xs focus:outline-none focus:border-amber-400 transition-colors"
                          />
                        </div>
                      </div>

                      {chargeErr && <p className="text-[10px] text-red-500">{chargeErr}</p>}

                      <button
                        onClick={() => addCharge(b.id)}
                        className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-tertiary uppercase tracking-[2px] text-[10px] px-4 py-2 transition-colors"
                      >
                        <span>+</span> Add to Folio
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Search + Quick Filters + Walk-in button */}
      <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 items-start sm:items-center flex-1 w-full">
          <div className="relative flex-1 max-w-sm w-full">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search guest, room, phone or code..."
              className="w-full border border-gray-200 rounded-lg pl-10 pr-8 py-2 text-sm focus:outline-none focus:border-accent" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                <FaTimes className="text-xs" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {([
              ['all',        `All (${arrivals.length + departures.length + inHouse.length})`],
              ['inhouse',    `In House (${inHouse.length})`],
              ['overdue',    `Overdue (${overdue.length})`],
              ['unpaid',     `Unpaid / Credit (${unpaidOrCredit.length})`],
              ['arrivals',   `Arrivals (${arrivals.length})`],
              ['departures', `Departures (${departures.length})`],
            ] as const).map(([id, label]) => (
              <button key={id} onClick={() => setQuickFilter(id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                  quickFilter === id
                    ? (id === 'overdue' ? 'bg-red-600 text-white border-red-600' : 'bg-accent text-white border-accent')
                    : 'bg-white text-gray-500 border-gray-200 hover:border-accent hover:text-accent'
                }`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => setShowWalkIn(o => !o)}
          className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 rounded-lg hover:bg-accent-hover transition-colors shrink-0"
        >
          <FaPlus className="text-[10px]" /> Walk-in Booking
        </button>
      </div>

      {/* ── Walk-in booking form ─────────────────────────────────────────── */}
      {showWalkIn && (
        <div className="bg-white shadow-sm border-l-4 border-accent p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-primary text-xl">New Walk-in Booking</h3>
            <button onClick={() => setShowWalkIn(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
              <FaTimes />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            {/* Room */}
            <div className="lg:col-span-1">
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Room *</label>
              <select value={wiRoom} onChange={e => setWiRoom(+e.target.value)}
                className="w-full border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {rooms.map(r => (
                  <option key={r.id} value={r.id}>{r.name} — ${r.price}/night</option>
                ))}
              </select>
            </div>

            {/* Check-in */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Check-In *</label>
              <input type="date" value={wiCheckIn} onChange={e => setWiCheckIn(e.target.value)}
                className={wiInput('wiCheckIn')} />
            </div>

            {/* Check-out */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Check-Out *</label>
              <input type="date" value={wiCheckOut} min={addDays(wiCheckIn, 1)} onChange={e => setWiCheckOut(e.target.value)}
                className={wiInput('wiCheckOut')} />
              {wiErrors.wiCheckOut && <p className="text-red-500 text-xs mt-1">{wiErrors.wiCheckOut}</p>}
            </div>

            {/* Guest name */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Guest Full Name *</label>
              <input value={wiName} onChange={e => setWiName(e.target.value)} placeholder="Full name"
                className={wiInput('wiName')} />
              {wiErrors.wiName && <p className="text-red-500 text-xs mt-1">{wiErrors.wiName}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Email *</label>
              <input type="email" value={wiEmail} onChange={e => setWiEmail(e.target.value)} placeholder="guest@email.com"
                className={wiInput('wiEmail')} />
              {wiErrors.wiEmail && <p className="text-red-500 text-xs mt-1">{wiErrors.wiEmail}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Phone *</label>
              <input type="tel" value={wiPhone} onChange={e => setWiPhone(e.target.value)} placeholder="+251..."
                className={wiInput('wiPhone')} />
              {wiErrors.wiPhone && <p className="text-red-500 text-xs mt-1">{wiErrors.wiPhone}</p>}
            </div>

            {/* Adults */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Adults</label>
              <select value={wiAdults} onChange={e => setWiAdults(+e.target.value)}
                className="w-full border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {[1,2,3,4].map(n => <option key={n} value={n}>{n} Adult{n>1?'s':''}</option>)}
              </select>
            </div>

            {/* Kids */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Children</label>
              <select value={wiKids} onChange={e => setWiKids(+e.target.value)}
                className="w-full border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {[0,1,2,3].map(n => <option key={n} value={n}>{n === 0 ? 'None' : `${n} Child${n>1?'ren':''}`}</option>)}
              </select>
            </div>

            {/* Payment status */}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Payment</label>
              <select value={wiPayment} onChange={e => setWiPayment(e.target.value as 'paid' | 'unpaid')}
                className="w-full border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                <option value="paid">Paid Now (cash / card)</option>
                <option value="unpaid">Pending (pay later)</option>
              </select>
            </div>

            {/* Special requests */}
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Special Requests</label>
              <input value={wiRequests} onChange={e => setWiRequests(e.target.value)}
                placeholder="Dietary needs, room preferences, accessibility..."
                className="w-full border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
          </div>

          {/* Price summary */}
          <div className="bg-[#faf8f5] border border-accent/20 px-5 py-4 mb-5 flex flex-wrap gap-6 text-sm">
            {[
              ['Room',    room?.name ?? '—'],
              ['Nights',  String(wiNights)],
              ['Subtotal',`$${wiSubtotal}`],
              ['Tax 15%', `$${wiTax}`],
              ['Total',   `$${wiTotal}`],
            ].map(([l,v]) => (
              <div key={l}>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-0.5">{l}</p>
                <p className={`font-primary text-base ${l==='Total'?'text-accent':''}`}>{v}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={submitWalkIn}
              className="bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-8 py-3 hover:bg-accent-hover transition-colors flex items-center gap-2">
              <FaCheck className="text-[10px]" /> Create Booking
            </button>
            <button onClick={() => { setShowWalkIn(false); setWiErrors({}); }}
              className="border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {(quickFilter === 'all' || quickFilter === 'arrivals') && (
        <Section title={`Arrivals Today (${todayStr})`} items={arrivals}
          onAction={b => setCheckInTarget(b)}
          actionLabel="Check In" actionColor="bg-green-500" icon={FaSignInAlt} />
      )}

      {(quickFilter === 'all' || quickFilter === 'departures') && (
        <Section title={`Departures Today (${todayStr})`} items={departures}
          onAction={b => setCheckOutTarget(b)}
          actionLabel="Check Out" actionColor="bg-blue-500" icon={FaSignOutAlt} />
      )}

      {(quickFilter === 'all' || quickFilter === 'inhouse' || quickFilter === 'overdue' || quickFilter === 'unpaid') && (
        <Section title={quickFilter === 'overdue' ? 'Overdue Check-Outs' : quickFilter === 'unpaid' ? 'Unpaid & Credit Bill In-House' : 'Currently In House'} items={inHouse}
          onAction={b => setCheckOutTarget(b)}
          actionLabel="Check Out" actionColor="bg-blue-500" icon={FaBed} />
      )}

      {/* ── Check-In Modal ── */}
      {checkInTarget && (
        <CheckInModal
          booking={{ ...checkInTarget, roomId: checkInTarget.roomId }}
          onClose={() => setCheckInTarget(null)}
          onConfirm={(_arrivalTime, paymentCollected, _sig, unitId) =>
            handleCheckInConfirm(checkInTarget.id, paymentCollected, unitId)
          }
        />
      )}

      {/* ── Check-Out Modal ── */}
      {checkOutTarget && (
        <CheckOutModal
          booking={checkOutTarget}
          onClose={() => setCheckOutTarget(null)}
          onConfirm={(_departureTime, paymentCollected, extra) =>
            handleCheckOutConfirm(checkOutTarget.id, paymentCollected, extra)
          }
        />
      )}
    </div>
  );
}

// ── Housekeeping tab ──────────────────────────────────────────────────────────
function Housekeeping() {
  const [tasks, setTasksRaw] = useState<HousekeepingTask[]>(() => {
    try {
      const cached = localStorage.getItem('abh_hk');
      if (cached) {
        const p = JSON.parse(cached);
        if (Array.isArray(p) && p.length > 0 && 'roomName' in p[0]) {
          localStorage.removeItem('abh_hk'); return SEED_HK;
        }
      }
    } catch { /**/ }
    return loadLocal('abh_hk', SEED_HK);
  });
  const [statusFilter, setStatusFilter] = useState<HousekeepingStatus | 'all'>('all');
  const [catFilter,    setCatFilter]    = useState<RoomCategory | 'all'>('all');
  const [search,       setSearch]       = useState('');
  const [editNotes,    setEditNotes]    = useState<string | null>(null);
  const [notesVal,     setNotesVal]     = useState('');
  const setTasks = (fn: (prev: HousekeepingTask[]) => HousekeepingTask[]) => {
    setTasksRaw(prev => { const next = fn(prev); saveLocal('abh_hk', next); return next; });
  };
  const updateStatus = (id: string, s: HousekeepingStatus) =>
    setTasks(p => p.map(t => t.id === id ? { ...t, status: s, updatedAt: now() } : t));
  const saveNotes = (id: string) => {
    setTasks(p => p.map(t => t.id === id ? { ...t, notes: notesVal, updatedAt: now() } : t));
    setEditNotes(null);
  };
  const ALL_S: HousekeepingStatus[] = ['dirty','checkout','cleaning','clean','inspected','out-of-order'];
  const ALL_C: RoomCategory[] = ['Standard','Twin','Delux','Family','Suite','Executive','Presidential'];
  const shown = tasks.filter(t =>
    (statusFilter === 'all' || t.status === statusFilter) &&
    (catFilter === 'all' || t.category === catFilter) &&
    (!search || t.roomNo.includes(search) || t.category.toLowerCase().includes(search.toLowerCase()) || t.notes.toLowerCase().includes(search.toLowerCase()))
  );
  const counts = ALL_S.reduce((a, s) => { a[s] = tasks.filter(t => t.status === s).length; return a; }, {} as Record<HousekeepingStatus,number>);
  const priBadge = (p: HousekeepingPriority) =>
    p === 'vip'  ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' :
    p === 'rush' ? 'bg-orange-100 text-orange-600 border border-orange-300' :
                   'bg-gray-100 text-gray-400 border border-gray-200';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setStatusFilter('all')}
          className={'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ' + (statusFilter==='all' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300')}>
          All Rooms <span className={'px-1.5 py-0.5 rounded-full text-[10px] ' + (statusFilter==='all' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500')}>{tasks.length}</span>
        </button>
        {ALL_S.map(s => {
          const m = HK_META[s]; const active = statusFilter === s;
          return (
            <button key={s} onClick={() => setStatusFilter(active ? 'all' : s)}
              className={'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ' + (active ? m.bg+' '+m.text+' '+m.border+' shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300')}>
              <span className={m.dot+' w-2 h-2 rounded-full'} />
              {m.label} <span className={'px-1.5 py-0.5 rounded-full text-[10px] '+(active?'bg-white/30':counts[s]>0?m.bg+' '+m.text:'bg-gray-100 text-gray-400')}>{counts[s]}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-[10px]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Room no., type, notes..."
            className="border border-gray-200 rounded-xl pl-8 pr-8 py-2 text-xs focus:outline-none focus:border-accent w-52" />
          {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"><FaTimes className="text-[9px]" /></button>}
        </div>
        <div className="flex flex-wrap gap-1">
          <button onClick={() => setCatFilter('all')} className={'px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all '+(catFilter==='all'?'bg-gray-800 text-white border-gray-800':'bg-white text-gray-400 border-gray-200 hover:border-gray-300')}>All</button>
          {ALL_C.map(c => (
            <button key={c} onClick={() => setCatFilter(catFilter===c?'all':c)}
              className={'px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all '+(catFilter===c?'bg-gray-800 text-white border-gray-800':CAT_COLORS[c]+' border-transparent hover:border-gray-300')}>{c}</button>
          ))}
        </div>
        <p className="text-xs text-gray-400 ml-auto">{shown.length} room{shown.length!==1?'s':''}</p>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-left">
                {['Room','Floor','Category','Priority','Status','Notes','Updated','Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-xs text-gray-300">No rooms match</td></tr>
              )}
              {shown.map((t, i) => {
                const m = HK_META[t.status];
                return (
                  <tr key={t.id} className={'border-t border-gray-50 hover:bg-gray-50/60 transition-colors '+(i%2===0?'':' bg-gray-50/30')}>
                    <td className="px-4 py-3 whitespace-nowrap"><span className="font-primary text-lg font-bold text-gray-800">{t.roomNo}</span></td>
                    <td className="px-4 py-3 text-xs text-gray-400">Floor {t.roomNo.charAt(0)}</td>
                    <td className="px-4 py-3"><span className={CAT_COLORS[t.category]+' text-[10px] font-bold px-2 py-1 rounded-lg'}>{t.category}</span></td>
                    <td className="px-4 py-3"><span className={priBadge(t.priority)+' text-[9px] font-bold px-2 py-1 rounded-lg uppercase'}>{t.priority}</span></td>
                    <td className="px-4 py-3">
                      <select value={t.status} onChange={e => updateStatus(t.id, e.target.value as HousekeepingStatus)}
                        className={m.bg+' '+m.text+' '+m.border+' text-[10px] font-bold px-2 py-1.5 rounded-lg border cursor-pointer focus:outline-none'}>
                        {ALL_S.map(s => <option key={s} value={s}>{HK_META[s].label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 max-w-[160px]">
                      {editNotes === t.id ? (
                        <div className="flex gap-1">
                          <input value={notesVal} onChange={e => setNotesVal(e.target.value)}
                            onKeyDown={e => { if(e.key==='Enter') saveNotes(t.id); if(e.key==='Escape') setEditNotes(null); }}
                            autoFocus className="flex-1 text-xs border border-accent/40 rounded-lg px-2 py-1 focus:outline-none" placeholder="Notes..." />
                          <button onClick={() => saveNotes(t.id)} className="text-green-500"><FaCheck className="text-[10px]" /></button>
                          <button onClick={() => setEditNotes(null)} className="text-gray-300"><FaTimes className="text-[10px]" /></button>
                        </div>
                      ) : (
                        <button onClick={() => { setEditNotes(t.id); setNotesVal(t.notes); }}
                          className="text-left text-xs text-gray-400 hover:text-gray-700 truncate w-full">
                          {t.notes || <span className="italic text-gray-200">add note...</span>}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[10px] text-gray-300 whitespace-nowrap">{t.updatedAt}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {(t.status==='dirty'||t.status==='checkout') && <button onClick={() => updateStatus(t.id,'cleaning')}  className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100">Cleaning</button>}
                      {t.status==='cleaning' && <button onClick={() => updateStatus(t.id,'clean')}     className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-green-50 text-green-600 border border-green-200 hover:bg-green-100">Clean</button>}
                      {t.status==='clean'    && <button onClick={() => updateStatus(t.id,'inspected')} className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-purple-50 text-purple-600 border border-purple-200 hover:bg-purple-100">Inspect</button>}
                      {t.status==='inspected'&& <span className="text-[10px] text-green-500 font-bold flex items-center gap-1"><FaCheck className="text-[9px]" /> Ready</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Maintenance tab ───────────────────────────────────────────────────────────
function Maintenance() {
  const [tickets, setTicketsRaw] = useState<MaintenanceTicket[]>(() => loadLocal('abh_mt', SEED_MT));
  const [adding, setAdding]      = useState(false);

  const setTickets = (fn: (prev: MaintenanceTicket[]) => MaintenanceTicket[]) => {
    setTicketsRaw(prev => { const next = fn(prev); saveLocal('abh_mt', next); return next; });
  };
  const [newT, setNewT]       = useState({ roomName: '', issue: '', description: '', priority: 'medium' as MaintenancePriority, assignedTo: MAINTENANCE_STAFF[0] });

  const update = (id: string, patch: Partial<MaintenanceTicket>) =>
    setTickets(p => p.map(t => t.id === id ? { ...t, ...patch } : t));

  const addTicket = () => {
    if (!newT.issue) return;
    setTickets(p => [{ id: genId(), roomId: null, roomName: newT.roomName || 'General Area', issue: newT.issue, description: newT.description, status: 'open', priority: newT.priority, reportedBy: 'Front Desk', assignedTo: newT.assignedTo, createdAt: today(), resolvedAt: null }, ...p]);
    setNewT({ roomName: '', issue: '', description: '', priority: 'medium', assignedTo: MAINTENANCE_STAFF[0] });
    setAdding(false);
  };

  const open = tickets.filter(t => t.status === 'open' || t.status === 'in-progress');
  const resolved = tickets.filter(t => t.status === 'resolved' || t.status === 'deferred');

  const TicketRow = ({ t }: { t: MaintenanceTicket }) => (
    <div className={`bg-white shadow-sm p-5 border-l-4 ${t.priority === 'urgent' ? 'border-red-500' : t.priority === 'high' ? 'border-orange-400' : t.priority === 'medium' ? 'border-blue-400' : 'border-gray-200'}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 ${MT_PRI[t.priority]}`}>{t.priority}</span>
            <span className="font-medium text-sm">{t.issue}</span>
            <span className="text-xs text-gray-400">{t.roomName}</span>
          </div>
          <p className="text-xs text-gray-500 mb-2">{t.description}</p>
          <div className="flex flex-wrap gap-4 text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400">
            <span>Reported by: {t.reportedBy}</span>
            <span>Assigned: {t.assignedTo}</span>
            <span>Date: {t.createdAt}</span>
            {t.resolvedAt && <span className="text-green-600">Resolved: {t.resolvedAt}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <select value={t.status} onChange={e => update(t.id, { status: e.target.value as MaintenanceStatus, resolvedAt: e.target.value === 'resolved' ? now() : null })}
            className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-1.5 border-0 cursor-pointer focus:outline-none ${MT_COLORS[t.status]}`}>
            {(['open','in-progress','resolved','deferred'] as MaintenanceStatus[]).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={t.assignedTo} onChange={e => update(t.id, { assignedTo: e.target.value })}
            className="text-xs border border-gray-200 px-2 py-1 focus:outline-none focus:border-accent bg-white">
            {MAINTENANCE_STAFF.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-4 text-sm">
          <span className="text-red-500 font-semibold">{open.length} open</span>
          <span className="text-green-500 font-semibold">{resolved.length} resolved</span>
        </div>
        <button onClick={() => setAdding(true)}
          className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent-hover transition-colors">
          <FaPlus /> New Ticket
        </button>
      </div>

      {adding && (
        <div className="bg-white shadow-sm p-6 mb-6 border-l-4 border-accent">
          <h4 className="font-primary text-lg mb-4">New Maintenance Ticket</h4>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            {[['Location/Room', 'roomName',''],['Issue Title *','issue',''],['Description','description','']].map(([l,k,ph]) => (
              <div key={k} className={k === 'description' ? 'col-span-2' : ''}>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{l}</label>
                <input value={(newT as any)[k]} onChange={e => setNewT(f => ({...f, [k]: e.target.value}))} placeholder={ph as string}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
              </div>
            ))}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Priority</label>
              <select value={newT.priority} onChange={e => setNewT(f => ({...f, priority: e.target.value as MaintenancePriority}))}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {['low','medium','high','urgent'].map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Assign To</label>
              <select value={newT.assignedTo} onChange={e => setNewT(f => ({...f, assignedTo: e.target.value}))}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {MAINTENANCE_STAFF.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={addTicket} className="bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-accent-hover">Submit</button>
            <button onClick={() => setAdding(false)} className="border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-gray-50">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3 mb-6">
        <h4 className="font-primary text-lg text-red-500 flex items-center gap-2">
          <FaExclamationTriangle className="text-sm" /> Open Tickets ({open.length})
        </h4>
        {open.map(t => <TicketRow key={t.id} t={t} />)}
        {open.length === 0 && <p className="text-center py-6 text-gray-300 text-sm bg-white shadow-sm">No open tickets.</p>}
      </div>
      <div className="space-y-3">
        <h4 className="font-primary text-lg text-green-500 flex items-center gap-2">
          <FaCheck className="text-sm" /> Resolved ({resolved.length})
        </h4>
        {resolved.map(t => <TicketRow key={t.id} t={t} />)}
      </div>
    </div>
  );
}

// ── Room Service tab ──────────────────────────────────────────────────────────
function RoomService() {
  const { rooms } = useRoomContext();
  const [orders, setOrdersRaw] = useState<RoomServiceOrder[]>(() => loadLocal('abh_rs', SEED_RS));
  const [adding, setAdding] = useState(false);

  const setOrders = (fn: (prev: RoomServiceOrder[]) => RoomServiceOrder[]) => {
    setOrdersRaw(prev => { const next = fn(prev); saveLocal('abh_rs', next); return next; });
  };
  const [newO, setNewO] = useState({ roomId: 1, guestName: '', items: '', totalAmount: 0, notes: '' });

  const update = (id: string, status: RoomServiceStatus) =>
    setOrders(p => p.map(o => o.id === id ? { ...o, status } : o));

  const addOrder = () => {
    if (!newO.guestName || !newO.items) return;
    const room = rooms.find(r => r.id === newO.roomId);
    setOrders(p => [{ id: genId(), roomId: newO.roomId, roomName: room?.name ?? '', guestName: newO.guestName, items: newO.items, totalAmount: newO.totalAmount, status: 'new', notes: newO.notes, createdAt: now() }, ...p]);
    setNewO({ roomId: 1, guestName: '', items: '', totalAmount: 0, notes: '' });
    setAdding(false);
  };

  const active   = orders.filter(o => o.status === 'new' || o.status === 'preparing');
  const archived = orders.filter(o => o.status === 'delivered' || o.status === 'cancelled');

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-4 text-sm">
          <span className="text-yellow-600 font-semibold">{orders.filter(o=>o.status==='new').length} new</span>
          <span className="text-blue-600 font-semibold">{orders.filter(o=>o.status==='preparing').length} preparing</span>
        </div>
        <button onClick={() => setAdding(true)}
          className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent-hover transition-colors">
          <FaPlus /> New Order
        </button>
      </div>

      {adding && (
        <div className="bg-white shadow-sm p-6 mb-6 border-l-4 border-accent">
          <h4 className="font-primary text-lg mb-4">New Room Service Order</h4>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Room</label>
              <select value={newO.roomId} onChange={e => setNewO(f => ({...f, roomId: +e.target.value}))}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Guest Name</label>
              <input value={newO.guestName} onChange={e => setNewO(f => ({...f, guestName: e.target.value}))}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Items Ordered</label>
              <input value={newO.items} onChange={e => setNewO(f => ({...f, items: e.target.value}))} placeholder="e.g. 1x Club Sandwich, 1x Coffee"
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Total ($)</label>
              <input
                type="text"
                inputMode="decimal"
                value={String(newO.totalAmount)}
                onFocus={e => e.target.select()}
                onChange={e => {
                  const raw = e.target.value.replace(/[^0-9.]/g, '');
                  setNewO(f => ({...f, totalAmount: raw === '' ? 0 : parseFloat(raw) || 0}));
                }}
                onBlur={e => {
                  const n = parseFloat(e.target.value);
                  setNewO(f => ({...f, totalAmount: isNaN(n) ? 0 : Math.max(0, n)}));
                }}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Notes</label>
              <input value={newO.notes} onChange={e => setNewO(f => ({...f, notes: e.target.value}))} placeholder="Dietary requirements..."
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={addOrder} className="bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-accent-hover">Add Order</button>
            <button onClick={() => setAdding(false)} className="border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-gray-50">Cancel</button>
          </div>
        </div>
      )}

      {/* Active orders */}
      <div className="space-y-4 mb-8">
        <h4 className="font-primary text-lg">Active Orders ({active.length})</h4>
        {active.length === 0 ? <p className="text-center py-8 bg-white shadow-sm text-gray-300 text-sm">No active orders</p> : active.map(o => (
          <div key={o.id} className="bg-white shadow-sm p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 ${RS_COLORS[o.status]}`}>{o.status}</span>
                <span className="font-medium text-sm">{o.roomName}</span>
                <span className="text-xs text-gray-400">{o.guestName}</span>
                <span className="text-xs text-gray-300">{o.createdAt}</span>
              </div>
              <p className="text-xs text-gray-600 mb-1">{o.items}</p>
              {o.notes && <p className="text-xs text-accent italic">{o.notes}</p>}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-accent font-semibold">${o.totalAmount}</span>
              {o.status === 'new' && <button onClick={() => update(o.id,'preparing')} className="bg-blue-500 text-white text-xs font-tertiary uppercase tracking-[2px] px-3 py-1.5 hover:bg-blue-600">Preparing</button>}
              {o.status === 'preparing' && <button onClick={() => update(o.id,'delivered')} className="bg-green-500 text-white text-xs font-tertiary uppercase tracking-[2px] px-3 py-1.5 hover:bg-green-600">Delivered</button>}
              <button onClick={() => update(o.id,'cancelled')} className="text-red-400 hover:text-red-600 transition-colors"><FaTimes /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Archived */}
      {archived.length > 0 && (
        <div>
          <h4 className="font-primary text-lg text-gray-400 mb-3">Completed / Cancelled</h4>
          <div className="space-y-2">
            {archived.map(o => (
              <div key={o.id} className="bg-gray-50 px-5 py-3 flex items-center justify-between gap-4 text-sm text-gray-500">
                <div className="flex gap-3 flex-wrap">
                  <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 ${RS_COLORS[o.status]}`}>{o.status}</span>
                  <span>{o.roomName}</span>
                  <span>{o.items.slice(0,50)}</span>
                </div>
                <span className="font-semibold text-accent shrink-0">${o.totalAmount}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Concierge tab ─────────────────────────────────────────────────────────────
function Concierge() {
  const [requests, setRequestsRaw] = useState<ConciergeRequest[]>(() => loadLocal('abh_cr', SEED_CR));
  const [adding, setAdding]        = useState(false);

  const setRequests = (fn: (prev: ConciergeRequest[]) => ConciergeRequest[]) => {
    setRequestsRaw(prev => { const next = fn(prev); saveLocal('abh_cr', next); return next; });
  };
  const [newR, setNewR]         = useState({ guestName: '', roomName: '', type: '', description: '', dueBy: '', assignedTo: CONCIERGE_STAFF[0] });

  const update = (id: string, patch: Partial<ConciergeRequest>) =>
    setRequests(p => p.map(r => r.id === id ? { ...r, ...patch } : r));

  const addRequest = () => {
    if (!newR.guestName || !newR.type) return;
    setRequests(p => [{ id: genId(), guestName: newR.guestName, roomName: newR.roomName, type: newR.type, description: newR.description, status: 'pending', assignedTo: newR.assignedTo, createdAt: now(), dueBy: newR.dueBy }, ...p]);
    setNewR({ guestName: '', roomName: '', type: '', description: '', dueBy: '', assignedTo: CONCIERGE_STAFF[0] });
    setAdding(false);
  };

  const TYPES = ['Airport Transfer','Restaurant Reservation','Spa Booking','Tour Arrangement','Special Decoration','Car Rental','Ticket Booking','Laundry','Wake-Up Call','Other'];
  const active   = requests.filter(r => r.status === 'pending' || r.status === 'in-progress');
  const archived = requests.filter(r => r.status === 'completed' || r.status === 'cancelled');

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-4 text-sm">
          <span className="text-yellow-600 font-semibold">{requests.filter(r=>r.status==='pending').length} pending</span>
          <span className="text-blue-600 font-semibold">{requests.filter(r=>r.status==='in-progress').length} in progress</span>
        </div>
        <button onClick={() => setAdding(true)}
          className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent-hover transition-colors">
          <FaPlus /> New Request
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="bg-white shadow-sm p-6 mb-6 border-l-4 border-accent">
          <h4 className="font-primary text-lg mb-4">New Concierge Request</h4>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            {[['Guest Name *','guestName'],['Room','roomName'],['Due By','dueBy']].map(([l,k]) => (
              <div key={k}>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{l}</label>
                <input value={(newR as any)[k]} onChange={e => setNewR(f=>({...f,[k]:e.target.value}))}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
              </div>
            ))}
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Request Type *</label>
              <select value={newR.type} onChange={e => setNewR(f=>({...f,type:e.target.value}))}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                <option value="">Select type...</option>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
              <input value={newR.description} onChange={e => setNewR(f=>({...f,description:e.target.value}))} placeholder="Details..."
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Assign To</label>
              <select value={newR.assignedTo} onChange={e => setNewR(f=>({...f,assignedTo:e.target.value}))}
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                {CONCIERGE_STAFF.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={addRequest} className="bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-accent-hover">Add Request</button>
            <button onClick={() => setAdding(false)} className="border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[3px] text-xs px-6 py-2.5 hover:bg-gray-50">Cancel</button>
          </div>
        </div>
      )}

      {/* Active requests */}
      <div className="space-y-3 mb-8">
        <h4 className="font-primary text-lg">Active Requests ({active.length})</h4>
        {active.length === 0
          ? <p className="text-center py-8 bg-white shadow-sm text-gray-300 text-sm">No active requests</p>
          : active.map(r => (
            <div key={r.id} className="bg-white shadow-sm p-5">
              <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 ${CR_COLORS[r.status]}`}>{r.status}</span>
                    <span className="font-medium text-sm">{r.type}</span>
                    <span className="text-xs text-gray-400">{r.guestName}{r.roomName ? ` · ${r.roomName}` : ''}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">{r.description}</p>
                  <div className="flex flex-wrap gap-4 text-[10px] font-tertiary uppercase tracking-[1px] text-gray-300">
                    <span>Logged: {r.createdAt}</span>
                    {r.dueBy && <span className="text-orange-500">Due: {r.dueBy}</span>}
                    <span>Assigned: {r.assignedTo}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select value={r.assignedTo} onChange={e => update(r.id,{assignedTo:e.target.value})}
                    className="text-xs border border-gray-200 px-2 py-1.5 focus:outline-none focus:border-accent bg-white">
                    {CONCIERGE_STAFF.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {r.status === 'pending' && (
                    <button onClick={() => update(r.id,{status:'in-progress'})}
                      className="bg-blue-500 text-white text-xs font-tertiary uppercase tracking-[2px] px-3 py-1.5 hover:bg-blue-600">Start</button>
                  )}
                  <button onClick={() => update(r.id,{status:'completed'})}
                    className="bg-green-500 text-white text-xs font-tertiary uppercase tracking-[2px] px-3 py-1.5 hover:bg-green-600 flex items-center gap-1">
                    <FaCheck className="text-[9px]" /> Done
                  </button>
                  <button onClick={() => update(r.id,{status:'cancelled'})} className="text-red-400 hover:text-red-600 transition-colors"><FaTimes /></button>
                </div>
              </div>
            </div>
          ))
        }
      </div>

      {/* Archived */}
      {archived.length > 0 && (
        <div>
          <h4 className="font-primary text-lg text-gray-400 mb-3">Completed / Cancelled ({archived.length})</h4>
          <div className="space-y-2">
            {archived.map(r => (
              <div key={r.id} className="bg-gray-50 px-5 py-3 flex items-center gap-4 text-sm text-gray-400">
                <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 shrink-0 ${CR_COLORS[r.status]}`}>{r.status}</span>
                <span className="font-medium text-gray-600">{r.type}</span>
                <span>{r.guestName}</span>
                <span className="text-xs hidden sm:block">{r.description.slice(0,60)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Live Chat tab (staff replies to guest messages) ───────────────────────────
function LiveChatAdmin() {
  const { sessions, sendAsStaff, markRead, closeSession, typing, setTyping, totalUnread } = useChat();
  const { currentAdmin } = useBooking();
  const staffName = currentAdmin?.name ?? 'Staff';

  const [activeId, setActiveId]   = useState<string | null>(null);
  const [reply,    setReply]      = useState('');
  const bottomRef = React.useRef<HTMLDivElement>(null);

  // Open sessions with most recent activity first
  const openSessions = [...sessions]
    .filter(s => s.isOpen)
    .sort((a, b) => b.messages.length - a.messages.length);

  const active = openSessions.find(s => s.id === activeId) ?? openSessions[0] ?? null;

  // Auto-scroll when messages change
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages.length]);

  // Mark as read when admin selects a session
  React.useEffect(() => {
    if (active) markRead(active.id);
  }, [active, markRead]);

  const sendReply = (sessionId: string) => {
    if (!reply.trim()) return;
    sendAsStaff(sessionId, reply.trim(), staffName);
    setReply('');
    setTyping(sessionId, null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, sessionId: string) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendReply(sessionId);
    }
  };

  return (
    <div className="flex gap-0 bg-white shadow-sm overflow-hidden" style={{ height: 640 }}>

      {/* ── Session list (left panel) ── */}
      <div className="w-72 border-r border-gray-100 flex flex-col shrink-0">
        {/* Header */}
        <div className="px-4 py-4 border-b border-gray-100 bg-gray-50 shrink-0">
          <div className="flex items-center gap-2">
            <FaComments className="text-accent" />
            <h4 className="font-primary text-base">Conversations</h4>
            {totalUnread > 0 && (
              <span className="ml-auto w-5 h-5 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold animate-bounce">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
          </div>
        </div>

        {/* Session rows */}
        <div className="flex-1 overflow-y-auto admin-scroll">
          {openSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <FaComments className="text-5xl text-gray-200 mb-3" />
              <p className="text-gray-300 text-xs font-tertiary uppercase tracking-[2px]">
                No active conversations
              </p>
            </div>
          ) : (
            openSessions.map(s => {
              const isSelected = s.id === (active?.id);
              return (
                <button
                  key={s.id}
                  onClick={() => { setActiveId(s.id); markRead(s.id); }}
                  className={`w-full text-left px-4 py-3.5 border-b border-gray-50 transition-colors
                    ${isSelected ? 'bg-accent/8 border-l-2 border-l-accent' : 'hover:bg-gray-50'}`}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Avatar */}
                    <div className="w-9 h-9 rounded-full bg-accent/20 text-accent flex items-center justify-center shrink-0 font-bold text-sm mt-0.5">
                      {s.guestName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-sm font-medium text-primary truncate">{s.guestName}</p>
                        {s.unreadCount > 0 && (
                          <span className="w-4 h-4 bg-red-500 text-white rounded-full text-[8px] flex items-center justify-center font-bold shrink-0">
                            {s.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate mt-0.5">{s.lastMessage || 'Started a conversation'}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <FaCircle className={`text-[6px] ${s.isOpen ? 'text-green-400' : 'text-gray-300'}`} />
                        <span className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-300">
                          {s.messages.length} messages · {s.startedAt}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── Chat panel (right side) ── */}
      {active ? (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Chat header */}
          <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center font-bold shrink-0">
                {active.guestName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-primary text-base leading-tight">{active.guestName}</p>
                <p className="text-xs text-gray-400 font-tertiary mt-0.5">
                  {active.messages.length} messages · Started {active.startedAt}
                </p>
              </div>
            </div>
            <button
              onClick={() => closeSession(active.id)}
              title="Close conversation"
              className="text-xs font-tertiary uppercase tracking-[2px] text-red-400 hover:text-red-600 flex items-center gap-1.5 border border-red-100 px-3 py-1.5 hover:border-red-300 transition-colors"
            >
              <FaTimes className="text-[9px]" /> Close
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#f9f7f4] admin-scroll">
            {active.messages.map(m => (
              <div key={m.id} className={`flex ${m.from === 'guest' ? 'justify-start' : 'justify-end'} gap-2`}>
                {/* Guest avatar */}
                {m.from === 'guest' && (
                  <div className="w-7 h-7 rounded-full bg-accent/20 text-accent flex items-center justify-center shrink-0 mt-1 text-xs font-bold">
                    {m.senderName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="max-w-[70%] flex flex-col gap-0.5">
                  {/* Label */}
                  <span className={`text-[9px] font-tertiary uppercase tracking-[1px]
                    ${m.from === 'guest' ? 'text-gray-400 ml-0.5' :
                      m.isStaffReply ? 'text-accent text-right mr-0.5' : 'text-gray-400 text-right mr-0.5'}`}>
                    {m.from === 'guest' ? m.senderName : m.isStaffReply ? `✦ ${m.senderName}` : 'Bot'}
                  </span>

                  {/* Bubble */}
                  <div className={`px-4 py-2.5 text-xs leading-relaxed
                    ${m.from === 'guest'
                      ? 'bg-white text-gray-700 shadow-sm rounded-tr-2xl rounded-tl-sm rounded-br-2xl rounded-bl-2xl'
                      : m.isStaffReply
                        ? 'bg-accent text-white rounded-tl-2xl rounded-tr-sm rounded-bl-2xl rounded-br-2xl'
                        : 'bg-primary/10 text-primary rounded-tl-2xl rounded-tr-sm rounded-bl-2xl rounded-br-2xl'}`}>
                    {m.text}
                    <div className={`text-[9px] mt-1 text-right opacity-60`}>{m.time}</div>
                  </div>
                </div>

                {/* Staff/bot avatar */}
                {m.from !== 'guest' && (
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1
                    ${m.isStaffReply ? 'bg-accent' : 'bg-primary/20'}`}>
                    {m.isStaffReply
                      ? <FaUserTie className="text-white text-[9px]" />
                      : <FaRobot className="text-primary text-[9px]" />}
                  </div>
                )}
              </div>
            ))}

            {/* Typing indicator */}
            {typing[active.id] === 'guest' && (
              <div className="flex justify-start gap-2">
                <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center shrink-0 text-xs font-bold text-accent">
                  {active.guestName.charAt(0)}
                </div>
                <div className="bg-white shadow-sm px-4 py-3 rounded-2xl flex items-center gap-1">
                  {[0,1,2].map(d => (
                    <span key={d} className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce"
                      style={{ animationDelay: `${d * 150}ms` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Reply input */}
          <div className="border-t border-gray-100 bg-white shrink-0">
            <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-50">
              <FaUserTie className="text-accent text-xs shrink-0" />
              <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                Replying as <b className="text-accent">{staffName}</b>
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3">
              <input
                value={reply}
                onChange={e => {
                  setReply(e.target.value);
                  setTyping(active.id, e.target.value ? 'staff' : null);
                }}
                onKeyDown={e => handleKeyDown(e, active.id)}
                onBlur={() => setTyping(active.id, null)}
                placeholder={`Reply to ${active.guestName}…`}
                className="flex-1 text-sm focus:outline-none text-gray-700 placeholder:text-gray-300 bg-gray-50 border border-gray-100 px-4 py-2.5 focus:border-accent transition-colors"
              />
              <button
                onClick={() => sendReply(active.id)}
                disabled={!reply.trim()}
                className="w-10 h-10 bg-accent text-white flex items-center justify-center hover:bg-accent-hover disabled:opacity-30 transition-all shrink-0"
                aria-label="Send reply"
              >
                <FaPaperPlane className="text-sm" />
              </button>
            </div>
            {/* Quick staff replies */}
            <div className="px-4 pb-3 flex gap-1.5 flex-wrap">
              {[
                'Thank you for contacting us.',
                'I will check and get back to you shortly.',
                'Your request has been noted.',
                'Please hold, connecting to a specialist.',
                'Is there anything else I can help you with?',
              ].map(q => (
                <button key={q} onClick={() => { setReply(q); }}
                  className="text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 bg-gray-50 border border-gray-100 text-gray-500 hover:border-accent hover:text-accent transition-colors">
                  {q.slice(0, 28)}…
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-300">
          <FaComments className="text-6xl mb-4" />
          <p className="font-primary text-xl text-gray-400">Select a conversation</p>
          <p className="text-sm mt-1">Guest messages will appear here in real-time</p>
        </div>
      )}
    </div>
  );
}

// ── Contact Messages panel ────────────────────────────────────────────────────
function ContactMessages() {
  const [messages, setMessages] = useState<api.ApiContactMessage[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState<api.ApiContactMessage | null>(null);
  const [filter,   setFilter]   = useState<'all' | 'new' | 'read' | 'replied'>('all');
  const [toasts,   setToasts]   = useState<{ id: number; msg: string; ok: boolean }[]>([]);

  const toast = (msg: string, ok = true) => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, ok }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  };

  const load = () => {
    setLoading(true);
    api.fetchContactMessages(filter === 'all' ? undefined : filter)
      .then(d => setMessages(d.results))
      .catch(() => toast('Failed to load messages', false))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]); // eslint-disable-line

  const markReplied = async (id: number) => {
    try {
      await api.updateContactMessage(id, { status: 'replied' });
      setMessages(ms => ms.map(m => m.id === id ? { ...m, status: 'replied' } : m));
      if (selected?.id === id) setSelected(s => s ? { ...s, status: 'replied' } : s);
      toast('Marked as replied');
    } catch { toast('Failed to update', false); }
  };

  const doDelete = async (id: number) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.deleteContactMessage(id);
      setMessages(ms => ms.filter(m => m.id !== id));
      if (selected?.id === id) setSelected(null);
      toast('Message deleted');
    } catch { toast('Failed to delete', false); }
  };

  const openMsg = async (m: api.ApiContactMessage) => {
    setSelected(m);
    if (m.status === 'new') {
      try {
        await api.fetchContactMessage(m.id); // auto-marks as read
        setMessages(ms => ms.map(x => x.id === m.id ? { ...x, status: 'read' } : x));
        setSelected({ ...m, status: 'read' });
      } catch { /* ignore */ }
    }
  };

  const STATUS_BADGE: Record<string, string> = {
    new:     'bg-rose-100 text-rose-700',
    read:    'bg-blue-100 text-blue-700',
    replied: 'bg-green-100 text-green-700',
  };

  const newCount = messages.filter(m => m.status === 'new').length;

  // ── Delivery status badge ─────────────────────────────────────────────────
  const DeliveryBadge = ({ sent, error, label, icon: Icon, colorOk, colorFail }: {
    sent: boolean; error: string; label: string;
    icon: React.ElementType; colorOk: string; colorFail: string;
  }) => (
    <div className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${sent ? colorOk : colorFail}`}>
      <Icon className="text-base shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">{label}</p>
        <p className="text-[11px] opacity-75 truncate">
          {sent ? 'Sent automatically ✓' : error ? `Failed: ${error}` : 'Not configured'}
        </p>
      </div>
      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${sent ? 'bg-white/60' : 'bg-white/40'}`}>
        {sent ? '✓ Sent' : '✗ Failed'}
      </span>
    </div>
  );

  return (
    <div className="relative">
      {/* Toast notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${t.ok ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            {t.msg}
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <h3 className="font-primary text-xl">Contact Messages</h3>
          {newCount > 0 && (
            <span className="bg-rose-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {newCount} new
            </span>
          )}
        </div>
        <button onClick={load} className="flex items-center gap-2 text-xs text-gray-500 hover:text-accent transition-colors">
          <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Info banner — auto-send explanation */}
      <div className="flex items-start gap-3 mb-5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800">
        <FaCheck className="text-emerald-500 mt-0.5 shrink-0" />
        <span>
          Every new contact message is <strong>automatically sent</strong> to staff email and Telegram bot at the same time — no action needed.
        </span>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-5 bg-gray-100 p-1 rounded-xl w-fit">
        {(['all','new','read','replied'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${filter === f ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
            {f}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* ── Message list ── */}
        <div className="lg:col-span-2 space-y-2 max-h-[560px] overflow-y-auto pr-1">
          {loading && (
            <div className="text-center py-12 text-gray-400 text-sm">Loading…</div>
          )}
          {!loading && messages.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">
              <FaEnvelope className="text-4xl mx-auto mb-3 text-gray-200" />
              No messages yet
            </div>
          )}
          {messages.map(m => (
            <button key={m.id} onClick={() => openMsg(m)}
              className={`w-full text-left p-4 rounded-xl border transition-all hover:shadow-md ${
                selected?.id === m.id
                  ? 'border-accent bg-accent/5 shadow-sm'
                  : m.status === 'new'
                  ? 'border-rose-200 bg-rose-50'
                  : 'border-gray-100 bg-white hover:border-gray-200'
              }`}>
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className={`font-semibold text-sm truncate ${m.status === 'new' ? 'text-gray-900' : 'text-gray-600'}`}>
                  {m.name}
                </p>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${STATUS_BADGE[m.status]}`}>
                  {m.status}
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate mb-1">{m.subject}</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-gray-400 truncate">{m.email}</p>
                {/* mini delivery indicators */}
                <div className="flex gap-1 shrink-0">
                  <span title="Email" className={`w-2 h-2 rounded-full ${m.email_sent ? 'bg-emerald-400' : 'bg-red-300'}`} />
                  <span title="Telegram" className={`w-2 h-2 rounded-full ${m.telegram_sent ? 'bg-sky-400' : 'bg-red-300'}`} />
                </div>
              </div>
              <p className="text-[10px] text-gray-300 mt-1">
                {new Date(m.created_at).toLocaleDateString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}
              </p>
            </button>
          ))}
        </div>

        {/* ── Detail panel ── */}
        <div className="lg:col-span-3">
          {!selected ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-gray-300 border-2 border-dashed border-gray-200 rounded-2xl">
              <FaEye className="text-4xl mb-3" />
              <p className="text-sm">Select a message to view</p>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-2xl border border-gray-100 p-6 space-y-5">

              {/* Message header */}
              <div className="flex items-start justify-between pb-4 border-b border-gray-200">
                <div>
                  <h4 className="font-primary text-lg mb-1">{selected.subject}</h4>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                    <span><strong>From:</strong> {selected.name}</span>
                    <span><strong>Email:</strong> {selected.email}</span>
                    {selected.phone && <span><strong>Phone:</strong> {selected.phone}</span>}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(selected.created_at).toLocaleString('en-GB', { dateStyle:'medium', timeStyle:'short' })}
                  </p>
                </div>
                <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${STATUS_BADGE[selected.status]}`}>
                  {selected.status}
                </span>
              </div>

              {/* Message body */}
              <div className="bg-white rounded-xl p-5 border border-gray-100 min-h-[100px]">
                <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{selected.message}</p>
              </div>

              {/* ── Auto-delivery status (read-only) ── */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">
                  Auto-Delivery Status
                </p>
                <div className="space-y-2">
                  {/* Front Office — always shown */}
                  <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800">
                    <FaEye className="text-base shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-semibold">Front Office Panel</p>
                      <p className="text-[11px] opacity-75">Saved and visible here ✓</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/60">
                      ✓ Saved
                    </span>
                  </div>

                  {/* Email */}
                  <DeliveryBadge
                    sent={selected.email_sent}
                    error={selected.email_error}
                    label="Staff Email"
                    icon={FaEnvelope}
                    colorOk="border-emerald-200 bg-emerald-50 text-emerald-800"
                    colorFail="border-red-200 bg-red-50 text-red-700"
                  />

                  {/* Telegram */}
                  <DeliveryBadge
                    sent={selected.telegram_sent}
                    error={selected.telegram_error}
                    label="Telegram Bot"
                    icon={FaTelegram}
                    colorOk="border-sky-200 bg-sky-50 text-sky-800"
                    colorFail="border-red-200 bg-red-50 text-red-700"
                  />
                </div>
              </div>

              {/* Mark replied + delete */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                {selected.status !== 'replied' ? (
                  <button onClick={() => markReplied(selected.id)}
                    className="flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-lg transition-colors">
                    <FaReply className="text-[10px]" /> Mark as Replied
                  </button>
                ) : (
                  <span className="text-xs text-emerald-600 font-semibold">✓ Replied</span>
                )}
                <button onClick={() => doDelete(selected.id)}
                  className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-600 transition-colors">
                  <FaTrash className="text-[10px]" /> Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Front Office Shell ───────────────────────────────────────────────────
type FoTab = 'checkinout' | 'housekeeping' | 'maintenance' | 'roomservice' | 'concierge' | 'livechat' | 'contacts';

const TABS: { id: FoTab; label: string; icon: React.ElementType; color: string }[] = [
  { id: 'checkinout',   label: 'Check-In / Out', icon: FaSignInAlt,     color: 'from-emerald-500 to-teal-600'   },
  { id: 'housekeeping', label: 'Housekeeping',   icon: FaBed,           color: 'from-blue-500 to-blue-600'      },
  { id: 'maintenance',  label: 'Maintenance',    icon: FaWrench,        color: 'from-orange-500 to-orange-600'  },
  { id: 'roomservice',  label: 'Room Service',   icon: MdRoomService,   color: 'from-amber-500 to-yellow-600'   },
  { id: 'concierge',    label: 'Concierge',      icon: FaConciergeBell, color: 'from-violet-500 to-violet-600'  },
  { id: 'livechat',     label: 'Live Chat',      icon: FaComments,      color: 'from-slate-600 to-slate-800'    },
  { id: 'contacts',     label: 'Contact Msgs',   icon: FaPaperPlane,    color: 'from-rose-500 to-pink-600'      },
];

export default function FrontOffice() {
  const { bookings, refreshBookings } = useBooking();
  const { totalUnread } = useChat();
  const [tab, setTab] = useState<FoTab>('checkinout');
  const [lastSync, setLastSync] = useState<Date>(() => new Date());
  const todayStr = today();

  // Always sync fresh bookings from backend when opening Front Office
  useEffect(() => {
    refreshBookings();
    setLastSync(new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManualRefresh = () => {
    refreshBookings();
    setLastSync(new Date());
  };

  const liveMT = loadLocal<MaintenanceTicket[]>('abh_mt', SEED_MT);
  const liveRS = loadLocal<RoomServiceOrder[]>('abh_rs', SEED_RS);
  const liveCR = loadLocal<ConciergeRequest[]>('abh_cr', SEED_CR);
  const liveHK = loadLocal<HousekeepingTask[]>('abh_hk', SEED_HK);

  const activeConcierge = liveCR.filter(r => r.status === 'pending' || r.status === 'in-progress').length;

  const badges: Partial<Record<FoTab, number>> = {
    checkinout:   bookings.filter(b => b.checkIn === todayStr && (b.status === 'confirmed' || b.status === 'pending')).length,
    housekeeping: liveHK.filter(t => t.status === 'dirty' || t.status === 'cleaning').length,
    maintenance:  liveMT.filter(t => t.status === 'open' || t.status === 'in-progress').length,
    roomservice:  liveRS.filter(o => o.status === 'new' || o.status === 'preparing').length,
    concierge:    activeConcierge,
    livechat:     totalUnread,
  };

  const STATS = [
    { label: 'Arrivals Today',    value: bookings.filter(b => b.checkIn  === todayStr && (b.status === 'confirmed' || b.status === 'pending')).length,              color: 'from-emerald-500 to-teal-600',    tab: 'checkinout'  as FoTab },
    { label: 'Departures Today',  value: bookings.filter(b => b.checkOut === todayStr && (b.status === 'confirmed' || b.status === 'checked-in')).length,           color: 'from-blue-500 to-blue-700',       tab: 'checkinout'  as FoTab },
    { label: 'In House',          value: bookings.filter(b => b.status === 'checked-in').length,                                                                    color: 'from-slate-700 to-slate-900',     tab: 'checkinout'  as FoTab },
    { label: 'Rooms to Clean',    value: liveHK.filter(t => t.status === 'dirty').length,                                                                           color: 'from-amber-500 to-orange-500',    tab: 'housekeeping' as FoTab },
    { label: 'Maintenance Open',  value: liveMT.filter(t => t.status === 'open' || t.status === 'in-progress').length,                                             color: 'from-red-500 to-rose-600',        tab: 'maintenance'  as FoTab },
    { label: 'Service Orders',    value: liveRS.filter(o => o.status === 'new' || o.status === 'preparing').length,                                                 color: 'from-violet-500 to-purple-600',   tab: 'roomservice'  as FoTab },
    { label: 'Concierge Active',  value: activeConcierge,                                                                                                           color: 'from-pink-500 to-pink-700',       tab: 'concierge'    as FoTab },
    { label: 'Unread Messages',   value: totalUnread,                                                                                                                color: 'from-sky-500 to-cyan-600',        tab: 'livechat'     as FoTab },
  ];

  return (
    <div className="min-h-screen bg-slate-50/40">
      <div className="max-w-[1400px] mx-auto space-y-5">

        {/* ── Header ── */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-primary text-3xl text-slate-900">Front Office</h2>
            <p className="text-slate-400 text-sm mt-0.5">
              Operations hub — check-in/out, housekeeping, maintenance, room service &amp; concierge
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleManualRefresh}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 px-3.5 py-2.5 shadow-sm text-xs font-bold text-slate-600 uppercase tracking-wider transition-colors">
              ↻ Refresh
              <span className="text-[10px] font-normal text-slate-400 hidden sm:inline">
                {lastSync.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </button>
            <div className="hidden sm:flex items-center gap-2.5 bg-white rounded-xl border border-slate-200 px-4 py-2.5 shadow-sm text-xs font-bold text-slate-500 uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {todayStr}
            </div>
          </div>
        </div>

        {/* ── Stats strip ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {STATS.map(({ label, value, color, tab: targetTab }) => (
            <button key={label} onClick={() => setTab(targetTab)}
              className={`bg-gradient-to-br ${color} rounded-2xl p-4 text-left hover:scale-105 hover:shadow-md transition-all shadow-sm`}>
              <p className="font-bold text-2xl text-white leading-none">{value}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-1 text-white/80 leading-tight">{label}</p>
            </button>
          ))}
        </div>

        {/* ── Tab nav ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-1.5 flex flex-wrap gap-1">
          {TABS.map(({ id, label, icon: Icon, color }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap
                ${tab === id
                  ? `bg-gradient-to-br ${color} text-white shadow-sm`
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}>
              <Icon className="text-sm" />
              {label}
              {(badges[id] ?? 0) > 0 && (
                <span className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold
                  ${tab === id ? 'bg-white/25 text-white' : 'bg-red-500 text-white'}`}>
                  {(badges[id] ?? 0) > 9 ? '9+' : badges[id]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Tab content ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          {tab === 'checkinout'   && <CheckInOut />}
          {tab === 'housekeeping' && <Housekeeping />}
          {tab === 'maintenance'  && <Maintenance />}
          {tab === 'roomservice'  && <RoomService />}
          {tab === 'concierge'    && <Concierge />}
          {tab === 'livechat'     && <LiveChatAdmin />}
          {tab === 'contacts'     && <ContactMessages />}
        </div></div></div>);}