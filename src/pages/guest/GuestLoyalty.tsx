import { useBooking } from '../../context/BookingContext';
import { FaStar, FaGift, FaArrowRight } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const TIERS = [
  { name: 'Silver',   min: 0,    max: 999,   color: 'bg-gray-300',     text: 'text-gray-600',  perks: ['5% discount on rooms', 'Free airport Wi-Fi', 'Late check-out (1 PM)'] },
  { name: 'Gold',     min: 1000, max: 4999,  color: 'bg-yellow-400',   text: 'text-yellow-700', perks: ['10% discount on rooms', 'Free breakfast daily', 'Room upgrade (subject to availability)', 'Early check-in from 1 PM'] },
  { name: 'Platinum', min: 5000, max: 99999, color: 'bg-accent',       text: 'text-white',     perks: ['15% discount on rooms', 'Free full board', 'Guaranteed suite upgrade', 'Airport transfer included', 'Complimentary spa treatment'] },
];

export default function GuestLoyalty() {
  const { currentGuest, getGuestBookings } = useBooking();
  const bookings = getGuestBookings(currentGuest?.id ?? '');
  const totalSpent = bookings.filter(b => b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0);
  const points = Math.floor(totalSpent); // $1 = 1 point

  const currentTier = TIERS.slice().reverse().find(t => points >= t.min) ?? TIERS[0];
  const nextTier    = TIERS[TIERS.indexOf(currentTier) + 1];
  const progress    = nextTier
    ? Math.min(100, Math.round(((points - currentTier.min) / (nextTier.min - currentTier.min)) * 100))
    : 100;

  const history = [
    { desc: 'Welcome bonus',    pts: +100, date: currentGuest?.createdAt?.slice(0, 10) ?? '' },
    ...bookings.filter(b => b.paymentStatus === 'paid').map(b => ({
      desc: `Stay: ${b.roomName}`, pts: Math.floor(b.totalPrice), date: b.checkOut,
    })),
  ];

  return (
    <div>
      <h2 className="font-primary text-3xl mb-1">Loyalty Programme</h2>
      <p className="text-gray-400 text-sm mb-8">Earn points with every stay and unlock exclusive rewards.</p>

      {/* Points card */}
      <div className="bg-gradient-to-br from-primary to-gray-800 text-white p-8 mb-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 opacity-5"
          style={{ backgroundImage: 'radial-gradient(white 2px, transparent 2px)', backgroundSize: '16px 16px' }} />
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-white/50 text-xs mb-2">Bloom Addis Rewards</p>
            <p className="font-primary text-5xl text-accent mb-1">{points.toLocaleString()}</p>
            <p className="font-tertiary uppercase tracking-[3px] text-xs text-white/50">Total Points</p>
          </div>
          <div className="text-right">
            <div className={`inline-flex items-center gap-2 px-5 py-2 ${currentTier.color} mb-2`}>
              <FaStar className="text-sm" />
              <span className={`font-tertiary uppercase tracking-[3px] text-sm font-bold ${currentTier.text}`}>
                {currentTier.name} Member
              </span>
            </div>
            <p className="text-white/40 text-xs font-tertiary uppercase tracking-[2px]">
              Total spent: ${totalSpent.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Progress to next tier */}
        {nextTier && (
          <div className="mt-6 relative z-10">
            <div className="flex justify-between text-xs font-tertiary uppercase tracking-[2px] text-white/40 mb-2">
              <span>{currentTier.name}</span>
              <span>{nextTier.name} — {(nextTier.min - points).toLocaleString()} pts away</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-accent transition-all duration-700" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        {!nextTier && (
          <div className="mt-4 relative z-10">
            <p className="text-accent font-tertiary uppercase tracking-[3px] text-xs flex items-center gap-2">
              <FaStar /> You have reached the highest tier — Platinum Member!
            </p>
          </div>
        )}
      </div>

      {/* Tier benefits */}
      <div className="grid sm:grid-cols-3 gap-5 mb-8">
        {TIERS.map(tier => (
          <div key={tier.name}
            className={`border p-6 transition-all ${currentTier.name === tier.name ? 'border-accent shadow-md' : 'border-gray-100'}`}>
            <div className={`inline-flex items-center gap-2 px-4 py-1.5 mb-4 ${tier.color}`}>
              <FaStar className="text-xs" />
              <span className={`font-tertiary uppercase tracking-[3px] text-xs font-bold ${tier.text}`}>{tier.name}</span>
            </div>
            <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px] mb-3">
              {tier.min.toLocaleString()}+ points
            </p>
            <ul className="space-y-2">
              {tier.perks.map(p => (
                <li key={p} className="flex items-start gap-2 text-xs text-gray-600">
                  <FaGift className="text-accent text-[10px] mt-0.5 shrink-0" /> {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Points history */}
      <div className="bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex justify-between items-center">
          <h3 className="font-primary text-xl">Points History</h3>
          <span className="text-xs font-tertiary uppercase tracking-[2px] text-gray-300">$10 spent = 1 point</span>
        </div>
        <div className="divide-y divide-gray-50">
          {[{ desc: 'Welcome Bonus', pts: 100, date: currentGuest?.createdAt?.slice(0, 10) ?? '' }, ...history.slice(1)].map((h, i) => (
            <div key={i} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-medium">{h.desc}</p>
                <p className="text-xs text-gray-400">{h.date}</p>
              </div>
              <span className="text-accent font-tertiary font-bold text-sm">+{h.pts} pts</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <Link to="/rooms"
          className="inline-flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-8 py-3 hover:bg-accent-hover transition-colors">
          Earn More Points — Book a Stay <FaArrowRight className="text-[9px]" />
        </Link>
      </div>
    </div>
  );
}
