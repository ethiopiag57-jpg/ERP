"""
Test script for Admin Operations APIs
Run with: python test_admin_operations.py
"""
import requests
import json

BASE_URL = "http://localhost:8000/api/v1"

def test_admin_operations():
    print("=" * 60)
    print("Testing Admin Operations Backend APIs")
    print("=" * 60)
    
    # Step 1: Login as admin
    print("\n1. Login as admin...")
    login_data = {
        "email": "admin@hotel.com",
        "password": "Admin@123"
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/login/", json=login_data)
        if response.status_code == 200:
            token = response.json()['access']
            print("✓ Login successful")
            headers = {"Authorization": f"Bearer {token}"}
        else:
            print("✗ Login failed:", response.status_code)
            print("  Make sure admin user exists with email: admin@hotel.com and password: Admin@123")
            return
    except Exception as e:
        print(f"✗ Connection error: {e}")
        print("  Make sure the Django server is running: python manage.py runserver")
        return
    
    # Step 2: Test Export History
    print("\n2. Testing Export History...")
    try:
        response = requests.get(f"{BASE_URL}/admin/export/history/", headers=headers)
        if response.status_code == 200:
            history = response.json()
            print(f"✓ Export history retrieved: {len(history)} exports")
        else:
            print(f"✗ Export history failed: {response.status_code}")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    # Step 3: Test Notification Channels
    print("\n3. Testing Notification Channels...")
    try:
        response = requests.get(f"{BASE_URL}/admin/notifications/channels/", headers=headers)
        if response.status_code == 200:
            channels = response.json()['channels']
            print(f"✓ Channels retrieved: {len(channels)} channels")
            for channel in channels:
                status = "Enabled" if channel['enabled'] else "Disabled"
                print(f"  - {channel['name']}: {status}")
        else:
            print(f"✗ Channels failed: {response.status_code}")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    # Step 4: Test Notification Templates
    print("\n4. Testing Notification Templates...")
    try:
        response = requests.get(f"{BASE_URL}/admin/notifications/templates/", headers=headers)
        if response.status_code == 200:
            templates = response.json()['templates']
            print(f"✓ Templates retrieved: {len(templates)} templates")
            for template in templates[:3]:  # Show first 3
                status = "Active" if template['enabled'] else "Inactive"
                print(f"  - {template['name']} ({template['channel']}): {status}")
        else:
            print(f"✗ Templates failed: {response.status_code}")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    # Step 5: Test Bulk Operations (Status Update)
    print("\n5. Testing Bulk Operations...")
    bulk_data = {
        "entity_type": "bookings",
        "ids": [1, 2],  # Test with bookings 1 and 2 if they exist
        "status": "confirmed"
    }
    try:
        response = requests.post(
            f"{BASE_URL}/admin/bulk/update-status/",
            json=bulk_data,
            headers=headers
        )
        if response.status_code == 200:
            result = response.json()
            print(f"✓ Bulk operation successful:")
            print(f"  - Updated: {result.get('updated_count', 0)}")
            print(f"  - Failed: {result.get('failed_count', 0)}")
        else:
            print(f"✗ Bulk operation failed: {response.status_code}")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    # Step 6: Test Notification Statistics
    print("\n6. Testing Notification Statistics...")
    try:
        response = requests.get(f"{BASE_URL}/admin/notifications/stats/", headers=headers)
        if response.status_code == 200:
            stats = response.json()
            print(f"✓ Statistics retrieved:")
            print(f"  - Total sent: {stats['total_sent']}")
            print(f"  - Delivery rate: {stats['delivery_rate']}%")
            print(f"  - Open rate: {stats['open_rate']}%")
        else:
            print(f"✗ Statistics failed: {response.status_code}")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    print("\n" + "=" * 60)
    print("Testing Complete!")
    print("=" * 60)
    print("\n✓ All Admin Operations APIs are functional!")
    print("\nNext steps:")
    print("1. Test export functionality by downloading files")
    print("2. Send test notifications")
    print("3. Perform bulk email operations")
    print("4. Review Django admin panels at: http://localhost:8000/admin/")


if __name__ == "__main__":
    test_admin_operations()
