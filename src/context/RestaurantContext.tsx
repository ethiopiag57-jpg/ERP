/**
 * RestaurantContext — manages all Restaurant Manager state.
 * Expanded with Outlets, Menus, Variants, Modifiers, Combos, Pricing,
 * Promotions, Reservations, Combined Tables, Kitchen Stations.
 */
import {
  createContext, useContext, useState, useEffect, useCallback,
  type ReactNode,
} from 'react';
import * as api from '../api';
import type {
  ApiCategory, ApiMenuItem, ApiRestaurantTable,
  ApiOrder, ApiRestaurantDashboard, RestaurantOrderStatus,
  ApiOutlet, ApiMenu, ApiMenuSchedule, ApiItemVariant,
  ApiModifierGroup, ApiModifier, ApiCombo, ApiPriceRule,
  ApiPromotion, ApiTableReservation, ApiCombinedTable,
  ApiKitchenStation,
} from '../api';

// ── Demo data — used when backend is unreachable ──────────────────────────────
function demoQrUrl(tableNumber: number): string {
  if (typeof window === 'undefined') return `http://localhost:5173/restaurant/table/${tableNumber}`;
  const { protocol, hostname } = window.location;
  const port = hostname === 'localhost' || hostname === '127.0.0.1' ? ':5173' : ':5173';
  return `${protocol}//${hostname}${port}/restaurant/table/${tableNumber}`;
}

const DEMO_CATEGORIES: ApiCategory[] = [
  { id: 1, name: 'Breakfast',  description: 'Morning selections', icon: 'FaCoffee',  order: 1, item_count: 4, created_at: '' },
  { id: 2, name: 'Starters',   description: 'Appetizers',         icon: 'FaLeaf',    order: 2, item_count: 3, created_at: '' },
  { id: 3, name: 'Main Course',description: 'Ethiopian & International', icon: 'FaUtensils', order: 3, item_count: 5, created_at: '' },
  { id: 4, name: 'Desserts',   description: 'Sweet endings',      icon: 'FaIceCream',order: 4, item_count: 3, created_at: '' },
  { id: 5, name: 'Beverages',  description: 'Drinks & juices',    icon: 'FaGlassWhiskey', order: 5, item_count: 4, created_at: '' },
];

const DEMO_MENU_ITEMS: ApiMenuItem[] = [
  { id: 1,  category: 1, category_name: 'Breakfast',   name: 'Ethiopian Breakfast',   description: 'Full traditional breakfast', price: '18.00', image: null, image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400', status: 'available', is_featured: true,  calories: 520, prep_time: 15, spice_level: 'mild',   dietary_tags: 'halal', dietary_tags_list: ['halal'], allergens: 'eggs', allergens_list: ['eggs'], sort_order: 1, created_at: '', updated_at: '' },
  { id: 2,  category: 1, category_name: 'Breakfast',   name: 'Continental Breakfast', description: 'Fresh pastries, fruit, yogurt', price: '14.00', image: null, image_url: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=400', status: 'available', is_featured: false, calories: 380, prep_time: 10, spice_level: '',       dietary_tags: 'vegetarian', dietary_tags_list: ['vegetarian'], allergens: 'gluten,dairy', allergens_list: ['gluten','dairy'], sort_order: 2, created_at: '', updated_at: '' },
];

const DEMO_TABLES: ApiRestaurantTable[] = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1, number: i + 1, seats: i < 6 ? 4 : i < 8 ? 6 : 2,
  status: (i === 1 || i === 4) ? 'occupied' : 'available' as ApiRestaurantTable['status'],
  qr_image: null, qr_url: demoQrUrl(i + 1), note: '', order_count: i === 1 ? 2 : i === 4 ? 1 : 0, created_at: '',
}));

const DEMO_ORDERS: ApiOrder[] = [];

// ─── Context shape ────────────────────────────────────────────────────────────
interface RestaurantContextValue {
  // Core state
  categories:  ApiCategory[];
  menuItems:   ApiMenuItem[];
  tables:      ApiRestaurantTable[];
  orders:      ApiOrder[];
  dashboard:   ApiRestaurantDashboard | null;
  
