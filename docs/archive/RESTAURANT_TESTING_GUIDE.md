# Restaurant Module Expansion - Testing Guide

## 🧪 How to Test the Restaurant Module

### Prerequisites
1. **Backend running:** `python backend/manage.py runserver`
2. **Frontend running:** `npm run dev` (in root directory)
3. **User with restaurant access:** Login as `admin`, `manager`, or `restaurant_manager` role

---

## 🔐 Step 1: Login & Access

1. Navigate to `http://localhost:5173/admin/login`
2. Login with restaurant manager credentials
3. You should be redirected to `/admin/restaurant-dashboard`
4. Verify the left sidebar shows all restaurant menu items:
   - 🏠 Dashboard
   - 🏢 Outlet Management
   - 📋 Menu Management (dropdown)
   - 🪑 Table Management (dropdown)
   - 📱 QR & Digital Menu (dropdown)
   - 🛎️ Order Management (dropdown)
   - 🏨 Room Service
   - 👨‍🍳 Kitchen / KDS (dropdown)

---

## 📊 Step 2: Test Dashboard (RestaurantHome)

**URL:** `/admin/restaurant-dashboard`

**What to verify:**
- [ ] 7 KPI cards display correctly
- [ ] "Today's Revenue" shows currency format
- [ ] "Orders Today" shows number count
- [ ] "Average Check" calculates correctly
- [ ] "Covers" shows total diners
- [ ] "Open Tables" / "Pending Orders" show counts
- [ ] **Sales by Outlet** chart renders (Recharts bar chart)
- [ ] Recent Orders table shows latest orders
- [ ] Top Items table displays popular items

**Expected behavior:**
- If no data exists, cards show "0" or "$0.00"
- Chart may be empty initially (need to create outlets & orders first)

---

## 🏢 Step 3: Test Outlet Management

**URL:** `/admin/restaurant-outlets`

**Create a new outlet:**
1. Click "Add Outlet" button
2. Fill form:
   - Name: `Main Restaurant`
   - Type: `Restaurant`
   - Capacity: `50`
   - Open Time: `06:00`
   - Close Time: `22:00`
   - Description: `Main hotel restaurant`
3. Click "Save"

**Verify:**
- [ ] Outlet appears in table
- [ ] Edit button opens pre-filled modal
- [ ] Delete button works (with confirmation)
- [ ] Status toggle (active/inactive) works

**Create 2 more outlets:**
- `Rooftop Bar` (type: Bar, capacity: 30)
- `Pool Bar` (type: Pool, capacity: 20)

---

## 📋 Step 4: Test Named Menus

**URL:** `/admin/restaurant-menus`

**Create menus:**
1. **Breakfast Menu**
   - Categories: [Breakfast, Beverages]
   - Active: Yes
2. **Lunch Menu**
   - Categories: [Starters, Main Course, Desserts, Beverages]
   - Active: Yes
3. **Dinner Menu**
   - Categories: [Starters, Main Course, Desserts, Beverages]
   - Active: Yes

**Verify:**
- [ ] Multi-select dropdown for categories works
- [ ] Selected categories show as tags
- [ ] Can edit and remove selected categories

---

## ⏰ Step 5: Test Menu Scheduling

**URL:** `/admin/restaurant-menu-scheduling`

**Create schedule:**
1. Click "Add Schedule"
2. Select:
   - Menu: `Breakfast Menu`
   - Outlet: `Main Restaurant`
   - Start Time: `06:00`
   - End Time: `10:00`
   - Days: Monday-Sunday (all checked)
3. Save

**Create more schedules:**
- Lunch Menu: 12:00-15:00 @ Main Restaurant
- Dinner Menu: 18:00-22:00 @ Main Restaurant
- Bar Menu: 16:00-00:00 @ Rooftop Bar

**Verify:**
- [ ] Schedules display outlet name, menu name, time range
- [ ] Days of week show correctly
- [ ] "Default" toggle works
- [ ] Can edit existing schedules

---

## 🔢 Step 6: Test Item Variants

**URL:** `/admin/restaurant-variants`

**Create variants for "Ethiopian Coffee":**
1. Small - $5.00
2. Medium - $7.00
3. Large - $9.00

**Verify:**
- [ ] Sort order controls display order
- [ ] Active/inactive toggle works
- [ ] Price displays with 2 decimal places
- [ ] Can filter by menu item

---

## ➕ Step 7: Test Modifiers

**URL:** `/admin/restaurant-modifiers`

**Create modifier group for "Beef Tibs":**
1. Click "Add Modifier Group"
   - Name: `Extras`
   - Required: No
   - Min Select: 0
   - Max Select: 3
2. Add modifiers:
   - Extra Injera: +$2.00
   - Extra Sauce: +$1.50
   - Side Salad: +$3.00
   - No Onions: $0.00

**Verify:**
- [ ] Nested table shows modifiers per group
- [ ] Price delta displays with +/- sign
- [ ] Required flag shows badge
- [ ] Min/Max select validation hints work

