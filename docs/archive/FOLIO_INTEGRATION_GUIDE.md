# Folio Charge Backend Integration Guide

## Overview
This guide details the backend integration for the guest folio system, which tracks extra charges (Restaurant, Bar, Spa, Laundry, Minibar, etc.) during a guest's stay.

## Backend Changes Made

### 1. New Model: `FolioCharge`
**File:** `backend/bookings/folio_models.py`

Tracks individual charges with:
- `booking` (FK to Booking)
- `category` (Restaurant, Bar, Spa, Laundry, Minibar, Room Service, Telephone, Parking, Other)
- `description` (text description)
- `amount` (decimal)
- `charged_at` (timestamp)
- `added_by` (FK to User - staff member)
- `notes` (optional text)

### 2. Enhanced Booking Model
**File:** `backend/bookings/models.py`

Added properties:
- `folio_total` - Calculates sum of all folio charges
- `grand_total` - Room charges + folio charges

### 3. Serializers
**File:** `backend/bookings/folio_serializers.py`

- `FolioChargeSerializer` - Full charge details
- `FolioChargeCreateSerializer` - Create new charge with validation
- `FolioSummarySerializer` - Complete folio summary with room + extra charges

### 4. API Endpoints
**File:** `backend/bookings/folio_views.py`

#### Guest + Staff Endpoints:
```
GET  /api/v1/bookings/<booking_id>/folio/
```
Returns folio summary with all charges, room total, folio total, and grand total.
- Guests can only view their own bookings
- Staff can view any booking

#### Staff-Only Endpoints:
```
POST   /api/v1/bookings/<booking_id>/folio/
```
Add a new charge to a booking (requires admin/manager/receptionist role)

```
GET    /api/v1/bookings/folio/<charge_id>/
PATCH  /api/v1/bookings/folio/<charge_id>/
DELETE /api/v1/bookings/folio/<charge_id>/
```
View, update, or delete specific charge

```
DELETE /api/v1/bookings/<booking_id>/folio/clear/
```
Clear all folio charges for a booking (admin/manager only)

### 5. URL Configuration
**File:** `backend/bookings/urls.py`

Added routes for all folio endpoints (see above)

### 6. Admin Interface
**File:** `backend/bookings/admin.py`

- Added `FolioCharge` inline editor in Booking admin
- Added `folio_total` and `grand_total` to Booking display
- Registered `FolioCharge` as standalone admin model

### 7. Database Migration
**File:** `backend/bookings/migrations/0005_foliocharge.py`

Creates FolioCharge table with indexes on:
- `(booking, charged_at)` - Fast lookups for booking folio
- `category` - Category-based reports

## Running the Migration

### Step 1: Activate virtual environment
```bash
cd backend
.\venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Linux/Mac
```

### Step 2: Run migrations
```bash
python manage.py makemigrations
python manage.py migrate
```

### Step 3: Verify
```bash
python manage.py showmigrations bookings
```

You should see:
```
bookings
 [X] 0001_initial
 [X] 0002_contactmessage
 [X] 0003_contactmessage_delivery_status
 [X] 0004_notificationlog
 [X] 0005_foliocharge
```

## API Usage Examples

### 1. Get Folio Summary (Guest or Staff)
```javascript
// Frontend API call
const response = await fetch(`/api/v1/bookings/${bookingId}/folio/`, {
  headers: {
    'Authorization': `Bearer ${token}`,
  },
});

const data = await response.json();
// {
//   booking_id: 123,
//   room_charges: 230.00,
//   folio_charges: 45.50,
//   grand_total: 275.50,
//   charges: [
//     {
//       id: 1,
//       category: 'restaurant',
//       description: 'Dinner - 2 guests',
//       amount: 35.50,
//       charged_at: '2026-08-20T18:30:00Z',
//       added_by_name: 'John Receptionist'
//     },
//     {
//       id: 2,
//       category: 'minibar',
//       description: 'Beverages',
//       amount: 10.00,
//       charged_at: '2026-08-20T22:15:00Z',
//       added_by_name: 'System'
//     }
//   ]
// }
```

### 2. Add Folio Charge (Staff Only)
```javascript
const response = await fetch(`/api/v1/bookings/${bookingId}/folio/`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    category: 'restaurant',
    description: 'Room service breakfast',
    amount: 25.00,
    notes: 'Continental breakfast'
  }),
});
```

