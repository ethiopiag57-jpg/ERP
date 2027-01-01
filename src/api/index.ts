/**
 * API layer — Bloom Addis Hotel
 * Dev:  Vite proxy forwards /api → http://localhost:8000 (see vite.config.ts)
 * Prod: VITE_API_BASE_URL=https://aurarestuarant.medicodigitals.com/api/v1
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

// ── Helpers ────────────────────────────────────────────────────────────────────

function getToken(): string | null {
  return localStorage.getItem('abh_access_token');
}

// Deduplicates concurrent token refresh calls so only one request fires
let _refreshPromise: Promise<string> | null = null;

async function request<T>(
  path: string,
  options: RequestInit = {},
  _retry = false,
): Promise<T> {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    // Don't set Content-Type for FormData — browser sets it with the multipart boundary
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  // Auto-refresh on 401 (expired access token) — retry once, deduplicated
  if (res.status === 401 && !_retry) {
    const hasRefreshToken = !!localStorage.getItem('abh_refresh_token');
    // Only attempt refresh if we actually have a real refresh token.
    // Demo/offline logins set abh_user but no real tokens — skip the redirect loop.
    if (hasRefreshToken) {
      try {
        // Deduplicate: if a refresh is already in-flight, wait for it instead of firing another
        if (!_refreshPromise) {
          _refreshPromise = refreshToken().finally(() => { _refreshPromise = null; });
        }
        await _refreshPromise;
        return request<T>(path, options, true);   // retry with new token
      } catch {
        // Refresh also failed — clear auth state and redirect to login
        localStorage.removeItem('abh_access_token');
        localStorage.removeItem('abh_refresh_token');
        localStorage.removeItem('abh_user');
        // Redirect to appropriate login page based on current URL
        const isAdmin = window.location.pathname.startsWith('/admin');
        window.location.href = isAdmin ? '/admin/login' : '/login';
        throw { status: 401, body: 'Session expired. Please log in again.' };
      }
    }
    // No refresh token (demo mode) — just throw so callers handle it silently
    throw { status: 401, body: 'Unauthorized' };
  }

  if (!res.ok) {
    // Try to return the DRF error body so callers can show meaningful messages.
    let errorBody: unknown;
    try { errorBody = await res.json(); } catch { errorBody = res.statusText; }
    throw { status: res.status, body: errorBody };
  }

  // 204 No Content — nothing to parse
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Auth ───────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  access:  string;
  refresh: string;
  user:    ApiUser;
}

export interface ApiUser {
  id:          number;
  email:       string;
  name:        string;
  phone:       string;
  nationality: string;
  role:        'guest' | 'staff' | 'admin' | 'hr_manager' | 'hr_officer' | 'manager' | 'front_office_manager' | 'restaurant_manager' | 'receptionist';
  created_at:  string;
}

/** Login (works for both guests and admin staff). Supports email or employee_id. */
export async function login(emailOrEmpId: string, password: string, useEmployeeId = false): Promise<AuthTokens> {
  const loginData = useEmployeeId 
    ? { employee_id: emailOrEmpId, password }
    : { email: emailOrEmpId, password };
    
  const data = await request<AuthTokens>('/auth/login/', {
    method: 'POST',
    body:   JSON.stringify(loginData),
  });
  localStorage.setItem('abh_access_token',  data.access);
  localStorage.setItem('abh_refresh_token', data.refresh);
  localStorage.setItem('abh_user',          JSON.stringify(data.user));
  window.dispatchEvent(new Event('abh_auth_changed'));
  return data;
}

/** Register a new guest account. */
export async function registerGuest(payload: {
  email:       string;
  name:        string;
  phone:       string;
  nationality: string;
  password:    string;
  password2:   string;
}): Promise<AuthTokens> {
  const data = await request<AuthTokens>('/auth/guest/register/', {
    method: 'POST',
    body:   JSON.stringify(payload),
  });
  localStorage.setItem('abh_access_token',  data.access);
  localStorage.setItem('abh_refresh_token', data.refresh);
  localStorage.setItem('abh_user',          JSON.stringify(data.user));
  return data;
}


/** Authenticate with Google id_token — creates account if needed, returns JWT tokens. */
export async function googleAuth(idToken: string): Promise<AuthTokens> {
  const data = await request<AuthTokens>('/auth/google/', {
    method: 'POST',
    body:   JSON.stringify({ id_token: idToken }),
  });
  localStorage.setItem('abh_access_token',  data.access);
  localStorage.setItem('abh_refresh_token', data.refresh);
  localStorage.setItem('abh_user',          JSON.stringify(data.user));
  window.dispatchEvent(new Event('abh_auth_changed'));
  return data;
}
/** Logout — blacklists the refresh token. */
export async function logout(): Promise<void> {
  const refresh = localStorage.getItem('abh_refresh_token');
  try {
    if (refresh) {
      await request('/auth/logout/', {
        method: 'POST',
        body:   JSON.stringify({ refresh }),
      });
    }
  } finally {
    localStorage.removeItem('abh_access_token');
    localStorage.removeItem('abh_refresh_token');
    localStorage.removeItem('abh_user');
  }
}

/** Get current user from localStorage (no network call). */
export function getCurrentUser(): ApiUser | null {
  const raw = localStorage.getItem('abh_user');
  if (!raw) return null;
  try { return JSON.parse(raw) as ApiUser; } catch { return null; }
}

/** Refresh expired access token (uses plain fetch to avoid deadlock/interceptor recursion). */
export async function refreshToken(): Promise<string> {
  const refresh = localStorage.getItem('abh_refresh_token');
  if (!refresh) throw new Error('No refresh token.');
  const res = await fetch(`${BASE_URL}/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) throw new Error('Token refresh failed.');
  const data = await res.json() as { access: string };
  localStorage.setItem('abh_access_token', data.access);
  return data.access;
}

/** Fetch the logged-in user's profile. */
export function fetchProfile(): Promise<ApiUser> {
  return request<ApiUser>('/auth/profile/');
}

/** Update the logged-in user's profile. */
export function updateProfile(data: Partial<ApiUser>): Promise<ApiUser> {
  return request<ApiUser>('/auth/profile/', {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Change password. */
export function changePassword(old_password: string, new_password: string): Promise<{ detail: string }> {
  return request('/auth/change-password/', {
    method: 'POST',
    body:   JSON.stringify({ old_password, new_password }),
  });
}

// ── Rooms ──────────────────────────────────────────────────────────────────────

export interface ApiFacility {
  id:        number;
  name:      string;
  icon_name: string;
}

export interface ApiRoomImage {
  id:    number;
  image: string;
  order: number;
}

export interface ApiRoom {
  id:           number;
  name:         string;
  description:  string;
  size:         number;
  max_person:   number;
  price:        string;   // DRF returns DecimalField as string
  tier:         'standard' | 'premium';
  is_available: boolean;
  quantity:     number;
  image:        string;
  image_lg:     string;
  images:       ApiRoomImage[];
  facilities:   ApiFacility[];
  created_at:   string;
  updated_at:   string;
}

export interface RoomListItem {
  id:           number;
  name:         string;
  size:         number;
  max_person:   number;
  price:        string;
  tier:         'standard' | 'premium';
  is_available: boolean;
  quantity:     number;
  image:        string;
  image_lg:     string;
}

export interface RoomFilterParams {
  adults?:    number;
  kids?:      number;
  check_in?:  string;   // YYYY-MM-DD
  check_out?: string;
  min_price?: number;
  max_price?: number;
}

/** List rooms (with optional capacity / date / price filters). */
export function fetchRooms(params: RoomFilterParams = {}): Promise<{ results: RoomListItem[]; count: number }> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const query = qs.toString() ? `?${qs}` : '';
  return request(`/rooms/${query}`);
}

/** Get full room details. */
export function fetchRoom(id: number): Promise<ApiRoom> {
  return request(`/rooms/${id}/`);
}

/** Check whether a room is available for given dates. */
export function checkRoomAvailability(
  roomId: number,
  check_in: string,
  check_out: string,
): Promise<{ available: boolean; conflicting_dates: { check_in: string; check_out: string }[] }> {
  return request(`/rooms/${roomId}/availability/?check_in=${check_in}&check_out=${check_out}`);
}

/** List all facilities. */
export function fetchFacilities(): Promise<ApiFacility[]> {
  return request<ApiFacility[] | { results: ApiFacility[] }>('/rooms/facilities/').then(
    data => Array.isArray(data) ? data : (data?.results ?? [])
  );
}

/** Admin: create a facility. */
export function createFacility(data: { name: string; icon_name?: string }): Promise<ApiFacility> {
  return request<ApiFacility>('/rooms/facilities/', {
    method: 'POST',
    body:   JSON.stringify(data),
  });
}

/** Admin: update a facility. */
export function updateFacility(id: number, data: { name?: string; icon_name?: string }): Promise<ApiFacility> {
  return request<ApiFacility>(`/rooms/facilities/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: delete a facility. */
export function deleteFacility(id: number): Promise<void> {
  return request(`/rooms/facilities/${id}/`, { method: 'DELETE' });
}

// ── Bookings ───────────────────────────────────────────────────────────────────

export interface ApiBooking {
  id:                number;
  room:              number;
  room_name:         string;
  room_image:        string;
  guest:             number | null;
  guest_name:        string;
  guest_email:       string;
  guest_phone:       string;
  special_requests:  string;
  check_in:          string;
  check_out:         string;
  nights:            number;
  price_per_night:   string;
  total_price:       string;
  adults:            number;
  kids:              number;
  status:               'pending' | 'confirmed' | 'checked-in' | 'checked-out' | 'cancelled';
  payment_status:       'unpaid' | 'paid' | 'credit' | 'refunded';
  assigned_unit?:       number | null;
  assigned_unit_number?: string | null;
  folio_charges?:       string;
  confirmation_code:    string;
  created_at:        string;
  updated_at:        string;
}

export interface CreateBookingPayload {
  room_id:          number;
  check_in:         string;
  check_out:        string;
  adults:           number;
  kids?:            number;
  guest_name:       string;
  guest_email:      string;
  guest_phone:      string;
  special_requests?: string;
  payment_method?:  'pay_now' | 'pay_on_arrival';
}

/** Create a new booking. */
export function createBooking(payload: CreateBookingPayload): Promise<ApiBooking> {
  return request<ApiBooking>('/bookings/', {
    method: 'POST',
    body:   JSON.stringify(payload),
  });
}

/** Fetch a booking by its confirmation code. */
export function fetchBookingByCode(code: string): Promise<ApiBooking> {
  return request(`/bookings/confirm/${code}/`);
}

/** List the logged-in guest's own bookings. */
export async function fetchMyBookings(): Promise<ApiBooking[]> {
  const data = await request<ApiBooking[] | { results: ApiBooking[] }>('/bookings/my/');
  return Array.isArray(data) ? data : (data?.results ?? []);
}

/** Cancel a booking (guest's own). */
export function cancelBooking(bookingId: number): Promise<ApiBooking> {
  return request(`/bookings/${bookingId}/cancel/`, { method: 'POST' });
}

// ── Admin ──────────────────────────────────────────────────────────────────────

export interface AdminDashboardStats {
  total_bookings:   number;
  total_revenue:    number;
  status_breakdown: Record<string, number>;
  arrivals_today:   number;
  departures_today: number;
  in_house:         number;
  pending:          number;
  recent_bookings:  ApiBooking[];
}

/** Admin dashboard summary. */
export function fetchAdminDashboard(): Promise<AdminDashboardStats> {
  return request('/bookings/admin/dashboard/');
}

/** Admin: list all bookings with optional filters. */
export function fetchAdminBookings(params: {
  status?:          string;
  payment_status?:  string;
  guest_email?:     string;
  guest_name?:      string;
  room_id?:         number | string;
  room_search?:     string;
  search?:          string;
  check_in_from?:   string;
  check_in_to?:     string;
  check_out_from?:  string;
  check_out_to?:    string;
  booked_from?:     string;
  booked_to?:       string;
  min_price?:       string;
  max_price?:       string;
  min_nights?:      string;
  max_nights?:      string;
  min_adults?:      string;
  has_kids?:        string;
  has_folio?:       string;
  overdue?:         string;
  booking_type?:    string;
  ordering?:        string;
  page?:            number;
  page_size?:       number;
} = {}): Promise<{ results: ApiBooking[]; count: number }> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)); });
  return request(`/bookings/admin/?${qs}`);
}

/** Admin: get single booking. */
export function fetchAdminBooking(id: number): Promise<ApiBooking> {
  return request(`/bookings/admin/${id}/`);
}