---

## 🍽️ Step 8: Test Combos

**URL:** `/admin/restaurant-combos`

**Create combo meal:**
1. Click "Add Combo"
2. Fill:
   - Name: `Business Lunch Special`
   - Description: `Soup + Main + Dessert + Coffee`
   - Price: $25.00
   - Upload image (optional)
3. Add components:
   - 1x Tibs Firfir (Starter)
   - 1x Beef Tibs (Main Course)
   - 1x Tiramisu (Dessert)
   - 1x Ethiopian Coffee (Beverage)
4. Save

**Verify:**
- [ ] Components table shows item names + quantities
- [ ] Image preview works
- [ ] Total individual price vs combo price comparison
- [ ] Can toggle "Is Substitutable" per component

---

## 💰 Step 9: Test Price Rules

**URL:** `/admin/restaurant-pricing`

**Create happy hour rule:**
1. Click "Add Price Rule"
2. Fill:
   - Menu Item: `Addis Sunrise Cocktail`
   - Outlet: `Rooftop Bar`
   - Rule Type: `Happy Hour`
   - Discount: `30%`
   - Start Time: `17:00`
   - End Time: `19:00`
   - Days: Mon-Fri
3. Save

**Verify:**
- [ ] Price OR Discount % field (mutually exclusive)
- [ ] Days of week multi-select works
- [ ] Rule type badge shows color
- [ ] Can create outlet-specific overrides

---

## 🎁 Step 10: Test Promotions

**URL:** `/admin/restaurant-promotions`

**Create promotion:**
1. Click "Add Promotion"
2. Fill:
   - Name: `Summer Special`
   - Type: `Percentage`
   - Value: `20`
   - Code: `SUMMER20` (optional)
   - Valid From: Today
   - Valid Until: +30 days
   - Max Usage: `100`
3. Save

**Verify:**
- [ ] Date range validation (from < until)
- [ ] Usage count shows `0 / 100`
- [ ] Code field optional
- [ ] Active toggle works
- [ ] Discount type shows badge

---

## 🪑 Step 11: Test Floor Plan

**URL:** `/admin/restaurant-floor-plan`

**Create floor plan:**
1. Drag tables from sidebar onto canvas
2. Resize tables using corner handles
3. Rotate tables with rotation handle
4. Click table to edit:
   - Number
   - Seats
   - Outlet assignment
5. Save layout

**Verify:**
- [ ] Tables draggable with mouse
- [ ] Resize handles work
- [ ] Table colors: Green (available), Yellow (reserved), Red (occupied)
- [ ] Snap-to-grid optional
- [ ] Zoom in/out works
- [ ] Export/import layout JSON

---

## 📅 Step 12: Test Reservations

**URL:** `/admin/restaurant-reservations`

**Create reservation:**
1. Click "Add Reservation"
2. Fill:
   - Guest Name: `John Doe`
   - Phone: `+251911123456`
   - Date: Tomorrow
   - Time: `19:00`
   - Party Size: `4`
   - Tables: Select 1-2 tables
   - Outlet: `Main Restaurant`
   - Status: `Confirmed`
3. Save

**Verify:**
- [ ] Calendar view shows reservations
- [ ] Status change: Pending → Confirmed → Seated → No Show
- [ ] Can filter by date, outlet, status
- [ ] Multi-table selection works
- [ ] Conflict detection (double-booking warning)

---

## 📦 Step 13: Test Order Tracking

**URL:** `/admin/restaurant-order-tracking`

**View existing orders:**
1. Orders display in card layout
2. Filter by:
   - Status (New, Preparing, Ready, Served, Paid)
   - Order Type (Dine-in, Takeaway, Room Service)
   - Table number
3. Click order card to view details
4. Change status with dropdown
5. Mark order as priority

**Verify:**
- [ ] Real-time status badges update
- [ ] Order age shows (e.g., "12 mins ago")
- [ ] Priority orders show red flag icon
- [ ] Table info displays for dine-in orders
- [ ] Room number shows for room service

---

## 🏨 Step 14: Test Room Service

**URL:** `/admin/restaurant-room-service`

**Create room service order:**
1. Order list shows room_number column
2. Filter by delivery status:
   - Ordered
   - Preparing
   - Out for Delivery
   - Delivered
3. Create tray collection record:
   - Select order
   - Set collection time
   - Add notes
4. Save

**Verify:**
- [ ] Folio number column displays
- [ ] Requested delivery time shows
- [ ] Dispatch timestamp updates
- [ ] Delivered timestamp marks completion
- [ ] Tray collection logs per order

---

## 👨‍🍳 Step 15: Test Kitchen Display System (KDS)

**URL:** `/admin/restaurant-kds`

