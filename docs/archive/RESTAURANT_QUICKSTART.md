# Restaurant Module - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. **Start the Backend**
```bash
cd backend
python manage.py runserver
```
✅ Backend runs on: `http://localhost:8000`

### 2. **Start the Frontend**
```bash
npm run dev
```
✅ Frontend runs on: `http://localhost:5173`

### 3. **Login**
Navigate to: `http://localhost:5173/admin/login`

**Default credentials:**
- Email: `admin@bloomaddis.com`
- Password: `admin123`

✅ You'll be redirected to `/admin/restaurant-dashboard`

---

## 📍 Key URLs

| Feature | URL |
|---------|-----|
| Restaurant Dashboard | `/admin/restaurant-dashboard` |
| Outlet Management | `/admin/restaurant-outlets` |
| Menu Management | `/admin/restaurant-menus` |
| Variants | `/admin/restaurant-variants` |
| Modifiers | `/admin/restaurant-modifiers` |
| Combos | `/admin/restaurant-combos` |
| Pricing Rules | `/admin/restaurant-pricing` |
| Promotions | `/admin/restaurant-promotions` |
| Menu Scheduling | `/admin/restaurant-menu-scheduling` |
| Floor Plan | `/admin/restaurant-floor-plan` |
| Reservations | `/admin/restaurant-reservations` |
| Order Tracking | `/admin/restaurant-order-tracking` |
| Room Service | `/admin/restaurant-room-service` |
| KDS | `/admin/restaurant-kds` |
| Kitchen Stations | `/admin/restaurant-kitchen-stations` |

---

## 🗂️ File Structure

```
backend/restaurant/
├── models.py          # 15 new models + extended models
├── serializers.py     # 20+ serializers
├── views.py           # 40+ viewsets & endpoints
├── urls.py            # Complete router config
└── migrations/
    └── 0004_expansion.py   # ✅ Applied

src/
├── api/
│   └── index.ts       # 60+ new API functions + types
├── context/
│   └── RestaurantContext.tsx   # State management
└── pages/restaurant/
    ├── RestaurantHome.tsx          # Dashboard with charts
    ├── OutletManagement.tsx        # 6 outlet types
    ├── MenusPage.tsx               # Named menus
    ├── VariantsPage.tsx            # Item variants
    ├── ModifiersPage.tsx           # Modifier groups
    ├── CombosPage.tsx              # Combo meals
    ├── PricingPage.tsx             # Price rules
    ├── PromotionsPage.tsx          # Discount campaigns
    ├── MenuSchedulingPage.tsx      # Time-based activation
    ├── FloorPlanPage.tsx           # Drag-and-drop designer
    ├── ReservationsPage.tsx        # Booking system
    ├── OrderTrackingPage.tsx       # Real-time status
    ├── RoomServicePage.tsx         # Delivery tracking
    ├── KDSPage.tsx                 # Kitchen display
    └── KitchenStationsPage.tsx     # Station config
```

---

## 🎯 Quick Demo Flow

### Create Your First Complete Restaurant Setup:

#### 1️⃣ **Create an Outlet** (2 min)
- Go to `/admin/restaurant-outlets`
- Click "Add Outlet"
- Name: `Main Restaurant`
- Type: `Restaurant`
- Capacity: `50`
- Hours: `06:00 - 22:00`
- Save

#### 2️⃣ **Create a Named Menu** (2 min)
- Go to `/admin/restaurant-menus`
- Click "Add Menu"
- Name: `Breakfast Menu`
- Select categories: Breakfast, Beverages
- Active: Yes
- Save

#### 3️⃣ **Schedule the Menu** (1 min)
- Go to `/admin/restaurant-menu-scheduling`
- Click "Add Schedule"
- Menu: `Breakfast Menu`
- Outlet: `Main Restaurant`
- Time: `06:00 - 10:00`
- Days: All (Mon-Sun)
- Save

#### 4️⃣ **Add Item Variants** (2 min)
- Go to `/admin/restaurant-variants`
- Select item: `Ethiopian Coffee`
- Add 3 variants:
  - Small: $5.00
  - Medium: $7.00
  - Large: $9.00

#### 5️⃣ **Create Kitchen Station** (1 min)
- Go to `/admin/restaurant-kitchen-stations`
- Name: `Grill Station`
- Color: `#ef4444` (red)
- Assign category: `Main Course`
- Save

#### 6️⃣ **View Dashboard** (30 sec)
- Go to `/admin/restaurant-dashboard`
- See 7 KPIs + sales chart
- Recent orders table
- Top items ranking

**Total time: ~8 minutes to fully configured restaurant! 🎉**

---

## 🛠️ Developer Shortcuts

### Add New Feature to Restaurant Module:

1. **Backend:**
   ```python
   # models.py
   class MyNewModel(models.Model):
       name = models.CharField(max_length=200)
       # ... fields
   
   # serializers.py
   class MyNewModelSerializer(serializers.ModelSerializer):
       class Meta:
           model = MyNewModel
           fields = '__all__'
   
   # views.py
   class MyNewModelViewSet(viewsets.ModelViewSet):
       queryset = MyNewModel.objects.all()
       serializer_class = MyNewModelSerializer
       permission_classes = [IsRestaurantManager]
   
   # urls.py
   router.register('my-new-model', MyNewModelViewSet, 'mynewmodel')
   
   # Run migration
   python manage.py makemigrations
   python manage.py migrate
   ```