/** Admin: update booking status or payment status. */
export function updateBookingStatus(id: number, data: {
  status?:           ApiBooking['status'];
  payment_status?:   ApiBooking['payment_status'];
  special_requests?: string;
}): Promise<ApiBooking> {
  return request(`/bookings/admin/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: delete booking. */
export function deleteBooking(id: number): Promise<void> {
  return request(`/bookings/admin/${id}/`, { method: 'DELETE' });
}

/** Admin: create a booking on behalf of a guest (bypasses past-date check, supports price override). */
export function adminCreateBooking(payload: {
  room_id:          number;
  check_in:         string;
  check_out:        string;
  adults:           number;
  kids?:            number;
  guest_name:       string;
  guest_email:      string;
  guest_phone?:     string;
  special_requests?: string;
  payment_method?:  'pay_now' | 'pay_on_arrival';
  status?:          'pending' | 'confirmed' | 'checked-in';
  price_override?:  number | null;
  guest_id?:        number | null;
  assigned_unit_id?: number | null;
}): Promise<ApiBooking> {
  return request<ApiBooking>('/bookings/admin/create/', {
    method: 'POST',
    body:   JSON.stringify(payload),
  });
}

/** Admin: update room charge (price_per_night) on a booking, recalculates total. */
export function updateBookingCharges(id: number, data: {
  price_per_night: number;
  tax_rate?:       number;
  note?:           string;
}): Promise<ApiBooking> {
  return request<ApiBooking>(`/bookings/admin/${id}/charges/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: search guest accounts by name / email / phone. */
export interface GuestSearchResult {
  id:          number;
  name:        string;
  email:       string;
  phone:       string;
  nationality: string;
  created_at:  string;
}
export async function searchGuests(q: string): Promise<GuestSearchResult[]> {
  const data = await request<GuestSearchResult[]>(`/bookings/admin/guests/?q=${encodeURIComponent(q.trim())}`);
  return Array.isArray(data) ? data : [];
}

/** Admin: fetch all bookings for a specific guest account. */
export async function fetchGuestBookingHistory(guestId: number, email?: string): Promise<ApiBooking[]> {
  const qs = email ? `?email=${encodeURIComponent(email)}` : '';
  const data = await request<ApiBooking[] | { results: ApiBooking[] }>(`/bookings/admin/guests/${guestId}/bookings/${qs}`);
  return Array.isArray(data) ? data : (data?.results ?? []);
}

/** Admin: list all users. */
export function fetchAdminUsers(role?: string): Promise<{ results: ApiUser[]; count: number }> {
  const qs = role ? `?role=${role}` : '';
  return request(`/auth/admin/users/${qs}`);
}

/** Admin: get single user. */
export function fetchAdminUser(id: number): Promise<ApiUser> {
  return request(`/auth/admin/users/${id}/`);
}

/** Admin: update user. */
export function updateAdminUser(id: number, data: Partial<ApiUser>): Promise<ApiUser> {
  return request(`/auth/admin/users/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: delete user. */
export function deleteAdminUser(id: number): Promise<void> {
  return request(`/auth/admin/users/${id}/`, { method: 'DELETE' });
}

/** Admin: list employees without user accounts. */
export function fetchEmployeesWithoutAccount(): Promise<{ count: number; employees: Array<{
  employee_id: string;
  name: string;
  email: string;
  phone: string;
  department: string | null;
  position: string | null;
  role: string;
  hire_date: string;
}> }> {
  return request('/auth/admin/employees-without-account/');
}

/** Admin: create user account from employee. */
export function createUserFromEmployee(employeeId: string): Promise<{
  detail: string;
  user: ApiUser;
  employee_id: string;
  default_password: string;
}> {
  return request(`/auth/admin/create-from-employee/${employeeId}/`, {
    method: 'POST',
  });
}

/** Admin: assign role to user. */
export function assignRole(userId: number, role: string): Promise<{
  detail: string;
  user: ApiUser;
}> {
  return request(`/auth/admin/assign-role/${userId}/`, {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
}

/** Admin: get all role permissions. */
export function getRolePermissions(): Promise<{
  roles: Array<{
    role: string;
    role_display: string;
    permissions: string[];
    permission_count: number;
  }>;
  available_permissions: Record<string, string>;
}> {
  return request('/auth/admin/role-permissions/');
}

/** Admin: get permissions for a specific role. */
export function getRolePermission(role: string): Promise<{
  role: string;
  role_display: string;
  permissions: string[];
}> {
  return request(`/auth/admin/role-permissions/${role}/`);
}

/** Admin: update permissions for a role. */
export function updateRolePermissions(role: string, permissions: string[]): Promise<{
  detail: string;
  role: string;
  permissions: string[];
  permission_count: number;
}> {
  return request(`/auth/admin/role-permissions/${role}/`, {
    method: 'PUT',
    body: JSON.stringify({ permissions }),
  });
}

/** Admin: get available permissions grouped by module. */
export function getAvailablePermissions(): Promise<{
  permissions: Record<string, string>;
  grouped: Record<string, Array<{ key: string; label: string }>>;
}> {
  return request('/auth/admin/available-permissions/');
}

/** Admin: create a new custom role. */
export function createRole(role: string, role_display: string, permissions: string[]): Promise<{
  detail: string;
  role: string;
  role_display: string;
  permissions: string[];
  permission_count: number;
}> {
  return request('/auth/admin/role-permissions/', {
    method: 'POST',
    body: JSON.stringify({ role, role_display, permissions }),
  });
}

/** Admin: delete a custom role. */
export function deleteRole(role: string): Promise<{
  detail: string;
}> {
  return request(`/auth/admin/role-permissions/${role}/`, {
    method: 'DELETE',
  });
}

/** Admin: list rooms (all, including unavailable). */
export function fetchAdminRooms(): Promise<ApiRoom[]> {
  return request<ApiRoom[] | { results: ApiRoom[] }>('/rooms/admin/').then(d =>
    Array.isArray(d) ? d : (d?.results ?? [])
  );
}

/** Admin: create a new room. Accepts FormData (with images) or plain JSON. */
export function createAdminRoom(data: FormData | Record<string, unknown>): Promise<ApiRoom> {
  const isFormData = data instanceof FormData;
  return request<ApiRoom>('/rooms/admin/create/', {
    method: 'POST',
    body:   isFormData ? data : JSON.stringify(data),
  });
}

/** Admin: update room. */
export function updateAdminRoom(id: number, data: FormData | Record<string, unknown>): Promise<ApiRoom> {
  const isFormData = data instanceof FormData;
  return request(`/rooms/admin/${id}/`, {
    method:  'PATCH',
    body:    isFormData ? data : JSON.stringify(data),
  });
}

/** Admin: delete room. */
export function deleteAdminRoom(id: number): Promise<void> {
  return request(`/rooms/admin/${id}/`, { method: 'DELETE' });
}

/** Admin: upload one or more gallery images to a room. */
export function addRoomGalleryImages(roomId: number, files: File[]): Promise<ApiRoomImage[]> {
  const fd = new FormData();
  files.forEach(f => fd.append('images', f));
  return request<ApiRoomImage[]>(`/rooms/admin/${roomId}/gallery/`, {
    method: 'POST',
    body:   fd,
  });
}

/** Admin: delete a single gallery image by its ID. */
export function deleteRoomGalleryImage(imageId: number): Promise<void> {
  return request(`/rooms/admin/gallery/${imageId}/`, { method: 'DELETE' });
}

// ── Reviews ─────────────────────────────────────────────────────────────────

export interface ReviewPayload {
  booking_id:           number;
  title:                string;
  body:                 string;
  rating_room_comfort:  number;
  rating_cleanliness:   number;
  rating_service:       number;
  rating_food_dining:   number;
  rating_location:      number;
  rating_value:         number;
}

export interface ApiReview {
  id:                   number;
  guest:                number | null;
  guest_name:           string;
  booking:              number;
  room:                 number;
  room_name:            string;
  rating_room_comfort:  number;
  rating_cleanliness:   number;
  rating_service:       number;
  rating_food_dining:   number;
  rating_location:      number;
  rating_value:         number;
  overall_rating:       string;
  title:                string;
  body:                 string;
  is_published:         boolean;
  created_at:           string;
}

/** Submit a review for a completed (checked-out) booking. */
export function submitReview(payload: ReviewPayload): Promise<ApiReview> {
  return request<ApiReview>('/reviews/', {
    method: 'POST',
    body:   JSON.stringify(payload),
  });
}

/** Admin: list all reviews. */
export function fetchAdminReviews(): Promise<ApiReview[]> {
  return request<ApiReview[] | { results: ApiReview[] }>('/reviews/admin/').then(
    data => Array.isArray(data) ? data : (data?.results ?? [])
  );
}

/** Admin: update a review (toggle is_published). */
export function updateAdminReview(id: number, data: { is_published?: boolean }): Promise<ApiReview> {
  return request<ApiReview>(`/reviews/admin/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: delete a review. */
export function deleteAdminReview(id: number): Promise<void> {
  return request(`/reviews/admin/${id}/`, { method: 'DELETE' });
}

/** List published reviews (optionally filtered by room). */
export async function fetchPublicReviews(roomId?: number): Promise<ApiReview[]> {
  const qs = roomId ? `?room_id=${roomId}` : '';
  // DRF may return a paginated envelope { results: [...] } or a plain array
  const data = await request<ApiReview[] | { results: ApiReview[] }>(`/reviews/public/${qs}`);
  return Array.isArray(data) ? data : (data?.results ?? []);
}

// ── Newsletter ──────────────────────────────────────────────────────────────

/** Subscribe to newsletter. */
export function subscribeNewsletter(email: string, name?: string): Promise<{ detail: string }> {
  return request('/newsletter/subscribe/', {
    method: 'POST',
    body:   JSON.stringify({ email, name: name ?? '' }),
  });
}

// ── Contact form ────────────────────────────────────────────────────────────

export interface ContactPayload {
  name:    string;
  email:   string;
  phone?:  string;
  subject: string;
  message: string;
}

/** Submit contact form — saves to DB, sends guest acknowledgement + Telegram. */
export function submitContactForm(payload: ContactPayload): Promise<{ detail: string }> {
  return request('/contact/', {
    method: 'POST',
    body:   JSON.stringify(payload),
  });
}

// ── Notification Center ─────────────────────────────────────────────────────

export interface ApiNotificationLog {
  id:             number;
  event_type:     string;
  title:          string;
  body:           string;
  channel:        string;
  email_sent:     boolean;
  email_error:    string;
  telegram_sent:  boolean;
  telegram_error: string;
  suppressed:     boolean;
  created_at:     string;
}

export interface ApiNotificationSettings {
  quiet_mode:        boolean;
  quiet_hours_start: number;
  quiet_hours_end:   number;
  telegram_enabled:  boolean;
  email_enabled:     boolean;
  admin_chat_id:     string;
  staff_email:       string;
}

export function fetchNotifications(event?: string): Promise<{ count: number; unread: number; results: ApiNotificationLog[] }> {
  const qs = event ? `?event=${event}` : '';
  return request(`/notifications/${qs}`);
}

export function clearAllNotifications(): Promise<{ detail: string }> {
  return request('/notifications/', { method: 'DELETE' });
}

export function deleteNotification(id: number): Promise<void> {
  return request(`/notifications/${id}/`, { method: 'DELETE' });
}

export function fetchNotificationSettings(): Promise<ApiNotificationSettings> {
  return request('/notifications/settings/');
}

export function saveNotificationSettings(data: Partial<ApiNotificationSettings>): Promise<ApiNotificationSettings> {
  return request('/notifications/settings/', { method: 'POST', body: JSON.stringify(data) });
}

export function sendTestNotification(): Promise<{ detail: string }> {
  return request('/notifications/test/', { method: 'POST' });
}

// ── Admin: Contact Messages ─────────────────────────────────────────────────

export interface ApiContactMessage {
  id:             number;
  name:           string;
  email:          string;
  phone:          string;
  subject:        string;
  message:        string;
  status:         'new' | 'read' | 'replied';
  created_at:     string;
  read_at:        string | null;
  email_sent:     boolean;
  email_error:    string;
  telegram_sent:  boolean;
  telegram_error: string;
}

/** Admin: list all contact form submissions. */
export function fetchContactMessages(status?: string): Promise<{ count: number; results: ApiContactMessage[] }> {
  const qs = status ? `?status=${status}` : '';
  return request(`/contact/admin/${qs}`);
}

/** Admin: get one contact message (auto-marks as read). */
export function fetchContactMessage(id: number): Promise<ApiContactMessage> {
  return request(`/contact/admin/${id}/`);
}

/** Admin: update contact message status. */
export function updateContactMessage(id: number, data: { status: string }): Promise<ApiContactMessage> {
  return request(`/contact/admin/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}

/** Admin: delete a contact message. */
export function deleteContactMessage(id: number): Promise<void> {
  return request(`/contact/admin/${id}/`, { method: 'DELETE' });
}

/** Admin: forward contact message to staff email. */
export function sendContactEmail(id: number): Promise<{ detail: string }> {
  return request(`/contact/admin/${id}/send-email/`, { method: 'POST' });
}

/** Admin: forward contact message to Telegram. */
export function sendContactTelegram(id: number): Promise<{ detail: string }> {
  return request(`/contact/admin/${id}/send-telegram/`, { method: 'POST' });
}

// ── Restaurant ──────────────────────────────────────────────────────────────

export interface ApiCategory {
  id:          number;
  name:        string;
  description: string;
  icon:        string;
  order:       number;
  item_count:  number;
  created_at:  string;
}

export interface ApiItemVariant {
  id:         number;
  menu_item:  number;
  label:      string;
  price:      string;
  is_active:  boolean;
  sort_order: number;
}

export interface ApiModifier {
  id:          number;
  group:       number;
  name:        string;
  price_delta: string;
  is_active:   boolean;
  sort_order:  number;
}

export interface ApiModifierGroup {
  id:         number;
  menu_item:  number;
  name:       string;
  required:   boolean;
  min_select: number;
  max_select: number;
  sort_order: number;
  modifiers:  ApiModifier[];
}

export interface ApiMenuItem {
  id:            number;
  category:      number;
  category_name: string;
  name:          string;
  description:   string;
  price:         string;
  effective_price?:  string;
  price_rule_label?: string;
  image:         string | null;
  image_url:     string | null;
  status:        'available' | 'out_of_stock';
  is_featured:   boolean;
  // detail fields
  calories:          number | null;
  prep_time:         number | null;
  spice_level:       '' | 'mild' | 'medium' | 'hot' | 'extra';
  dietary_tags:      string;
  dietary_tags_list: string[];
  allergens:         string;
  allergens_list:    string[];
  sort_order:        number;
  variants?:         ApiItemVariant[];
  modifier_groups?:  ApiModifierGroup[];
  created_at:    string;
  updated_at:    string;
}

export interface ApiRestaurantTable {
  id:          number;
  number:      number;
  seats:       number;
  status:      'available' | 'occupied' | 'reserved';
  qr_image:    string | null;
  qr_url:      string;
  note:        string;
  order_count: number;
  created_at:  string;
}

export interface ApiOrderItem {
  id:         number;
  menu_item:  number;
  item_name:  string;
  unit_price: string;
  quantity:   number;
  subtotal:   string;
  notes:      string;
}

export type RestaurantOrderStatus =
  | 'new' | 'pending' | 'preparing' | 'ready' | 'served' | 'paid' | 'cancelled';

export interface ApiOrder {
  id:             number;
  table:          number | null;
  table_number:   number | null;
  table_info:     { id: number; number: number; seats: number } | null;
  customer_name:   string;
  guest_name?:     string;
  room_number?:    string | null;
  status:          RestaurantOrderStatus;
  payment_method:  string;
  payment_status?: string;
  notes:           string;
  subtotal:        string;
  tax:             string;
  total:           string;
  total_amount?:   string | number;
  items:          ApiOrderItem[];
  created_at:     string;
  updated_at:     string;
}

export interface ApiRestaurantDashboard {
  total_orders_today: number;
  revenue_today:      number;
  average_check:      number;
  covers:             number;
  available_tables:   number;
  occupied_tables:    number;
  pending_orders:     number;
  active_orders:      number;
  sales_by_outlet:    { outlet: string; revenue: number; orders: number }[];
  top_items:          { item_name: string; total_qty: number }[];
  recent_orders:      ApiOrder[];
}

export interface ApiRestaurantReport {
  period:           string;
  data:             { date?: string; week?: string; month?: string; orders: number; revenue: number }[];
  status_breakdown: Record<string, number>;
  top_items:        { item_name: string; qty: number; revenue: number }[];
}

// ── Expansion types ──────────────────────────────────────────────────────────

export interface ApiOutlet {
  id:          number;
  name:        string;
  type:        'restaurant' | 'bar' | 'cafe' | 'pool' | 'room_service' | 'banquet';
  description: string;
  capacity:    number;
  open_time:   string | null;
  close_time:  string | null;
  is_active:   boolean;
  created_at:  string;
}

export interface ApiMenu {
  id:          number;
  name:        string;
  description: string;
  is_active:   boolean;
  categories:  number[];
  category_details?: ApiCategory[];
  created_at:  string;
  updated_at:  string;
}

export interface ApiMenuSchedule {
  id:           number;
  menu:         number;
  menu_name:    string;
  outlet:       number;
  outlet_name:  string | null;
  start_time:   string;
  end_time:     string;
  days_of_week: string;
  is_default:   boolean;
  created_at:   string;
}

export interface ApiItemVariant {
  id:         number;
  menu_item:  number;
  label:      string;
  price:      string;
  is_active:  boolean;
  sort_order: number;
}

export interface ApiModifier {
  id:          number;
  group:       number;
  name:        string;
  price_delta: string;
  is_active:   boolean;
  sort_order:  number;
}

export interface ApiModifierGroup {
  id:         number;
  menu_item:  number;
  name:       string;
  required:   boolean;
  min_select: number;
  max_select: number;
  sort_order: number;
  modifiers:  ApiModifier[];
}

export interface ApiComboItem {
  id:               number;
  combo:            number;
  menu_item:        number;
  item_name:        string;
  variant:          number | null;
  variant_label:    string | null;
  quantity:         number;
  is_substitutable: boolean;
}

export interface ApiCombo {
  id:          number;
  name:        string;
  description: string;
  image:       string | null;
  price:       string;
  is_active:   boolean;
  components:  ApiComboItem[];
  created_at:  string;
  updated_at:  string;
}

export interface ApiPriceRule {
  id:           number;
  menu_item:    number;
  item_name:    string;
  outlet:       number | null;
  outlet_name:  string | null;
  rule_type:    'outlet_override' | 'happy_hour';
  price:        string | null;
  discount_pct: number | null;
  start_time:   string;
  end_time:     string;
  days_of_week: string;
  is_active:    boolean;
  created_at:   string;
}

export interface ApiPromotion {
  id:             number;
  name:           string;
  discount_type:  'percentage' | 'fixed_amount' | 'bogo';
  discount_value: string;
  code:           string | null;
  valid_from:     string;
  valid_until:    string;
  max_usage:      number;
  usage_count:    number;
  is_active:      boolean;
  created_at:     string;
}

export interface ApiTableReservation {
  id:                number;
  tables:            number[];
  table_numbers:     number[];
  reservation_date:  string;
  reservation_time:  string;
  party_size:        number;
  guest_name:        string;
  guest_phone:       string;
  special_requests:  string;
  status:            'pending' | 'confirmed' | 'cancelled' | 'seated' | 'no_show';
  outlet:            number | null;
  outlet_name:       string | null;
  created_at:        string;
  updated_at:        string;
}

export interface ApiCombinedTable {
  id:          number;
  tables:      number[];
  table_numbers: number[];
  name:        string;
  total_seats: number;
  is_active:   boolean;
  created_at:  string;
}

export interface ApiKitchenStation {
  id:          number;
  name:        string;
  description: string;
  colour:      string;
  is_active:   boolean;
  categories:  number[];
  category_names: string[];
  created_at:  string;
}

export interface ApiTrayCollection {
  id:           number;
  order:        number;
  collected_at: string;
  collected_by: number | null;
  notes:        string;
}

export interface ApiPriorityLog {
  id:         number;
  order:      number;
  set_by:     number | null;
  is_set:     boolean;
  reason:     string;
  created_at: string;
}

// ── Pagination helper ─────────────────────────────────────────────────────────
// Django's PageNumberPagination wraps list responses as {count, results:[...]}.
// These helpers unwrap that shape so callers always get a plain array.
type Paginated<T> = { results: T[]; count: number } | T[];
function unwrap<T>(data: Paginated<T>): T[] {
  return Array.isArray(data) ? data : (data.results ?? []);
}

// ── Image URL normaliser ──────────────────────────────────────────────────────
// Django serialiser returns absolute URLs built from the HTTP request host.
// In production the backend is behind NGINX (same hostname, port 443/80) so we
// must NOT hardcode :8000.  In local dev the Vite proxy rewrites /media →
// http://localhost:8000/media, so we can use a relative URL there.
const IS_DEV = import.meta.env.DEV;
const BACKEND_ORIGIN = (() => {
  if (typeof window === 'undefined') return '';
  if (!IS_DEV) return window.location.protocol + '//' + window.location.host;
  // Dev: backend runs on :8000 on the SAME hostname as the frontend.
  // Using window.location.hostname means it works whether accessed via
  // localhost OR via the network IP (e.g. 192.168.246.94) — phones included.
  return window.location.protocol + '//' + window.location.hostname + ':8000';
})();

export function normaliseImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http')) return url;   // already absolute — use as-is
  return BACKEND_ORIGIN + url;              // relative → prepend backend origin
}

// -- Categories --
export async function fetchCategories(): Promise<ApiCategory[]> {
  const data = await request<Paginated<ApiCategory>>('/restaurant/categories/?page_size=200');
  return unwrap(data);
}
export function createCategory(data: Partial<ApiCategory>): Promise<ApiCategory> {
  return request<ApiCategory>('/restaurant/categories/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateCategory(id: number, data: Partial<ApiCategory>): Promise<ApiCategory> {
  return request<ApiCategory>(`/restaurant/categories/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteCategory(id: number): Promise<void> {
  return request(`/restaurant/categories/${id}/`, { method: 'DELETE' });
}

// -- Menu Items --
export async function fetchMenuItems(params: { category?: number; status?: string } = {}): Promise<ApiMenuItem[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const data = await request<Paginated<ApiMenuItem>>(`/restaurant/menu-items/?${qs}`);
  const items = unwrap(data);
  items.forEach(item => { item.image_url = normaliseImageUrl(item.image_url) as typeof item.image_url; });
  return items;
}
export function createMenuItem(data: FormData): Promise<ApiMenuItem> {
  return request<ApiMenuItem>('/restaurant/menu-items/', {
    method: 'POST',
    body: data,
  });
}
export function updateMenuItem(id: number, data: FormData | Record<string, unknown>): Promise<ApiMenuItem> {
  const isForm = data instanceof FormData;
  return request<ApiMenuItem>(`/restaurant/menu-items/${id}/`, {
    method:  'PATCH',
    body:    isForm ? data : JSON.stringify(data),
  });
}
export function deleteMenuItem(id: number): Promise<void> {
  return request(`/restaurant/menu-items/${id}/`, { method: 'DELETE' });
}

// -- Tables --
export async function fetchTables(): Promise<ApiRestaurantTable[]> {
  const data = await request<Paginated<ApiRestaurantTable>>('/restaurant/tables/?page_size=200');
  return unwrap(data);
}
export function createTable(data: Partial<ApiRestaurantTable>): Promise<ApiRestaurantTable> {
  return request<ApiRestaurantTable>('/restaurant/tables/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateTable(id: number, data: Partial<ApiRestaurantTable>): Promise<ApiRestaurantTable> {
  return request<ApiRestaurantTable>(`/restaurant/tables/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteTable(id: number): Promise<void> {
  return request(`/restaurant/tables/${id}/`, { method: 'DELETE' });
}

// -- Orders --
export function fetchRestaurantOrders(params: { status?: string; table?: number; date?: string; order_type?: string; page_size?: number } = {}): Promise<ApiOrder[]> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  return request<ApiOrder[]>(`/restaurant/orders/?${qs}`);
}
export function updateRestaurantOrder(id: number, data: Record<string, unknown>): Promise<ApiOrder> {
  return request<ApiOrder>(`/restaurant/orders/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function updateOrder(id: number, data: { status?: RestaurantOrderStatus; payment_method?: string }): Promise<ApiOrder> {
  return request<ApiOrder>(`/restaurant/orders/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteOrder(id: number): Promise<void> {
  return request(`/restaurant/orders/${id}/`, { method: 'DELETE' });
}
export function createOrder(data: {
  table_id?:     number | null;
  table_number?: number | null;
  order_type?:   'dine_in' | 'room_service' | 'takeaway';
  room_number?:  string;
  customer_name?: string;
  notes?: string;
  items: { menu_item_id: number; quantity: number; notes?: string }[];
}): Promise<ApiOrder> {
  return request<ApiOrder>('/restaurant/orders/', { method: 'POST', body: JSON.stringify(data) });
}

// -- Dashboard & Reports --
export function fetchRestaurantDashboard(): Promise<ApiRestaurantDashboard> {
  return request<ApiRestaurantDashboard>('/restaurant/dashboard/');
}
export function fetchRestaurantReports(period: 'daily' | 'weekly' | 'monthly' = 'daily'): Promise<ApiRestaurantReport> {
  return request<ApiRestaurantReport>(`/restaurant/reports/?period=${period}`);
}

// -- Public menu (no auth required) --
export interface ApiPublicCombo {
  id: number;
  name: string;
  description: string;
  price: string;
  saving: number;
  components: { id: number; menu_item: number; item_name: string; item_price: string; quantity: number }[];
}

export interface ApiPublicPromo {
  id: number;
  name: string;
  discount_type: string;
  discount_value: string;
  code: string | null;
  valid_from: string;
  valid_until: string;
}

export interface ApiPublicNamedMenu {
  id: number;
  name: string;
  description: string;
  category_ids: number[];
}

export interface ApiPublicSchedule {
  menu_id: number;
  menu_name: string;
  outlet_name: string;
  start_time: string;
  end_time: string;
}

export async function fetchPublicMenu(tableNumber?: number): Promise<{
  categories: { id: number; name: string; icon: string; items: ApiMenuItem[] }[];
  combos?: ApiPublicCombo[];
  promotions?: ApiPublicPromo[];
  named_menus?: ApiPublicNamedMenu[];
  active_schedule?: ApiPublicSchedule | null;
  table: string | null;
}> {
  const qs = tableNumber ? `?table=${tableNumber}` : '';
  const data = await request<{
    categories: { id: number; name: string; icon: string; items: ApiMenuItem[] }[];
    combos?: ApiPublicCombo[];
    promotions?: ApiPublicPromo[];
    named_menus?: ApiPublicNamedMenu[];
    active_schedule?: ApiPublicSchedule | null;
    table: string | null;
  }>(`/restaurant/menu/${qs}`);

  // Normalise every item's image_url so it works through the Vite /media proxy
  // on any device (phone, tablet) on the same network.
  (data.categories ?? []).forEach(cat => {
    (cat.items ?? []).forEach(item => {
      item.image_url = normaliseImageUrl(item.image_url) as typeof item.image_url;
    });
  });

  return data;
}

// ── Restaurant Expansion — New Types & Endpoints ───────────────────────────────

// -- Outlets --
export interface ApiOutlet {
  id:          number;
  name:        string;
  type:        'restaurant' | 'bar' | 'cafe' | 'pool' | 'room_service' | 'banquet';
  description: string;
  capacity:    number;
  open_time:   string | null;
  close_time:  string | null;
  is_active:   boolean;
  created_at:  string;
}
export async function fetchOutlets(): Promise<ApiOutlet[]> {
  const data = await request<Paginated<ApiOutlet>>('/restaurant/outlets/?page_size=100');
  return unwrap(data);
}
export function createOutlet(data: Partial<ApiOutlet>): Promise<ApiOutlet> {
  return request('/restaurant/outlets/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateOutlet(id: number, data: Partial<ApiOutlet>): Promise<ApiOutlet> {
  return request(`/restaurant/outlets/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteOutlet(id: number): Promise<void> {
  return request(`/restaurant/outlets/${id}/`, { method: 'DELETE' });
}

// -- Named Menus --
export interface ApiMenu {
  id:          number;
  name:        string;
  description: string;
  is_active:   boolean;
  categories:  number[];
  created_at:  string;
  updated_at:  string;
}
export async function fetchMenus(): Promise<ApiMenu[]> {
  const data = await request<Paginated<ApiMenu>>('/restaurant/menus/?page_size=100');
  return unwrap(data);
}
export function createMenu(data: Partial<ApiMenu>): Promise<ApiMenu> {
  return request('/restaurant/menus/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateMenu(id: number, data: Partial<ApiMenu>): Promise<ApiMenu> {
  return request(`/restaurant/menus/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteMenu(id: number): Promise<void> {
  return request(`/restaurant/menus/${id}/`, { method: 'DELETE' });
}

// -- Menu Schedules --
export interface ApiMenuSchedule {
  id:           number;
  menu:         number;
  menu_name:    string;
  outlet:       number;
  outlet_name:  string | null;
  start_time:   string;
  end_time:     string;
  days_of_week: string;
  is_default:   boolean;
  created_at:   string;
}
export async function fetchMenuSchedules(params: { outlet?: number; menu?: number } = {}): Promise<ApiMenuSchedule[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const data = await request<Paginated<ApiMenuSchedule>>(`/restaurant/menu-schedules/?${qs}`);
  return unwrap(data);
}
export function createMenuSchedule(data: Partial<ApiMenuSchedule>): Promise<ApiMenuSchedule> {
  return request('/restaurant/menu-schedules/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateMenuSchedule(id: number, data: Partial<ApiMenuSchedule>): Promise<ApiMenuSchedule> {
  return request(`/restaurant/menu-schedules/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteMenuSchedule(id: number): Promise<void> {
  return request(`/restaurant/menu-schedules/${id}/`, { method: 'DELETE' });
}

// -- Item Variants --
export interface ApiItemVariant {
  id:         number;
  menu_item:  number;
  label:      string;
  price:      string;
  is_active:  boolean;
  sort_order: number;
}
export async function fetchVariants(menuItemId?: number): Promise<ApiItemVariant[]> {
  const qs = menuItemId ? `?menu_item=${menuItemId}` : '';
  const data = await request<Paginated<ApiItemVariant>>(`/restaurant/variants/?page_size=200${qs}`);
  return unwrap(data);
}
export function createVariant(data: Partial<ApiItemVariant>): Promise<ApiItemVariant> {
  return request('/restaurant/variants/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateVariant(id: number, data: Partial<ApiItemVariant>): Promise<ApiItemVariant> {
  return request(`/restaurant/variants/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteVariant(id: number): Promise<void> {
  return request(`/restaurant/variants/${id}/`, { method: 'DELETE' });
}

// -- Modifier Groups & Modifiers --
export interface ApiModifierGroup {
  id:         number;
  menu_item:  number;
  name:       string;
  required:   boolean;
  min_select: number;
  max_select: number;
  sort_order: number;
}
export interface ApiModifier {
  id:          number;
  group:       number;
  name:        string;
  price_delta: string;
  is_active:   boolean;
  sort_order:  number;
}
export async function fetchModifierGroups(menuItemId?: number): Promise<ApiModifierGroup[]> {
  const qs = menuItemId ? `?menu_item=${menuItemId}` : '';
  const data = await request<Paginated<ApiModifierGroup>>(`/restaurant/modifier-groups/?page_size=200${qs}`);
  return unwrap(data);
}
export function createModifierGroup(data: Partial<ApiModifierGroup>): Promise<ApiModifierGroup> {
  return request('/restaurant/modifier-groups/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateModifierGroup(id: number, data: Partial<ApiModifierGroup>): Promise<ApiModifierGroup> {
  return request(`/restaurant/modifier-groups/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteModifierGroup(id: number): Promise<void> {
  return request(`/restaurant/modifier-groups/${id}/`, { method: 'DELETE' });
}
export async function fetchModifiers(groupId?: number): Promise<ApiModifier[]> {
  const qs = groupId ? `?group=${groupId}` : '';
  const data = await request<Paginated<ApiModifier>>(`/restaurant/modifiers/?page_size=200${qs}`);
  return unwrap(data);
}
export function createModifier(data: Partial<ApiModifier>): Promise<ApiModifier> {
  return request('/restaurant/modifiers/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateModifier(id: number, data: Partial<ApiModifier>): Promise<ApiModifier> {
  return request(`/restaurant/modifiers/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteModifier(id: number): Promise<void> {
  return request(`/restaurant/modifiers/${id}/`, { method: 'DELETE' });
}

// -- Combos --
export interface ApiCombo {
  id:          number;
  name:        string;
  description: string;
  image:       string | null;
  image_url:   string | null;
  price:       string;
  is_active:   boolean;
  created_at:  string;
  updated_at:  string;
  components:  ApiComboItem[];
}
export interface ApiComboItem {
  id:               number;
  combo:            number;
  menu_item:        number;
  menu_item_name:   string;
  variant:          number | null;
  variant_label:    string | null;
  quantity:         number;
  is_substitutable: boolean;
}
export async function fetchCombos(): Promise<ApiCombo[]> {
  const data = await request<Paginated<ApiCombo>>('/restaurant/combos/?page_size=200');
  const combos = unwrap(data);
  combos.forEach(c => { c.image_url = normaliseImageUrl(c.image_url) as typeof c.image_url; });
  return combos;
}
export function createCombo(data: FormData): Promise<ApiCombo> {
  return request('/restaurant/combos/', { method: 'POST', body: data });
}
export function updateCombo(id: number, data: FormData | Record<string, unknown>): Promise<ApiCombo> {
  const isForm = data instanceof FormData;
  return request(`/restaurant/combos/${id}/`, { method: 'PATCH', body: isForm ? data : JSON.stringify(data) });
}
export function deleteCombo(id: number): Promise<void> {
  return request(`/restaurant/combos/${id}/`, { method: 'DELETE' });
}

// -- Price Rules --
export interface ApiPriceRule {
  id:            number;
  menu_item:     number;
  menu_item_name:string;
  outlet:        number | null;
  outlet_name:   string | null;
  rule_type:     'outlet_override' | 'happy_hour';
  price:         string | null;
  discount_pct:  number | null;
  start_time:    string;
  end_time:      string;
  days_of_week:  string;
  is_active:     boolean;
  created_at:    string;
}
export async function fetchPriceRules(params: { menu_item?: number; outlet?: number } = {}): Promise<ApiPriceRule[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const data = await request<Paginated<ApiPriceRule>>(`/restaurant/price-rules/?${qs}`);
  return unwrap(data);
}
export function createPriceRule(data: Partial<ApiPriceRule>): Promise<ApiPriceRule> {
  return request('/restaurant/price-rules/', { method: 'POST', body: JSON.stringify(data) });
}
export function updatePriceRule(id: number, data: Partial<ApiPriceRule>): Promise<ApiPriceRule> {
  return request(`/restaurant/price-rules/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deletePriceRule(id: number): Promise<void> {
  return request(`/restaurant/price-rules/${id}/`, { method: 'DELETE' });
}

// -- Promotions --
export interface ApiPromotion {
  id:             number;
  name:           string;
  discount_type:  'percentage' | 'fixed_amount' | 'bogo';
  discount_value: string;
  code:           string | null;
  valid_from:     string;
  valid_until:    string;
  max_usage:      number;
  usage_count:    number;
  is_active:      boolean;
  created_at:     string;
}
export async function fetchPromotions(): Promise<ApiPromotion[]> {
  const data = await request<Paginated<ApiPromotion>>('/restaurant/promotions/?page_size=200');
  return unwrap(data);
}
export function createPromotion(data: Partial<ApiPromotion>): Promise<ApiPromotion> {
  return request('/restaurant/promotions/', { method: 'POST', body: JSON.stringify(data) });
}
export function updatePromotion(id: number, data: Partial<ApiPromotion>): Promise<ApiPromotion> {
  return request(`/restaurant/promotions/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deletePromotion(id: number): Promise<void> {
  return request(`/restaurant/promotions/${id}/`, { method: 'DELETE' });
}

// -- Table Reservations --
export interface ApiTableReservation {
  id:               number;
  tables:           number[];
  table_numbers:    number[];
  reservation_date: string;
  reservation_time: string;
  party_size:       number;
  guest_name:       string;
  guest_phone:      string;
  special_requests: string;
  status:           'pending' | 'confirmed' | 'cancelled' | 'seated' | 'no_show';
  outlet:           number | null;
  outlet_name:      string | null;
  created_at:       string;
  updated_at:       string;
}
export async function fetchReservations(params: { date?: string; outlet?: number; status?: string } = {}): Promise<ApiTableReservation[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const data = await request<Paginated<ApiTableReservation>>(`/restaurant/reservations/?${qs}`);
  return unwrap(data);
}
export function createReservation(data: Partial<ApiTableReservation>): Promise<ApiTableReservation> {
  return request('/restaurant/reservations/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateReservation(id: number, data: Partial<ApiTableReservation>): Promise<ApiTableReservation> {
  return request(`/restaurant/reservations/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteReservation(id: number): Promise<void> {
  return request(`/restaurant/reservations/${id}/`, { method: 'DELETE' });
}

// -- Combined Tables --
export interface ApiCombinedTable {
  id:          number;
  tables:      number[];
  table_numbers: number[];
  name:        string;
  total_seats: number;
  is_active:   boolean;
  created_at:  string;
}
export async function fetchCombinedTables(): Promise<ApiCombinedTable[]> {
  const data = await request<Paginated<ApiCombinedTable>>('/restaurant/combined-tables/?page_size=200');
  return unwrap(data);
}
export function createCombinedTable(data: Partial<ApiCombinedTable>): Promise<ApiCombinedTable> {
  return request('/restaurant/combined-tables/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateCombinedTable(id: number, data: Partial<ApiCombinedTable>): Promise<ApiCombinedTable> {
  return request(`/restaurant/combined-tables/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteCombinedTable(id: number): Promise<void> {
  return request(`/restaurant/combined-tables/${id}/`, { method: 'DELETE' });
}

// -- Kitchen Stations --
export interface ApiKitchenStation {
  id:          number;
  name:        string;
  description: string;
  colour:      string;
  is_active:   boolean;
  categories:  number[];
  category_names: string[];
  created_at:  string;
}
export async function fetchKitchenStations(): Promise<ApiKitchenStation[]> {
  const data = await request<Paginated<ApiKitchenStation>>('/restaurant/kitchen-stations/?page_size=100');
  return unwrap(data);
}
export function createKitchenStation(data: Partial<ApiKitchenStation>): Promise<ApiKitchenStation> {
  return request('/restaurant/kitchen-stations/', { method: 'POST', body: JSON.stringify(data) });
}
export function updateKitchenStation(id: number, data: Partial<ApiKitchenStation>): Promise<ApiKitchenStation> {
  return request(`/restaurant/kitchen-stations/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function deleteKitchenStation(id: number): Promise<void> {
  return request(`/restaurant/kitchen-stations/${id}/`, { method: 'DELETE' });
}

// -- KDS Actions --
export function markItemReady(orderItemId: number): Promise<{ detail: string }> {
  return request(`/restaurant/order-items/${orderItemId}/mark-ready/`, { method: 'POST' });
}

// -- Table Move --
export function moveOrderToTable(orderId: number, newTableId: number): Promise<ApiOrder> {
  return request(`/restaurant/orders/${orderId}/move-table/`, {
    method: 'POST',
    body: JSON.stringify({ new_table: newTableId }),
  });
}

// -- Room Service --
export interface ApiTrayCollection {
  id:           number;
  order:        number;
  collected_at: string;
  collected_by: number | null;
  notes:        string;
}
export async function fetchTrayCollections(params: { order?: number; date?: string } = {}): Promise<ApiTrayCollection[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const data = await request<Paginated<ApiTrayCollection>>(`/restaurant/tray-collections/?${qs}`);
  return unwrap(data);
}
export function createTrayCollection(data: Partial<ApiTrayCollection>): Promise<ApiTrayCollection> {
  return request('/restaurant/tray-collections/', { method: 'POST', body: JSON.stringify(data) });
}

// -- Priority Log --
export interface ApiPriorityLog {
  id:         number;
  order:      number;
  set_by:     number | null;
  is_set:     boolean;
  reason:     string;
  created_at: string;
}
export async function fetchPriorityLogs(orderId: number): Promise<ApiPriorityLog[]> {
  const data = await request<Paginated<ApiPriorityLog>>(`/restaurant/priority-logs/?order=${orderId}&page_size=200`);
  return unwrap(data);
}



// ── Packages / Special Offers ────────────────────────────────────────────────

export interface ApiPackage {
  id:               number;
  title:            string;
  subtitle:         string;
  description:      string;
  badge:            string;
  badge_type:       'percent' | 'exclusive' | 'free_night' | 'custom';
  original_price:   string | null;
  discounted_price: string | null;
  image:            string;
  image_url:        string;
  is_active:        boolean;
  order:            number;
  created_at:       string;
  updated_at:       string;
}

/** Public: active packages for the home page. */
export async function fetchPackages(): Promise<ApiPackage[]> {
  const data = await request<ApiPackage[] | { results: ApiPackage[] }>('/packages/');
  const list = Array.isArray(data) ? data : (data?.results ?? []);
  list.forEach(p => { p.image_url = normaliseImageUrl(p.image_url) ?? ''; });
  return list;
}

/** Admin: all packages. */
export async function fetchAdminPackages(): Promise<ApiPackage[]> {
  const data = await request<ApiPackage[] | { results: ApiPackage[] }>('/packages/admin/');
  const list = Array.isArray(data) ? data : (data?.results ?? []);
  list.forEach(p => { p.image_url = normaliseImageUrl(p.image_url) ?? ''; });
  return list;
}

/** Admin: create package (FormData for image upload). */
export function createAdminPackage(data: FormData): Promise<ApiPackage> {
  return request<ApiPackage>('/packages/admin/', { method: 'POST', body: data });
}

/** Admin: update package. */
export function updateAdminPackage(id: number, data: FormData): Promise<ApiPackage> {
  return request<ApiPackage>(`/packages/admin/${id}/`, { method: 'PATCH', body: data });
}

/** Admin: delete package. */
export function deleteAdminPackage(id: number): Promise<void> {
  return request(`/packages/admin/${id}/`, { method: 'DELETE' });
}

// ── HR Module API ─────────────────────────────────────────────────────────────

export interface ApiHRDepartment {
  id:          number;
  name:        string;
  description: string;
  manager:     string;
  head_count:  number;
  created_at:  string;
}

export interface ApiHRPosition {
  id:              number;
  title:           string;
  department:      number;
  department_name: string;
  level:           string;
}

export interface ApiHREmployee {
  id:               number;
  employee_id:      string;
  name:             string;
  email:            string;
  phone:            string;
  gender:           'male' | 'female' | 'other';
  dob:              string | null;
  department:       number;
  department_name:  string;
  position:         number;
  position_title:   string;
  hire_date:        string;
  status:           'active' | 'inactive' | 'on_leave';
  photo:            string | null;
  photo_url:        string | null;
  fingerprint_id:   string;
  rfid_card:        string;
  nationality:      string;
  address:          string;
  basic_salary:     string;  // DecimalField serialized as string
  documents:        ApiHRDocument[];
  created_at:       string;
  updated_at:       string;
}

export interface ApiHRDocument {
  id:          number;
  employee:    number;
  doc_type:    'contract' | 'id' | 'cv' | 'certificate' | 'other';
  name:        string;
  file:        string;
  url:         string | null;
  uploaded_at: string;
}

export interface ApiHRDevice {
  id:             number;
  name:           string;
  device_id:      string;
  ip_address:     string;
  port:           number;
  branch:         string;
  location:       string;
  timezone:       string;
  status:         'online' | 'offline' | 'syncing';
  last_sync:      string | null;
  employee_count: number;
  created_at:     string;
}

export interface ApiAttendanceRecord {
  id:                       number;
  employee:                 number;
  employee_name:            string;
  department:               string;
  date:                     string;
  check_in:                 string | null;
  check_out:                string | null;
  working_hours:            number;
  late_minutes:             number;
  early_departure_minutes:  number;
  overtime:                 number;
  status:                   'present' | 'absent' | 'late' | 'half_day' | 'on_leave';
  source:                   'fingerprint' | 'manual' | 'rfid';
  note:                     string;
  edited:                   boolean;
  created_at:               string;
  updated_at:               string;
}

export interface ApiShift {
  id:               number;
  name:             string;
  shift_type:       'morning' | 'evening' | 'night' | 'rotational' | 'flexible';
  start_time:       string;
  end_time:         string;
  break_minutes:    number;
  color:            string;
  departments:      number[];
  department_names: string[];
  description:      string;
  days_of_week:     number[];
  is_active:        boolean;
  is_default:       boolean;   // ← new field
  split_session:    boolean;
  lunch_start:      string | null;
  lunch_end:        string | null;
  exempt_from_sign: boolean;
  created_at:       string;
}

export interface ApiShiftAssignment {
  id:           number;
  employee:     number;
  employee_name:string;
  department:   string;
  shift:        number;
  shift_name:   string;
  shift_type:   string;
  date:         string;
  status:       'scheduled' | 'completed' | 'missed' | 'swapped';
  note:         string;
  swapped_with: number | null;
  created_at:   string;
}

export interface ApiLeaveType {
  id:           number;
  name:         string;
  days_allowed: number;
  paid:         boolean;
  description:  string;
}

export interface ApiLeaveRequest {
  id:               number;
  employee:         number;
  employee_name:    string;
  department:       string;
  leave_type:       number;
  leave_type_name:  string;
  start_date:       string;
  end_date:         string;
  days:             number;
  reason:           string;
  status:           'pending' | 'approved' | 'rejected';
  applied_on:       string;
  reviewed_by:      number | null;
  reviewed_by_name: string | null;
  review_note:      string;
  reviewed_at:      string | null;
}

export interface ApiHRDashboard {
  total_employees: number;
  present_today:   number;
  absent_today:    number;
  late_today:      number;
  on_leave:        number;
  overtime_today:  number;
  device_online:   number;
  device_offline:  number;
  last_sync_time:  string | null;
  pending_leaves:  number;
}

export interface ApiAttendanceSummary {
  employee_id:  string;
  name:         string;
  department:   string;
  present:      number;
  late:         number;
  absent:       number;
  on_leave:     number;
  total_hours:  number;
  overtime:     number;
  late_minutes: number;
}

// HR Dashboard
export function fetchHRDashboard(): Promise<ApiHRDashboard> {
  return request('/hr/dashboard/');
}

// Departments
export function fetchHRDepartments(): Promise<ApiHRDepartment[]> {
  return request<Paginated<ApiHRDepartment>>('/hr/departments/?page_size=100').then(unwrap);
}
export function createHRDepartment(d: Partial<ApiHRDepartment>): Promise<ApiHRDepartment> {
  return request('/hr/departments/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRDepartment(id: number, d: Partial<ApiHRDepartment>): Promise<ApiHRDepartment> {
  return request(`/hr/departments/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRDepartment(id: number): Promise<void> {
  return request(`/hr/departments/${id}/`, { method: 'DELETE' });
}

// Positions
export function fetchHRPositions(departmentId?: number): Promise<ApiHRPosition[]> {
  const qs = departmentId ? `?department=${departmentId}` : '';
  return request<Paginated<ApiHRPosition>>(`/hr/positions/?page_size=100${qs}`).then(unwrap);
}
export function createHRPosition(d: Partial<ApiHRPosition>): Promise<ApiHRPosition> {
  return request('/hr/positions/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRPosition(id: number, d: Partial<ApiHRPosition>): Promise<ApiHRPosition> {
  return request(`/hr/positions/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRPosition(id: number): Promise<void> {
  return request(`/hr/positions/${id}/`, { method: 'DELETE' });
}

// Employees
export function fetchHREmployees(params: { department?: number; status?: string; search?: string } = {}): Promise<ApiHREmployee[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  return request<Paginated<ApiHREmployee>>(`/hr/employees/?${qs}`).then(unwrap);
}
export function fetchHREmployee(id: number): Promise<ApiHREmployee> {
  return request(`/hr/employees/${id}/`);
}
export function createHREmployee(data: FormData): Promise<ApiHREmployee> {
  return request('/hr/employees/', { method: 'POST', body: data });
}
export function updateHREmployee(id: number, data: FormData | Record<string, unknown>): Promise<ApiHREmployee> {
  const isForm = data instanceof FormData;
  return request(`/hr/employees/${id}/`, { method: 'PATCH', body: isForm ? data : JSON.stringify(data) });
}
export function deleteHREmployee(id: number): Promise<void> {
  return request(`/hr/employees/${id}/`, { method: 'DELETE' });
}
export function toggleHREmployeeStatus(id: number): Promise<ApiHREmployee> {
  return request(`/hr/employees/${id}/toggle-status/`, { method: 'POST' });
}

// Employee Documents
export function fetchHRDocuments(employeeId: number): Promise<ApiHRDocument[]> {
  return request<Paginated<ApiHRDocument>>(`/hr/employees/${employeeId}/documents/`).then(unwrap);
}
export function uploadHRDocument(employeeId: number, data: FormData): Promise<ApiHRDocument> {
  return request(`/hr/employees/${employeeId}/documents/`, { method: 'POST', body: data });
}
export function deleteHRDocument(id: number): Promise<void> {
  return request(`/hr/documents/${id}/`, { method: 'DELETE' });
}

// Fingerprint Devices
export function fetchHRDevices(): Promise<ApiHRDevice[]> {
  return request<Paginated<ApiHRDevice>>('/hr/devices/?page_size=100').then(unwrap);
}
export function createHRDevice(d: Partial<ApiHRDevice>): Promise<ApiHRDevice> {
  return request('/hr/devices/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRDevice(id: number, d: Partial<ApiHRDevice>): Promise<ApiHRDevice> {
  return request(`/hr/devices/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRDevice(id: number): Promise<void> {
  return request(`/hr/devices/${id}/`, { method: 'DELETE' });
}
export function syncHRDevice(id: number): Promise<ApiHRDevice> {
  return request(`/hr/devices/${id}/sync/`, { method: 'POST' });
}

// Attendance
export function fetchHRAttendance(params: { date?: string; employee?: number; department?: number; month?: string } = {}): Promise<ApiAttendanceRecord[]> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const query = qs.toString();
  return request<Paginated<ApiAttendanceRecord>>(`/hr/attendance/${query ? '?' + query : ''}`).then(unwrap);
}
export function createHRAttendance(d: Partial<ApiAttendanceRecord>): Promise<ApiAttendanceRecord> {
  return request('/hr/attendance/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRAttendance(id: number, d: Partial<ApiAttendanceRecord>): Promise<ApiAttendanceRecord> {
  return request(`/hr/attendance/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRAttendance(id: number): Promise<void> {
  return request(`/hr/attendance/${id}/`, { method: 'DELETE' });
}

// Shifts
export function fetchHRShifts(): Promise<ApiShift[]> {
  return request<Paginated<ApiShift>>('/hr/shifts/?page_size=100').then(unwrap);
}
export function createHRShift(d: Partial<ApiShift>): Promise<ApiShift> {
  return request('/hr/shifts/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRShift(id: number, d: Partial<ApiShift>): Promise<ApiShift> {
  return request(`/hr/shifts/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRShift(id: number): Promise<void> {
  return request(`/hr/shifts/${id}/`, { method: 'DELETE' });
}

/** Auto-record attendance for all employees on exempt-from-sign shifts (Boss Shift).
 *  Pass a date string (YYYY-MM-DD) or omit to use today. */
export function autoRecordExemptAttendance(date?: string): Promise<{
  date: string;
  created: number;
  skipped: number;
  details: Array<{ employee: string; employee_id: string; action: 'created' | 'skipped'; shift?: string; hours?: number; reason?: string }>;
  message?: string;
}> {
  return request('/hr/attendance/auto-record-exempt/', {
    method: 'POST',
    body: JSON.stringify(date ? { date } : {}),
  });
}

// Shift Assignments
export function fetchHRAssignments(params: { week_start?: string; week_end?: string; employee?: number; department?: number } = {}): Promise<ApiShiftAssignment[]> {
  const qs = new URLSearchParams({ page_size: '5000' });  // large enough for 90 days × all employees
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  return request<Paginated<ApiShiftAssignment>>(`/hr/assignments/?${qs}`).then(unwrap);
}
export function createHRAssignment(d: Partial<ApiShiftAssignment>): Promise<ApiShiftAssignment> {
  return request('/hr/assignments/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRAssignment(id: number, d: Partial<ApiShiftAssignment>): Promise<ApiShiftAssignment> {
  return request(`/hr/assignments/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRAssignment(id: number): Promise<void> {
  return request(`/hr/assignments/${id}/`, { method: 'DELETE' });
}
export function swapHRShifts(a1: number, a2: number): Promise<{ a1: ApiShiftAssignment; a2: ApiShiftAssignment }> {
  return request('/hr/assignments/swap/', { method: 'POST', body: JSON.stringify({ a1, a2 }) });
}

// Leave Types
export function fetchHRLeaveTypes(): Promise<ApiLeaveType[]> {
  return request<Paginated<ApiLeaveType>>('/hr/leave-types/?page_size=100').then(unwrap);
}
export function createHRLeaveType(d: Partial<ApiLeaveType>): Promise<ApiLeaveType> {
  return request('/hr/leave-types/', { method: 'POST', body: JSON.stringify(d) });
}
export function updateHRLeaveType(id: number, d: Partial<ApiLeaveType>): Promise<ApiLeaveType> {
  return request(`/hr/leave-types/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}
export function deleteHRLeaveType(id: number): Promise<void> {
  return request(`/hr/leave-types/${id}/`, { method: 'DELETE' });
}

// Leave Requests
export function fetchHRLeaves(params: { status?: string; employee?: number; department?: number } = {}): Promise<ApiLeaveRequest[]> {
  const qs = new URLSearchParams({ page_size: '200' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  return request<Paginated<ApiLeaveRequest>>(`/hr/leaves/?${qs}`).then(unwrap);
}
export function createHRLeave(d: Partial<ApiLeaveRequest>): Promise<ApiLeaveRequest> {
  return request('/hr/leaves/', { method: 'POST', body: JSON.stringify(d) });
}
export function reviewHRLeave(id: number, status: 'approved' | 'rejected', review_note: string): Promise<ApiLeaveRequest> {
  return request(`/hr/leaves/${id}/review/`, { method: 'POST', body: JSON.stringify({ status, review_note }) });
}
export function deleteHRLeave(id: number): Promise<void> {
  return request(`/hr/leaves/${id}/`, { method: 'DELETE' });
}
export function updateHRLeave(id: number, d: Partial<ApiLeaveRequest>): Promise<ApiLeaveRequest> {
  return request(`/hr/leaves/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}

// Leave Balances
export interface ApiLeaveBalance {
  id:             number;
  employee:       number;
  employee_name:  string;
  employee_id_no: string;
  department:     string;
  leave_type:     number;
  leave_type_name:string;
  days_allowed:   number;
  paid:           boolean;
  year:           number;
  allocated_days: string;
  used_days:      string;
  carry_over:     string;
  remaining_days: string;
  updated_at:     string;
}
export function fetchHRLeaveBalances(params: { employee?: number; year?: number; leave_type?: number } = {}): Promise<ApiLeaveBalance[]> {
  const qs = new URLSearchParams({ page_size: '500' });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  return request<Paginated<ApiLeaveBalance>>(`/hr/leave-balances/?${qs}`).then(unwrap);
}
export function updateHRLeaveBalance(id: number, data: Partial<ApiLeaveBalance>): Promise<ApiLeaveBalance> {
  return request(`/hr/leave-balances/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}
export function initHRLeaveBalances(year: number): Promise<{ created: number; year: number }> {
  return request('/hr/leave-balances/init/', { method: 'POST', body: JSON.stringify({ year }) });
}

/** Sync leave balance used_days with actual approved requests.
 *  Fixes mismatches from seeded/imported data that bypassed review flow. */
export function syncHRLeaveBalances(year?: number): Promise<{
  fixed: number; skipped: number; checked: number; year: number | null; message: string;
}> {
  return request('/hr/leave-balances/sync/', {
    method: 'POST',
    body: JSON.stringify(year ? { year } : {}),
  });
}

/** Run monthly leave accrual — adds leave_type.days_allowed/12 to each employee's allocated_days.
 *  Use reset=true to recalculate from January based on months elapsed. */
export function accrueMonthlyLeave(params: {
  month?: string;   // YYYY-MM, default current month
  reset?: boolean;  // recalculate from Jan
  year?: number;    // used with reset=true
}): Promise<{
  month: string; updated: number; skipped: number; reset: boolean;
  details: { employee: string; leave_type: string; old: number; added: number; new: number }[];
}> {
  return request('/hr/leave-balances/accrue-monthly/', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// Reports
export function fetchHRAttendanceSummary(month: string): Promise<ApiAttendanceSummary[]> {
  return request(`/hr/reports/attendance/?month=${month}`);
}


// ── Payroll API ────────────────────────────────────────────────────────────────

export interface ApiAllowanceType {
  id:          number;
  name:        string;
  type:        'housing' | 'transport' | 'meals' | 'phone' | 'clothing' | 'other';
  is_taxable:  boolean;
  description: string;
}

export interface ApiEmployeeAllowance {
  id:             number;
  employee:       number;
  allowance:      number;
  allowance_name: string;
  allowance_type: string;
  is_taxable:     boolean;
  amount:         string;
  effective_from: string;
  effective_to:   string | null;
}

export interface ApiPayslip {
  id:                    number;
  run:                   number;
  run_month:             string;
  employee:              number;
  employee_name:         string;
  employee_id_no:        string;
  department:            string;
  position:              string;
  basic_salary:          string;
  housing_allowance:     string;
  transport_allowance:   string;
  meals_allowance:       string;
  other_allowances:      string;
  overtime_pay:          string;
  gross_income:          string;
  pension_employee:      string;
  pension_employer:      string;
  income_tax:            string;
  attendance_deduction:  string;   // absent + half-day + late deductions
  other_deductions:      string;   // manual: loans / advances entered by HR
  taxable_income:        string;
  net_pay:               string;
  days_present:          number;
  days_absent:           number;
  days_late:             number;
  days_half:             number;
  is_expatriate:         boolean;
  overtime_hours:        string;
  working_days:          number;
  notes:                 string;
}

export interface ApiPayrollRun {
  id:                     number;
  month:                  string;
  status:                 'draft' | 'approved' | 'paid';
  processed_by:           number | null;
  processed_by_name:      string | null;
  processed_at:           string;
  notes:                  string;
  total_gross:            string;
  total_net:              string;
  total_tax:              string;
  total_pension_employee: string;
  total_pension_employer: string;
  employee_count?:        number;
  payslips?:              ApiPayslip[];
}

export interface ApiPayrollCalculation {
  basic_salary:        number;
  housing_allowance:   number;
  transport_allowance: number;
  meals_allowance:     number;
  other_allowances:    number;
  overtime_pay:        number;
  gross_income:        number;
  pension_employee:    number;
  pension_employer:    number;
  income_tax:          number;
  other_deductions:    number;
  taxable_income:      number;
  net_pay:             number;
  is_expatriate:       boolean;
  overtime_hours:      number;
  working_days:        number;
}

// Allowance types
export function fetchAllowanceTypes(): Promise<ApiAllowanceType[]> {
  return request<Paginated<ApiAllowanceType>>('/hr/allowance-types/?page_size=100').then(unwrap);
}
export function createAllowanceType(d: Partial<ApiAllowanceType>): Promise<ApiAllowanceType> {
  return request('/hr/allowance-types/', { method: 'POST', body: JSON.stringify(d) });
}
export function deleteAllowanceType(id: number): Promise<void> {
  return request(`/hr/allowance-types/${id}/`, { method: 'DELETE' });
}

// Employee allowances
export function fetchEmployeeAllowances(employeeId: number): Promise<ApiEmployeeAllowance[]> {
  return request<Paginated<ApiEmployeeAllowance>>(`/hr/employees/${employeeId}/allowances/`).then(unwrap);
}
export function createEmployeeAllowance(employeeId: number, d: {
  allowance: number; amount: number; effective_from: string; effective_to?: string;
}): Promise<ApiEmployeeAllowance> {
  return request(`/hr/employees/${employeeId}/allowances/`, { method: 'POST', body: JSON.stringify(d) });
}
export function deleteEmployeeAllowance(id: number): Promise<void> {
  return request(`/hr/allowances/${id}/`, { method: 'DELETE' });
}

// Payroll runs
export function fetchPayrollRuns(): Promise<ApiPayrollRun[]> {
  return request<Paginated<ApiPayrollRun>>('/hr/payroll/?page_size=24').then(unwrap);
}
export function createPayrollRun(d: { month: string; notes?: string }): Promise<ApiPayrollRun> {
  return request('/hr/payroll/', { method: 'POST', body: JSON.stringify(d) });
}
export function fetchPayrollRun(id: number): Promise<ApiPayrollRun> {
  return request(`/hr/payroll/${id}/`);
}
export function processPayrollRun(id: number, overrides: Record<string, unknown>): Promise<ApiPayrollRun> {
  return request(`/hr/payroll/${id}/process/`, { method: 'POST', body: JSON.stringify({ overrides }) });
}

/** Process by month — used when the run ID may be stale after a seed reset. */
export function processPayrollRunByMonth(month: string, overrides: Record<string, unknown>): Promise<ApiPayrollRun> {
  return request(`/hr/payroll/${month}/process/`, { method: 'POST', body: JSON.stringify({ overrides }) });
}
export function approvePayrollRun(id: number): Promise<ApiPayrollRun> {
  return request(`/hr/payroll/${id}/approve/`, { method: 'POST' });
}
export function deletePayrollRun(id: number): Promise<void> {
  return request(`/hr/payroll/${id}/`, { method: 'DELETE' });
}
export function updatePayslip(id: number, d: Partial<ApiPayslip>): Promise<ApiPayslip> {
  return request(`/hr/payroll/payslip/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}

// Payroll calculator (no save)
export function calculatePayroll(d: {
  employee_id: number; month: string;
  basic_salary: number; housing?: number; transport?: number; meals?: number;
  other_allowances?: number; overtime_pay?: number; overtime_hours?: number;
  other_deductions?: number; working_days?: number; is_expatriate?: boolean;
}): Promise<ApiPayrollCalculation> {
  return request('/hr/payroll/calculate/', { method: 'POST', body: JSON.stringify(d) });
}

// ── Payroll Config & Attendance Summary ───────────────────────────────────────

export interface ApiPayrollConfig {
  id:                      number;
  standard_working_days:   number;
  daily_rate_basis:        'basic' | 'gross';
  absent_deduction_mode:   'full_day' | 'half_day' | 'none';
  late_deduction_enabled:  boolean;
  late_minutes_threshold:  number;
  late_deduction_percent:  string;
  overtime_rate_standard:  string;
  overtime_rate_night:     string;
  overtime_rate_weekend:   string;
  overtime_rate_holiday:   string;
  updated_at:              string;
}

export interface ApiAttendanceSummaryForPayroll {
  employee_id:     number;
  employee_name:   string;
  employee_id_no:  string;
  department:      string;
  basic_salary:    number;
  days_present:    number;
  days_absent:     number;
  days_late:       number;
  days_half:       number;
  late_minutes:    number;
  overtime_hours:  number;
  ot_15_hrs:       number;
  ot_175_hrs:      number;
  ot_2_hrs:        number;
  ot_25_hrs:       number;
  ot_pay_preview:  number;
  daily_rate:      number;
  hourly_rate:     number;
  attendance_pct:  number;
  std_days:        number;
}

export interface ApiPayrollFinalizeSummary {
  month:            string;
  status:           string;
  employee_count:   number;
  total_gross:      number;
  total_net:        number;
  total_tax:        number;
  total_pension_emp:number;
  total_pension_er: number;
  payslips: {
    name:        string;
    employee_id: string;
    department:  string;
    gross:       number;
    net_pay:     number;
    tax:         number;
    pension:     number;
  }[];
}

export function fetchPayrollConfig(): Promise<ApiPayrollConfig> {
  return request('/hr/payroll-config/');
}

export function updatePayrollConfig(d: Partial<ApiPayrollConfig>): Promise<ApiPayrollConfig> {
  return request('/hr/payroll-config/', { method: 'PATCH', body: JSON.stringify(d) });
}

export function fetchAttendanceSummaryForPayroll(month: string): Promise<ApiAttendanceSummaryForPayroll[]> {
  return request(`/hr/payroll/attendance-summary/?month=${month}`);
}

export function finalizePayrollRun(id: number): Promise<ApiPayrollFinalizeSummary> {
  return request(`/hr/payroll/${id}/finalize/`, { method: 'POST' });
}

/** Fetches the bank transfer CSV with auth and triggers a browser download. */
export async function downloadPayrollBankCSV(id: number, month: string): Promise<void> {
  const token = localStorage.getItem('abh_access_token') ?? '';
  const base  = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';
  const res   = await fetch(`${base}/hr/payroll/${id}/bank-export/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw { status: res.status, body: await res.text() };
  const blob = await res.blob();
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `bank_transfer_${month}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Fetches the comprehensive Excel payroll report with auth and triggers a browser download. */
export async function downloadPayrollExcel(id: number, month: string): Promise<void> {
  const token = localStorage.getItem('abh_access_token') ?? '';
  const base  = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';
  const res   = await fetch(`${base}/hr/payroll/${id}/excel-export/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw { status: res.status, body: await res.text() };
  const blob = await res.blob();
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `payroll_detailed_${month}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Keep old name for backward compat — now returns the URL for display purposes only
export function exportPayrollBankCSV(id: number): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';
  return `${base}/hr/payroll/${id}/bank-export/`;
}

// ── Public Holidays API ───────────────────────────────────────────────────────

export interface ApiPublicHoliday {
  id:         number;
  name:       string;
  date:       string;   // YYYY-MM-DD
  recurring:  boolean;
  is_active:  boolean;
  note:       string;
  created_at: string;
  updated_at: string;
}

/** List all holidays (active=true returns only active ones). */
export function fetchHRHolidays(params: { active?: boolean; year?: number } = {}): Promise<ApiPublicHoliday[]> {
  const qs = new URLSearchParams();
  if (params.active !== undefined) qs.set('active', params.active ? 'true' : 'false');
  if (params.year   !== undefined) qs.set('year',   String(params.year));
  return request<Paginated<ApiPublicHoliday>>(`/hr/holidays/?page_size=500${qs.toString() ? '&' + qs : ''}`).then(unwrap);
}

/** Create a single holiday. */
export function createHRHoliday(d: { name: string; date: string; recurring: boolean; note?: string }): Promise<ApiPublicHoliday> {
  return request('/hr/holidays/', { method: 'POST', body: JSON.stringify(d) });
}

/** Update a holiday. */
export function updateHRHoliday(id: number, d: Partial<ApiPublicHoliday>): Promise<ApiPublicHoliday> {
  return request(`/hr/holidays/${id}/`, { method: 'PATCH', body: JSON.stringify(d) });
}

/** Delete a single holiday. */
export function deleteHRHoliday(id: number): Promise<void> {
  return request(`/hr/holidays/${id}/`, { method: 'DELETE' });
}

/** Bulk-replace all holidays (sends the full list). */
export function bulkReplaceHRHolidays(
  holidays: { name: string; date: string; recurring: boolean; note?: string }[]
): Promise<ApiPublicHoliday[]> {
  return request('/hr/holidays/bulk/', { method: 'POST', body: JSON.stringify({ holidays }) });
}

// ── HR Configuration (singleton) ─────────────────────────────────────────────

export interface ApiHRConfiguration {
  id?:           number;
  weekend_days?: number[];
  [key: string]: unknown;
}

export function fetchHRConfiguration(): Promise<ApiHRConfiguration> {
  return request<ApiHRConfiguration>('/hr/configuration/');
}

export function updateHRConfiguration(data: Partial<ApiHRConfiguration>): Promise<ApiHRConfiguration> {
  return request<ApiHRConfiguration>('/hr/configuration/', {
    method: 'POST',
    body:   JSON.stringify(data),
  });
}


// ── Recruitment API ────────────────────────────────────────────────────────────
import type {
  RecruitmentDashboard, Requisition, Vacancy, Application,
  RejectionReason, ReferenceCheck, Assessment, PanelInterview,
  InterviewScorecard, Offer, ITOnboardingTicket,
} from '../types/recruitment';

const REC = '/recruitment';

// Dashboard
export const fetchRecruitmentDashboard = (): Promise<RecruitmentDashboard> =>
  request(`${REC}/dashboard/`);

// Requisitions
export const fetchRequisitions = (status?: string): Promise<Requisition[]> =>
  request(`${REC}/requisitions/${status ? `?status=${status}` : ''}`);
export const fetchRequisition = (id: number): Promise<Requisition> =>
  request(`${REC}/requisitions/${id}/`);
export const createRequisition = (data: Partial<Requisition>): Promise<Requisition> =>
  request(`${REC}/requisitions/`, { method: 'POST', body: JSON.stringify(data) });
export const approveRequisition = (id: number, action: 'approve' | 'reject', rejection_reason?: string) =>
  request(`${REC}/requisitions/${id}/approve/`, {
    method: 'POST', body: JSON.stringify({ action, rejection_reason }),
  });

// Vacancies
export const fetchVacancies = (status?: string): Promise<Vacancy[]> =>
  request(`${REC}/vacancies/${status ? `?status=${status}` : ''}`);
export const fetchVacancy = (id: number): Promise<Vacancy> =>
  request(`${REC}/vacancies/${id}/`);
export const createVacancy = (data: Partial<Vacancy>): Promise<Vacancy> =>
  request(`${REC}/vacancies/`, { method: 'POST', body: JSON.stringify(data) });
export const updateVacancy = (id: number, data: Partial<Vacancy>): Promise<Vacancy> =>
  request(`${REC}/vacancies/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
export const publishVacancy = (id: number, channels?: string[]): Promise<{ status: string }> =>
  request(`${REC}/vacancies/${id}/publish/`, {
    method: 'POST', body: JSON.stringify({ channels: channels ?? ['linkedin', 'indeed', 'careers'] }),
  });
export const reopenVacancy = (id: number) =>
  request(`${REC}/vacancies/${id}/reopen/`, { method: 'POST' });
export const fetchPublicVacancies = (): Promise<Vacancy[]> =>
  request(`${REC}/vacancies/public/`);

// Applications
export const fetchApplications = (params?: { stage?: string; vacancy?: number; overdue?: boolean }): Promise<Application[]> => {
  const q = new URLSearchParams();
  if (params?.stage)   q.set('stage', params.stage);
  if (params?.vacancy) q.set('vacancy', String(params.vacancy));
  if (params?.overdue) q.set('overdue', 'true');
  const qs = q.toString();
  return request(`${REC}/applications/${qs ? `?${qs}` : ''}`);
};
export const fetchApplication = (id: number): Promise<Application> =>
  request(`${REC}/applications/${id}/`);
export const shortlistApplication = (id: number): Promise<{ stage: string }> =>
  request(`${REC}/applications/${id}/shortlist/`, { method: 'POST' });
export const rejectApplication = (id: number, rejection_reason: string, rejection_note?: string) =>
  request(`${REC}/applications/${id}/reject/`, {
    method: 'POST', body: JSON.stringify({ rejection_reason, rejection_note }),
  });
export const selectFinalCandidate = (id: number): Promise<{ stage: string }> =>
  request(`${REC}/applications/${id}/select-final/`, { method: 'POST' });
export const convertToEmployee = (id: number, start_date: string) =>
  request(`${REC}/applications/${id}/convert/`, {
    method: 'POST', body: JSON.stringify({ start_date }),
  });
export const submitApplication = (form: FormData): Promise<Application> =>
  request(`${REC}/apply/`, { method: 'POST', body: form });

// Rejection reasons
export const fetchRejectionReasons = (): Promise<RejectionReason[]> =>
  request(`${REC}/rejection-reasons/`);
export const createRejectionReason = (label: string): Promise<RejectionReason> =>
  request(`${REC}/rejection-reasons/`, { method: 'POST', body: JSON.stringify({ label }) });

// Reference checks
export const fetchReferenceChecks = (applicationId: number): Promise<ReferenceCheck[]> =>
  request(`${REC}/applications/${applicationId}/references/`);
export const createReferenceCheck = (applicationId: number, data: Partial<ReferenceCheck>): Promise<ReferenceCheck> =>
  request(`${REC}/applications/${applicationId}/references/`, {
    method: 'POST', body: JSON.stringify(data),
  });

// Assessments
export const fetchAssessments = (applicationId: number): Promise<Assessment[]> =>
  request(`${REC}/applications/${applicationId}/assessments/`);
export const createAssessment = (applicationId: number, data: Partial<Assessment>): Promise<Assessment> =>
  request(`${REC}/applications/${applicationId}/assessments/`, {
    method: 'POST', body: JSON.stringify(data),
  });
export const completeAssessment = (id: number, result: 'passed' | 'failed', score?: number, notes?: string) =>
  request(`${REC}/assessments/${id}/complete/`, {
    method: 'POST', body: JSON.stringify({ result, score, notes }),
  });

// Interviews
export const fetchInterviews = (applicationId: number): Promise<PanelInterview[]> =>
  request(`${REC}/applications/${applicationId}/interviews/`);
export const createInterview = (applicationId: number, data: Partial<PanelInterview> & { panelists?: number[] }): Promise<PanelInterview> =>
  request(`${REC}/applications/${applicationId}/interviews/`, {
    method: 'POST', body: JSON.stringify(data),
  });
export const fetchConsolidatedScorecards = (applicationId: number) =>
  request(`${REC}/applications/${applicationId}/scorecards/`);
export const submitScorecard = (id: number, data: Partial<InterviewScorecard>) =>
  request(`${REC}/scorecards/${id}/submit/`, {
    method: 'POST', body: JSON.stringify(data),
  });

// Offers
export const fetchOffers = (status?: string): Promise<Offer[]> =>
  request(`${REC}/offers/${status ? `?status=${status}` : ''}`);
export const createOffer = (data: Partial<Offer>): Promise<Offer> =>
  request(`${REC}/offers/`, { method: 'POST', body: JSON.stringify(data) });
export const updateOffer = (id: number, data: Partial<Offer>): Promise<Offer> =>
  request(`${REC}/offers/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
export const sendOffer = (id: number) =>
  request(`${REC}/offers/${id}/send/`, { method: 'POST' });
export const triggerOfferExpiry = () =>
  request(`${REC}/offers/expire-check/`, { method: 'POST' });

// IT Tickets
export const fetchITTickets = (status?: string): Promise<ITOnboardingTicket[]> =>
  request(`${REC}/it-tickets/${status ? `?status=${status}` : ''}`);
export const updateITTicket = (id: number, data: Partial<ITOnboardingTicket>): Promise<ITOnboardingTicket> =>
  request(`${REC}/it-tickets/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });

// SLA check
export const runSLACheck = (): Promise<{ flagged: number }> =>
  request(`${REC}/sla-check/`, { method: 'POST' });

// Analytics
export const fetchRecruitmentAnalytics = (): Promise<{
  total_applications: number;
  conversion_rate: number;
  rejection_rate: number;
  overdue_count: number;
  by_stage: Record<string, number>;
  by_vacancy: Array<{ vacancy__job_title: string; count: number }>;
  by_department: Array<{ vacancy__department__name: string; count: number }>;
  stage_avg_days: Record<string, number>;
  vacancies: Array<Record<string, unknown>>;
}> => request(`${REC}/analytics/`);

// CSV Export — returns a download URL, call directly with fetch
export const getRecruitmentCSVUrl = (): string =>
  `${BASE_URL}${REC}/export/csv/`;


// ── Hotel Settings ─────────────────────────────────────────────────────────────

export interface ApiHotelSettings {
  // General
  hotel_name:    string;
  tagline:       string;
  description:   string;
  address:       string;
  city:          string;
  country:       string;
  postal_code:   string;
  website:       string;
  phone:         string;
  phone2:        string;
  email:         string;
  events_email:  string;
  // Logo / Favicon
  logo_url:         string;
  logo_image:       string | null;
  logo_image_url:   string | null;
  favicon_url:      string;
  favicon_image:    string | null;
  favicon_image_url: string | null;
  // Social
  facebook_url:  string;
  instagram_url: string;
  twitter_url:   string;
  linkedin_url:  string;
  tiktok_url?:   string;
  youtube_url:   string;
  // Finance
  currency:   string;
  tax_rate:   string;
  // Hours
  check_in_from:        string;
  check_in_to:          string;
  check_out_by:         string;
  late_checkout:        string;
  restaurant_breakfast: string;
  restaurant_lunch:     string;
  restaurant_dinner:    string;
  bar_hours:            string;
  pool_hours:           string;
  gym_hours:            string;
  spa_hours:            string;
  // Policies
  cancel_policy: string;
  min_stay:      number;
  // Access / WiFi
  wifi:      string;
  wifi_pass: string;
  // Security
  max_login_attempts: number;
  session_timeout:    number;
  two_factor_auth:    boolean;
  ip_whitelist:       string;
  // Branding
  primary_color:   string;
  secondary_color: string;
  custom_css:      string;
  // Integrations
  google_analytics_id: string;
  facebook_pixel_id:   string;
  google_maps_api_key: string;
  // Backup / Maintenance
  auto_backup_enabled: boolean;
  backup_frequency:    string;
  backup_retention:    number;
  maintenance_mode:    boolean;
  maintenance_message: string;
  // Notifications
  booking_email_notif:  boolean;
  check_in_email_notif: boolean;
  payment_email_notif:  boolean;
  booking_sms_notif:    boolean;
  check_in_sms_notif:   boolean;
  // Meta
  updated_at:      string;
  updated_by_name: string | null;
}

/** Fetch hotel-wide settings (admin only). */
export function fetchHotelSettings(): Promise<ApiHotelSettings> {
  return request<ApiHotelSettings>('/config/hotel-settings/');
}

/**
 * Save hotel-wide settings.
 * Accepts FormData (when logo/favicon files are included) or plain JSON.
 */
export function saveHotelSettings(data: FormData | Partial<ApiHotelSettings>): Promise<ApiHotelSettings> {
  const isFormData = data instanceof FormData;
  return request<ApiHotelSettings>('/config/hotel-settings/', {
    method: 'PATCH',
    body:   isFormData ? data : JSON.stringify(data),
  });
}


// ── Employee Export / Import ────────────────────────────────────────────────

export interface EmployeeImportPreviewRow {
  row:         number;
  employee_id: string;
  name:        string;
  email:       string;
  department:  string;
  position:    string;
  hire_date:   string;
  action:      'create' | 'update';
  errors:      string[];
}

export interface EmployeeImportResult {
  preview:      boolean;
  total_rows:   number;
  to_create:    number;
  to_update:    number;
  errors:       number;
  rows:         EmployeeImportPreviewRow[];
  // non-preview fields
  created?:     number;
  updated?:     number;
  failed?:      number;
  created_ids?: string[];
  updated_ids?: string[];
  failures?:    { employee_id: string; error: string }[];
}

/**
 * Download employee export file directly (triggers browser download).
 * format: 'excel' | 'csv' | 'json'
 */
export function downloadEmployeeExport(params: {
  format?: 'excel' | 'csv' | 'json';
  department?: number;
  status?: string;
  search?: string;
} = {}): void {
  const token = localStorage.getItem('abh_access_token');
  const BASE  = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
  const qs    = new URLSearchParams();
  if (params.format)     qs.set('format',     params.format);
  if (params.department) qs.set('department', String(params.department));
  if (params.status)     qs.set('status',     params.status);
  if (params.search)     qs.set('search',     params.search);

  // Use a hidden <a> with the auth token embedded via a fetch+blob approach
  const url = `${BASE}/hr/employees/export/?${qs}`;
  fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    .then(r => r.blob())
    .then(blob => {
      const ext = params.format === 'csv' ? 'csv' : params.format === 'json' ? 'json' : 'xlsx';
      const a   = document.createElement('a');
      a.href    = URL.createObjectURL(blob);
      a.download = `employees_${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
}

/** Upload a CSV/Excel file for employee import. preview=true → validate only, no DB writes. */
export function importEmployees(file: File, preview = true): Promise<EmployeeImportResult> {
  const fd = new FormData();
  fd.append('file',    file);
  fd.append('preview', preview ? 'true' : 'false');
  return request<EmployeeImportResult>('/hr/employees/import/', {
    method: 'POST',
    body:   fd,
  });
}

/** Download a blank CSV template with all required/optional column headers. */
export function downloadEmployeeTemplate(): void {
  const headers = [
    'employee_id','full_name','first_name','middle_name','last_name',
    'email','personal_email','phone','alt_phone','gender','date_of_birth',
    'nationality','national_id','marital_status','religion','blood_type',
    'address','sub_city_zone','emergency_contact_name','emergency_contact_phone',
    'department','position','employment_type','contract_type','status','hire_date',
    'probation_end','confirmation_date','work_location','cost_centre',
    'basic_salary','transport_allowance','housing_allowance','salary_currency',
    'payment_method','bank_code','bank_account','bank_branch',
    'tax_id_tin','pension_number','fingerprint_id','rfid_card','telegram_chat_id',
  ];
  const exampleRow = [
    'EMP-100','John Doe','John','','Doe',
    'john@hotel.com','','+251900000000','','male','1990-01-15',
    'Ethiopian','12345678','single','orthodox','O+',
    'Addis Ababa, Bole','','Emergency Person','0911000000',
    'Front Office','Receptionist','full_time','permanent','active','2024-01-01',
    '','','','',
    '15000','2000','3000','ETB',
    'bank_transfer','CBE','100100100','Bole Branch',
    '','','','','',
  ];
  const csv = [headers.join(','), exampleRow.join(',')].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'employee_import_template.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}


// ── HR Loans & Guarantors API ─────────────────────────────────────────────────

export type LoanStatus = 'pending' | 'approved' | 'active' | 'settled' | 'rejected' | 'cancelled';
export type LoanPaymentMethod = 'cash' | 'bank_transfer' | 'salary_deduction';

export interface ApiLoanGuarantor {
  id:                      number;
  loan:                    number;
  guarantor_name:          string;
  national_id_passport:    string;
  id_copy:                 string | null;
  id_copy_url:             string | null;
  home_address:            string;
  workplace_job_title:     string;
  monthly_income:          string | null;
  phone:                   string;
  email:                   string;
  relationship_to_employee:string;
  secondary_guarantor_name:string;
  secondary_phone:         string;
  secondary_national_id:   string;
  secondary_address:       string;
  notes:                   string;
  created_at:              string;
  updated_at:              string;
}

export interface ApiLoanRepayment {
  id:           number;
  loan:         number;
  amount:       string;
  payment_date: string;
  method:       LoanPaymentMethod;
  note:         string;
  payslip:      number | null;
  created_at:   string;
}

export interface ApiEmployeeLoan {
  id:                    number;
  employee:              number;
  employee_name:         string;
  employee_id_no:        string;
  department:            string;
  loan_type:             string;
  loan_amount:           string;
  interest_rate:         string;
  total_repaid:          string;
  remaining_balance:     string;
  start_date:            string;
  expected_end_date:     string | null;
  installment_amount:    string;
  installments_total:    number;
  installments_paid:     number;
  payment_method:        LoanPaymentMethod;
  purpose:               string;
  status:                LoanStatus;
  approval_manager:      number | null;
  approval_manager_name: string | null;
  approved_at:           string | null;
  rejection_reason:      string;
  loan_agreement:        string | null;
  loan_agreement_url:    string | null;
  notes:                 string;
  created_at:            string;
  updated_at:            string;
  guarantors:            ApiLoanGuarantor[];
  repayments:            ApiLoanRepayment[];
}

export interface ApiLoanSummary {
  total_loans:       number;
  total_disbursed:   number;
  total_repaid:      number;
  total_outstanding: number;
  by_status:         Record<string, number>;
}

/** List all employee loans (filterable). */
export async function fetchLoans(params: {
  employee?:   number;
  status?:     string;
  department?: number;
  search?:     string;
} = {}): Promise<ApiEmployeeLoan[]> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) qs.set(k, String(v)); });
  const data = await request<Paginated<ApiEmployeeLoan>>(`/hr/loans/?${qs}`);
  return unwrap(data);
}

/** Get a single loan with full detail (guarantors + repayments). */
export function fetchLoan(id: number): Promise<ApiEmployeeLoan> {
  return request<ApiEmployeeLoan>(`/hr/loans/${id}/`);
}

/** Create a new loan application. */
export function createLoan(data: FormData | Record<string, unknown>): Promise<ApiEmployeeLoan> {
  const isForm = data instanceof FormData;
  return request<ApiEmployeeLoan>('/hr/loans/', {
    method: 'POST',
    body:   isForm ? data : JSON.stringify(data),
  });
}

/** Update a loan (partial). */
export function updateLoan(id: number, data: FormData | Record<string, unknown>): Promise<ApiEmployeeLoan> {
  const isForm = data instanceof FormData;
  return request<ApiEmployeeLoan>(`/hr/loans/${id}/`, {
    method: 'PATCH',
    body:   isForm ? data : JSON.stringify(data),
  });
}

/** Delete a loan. */
export function deleteLoan(id: number): Promise<void> {
  return request(`/hr/loans/${id}/`, { method: 'DELETE' });
}

/** Approve a loan. */
export function approveLoan(id: number, payload: { approval_manager?: number; notes?: string }): Promise<ApiEmployeeLoan> {
  return request<ApiEmployeeLoan>(`/hr/loans/${id}/approve/`, {
    method: 'POST',
    body:   JSON.stringify(payload),
  });
}

/** Reject a loan. */
export function rejectLoan(id: number, rejection_reason: string): Promise<ApiEmployeeLoan> {
  return request<ApiEmployeeLoan>(`/hr/loans/${id}/reject/`, {
    method: 'POST',
    body:   JSON.stringify({ rejection_reason }),
  });
}

/** Mark loan as settled. */
export function settleLoan(id: number): Promise<ApiEmployeeLoan> {
  return request<ApiEmployeeLoan>(`/hr/loans/${id}/settle/`, { method: 'POST' });
}

/** Fetch loan summary stats. */
export function fetchLoanSummary(): Promise<ApiLoanSummary> {
  return request<ApiLoanSummary>('/hr/loans/summary/');
}

// ── Repayments ────────────────────────────────────────────────────────────────

/** List repayments for a loan. */
export async function fetchLoanRepayments(loanId: number): Promise<ApiLoanRepayment[]> {
  const data = await request<Paginated<ApiLoanRepayment>>(`/hr/loans/${loanId}/repayments/`);
  return unwrap(data);
}

/** Record a new repayment. */
export function createLoanRepayment(loanId: number, data: {
  amount:       string | number;
  payment_date: string;
  method:       LoanPaymentMethod;
  note?:        string;
}): Promise<ApiLoanRepayment> {
  return request<ApiLoanRepayment>(`/hr/loans/${loanId}/repayments/`, {
    method: 'POST',
    body:   JSON.stringify(data),
  });
}

/** Delete a repayment. */
export function deleteLoanRepayment(id: number): Promise<void> {
  return request(`/hr/repayments/${id}/`, { method: 'DELETE' });
}

// ── Guarantors ────────────────────────────────────────────────────────────────

/** List guarantors for a loan. */
export async function fetchLoanGuarantors(loanId: number): Promise<ApiLoanGuarantor[]> {
  const data = await request<Paginated<ApiLoanGuarantor>>(`/hr/loans/${loanId}/guarantors/`);
  return unwrap(data);
}

/** Add a guarantor to a loan. */
export function createLoanGuarantor(loanId: number, data: FormData | Record<string, unknown>): Promise<ApiLoanGuarantor> {
  const isForm = data instanceof FormData;
  return request<ApiLoanGuarantor>(`/hr/loans/${loanId}/guarantors/`, {
    method: 'POST',
    body:   isForm ? data : JSON.stringify(data),
  });
}

/** Update a guarantor. */
export function updateLoanGuarantor(id: number, data: FormData | Record<string, unknown>): Promise<ApiLoanGuarantor> {
  const isForm = data instanceof FormData;
  return request<ApiLoanGuarantor>(`/hr/guarantors/${id}/`, {
    method: 'PATCH',
    body:   isForm ? data : JSON.stringify(data),
  });
}

/** Delete a guarantor. */
export function deleteLoanGuarantor(id: number): Promise<void> {
  return request(`/hr/guarantors/${id}/`, { method: 'DELETE' });
}




// ── Press & Awards API ────────────────────────────────────────────────────────

export interface ApiPressAward {
  id:        number;
  item_type: 'award' | 'press';
  year:      string;
  title:     string;
  body:      string;
  quote:     string;
  icon:      string;
  color:     string;
  is_active: boolean;
  order:     number;
  created_at: string;
  updated_at: string;
}

/** Public: fetch active press & awards (no auth). */
export async function fetchPressAwards(): Promise<ApiPressAward[]> {
  const data = await request<ApiPressAward[] | { results: ApiPressAward[] }>('/config/press-awards/');
  return Array.isArray(data) ? data : (data?.results ?? []);
}

/** Admin: fetch all press & awards. */
export async function fetchAdminPressAwards(): Promise<ApiPressAward[]> {
  const data = await request<ApiPressAward[] | { results: ApiPressAward[] }>('/config/press-awards/');
  return Array.isArray(data) ? data : (data?.results ?? []);
}

/** Admin: create a press award entry. */
export function createPressAward(data: Partial<ApiPressAward>): Promise<ApiPressAward> {
  return request<ApiPressAward>('/config/press-awards/', {
    method: 'POST',
    body:   JSON.stringify(data),
  });
}

/** Admin: update a press award entry. */
export function updatePressAward(id: number, data: Partial<ApiPressAward>): Promise<ApiPressAward> {
  return request<ApiPressAward>(`/config/press-awards/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: delete a press award entry. */
export function deletePressAward(id: number): Promise<void> {
  return request(`/config/press-awards/${id}/`, { method: 'DELETE' });
}

// ── Gallery / Story Posts API ─────────────────────────────────────────────────

export interface ApiStoryPost {
  id:             number;
  image:          string | null;
  image_file_url: string | null;
  image_url:      string;
  caption:        string;
  hashtag:        string;
  link:           string;
  is_active:      boolean;
  order:          number;
  created_at:     string;
  updated_at:     string;
}

/** Fetch all gallery posts (admin — sees all, public sees active only). */
export async function fetchGalleryPosts(): Promise<ApiStoryPost[]> {
  const data = await request<ApiStoryPost[] | { results: ApiStoryPost[] }>('/config/story-posts/');
  return Array.isArray(data) ? data : (data?.results ?? []);
}

/** Create a gallery post (multipart with optional image file). */
export function createGalleryPost(data: FormData): Promise<ApiStoryPost> {
  return request<ApiStoryPost>('/config/story-posts/', { method: 'POST', body: data });
}

/** Update a gallery post (multipart with optional image file). */
export function updateGalleryPost(id: number, data: FormData): Promise<ApiStoryPost> {
  return request<ApiStoryPost>(`/config/story-posts/${id}/`, { method: 'PATCH', body: data });
}

/** Delete a gallery post. */
export function deleteGalleryPost(id: number): Promise<void> {
  return request(`/config/story-posts/${id}/`, { method: 'DELETE' });
}

// ── Folio Charges ─────────────────────────────────────────────────────────────

export interface ApiFolioCharge {
  id:            number;
  booking:       number;
  category:      string;
  description:   string;
  amount:        string;   // decimal string from DRF
  charged_at:    string;
  added_by:      number | null;
  added_by_name: string;
  notes:         string;
}

export interface ApiFolioSummary {
  booking_id:    number;
  room_charges:  string;
  folio_charges: string;
  grand_total:   string;
  charges:       ApiFolioCharge[];
}

/** List all folio charges for a booking (returns full summary). */
export function fetchFolioCharges(bookingId: number): Promise<ApiFolioSummary> {
  return request<ApiFolioSummary>(`/bookings/${bookingId}/folio/`);
}

/** Add a new folio charge to a booking. */
export function addFolioCharge(bookingId: number, data: {
  category:    string;
  description: string;
  amount:      number;
  notes?:      string;
}): Promise<ApiFolioCharge> {
  return request<ApiFolioCharge>(`/bookings/${bookingId}/folio/`, {
    method: 'POST',
    body:   JSON.stringify({ ...data, booking_id: bookingId }),
  });
}

/** Edit an existing folio charge. */
export function updateFolioCharge(chargeId: number, data: {
  category?:    string;
  description?: string;
  amount?:      number;
  notes?:       string;
}): Promise<ApiFolioCharge> {
  return request<ApiFolioCharge>(`/bookings/folio/${chargeId}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Delete a folio charge. */
export function deleteFolioCharge(chargeId: number): Promise<void> {
  return request(`/bookings/folio/${chargeId}/`, { method: 'DELETE' });
}


// ── Physical Room Units ───────────────────────────────────────────────────────

export interface PhysicalRoom {
  id:           number;
  room_type:    number;
  room_type_name: string;
  room_number:  string;
  floor:        number | null;
  notes:        string;
  status:       'available' | 'maintenance' | 'out_of_service';
  is_occupied:  boolean;
  current_guest: {
    booking_id:        number;
    guest_name:        string;
    confirmation_code: string;
    check_in:          string;
    check_out:         string;
  } | null;
  created_at:  string;
  updated_at:  string;
}

/** Admin: list physical room units, optionally filtered by room type. */
export async function fetchPhysicalUnits(roomTypeId?: number): Promise<PhysicalRoom[]> {
  const qs = roomTypeId ? `?room_type_id=${roomTypeId}` : '';
  const data = await request<Paginated<PhysicalRoom>>(`/rooms/admin/units/${qs}`);
  return unwrap(data);
}

/** Admin: create a new physical room unit. */
export function createPhysicalUnit(data: {
  room_type:   number;
  room_number: string;
  floor?:      number | null;
  notes?:      string;
  status?:     PhysicalRoom['status'];
}): Promise<PhysicalRoom> {
  return request<PhysicalRoom>('/rooms/admin/units/', {
    method: 'POST',
    body:   JSON.stringify(data),
  });
}

/** Admin: update a physical room unit (partial). */
export function updatePhysicalUnit(id: number, data: {
  room_number?: string;
  floor?:       number | null;
  notes?:       string;
  status?:      PhysicalRoom['status'];
}): Promise<PhysicalRoom> {
  return request<PhysicalRoom>(`/rooms/admin/units/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Admin: delete a physical room unit. */
export function deletePhysicalUnit(id: number): Promise<void> {
  return request(`/rooms/admin/units/${id}/`, { method: 'DELETE' });
}

/** Admin: list units free for a given room type and stay period. */
export async function fetchAvailableUnits(
  roomTypeId: number,
  checkIn:    string,
  checkOut:   string,
): Promise<PhysicalRoom[]> {
  const qs = `?room_type_id=${roomTypeId}&check_in=${checkIn}&check_out=${checkOut}`;
  const data = await request<Paginated<PhysicalRoom>>(`/rooms/admin/units/available/${qs}`);
  return unwrap(data);
}

/** Admin: assign (or auto-assign) a physical unit to a booking. */
export function assignUnitToBooking(bookingId: number, unitId?: number): Promise<ApiBooking> {
  return request<ApiBooking>(`/bookings/admin/${bookingId}/assign-unit/`, {
    method: 'POST',
    body:   JSON.stringify(unitId !== undefined ? { unit_id: unitId } : {}),
  });
}


// ── HR Document Manager ────────────────────────────────────────────────────────

export interface ApiDocument {
  id:               number;
  employee_id:      number;
  employee_name:    string;
  employee_number:  string;
  department:       string;
  doc_type:         string;
  name:             string;
  file_url:         string;
  uploaded_at:      string;
  file_size:        number | null;
  file_extension:   string;
  description:      string;
  tags:             string[];
  is_shared:        boolean;
  folder_id:        number | null;
  folder_name:      string | null;
  folder_path:      string | null;
  shared_with:      number[];
  uploaded_by_name: string | null;
}

export interface ApiDocumentFolder {
  id:          number;
  name:        string;
  parent_id:   number | null;
  color:       string;
  path:        string;
  created_at:  string;
  doc_count:   number;
  children?:   ApiDocumentFolder[];
}

export interface DocumentQueryParams {
  search?:     string;
  doc_type?:   string;
  department?: string;
  employee?:   number;
  folder?:     string | number;
  tags?:       string;
}

/** List all documents (with optional filters). */
export function fetchDocuments(params: DocumentQueryParams = {}): Promise<ApiDocument[]> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)); });
  const q = qs.toString();
  return request<ApiDocument[]>(`/hr/documents/all/${q ? '?' + q : ''}`);
}

/** Upload a new document (multipart). */
export function uploadDocument(data: FormData): Promise<ApiDocument> {
  return request<ApiDocument>('/hr/documents/all/', { method: 'POST', body: data });
}

/** Rename / retag / move / share a document. */
export function patchDocument(id: number, data: Record<string, unknown>): Promise<ApiDocument> {
  return request<ApiDocument>(`/hr/documents/${id}/`, {
    method: 'PATCH',
    body:   JSON.stringify(data),
  });
}

/** Delete a single document. */
export function deleteDocument(id: number): Promise<void> {
  return request<void>(`/hr/documents/${id}/`, { method: 'DELETE' });
}

/** Bulk-delete documents. */
export function bulkDeleteDocuments(ids: number[]): Promise<{ deleted: number }> {
  return request<{ deleted: number }>('/hr/documents/bulk-delete/', {
    method: 'POST',
    body:   JSON.stringify({ ids }),
  });
}

/** Duplicate a document. */
export function copyDocument(id: number): Promise<ApiDocument> {
  return request<ApiDocument>(`/hr/documents/${id}/copy/`, { method: 'POST', body: JSON.stringify({}) });
}

/** Move document to a folder (or root if folder_id is null). */
export function moveDocument(id: number, folder_id: number | null): Promise<ApiDocument> {
  return request<ApiDocument>(`/hr/documents/${id}/move/`, {
    method: 'POST',
    body:   JSON.stringify({ folder_id }),
  });
}

/** Update sharing for a document. */
export function shareDocument(id: number, employee_ids: number[], is_shared: boolean): Promise<ApiDocument> {
  return request<ApiDocument>(`/hr/documents/${id}/share/`, {
    method: 'POST',
    body:   JSON.stringify({ employee_ids, is_shared }),
  });
}

/** List folders (top-level or under a parent). */
export function fetchFolders(parent?: string | number): Promise<ApiDocumentFolder[]> {
  const qs = parent !== undefined ? `?parent=${parent}` : '';
  return request<ApiDocumentFolder[]>(`/hr/document-folders/${qs}`);
}

/** Create a folder. */
export function createFolder(data: { name: string; parent_id?: number | null; color?: string }): Promise<ApiDocumentFolder> {
  return request<ApiDocumentFolder>('/hr/document-folders/', { method: 'POST', body: JSON.stringify(data) });
}

/** Rename / recolor a folder. */
export function patchFolder(id: number, data: { name?: string; color?: string; parent_id?: number | null }): Promise<ApiDocumentFolder> {
  return request<ApiDocumentFolder>(`/hr/document-folders/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
}

/** Delete a folder (documents are moved to root). */
export function deleteFolder(id: number): Promise<void> {
  return request<void>(`/hr/document-folders/${id}/`, { method: 'DELETE' });
}

// ── Stripe International Payments ────────────────────────────────────────────

export interface StripeCheckoutResponse {
  checkout_url: string;
  session_id: string;
}

export interface StripeVerifyResponse {
  paid: boolean;
  payment_status: string;
  booking: ApiBooking;
}

export function createStripeCheckoutSession(payload: {
  booking_id: number | string;
  confirmation_code: string;
  return_origin?: string;
}): Promise<StripeCheckoutResponse> {
  return request<StripeCheckoutResponse>('/bookings/stripe/create-checkout-session/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function verifyStripeSession(payload: {
  session_id: string;
  confirmation_code?: string;
}): Promise<StripeVerifyResponse> {
  return request<StripeVerifyResponse>('/bookings/stripe/verify-session/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
