/**
 * BookingContext — bridges the React frontend to the Django REST backend.
 *
 * Strategy:
 *  - Auth (login/register/logout) → real API calls
 *  - Bookings CRUD → real API calls
 *  - Guest/Admin state → held in React state, persisted in localStorage
 *    so page refreshes work without a round-trip
 *  - Backward-compat: all component interfaces (guestLogin, createBooking, etc.)
 *    are preserved so no component changes are needed.
 */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Booking, Guest, Admin } from '../types';
import * as api from '../api';

// ─── Helpers (localStorage) ───────────────────────────────────────────────────
function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function save<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

// On startup: remove any stale local-only bookings from the cache
// so guests don't see phantom "pending" bookings from failed API calls
try {
  const cached = localStorage.getItem('abh_bookings');
  if (cached) {
    const all = JSON.parse(cached);
    const real = all.filter((b: { id: string }) => !b.id.startsWith('local-'));
    if (real.length !== all.length) localStorage.setItem('abh_bookings', JSON.stringify(real));
  }
} catch { /* ignore */ }

// ─── Map API types → legacy frontend types ────────────────────────────────────
function apiUserToGuest(u: api.ApiUser): Guest {
  return {
    id:          String(u.id),
    name:        u.name,
    email:       u.email,
    phone:       u.phone,
    nationality: u.nationality ?? '',
    password:    '',          // never stored client-side
    createdAt:   u.created_at,
  };
}

function apiUserToAdmin(u: api.ApiUser): Admin {
  return {
    id:       String(u.id),
    name:     u.name,
    email:    u.email,
    password: '',
    role:     (u.role as Admin['role']) ?? 'admin',
  };
}

function apiBookingToBooking(b: api.ApiBooking): Booking {
  // Normalize room_image using the same helper as RoomContext
  // Works in both dev (Vite proxy → :8000) and production (same host)
  const roomImage = api.normaliseImageUrl(b.room_image) ?? '';

  return {
    id:               String(b.id),
    roomId:           b.room,
    roomName:         b.room_name,
    roomImage,
    pricePerNight:    parseFloat(b.price_per_night) || 0,
    checkIn:          b.check_in,
    checkOut:         b.check_out,
    nights:           b.nights,
    totalPrice:       Math.round((parseFloat(b.total_price) || 0) * 100) / 100,
    adults:           b.adults,
    kids:             b.kids,
    guestId:          b.guest ? String(b.guest) : (b.guest_email ? `email:${b.guest_email.toLowerCase()}` : 'guest'),
    guestName:        b.guest_name,
    guestEmail:       b.guest_email,
    guestPhone:       b.guest_phone,
    specialRequests:  b.special_requests,
    status:           b.status as Booking['status'],
    paymentStatus:    b.payment_status as Booking['paymentStatus'],
    createdAt:        b.created_at,
    confirmationCode: b.confirmation_code,
  };
}

// ─── Context shape (same as before) ──────────────────────────────────────────
interface BookingContextValue {
  bookings:     Booking[];
  guests:       Guest[];
  admins:       Admin[];
  currentGuest: Guest | null;
  currentAdmin: Admin | null;

  guestLogin:         (email: string, password: string) => boolean;
  guestLoginGoogle:   (credential: string) => void;
  guestRegister:      (data: Omit<Guest, 'id' | 'createdAt'>) => boolean;
  guestLogout:        () => void;

  adminLogin:  (emailOrEmpId: string, password: string, useEmployeeId?: boolean) => boolean;
  adminLogout: () => void;

  createBooking:       (data: Omit<Booking, 'id' | 'createdAt' | 'confirmationCode' | 'status' | 'paymentStatus'> & { paymentStatus?: Booking['paymentStatus'] }) => Promise<Booking>;
  updateBookingStatus: (id: string, status: Booking['status']) => void;
  updatePaymentStatus: (id: string, status: Booking['paymentStatus']) => void;
  cancelBooking:       (id: string) => Promise<void>;
  deleteBooking:       (id: string) => Promise<void>;
  getGuestBookings:    (guestId: string) => Booking[];
  getBookingById:      (id: string) => Booking | undefined;

  updateGuest: (id: string, data: Partial<Guest>) => void;
  deleteGuest: (id: string) => Promise<void>;

