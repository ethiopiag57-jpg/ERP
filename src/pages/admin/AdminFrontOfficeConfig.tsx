import { useState } from 'react';
import {
  FaDoorOpen, FaClock, FaBed, FaMoneyBillWave,
  FaSave, FaCheck, FaKey, FaCalendarCheck, FaBell,
} from 'react-icons/fa';
import NumField from '../../components/NumField';

const INITIAL_FRONT_OFFICE_CONFIG = {
  // Check-In/Out
  checkInTimeFrom: '14:00',
  checkInTimeUntil: '23:00',
  checkOutTimeBy: '12:00',
  earlyCheckInFee: '500', // ETB
  lateCheckOutFee: '300', // ETB
  expressCheckInEnabled: 'true',
  onlineCheckInEnabled: 'true',
  
  // Booking Policies
  advanceBookingDays: '365',
  minimumStayNights: '1',
  maximumStayNights: '30',
  sameDayBookingsAllowed: 'true',
  instantConfirmation: 'true',
  
  // Cancellation Policy
  cancellationHours: '48',
  cancellationFeeRate: '25', // % of total
  noshowFeeRate: '100', // % of total
  refundProcessingDays: '7',
  
  // Payment & Deposits
  depositRequired: 'true',
  depositRate: '30', // %
  depositRefundable: 'true',
  paymentMethods: 'Cash, Card, Mobile, Bank Transfer',
  partialPaymentAllowed: 'true',
  
  // Room Assignment
  autoRoomAssignment: 'false',
  roomUpgradeEnabled: 'true',
  roomChangeAllowed: 'true',
  roomChangeFee: '200', // ETB
  adjacentRoomsPriority: 'true',
  
  // Guest Services
  airportPickupEnabled: 'true',
  airportPickupFee: '1500', // ETB
  luggageStorageEnabled: 'true',
  luggageStorageFee: '50', // ETB per day
  wakeUpCallEnabled: 'true',
  conciergeServiceEnabled: 'true',
  
  // Housekeeping
  dailyHousekeepingIncluded: 'true',
  extraHousekeepingFee: '200', // ETB
  turndownServiceEnabled: 'true',
  turndownServiceTime: '19:00',
  doNotDisturbRespected: 'true',
  
  // Amenities
  complimentaryBreakfast: 'true',
  complimentaryWiFi: 'true',
  complimentaryParking: 'true',
  parkingSpaces: '50',
  valetParkingAvailable: 'true',
  valetParkingFee: '100', // ETB per day
  
  // Special Requests
  smokingRoomsAvailable: 'false',
  petsAllowed: 'false',
  extraBedAvailable: 'true',
  extraBedFee: '500', // ETB per night
  cribAvailable: 'true',
  cribFee: '0', // ETB - complimentary
  
  // Loyalty Program
  loyaltyProgramEnabled: 'false',
  pointsPerStay: '100',
  pointsPerETB: '1',
  redemptionRate: '0.1', // 1 point = 0.1 ETB
  
  // Overbooking
  overbookingAllowed: 'false',
  overbookingPercentage: '5', // %
  relocateToPartnerHotel: 'true',
  relocationCompensation: '1000', // ETB
  
  // Guest Communication
  bookingConfirmationEmail: 'true',
  checkInReminderEmail: 'true',
  checkOutReminderEmail: 'true',
  feedbackRequestEmail: 'true',
  promotionalEmailsEnabled: 'false',
  
  // Security
  idVerificationRequired: 'true',
  creditCardAuthorizationRequired: 'true',
  securityDepositAmount: '500', // ETB
  blacklistCheckEnabled: 'true',
  
  // Maintenance
  maintenanceBlockingEnabled: 'true',
  outOfOrderNotification: 'true',
  maintenanceRequestsEnabled: 'true',
};

type ConfigKey = keyof typeof INITIAL_FRONT_OFFICE_CONFIG;

