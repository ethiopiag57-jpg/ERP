#!/usr/bin/env python
import os
import django
import requests
import json

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

# Test user creation
print("=== Testing Users ===")
try:
    admin = User.objects.get(email='admin@hotel.com')
    print(f"✓ Admin user found: {admin.email} - {admin.name} - {admin.role}")
    print(f"  Is staff: {admin.is_staff}")
    print(f"  Password check: {admin.check_password('admin123')}")
except User.DoesNotExist:
    print("✗ Admin user not found")

# Test all role accounts
roles_data = [
    {'email': 'admin@hotel.com', 'password': 'admin123', 'role': 'admin'},
    {'email': 'receptionist@hotel.com', 'password': 'reception123', 'role': 'receptionist'},
    {'email': 'staff@hotel.com', 'password': 'staff123', 'role': 'staff'},
    {'email': 'hrmanager@hotel.com', 'password': 'hr123', 'role': 'hr_manager'},
    {'email': 'frontmanager@hotel.com', 'password': 'front123', 'role': 'front_office_manager'},
    {'email': 'restaurant@hotel.com', 'password': 'restaurant123', 'role': 'restaurant_manager'},
    {'email': 'guest@hotel.com', 'password': 'guest123', 'role': 'guest'},
]

print("\n=== Testing Login API ===")
for user_data in roles_data:
    try:
        response = requests.post(
            'http://localhost:8000/api/v1/auth/login/',
            headers={'Content-Type': 'application/json'},
            json={'email': user_data['email'], 'password': user_data['password']}
        )
        if response.status_code == 200:
            data = response.json()
            print(f"✓ {user_data['role'].upper()}: Login successful")
            print(f"  Access token received: {data.get('access')[:50]}...")
        else:
            print(f"✗ {user_data['role'].upper()}: Login failed - {response.text}")
    except Exception as e:
        print(f"✗ {user_data['role'].upper()}: Error - {str(e)}")

print("\n=== Summary ===")
print("Backend server should be running on http://localhost:8000")
print("Frontend should be running on http://localhost:5173")
print("Admin login URL: http://localhost:5173/admin/login")
print("Use admin@hotel.com / admin123 to test admin login")