  resetToDemo: () => void;
  refreshBookings: () => void;

  /** Live role permissions loaded from backend DB. Key = role, value = permission string array. */
  rolePermissionsDb: Record<string, string[]>;
  /** True once the fresh role-permissions fetch has completed. */
  rolePermsLoaded: boolean;
  /** Reload role permissions from the DB (call after admin saves role permissions). */
  refreshRolePermissions: () => Promise<void>;

  apiLoading: boolean;
  apiError:   string | null;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const BookingCtx = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  // State derived from API + localStorage cache
  const [bookings, setBookings] = useState<Booking[]>(() => load('abh_bookings', []));
  const [guests,   setGuests]   = useState<Guest[]>(()   => load('abh_guests', []));
  const [admins]                = useState<Admin[]>([]);  // loaded from API, never persisted

  const [currentGuest, setCurrentGuest] = useState<Guest | null>(() => {
    const u = api.getCurrentUser();
    return u && u.role === 'guest' ? apiUserToGuest(u) : null;
  });
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(() => {
    const u = api.getCurrentUser();
    return u && u.role !== 'guest' ? apiUserToAdmin(u) : null;
  });

  // ── Live role permissions from DB ──────────────────────────────────────────
  // Always start empty (dbLoaded = false) so RequireRole waits for a fresh fetch
  // before making access decisions. sessionStorage is only used as a visual
  // pre-fill to avoid sidebar flicker — access decisions always wait for fresh data.
  const [rolePermissionsDb, setRolePermissionsDb] = useState<Record<string, string[]>>({});
  const [rolePermsLoaded, setRolePermsLoaded]     = useState(false);

  // Load public role permissions once on mount — always fetch fresh from server
  useEffect(() => {
    // Pre-fill from cache immediately so sidebar renders without flicker
    try {
      const cached = sessionStorage.getItem('abh_role_perms');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') setRolePermissionsDb(parsed);
      }
    } catch { /* ignore bad cache */ }

    // Always fetch fresh — this is the authoritative value for access decisions
    const controller = new AbortController();
    const timeoutId  = setTimeout(() => controller.abort(), 5000); // 5s max wait

    fetch('/api/v1/auth/role-permissions/public/', { signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && typeof data === 'object') {
          setRolePermissionsDb(data);
          sessionStorage.setItem('abh_role_perms', JSON.stringify(data));
        }
      })
      .catch(() => {})
      .finally(() => { clearTimeout(timeoutId); setRolePermsLoaded(true); });

