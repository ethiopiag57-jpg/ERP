/**
 * Route guards — redirect unauthenticated users before rendering protected pages.
 *
 * Role access matrix (source of truth for frontend page access):
 *   admin              → full access to all /admin/* routes (config/system pages only in sidebar)
 *   front_office_manager / manager → dashboard, front-office, bookings, guests, rooms, analytics, reports
 *   receptionist       → front-office, bookings, guests only
 *   restaurant_manager → restaurant pages only
 *   hr_manager         → full HR module
 *   hr_officer         → HR operations (employees, attendance, leaves, shifts)
 *   staff              → DB-driven — default is My Leave + My Profile; admin can grant more
 *   guest              → /guest portal ONLY — NO access to /admin/* at all
 *
 * LIVE permissions (non-admin roles): sidebar and page access are driven by
 * the role's DB permission set fetched from /api/v1/auth/role-permissions/public/
 * Admin can change any role's permissions from the Role Permissions page and
 * the sidebar updates immediately via refreshRolePermissions().
 */
import { Navigate, useLocation } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import type { ReactNode } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────
export type StaffRole =
  | 'admin'
  | 'receptionist'
  | 'staff'
  | 'hr_manager'
  | 'hr_officer'
  | 'manager'
  | 'front_office_manager'
  | 'restaurant_manager';

// ── All employee roles (non-guest) ────────────────────────────────────────────
const ALL_EMPLOYEES: StaffRole[] = [
  'admin', 'hr_manager', 'hr_officer',
  'front_office_manager', 'manager',
  'receptionist', 'restaurant_manager', 'staff',
];

/** Static page permission matrix — controls which roles see which pages */
export const ROLE_PERMISSIONS: Record<string, StaffRole[]> = {

  // ── Dashboard ───────────────────────────────────────────────────────────────
  'dashboard':             ['admin', 'hr_manager', 'front_office_manager', 'manager'],

  // ── Front Office ────────────────────────────────────────────────────────────
  'front-office':          ['admin', 'front_office_manager', 'manager', 'receptionist'],
  'live-support':          ['admin', 'front_office_manager', 'manager', 'receptionist'],
  'bookings':              ['admin', 'front_office_manager', 'manager', 'receptionist'],
  'guests':                ['admin', 'front_office_manager', 'manager', 'receptionist'],
  'rooms':                 ['admin', 'front_office_manager', 'manager', 'receptionist'],
  'packages':              ['admin', 'front_office_manager', 'manager'],
  'press-awards':          ['admin', 'front_office_manager', 'manager'],
  'gallery':               ['admin', 'front_office_manager', 'manager'],
  'analytics':             ['admin', 'front_office_manager', 'manager'],
  'reports':               ['admin', 'front_office_manager', 'manager'],
  'billing':               ['admin', 'front_office_manager', 'manager', 'receptionist'],

  // ── Admin-only system / config pages ────────────────────────────────────────
  'accounts':              ['admin'],
  'role-permissions':      ['admin'],
  'settings':              ['admin'],
  'hr-config':             ['admin'],
  'restaurant-config':     ['admin'],
  'frontoffice-config':    ['admin'],
  'fingerprint-config':    ['admin'],
  'messaging-config':      ['admin'],
  'system-monitor':        ['admin'],
  'analytics-dashboard':   ['admin'],
  'data-export':           ['admin'],
  'data-import':           ['admin'],
  'bulk-operations':       ['admin'],
  'notifications':         ['admin'],
  'audit-log':             ['admin'],
  'backup-restore':        ['admin'],
  'staff':                 ['admin'],
  'employee-attributes':   ['admin'],
  'deployment-confirm':    ['admin'],

  // ── Restaurant section (all 21 pages) ────────────────────────────────────────
  'restaurant-dashboard':  ['admin', 'restaurant_manager', 'manager'],
  'restaurant-outlets':    ['admin', 'restaurant_manager', 'manager'],
  'restaurant-menu':       ['admin', 'restaurant_manager', 'manager'],
  'restaurant-menus':      ['admin', 'restaurant_manager', 'manager'],
  'restaurant-variants':   ['admin', 'restaurant_manager', 'manager'],
  'restaurant-modifiers':  ['admin', 'restaurant_manager', 'manager'],
  'restaurant-combos':     ['admin', 'restaurant_manager', 'manager'],
  'restaurant-pricing':    ['admin', 'restaurant_manager', 'manager'],
  'restaurant-promotions': ['admin', 'restaurant_manager', 'manager'],
  'restaurant-scheduling': ['admin', 'restaurant_manager', 'manager'],
  'restaurant-tables':     ['admin', 'restaurant_manager', 'manager'],
  'restaurant-floor':      ['admin', 'restaurant_manager', 'manager'],
  'restaurant-reservations':['admin', 'restaurant_manager', 'manager'],
  'restaurant-orders':     ['admin', 'restaurant_manager', 'manager'],
  'restaurant-tracking':   ['admin', 'restaurant_manager', 'manager'],
  'restaurant-room-service':['admin', 'restaurant_manager', 'manager'],
  'restaurant-kds':        ['admin', 'restaurant_manager', 'manager'],
  'restaurant-stations':   ['admin', 'restaurant_manager', 'manager'],
  'restaurant-qrcodes':    ['admin', 'restaurant_manager', 'manager'],
  'restaurant-reports':    ['admin', 'restaurant_manager', 'manager'],
  'restaurant-settings':   ['admin', 'restaurant_manager', 'manager'],

  // ── HR section ───────────────────────────────────────────────────────────────
  'hr-dashboard':          ['admin', 'hr_manager', 'hr_officer'],
  'hr-employees':          ['admin', 'hr_manager', 'hr_officer'],
  'hr-attendance':         ['admin', 'hr_manager', 'hr_officer'],
  'hr-monitor':            ['admin', 'hr_manager', 'hr_officer'],
  'hr-devices':            ['admin', 'hr_manager'],
  'hr-leaves':             ['admin', 'hr_manager', 'hr_officer'],
  'hr-reports':            ['admin', 'hr_manager', 'hr_officer'],
  'hr-shifts':             ['admin', 'hr_manager', 'hr_officer'],
  'hr-payroll':            ['admin', 'hr_manager'],
  'hr-calendar':           ['admin', 'hr_manager', 'hr_officer', 'manager', 'front_office_manager', 'staff', 'receptionist'],
  'hr-training':           ['admin', 'hr_manager'],
  'hr-onboarding':         ['admin', 'hr_manager'],
  'hr-analytics':          ['admin', 'hr_manager'],
  'hr-documents':          ['admin', 'hr_manager', 'hr_officer'],
  'hr-access':             ['admin'],
  'hr-recruitment':        ['admin', 'hr_manager', 'hr_officer'],
  'hr-id-cards':           ['admin', 'hr_manager', 'hr_officer'],
  'hr-loans':              ['admin', 'hr_manager'],

  // ── Employee self-service ────────────────────────────────────────────────────
  // Static fallback: all employees. At runtime RequireRole also checks
  // hr.leave.self_service / hr.profile.self_service from the live DB.
  'my-leave':              ALL_EMPLOYEES,
  'my-profile':            ALL_EMPLOYEES,
  'hr-profile':            ALL_EMPLOYEES,
};

