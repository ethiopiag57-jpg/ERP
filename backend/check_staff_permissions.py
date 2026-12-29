#!/usr/bin/env python
import os
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from accounts.models import RolePermission

print("=== Checking Staff Role Permissions ===")
try:
    staff_perms = RolePermission.objects.get(role='staff')
    print('\nStaff role permissions:')
    for perm in staff_perms.permissions:
        print(f'  - {perm}')
    print(f'\nTotal: {len(staff_perms.permissions)} permissions')
    
    print('\n=== Self-service permissions check ===')
    has_leave = 'hr.leave.self_service' in staff_perms.permissions
    has_profile = 'hr.profile.self_service' in staff_perms.permissions
    print(f'  hr.leave.self_service: {has_leave}')
    print(f'  hr.profile.self_service: {has_profile}')
    
    if has_leave and has_profile:
        print('\n✅ Staff role has both self-service permissions')
    else:
        print('\n❌ Staff role is missing self-service permissions')
        print('   This will cause "Access Restricted" errors')
        
except RolePermission.DoesNotExist:
    print('❌ Staff role permissions not found in database')