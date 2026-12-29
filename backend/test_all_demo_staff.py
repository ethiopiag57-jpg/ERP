"""
Test all demo staff accounts login
"""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_all_demo_staff():
    """Test login for all demo staff accounts"""
    print("🧪 Testing All Demo Staff Accounts")
    print("=" * 70)
    
    demo_staff = [
        {"employee_id": "EMP001", "name": "John Doe", "role": "Staff"},
        {"employee_id": "EMP002", "name": "Sarah Wilson", "role": "Supervisor"},
        {"employee_id": "EMP003", "name": "Michael Brown", "role": "Manager"},
        {"employee_id": "EMP004", "name": "Emily Johnson", "role": "Staff"},
    ]
    
    for staff in demo_staff:
        print(f"\n{'='*70}")
        print(f"Testing: {staff['name']} ({staff['employee_id']}) - {staff['role']}")
        print(f"{'='*70}")
        
        # Test Employee ID Login
        print(f"\n1️⃣ Employee ID Login: {staff['employee_id']} + demo123")
        response = requests.post(
            f"{BASE_URL}/api/v1/auth/login/",
            json={
                "employee_id": staff['employee_id'],
                "password": "demo123"
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            print("   ✅ SUCCESS!")
            print(f"   Name: {data['user']['name']}")
            print(f"   Email: {data['user']['email']}")
            print(f"   Role: {data['user']['role']}")
            print(f"   Access Token: {data['access'][:50]}...")
        else:
            print(f"   ❌ FAILED: {response.status_code}")
            print(f"   Response: {response.text}")
    
    print(f"\n{'='*70}")
    print("🎉 Testing Complete!")
    print(f"{'='*70}\n")

if __name__ == "__main__":
    try:
        test_all_demo_staff()
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: Cannot connect to server.")
        print("   Make sure Django server is running: python manage.py runserver")
    except Exception as e:
        print(f"❌ ERROR: {e}")