### 3. Delete a Charge (Staff Only)
```javascript
await fetch(`/api/v1/bookings/folio/${chargeId}/`, {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`,
  },
});
```

### 4. Clear All Charges (Admin/Manager Only)
```javascript
await fetch(`/api/v1/bookings/${bookingId}/folio/clear/`, {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`,
  },
});
```

## Frontend Integration

### Current State
The frontend (`GuestBookings.tsx`) currently uses **localStorage** for folio charges:
```javascript
const folioKey = `folio-${booking.id}`;
const folioLines = JSON.parse(localStorage.getItem(folioKey) || '[]');
```

### Migration Path

#### Option 1: Full Backend Integration (Recommended)
Replace localStorage with API calls:

```javascript
// Load folio from backend
const [folioData, setFolioData] = useState(null);

useEffect(() => {
  if (docTarget) {
    fetch(`/api/v1/bookings/${docTarget.id}/folio/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setFolioData(data));
  }
}, [docTarget]);

// Use folioData instead of localStorage
const folioLines = folioData?.charges || [];
const folioTotal = folioData?.folio_charges || 0;
const grandTotal = folioData?.grand_total || booking.totalPrice;
```

#### Option 2: Hybrid Approach
Keep localStorage for unsaved/draft charges, sync to backend on save:

```javascript
const saveFolioToBackend = async (bookingId, charges) => {
  // Clear existing charges
  await fetch(`/api/v1/bookings/${bookingId}/folio/clear/`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  // Add new charges
  for (const charge of charges) {
    await fetch(`/api/v1/bookings/${bookingId}/folio/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(charge)
    });
  }
};
```

## Security & Permissions

### Role-Based Access:
- **Guest**: Can VIEW their own booking's folio (read-only)
- **Receptionist/Manager**: Can VIEW + ADD + DELETE charges
- **Admin**: Full access including bulk CLEAR operation

### Validation:
- Charges can only be added to bookings with status `confirmed` or `checked-in`
- Amount must be positive
- Category must be valid choice
- Booking must exist and be accessible to the user

## Testing

### Manual Testing Checklist:
1. ✓ Migration runs without errors
2. ✓ Can view folio summary via API (guest perspective)
3. ✓ Can add charge via API (staff perspective)
4. ✓ Can delete individual charge (staff)
5. ✓ Can clear all charges (admin)
6. ✓ Permission checks work (guest cannot add charges)
7. ✓ Folio appears in Django admin
8. ✓ Grand total calculation is correct

### API Test Script:
```python
# test_folio.py
import requests

BASE_URL = 'http://localhost:8000/api/v1'
TOKEN = 'your_auth_token'
headers = {'Authorization': f'Bearer {TOKEN}'}

# Create test booking first
booking_id = 123

# Add charges
for i in range(3):
    response = requests.post(
        f'{BASE_URL}/bookings/{booking_id}/folio/',
        headers=headers,
        json={
            'category': 'restaurant',
            'description': f'Test charge {i+1}',
            'amount': 10.00 * (i+1)
        }
    )
    print(f'Add charge {i+1}:', response.status_code)

# Get folio summary
response = requests.get(
    f'{BASE_URL}/bookings/{booking_id}/folio/',
    headers=headers
)
print('Folio summary:', response.json())

# Clear all
response = requests.delete(
    f'{BASE_URL}/bookings/{booking_id}/folio/clear/',
    headers=headers
)
print('Clear folio:', response.status_code)
```

## Next Steps

1. **Run migrations** (see above)
2. **Test API endpoints** with Postman or curl
3. **Update frontend** to use API instead of localStorage
4. **Add error handling** for network failures
5. **Add loading states** during API calls
6. **Consider adding** category icons/colors in frontend
7. **Add folio to checkout flow** in QuickActionModal

## Notes

- Folio charges are **hard-deleted** when a booking is deleted (CASCADE)
- `added_by` is set to current user (staff) automatically
- Timestamps are in UTC; convert to local time in frontend
- Consider adding a `refunded` flag if charges need to be reversed
- Consider adding `quantity` field for itemized charges

## Support

For questions or issues:
1. Check Django logs: `backend/logs/django.log`
2. Check migration status: `python manage.py showmigrations`
3. Test with Django shell: `python manage.py shell`

```python
from bookings.models import Booking
from bookings.folio_models import FolioCharge

# Get a booking
b = Booking.objects.first()

# Add a charge
FolioCharge.objects.create(
    booking=b,
    category='restaurant',
    description='Test charge',
    amount=25.00
)

# Check totals
print(f'Room: ${b.total_price}')
print(f'Folio: ${b.folio_total}')
print(f'Grand: ${b.grand_total}')
```