    // Cross-tab sync: when another tab saves permissions it writes abh_role_perms_ts
    // to localStorage which fires a 'storage' event here, triggering a fresh fetch.
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'abh_role_perms_ts') {
        const ctrl = new AbortController();
        setTimeout(() => ctrl.abort(), 5000);
        fetch('/api/v1/auth/role-permissions/public/', { signal: ctrl.signal })
          .then(r => r.ok ? r.json() : null)
          .then(data => {
            if (data && typeof data === 'object') {
              setRolePermissionsDb(data);
              sessionStorage.setItem('abh_role_perms', JSON.stringify(data));
            }
          })
          .catch(() => {});
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      controller.abort();
      clearTimeout(timeoutId);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Expose a refresh function so the Role Permissions page can reload after saving
  const refreshRolePermissions = async () => {
    try {
      const r = await fetch('/api/v1/auth/role-permissions/public/');
      if (r.ok) {
        const data = await r.json();
        if (data && typeof data === 'object') {
          setRolePermissionsDb(data);
          // Overwrite cache and broadcast to all tabs via storage event
          sessionStorage.setItem('abh_role_perms', JSON.stringify(data));
          try {
            // localStorage write triggers 'storage' event in other tabs
            localStorage.setItem('abh_role_perms_ts', String(Date.now()));
          } catch { /* ignore */ }
        }
      }
    } catch { /* ignore */ }
  };

  const [apiLoading, setApiLoading] = useState(false);
  const [apiError,   setApiError]   = useState<string | null>(null);

  // Persist bookings to localStorage cache — only real (non-local) bookings
  useEffect(() => {
    const realBookings = bookings.filter(b => !b.id.startsWith('local-'));
    save('abh_bookings', realBookings);
  }, [bookings]);
  useEffect(() => { save('abh_guests',   guests);   }, [guests]);

  // Load bookings for current guest from API on mount / guest change
  const loadGuestBookings = useCallback(async (guestId: string) => {
    if (!guestId) return;
    try {
      const items = await api.fetchMyBookings();
      const mapped = items.map(apiBookingToBooking);
      // Replace ALL bookings in state with fresh data — don't filter by guestId
      // because the guestId format may differ between cached and fresh data
      setBookings(mapped);
    } catch (err) {
      console.warn('[BookingContext] loadGuestBookings failed:', err);
      // Silently fall back to cached data
    }
  }, []);

  // Load ALL bookings for admin from API on mount / admin change
  const loadAdminBookings = useCallback(async () => {
    try {
      const result = await api.fetchAdminBookings({ page_size: 200, ordering: '-created_at' });
      const items  = result.results ?? (result as unknown as api.ApiBooking[]);
      const mapped = items.map(apiBookingToBooking);
      setBookings(mapped);
    } catch {
      // Silently fall back to cached data
    }
  }, []);

  useEffect(() => {
    if (currentGuest) loadGuestBookings(currentGuest.id);
  }, [currentGuest, loadGuestBookings]);

  useEffect(() => {
    if (currentAdmin) loadAdminBookings();
  }, [currentAdmin, loadAdminBookings]);

  // ── Guest Auth ──────────────────────────────────────────────────────────────
  /**
   * Decode a Google JWT credential (id_token) and create/login the user.
   * No backend needed — we parse the JWT payload directly on the client.
   * The user's Google sub (unique ID) is used as their stable identifier.
   */
  const guestLoginGoogle = (credential: string) => {
    setApiLoading(true);
    setApiError(null);
    // Send the Google id_token to Django which verifies it, creates/finds the user,
    // and returns real JWT tokens — so abh_access_token is always set after Google login.
    api.googleAuth(credential)
      .then(data => {
        const g = apiUserToGuest(data.user);
        setCurrentGuest(g);
        setGuests(prev => { const w = prev.filter(x => x.email !== g.email); return [g, ...w]; });
        loadGuestBookings(g.id);
      })
      .catch(() => {
        // Backend unreachable — fall back to client-side decode so UI still works offline
        try {
          const payload = JSON.parse(atob(credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
          const g: Guest = {
            id: 'google-' + payload.sub, name: payload.name, email: payload.email,
            phone: '', nationality: '', password: '', createdAt: new Date().toISOString(),
          };
          localStorage.setItem('abh_user', JSON.stringify({ ...g, role: 'guest', created_at: g.createdAt }));
          setCurrentGuest(g);
          setGuests(prev => { const w = prev.filter(x => x.email !== g.email); return [g, ...w]; });
          setApiError('Signed in offline \u2014 bookings may not load until backend is reachable.');
        } catch {
          setApiError('Google sign-in failed. Please try again.');
        }
      })
      .finally(() => setApiLoading(false));
  };


  /**
   * Synchronous wrapper for email/password login (backward-compatible).
   * Tries Django API first; falls back to local demo accounts if API is down.
   * Returns true optimistically — errors appear via apiError.
   */
  const guestLogin = (email: string, password: string): boolean => {
    setApiLoading(true);
    setApiError(null);

    api.login(email, password)
      .then(data => {
        const g = apiUserToGuest(data.user);
        setCurrentGuest(g);
        setGuests(prev => {
          const without = prev.filter(x => x.id !== g.id);
          return [g, ...without];
        });
      })
      .catch(err => {
        // ── Fallback: check local demo accounts when backend is unreachable ──
        const DEMO: Record<string, Guest> = {
          'abebe@example.com': {
            id: 'demo-g1', name: 'Abebe Girma', email: 'abebe@example.com',
            phone: '+251911234567', nationality: 'Ethiopian', password: 'guest123',
            createdAt: '2024-01-10T10:00:00Z',
          },
          'sara@example.com': {
            id: 'demo-g2', name: 'Sara Tadesse', email: 'sara@example.com',
            phone: '+251922345678', nationality: 'Ethiopian', password: 'guest123',
            createdAt: '2024-02-14T08:30:00Z',
          },
          'james@example.com': {
            id: 'demo-g3', name: 'James Thornton', email: 'james@example.com',
            phone: '+447911123456', nationality: 'British', password: 'guest123',
            createdAt: '2024-03-20T15:45:00Z',
          },
        };

        const demo = DEMO[email.toLowerCase()];
        if (demo && demo.password === password) {
          // Demo login success — backend offline but that's fine
          setCurrentGuest(demo);
          setGuests(prev => {
            const without = prev.filter(x => x.id !== demo.id);
            return [demo, ...without];
          });
          return;
        }

        // Real error — show it
        const msg =
          err?.body?.non_field_errors?.[0] ??
          err?.body?.detail ??
          (err?.status === 0 || err?.status === undefined
            ? 'Cannot reach the server. Check your backend is running.'
            : 'Incorrect email or password.');
        setApiError(msg);
      })
      .finally(() => setApiLoading(false));

    return true;
  };

  const guestRegister = (data: Omit<Guest, 'id' | 'createdAt'>): boolean => {
    setApiLoading(true);
    setApiError(null);
    api.registerGuest({
      email:       data.email,
      name:        data.name,
      phone:       data.phone,
      nationality: data.nationality,
      password:    data.password,
      password2:   data.password,
    })
      .then(res => {
        const g = apiUserToGuest(res.user);
        setCurrentGuest(g);
        setGuests(prev => [g, ...prev.filter(x => x.id !== g.id)]);
        // Load bookings immediately so My Bookings page is populated right away
        loadGuestBookings(g.id);
      })
      .catch(err => {
        setApiError(
          err?.body?.email?.[0] ??
          err?.body?.detail ??
          (err?.status === 0 || !err?.status
            ? 'Cannot reach the server. Please make sure the backend is running.'
            : 'Registration failed. Please try again.')
        );
      })
      .finally(() => setApiLoading(false));

    return true;
  };

  const guestLogout = () => {
    api.logout().catch(() => {});
    setCurrentGuest(null);
    setBookings([]);
  };

  // ── Admin Auth ──────────────────────────────────────────────────────────────
  const adminLogin = (emailOrEmpId: string, password: string, useEmployeeId = false): boolean => {
    setApiLoading(true);
    setApiError(null);
    
    // Login with employee ID or email
    const loginData = useEmployeeId 
      ? { employee_id: emailOrEmpId, password }
      : { email: emailOrEmpId, password };
    
    api.login(loginData.employee_id ?? loginData.email ?? emailOrEmpId, password, useEmployeeId)
      .then(data => {
        if (data.user.role === 'guest') {
          setApiError('This account does not have admin access.');
          api.logout().catch(() => {});
          return;
        }
        setCurrentAdmin(apiUserToAdmin(data.user));
      })
      .catch(err => {
        // ── Fallback: local demo accounts when backend is unreachable ─────────
        const ADMIN_DEMOS: Record<string, Admin> = {
          'admin@hotel.com': {
            id: 'demo-admin', name: 'System Administrator',
            email: 'admin@hotel.com', password: '',
            role: 'admin',
          },
          'frontmanager@hotel.com': {
            id: 'demo-fom', name: 'Front Office Manager',
            email: 'frontmanager@hotel.com', password: '',
            role: 'front_office_manager',
          },
          'hrmanager@hotel.com': {
            id: 'demo-hr', name: 'HR Manager',
            email: 'hrmanager@hotel.com', password: '',
            role: 'hr_manager',
          },
          'receptionist@hotel.com': {
            id: 'demo-rec', name: 'Receptionist',
            email: 'receptionist@hotel.com', password: '',
            role: 'receptionist',
          },
        };
        const ADMIN_DEMO_PASSWORDS: Record<string, string> = {
          'admin@hotel.com':       'admin123',
          'frontmanager@hotel.com': 'front123',
          'hrmanager@hotel.com':   'hr123',
          'receptionist@hotel.com': 'reception123',
        };

        const lookupKey = (emailOrEmpId ?? '').toLowerCase();
        const demo = ADMIN_DEMOS[lookupKey];
        if (demo && ADMIN_DEMO_PASSWORDS[lookupKey] === password) {
          // Demo login — backend offline but that's fine.
          // Store user info but NO real tokens so the 401-redirect logic is skipped.
          localStorage.removeItem('abh_access_token');
          localStorage.removeItem('abh_refresh_token');
          localStorage.setItem('abh_user', JSON.stringify({
            id: 0, email: demo.email, name: demo.name,
            phone: '', nationality: '', role: demo.role,
            created_at: new Date().toISOString(),
          }));
          setCurrentAdmin(demo);
          return; // .finally() will call setApiLoading(false)
        }

        setApiError(
          err?.body?.non_field_errors?.[0] ??
          err?.body?.detail ??
          'Login failed. Check your credentials.'
        );
      })
      .finally(() => setApiLoading(false));
    return true;
  };

  const adminLogout = () => {
    api.logout().catch(() => {});
    // Clear local state immediately — don't wait for the API call
    localStorage.removeItem('abh_access_token');
    localStorage.removeItem('abh_refresh_token');
    localStorage.removeItem('abh_user');
    setCurrentAdmin(null);
    setBookings([]);
  };

  // ── Bookings ────────────────────────────────────────────────────────────────
  const createBooking = async (data: Omit<Booking, 'id' | 'createdAt' | 'confirmationCode' | 'status' | 'paymentStatus'> & { paymentStatus?: Booking['paymentStatus'] }): Promise<Booking> => {

    // ── Step 1: If no guest is logged in, try to auto-register / link account ──
    // This runs BEFORE the booking API call so a registration 400 never
    // contaminates the booking error path.
    let guestForBooking = currentGuest;
    if (!guestForBooking && data.guestEmail && data.guestName) {
      try {
        const tempPassword = `ABH-${Date.now().toString(36).toUpperCase()}`;
        const reg = await Promise.race([
          api.registerGuest({
            email:       data.guestEmail,
            name:        data.guestName,
            phone:       data.guestPhone || '',
            nationality: '',
            password:    tempPassword,
            password2:   tempPassword,
          }),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error('reg-timeout')), 8000)),
        ]);
        guestForBooking = apiUserToGuest((reg as Awaited<ReturnType<typeof api.registerGuest>>).user);
        setCurrentGuest(guestForBooking);
        setGuests(prev => [guestForBooking!, ...prev.filter(x => x.email !== guestForBooking!.email)]);
      } catch {
        // Email already exists or backend unreachable — proceed without linking
      }
    }

    // ── Step 2: Fire the real API call (30s timeout) ──────────────────────────
    try {
      const apiB = await Promise.race([
        api.createBooking({
          room_id:          data.roomId,
          check_in:         data.checkIn,
          check_out:        data.checkOut,
          adults:           data.adults,
          kids:             data.kids,
          guest_name:       data.guestName,
          guest_email:      data.guestEmail,
          guest_phone:      data.guestPhone,
          special_requests: data.specialRequests,
          payment_method:   data.paymentStatus === 'paid' ? 'pay_now' : 'pay_on_arrival',
        }),
        new Promise<never>((_, rej) =>
          setTimeout(() => rej({ status: 0, body: 'Request timed out — is the server running?' }), 30000)
        ),
      ]);

      const real = apiBookingToBooking(apiB as api.ApiBooking);
      setBookings(prev => [real, ...prev.filter(b => b.id !== real.id)]);

      // Broadcast so admin tabs auto-refresh
      try { localStorage.setItem('abh_new_booking_ts', String(Date.now())); } catch { /* ignore */ }

      // Re-fetch in background to sync confirmed status — NEVER awaited,
      // so a 401 or any error here can never affect the booking result
      if (guestForBooking || currentGuest) {
        api.fetchMyBookings()
          .then(items => setBookings(items.map(apiBookingToBooking)))
          .catch(() => { /* keep the booking we already have */ });
      }

      return real;

    } catch (err) {
      // Always log so we can debug in browser DevTools
      console.error('[BookingContext] createBooking failed:', err);

      // 4xx = validation/business error (room unavailable, bad dates etc.)
      // Re-throw so BookingPage can display the specific message to the user
      const apiErr = err as { status?: number; body?: unknown };
      if (apiErr?.status && apiErr.status >= 400 && apiErr.status < 500) {
        throw apiErr;
      }

      // 0 / network / 5xx / timeout — server unreachable
      // Throw a user-friendly error so BookingPage shows "Server unreachable"
      // instead of silently creating a fake local booking that confuses everyone
      throw {
        status: apiErr?.status ?? 0,
        body: {
          detail: apiErr?.status === 0 || !apiErr?.status
            ? 'Cannot reach the server. Please make sure the backend is running and try again.'
            : `Server error (${apiErr.status}). Please try again.`,
        },
      };
    }
  };

  const updateBookingStatus = (id: string, status: Booking['status']) => {
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status } : b));
    const numId = parseInt(id);
    if (!isNaN(numId)) {
      api.updateBookingStatus(numId, { status }).catch(() => {});
    }
  };

  const updatePaymentStatus = (id: string, status: Booking['paymentStatus']) => {
    setBookings(prev => prev.map(b => b.id === id ? { ...b, paymentStatus: status } : b));
    const numId = parseInt(id);
    if (!isNaN(numId)) {
      api.updateBookingStatus(numId, { payment_status: status }).catch(() => {});
    }
  };

  const cancelBooking = async (id: string) => {
    setBookings(prev => prev.map(b =>
      b.id === id
        ? { ...b, status: 'cancelled', paymentStatus: b.paymentStatus === 'paid' ? 'refunded' : b.paymentStatus }
        : b
    ));
    const numId = parseInt(id);
    if (!isNaN(numId)) {
      await api.cancelBooking(numId).catch(() => {});
    }
  };

  const deleteBooking = async (id: string) => {
    setBookings(prev => prev.filter(b => b.id !== id));
    const numId = parseInt(id);
    if (!isNaN(numId)) {
      await api.deleteBooking(numId).catch(() => {});
    }
  };

  const getGuestBookings = (guestId: string) => {
    // Match by guestId first; also match by email so that bookings made
    // before the guest logged in (guestId === 'guest') still show up.
    const guest = guests.find(g => g.id === guestId) ?? currentGuest;
    return bookings.filter(b =>
      b.guestId === guestId ||
      (guest && b.guestEmail?.toLowerCase() === guest.email?.toLowerCase())
    );
  };

  const getBookingById = (id: string) =>
    bookings.find(b => b.id === id);

  // ── Guest management (admin) ────────────────────────────────────────────────
  const updateGuest = (id: string, data: Partial<Guest>) => {
    setGuests(prev => prev.map(g => g.id === id ? { ...g, ...data } : g));
    const numId = parseInt(id);
    if (!isNaN(numId)) {
      api.updateAdminUser(numId, {
        name:        data.name,
        phone:       data.phone,
        nationality: data.nationality,
        email:       data.email,
      }).catch(() => {});
    }
  };

  const deleteGuest = async (id: string) => {
    setGuests(prev => prev.filter(g => g.id !== id));
    const numId = parseInt(id);
    if (!isNaN(numId)) {
      await api.deleteAdminUser(numId).catch(() => {});
    }
  };

  // ── Reset to demo (for demo purposes — reloads seed data from API) ──────────
  const resetToDemo = () => {
    setCurrentGuest(null);
    setCurrentAdmin(null);
    setBookings([]);
    api.logout().catch(() => {});
  };

  // ── Manual refresh — re-fetches from API for whichever role is logged in ──
  const refreshBookings = () => {
    if (currentGuest)  loadGuestBookings(currentGuest.id);
    else if (currentAdmin) loadAdminBookings();
  };

  return (
    <BookingCtx.Provider value={{
      bookings, guests, admins, currentGuest, currentAdmin,
      guestLogin, guestLoginGoogle, guestRegister, guestLogout,
      adminLogin, adminLogout,
      rolePermissionsDb,
      rolePermsLoaded,
      refreshRolePermissions,
      createBooking, updateBookingStatus, updatePaymentStatus,
      cancelBooking, deleteBooking, getGuestBookings, getBookingById,
      updateGuest, deleteGuest, resetToDemo, refreshBookings,
      apiLoading, apiError,
    }}>
      {children}
    </BookingCtx.Provider>
  );
}

/* eslint-disable react-refresh/only-export-components */
export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingCtx);
  if (!ctx) throw new Error('useBooking must be used within BookingProvider');
  return ctx;
}

// Force full page reload when this context file changes via HMR
// to prevent stale module references causing "must be used within BookingProvider"
if (import.meta.hot) {
  import.meta.hot.accept(() => { window.location.reload(); });
}
