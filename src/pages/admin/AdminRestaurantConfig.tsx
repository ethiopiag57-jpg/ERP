import { useState } from 'react';
import {
  FaUtensils, FaPercent, FaClock, FaMoneyBillWave,
  FaSave, FaCheck, FaTable, FaQrcode, FaBell,
} from 'react-icons/fa';
import NumField from '../../components/NumField';

const INITIAL_RESTAURANT_CONFIG = {
  // General Restaurant Settings
  restaurantName: 'Bloom Restaurant',
  restaurantPhone: '+251 11 551 7788',
  restaurantEmail: 'restaurant@addisbloomhotel.com',
  cuisineType: 'Ethiopian & International',
  capacity: '120',
  
  // Operating Hours
  breakfastStart: '06:30',
  breakfastEnd: '10:30',
  lunchStart: '12:00',
  lunchEnd: '15:00',
  dinnerStart: '18:00',
  dinnerEnd: '22:30',
  barStart: '11:00',
  barEnd: '01:00',
  
  // Service Settings
  tableReservationEnabled: 'true',
  advanceReservationDays: '30',
  maxPartySize: '12',
  minPartySize: '1',
  reservationDuration: '120', // minutes
  walkinEnabled: 'true',
  
  // Pricing & Tax
  serviceChargeRate: '10', // %
  vatRate: '15', // %
  autoAddServiceCharge: 'true',
  autoAddVAT: 'true',
  tipEnabled: 'true',
  suggestedTipRate: '10', // %
  
  // Menu Settings
  displayCalories: 'true',
  displayAllergens: 'true',
  vegetarianOptionsAvailable: 'true',
  veganOptionsAvailable: 'true',
  halalCertified: 'true',
  
  // QR Code & Digital Menu
  qrMenuEnabled: 'true',
  qrOrderingEnabled: 'false',
  digitalMenuUpdateFrequency: 'daily',
  menuLanguages: 'English, Amharic',
  
  // Kitchen Display System
  kdsEnabled: 'false',
  orderPrintingEnabled: 'true',
  kotPrinterIP: '',
  billingPrinterIP: '',
  
  // Notifications
  newOrderNotification: 'true',
  orderReadyNotification: 'true',
  reservationNotification: 'true',
  lowStockAlert: 'true',
  lowStockThreshold: '10', // items
  
  // Payment Settings
  splitBillEnabled: 'true',
  cashPaymentEnabled: 'true',
  cardPaymentEnabled: 'true',
  mobilePaymentEnabled: 'true',
  roomChargeEnabled: 'true',
  
  // Discounts & Promotions
  happyHourEnabled: 'false',
  happyHourStart: '17:00',
  happyHourEnd: '19:00',
  happyHourDiscount: '20', // %
  loyaltyProgramEnabled: 'false',
  birthdayDiscountRate: '15', // %
  
  // Staff Settings
  minWaitersPerShift: '3',
  minChefsPerShift: '2',
  maxTablesPerWaiter: '6',
  breakDuration: '30', // minutes
  
  // Hygiene & Safety
  sanitationCheckInterval: '60', // minutes
  temperatureLoggingEnabled: 'true',
  foodSafetyTrainingRequired: 'true',
  hacccpCompliance: 'true',
};

type ConfigKey = keyof typeof INITIAL_RESTAURANT_CONFIG;