  // Expansion state
  outlets:          ApiOutlet[];
  menus:            ApiMenu[];
  menuSchedules:    ApiMenuSchedule[];
  variants:         ApiItemVariant[];
  modifierGroups:   ApiModifierGroup[];
  modifiers:        ApiModifier[];
  combos:           ApiCombo[];
  priceRules:       ApiPriceRule[];
  promotions:       ApiPromotion[];
  reservations:     ApiTableReservation[];
  combinedTables:   ApiCombinedTable[];
  kitchenStations:  ApiKitchenStation[];
  
  loading:     boolean;
  error:       string | null;

  // Core operations
  loadCategories:  () => Promise<void>;
  saveCategory:    (data: Partial<ApiCategory>, id?: number) => Promise<void>;
  removeCategory:  (id: number) => Promise<void>;

  loadMenuItems:   (params?: { category?: number; status?: string }) => Promise<void>;
  saveMenuItem:    (data: FormData | Record<string, unknown>, id?: number) => Promise<void>;
  removeMenuItem:  (id: number) => Promise<void>;

  loadTables:      () => Promise<void>;
  saveTable:       (data: Partial<ApiRestaurantTable>, id?: number) => Promise<void>;
  removeTable:     (id: number) => Promise<void>;

  loadOrders:      (params?: { status?: string; table?: number; date?: string }) => Promise<void>;
  updateOrderStatus: (id: number, status: RestaurantOrderStatus, paymentMethod?: string) => Promise<void>;
  cancelOrder:     (id: number) => Promise<void>;
  deleteOrder:     (id: number) => Promise<void>;

  loadDashboard:   () => Promise<void>;
  
  // Expansion operations
  loadOutlets:         () => Promise<void>;
  saveOutlet:          (data: Partial<ApiOutlet>, id?: number) => Promise<void>;
  removeOutlet:        (id: number) => Promise<void>;

  loadMenus:           () => Promise<void>;
  saveMenu:            (data: Partial<ApiMenu>, id?: number) => Promise<void>;
  removeMenu:          (id: number) => Promise<void>;

  loadMenuSchedules:   (params?: { outlet?: number; menu?: number }) => Promise<void>;
  saveMenuSchedule:    (data: Partial<ApiMenuSchedule>, id?: number) => Promise<void>;
  removeMenuSchedule:  (id: number) => Promise<void>;

  loadVariants:        (menuItemId?: number) => Promise<void>;
  saveVariant:         (data: Partial<ApiItemVariant>, id?: number) => Promise<void>;
  removeVariant:       (id: number) => Promise<void>;

  loadModifierGroups:  (menuItemId?: number) => Promise<void>;
  saveModifierGroup:   (data: Partial<ApiModifierGroup>, id?: number) => Promise<void>;
  removeModifierGroup: (id: number) => Promise<void>;

  loadModifiers:       (groupId?: number) => Promise<void>;
  saveModifier:        (data: Partial<ApiModifier>, id?: number) => Promise<void>;
  removeModifier:      (id: number) => Promise<void>;

  loadCombos:          () => Promise<void>;
  saveCombo:           (data: FormData, id?: number) => Promise<void>;
  removeCombo:         (id: number) => Promise<void>;

  loadPriceRules:      (params?: { menu_item?: number; outlet?: number }) => Promise<void>;
  savePriceRule:       (data: Partial<ApiPriceRule>, id?: number) => Promise<void>;
  removePriceRule:     (id: number) => Promise<void>;

  loadPromotions:      () => Promise<void>;
  savePromotion:       (data: Partial<ApiPromotion>, id?: number) => Promise<void>;
  removePromotion:     (id: number) => Promise<void>;

  loadReservations:    (params?: { date?: string; outlet?: number; status?: string }) => Promise<void>;
  saveReservation:     (data: Partial<ApiTableReservation>, id?: number) => Promise<void>;
  removeReservation:   (id: number) => Promise<void>;

  loadCombinedTables:  () => Promise<void>;
  saveCombinedTable:   (data: Partial<ApiCombinedTable>, id?: number) => Promise<void>;
  removeCombinedTable: (id: number) => Promise<void>;

  loadKitchenStations: () => Promise<void>;
  saveKitchenStation:  (data: Partial<ApiKitchenStation>, id?: number) => Promise<void>;
  removeKitchenStation:(id: number) => Promise<void>;

  refreshAll:          () => Promise<void>;
}

