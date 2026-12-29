"""
Test Employee ID login functionality
"""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_employee_id_login():
    """Test login with employee ID"""
    print("🧪 Testing Employee ID Login...")
    print("=" * 60)
    
    # Test 1: Login with Employee ID
    print("\n1️⃣ Test: Login with Employee ID (EMP001)")
    response = requests.post(
        f"{BASE_URL}/api/v1/auth/login/",
        json={
            "employee_id": "EMP001",
            "password": "demo123"
        }
    )
    
    if response.status_code == 200:
        data = response.json()
        print("✅ SUCCESS!")
        print(f"   Access Token: {data['access'][:50]}...")
        print(f"   User: {data['user']['name']} ({data['user']['email']})")
    else:
        print(f"❌ FAILED: {response.status_code}")
        print(f"   Response: {response.text}")
    
    # Test 2: Login with Email (should still work)
    print("\n2️⃣ Test: Login with Email")
    response = requests.post(
        f"{BASE_URL}/api/v1/auth/login/",
        json={
            "email": "john.staff@bloomaddis.com",
            "password": "demo123"
        }
    )
    
    if response.status_code == 200:
        data = response.json()
        print("✅ SUCCESS!")
        print(f"   User: {data['user']['name']}")
    else:
        print(f"❌ FAILED: {response.status_code}")
    
    # Test 3: Invalid Employee ID
    print("\n3️⃣ Test: Invalid Employee ID")
    response = requests.post(
        f"{BASE_URL}/api/v1/auth/login/",
        json={
            "employee_id": "INVALID999",
            "password": "demo123"
        }
    )
    
    if response.status_code == 401:
        print("✅ SUCCESS: Correctly rejected invalid employee ID")
    else:
        print(f"❌ UNEXPECTED: {response.status_code}")
    
    # Test 4: Wrong Password
    print("\n4️⃣ Test: Wrong Password")
    response = requests.post(
        f"{BASE_URL}/api/v1/auth/login/",
        json={
            "employee_id": "EMP001",
            "password": "wrongpassword"
        }
    )
    
    if response.status_code == 401:
        print("✅ SUCCESS: Correctly rejected wrong password")
    else:
        print(f"❌ UNEXPECTED: {response.status_code}")
    
    print("\n" + "=" * 60)
    print("🎉 Testing Complete!")

if __name__ == "__main__":
    try:
        test_employee_id_login()
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: Cannot connect to server.")
        print("   Make sure Django server is running: python manage.py runserver")
    except Exception as e:
        print(f"❌ ERROR: {e}")
