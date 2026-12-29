"""
Test Role Management API
Tests creating, updating, and deleting custom roles
"""
import requests
import json

BASE_URL = 'http://localhost:8000/api/v1'

# Test credentials (use your admin account)
ADMIN_EMAIL = 'admin@bloomaddis.com'
ADMIN_PASSWORD = 'admin123'  # Change to your admin password

def print_header(title):
    print("\n" + "="*60)
    print(f"  {title}")
    print("="*60)

def login():
    """Login as admin"""
    print_header("1. LOGIN AS ADMIN")
    response = requests.post(f'{BASE_URL}/auth/login/', json={
        'email': ADMIN_EMAIL,
        'password': ADMIN_PASSWORD
    })
    
    if response.status_code == 200:
        data = response.json()
        token = data['access']
        print(f"✅ Login successful")
        print(f"   Name: {data['user']['name']}")
        print(f"   Role: {data['user']['role']}")
        return token
    else:
        print(f"❌ Login failed: {response.text}")
        return None

def list_roles(token):
    """List all roles"""
    print_header("2. LIST ALL ROLES")
    headers = {'Authorization': f'Bearer {token}'}
    response = requests.get(f'{BASE_URL}/auth/admin/role-permissions/', headers=headers)
    
    if response.status_code == 200:
        data = response.json()
        print(f"✅ Found {len(data['roles'])} roles:\n")
        for role in data['roles']:
            print(f"   • {role['role_display']:25s} ({role['role']:20s}) - {role['permission_count']} permissions")
        return data['roles']
    else:
        print(f"❌ Failed: {response.text}")
        return []

def create_role(token):
    """Create a new custom role"""
    print_header("3. CREATE NEW CUSTOM ROLE")
    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json'
    }
    
    new_role = {
        'role': 'finance_manager',
        'role_display': 'Finance Manager',
        'permissions': []
    }
    
    print(f"Creating role: {new_role['role_display']}")
    response = requests.post(
        f'{BASE_URL}/auth/admin/role-permissions/',
        headers=headers,
        json=new_role
    )
    
    if response.status_code == 201:
        data = response.json()
        print(f"✅ {data['detail']}")
        print(f"   Role Key: {data['role']}")
        print(f"   Display Name: {data['role_display']}")
        print(f"   Permissions: {data['permission_count']}")
        return data['role']
    else:
        print(f"❌ Failed: {response.text}")
        return None

def assign_permissions(token, role):
    """Assign permissions to a role"""
    print_header("4. ASSIGN PERMISSIONS TO ROLE")
    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json'
    }
    
    # Finance Manager permissions
    permissions = [
        'reports.view',
        'reports.export',
        'analytics.view',
        'hr.payroll.view',
        'bookings.view',
    ]
    
    print(f"Assigning {len(permissions)} permissions to {role}:")
    for perm in permissions:
        print(f"   • {perm}")
    
    response = requests.put(
        f'{BASE_URL}/auth/admin/role-permissions/{role}/',
        headers=headers,
        json={'permissions': permissions}
    )
    
    if response.status_code == 200:
        data = response.json()
        print(f"\n✅ {data['detail']}")
        print(f"   Total permissions: {data['permission_count']}")
    else:
        print(f"❌ Failed: {response.text}")

def view_role(token, role):
    """View specific role details"""
    print_header("5. VIEW ROLE DETAILS")
    headers = {'Authorization': f'Bearer {token}'}
    response = requests.get(f'{BASE_URL}/auth/admin/role-permissions/{role}/', headers=headers)
    
    if response.status_code == 200:
        data = response.json()
        print(f"Role: {data['role_display']} ({data['role']})")
        print(f"\nPermissions ({len(data['permissions'])}):")
        for perm in data['permissions']:
            print(f"   • {perm}")
    else:
        print(f"❌ Failed: {response.text}")

def test_device_permissions(token):
    """Test fingerprint device permissions"""
    print_header("6. TEST DEVICE PERMISSIONS")
    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json'
    }
    
    # Create security manager role with device permissions
    security_role = {
        'role': 'security_manager',
        'role_display': 'Security Manager',
        'permissions': [
            'hr.devices.view',
            'hr.devices.manage',
            'hr.attendance.view',
        ]
    }
    
    print(f"Creating Security Manager role with device permissions...")
    response = requests.post(
        f'{BASE_URL}/auth/admin/role-permissions/',
        headers=headers,
        json=security_role
    )
    
    if response.status_code == 201:
        data = response.json()
        print(f"✅ {data['detail']}")
        print(f"\nDevice permissions assigned:")
        print(f"   • hr.devices.view")
        print(f"   • hr.devices.manage")
        return data['role']
    else:
        print(f"❌ Failed: {response.text}")
        return None

def delete_role(token, role):
    """Delete a custom role"""
    print_header(f"7. DELETE CUSTOM ROLE: {role}")
    headers = {'Authorization': f'Bearer {token}'}
    
    print(f"Deleting role: {role}...")
    response = requests.delete(f'{BASE_URL}/auth/admin/role-permissions/{role}/', headers=headers)
    
    if response.status_code == 200:
        data = response.json()
        print(f"✅ {data['detail']}")
    else:
        print(f"❌ Failed: {response.text}")

def test_builtin_protection(token):
    """Test that built-in roles cannot be deleted"""
    print_header("8. TEST BUILT-IN ROLE PROTECTION")
    headers = {'Authorization': f'Bearer {token}'}
    
    print("Attempting to delete 'admin' role (should fail)...")
    response = requests.delete(f'{BASE_URL}/auth/admin/role-permissions/admin/', headers=headers)
    
    if response.status_code == 400:
        data = response.json()
        print(f"✅ Protection working: {data['detail']}")
    else:
        print(f"❌ Expected 400 error, got: {response.status_code}")

def main():
    """Run all tests"""
    print("\n" + "█"*60)
    print("  ROLE MANAGEMENT API TEST SUITE")
    print("█"*60)
    
    # Step 1: Login
    token = login()
    if not token:
        print("\n❌ Cannot proceed without authentication")
        return
    
    # Step 2: List existing roles
    roles = list_roles(token)
    
    # Step 3: Create new role
    finance_role = create_role(token)
    if not finance_role:
        print("\n⚠️  Role might already exist, continuing...")
        finance_role = 'finance_manager'
    
    # Step 4: Assign permissions
    assign_permissions(token, finance_role)
    
    # Step 5: View role details
    view_role(token, finance_role)
    
    # Step 6: Test device permissions
    security_role = test_device_permissions(token)
    
    # Step 7: List all roles again
    print_header("UPDATED ROLE LIST")
    list_roles(token)
    
    # Step 8: Test built-in role protection
    test_builtin_protection(token)
    
    # Step 9: Clean up - delete test roles
    if finance_role:
        delete_role(token, finance_role)
    if security_role:
        delete_role(token, security_role)
    
    # Final list
    print_header("FINAL ROLE LIST")
    list_roles(token)
    
    print("\n" + "█"*60)
    print("  ✅ ALL TESTS COMPLETE")
    print("█"*60)
    print("\n📖 See ROLE_MANAGEMENT_COMPLETE.md for full documentation\n")

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
