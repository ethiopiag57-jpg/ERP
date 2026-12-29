/**
 * Restaurant Manager Dashboard — expanded sidebar with all 7 sections.
 * New pages are lazy-loaded for performance.
 */
import {
  Link, NavLink, Routes, Route, useNavigate, Navigate, useLocation,
} from 'react-router-dom';
import { useState } from 'react';
import { useBooking } from '../../context/BookingContext';
import { RestaurantProvider } from '../../context/RestaurantContext';
import {
  FaTachometerAlt, FaUtensils, FaChair, FaShoppingCart,
  FaChartBar, FaCog, FaSignOutAlt, FaBars, FaTimes,
  FaExternalLinkAlt, FaQrcode, FaStore, FaConciergeBell,
  FaHotel, FaChevronDown, FaChevronRight,
} from 'react-icons/fa';

import RestaurantHome     from './RestaurantHome';
import MenuManagement     from './MenuManagement';
import TableManagement    from './TableManagement';
import OrderManagement    from './OrderManagement';
import RestaurantReports  from './RestaurantReports';
import RestaurantSettings from './RestaurantSettings';
import QRCodeManager      from './QRCodeManager';

// Lazy-loaded new pages — created below
import OutletManagement   from './OutletManagement';
import MenusPage          from './MenusPage';
import VariantsPage       from './VariantsPage';
import ModifiersPage      from './ModifiersPage';
import CombosPage         from './CombosPage';
import PricingPage        from './PricingPage';
import PromotionsPage     from './PromotionsPage';
import MenuSchedulingPage from './MenuSchedulingPage';
import FloorPlanPage      from './FloorPlanPage';
import ReservationsPage   from './ReservationsPage';
import OrderTrackingPage  from './OrderTrackingPage';
import RoomServicePage    from './RoomServicePage';
import KDSPage            from './KDSPage';
import KitchenStationsPage from './KitchenStationsPage';

const ALLOWED_ROLES = ['restaurant_manager'];

// ── Nav structure ─────────────────────────────────────────────────────────────
interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  end?: boolean;
  children?: { to: string; label: string }[];
}

