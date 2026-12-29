#!/usr/bin/env python
import os
import django
import requests
import json

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from accounts.models import RolePermission, User

def test_role_permissions_api():
    print("=== Testing Role Permissions API ===\n")
    
    # 1. Get admin token
    login_response = requests.post('http://localhost:8000/api/v1/auth/login/', 
                                 headers={'Content-Type': 'application/json'},
                                 json={'email': 'admin@hotel.com', 'password': 'admin123'})
    
    if login_response.status_code != 200:
        print(f"✗ Failed to login as admin: {login_response.text}")
        return False
    
    token = login_response.json()['access']
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
    
    print("✓ Admin login successful")
    
    # 2. Test GET role permissions
    roles_response = requests.get('http://localhost:8000/api/v1/auth/admin/role-permissions/', 
                                headers=headers)
    
    if roles_response.status_code != 200:
        print(f"✗ Failed to get role permissions: {roles_response.text}")
        return False
    
    roles_data = roles_response.json()
    print(f"✓ Retrieved {len(roles_data['roles'])} roles")
    print(f"✓ Available permissions: {len(roles_data['available_permissions'])}")
    
    # 3. Test GET available permissions
    perms_response = requests.get('http://localhost:8000/api/v1/auth/admin/available-permissions/', 
                                headers=headers)
    
    if perms_response.status_code != 200:
        print(f"✗ Failed to get available permissions: {perms_response.text}")
        return False
    
    perms_data = perms_response.json()
    print(f"✓ Retrieved grouped permissions: {list(perms_data['grouped'].keys())}")
    
    # 4. Test updating role permissions
    test_role = 'staff'
    new_permissions = ['hr.leave.self_service', 'hr.profile.self_service', 'rooms.view']
    
    update_response = requests.put(f'http://localhost:8000/api/v1/auth/admin/role-permissions/{test_role}/', 
                                 headers=headers,
                                 json={'permissions': new_permissions})
    
    if update_response.status_code != 200:
        print(f"✗ Failed to update {test_role} permissions: {update_response.text}")
        return False
    
    update_data = update_response.json()
    print(f"✓ Updated {test_role} permissions: {update_data['permission_count']} permissions")
    
    # 5. Test creating a custom role
    custom_role_data = {
        'role': 'test_role',
        'role_display': 'Test Role',
        'permissions': ['bookings.view', 'guests.view']
    }
    
    create_response = requests.post('http://localhost:8000/api/v1/auth/admin/role-permissions/', 
                                  headers=headers,
                                  json=custom_role_data)
    
    if create_response.status_code == 201:
        print(f"✓ Created custom role: {custom_role_data['role']}")
        
        # Clean up - delete the test role
        delete_response = requests.delete(f'http://localhost:8000/api/v1/auth/admin/role-permissions/{custom_role_data["role"]}/', 
                                        headers=headers)
        if delete_response.status_code == 200:
            print(f"✓ Deleted test role successfully")
    elif create_response.status_code == 400 and 'already exists' in create_response.text:
        print(f"✓ Custom role creation test passed (role already exists)")
    else:
        print(f"✗ Failed to create custom role: {create_response.text}")
        return False
    
    # 6. Test public role permissions endpoint
    public_response = requests.get('http://localhost:8000/api/v1/auth/role-permissions/public/')
    
    if public_response.status_code != 200:
        print(f"✗ Failed to get public role permissions: {public_response.text}")
        return False
    
    public_data = public_response.json()
    print(f"✓ Public role permissions available for: {list(public_data.keys())}")
    
    return True

def test_database_consistency():
    print("\n=== Testing Database Consistency ===\n")
    
    # Check all user roles have corresponding role permissions
    user_roles = [choice[0] for choice in User.ROLE_CHOICES]
    db_roles = list(RolePermission.objects.values_list('role', flat=True))
    
    print(f"User model roles: {user_roles}")
    print(f"Database roles: {db_roles}")
    
    missing_roles = [role for role in user_roles if role not in db_roles]
    extra_roles = [role for role in db_roles if role not in user_roles]
    
    if missing_roles:
        print(f"✗ Missing role permissions: {missing_roles}")
        return False
    
    if extra_roles:
        print(f"⚠ Extra roles in database: {extra_roles}")
    
    # Check each role has proper display name
    for role_perm in RolePermission.objects.all():
        try:
            display_name = role_perm.get_role_display()
            print(f"✓ {role_perm.role} -> {display_name} ({len(role_perm.permissions)} permissions)")
        except Exception as e:
            print(f"✗ Error with role {role_perm.role}: {e}")
            return False
    
    return True

def main():
    print("🔐 Testing Role Permissions System\n")
    
    # Test database consistency
    db_test_passed = test_database_consistency()
    
    # Test API functionality
    api_test_passed = test_role_permissions_api()
    
    print("\n" + "="*50)
    print("FINAL RESULTS:")
    print(f"Database consistency: {'✓ PASSED' if db_test_passed else '✗ FAILED'}")
    print(f"API functionality: {'✓ PASSED' if api_test_passed else '✗ FAILED'}")
    
    if db_test_passed and api_test_passed:
        print("\n🎉 Role Permissions system is working correctly!")
    else:
        print("\n❌ Role Permissions system has issues that need fixing.")
    
    return db_test_passed and api_test_passed

if __name__ == '__main__':
    success = main()
    exit(0 if success else 1)