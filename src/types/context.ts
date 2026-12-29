import type { Room } from './room';

/** Room context state and actions exposed to consumers via useRoomContext(). */
export interface RoomContextValue {
  rooms: Room[];
  loading: boolean;

  // Legacy string-based adults/kids (used by AdultsDropdown, KidsDropdown, RoomFilter)
  adults: string;
  setAdults: (value: string) => void;
  kids: string;
  setKids: (value: string) => void;

  // Shared date state (YYYY-MM-DD strings) — used by CheckIn/CheckOut across all pages
  checkIn:  string;
  checkOut: string;
  setCheckIn:  (date: string) => void;
  setCheckOut: (date: string) => void;

  // Calendar open/close state shared between CheckIn ↔ CheckOut
  isCheckInOpen:    boolean;
  isCheckOutOpen:   boolean;
  setIsCheckInOpen:  (v: boolean | ((prev: boolean) => boolean)) => void;
  setIsCheckOutOpen: (v: boolean | ((prev: boolean) => boolean)) => void;

  handleCheck: (e: React.FormEvent) => void;
  resetRoomFilterData: () => void;
  /** Re-fetch rooms from API — call after admin create/update/delete. */
  refreshRooms: () => void;
}