/** Where each role lands immediately after login */
export const ROLE_HOME: Record<StaffRole, string> = {
  admin:                   '/admin',
  front_office_manager:    '/admin',
  manager:                 '/admin',
  receptionist:            '/admin/front-office',
  restaurant_manager:      '/admin/restaurant-dashboard',
  hr_manager:              '/admin/hr',
  hr_officer:              '/admin/hr',
  staff:                   '/admin/my-leave',
};

/**
 * Static canAccess — checks the hardcoded ROLE_PERMISSIONS matrix.
 * Used by AdminDashboard to build the sidebar nav list.
 */
export function canAccess(role: string, page: string): boolean {
  const allowed = ROLE_PERMISSIONS[page];
  if (!allowed) return role === 'admin';
  return allowed.includes(role as StaffRole);
}

/**
 * DB permission key → page keys it unlocks.
 * Mirrors DB_PERM_TO_PAGES in AdminDashboard exactly.
 */
export const DB_PERM_TO_PAGES: Record<string, string[]> = {
  'bookings.view':               ['bookings', 'front-office', 'live-support', 'billing'],
  'rooms.view':                  ['rooms'],
  'packages.view':               ['packages'],
  'packages.manage':             ['packages'],
  'press_awards.view':           ['press-awards'],
  'press_awards.manage':         ['press-awards', 'gallery'],
  'gallery.view':                ['gallery'],
  'gallery.manage':              ['gallery'],
  'guests.view':                 ['guests'],
  'analytics.view':              ['analytics'],
  'reports.view':                ['reports'],
  'hr.view':                     ['hr-dashboard'],
  'hr.employees.view':           ['hr-employees', 'hr-id-cards'],
  'hr.attendance.view':          ['hr-attendance'],
  'hr.attendance.manage':        ['hr-monitor'],
  'hr.devices.view':             ['hr-devices'],
  'hr.devices.manage':           ['hr-devices'],
  'hr.leaves.view':              ['hr-leaves'],
  'hr.shifts.view':              ['hr-shifts'],
  'hr.payroll.view':             ['hr-payroll'],
  'hr.calendar.view':            ['hr-calendar'],
  'hr.training.view':            ['hr-training'],
  'hr.onboarding.view':          ['hr-onboarding'],
  'hr.analytics.view':           ['hr-analytics'],
  'hr.documents.view':           ['hr-documents'],
  'hr.access.manage':            ['hr-access'],
  'hr.recruitment.view':         ['hr-recruitment'],
  'hr.recruitment.requisition':  ['hr-recruitment'],
  'hr.recruitment.vacancy':      ['hr-recruitment'],
  'hr.recruitment.screen':       ['hr-recruitment'],
  'hr.recruitment.assess':       ['hr-recruitment'],
  'hr.recruitment.offer':        ['hr-recruitment'],
  'hr.recruitment.convert':      ['hr-recruitment'],
  'hr.id_cards.view':            ['hr-id-cards'],
  'hr.loans.view':               ['hr-loans'],
  'restaurant.view':             ['restaurant-dashboard', 'restaurant-orders', 'restaurant-reports', 'restaurant-tracking'],
  'restaurant.menu.view':        ['restaurant-menu', 'restaurant-menus', 'restaurant-variants', 
                                  'restaurant-modifiers', 'restaurant-combos', 'restaurant-pricing', 
                                  'restaurant-promotions', 'restaurant-scheduling'],
  'restaurant.tables.view':      ['restaurant-tables', 'restaurant-floor', 'restaurant-reservations', 'restaurant-qrcodes'],
  'restaurant.orders.manage':    ['restaurant-orders', 'restaurant-tracking', 'restaurant-room-service', 
                                  'restaurant-kds', 'restaurant-stations', 'restaurant-settings'],
  'restaurant.outlets.manage':   ['restaurant-outlets'],
  'admin.accounts':              ['accounts', 'staff'],
  'admin.roles':                 ['role-permissions'],
  'admin.settings':              ['settings', 'hr-config', 'restaurant-config', 'frontoffice-config',
                                  'fingerprint-config', 'messaging-config', 'system-monitor',
                                  'analytics-dashboard', 'data-export', 'data-import',
                                  'bulk-operations', 'notifications', 'audit-log',
                                  'backup-restore', 'employee-attributes', 'deployment-confirm'],
  'hr.leave.self_service':       ['my-leave'],
  'hr.profile.self_service':     ['my-profile', 'hr-profile'],
};

