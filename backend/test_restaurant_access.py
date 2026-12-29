"""
Quick test script to verify restaurant_manager role has correct permissions
Run: python test_restaurant_access.py
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from accounts.models import RolePermission

def test_restaurant_permissions():
    print("\n" + "="*60)
    print("RESTAURANT MANAGER PERMISSIONS TEST")
    print("="*60 + "\n")
    
    try:
        rm_perms = RolePermission.objects.get(role='restaurant_manager')
        print(f"✅ Role found: {rm_perms.role_display_name}")
        print(f"📊 Total permissions: {len(rm_perms.permissions)}\n")
        
        print("Restaurant Permissions:")
        print("-" * 60)
        restaurant_perms = [p for p in rm_perms.permissions if p.startswith('restaurant')]
        for perm in sorted(restaurant_perms):
            print(f"  ✓ {perm}")
        
        print("\nOther Permissions:")
        print("-" * 60)
        other_perms = [p for p in rm_perms.permissions if not p.startswith('restaurant')]
        for perm in sorted(other_perms):
            print(f"  ✓ {perm}")
        
        # Check for required permissions
        required = [
            'restaurant.view',
            'restaurant.menu.view',
            'restaurant.menu.manage',
            'restaurant.orders.view',
            'restaurant.orders.manage',
            'restaurant.tables.view',
            'restaurant.tables.manage',
            'restaurant.outlets.manage',
        ]
        
        print("\n" + "="*60)
        print("REQUIRED PERMISSIONS CHECK")
        print("="*60 + "\n")
        
        all_present = True
        for req in required:
            if req in rm_perms.permissions:
                print(f"  ✅ {req}")
            else:
                print(f"  ❌ MISSING: {req}")
                all_present = False
        
        print("\n" + "="*60)
        if all_present:
            print("✅ SUCCESS: All required permissions present!")
        else:
            print("❌ FAIL: Some permissions are missing")
            print("\nTo fix, run: python manage.py init_role_permissions")
        print("="*60 + "\n")
        
        return all_present
        
    except RolePermission.DoesNotExist:
        print("❌ ERROR: restaurant_manager role not found in database")
        print("\nTo fix, run: python manage.py init_role_permissions\n")
        return False

if __name__ == '__main__':
    test_restaurant_permissions()
