/**
 * RoomContext — loads rooms from the Django REST API with a safe static fallback.
 * The fallback contains NO icon function references (those crash React's lazy
 * module initialiser in dev mode). Icons are resolved at render time in
 * RoomDetails via its own ICON_MAP.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { RoomContextValue } from '../types';
import { fetchRooms } from '../api';
import { normaliseImageUrl } from '../api';
import type { RoomListItem } from '../api';
import type { Room } from '../types';
import images from '../assets';

const RoomInfo = createContext<RoomContextValue | null>(null);

// ── Date helpers ──────────────────────────────────────────────────────────────
function todayStr() { return new Date().toISOString().split('T')[0]; }
function addDays(d: string, n: number) {
  const dt = new Date(d + 'T00:00:00');
  dt.setDate(dt.getDate() + n);
  return dt.toISOString().split('T')[0];
}

// ── Safe static fallback — plain data only, zero icon imports ─────────────────
// Icon component references (FaWifi etc.) are plain JS objects at runtime.
// React's dev-mode printWarning calls String() on every value it inspects,
// which throws "Cannot convert object to primitive value" for those objects.
// Keeping this array free of any imported function/object references avoids
// that crash when lazy chunks are resolved.
const STATIC_ROOMS: Room[] = [
  {
    id: 1, name: 'Standard Room',
    description: 'A comfortable and elegantly appointed room offering a tranquil retreat in the heart of Addis Ababa. Featuring plush bedding, modern amenities, and warm Ethiopian-inspired décor.',
    facilities: [], size: 30, maxPerson: 1, price: 50,
    image: images.Room1Img, imageLg: images.Room1ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 2, name: 'Twin Room',
    description: 'Spacious and light-filled, our Twin Room blends contemporary comfort with authentic African artistry. Enjoy sweeping views of Addis Ababa.',
    facilities: [], size: 38, maxPerson: 2, price: 60,
    image: images.Room2Img, imageLg: images.Room2ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 3, name: 'Delux Room',
    description: 'The Delux Room offers a refined sanctuary with premium linens, a marble bathroom, and carefully curated local artwork.',
    facilities: [], size: 50, maxPerson: 3, price: 55,
    image: images.Room3Img, imageLg: images.Room3ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 4, name: 'Family Room',
    description: "Ideal for families exploring Addis Ababa, our Family Room features a spacious layout with a shared living area and bespoke children's amenities.",
    facilities: [], size: 55, maxPerson: 4, price: 70,
    image: images.Room4Img, imageLg: images.Room4ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 5, name: 'Family Suite',
    description: "Two bedrooms, a shared living area, and bespoke children's amenities ensure a relaxing, enjoyable stay for the whole family.",
    facilities: [], size: 90, maxPerson: 5, price: 340,
    image: images.Room5Img, imageLg: images.Room5ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 6, name: 'Junior Suite',
    description: 'A generous open-plan layout with a dedicated lounge, king-size bed, and a stunning city panorama.',
    facilities: [], size: 75, maxPerson: 4, price: 380,
    image: images.Room6Img, imageLg: images.Room6ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 7, name: 'Executive Suite',
    description: 'Private workspace, butler service, and access to our exclusive Executive Lounge. Panoramic views of the Entoto Mountains from your private balcony.',
    facilities: [], size: 110, maxPerson: 4, price: 480,
    image: images.Room7Img, imageLg: images.Room7ImgLg, isAvailable: true, quantity: 1,
  },
  {
    id: 8, name: 'Presidential Suite',
    description: 'The crown jewel of Bloom Addis Hotel — two bedrooms, a grand living room, private dining, and a wraparound terrace with breathtaking city and mountain views.',
    facilities: [], size: 180, maxPerson: 6, price: 850,
    image: images.Room8Img, imageLg: images.Room8ImgLg, isAvailable: true, quantity: 1,
  },
];

// ── API mapper ────────────────────────────────────────────────────────────────
function apiToRoom(r: RoomListItem): Room {
  const fallback = STATIC_ROOMS.find(s => s.id === r.id);
  const apiDesc = (r as { description?: string }).description;
  return {
    id:          r.id,
    name:        r.name,
    description: apiDesc || fallback?.description || '',
    facilities:  [],
    size:        r.size,
    maxPerson:   r.max_person,
    price:       parseFloat(r.price),
    image:       normaliseImageUrl(r.image)    ?? fallback?.image   ?? '',
    imageLg:     normaliseImageUrl(r.image_lg) ?? fallback?.imageLg ?? '',
    images:      undefined,
    isAvailable: r.is_available,
    quantity:    r.quantity ?? 1,
  };
}

// ── Loader ────────────────────────────────────────────────────────────────────
async function loadRoomsFromApi(params?: Parameters<typeof fetchRooms>[0]): Promise<Room[]> {
  const noFilter = !params || Object.keys(params).length === 0;
  try {
    const result = await fetchRooms(params ?? {});
    const items  = (result as { results?: RoomListItem[] }).results
                ?? (result as unknown as RoomListItem[]);
    if (Array.isArray(items)) {
      if (items.length > 0) return items.map(apiToRoom);
      return noFilter ? STATIC_ROOMS : [];
    }
    return noFilter ? STATIC_ROOMS : [];
  } catch {
    return noFilter ? STATIC_ROOMS : [];
  }
}

// ── Provider ──────────────────────────────────────────────────────────────────
export function RoomContext({ children }: { children: ReactNode }) {
  // Start with static rooms immediately — no blank/skeleton flash
  const [rooms,   setRooms]   = useState<Room[]>(STATIC_ROOMS);
  const [loading, setLoading] = useState(false); // false = static rooms already visible

  const [adults,  setAdults]  = useState('1 Adult');
  const [kids,    setKids]    = useState('0 Kid');

  const [checkIn,  setCheckIn]  = useState(() => todayStr());
  const [checkOut, setCheckOut] = useState(() => addDays(todayStr(), 1));

  const [isCheckInOpen,  setIsCheckInOpen]  = useState(false);
  const [isCheckOutOpen, setIsCheckOutOpen] = useState(false);

  // Auto-correct dates when they go invalid
  useEffect(() => {
    const ci = new Date(checkIn  + 'T00:00:00');
    const co = new Date(checkOut + 'T00:00:00');
    const td = new Date(todayStr() + 'T00:00:00');
    if (ci < td)  setCheckIn(todayStr());          // allow today, just not past
    if (co <= ci) setCheckOut(addDays(checkIn, 1));
  }, [checkIn, checkOut]);

  // Initial load — static rooms are already visible, silently upgrade with API data
  useEffect(() => {
    let cancelled = false;
    loadRoomsFromApi().then(data => {
      if (!cancelled && data.length > 0) {
        setRooms(data);
      }
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const resetRoomFilterData = () => {
    setAdults('1 Adult');
    setKids('0 Kid');
    setCheckIn(todayStr());
    setCheckOut(addDays(todayStr(), 1));
    // Silently refresh without blanking the list
    loadRoomsFromApi().then(data => {
      setRooms(data.length > 0 ? data : STATIC_ROOMS);
    });
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAdults = parseInt(adults, 10) || 1;
    const totalKids   = parseInt(kids, 10) || 0;
    setLoading(true);
    loadRoomsFromApi({
      adults:    totalAdults,
      kids:      totalKids,
      check_in:  checkIn,
      check_out: checkOut,
    }).then(data => {
      setRooms(data);
      setLoading(false);
    });
  };

  const value: RoomContextValue = {
    rooms, loading,
    adults, setAdults,
    kids,   setKids,
    checkIn,  setCheckIn,
    checkOut, setCheckOut,
    isCheckInOpen,  setIsCheckInOpen,
    isCheckOutOpen, setIsCheckOutOpen,
    handleCheck,
    resetRoomFilterData,
    refreshRooms: resetRoomFilterData,
  };

  return <RoomInfo.Provider value={value}>{children}</RoomInfo.Provider>;
}

/* eslint-disable react-refresh/only-export-components */
export function useRoomContext(): RoomContextValue {
  const ctx = useContext(RoomInfo);
  if (!ctx) throw new Error('useRoomContext must be used within RoomContext');
  return ctx;
}

if (import.meta.hot) {
  import.meta.hot.accept(() => { window.location.reload(); });
}