const RestaurantCtx = createContext<RestaurantContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function RestaurantProvider({ children }: { children: ReactNode }) {
  // Core state
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [menuItems,  setMenuItems]  = useState<ApiMenuItem[]>([]);
  const [tables,     setTables]     = useState<ApiRestaurantTable[]>([]);
  const [orders,     setOrders]     = useState<ApiOrder[]>([]);
  const [dashboard,  setDashboard]  = useState<ApiRestaurantDashboard | null>(null);
  
  // Expansion state
  const [outlets,         setOutlets]         = useState<ApiOutlet[]>([]);
  const [menus,           setMenus]           = useState<ApiMenu[]>([]);
  const [menuSchedules,   setMenuSchedules]   = useState<ApiMenuSchedule[]>([]);
  const [variants,        setVariants]        = useState<ApiItemVariant[]>([]);
  const [modifierGroups,  setModifierGroups]  = useState<ApiModifierGroup[]>([]);
  const [modifiers,       setModifiers]       = useState<ApiModifier[]>([]);
  const [combos,          setCombos]          = useState<ApiCombo[]>([]);
  const [priceRules,      setPriceRules]      = useState<ApiPriceRule[]>([]);
  const [promotions,      setPromotions]      = useState<ApiPromotion[]>([]);
  const [reservations,    setReservations]    = useState<ApiTableReservation[]>([]);
  const [combinedTables,  setCombinedTables]  = useState<ApiCombinedTable[]>([]);
  const [kitchenStations, setKitchenStations] = useState<ApiKitchenStation[]>([]);

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  // Wrapper for async operations
  const wrap = useCallback(async (fn: () => Promise<void>, silent = false) => {
    setLoading(true);
    if (!silent) setError(null);
    try { await fn(); }
    catch (e: unknown) {
      const status = (e as { status?: number })?.status;
      if (!silent && status !== 401 && status !== 403) {
        const msg = (e as { body?: { detail?: string } })?.body?.detail ?? 'An error occurred.';
        setError(msg);
      }
    }
    finally { setLoading(false); }
  }, []);

  // ── Categories ──────────────────────────────────────────────────────────────
  const loadCategories = useCallback(() => wrap(async () => {
    const data = await api.fetchCategories();
    setCategories(Array.isArray(data) ? data : []);
  }), [wrap]);

  const saveCategory = useCallback((data: Partial<ApiCategory>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateCategory(id, data);
      setCategories(prev => prev.map(c => c.id === id ? updated : c));
    } else {
      const created = await api.createCategory(data);
      setCategories(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeCategory = useCallback((id: number) => wrap(async () => {
    await api.deleteCategory(id);
    setCategories(prev => prev.filter(c => c.id !== id));
  }), [wrap]);

  // ── Menu Items ──────────────────────────────────────────────────────────────
  const loadMenuItems = useCallback((params?: { category?: number; status?: string }) => wrap(async () => {
    const data = await api.fetchMenuItems(params);
    setMenuItems(Array.isArray(data) ? data : []);
  }), [wrap]);

  const saveMenuItem = useCallback((data: FormData | Record<string, unknown>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateMenuItem(id, data as FormData);
      setMenuItems(prev => prev.map(m => m.id === id ? updated : m));
    } else {
      const created = await api.createMenuItem(data as FormData);
      setMenuItems(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeMenuItem = useCallback((id: number) => wrap(async () => {
    await api.deleteMenuItem(id);
    setMenuItems(prev => prev.filter(m => m.id !== id));
  }), [wrap]);

  // ── Tables ──────────────────────────────────────────────────────────────────
  const loadTables = useCallback(() => wrap(async () => {
    const data = await api.fetchTables();
    setTables(Array.isArray(data) ? data : []);
  }), [wrap]);

  const saveTable = useCallback((data: Partial<ApiRestaurantTable>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateTable(id, data);
      setTables(prev => prev.map(t => t.id === id ? updated : t));
    } else {
      const created = await api.createTable(data);
      setTables(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeTable = useCallback((id: number) => wrap(async () => {
    await api.deleteTable(id);
    setTables(prev => prev.filter(t => t.id !== id));
  }), [wrap]);

  // ── Orders ──────────────────────────────────────────────────────────────────
  const loadOrders = useCallback((params?: { status?: string; table?: number; date?: string }) => wrap(async () => {
    const data = await api.fetchRestaurantOrders(params);
    setOrders(Array.isArray(data) ? data : []);
  }), [wrap]);

  const updateOrderStatus = useCallback((id: number, newStatus: RestaurantOrderStatus, paymentMethod?: string) => wrap(async () => {
    const payload: { status?: RestaurantOrderStatus; payment_method?: string } = { status: newStatus };
    if (paymentMethod) payload.payment_method = paymentMethod;
    const updated = await api.updateOrder(id, payload);
    setOrders(prev => prev.map(o => o.id === id ? updated : o));
  }), [wrap]);

  const cancelOrder = useCallback((id: number) => wrap(async () => {
    const updated = await api.updateOrder(id, { status: 'cancelled' });
    setOrders(prev => prev.map(o => o.id === id ? updated : o));
  }), [wrap]);

  const deleteOrder = useCallback((id: number) => wrap(async () => {
    await api.deleteOrder(id);
    setOrders(prev => prev.filter(o => o.id !== id));
  }), [wrap]);

  // ── Dashboard ───────────────────────────────────────────────────────────────
  const loadDashboard = useCallback(() => wrap(async () => {
    const data = await api.fetchRestaurantDashboard();
    setDashboard(data);
  }), [wrap]);

  // ── Outlets ─────────────────────────────────────────────────────────────────
  const loadOutlets = useCallback(() => wrap(async () => {
    const data = await api.fetchOutlets();
    setOutlets(data);
  }), [wrap]);

  const saveOutlet = useCallback((data: Partial<ApiOutlet>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateOutlet(id, data);
      setOutlets(prev => prev.map(o => o.id === id ? updated : o));
    } else {
      const created = await api.createOutlet(data);
      setOutlets(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeOutlet = useCallback((id: number) => wrap(async () => {
    await api.deleteOutlet(id);
    setOutlets(prev => prev.filter(o => o.id !== id));
  }), [wrap]);

  // ── Menus ───────────────────────────────────────────────────────────────────
  const loadMenus = useCallback(() => wrap(async () => {
    const data = await api.fetchMenus();
    setMenus(data);
  }), [wrap]);

  const saveMenu = useCallback((data: Partial<ApiMenu>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateMenu(id, data);
      setMenus(prev => prev.map(m => m.id === id ? updated : m));
    } else {
      const created = await api.createMenu(data);
      setMenus(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeMenu = useCallback((id: number) => wrap(async () => {
    await api.deleteMenu(id);
    setMenus(prev => prev.filter(m => m.id !== id));
  }), [wrap]);

  // ── Menu Schedules ──────────────────────────────────────────────────────────
  const loadMenuSchedules = useCallback((params?: { outlet?: number; menu?: number }) => wrap(async () => {
    const data = await api.fetchMenuSchedules(params);
    setMenuSchedules(data);
  }), [wrap]);

  const saveMenuSchedule = useCallback((data: Partial<ApiMenuSchedule>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateMenuSchedule(id, data);
      setMenuSchedules(prev => prev.map(s => s.id === id ? updated : s));
    } else {
      const created = await api.createMenuSchedule(data);
      setMenuSchedules(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeMenuSchedule = useCallback((id: number) => wrap(async () => {
    await api.deleteMenuSchedule(id);
    setMenuSchedules(prev => prev.filter(s => s.id !== id));
  }), [wrap]);

  // ── Variants ────────────────────────────────────────────────────────────────
  const loadVariants = useCallback((menuItemId?: number) => wrap(async () => {
    const data = await api.fetchVariants(menuItemId);
    setVariants(data);
  }), [wrap]);

  const saveVariant = useCallback((data: Partial<ApiItemVariant>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateVariant(id, data);
      setVariants(prev => prev.map(v => v.id === id ? updated : v));
    } else {
      const created = await api.createVariant(data);
      setVariants(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeVariant = useCallback((id: number) => wrap(async () => {
    await api.deleteVariant(id);
    setVariants(prev => prev.filter(v => v.id !== id));
  }), [wrap]);

  // ── Modifier Groups ─────────────────────────────────────────────────────────
  const loadModifierGroups = useCallback((menuItemId?: number) => wrap(async () => {
    const data = await api.fetchModifierGroups(menuItemId);
    setModifierGroups(data);
  }), [wrap]);

  const saveModifierGroup = useCallback((data: Partial<ApiModifierGroup>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateModifierGroup(id, data);
      setModifierGroups(prev => prev.map(g => g.id === id ? updated : g));
    } else {
      const created = await api.createModifierGroup(data);
      setModifierGroups(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeModifierGroup = useCallback((id: number) => wrap(async () => {
    await api.deleteModifierGroup(id);
    setModifierGroups(prev => prev.filter(g => g.id !== id));
  }), [wrap]);

  // ── Modifiers ───────────────────────────────────────────────────────────────
  const loadModifiers = useCallback((groupId?: number) => wrap(async () => {
    const data = await api.fetchModifiers(groupId);
    setModifiers(data);
  }), [wrap]);

  const saveModifier = useCallback((data: Partial<ApiModifier>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateModifier(id, data);
      setModifiers(prev => prev.map(m => m.id === id ? updated : m));
    } else {
      const created = await api.createModifier(data);
      setModifiers(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeModifier = useCallback((id: number) => wrap(async () => {
    await api.deleteModifier(id);
    setModifiers(prev => prev.filter(m => m.id !== id));
  }), [wrap]);

  // ── Combos ──────────────────────────────────────────────────────────────────
  const loadCombos = useCallback(() => wrap(async () => {
    const data = await api.fetchCombos();
    setCombos(data);
  }), [wrap]);

  const saveCombo = useCallback((data: FormData, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateCombo(id, data);
      setCombos(prev => prev.map(c => c.id === id ? updated : c));
    } else {
      const created = await api.createCombo(data);
      setCombos(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeCombo = useCallback((id: number) => wrap(async () => {
    await api.deleteCombo(id);
    setCombos(prev => prev.filter(c => c.id !== id));
  }), [wrap]);

  // ── Price Rules ─────────────────────────────────────────────────────────────
  const loadPriceRules = useCallback((params?: { menu_item?: number; outlet?: number }) => wrap(async () => {
    const data = await api.fetchPriceRules(params);
    setPriceRules(data);
  }), [wrap]);

  const savePriceRule = useCallback((data: Partial<ApiPriceRule>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updatePriceRule(id, data);
      setPriceRules(prev => prev.map(r => r.id === id ? updated : r));
    } else {
      const created = await api.createPriceRule(data);
      setPriceRules(prev => [...prev, created]);
    }
  }), [wrap]);

  const removePriceRule = useCallback((id: number) => wrap(async () => {
    await api.deletePriceRule(id);
    setPriceRules(prev => prev.filter(r => r.id !== id));
  }), [wrap]);

  // ── Promotions ──────────────────────────────────────────────────────────────
  const loadPromotions = useCallback(() => wrap(async () => {
    const data = await api.fetchPromotions();
    setPromotions(data);
  }), [wrap]);

  const savePromotion = useCallback((data: Partial<ApiPromotion>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updatePromotion(id, data);
      setPromotions(prev => prev.map(p => p.id === id ? updated : p));
    } else {
      const created = await api.createPromotion(data);
      setPromotions(prev => [...prev, created]);
    }
  }), [wrap]);

  const removePromotion = useCallback((id: number) => wrap(async () => {
    await api.deletePromotion(id);
    setPromotions(prev => prev.filter(p => p.id !== id));
  }), [wrap]);

  // ── Reservations ────────────────────────────────────────────────────────────
  const loadReservations = useCallback((params?: { date?: string; outlet?: number; status?: string }) => wrap(async () => {
    const data = await api.fetchReservations(params);
    setReservations(data);
  }), [wrap]);

  const saveReservation = useCallback((data: Partial<ApiTableReservation>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateReservation(id, data);
      setReservations(prev => prev.map(r => r.id === id ? updated : r));
    } else {
      const created = await api.createReservation(data);
      setReservations(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeReservation = useCallback((id: number) => wrap(async () => {
    await api.deleteReservation(id);
    setReservations(prev => prev.filter(r => r.id !== id));
  }), [wrap]);

  // ── Combined Tables ─────────────────────────────────────────────────────────
  const loadCombinedTables = useCallback(() => wrap(async () => {
    const data = await api.fetchCombinedTables();
    setCombinedTables(data);
  }), [wrap]);

  const saveCombinedTable = useCallback((data: Partial<ApiCombinedTable>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateCombinedTable(id, data);
      setCombinedTables(prev => prev.map(t => t.id === id ? updated : t));
    } else {
      const created = await api.createCombinedTable(data);
      setCombinedTables(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeCombinedTable = useCallback((id: number) => wrap(async () => {
    await api.deleteCombinedTable(id);
    setCombinedTables(prev => prev.filter(t => t.id !== id));
  }), [wrap]);

  // ── Kitchen Stations ────────────────────────────────────────────────────────
  const loadKitchenStations = useCallback(() => wrap(async () => {
    const data = await api.fetchKitchenStations();
    setKitchenStations(data);
  }), [wrap]);

  const saveKitchenStation = useCallback((data: Partial<ApiKitchenStation>, id?: number) => wrap(async () => {
    if (id) {
      const updated = await api.updateKitchenStation(id, data);
      setKitchenStations(prev => prev.map(s => s.id === id ? updated : s));
    } else {
      const created = await api.createKitchenStation(data);
      setKitchenStations(prev => [...prev, created]);
    }
  }), [wrap]);

  const removeKitchenStation = useCallback((id: number) => wrap(async () => {
    await api.deleteKitchenStation(id);
    setKitchenStations(prev => prev.filter(s => s.id !== id));
  }), [wrap]);

  // ── Refresh All ─────────────────────────────────────────────────────────────
  const refreshAll = useCallback(async () => {
    await Promise.allSettled([
      loadCategories(),
      loadMenuItems(),
    ]);

    const userRaw  = localStorage.getItem('abh_user');
    const userRole = userRaw ? (JSON.parse(userRaw) as { role?: string })?.role ?? '' : '';
    const hasRestaurantAccess = ['admin', 'manager', 'restaurant_manager'].includes(userRole);

    if (hasRestaurantAccess) {
      await Promise.allSettled([
        wrap(async () => { const d = await api.fetchTables();              setTables(d);    }, true),
        wrap(async () => { const d = await api.fetchRestaurantOrders();    setOrders(d);    }, true),
        wrap(async () => { const d = await api.fetchRestaurantDashboard(); setDashboard(d); }, true),
      ]);
    } else {
      setTables(DEMO_TABLES);
      setOrders(DEMO_ORDERS);
    }

    // Fallback to demo data if backend is down
    setCategories(prev => prev.length > 0 ? prev : DEMO_CATEGORIES);
    setMenuItems(prev => prev.length > 0 ? prev : DEMO_MENU_ITEMS);
    setTables(prev => prev.length > 0 ? prev : DEMO_TABLES);
    setOrders(prev => prev.length > 0 ? prev : DEMO_ORDERS);
  }, [loadCategories, loadMenuItems, wrap]);

  // Initial load
  useEffect(() => { refreshAll(); }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <RestaurantCtx.Provider value={{
      // Core state
      categories, menuItems, tables, orders, dashboard,
      
      // Expansion state
      outlets, menus, menuSchedules, variants, modifierGroups, modifiers,
      combos, priceRules, promotions, reservations, combinedTables, kitchenStations,
      
      loading, error,
      
      // Core operations
      loadCategories, saveCategory, removeCategory,
      loadMenuItems, saveMenuItem, removeMenuItem,
      loadTables, saveTable, removeTable,
      loadOrders, updateOrderStatus, cancelOrder, deleteOrder,
      loadDashboard,
      
      // Expansion operations
      loadOutlets, saveOutlet, removeOutlet,
      loadMenus, saveMenu, removeMenu,
      loadMenuSchedules, saveMenuSchedule, removeMenuSchedule,
      loadVariants, saveVariant, removeVariant,
      loadModifierGroups, saveModifierGroup, removeModifierGroup,
      loadModifiers, saveModifier, removeModifier,
      loadCombos, saveCombo, removeCombo,
      loadPriceRules, savePriceRule, removePriceRule,
      loadPromotions, savePromotion, removePromotion,
      loadReservations, saveReservation, removeReservation,
      loadCombinedTables, saveCombinedTable, removeCombinedTable,
      loadKitchenStations, saveKitchenStation, removeKitchenStation,
      
      refreshAll,
    }}>
      {children}
    </RestaurantCtx.Provider>
  );
}

/* eslint-disable react-refresh/only-export-components */
export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantCtx);
  if (!ctx) throw new Error('useRestaurant must be used within RestaurantProvider');
  return ctx;
}
