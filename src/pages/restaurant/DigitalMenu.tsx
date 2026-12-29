/**
 * DigitalMenu — public QR menu. Opens instantly on scan, no login, no popup.
 * Route: /restaurant/table/:number
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, useLocation } from 'react-router-dom';
import * as api from '../../api';
import type {
  ApiMenuItem, ApiOrder, ApiPublicCombo, ApiPublicPromo,
  ApiPublicNamedMenu, ApiPublicSchedule,
} from '../../api';
import {
  FaShoppingCart, FaPlus, FaMinus, FaTrash, FaCheckCircle,
  FaSpinner, FaSearch, FaTimes, FaFire, FaLeaf,
  FaChevronRight, FaUtensils, FaArrowLeft, FaHeart,
  FaClock, FaTag, FaBell, FaWifi, FaInfoCircle, FaPhoneAlt, FaCopy,
} from 'react-icons/fa';

// ─── Types ────────────────────────────────────────────────────────────────────
interface MenuCategory { id: number; name: string; description?: string; icon: string; items: ApiMenuItem[]; }
interface CartItem { item: ApiMenuItem; quantity: number; notes: string; }

type OrderStatus = 'new' | 'pending' | 'preparing' | 'ready' | 'served' | 'paid' | 'cancelled';

const STATUS_STEPS: { key: OrderStatus; label: string; icon: string }[] = [
  { key: 'new', label: 'Received', icon: '📋' },
  { key: 'preparing', label: 'Preparing', icon: '👨‍🍳' },
  { key: 'ready', label: 'Ready', icon: '✅' },
  { key: 'served', label: 'Served', icon: '🍽️' },
];
const STATUS_INDEX: Record<string, number> = {
  new: 0, pending: 0, preparing: 1, ready: 2, served: 3, paid: 3, cancelled: -1,
};

// ─── Badges ───────────────────────────────────────────────────────────────────
function Badges({ item, size = 'sm', hidePopular = false }: { item: ApiMenuItem; size?: 'sm' | 'xs'; hidePopular?: boolean }) {
  const cls = size === 'xs' ? 'text-[8px] px-1.5 py-0.5 gap-0.5' : 'text-[9px] px-2 py-0.5 gap-1';
  // Dietary tags from DB take priority; fall back to name-based heuristics
  const tags = item.dietary_tags_list ?? [];
  const isVeg = tags.includes('vegetarian') || tags.includes('vegan');
  const isHalal = tags.includes('halal');
  const spice = item.spice_level;
  // Heuristic spicy fallback if no spice_level set
  const heuristicSpicy = !spice && /\b(berbere|mitmita|firfir|wat|spicy|hot)\b/.test((item.name + ' ' + (item.description ?? '')).toLowerCase());

  return (
    <div className="flex flex-wrap gap-1">
      {!hidePopular && item.is_featured && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-orange-100 text-orange-600`}><FaFire className="shrink-0" /> Popular</span>}
      {isVeg && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-green-100 text-green-600`}><FaLeaf className="shrink-0" /> {tags.includes('vegan') ? 'Vegan' : 'Veg'}</span>}
      {isHalal && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-emerald-100 text-emerald-700`}>☪️ Halal</span>}
      {(spice === 'hot' || spice === 'extra') && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-red-100 text-red-600`}>🌶 {spice === 'extra' ? 'Extra Hot' : 'Hot'}</span>}
      {(spice === 'mild' || spice === 'medium') && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-orange-50 text-orange-500`}>🌶 {spice === 'mild' ? 'Mild' : 'Medium'}</span>}
      {heuristicSpicy && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-red-100 text-red-600`}>🌶 Spicy</span>}
      {tags.includes('gluten_free') && <span className={`inline-flex items-center font-bold uppercase tracking-wide rounded-full ${cls} bg-yellow-50 text-yellow-700`}>🌾 GF</span>}
    </div>
  );
}

// ─── Order Status Tracker ─────────────────────────────────────────────────────
function OrderTracker({ order, onNew }: { order: ApiOrder; onNew: () => void }) {
  const [status, setStatus] = useState<OrderStatus>(order.status as OrderStatus);
  const stepIdx = STATUS_INDEX[status] ?? 0;
  const cancelled = status === 'cancelled';

  // Poll every 8 s for live status updates
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const fresh = await api.fetchRestaurantOrders({ table: order.table ?? undefined });
        const found = fresh.find(o => o.id === order.id);
        if (found) setStatus(found.status as OrderStatus);
      } catch { /* silent */ }
    }, 8000);
    return () => clearInterval(id);
  }, [order.id, order.table]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-12 bg-gray-50">
      {/* Icon */}
      <div className={`relative mb-6 w-28 h-28 rounded-full flex items-center justify-center shadow-2xl
        ${cancelled ? 'bg-red-100' : 'bg-green-500'}`}>
        {cancelled
          ? <FaTimes className="text-red-500 text-5xl" />
          : <FaCheckCircle className="text-white text-5xl" />}
        {!cancelled && <div className="absolute inset-0 rounded-full bg-green-400/20 animate-ping" />}
      </div>

      <h2 className="font-primary text-4xl text-gray-900 mb-1 text-center">
        {cancelled ? 'Order Cancelled' : 'Order Placed!'}
      </h2>
      <p className="text-gray-500 text-center mb-6">
        Order <strong>#{order.id}</strong> · {order.room_number ? <>Room <strong>{order.room_number}</strong> (Room Service)</> : <>Table <strong>{order.table_number ?? '—'}</strong></>}
      </p>

      {/* Status steps */}
      {!cancelled && (
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-6 mb-6">
          <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 text-center mb-4">Order Progress</p>
          <div className="flex items-center justify-between mb-2">
            {STATUS_STEPS.map((step, i) => (
              <div key={step.key} className="flex-1 flex flex-col items-center gap-1.5 relative">
                {/* Connector line */}
                {i > 0 && (
                  <div className={`absolute top-4 right-1/2 w-full h-0.5 -z-10
                    ${i <= stepIdx ? 'bg-green-400' : 'bg-gray-200'}`} />
                )}
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-base shadow-sm
                  transition-all duration-500
                  ${i <= stepIdx ? 'bg-green-500 scale-110' : 'bg-gray-100'}`}>
                  {step.icon}
                </div>
                <p className={`text-[9px] font-bold uppercase tracking-wide text-center
                  ${i <= stepIdx ? 'text-green-600' : 'text-gray-300'}`}>
                  {step.label}
                </p>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-gray-400 mt-3">
            {status === 'ready' || status === 'served' ? '🎉 Your order is ready!' : 'Updating live every 8 seconds…'}
          </p>
        </div>
      )}

      {/* Receipt */}
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-6 mb-6">
        <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 text-center mb-3">Receipt</p>
        <div className="space-y-2 mb-4">
          {order.items.map(item => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-700">{item.quantity}× {item.item_name}</span>
              <span className="font-semibold">${parseFloat(item.subtotal).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-gray-200 pt-3 space-y-1">
          <div className="flex justify-between text-xs text-gray-400"><span>Subtotal</span><span>${parseFloat(order.subtotal).toFixed(2)}</span></div>
          <div className="flex justify-between text-xs text-gray-400"><span>Tax (15%)</span><span>${parseFloat(order.tax).toFixed(2)}</span></div>
          <div className="flex justify-between font-bold text-gray-900 pt-1"><span>Total</span><span className="text-accent text-lg">${parseFloat(order.total).toFixed(2)}</span></div>
        </div>
      </div>

      <button onClick={onNew}
        className="flex items-center gap-2 bg-accent text-white font-bold uppercase tracking-widest text-sm px-8 py-4 rounded-full shadow-xl shadow-accent/30 hover:bg-accent-hover transition-colors">
        <FaPlus className="text-xs" /> Order More
      </button>
    </div>
  );
}

// ─── Call Waiter Button ───────────────────────────────────────────────────────
function CallWaiterBtn({ tableNumber, roomNumber }: { tableNumber: string; roomNumber?: string }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const call = async () => {
    if (busy || sent) return;
    setBusy(true);
    try {
      await api.createOrder({
        table_number: tableNumber ? parseInt(tableNumber, 10) : undefined,
        order_type: roomNumber ? 'room_service' : 'dine_in',
        room_number: roomNumber || undefined,
        customer_name: roomNumber ? `Room ${roomNumber} Guest` : 'Waiter Request',
        notes: roomNumber ? `🔔 Room ${roomNumber} requested assistance` : '🔔 Guest requested waiter assistance',
        items: [],
      });
    } catch { /* even if it fails, show confirmation — staff see it */ }
    finally {
      setBusy(false);
      setSent(true);
      setTimeout(() => setSent(false), 30000); // reset after 30s
    }
  };

  return (
    <button onClick={call} disabled={busy}
      title={sent ? 'Waiter notified!' : 'Call Waiter'}
      className={`w-7 h-7 sm:w-auto sm:px-2.5 rounded-full flex items-center justify-center gap-1 text-[10px] font-bold shrink-0 transition-all ${sent
          ? 'bg-emerald-500 text-white'
          : 'bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100'
        }`}>
      {busy
        ? <FaSpinner className="animate-spin text-[11px]" />
        : sent
          ? <><FaCheckCircle className="text-[11px]" /> <span className="hidden sm:inline">Notified</span></>
          : <><FaBell className="text-amber-500 text-[11px]" /> <span className="hidden sm:inline">Waiter</span></>}
    </button>
  );
}

// ─── Info Panel (WiFi + Direct Call + Hours) ─────────────────────────────────
function InfoPanel({ roomNumber, hotelName, hotelPhone, onClose }: {
  roomNumber?: string;
  hotelName: string;
  hotelPhone: string;
  onClose: () => void;
}) {
  const [copiedWifi, setCopiedWifi] = useState(false);
  const wifiPass = 'bloom2024';

  const copyWifi = () => {
    navigator.clipboard?.writeText(wifiPass);
    setCopiedWifi(true);
    setTimeout(() => setCopiedWifi(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white w-full max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 z-10 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-accent">{hotelName}</p>
            <h3 className="font-primary text-2xl text-gray-900">
              {roomNumber ? `Welcome · Room ${roomNumber}` : 'Hotel Information'}
            </h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center">
            <FaTimes className="text-xs" />
          </button>
        </div>

        <div className="space-y-3">
          {/* Free WiFi */}
          <div className="flex items-start justify-between gap-3 bg-blue-50 border border-blue-100 rounded-2xl p-3.5">
            <div className="flex items-start gap-3">
              <FaWifi className="text-blue-500 text-lg shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-800 text-sm">Free Guest WiFi</p>
                <p className="text-gray-600 text-xs mt-0.5">Network: <strong>BloomAddis_Guest</strong></p>
                <p className="text-gray-600 text-xs">Password: <strong>{wifiPass}</strong></p>
              </div>
            </div>
            <button type="button" onClick={copyWifi}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-700 text-[10px] font-bold">
              <FaCopy className="text-[9px]" /> {copiedWifi ? 'Copied!' : 'Copy'}
            </button>
          </div>

          {/* Direct Call / Reception */}
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-start gap-3">
              <FaPhoneAlt className="text-emerald-600 text-base shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-gray-800 text-sm">Direct Call &amp; Reception</p>
                <p className="text-gray-600 text-xs mt-0.5">In-Room Phone: <strong>Dial 0</strong> (Front Desk) · <strong>Dial 9</strong> (Room Service)</p>
              </div>
            </div>
            {hotelPhone && (
              <a href={`tel:${hotelPhone.replace(/\s+/g, '')}`}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors">
                <FaPhoneAlt className="text-[10px]" /> Call Direct · {hotelPhone}
              </a>
            )}
          </div>

          {/* Restaurant Hours */}
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-3.5">
            <FaClock className="text-amber-500 text-lg shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-gray-800 text-sm">Restaurant &amp; Room Service Hours</p>
              <p className="text-gray-600 text-xs mt-0.5">Breakfast: 6:30 – 10:30 AM · Lunch: 12:00 – 3:00 PM</p>
              <p className="text-gray-600 text-xs">Dinner: 6:00 – 10:30 PM</p>
            </div>
          </div>
        </div>

        <button onClick={onClose}
          className="mt-4 w-full py-3 rounded-2xl text-white font-bold text-xs uppercase tracking-widest shadow-md"
          style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
          Browse Menu &amp; Order
        </button>
      </div>
    </div>
  );
}

// ─── Item Detail Modal ────────────────────────────────────────────────────────
function ItemModal({ item, inCart, existingNotes, liked, onToggleLike, onAddWithOptions, onRemove, onClose }: {
  item: ApiMenuItem; inCart: number; existingNotes: string; liked: boolean;
  onToggleLike: () => void;
  onAddWithOptions: (notes: string, unitPriceOverride?: number) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const activeVariants = (item.variants ?? []).filter(v => v.is_active);
  const modGroups = item.modifier_groups ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    activeVariants.length > 0 ? activeVariants[0].id : null
  );
  const [selectedMods, setSelectedMods] = useState<Record<number, number[]>>({});
  const [notes, setNotes] = useState(existingNotes);
  const available = item.status === 'available';

  const basePrice = parseFloat(item.effective_price ?? item.price);
  const origPrice = parseFloat(item.price);
  const hasDiscount = !!item.effective_price && basePrice < origPrice;
  const selectedVariant = activeVariants.find(v => v.id === selectedVariantId) ?? null;
  const variantPrice = selectedVariant ? parseFloat(selectedVariant.price) : basePrice;

  const modDelta = modGroups.reduce((sum, g) => {
    const picked = selectedMods[g.id] ?? [];
    return sum + picked.reduce((s, modId) => {
      const m = g.modifiers.find(x => x.id === modId);
      return s + (m ? parseFloat(m.price_delta) : 0);
    }, 0);
  }, 0);

  const unitPrice = variantPrice + modDelta;

  const toggleMod = (group: NonNullable<ApiMenuItem['modifier_groups']>[number], modId: number) => {
    setSelectedMods(prev => {
      const cur = prev[group.id] ?? [];
      if (cur.includes(modId)) {
        return { ...prev, [group.id]: cur.filter(id => id !== modId) };
      }
      if (group.max_select === 1) {
        return { ...prev, [group.id]: [modId] };
      }
      if (group.max_select > 0 && cur.length >= group.max_select) {
        return prev;
      }
      return { ...prev, [group.id]: [...cur, modId] };
    });
  };

  const buildComposedNotes = () => {
    const parts: string[] = [];
    if (selectedVariant) parts.push(`Size: ${selectedVariant.label}`);
    for (const g of modGroups) {
      const picked = selectedMods[g.id] ?? [];
      if (picked.length > 0) {
        const names = picked.map(id => g.modifiers.find(m => m.id === id)?.name).filter(Boolean);
        if (names.length > 0) parts.push(`${g.name}: ${names.join(', ')}`);
      }
    }
    if (notes.trim()) parts.push(notes.trim());
    return parts.join(' · ');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative bg-white w-full sm:max-w-lg sm:rounded-3xl overflow-hidden shadow-2xl z-10 max-h-[95vh] flex flex-col rounded-t-3xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 sm:hidden shrink-0"><div className="w-10 h-1 bg-gray-200 rounded-full" /></div>
        <div className="relative shrink-0">
          {item.image_url
            ? <img src={item.image_url} alt={item.name} className="w-full h-64 sm:h-72 object-cover" />
            : <div className="w-full h-48 flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)' }}><FaUtensils className="text-6xl text-yellow-300" /></div>}
          <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-white to-transparent" />
          <div className="absolute top-3 left-3 right-3 flex justify-between">
            <button onClick={onClose} className="w-9 h-9 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-md text-gray-700"><FaArrowLeft className="text-sm" /></button>
            <button onClick={onToggleLike} className="w-9 h-9 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-md"><FaHeart className={`text-sm transition-colors ${liked ? 'text-red-500' : 'text-gray-400'}`} /></button>
          </div>
          {!available && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><span className="bg-white text-gray-800 font-bold uppercase tracking-widest text-xs px-5 py-2 rounded-full shadow">Sold Out</span></div>}
        </div>
        <div className="flex-1 overflow-y-auto px-5 pt-3 pb-6">
          <Badges item={item} />
          <h2 className="font-primary text-2xl mt-2 mb-1 text-gray-900">{item.name}</h2>
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <span className="text-2xl font-bold text-accent">${unitPrice.toFixed(2)}</span>
            {hasDiscount && !selectedVariant && (
              <>
                <span className="text-sm text-gray-400 line-through">${origPrice.toFixed(2)}</span>
                <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                  {item.price_rule_label || 'Special'}
                </span>
              </>
            )}
            {item.prep_time
              ? <span className="flex items-center gap-1.5 text-gray-400 text-xs"><FaClock className="text-[10px]" /> {item.prep_time} min</span>
              : <span className="flex items-center gap-1.5 text-gray-400 text-xs"><FaClock className="text-[10px]" /> 15–25 min</span>}
            {item.calories && <span className="flex items-center gap-1.5 text-gray-400 text-xs">🔥 {item.calories} kcal</span>}
            <span className="flex items-center gap-1.5 text-gray-400 text-xs"><FaTag className="text-[10px]" /> {item.category_name}</span>
          </div>
          {item.description && <p className="text-gray-500 text-sm leading-relaxed mb-4 border-t border-gray-100 pt-3">{item.description}</p>}

          {/* Variants (Size / Portion) */}
          {activeVariants.length > 0 && (
            <div className="mb-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Choose Size / Portion</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {activeVariants.map(v => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all ${selectedVariantId === v.id
                        ? 'border-accent bg-accent/10 text-gray-900 shadow-sm'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                      }`}
                  >
                    <p className="text-xs font-bold">{v.label}</p>
                    <p className="text-[11px] text-accent font-semibold">${parseFloat(v.price).toFixed(2)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Modifiers & Add-ons */}
          {modGroups.length > 0 && (
            <div className="space-y-3 mb-4">
              {modGroups.map(g => {
                const activeMods = g.modifiers.filter(m => m.is_active);
                if (activeMods.length === 0) return null;
                return (
                  <div key={g.id} className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-bold text-gray-800">{g.name}</p>
                      <span className="text-[10px] text-gray-400">
                        {g.required ? 'Required' : 'Optional'} · {g.max_select === 1 ? 'Pick 1' : `Up to ${g.max_select}`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMods.map(m => {
                        const picked = (selectedMods[g.id] ?? []).includes(m.id);
                        const delta = parseFloat(m.price_delta);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => toggleMod(g, m.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${picked
                                ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                              }`}
                          >
                            {m.name} {delta > 0 ? `(+$${delta.toFixed(2)})` : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Dietary perks */}
          <div className="flex gap-2 flex-wrap mb-3">
            <span className="bg-gray-50 text-gray-500 text-[10px] font-medium px-2.5 py-1 rounded-full border border-gray-100">Freshly prepared 👨‍🍳</span>
            <span className="bg-gray-50 text-gray-500 text-[10px] font-medium px-2.5 py-1 rounded-full border border-gray-100">Local ingredients 🌿</span>
            {(item.dietary_tags_list ?? []).map(tag => (
              <span key={tag} className="bg-green-50 text-green-700 text-[10px] font-medium px-2.5 py-1 rounded-full border border-green-100">
                {tag === 'vegetarian' ? '🌿 Vegetarian' : tag === 'vegan' ? '🥦 Vegan' : tag === 'halal' ? '☪️ Halal' : tag === 'gluten_free' ? '🌾 Gluten-Free' : tag === 'dairy_free' ? '🥛 Dairy-Free' : '🥜 Nut-Free'}
              </span>
            ))}
          </div>

          {/* Allergen warning */}
          {item.allergens_list && item.allergens_list.length > 0 && (
            <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 mb-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-1">⚠ Contains Allergens</p>
              <p className="text-xs text-red-600">{item.allergens_list.join(', ')}</p>
            </div>
          )}

          {/* Special instructions */}
          {available && (
            <div className="mt-3">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1.5">Special Instructions (Optional)</label>
              <input
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="e.g. Less spicy, no onions, sauce on the side…"
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent bg-gray-50 focus:bg-white transition-colors"
              />
            </div>
          )}
        </div>
        <div className="px-5 py-4 border-t border-gray-100 bg-white shrink-0">
          {!available ? (
            <div className="w-full py-3 bg-gray-100 text-gray-400 text-sm font-bold text-center rounded-2xl">Currently Unavailable</div>
          ) : inCart > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-4 bg-gray-100 rounded-2xl px-4 py-2">
                <button onClick={onRemove} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center text-accent hover:scale-110 transition-transform"><FaMinus className="text-xs" /></button>
                <span className="text-xl font-bold text-gray-900 w-5 text-center">{inCart}</span>
                <button onClick={() => onAddWithOptions(buildComposedNotes(), unitPrice)} className="w-8 h-8 rounded-full bg-accent shadow flex items-center justify-center text-white hover:scale-110 transition-transform"><FaPlus className="text-xs" /></button>
              </div>
              <button onClick={() => { onAddWithOptions(buildComposedNotes(), unitPrice); onClose(); }} className="flex-1 bg-accent text-white font-bold text-sm py-3.5 px-4 rounded-2xl hover:bg-accent-hover transition-colors text-center">
                Update · ${(unitPrice * inCart).toFixed(2)}
              </button>
            </div>
          ) : (
            <button onClick={() => { onAddWithOptions(buildComposedNotes(), unitPrice); onClose(); }} className="w-full flex items-center justify-between bg-accent text-white px-6 py-4 rounded-2xl font-bold text-sm hover:bg-accent-hover transition-all shadow-lg shadow-accent/30 group">
              <span>Add to Order</span>
              <span className="flex items-center gap-2"><span>${unitPrice.toFixed(2)}</span><div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center"><FaPlus className="text-[10px]" /></div></span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Menu Card ────────────────────────────────────────────────────────────────
function MenuCard({ item, inCart, liked, onToggleLike, onAdd, onRemove, onOpen }: {
  item: ApiMenuItem; inCart: number; liked: boolean;
  onToggleLike: () => void; onAdd: () => void; onRemove: () => void; onOpen: () => void;
}) {
  const available = item.status === 'available';
  return (
    <div className={`bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100/80 transition-all flex flex-col ${!available ? 'opacity-55' : 'hover:shadow-md hover:-translate-y-0.5'}`}>
      <div className="relative">
        <button onClick={onOpen} className="relative block w-full">
          {item.image_url
            ? <img src={item.image_url} alt={item.name} className="w-full h-28 object-cover" loading="lazy" />
            : <div className="w-full h-28 flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)' }}><FaUtensils className="text-2xl text-yellow-300" /></div>}
          {item.is_featured && <div className="absolute top-2 left-2 flex items-center gap-1 bg-orange-500 text-white text-[8px] font-bold uppercase px-2 py-0.5 rounded-full shadow"><FaFire className="text-[7px]" /> Popular</div>}
          {item.prep_time && available && (
            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
              <FaClock className="text-[8px]" /> {item.prep_time}m
            </div>
          )}
          {!available && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><span className="bg-white/90 text-gray-700 text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full">Sold Out</span></div>}
        </button>
        <button
          type="button"
          onClick={onToggleLike}
          aria-label="Favorite"
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
        >
          <FaHeart className={`text-[11px] ${liked ? 'text-red-500' : 'text-gray-300'}`} />
        </button>
      </div>
      <div className="p-2.5 flex flex-col flex-1">
        <button onClick={onOpen} className="block w-full text-left mb-1.5">
          <h4 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-1">{item.name}</h4>
          {item.description && <p className="text-[11px] text-gray-400 mt-0.5 line-clamp-2 leading-relaxed">{item.description}</p>}
        </button>
        <Badges item={item} size="xs" hidePopular />
        <div className="flex items-center justify-between mt-auto pt-2.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-accent font-bold">${parseFloat(item.effective_price ?? item.price).toFixed(2)}</span>
            {item.effective_price && parseFloat(item.effective_price) < parseFloat(item.price) && (
              <span className="text-[10px] text-gray-400 line-through">${parseFloat(item.price).toFixed(2)}</span>
            )}
          </div>
          {available && (inCart > 0 ? (
            <div className="flex items-center gap-1.5">
              <button onClick={onRemove} className="w-6 h-6 rounded-full border-2 border-accent/40 text-accent flex items-center justify-center"><FaMinus className="text-[8px]" /></button>
              <span className="text-sm font-bold text-accent w-4 text-center">{inCart}</span>
              <button onClick={onAdd} className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center shadow-md shadow-accent/30"><FaPlus className="text-[8px]" /></button>
            </div>
          ) : (
            <button onClick={onOpen} className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center shadow-md shadow-accent/30 active:scale-90" title="Choose options & add"><FaPlus className="text-xs" /></button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Cart Drawer ──────────────────────────────────────────────────────────────
function CartDrawer({ cart, cartTotal, cartCount, roomNumber, customerName, orderNotes, submitting, submitError,
  onUpdateEntry, onRemoveItem, onNameChange, onNotesChange, onClose, onSubmit,
}: {
  cart: CartItem[]; cartTotal: number; cartCount: number; roomNumber?: string;
  customerName: string; orderNotes: string; submitting: boolean; submitError: string | null;
  onUpdateEntry: (id: number, qty: number, notes: string) => void;
  onRemoveItem: (id: number) => void;
  onNameChange: (v: string) => void; onNotesChange: (v: string) => void;
  onClose: () => void; onSubmit: () => void;
}) {
  const [showExtras, setShowExtras] = useState(!roomNumber);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white w-full sm:max-w-sm h-full max-h-[94vh] sm:max-h-screen flex flex-col z-10 rounded-t-3xl sm:rounded-none shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 sm:hidden shrink-0"><div className="w-12 h-1.5 bg-gray-200 rounded-full" /></div>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center"><FaShoppingCart className="text-white text-xs" /></div>
            <div>
              <h2 className="font-bold text-gray-900 text-base leading-none">Your Order</h2>
              <p className="text-gray-400 text-[10px] mt-0.5">
                {roomNumber ? `Room ${roomNumber} · Room Service` : `${cartCount} item${cartCount !== 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500"><FaTimes className="text-xs" /></button>
        </div>
        {roomNumber && (
          <div className="mx-4 mt-3 bg-amber-50 border border-amber-200/80 rounded-xl px-3.5 py-2 text-xs text-amber-800 flex items-center gap-2 shrink-0">
            <span>🛎️</span>
            <span>Delivering directly to <strong>Room {roomNumber}</strong></span>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          {cart.length === 0
            ? <div className="flex flex-col items-center justify-center h-full text-center py-16"><div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4"><FaShoppingCart className="text-3xl text-gray-300" /></div><p className="font-semibold text-gray-500">Cart is empty</p></div>
            : cart.map(entry => (
              <div key={entry.item.id} className="flex gap-3 bg-gray-50 rounded-2xl p-3">
                {entry.item.image_url && <img src={entry.item.image_url} alt={entry.item.name} className="w-16 h-16 rounded-xl object-cover shrink-0" loading="lazy" />}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-1">
                    <p className="font-semibold text-sm text-gray-900 leading-tight line-clamp-1">{entry.item.name}</p>
                    <button onClick={() => onRemoveItem(entry.item.id)} className="text-gray-300 hover:text-red-400 shrink-0 mt-0.5"><FaTrash className="text-[10px]" /></button>
                  </div>
                  <p className="text-accent font-bold text-sm mt-0.5">${(parseFloat(entry.item.price) * entry.quantity).toFixed(2)}</p>
                  <input value={entry.notes} onChange={e => onUpdateEntry(entry.item.id, entry.quantity, e.target.value)} placeholder="Special requests…" className="mt-1.5 w-full text-xs border border-gray-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-accent bg-white" />
                </div>
                <div className="flex flex-col items-center justify-center gap-1.5 shrink-0">
                  <button onClick={() => onUpdateEntry(entry.item.id, entry.quantity + 1, entry.notes)} className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center"><FaPlus className="text-[9px]" /></button>
                  <span className="text-sm font-bold text-gray-900 w-4 text-center">{entry.quantity}</span>
                  <button onClick={() => entry.quantity > 1 ? onUpdateEntry(entry.item.id, entry.quantity - 1, entry.notes) : onRemoveItem(entry.item.id)} className="w-7 h-7 rounded-full border-2 border-gray-200 text-gray-500 flex items-center justify-center">
                    {entry.quantity > 1 ? <FaMinus className="text-[9px]" /> : <FaTrash className="text-[9px]" />}
                  </button>
                </div>
              </div>
            ))}
        </div>
        {cart.length > 0 && (
          <div className="px-4 py-3.5 border-t border-gray-100 bg-white space-y-2.5 shrink-0">
            <div className="bg-gray-50 rounded-2xl px-4 py-2.5 space-y-1">
              <div className="flex justify-between text-xs text-gray-500"><span>Subtotal</span><span>${cartTotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-xs text-gray-500"><span>Tax (15%)</span><span>${(cartTotal * 0.15).toFixed(2)}</span></div>
              <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-1.5 mt-1"><span>Total</span><span className="text-accent text-base">${(cartTotal * 1.15).toFixed(2)}</span></div>
            </div>
            {roomNumber && !showExtras && (
              <button type="button" onClick={() => setShowExtras(true)} className="text-[11px] font-medium text-gray-400 hover:text-accent">
                + Add name or delivery note (optional)
              </button>
            )}
            {showExtras && (
              <>
                <input value={customerName} onChange={e => onNameChange(e.target.value)} placeholder="Your name (optional)" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                <textarea value={orderNotes} onChange={e => onNotesChange(e.target.value)} placeholder="Allergies or special requests…" rows={2} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-accent resize-none" />
              </>
            )}
            {submitError && <p className="text-red-500 text-xs bg-red-50 rounded-xl px-3 py-2 flex items-start gap-2"><FaInfoCircle className="mt-0.5 shrink-0" /> {submitError}</p>}
            <button onClick={onSubmit} disabled={submitting} className="w-full bg-accent text-white font-bold uppercase tracking-widest text-sm py-3.5 rounded-2xl hover:bg-accent-hover active:scale-[0.98] transition-all shadow-xl shadow-accent/30 disabled:opacity-50 flex items-center justify-center gap-2">
              {submitting ? <><FaSpinner className="animate-spin" /> Placing Order…</> : <><FaCheckCircle /> {roomNumber ? `Send to Room ${roomNumber}` : 'Place Order'}</>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
// NO splash/welcome popup — menu opens instantly when QR is scanned.
export default function DigitalMenu() {
  const { number: routeNumber = '' } = useParams<{ number: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isRoomRoute = location.pathname.startsWith('/restaurant/room/');
  const roomNumber = isRoomRoute ? routeNumber : (searchParams.get('room') ?? '');
  const tableNumber = !isRoomRoute ? routeNumber : '';
  const tabsRef = useRef<HTMLDivElement>(null);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [combos, setCombos] = useState<ApiPublicCombo[]>([]);
  const [promotions, setPromotions] = useState<ApiPublicPromo[]>([]);
  const [namedMenus, setNamedMenus] = useState<ApiPublicNamedMenu[]>([]);
  const [activeSchedule, setActiveSchedule] = useState<ApiPublicSchedule | null>(null);
  const [selectedMenuId, setSelectedMenuId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [dietFilter, setDietFilter] = useState<'all' | 'popular' | 'veg' | 'halal' | 'gf' | 'spicy' | 'saved'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(() => {
    if (!roomNumber) return false;
    try { return !sessionStorage.getItem(`bloom_room_welcome_${roomNumber}`); }
    catch { return true; }
  });
  const [hotelInfo, setHotelInfo] = useState({ name: 'Bloom Addis Hotel', phone: '+251 11 123 4567' });
  const [showPromos, setShowPromos] = useState(false);

  useEffect(() => {
    api.fetchHotelSettings()
      .then(hs => setHotelInfo({
        name:  hs.hotel_name || 'Bloom Addis Hotel',
        phone: hs.phone || '+251 11 123 4567',
      }))
      .catch(() => {});
  }, []);

  const closeInfo = () => {
    setShowInfo(false);
    if (roomNumber) {
      try { sessionStorage.setItem(`bloom_room_welcome_${roomNumber}`, '1'); } catch { /* ignore */ }
    }
  };

  const cartStorageKey = roomNumber
    ? `bloom_menu_cart_room_${roomNumber}`
    : `bloom_menu_cart_${tableNumber || 'walkin'}`;
  const [favorites, setFavorites] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('bloom_menu_favs') ?? '[]'); } catch { return []; }
  });
  const [cart, setCart] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(cartStorageKey) ?? '[]'); } catch { return []; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [modalItem, setModalItem] = useState<ApiMenuItem | null>(null);
  const [customerName, setCustomerName] = useState(() => searchParams.get('guest') ?? '');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<ApiOrder | null>(null);

  useEffect(() => {
    try { localStorage.setItem(cartStorageKey, JSON.stringify(cart)); } catch { /* ignore */ }
  }, [cart, cartStorageKey]);

  const toggleFavorite = (itemId: number) => {
    setFavorites(prev => {
      const next = prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId];
      try { localStorage.setItem('bloom_menu_favs', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const loadMenu = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await api.fetchPublicMenu(tableNumber ? parseInt(tableNumber, 10) : undefined);
      const cats = (data.categories ?? []) as MenuCategory[];
      setCategories(cats);
      setCombos(data.combos ?? []);
      setPromotions(data.promotions ?? []);
      setNamedMenus(data.named_menus ?? []);
      setActiveSchedule(data.active_schedule ?? null);
      if (cats.length > 0) setActiveCategory(cats[0].id);
      const targetItemId = searchParams.get('item');
      if (targetItemId) {
        const idNum = parseInt(targetItemId, 10);
        const found = cats.flatMap(c => c.items).find(i => i.id === idNum);
        if (found) setModalItem(found);
      }
    } catch {
      setError('Could not load menu. Please ask a staff member for assistance.');
    } finally { setLoading(false); }
  }, [tableNumber, searchParams]);

  useEffect(() => { loadMenu(); }, [loadMenu]);

  const selectCategory = (id: number | null) => {
    setActiveCategory(id);
    setSearch(''); setSearchOpen(false);
    if (tabsRef.current) {
      const btn = tabsRef.current.querySelector(`[data-cat="${id ?? 'all'}"]`) as HTMLElement;
      if (btn) btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  };

  const addToCart = (item: ApiMenuItem, notes?: string, unitPriceOverride?: number) => setCart(prev => {
    const effectiveItem = unitPriceOverride != null
      ? { ...item, price: unitPriceOverride.toFixed(2) }
      : item.effective_price
        ? { ...item, price: item.effective_price }
        : item;
    const ex = prev.find(c => c.item.id === item.id);
    if (ex) return prev.map(c => c.item.id === item.id ? { ...c, item: effectiveItem, quantity: c.quantity + 1, notes: notes !== undefined ? notes : c.notes } : c);
    return [...prev, { item: effectiveItem, quantity: 1, notes: notes ?? '' }];
  });

  const removeFromCart = (itemId: number) => setCart(prev => {
    const ex = prev.find(c => c.item.id === itemId);
    if (!ex) return prev;
    if (ex.quantity <= 1) return prev.filter(c => c.item.id !== itemId);
    return prev.map(c => c.item.id === itemId ? { ...c, quantity: c.quantity - 1 } : c);
  });

  const updateCartEntry = (itemId: number, qty: number, notes: string) => {
    if (qty <= 0) { setCart(prev => prev.filter(c => c.item.id !== itemId)); return; }
    setCart(prev => prev.map(c => c.item.id === itemId ? { ...c, quantity: qty, notes } : c));
  };

  const cartTotal = cart.reduce((s, c) => s + parseFloat(c.item.price) * c.quantity, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  const handleOrder = async () => {
    if (cart.length === 0) return;
    setSubmitting(true); setSubmitError(null);
    try {
      const order = await api.createOrder({
        table_number: tableNumber ? parseInt(tableNumber, 10) : undefined,
        order_type: roomNumber ? 'room_service' : 'dine_in',
        room_number: roomNumber || undefined,
        customer_name: customerName.trim(),
        notes: orderNotes.trim(),
        items: cart.map(c => ({ menu_item_id: c.item.id, quantity: c.quantity, notes: c.notes })),
      });
      setPlacedOrder(order); setCart([]); setCartOpen(false);
    } catch (e: unknown) {
      const err = e as { body?: { detail?: string } };
      setSubmitError(err?.body?.detail ?? 'Failed to place order. Please try again.');
    } finally { setSubmitting(false); }
  };

  const activeNamedMenu = namedMenus.find(m => m.id === selectedMenuId) ?? null;
  const visibleCategories = activeNamedMenu
    ? categories.filter(c => activeNamedMenu.category_ids.includes(c.id))
    : categories;
  const allItems = visibleCategories.flatMap(c => c.items);
  const featuredItems = allItems.filter(i => i.is_featured && i.status === 'available');

  const applyFilterAndSort = (items: ApiMenuItem[]) => {
    const filtered = items.filter(i => {
      if (dietFilter === 'popular' && !i.is_featured) return false;
      if (dietFilter === 'saved' && !favorites.includes(i.id)) return false;
      const tags = i.dietary_tags_list ?? [];
      if (dietFilter === 'veg' && !tags.includes('vegetarian') && !tags.includes('vegan')) return false;
      if (dietFilter === 'halal' && !tags.includes('halal')) return false;
      if (dietFilter === 'gf' && !tags.includes('gluten_free')) return false;
      if (dietFilter === 'spicy' && !i.spice_level && !/\b(berbere|mitmita|firfir|wat|spicy|hot)\b/.test((i.name + ' ' + (i.description ?? '')).toLowerCase())) return false;
      return true;
    });
    if (sortBy === 'price_asc') return [...filtered].sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    if (sortBy === 'price_desc') return [...filtered].sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    return filtered;
  };

  const baseItems = search.trim()
    ? allItems.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || (i.description ?? '').toLowerCase().includes(search.toLowerCase()))
    : activeCategory !== null
      ? (categories.find(c => c.id === activeCategory)?.items ?? [])
      : allItems;

  const visibleItems = applyFilterAndSort(baseItems);

  // ── Order placed — show tracker ───────────────────────────────────────────
  if (placedOrder) return <OrderTracker order={placedOrder} onNew={() => setPlacedOrder(null)} />;

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: 'linear-gradient(160deg,#0f0c09,#1c1106)' }}>
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#c9a84c,#f5d07a)' }}><FaUtensils className="text-white text-2xl" /></div>
      <div className="flex gap-1.5">{[0, 1, 2].map(i => <span key={i} className="w-2 h-2 rounded-full bg-yellow-500/60 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>
      <p className="text-white/40 text-xs font-tertiary uppercase tracking-widest">Loading menu…</p>
    </div>
  );

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error) return (
    <div className="min-h-screen flex flex-col items-center justify-center px-8 text-center gap-4 bg-gray-50">
      <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center"><FaUtensils className="text-2xl text-red-300" /></div>
      <p className="font-semibold text-gray-700">Menu unavailable</p>
      <p className="text-gray-400 text-sm">{error}</p>
      <button onClick={loadMenu} className="bg-accent text-white font-bold uppercase tracking-widest text-xs px-6 py-3 rounded-full hover:bg-accent-hover transition-colors">Try Again</button>
    </div>
  );

  // ── Main render — opens instantly, NO popup ───────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 pb-28 digital-menu-compact">

      {/* ── Sticky header ── */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-1.5 max-w-2xl mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center shadow-sm shrink-0" style={{ background: 'linear-gradient(135deg,#c9a84c,#f5d07a)' }}>
              <FaUtensils className="text-white text-[11px]" />
            </div>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <p className="font-bold text-gray-900 text-xs truncate">
                {roomNumber ? `Room ${roomNumber} · Room Service` : tableNumber ? `Table ${tableNumber}` : 'Digital Menu'}
              </p>
              <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400 hidden sm:inline">· Bloom Addis</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {(tableNumber || roomNumber) && <CallWaiterBtn tableNumber={tableNumber} roomNumber={roomNumber} />}
            <button onClick={() => setShowInfo(true)} className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center shrink-0 hover:bg-gray-200 transition-colors">
              <FaInfoCircle className="text-[11px]" />
            </button>
            <button onClick={() => { setSearchOpen(o => !o); if (searchOpen) setSearch(''); }}
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${searchOpen ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
              {searchOpen ? <FaTimes className="text-[11px]" /> : <FaSearch className="text-[11px]" />}
            </button>
            <button onClick={() => setCartOpen(true)}
              className="relative w-7 h-7 sm:w-auto sm:px-2.5 rounded-full flex items-center justify-center gap-1 font-bold text-[11px] text-white shadow-sm shrink-0"
              style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
              <FaShoppingCart className="text-[11px]" />
              <span className="hidden sm:inline">{cartCount > 0 ? `${cartCount}` : 'Order'}</span>
              {cartCount > 0 && <span className="absolute -top-1 -right-1 sm:hidden w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{cartCount}</span>}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="px-4 pb-1.5 max-w-2xl mx-auto">
            <div className="relative">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Search dishes, ingredients…" className="w-full bg-gray-100 rounded-full pl-9 pr-4 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-accent/30" />
            </div>
          </div>
        )}

        {!search && (
          <div ref={tabsRef} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} className="flex gap-1.5 px-4 pb-1.5 overflow-x-auto scrollbar-hide max-w-2xl mx-auto">
            <button data-cat="all" onClick={() => selectCategory(null)}
              className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all ${activeCategory === null ? 'text-white shadow-sm' : 'bg-gray-100 text-gray-500'}`}
              style={activeCategory === null ? { background: 'linear-gradient(135deg,#c9a84c,#e8c060)' } : {}}>All</button>
            {categories.map(cat => (
              <button key={cat.id} data-cat={cat.id} onClick={() => selectCategory(cat.id)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all ${activeCategory === cat.id ? 'text-white shadow-sm' : 'bg-gray-100 text-gray-500'}`}
                style={activeCategory === cat.id ? { background: 'linear-gradient(135deg,#c9a84c,#e8c060)' } : {}}>
                {cat.icon && <span>{cat.icon}</span>}{cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Content ── */}
      <div className="max-w-2xl mx-auto px-4">
        {/* Sleek 1-Line Kitchen Status + Schedule + Offers Strip */}
        {!search && (
          <div className="mt-1.5 rounded-xl px-3 py-1.5 text-white shadow-sm"
            style={{ background: 'linear-gradient(135deg, #1c1917 0%, #292524 65%, #78551a 100%)' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Open
                </span>
                <span className="text-[11px] font-semibold truncate">
                  {activeSchedule ? activeSchedule.menu_name : 'Bloom Addis Kitchen'}
                </span>
                <span className="text-[10px] text-white/60 shrink-0">· {allItems.length}</span>
              </div>
              {promotions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPromos(v => !v)}
                  className="shrink-0 bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/30 text-amber-200 rounded-lg px-2 py-0.5 text-[10px] font-bold transition-colors"
                >
                  🎁 {promotions.length} Offer{promotions.length > 1 ? 's' : ''}
                </button>
              )}
            </div>

            {showPromos && promotions.length > 0 && (
              <div className="mt-2 pt-2 border-t border-white/10 space-y-1.5">
                {promotions.map(p => (
                  <div key={p.id} className="flex items-center justify-between bg-white/10 rounded-lg px-2.5 py-1.5 text-xs">
                    <div>
                      <p className="font-semibold text-white text-[11px]">{p.name}</p>
                      <p className="text-[10px] text-amber-200">
                        {p.discount_type === 'percentage' ? `${p.discount_value}% OFF` : p.discount_type === 'fixed_amount' ? `$${p.discount_value} OFF` : 'Buy 1 Get 1'}
                      </p>
                    </div>
                    {p.code && (
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(p.code!)}
                        className="font-mono text-[10px] font-bold bg-white text-gray-900 px-2 py-0.5 rounded"
                      >
                        {p.code}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Single Clean Filter & Menu/Sort Row */}
        <div style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} className="flex items-center gap-1.5 pt-2 pb-1 overflow-x-auto scrollbar-hide">
          {[
            { key: 'all', label: 'All' },
            { key: 'popular', label: '🔥 Popular' },
            { key: 'veg', label: '🌿 Veg' },
            { key: 'halal', label: '☪️ Halal' },
            { key: 'gf', label: '🌾 GF' },
            { key: 'spicy', label: '🌶 Spicy' },
            { key: 'saved', label: `❤️${favorites.length ? ` ${favorites.length}` : ''}` },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setDietFilter(f.key as typeof dietFilter)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border ${dietFilter === f.key
                  ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
            >
              {f.label}
            </button>
          ))}
          {namedMenus.length > 0 && (
            <select
              value={selectedMenuId ?? ''}
              onChange={e => { setSelectedMenuId(e.target.value ? Number(e.target.value) : null); setActiveCategory(null); }}
              className="shrink-0 bg-white border border-gray-200 rounded-full px-2.5 py-1 text-[11px] font-semibold text-gray-600 focus:outline-none focus:border-accent"
            >
              <option value="">All Menus</option>
              {namedMenus.map(nm => <option key={nm.id} value={nm.id}>{nm.name}</option>)}
            </select>
          )}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="ml-auto shrink-0 bg-white border border-gray-200 rounded-full px-2.5 py-1 text-[11px] font-semibold text-gray-600 focus:outline-none focus:border-accent"
          >
            <option value="default">Sort</option>
            <option value="price_asc">Price ↑</option>
            <option value="price_desc">Price ↓</option>
          </select>
        </div>

        {/* Combos & Bundles */}
        {!search && activeCategory === null && combos.length > 0 && (
          <div className="pt-3">
            <h3 className="font-primary text-base text-gray-900 mb-2">🍱 Combos &amp; Bundles</h3>
            <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
              {combos.map(c => (
                <div key={c.id} className="w-56 shrink-0 bg-white rounded-2xl border border-gray-200/80 p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-xs text-gray-900 line-clamp-1">{c.name}</p>
                    <span className="text-accent font-bold text-xs shrink-0">${parseFloat(c.price).toFixed(2)}</span>
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {c.components.slice(0, 3).map(cp => (
                      <p key={cp.id} className="text-[10px] text-gray-500 truncate">• {cp.quantity}× {cp.item_name}</p>
                    ))}
                  </div>
                  {c.saving > 0 && (
                    <span className="inline-block mt-1.5 text-[9px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                      Save ${c.saving.toFixed(2)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chef's Specials / Popular Carousel (when on Full Menu with no active filter) */}
        {!search && activeCategory === null && dietFilter === 'all' && featuredItems.length > 0 && (
          <div className="pt-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-primary text-lg text-gray-900 flex items-center gap-1.5">
                <FaFire className="text-orange-500 text-sm" /> Chef&apos;s Specials
              </h3>
              <button onClick={() => setDietFilter('popular')} className="text-accent text-xs font-bold hover:underline">View all</button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {featuredItems.slice(0, 6).map(item => (
                <div key={item.id} className="w-44 shrink-0">
                  <MenuCard
                    item={item}
                    inCart={cart.find(c => c.item.id === item.id)?.quantity ?? 0}
                    liked={favorites.includes(item.id)}
                    onToggleLike={() => toggleFavorite(item.id)}
                    onAdd={() => addToCart(item)}
                    onRemove={() => removeFromCart(item.id)}
                    onOpen={() => setModalItem(item)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 pb-1.5">
          {search
            ? <p className="text-gray-600 text-xs"><strong>{visibleItems.length}</strong> result{visibleItems.length !== 1 ? 's' : ''} for <strong className="text-accent">"{search}"</strong></p>
            : activeCategory !== null
              ? (() => { const cat = categories.find(c => c.id === activeCategory); return cat ? <div className="flex items-baseline gap-2 flex-wrap"><h2 className="font-primary text-lg text-gray-900">{cat.icon && <span className="mr-1">{cat.icon}</span>}{cat.name}</h2>{cat.description && <p className="text-gray-400 text-[11px] truncate">· {cat.description}</p>}</div> : null; })()
              : <div className="flex items-baseline gap-2"><h2 className="font-primary text-lg text-gray-900">{dietFilter === 'all' ? 'Full Menu' : 'Filtered Dishes'}</h2><p className="text-gray-400 text-[11px]">· {visibleItems.length} dishes</p></div>
          }
        </div>

        {categories.length === 0
          ? <div className="flex flex-col items-center justify-center py-24 text-center"><div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)' }}><FaUtensils className="text-4xl text-yellow-400" /></div><p className="font-semibold text-gray-500 text-lg">Menu coming soon</p><p className="text-gray-400 text-sm mt-1">Ask our staff for today's specials</p></div>
          : search || activeCategory !== null || dietFilter !== 'all' || sortBy !== 'default'
            ? <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-4">{visibleItems.length === 0 ? <div className="col-span-2 sm:col-span-3 text-center py-16 text-gray-400 text-sm">No dishes match your filter.</div> : visibleItems.map(item => <MenuCard key={item.id} item={item} inCart={cart.find(c => c.item.id === item.id)?.quantity ?? 0} liked={favorites.includes(item.id)} onToggleLike={() => toggleFavorite(item.id)} onAdd={() => addToCart(item)} onRemove={() => removeFromCart(item.id)} onOpen={() => setModalItem(item)} />)}</div>
            : <div className="space-y-8 pb-4">{categories.map(cat => cat.items.length === 0 ? null : (
              <section key={cat.id}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">{cat.icon && <span className="text-lg">{cat.icon}</span>}<h3 className="font-primary text-xl text-gray-900">{cat.name}</h3><span className="text-gray-400 text-xs">({cat.items.length})</span></div>
                  <button onClick={() => selectCategory(cat.id)} className="flex items-center gap-1 text-accent text-xs font-bold hover:underline">See all <FaChevronRight className="text-[9px]" /></button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{cat.items.slice(0, 4).map(item => <MenuCard key={item.id} item={item} inCart={cart.find(c => c.item.id === item.id)?.quantity ?? 0} liked={favorites.includes(item.id)} onToggleLike={() => toggleFavorite(item.id)} onAdd={() => addToCart(item)} onRemove={() => removeFromCart(item.id)} onOpen={() => setModalItem(item)} />)}</div>
                {cat.items.length > 4 && <button onClick={() => selectCategory(cat.id)} className="mt-3 w-full py-2.5 rounded-2xl border border-gray-200 text-gray-500 text-xs font-bold uppercase tracking-wide hover:border-accent hover:text-accent transition-colors flex items-center justify-center gap-2">+{cat.items.length - 4} more in {cat.name} <FaChevronRight className="text-[9px]" /></button>}
              </section>
            ))}</div>
        }
      </div>

      {/* ── Floating cart bar ── */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-sm">
          <button onClick={() => setCartOpen(true)}
            className="w-full flex items-center justify-between px-5 py-4 rounded-2xl text-white font-bold shadow-2xl shadow-accent/40 active:scale-[0.98] transition-all"
            style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}>
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center text-sm font-bold">{cartCount}</div>
              <span className="text-sm">View Order</span>
            </div>
            <span className="text-lg font-bold">${(cartTotal * 1.15).toFixed(2)}</span>
          </button>
        </div>
      )}

      {/* ── Modals ── */}
      {modalItem && (
        <ItemModal
          item={modalItem}
          inCart={cart.find(c => c.item.id === modalItem.id)?.quantity ?? 0}
          existingNotes={cart.find(c => c.item.id === modalItem.id)?.notes ?? ''}
          liked={favorites.includes(modalItem.id)}
          onToggleLike={() => toggleFavorite(modalItem.id)}
          onAddWithOptions={(notes, unitPrice) => addToCart(modalItem, notes, unitPrice)}
          onRemove={() => removeFromCart(modalItem.id)}
          onClose={() => setModalItem(null)}
        />
      )}
      {cartOpen && <CartDrawer cart={cart} cartTotal={cartTotal} cartCount={cartCount} roomNumber={roomNumber} customerName={customerName} orderNotes={orderNotes} submitting={submitting} submitError={submitError} onUpdateEntry={updateCartEntry} onRemoveItem={id => setCart(prev => prev.filter(c => c.item.id !== id))} onNameChange={setCustomerName} onNotesChange={setOrderNotes} onClose={() => setCartOpen(false)} onSubmit={handleOrder} />}
      {showInfo && <InfoPanel roomNumber={roomNumber} hotelName={hotelInfo.name} hotelPhone={hotelInfo.phone} onClose={closeInfo} />}
    </div>
  );
}