2. **Frontend:**
   ```typescript
   // api/index.ts
   export interface ApiMyNewModel {
     id: number;
     name: string;
   }
   export function fetchMyNewModels(): Promise<ApiMyNewModel[]> {
     return request<Paginated<ApiMyNewModel>>('/restaurant/my-new-model/').then(unwrap);
   }
   
   // context/RestaurantContext.tsx
   const [myNewModels, setMyNewModels] = useState<ApiMyNewModel[]>([]);
   const loadMyNewModels = useCallback(() => wrap(async () => {
     const data = await api.fetchMyNewModels();
     setMyNewModels(data);
   }), [wrap]);
   
   // pages/restaurant/MyNewModelPage.tsx
   export default function MyNewModelPage() {
     const { myNewModels, loadMyNewModels } = useRestaurant();
     useEffect(() => { loadMyNewModels(); }, []);
     return <div>{/* Your UI */}</div>;
   }
   ```

3. **Add Route:**
   ```typescript
   // pages/admin/AdminDashboard.tsx
   <Route path="restaurant-my-new-model" element={
     <RequireRole allowedRoles={['admin','restaurant_manager']}>
       <MyNewModelPage />
     </RequireRole>
   } />
   ```

---

## 🎨 UI Component Patterns

### Standard CRUD Page Template:
```typescript
export default function MyPage() {
  const { items, loading, saveItem, removeItem } = useRestaurant();
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  
  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Page</h1>
        <button onClick={() => setShowModal(true)}>Add New</button>
      </div>
      
      {/* Table */}
      <table className="w-full">
        {/* ... rows */}
      </table>
      
      {/* Modal */}
      {showModal && <Modal onClose={() => setShowModal(false)} />}
    </div>
  );
}
```

---

## 📊 Common API Patterns

### Fetch with Filters:
```typescript
const orders = await api.fetchRestaurantOrders({
  status: 'preparing',
  table: 5,
  date: '2024-01-15'
});
```

### Create with FormData:
```typescript
const formData = new FormData();
formData.append('name', 'My Combo');
formData.append('price', '25.00');
formData.append('image', fileInput.files[0]);
const combo = await api.createCombo(formData);
```

### Update Optimistically:
```typescript
const saveItem = useCallback((data, id) => wrap(async () => {
  if (id) {
    const updated = await api.updateItem(id, data);
    setItems(prev => prev.map(i => i.id === id ? updated : i));
  } else {
    const created = await api.createItem(data);
    setItems(prev => [...prev, created]);
  }
}), [wrap]);
```

---

## 🔧 Common Issues & Fixes

### Issue: "Module not found" error
```bash
npm install recharts react-icons
```

### Issue: CORS error
**Fix:** Ensure backend has CORS configured:
```python
# settings.py
CORS_ALLOWED_ORIGINS = ['http://localhost:5173']
```

### Issue: 401 Unauthorized
**Fix:** Check if user has restaurant_manager role:
```sql
UPDATE auth_user SET role='restaurant_manager' WHERE email='your@email.com';
```

### Issue: Migration conflict
```bash
python manage.py migrate --fake restaurant 0003
python manage.py migrate restaurant
```

---

## 🧪 Test Your Changes

### Backend:
```bash
# Test endpoint
curl http://localhost:8000/api/v1/restaurant/outlets/ \
  -H "Authorization: Bearer YOUR_TOKEN"

# Run tests
python manage.py test restaurant
```

### Frontend:
```bash
# Type check
npm run type-check

# Build check
npm run build

# Lint
npm run lint
```

---

## 📚 Key Concepts

### Permission System:
- **IsRestaurantManager** — Checks if user role is admin/manager/restaurant_manager
- Applied to all restaurant endpoints
- Context auto-detects role and loads appropriate data

### State Management:
- **RestaurantContext** — Centralized state for all restaurant data
- Optimistic updates (UI updates before API confirms)
- Silent error handling for 401/403 (prevents error spam)

### API Layer:
- **Paginated responses** unwrapped to arrays automatically
- **FormData** handling for file uploads
- **Token refresh** on 401 errors (auto-retry)

---

## 🎉 You're Ready!

Now you can:
- ✅ Create outlets for different restaurant types
- ✅ Build named menus with schedules
- ✅ Configure variants, modifiers, combos
- ✅ Set up pricing rules and promotions
- ✅ Design floor plans with drag-and-drop
- ✅ Manage reservations and track orders
- ✅ Route orders to kitchen stations (KDS)
- ✅ Track room service deliveries

**Next steps:**
1. Read `RESTAURANT_TESTING_GUIDE.md` for detailed testing
2. Check `RESTAURANT_EXPANSION_SUMMARY.md` for full feature list
3. Explore the 21 pages and experiment!

**Happy coding! 🚀**