**Setup:**
1. Create Kitchen Stations first: `/admin/restaurant-kitchen-stations`
   - Grill Station (color: #ef4444)
   - Cold Station (color: #3b82f6)
   - Pastry (color: #f59e0b)
   - Bar (color: #8b5cf6)
2. Assign categories to stations

**KDS View:**
1. Orders display grouped by station
2. Each order item shows:
   - Item name
   - Quantity
   - Modifiers
   - Order age
3. Click "Mark Ready" button
4. Item moves to "Ready" column

**Verify:**
- [ ] Orders auto-route to correct stations
- [ ] Station headers show color coding
- [ ] Queued → Preparing → Ready workflow
- [ ] Priority orders show at top
- [ ] Item prep time estimates display

---

## 📱 Step 16: Test QR Code Features

### Table QR Code:
1. Navigate to `/admin/restaurant-tables`
2. Click "QR Code" button for any table
3. QR code modal displays
4. Scan with phone → redirects to `/restaurant/table/{number}`
5. Digital menu loads for that table

### Room QR Code:
1. Navigate to `/restaurant/room/301`
2. Digital menu loads with "Room 301" context
3. Orders placed get tagged with room_number

### Pool QR Code:
1. Navigate to `/restaurant/pool/A12`
2. Digital menu loads with "Pool Zone A12" context
3. Orders placed get tagged with zone_identifier

**Verify:**
- [ ] QR codes scannable with phone camera
- [ ] Context passes to order creation
- [ ] Multi-language toggle works (EN/አማርኛ)
- [ ] Item images display
- [ ] Add to cart functionality
- [ ] Checkout flow completes

---

## 🔍 Step 17: API Testing (Optional)

Use Postman or curl to test backend endpoints:

```bash
# Get outlets
curl http://localhost:8000/api/v1/restaurant/outlets/ \
  -H "Authorization: Bearer <your_token>"

# Create menu
curl -X POST http://localhost:8000/api/v1/restaurant/menus/ \
  -H "Authorization: Bearer <your_token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Menu","is_active":true,"categories":[1,2]}'

# Get dashboard stats
curl http://localhost:8000/api/v1/restaurant/dashboard/ \
  -H "Authorization: Bearer <your_token>"

# Mark item ready (KDS)
curl -X POST http://localhost:8000/api/v1/restaurant/order-items/1/mark-ready/ \
  -H "Authorization: Bearer <your_token>"
```

---

## ✅ Final Checklist

- [ ] All 21 pages load without errors
- [ ] CRUD operations work (Create, Read, Update, Delete)
- [ ] Form validation triggers on invalid input
- [ ] Toast notifications show for success/error
- [ ] Loading spinners display during API calls
- [ ] Search & filters work correctly
- [ ] Modal forms open/close properly
- [ ] Data persists after page refresh
- [ ] Permission checks enforce role requirements
- [ ] Responsive layout works on mobile/tablet
- [ ] TypeScript compilation passes (no errors)
- [ ] Backend migration applied successfully
- [ ] No console errors in browser DevTools

---

## 🐛 Troubleshooting

### Issue: "Failed to fetch" errors
**Solution:** Ensure backend is running on port 8000

### Issue: "401 Unauthorized"
**Solution:** Login as restaurant_manager role, check token expiry

### Issue: Empty dashboard
**Solution:** Create outlets, menu items, and place test orders first

### Issue: Charts not rendering
**Solution:** Check if `recharts` package is installed: `npm install recharts`

### Issue: Migration errors
**Solution:** Run `python manage.py migrate --run-syncdb`

---

## 📊 Sample Test Data Script

Create a management command to seed demo data:

```python
# backend/restaurant/management/commands/seed_restaurant_demo.py
from django.core.management.base import BaseCommand
from restaurant.models import Outlet, Menu, KitchenStation, Category

class Command(BaseCommand):
    def handle(self, *args, **kwargs):
        # Create outlets
        Outlet.objects.get_or_create(
            name="Main Restaurant",
            defaults={"type": "restaurant", "capacity": 50}
        )
        Outlet.objects.get_or_create(
            name="Rooftop Bar",
            defaults={"type": "bar", "capacity": 30}
        )
        
        # Create menus
        breakfast = Menu.objects.get_or_create(
            name="Breakfast Menu",
            defaults={"is_active": True}
        )[0]
        breakfast.categories.add(1, 5)  # Breakfast + Beverages
        
        # Create kitchen stations
        KitchenStation.objects.get_or_create(
            name="Grill Station",
            defaults={"colour": "#ef4444"}
        )
        
        self.stdout.write(self.style.SUCCESS("Demo data created!"))
```

Run: `python manage.py seed_restaurant_demo`

---

## 🎉 Success Criteria

Your restaurant module is working correctly when:
1. All 21 pages render without TypeScript/React errors
2. CRUD operations persist data to database
3. Dashboard shows real-time KPIs with chart visualization
4. QR codes redirect to digital menu
5. KDS routes orders to correct stations
6. Room service tracks delivery status
7. Reservations prevent double-booking conflicts
8. Permission checks block unauthorized access

**If all tests pass, the restaurant expansion is production-ready! 🚀**
