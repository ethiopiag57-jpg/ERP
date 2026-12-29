/**
 * Restaurant Settings — basic info, operating hours, tax rate.
 * (Local state only — extend to API when a settings model is added.)
 */
import { useState } from 'react';
import { FaCheck, FaSave } from 'react-icons/fa';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface Hours { open: string; close: string; closed: boolean }

const DEFAULT_HOURS: Record<string, Hours> = Object.fromEntries(
  DAYS.map(d => [d, { open: '07:00', close: '22:00', closed: d === 'Sunday' }])
);

export default function RestaurantSettings() {
  const [name,    setName]    = useState(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').name    ?? 'Bloom Addis Restaurant'; } catch { return 'Bloom Addis Restaurant'; } });
  const [phone,   setPhone]   = useState(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').phone   ?? '+251 11 234 5678'; } catch { return '+251 11 234 5678'; } });
  const [email,   setEmail]   = useState(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').email   ?? 'restaurant@addisbloom.com'; } catch { return 'restaurant@addisbloom.com'; } });
  const [address, setAddress] = useState(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').address ?? 'Bloom Addis Hotel, Addis Ababa'; } catch { return 'Bloom Addis Hotel, Addis Ababa'; } });
  const [tax,     setTax]     = useState(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').tax     ?? '15'; } catch { return '15'; } });
  const [currency, setCurrency] = useState(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').currency ?? 'USD'; } catch { return 'USD'; } });
  const [hours,   setHours]   = useState<Record<string, Hours>>(() => { try { return JSON.parse(localStorage.getItem('restaurant_settings') ?? '{}').hours ?? DEFAULT_HOURS; } catch { return DEFAULT_HOURS; } });
  const [saved,   setSaved]   = useState(false);

  const toggleDay = (day: string) =>
    setHours(h => ({ ...h, [day]: { ...h[day], closed: !h[day].closed } }));

  const setHour = (day: string, field: 'open' | 'close', value: string) =>
    setHours(h => ({ ...h, [day]: { ...h[day], [field]: value } }));

  const handleSave = () => {
    // Persist to localStorage as a demo; swap for an API call in production
    localStorage.setItem('restaurant_settings', JSON.stringify({
      name, phone, email, address, tax, currency, hours,
    }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl">
      <h2 className="font-primary text-3xl mb-1">Settings</h2>
      <p className="text-gray-400 text-sm mb-8">Configure your restaurant information and preferences.</p>

      <div className="space-y-6">
        {/* Restaurant Information */}
        <div className="bg-white shadow-sm p-6 space-y-4">
          <h3 className="font-primary text-lg border-b border-gray-50 pb-3">Restaurant Information</h3>

          {[
            { label: 'Restaurant Name', value: name,    setter: setName    },
            { label: 'Phone',           value: phone,   setter: setPhone   },
            { label: 'Email',           value: email,   setter: setEmail   },
            { label: 'Address',         value: address, setter: setAddress },
          ].map(({ label, value, setter }) => (
            <div key={label}>
              <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5">
                {label}
              </label>
              <input value={value} onChange={e => setter(e.target.value)}
                className="w-full border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-accent" />
            </div>
          ))}
        </div>

        {/* Billing */}
        <div className="bg-white shadow-sm p-6 space-y-4">
          <h3 className="font-primary text-lg border-b border-gray-50 pb-3">Billing & Tax</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5">
                Tax Rate (%)
              </label>
              <input type="number" step="0.1" min="0" max="100" value={tax}
                onChange={e => setTax(e.target.value)}
                className="w-full border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label className="block font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mb-1.5">
                Currency
              </label>
              <select value={currency} onChange={e => setCurrency(e.target.value)}
                className="w-full border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-accent bg-white">
                {['USD', 'ETB', 'EUR', 'GBP'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Operating hours */}
        <div className="bg-white shadow-sm p-6">
          <h3 className="font-primary text-lg border-b border-gray-50 pb-3 mb-4">Operating Hours</h3>
          <div className="space-y-3">
            {DAYS.map(day => (
              <div key={day} className="flex items-center gap-4">
                <div className="w-28 shrink-0">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={!hours[day].closed}
                      onChange={() => toggleDay(day)}
                      className="w-4 h-4 accent-accent" />
                    <span className="text-sm font-medium text-gray-700">{day.slice(0, 3)}</span>
                  </label>
                </div>
                {hours[day].closed ? (
                  <span className="text-xs text-red-400 font-tertiary uppercase tracking-[2px]">Closed</span>
                ) : (
                  <div className="flex items-center gap-2">
                    <input type="time" value={hours[day].open}
                      onChange={e => setHour(day, 'open', e.target.value)}
                      className="border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:border-accent" />
                    <span className="text-gray-400 text-xs">to</span>
                    <input type="time" value={hours[day].close}
                      onChange={e => setHour(day, 'close', e.target.value)}
                      className="border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:border-accent" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Save */}
        <button onClick={handleSave}
          className={`flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-xs px-8 py-3.5 transition-all
            ${saved
              ? 'bg-green-500 text-white'
              : 'bg-accent text-white hover:bg-accent-hover'}`}>
          {saved ? <><FaCheck /> Saved!</> : <><FaSave /> Save Settings</>}
        </button>
      </div>
    </div>
  );
}