const NAV_SECTIONS: NavItem[] = [
  {
    to: '/restaurant', label: 'Dashboard', icon: FaTachometerAlt, end: true,
  },
  {
    to: '/restaurant/menu', label: 'Menu Management', icon: FaUtensils,
    children: [
      { to: '/restaurant/menus',      label: 'Menus' },
      { to: '/restaurant/menu',       label: 'Categories & Items' },
      { to: '/restaurant/variants',   label: 'Variants' },
      { to: '/restaurant/modifiers',  label: 'Modifiers & Add-ons' },
      { to: '/restaurant/combos',     label: 'Combos & Packages' },
      { to: '/restaurant/pricing',    label: 'Pricing Rules' },
      { to: '/restaurant/promotions', label: 'Promotions' },
      { to: '/restaurant/menu-scheduling', label: 'Menu Scheduling' },
    ],
  },
  {
    to: '/restaurant/outlets', label: 'Outlets', icon: FaStore,
    children: [
      { to: '/restaurant/outlets', label: 'All Outlets' },
    ],
  },
  {
    to: '/restaurant/tables', label: 'Table Management', icon: FaChair,
    children: [
      { to: '/restaurant/floor-plan',    label: 'Floor Plan' },
      { to: '/restaurant/tables',        label: 'Tables' },
      { to: '/restaurant/reservations',  label: 'Reservations' },
    ],
  },
  {
    to: '/restaurant/qrcodes', label: 'QR & Digital Menu', icon: FaQrcode,
    children: [
      { to: '/restaurant/qrcodes', label: 'QR Manager' },
    ],
  },
  {
    to: '/restaurant/orders', label: 'Order Management', icon: FaShoppingCart,
    children: [
      { to: '/restaurant/orders',        label: 'All Orders' },
      { to: '/restaurant/order-tracking', label: 'Order Tracking' },
    ],
  },
  {
    to: '/restaurant/room-service', label: 'Room Service', icon: FaHotel,
    children: [
      { to: '/restaurant/room-service', label: 'Room Orders' },
    ],
  },
  {
    to: '/restaurant/kds', label: 'Kitchen / KDS', icon: FaConciergeBell,
    children: [
      { to: '/restaurant/kds',               label: 'Kitchen Display' },
      { to: '/restaurant/kitchen-stations',  label: 'Kitchen Stations' },
    ],
  },
  {
    to: '/restaurant/reports',  label: 'Reports',   icon: FaChartBar,
  },
  {
    to: '/restaurant/settings', label: 'Settings',  icon: FaCog,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
function DashboardLayout() {
  const { currentAdmin, adminLogout } = useBooking();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expanded,    setExpanded]    = useState<Record<string, boolean>>({});

  if (!currentAdmin || !ALLOWED_ROLES.includes(currentAdmin.role)) {
    return <Navigate to="/restaurant/login" state={{ from: location }} replace />;
  }

  const handleLogout = () => { adminLogout(); navigate('/'); };

  const toggleSection = (label: string) =>
    setExpanded(prev => ({ ...prev, [label]: !prev[label] }));

  const isActive = (to: string, end = false) => {
    if (end) return location.pathname === to;
    return location.pathname.startsWith(to);
  };

  const Sidebar = () => (
    <div className={`
      fixed inset-y-0 left-0 z-50 w-64 flex flex-col transition-transform duration-300
      h-screen overflow-y-auto overflow-x-hidden admin-scroll
      lg:translate-x-0 lg:static lg:flex lg:h-screen lg:sticky lg:top-0
      ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
    `} style={{ background: 'linear-gradient(180deg, #0c1a0d 0%, #122015 100%)' }}>

      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/8 shrink-0">
        <p className="font-tertiary uppercase tracking-[4px] text-emerald-400 text-[10px] mb-1">Bloom Addis Hotel</p>
        <p className="font-primary text-white text-xl">Restaurant Portal</p>
      </div>

      {/* Manager card */}
      <div className="px-5 py-4 border-b border-white/8 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white font-primary text-base shrink-0">
            {currentAdmin.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-medium truncate">{currentAdmin.name}</p>
            <p className="text-white/30 text-[10px] font-tertiary uppercase tracking-[2px]">
              {currentAdmin.role.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 overflow-y-auto admin-scroll">
        {NAV_SECTIONS.map(({ to, label, icon: Icon, end, children }) => {
          const sectionActive = isActive(to, end);
          const isOpen = expanded[label] ?? sectionActive;

          if (!children) {
            return (
              <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)}
                className={({ isActive: a }) =>
                  `flex items-center gap-3 px-6 py-3 text-xs font-tertiary uppercase tracking-[2px] transition-colors
                   ${a ? 'bg-emerald-600 text-white' : 'text-white/40 hover:text-white hover:bg-white/5'}`}>
                <Icon className="text-sm shrink-0" /> {label}
              </NavLink>
            );
          }

          return (
            <div key={to}>
              <button onClick={() => toggleSection(label)}
                className={`w-full flex items-center gap-3 px-6 py-3 text-xs font-tertiary uppercase tracking-[2px] transition-colors
                  ${sectionActive ? 'text-emerald-400' : 'text-white/40 hover:text-white hover:bg-white/5'}`}>
                <Icon className="text-sm shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {isOpen ? <FaChevronDown className="text-[9px]" /> : <FaChevronRight className="text-[9px]" />}
              </button>
              {isOpen && (
                <div className="bg-black/20">
                  {children.map(child => (
                    <NavLink key={child.to} to={child.to} end
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive: a }) =>
                        `flex items-center gap-2 pl-14 pr-6 py-2.5 text-[10px] font-tertiary uppercase tracking-[2px] transition-colors
                         ${a ? 'text-emerald-400 bg-emerald-900/30' : 'text-white/30 hover:text-white/70 hover:bg-white/5'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50 shrink-0" />
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-white/8 space-y-2 shrink-0">
        <Link to="/" target="_blank"
          className="flex items-center gap-2 text-white/30 hover:text-emerald-400 text-xs font-tertiary uppercase tracking-[2px] transition-colors">
          <FaExternalLinkAlt className="text-[10px]" /> View Hotel Site
        </Link>
        <button onClick={handleLogout}
          className="flex items-center gap-2 text-white/30 hover:text-red-400 text-xs font-tertiary uppercase tracking-[2px] transition-colors w-full">
          <FaSignOutAlt /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50">
      <Sidebar />

      {sidebarOpen && (
        <div className="fixed inset-0 bg-[#0c1a0d]/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        {/* Top bar */}
        <div className="bg-white shadow-sm px-6 py-4 flex items-center justify-between shrink-0 z-30 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(o => !o)}
              className="lg:hidden text-gray-400 hover:text-gray-600 transition-colors">
              {sidebarOpen ? <FaTimes /> : <FaBars />}
            </button>
            <div className="lg:hidden font-primary text-lg">Restaurant Portal</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {currentAdmin.name}
            </div>
            <Link to="/" className="text-xs font-tertiary uppercase tracking-[3px] text-gray-400 hover:text-emerald-600 transition-colors hidden sm:block">
              Hotel Site
            </Link>
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-6 lg:p-8 admin-scroll">
          <Routes>
            <Route index                        element={<RestaurantHome />}          />
            {/* Menu Management */}
            <Route path="menu"                  element={<MenuManagement />}          />
            <Route path="menus"                 element={<MenusPage />}               />
            <Route path="variants"              element={<VariantsPage />}            />
            <Route path="modifiers"             element={<ModifiersPage />}           />
            <Route path="combos"                element={<CombosPage />}              />
            <Route path="pricing"               element={<PricingPage />}             />
            <Route path="promotions"            element={<PromotionsPage />}          />
            <Route path="menu-scheduling"       element={<MenuSchedulingPage />}      />
            {/* Outlets */}
            <Route path="outlets"               element={<OutletManagement />}        />
            {/* Tables */}
            <Route path="tables"                element={<TableManagement />}         />
            <Route path="floor-plan"            element={<FloorPlanPage />}           />
            <Route path="reservations"          element={<ReservationsPage />}        />
            {/* QR */}
            <Route path="qrcodes"               element={<QRCodeManager />}           />
            {/* Orders */}
            <Route path="orders"                element={<OrderManagement />}         />
            <Route path="order-tracking"        element={<OrderTrackingPage />}       />
            {/* Room Service */}
            <Route path="room-service"          element={<RoomServicePage />}         />
            {/* Kitchen */}
            <Route path="kds"                   element={<KDSPage />}                 />
            <Route path="kitchen-stations"      element={<KitchenStationsPage />}     />
            {/* Reports + Settings */}
            <Route path="reports"               element={<RestaurantReports />}       />
            <Route path="settings"              element={<RestaurantSettings />}      />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default function RestaurantDashboard() {
  return (
    <RestaurantProvider>
      <DashboardLayout />
    </RestaurantProvider>
  );
}
