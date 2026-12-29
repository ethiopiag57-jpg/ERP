"""
Quick test script for Folio API endpoints.
Run: python manage.py shell < test_folio_api.py
"""
from django.contrib.auth import get_user_model
from bookings.models import Booking
from bookings.folio_models import FolioCharge
from rooms.models import Room
from datetime import date, timedelta

User = get_user_model()

print("=" * 60)
print("FOLIO API TEST SCRIPT")
print("=" * 60)

# 1. Get or create a test booking
print("\n1. Finding or creating test booking...")
try:
    booking = Booking.objects.filter(status='checked-in').first()
    if not booking:
        # Create a test booking
        room = Room.objects.first()
        guest = User.objects.filter(role='guest').first()
        
        if room:
            today = date.today()
            booking = Booking.objects.create(
                room=room,
                room_name=room.name,
                room_image=str(room.image_lg) if room.image_lg else '',
                guest=guest,
                guest_name=guest.name if guest else "Test Guest",
                guest_email=guest.email if guest else "test@example.com",
                guest_phone="1234567890",
                check_in=today,
                check_out=today + timedelta(days=2),
                nights=2,
                price_per_night=room.price,
                total_price=room.price * 2,
                adults=2,
                kids=0,
                status='checked-in',
                payment_status='unpaid'
            )
            print(f"✓ Created test booking: {booking.confirmation_code}")
        else:
            print("✗ No rooms available to create test booking")
            exit()
    else:
        print(f"✓ Using existing booking: {booking.confirmation_code}")
except Exception as e:
    print(f"✗ Error creating/finding booking: {e}")
    exit()

# 2. Add some test charges
print("\n2. Adding test folio charges...")
test_charges = [
    ('restaurant', 'Dinner for 2', 45.50),
    ('bar', '2x Cocktails', 18.00),
    ('minibar', 'Beverages', 12.00),
    ('laundry', '3 shirts', 15.00),
]

created_charges = []
for category, description, amount in test_charges:
    try:
        charge = FolioCharge.objects.create(
            booking=booking,
            category=category,
            description=description,
            amount=amount,
            notes=f"Test charge - {category}"
        )
        created_charges.append(charge)
        print(f"  ✓ Added {category}: ${amount} - {description}")
    except Exception as e:
        print(f"  ✗ Error adding {category} charge: {e}")

# 3. Test folio calculations
print("\n3. Testing folio calculations...")
try:
    print(f"  Room charges:  ${booking.total_price}")
    print(f"  Folio charges: ${booking.folio_total}")
    print(f"  Grand total:   ${booking.grand_total}")
    
    # Verify calculation
    expected_folio = sum(c.amount for c in created_charges)
    if booking.folio_total == expected_folio:
        print(f"  ✓ Folio calculation correct!")
    else:
        print(f"  ✗ Folio mismatch: expected ${expected_folio}, got ${booking.folio_total}")
except Exception as e:
    print(f"  ✗ Error calculating folio: {e}")

# 4. List all charges
print("\n4. Listing all folio charges...")
try:
    charges = booking.folio_charges.all()
    print(f"  Found {charges.count()} charges:")
    for charge in charges:
        print(f"    - {charge.category}: ${charge.amount} - {charge.description}")
except Exception as e:
    print(f"  ✗ Error listing charges: {e}")

# 5. Test delete
print("\n5. Testing charge deletion...")
try:
    if created_charges:
        charge_to_delete = created_charges[0]
        charge_id = charge_to_delete.id
        charge_to_delete.delete()
        print(f"  ✓ Deleted charge #{charge_id}")
        print(f"  Updated folio total: ${booking.folio_total}")
except Exception as e:
    print(f"  ✗ Error deleting charge: {e}")

# 6. Test clear all
print("\n6. Testing clear all charges...")
try:
    count_before = booking.folio_charges.count()
    booking.folio_charges.all().delete()
    count_after = booking.folio_charges.count()
    print(f"  ✓ Cleared {count_before} charges")
    print(f"  Remaining charges: {count_after}")
    print(f"  Folio total now: ${booking.folio_total}")
except Exception as e:
    print(f"  ✗ Error clearing charges: {e}")

print("\n" + "=" * 60)
print("TEST COMPLETE")
print("=" * 60)
print(f"\nTest booking ID: {booking.id}")
print(f"Confirmation code: {booking.confirmation_code}")
print("\nYou can now test the API endpoints with:")
print(f"  GET  /api/v1/bookings/{booking.id}/folio/")
print(f"  POST /api/v1/bookings/{booking.id}/folio/")
print("=" * 60)
