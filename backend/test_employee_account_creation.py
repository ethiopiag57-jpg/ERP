"""
Test the new employee account creation workflow
"""
import requests
import json

BASE_URL = "http://localhost:8000"

# First login as admin
print("🔐 Logging in as admin...")
login_response = requests.post(
    f"{BASE_URL}/api/v1/auth/login/",
    json={
        "email": "admin@addisbloom.com",
        "password": "admin123"
    }
)

if login_response.status_code != 200:
    print(f"❌ Login failed: {login_response.status_code}")
    print(login_response.text)
    exit(1)

admin_token = login_response.json()['access']
print(f"✅ Logged in successfully")

# Test 1: List employees without accounts
print("\n📋 Fetching employees without user accounts...")
response = requests.get(
    f"{BASE_URL}/api/v1/auth/admin/employees-without-account/",
    headers={"Authorization": f"Bearer {admin_token}"}
)

if response.status_code == 200:
    data = response.json()
    print(f"✅ Found {data['count']} employees without accounts")
    for emp in data['employees'][:5]:  # Show first 5
        print(f"   - {emp['employee_id']}: {emp['name']} ({emp['email']})")
else:
    print(f"❌ Failed: {response.status_code}")
    print(response.text)

print("\n✅ Test complete!")