/**
 * Live canAccess — driven by backend DB permissions for non-admin roles.
 * Used by RequireRole to gate page access at render time.
 *
 * Strategy:
 * - admin: always use static matrix (never restrict config pages for admin).
 * - DB not loaded yet: fall back to static matrix (no flash of "Access Restricted").
 * - Role not in DB: fall back to static matrix.
 * - Otherwise: derive allowed pages from DB permission keys.
 */
function canAccessLive(
  role: string,
  page: string,
  dbPerms: Record<string, string[]>,
  rolePermsLoaded: boolean,
): boolean {
  // Admin always has full static access
  if (role === 'admin') return canAccess(role, page);

  // Permissions not loaded yet → trust static matrix
  if (!rolePermsLoaded) return canAccess(role, page);

  // Role has no DB record → trust static matrix
  const myPerms = dbPerms[role];
  if (!myPerms) return canAccess(role, page);

  // Build the set of pages this role's DB permissions grant
  const granted = new Set<string>();
  for (const [permKey, pages] of Object.entries(DB_PERM_TO_PAGES)) {
    if (myPerms.includes(permKey)) pages.forEach(p => granted.add(p));
  }

  // Dashboard: visible if any hotel-ops perm is held
  const hasHotelOps = myPerms.some(p =>
    p.startsWith('bookings.') || p.startsWith('rooms.') || p.startsWith('guests.')
  );
  if (hasHotelOps) granted.add('dashboard');

  return granted.has(page);
}

// ── Admin portal guard ────────────────────────────────────────────────────────
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { currentAdmin } = useBooking();
  const location = useLocation();

  if (!currentAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

// ── Role-specific guard (inside /admin/* routes) ──────────────────────────────
interface RequireRoleProps {
  children: ReactNode;
  page:     string;
}

export function RequireRole({ children, page }: RequireRoleProps) {
  const { currentAdmin, rolePermissionsDb, rolePermsLoaded } = useBooking();

  if (!currentAdmin) return null;

  // Show loading spinner while permissions are being fetched from server
  if (!rolePermsLoaded) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <div className="w-12 h-12 border-4 border-accent/30 border-t-accent rounded-full animate-spin mb-4" />
        <p className="text-gray-400 text-sm">Loading permissions...</p>
      </div>
    );
  }

  if (!canAccessLive(currentAdmin.role, page, rolePermissionsDb, rolePermsLoaded)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-5">
          <span className="text-3xl">🔒</span>
        </div>
        <h2 className="font-primary text-2xl mb-2">Access Restricted</h2>
        <p className="text-gray-400 text-sm max-w-xs">
          Your role (<span className="font-medium text-gray-600">{currentAdmin.role}</span>) does not
          have permission to view this page.
        </p>
        <p className="text-xs text-gray-300 mt-4 font-tertiary uppercase tracking-[2px]">
          Contact an administrator to update your role permissions.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

// ── Guest portal guard ────────────────────────────────────────────────────────
export function RequireGuest({ children }: { children: ReactNode }) {
  const { currentGuest } = useBooking();
  const location = useLocation();

  if (!currentGuest) {
    return <Navigate to="/guest/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

// ── Restaurant manager guard ──────────────────────────────────────────────────
export function RequireRestaurant({ children }: { children: ReactNode }) {
  const { currentAdmin } = useBooking();
  const location = useLocation();

  if (!currentAdmin || currentAdmin.role !== 'restaurant_manager') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