export default function AdminRestaurantConfig() {
  const [config, setConfig] = useState<typeof INITIAL_RESTAURANT_CONFIG>(() => {
    try {
      const saved = localStorage.getItem('restaurant_config');
      return saved ? { ...INITIAL_RESTAURANT_CONFIG, ...JSON.parse(saved) } : INITIAL_RESTAURANT_CONFIG;
    } catch {
      return INITIAL_RESTAURANT_CONFIG;
    }
  });

  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<'general' | 'hours' | 'service' | 'pricing' | 'menu' | 'kitchen' | 'staff' | 'safety'>('general');

  const change = (key: ConfigKey, val: string) => {
    setConfig(c => ({ ...c, [key]: val }));
  };

  const save = () => {
    localStorage.setItem('restaurant_config', JSON.stringify(config));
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
    { id: 'general', label: 'General', icon: FaUtensils },
    { id: 'hours', label: 'Operating Hours', icon: FaClock },
    { id: 'service', label: 'Service', icon: FaTable },
    { id: 'pricing', label: 'Pricing & Tax', icon: FaMoneyBillWave },
    { id: 'menu', label: 'Menu Settings', icon: FaQrcode },
    { id: 'kitchen', label: 'Kitchen', icon: FaUtensils },
    { id: 'staff', label: 'Staff', icon: FaUtensils },
    { id: 'safety', label: 'Safety', icon: FaUtensils },
  ] as const;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Restaurant Configuration</h2>
          <p className="text-gray-400 text-sm">
            Configure restaurant settings, operating hours, pricing, menu, and kitchen operations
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
        
        {/* ── General Settings ───────────────────────────────────────── */}
        {tab === 'general' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Restaurant Information</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field label="Restaurant Name" k="restaurantName" />
              <Field label="Cuisine Type" k="cuisineType" />
              <Field label="Phone Number" k="restaurantPhone" />
              <Field label="Email Address" k="restaurantEmail" />
              <NF label="Seating Capacity" k="capacity" suffix="seats" />
            </div>
          </div>
        )}

        {/* ── Operating Hours ─────────────────────────────────────────── */}
        {tab === 'hours' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Meal Service Hours</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field label="Breakfast Start" k="breakfastStart" type="time" />
              <Field label="Breakfast End" k="breakfastEnd" type="time" />
              <Field label="Lunch Start" k="lunchStart" type="time" />
              <Field label="Lunch End" k="lunchEnd" type="time" />
              <Field label="Dinner Start" k="dinnerStart" type="time" />
              <Field label="Dinner End" k="dinnerEnd" type="time" />
              <Field label="Bar Start" k="barStart" type="time" />
              <Field label="Bar End" k="barEnd" type="time" />
            </div>
          </div>
        )}

        {/* ── Service Settings ────────────────────────────────────────── */}
        {tab === 'service' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Reservation Settings</h3>
            <div className="space-y-3">
              <Toggle label="Enable Table Reservations" k="tableReservationEnabled" />
              <Toggle label="Enable Walk-in Service" k="walkinEnabled" />
            </div>
            {config.tableReservationEnabled === 'true' && (
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <NF label="Advance Reservation Days" k="advanceReservationDays" suffix="days" />
                <NF label="Reservation Duration" k="reservationDuration" suffix="minutes" />
                <NF label="Minimum Party Size" k="minPartySize" suffix="guests" />
                <NF label="Maximum Party Size" k="maxPartySize" suffix="guests" />
              </div>
            )}
          </div>
        )}

        {/* ── Pricing & Tax ───────────────────────────────────────────── */}
        {tab === 'pricing' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Charges & Tax</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <NF label="Service Charge Rate" k="serviceChargeRate" suffix="%" />
              <NF label="VAT Rate" k="vatRate" suffix="%" />
            </div>
            <div className="space-y-3">
              <Toggle label="Auto-Add Service Charge" k="autoAddServiceCharge" />
              <Toggle label="Auto-Add VAT" k="autoAddVAT" />
              <Toggle label="Enable Tipping" k="tipEnabled" />
            </div>
            {config.tipEnabled === 'true' && (
              <NF label="Suggested Tip Rate" k="suggestedTipRate" suffix="%" />
            )}

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Happy Hour</h3>
            <Toggle label="Enable Happy Hour" k="happyHourEnabled" />
            {config.happyHourEnabled === 'true' && (
              <div className="grid sm:grid-cols-3 gap-5">
                <Field label="Start Time" k="happyHourStart" type="time" />
                <Field label="End Time" k="happyHourEnd" type="time" />
                <NF label="Discount Rate" k="happyHourDiscount" suffix="%" />
              </div>
            )}
          </div>
        )}

        {/* ── Menu Settings ───────────────────────────────────────────── */}
        {tab === 'menu' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Digital Menu</h3>
            <div className="space-y-3">
              <Toggle label="Enable QR Code Menu" k="qrMenuEnabled" />
              <Toggle label="Enable QR Code Ordering" k="qrOrderingEnabled" />
              <Toggle label="Display Calories" k="displayCalories" />
              <Toggle label="Display Allergens" k="displayAllergens" />
            </div>

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Dietary Options</h3>
            <div className="space-y-3">
              <Toggle label="Vegetarian Options Available" k="vegetarianOptionsAvailable" />
              <Toggle label="Vegan Options Available" k="veganOptionsAvailable" />
              <Toggle label="Halal Certified" k="halalCertified" />
            </div>
          </div>
        )}

        {/* ── Kitchen Settings ────────────────────────────────────────── */}
        {tab === 'kitchen' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Kitchen Display & Printing</h3>
            <div className="space-y-3">
              <Toggle label="Enable Kitchen Display System (KDS)" k="kdsEnabled" />
              <Toggle label="Enable Order Printing" k="orderPrintingEnabled" />
            </div>
            {config.orderPrintingEnabled === 'true' && (
              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="KOT Printer IP" k="kotPrinterIP" />
                <Field label="Billing Printer IP" k="billingPrinterIP" />
              </div>
            )}

            <h3 className="font-primary text-xl border-b border-gray-100 pb-3 mt-8">Inventory Alerts</h3>
            <Toggle label="Enable Low Stock Alerts" k="lowStockAlert" />
            {config.lowStockAlert === 'true' && (
              <NF label="Low Stock Threshold" k="lowStockThreshold" suffix="items" />
            )}
          </div>
        )}

        {/* ── Staff Settings ──────────────────────────────────────────── */}
        {tab === 'staff' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Staffing Requirements</h3>
            <div className="grid sm:grid-cols-3 gap-5">
              <NF label="Min Waiters Per Shift" k="minWaitersPerShift" />
              <NF label="Min Chefs Per Shift" k="minChefsPerShift" />
              <NF label="Max Tables Per Waiter" k="maxTablesPerWaiter" />
            </div>
            <NF label="Break Duration" k="breakDuration" suffix="minutes" />
          </div>
        )}

        {/* ── Safety Settings ─────────────────────────────────────────── */}
        {tab === 'safety' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Hygiene & Food Safety</h3>
            <div className="space-y-3">
              <Toggle label="Temperature Logging Enabled" k="temperatureLoggingEnabled" />
              <Toggle label="Food Safety Training Required" k="foodSafetyTrainingRequired" />
              <Toggle label="HACCP Compliance" k="hacccpCompliance" />
            </div>
            <NF label="Sanitation Check Interval" k="sanitationCheckInterval" suffix="minutes" />
          </div>
        )}

      </div>
    </div>
  );
}