export default function AdminFrontOfficeConfig() {
  const [config, setConfig] = useState<typeof INITIAL_FRONT_OFFICE_CONFIG>(() => {
    try {
      const saved = localStorage.getItem('front_office_config');
      return saved ? { ...INITIAL_FRONT_OFFICE_CONFIG, ...JSON.parse(saved) } : INITIAL_FRONT_OFFICE_CONFIG;
    } catch {
      return INITIAL_FRONT_OFFICE_CONFIG;
    }
  });

  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<'checkin' | 'booking' | 'payment' | 'services' | 'amenities' | 'communication' | 'security'>('checkin');

  const change = (key: ConfigKey, val: string) => {
    setConfig(c => ({ ...c, [key]: val }));
  };

  const save = () => {
    localStorage.setItem('front_office_config', JSON.stringify(config));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const Field = ({ label, k, type = 'text', suffix = '' }: { 
    label: string; 
    k: ConfigKey; 
    type?: string;
    suffix?: string;
  }) => (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
        {label}
      </label>
      <div className="flex gap-2 items-center">
        <input
          type={type}
          value={config[k]}
          onChange={e => change(k, e.target.value)}
          className="flex-1 border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
        />
        {suffix && <span className="text-sm text-gray-500 whitespace-nowrap">{suffix}</span>}
      </div>
    </div>
  );

  const NF = ({ label, k, suffix = '' }: { label: string; k: ConfigKey; suffix?: string }) => (
    <NumField
      id={k}
      label={label}
      value={config[k]}
      onChange={v => change(k, v)}
      suffix={suffix}
      min={0}
    />
  );

  const Toggle = ({ label, k }: { label: string; k: ConfigKey }) => (
    <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200">
      <label className="text-sm font-medium">{label}</label>
      <button
        type="button"
        onClick={() => change(k, config[k] === 'true' ? 'false' : 'true')}
        className={`relative w-12 h-6 rounded-full transition-colors ${
          config[k] === 'true' ? 'bg-accent' : 'bg-gray-300'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
            config[k] === 'true' ? 'translate-x-6' : ''
          }`}
        />
      </button>
    </div>
  );

  const TABS = [
    { id: 'checkin', label: 'Check-In/Out', icon: FaDoorOpen },
    { id: 'booking', label: 'Booking Policies', icon: FaCalendarCheck },
    { id: 'payment', label: 'Payment & Deposits', icon: FaMoneyBillWave },
    { id: 'services', label: 'Guest Services', icon: FaBed },
    { id: 'amenities', label: 'Amenities', icon: FaKey },
    { id: 'communication', label: 'Communication', icon: FaBell },
    { id: 'security', label: 'Security', icon: FaKey },
  ] as const;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Front Office Configuration</h2>
          <p className="text-gray-400 text-sm">
            Configure check-in/out policies, booking rules, guest services, and front desk operations
          </p>
        </div>
        <button
          onClick={save}
          className={`flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white transition-all ${
            saved ? 'bg-green-500' : 'bg-accent hover:bg-accent-hover'
          }`}
        >
          {saved ? <><FaCheck /> Saved!</> : <><FaSave /> Save Configuration</>}
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1 mb-6 bg-gray-100 p-1 w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-tertiary uppercase tracking-[2px] transition-all ${
              tab === id ? 'bg-white shadow-sm text-accent' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Icon className="text-sm" /> {label}
          </button>
        ))}
      </div>

      <div className="bg-white shadow-sm p-8">
        
        {/* ── Check-In/Out ────────────────────────────────────────────── */}
        {tab === 'checkin' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Check-In/Out Times</h3>
            <div className="grid sm:grid-cols-3 gap-5">
              <Field label="Check-In From" k="checkInTimeFrom" type="time" />
              <Field label="Check-In Until" k="checkInTimeUntil" type="time" />
              <Field label="Check-Out By" k="checkOutTimeBy" type="time" />
            </div>

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Additional Charges</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <NF label="Early Check-In Fee" k="earlyCheckInFee" suffix="ETB" />
              <NF label="Late Check-Out Fee" k="lateCheckOutFee" suffix="ETB" />
            </div>

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Check-In Options</h3>
            <div className="space-y-3">
              <Toggle label="Express Check-In Available" k="expressCheckInEnabled" />
              <Toggle label="Online Check-In Enabled" k="onlineCheckInEnabled" />
            </div>
          </div>
        )}

        {/* ── Booking Policies ────────────────────────────────────────── */}
        {tab === 'booking' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Booking Rules</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <NF label="Advance Booking Days" k="advanceBookingDays" suffix="days" />
              <NF label="Minimum Stay" k="minimumStayNights" suffix="nights" />
              <NF label="Maximum Stay" k="maximumStayNights" suffix="nights" />
            </div>
            <div className="space-y-3">
              <Toggle label="Allow Same-Day Bookings" k="sameDayBookingsAllowed" />
              <Toggle label="Instant Confirmation" k="instantConfirmation" />
            </div>

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Cancellation Policy</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <NF label="Free Cancellation Before" k="cancellationHours" suffix="hours" />
              <NF label="Cancellation Fee Rate" k="cancellationFeeRate" suffix="%" />
              <NF label="No-Show Fee Rate" k="noshowFeeRate" suffix="%" />
              <NF label="Refund Processing Days" k="refundProcessingDays" suffix="days" />
            </div>
          </div>
        )}

        {/* ── Payment & Deposits ──────────────────────────────────────── */}
        {tab === 'payment' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Deposit Policy</h3>
            <Toggle label="Require Deposit" k="depositRequired" />
            {config.depositRequired === 'true' && (
              <>
                <div className="grid sm:grid-cols-2 gap-5">
                  <NF label="Deposit Rate" k="depositRate" suffix="% of total" />
                </div>
                <Toggle label="Deposit Refundable" k="depositRefundable" />
              </>
            )}

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Payment Options</h3>
            <Toggle label="Allow Partial Payments" k="partialPaymentAllowed" />
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                Accepted Payment Methods
              </label>
              <input
                type="text"
                value={config.paymentMethods}
                onChange={e => change('paymentMethods', e.target.value)}
                placeholder="Cash, Card, Mobile, Bank Transfer"
                className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        )}

        {/* ── Guest Services ──────────────────────────────────────────── */}
        {tab === 'services' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Transportation</h3>
            <Toggle label="Airport Pickup Service" k="airportPickupEnabled" />
            {config.airportPickupEnabled === 'true' && (
              <NF label="Airport Pickup Fee" k="airportPickupFee" suffix="ETB" />
            )}

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Additional Services</h3>
            <div className="space-y-3">
              <Toggle label="Luggage Storage" k="luggageStorageEnabled" />
              <Toggle label="Wake-Up Call Service" k="wakeUpCallEnabled" />
              <Toggle label="Concierge Service" k="conciergeServiceEnabled" />
              <Toggle label="Daily Housekeeping Included" k="dailyHousekeepingIncluded" />
              <Toggle label="Turndown Service" k="turndownServiceEnabled" />
            </div>
          </div>
        )}

        {/* ── Amenities ───────────────────────────────────────────────── */}
        {tab === 'amenities' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Complimentary Amenities</h3>
            <div className="space-y-3">
              <Toggle label="Complimentary Breakfast" k="complimentaryBreakfast" />
              <Toggle label="Complimentary WiFi" k="complimentaryWiFi" />
              <Toggle label="Complimentary Parking" k="complimentaryParking" />
            </div>

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Parking</h3>
            <NF label="Parking Spaces Available" k="parkingSpaces" />
            <Toggle label="Valet Parking Available" k="valetParkingAvailable" />
            {config.valetParkingAvailable === 'true' && (
              <NF label="Valet Parking Fee" k="valetParkingFee" suffix="ETB/day" />
            )}

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Extra Items</h3>
            <div className="space-y-4">
              <div>
                <Toggle label="Extra Bed Available" k="extraBedAvailable" />
                {config.extraBedAvailable === 'true' && (
                  <div className="mt-3">
                    <NF label="Extra Bed Fee" k="extraBedFee" suffix="ETB/night" />
                  </div>
                )}
              </div>
              <div>
                <Toggle label="Crib Available" k="cribAvailable" />
                {config.cribAvailable === 'true' && (
                  <div className="mt-3">
                    <NF label="Crib Fee" k="cribFee" suffix="ETB/night" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Communication ───────────────────────────────────────────── */}
        {tab === 'communication' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Guest Emails</h3>
            <div className="space-y-3">
              <Toggle label="Booking Confirmation Email" k="bookingConfirmationEmail" />
              <Toggle label="Check-In Reminder Email" k="checkInReminderEmail" />
              <Toggle label="Check-Out Reminder Email" k="checkOutReminderEmail" />
              <Toggle label="Feedback Request Email" k="feedbackRequestEmail" />
              <Toggle label="Promotional Emails" k="promotionalEmailsEnabled" />
            </div>
          </div>
        )}

        {/* ── Security ────────────────────────────────────────────────── */}
        {tab === 'security' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Verification & Security</h3>
            <div className="space-y-3">
              <Toggle label="ID Verification Required" k="idVerificationRequired" />
              <Toggle label="Credit Card Authorization Required" k="creditCardAuthorizationRequired" />
              <Toggle label="Blacklist Check Enabled" k="blacklistCheckEnabled" />
            </div>
            <NF label="Security Deposit Amount" k="securityDepositAmount" suffix="ETB" />
          </div>
        )}

      </div>
    </div>
  );
}
