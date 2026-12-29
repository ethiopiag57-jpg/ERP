#!/usr/bin/env python
import os
import django
import requests
import json

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from accounts.models import RolePermission, User

# Check all roles exist in RolePermission table
print("=== Checking Role Permissions ===")
user_roles = [choice[0] for choice in User.ROLE_CHOICES]
print(f"User model roles: {user_roles}")

existing_roles = list(RolePermission.objects.values_list('role', flat=True))
print(f"Existing role permissions: {existing_roles}")

missing_roles = [role for role in user_roles if role not in existing_roles]
print(f"Missing role permissions: {missing_roles}")

# Create missing roles with empty permissions
for role in missing_roles:
    role_perm = RolePermission.objects.create(role=role, permissions=[])
    print(f"✓ Created role permission for: {role} ({role_perm.get_role_display()})")

# Verify all roles have proper display names
print("\n=== Role Display Names ===")
all_roles = RolePermission.objects.all()
for role_perm in all_roles:
    try:
        display_name = role_perm.get_role_display()
        print(f"✓ {role_perm.role} -> {display_name} ({len(role_perm.permissions)} permissions)")
    except Exception as e:
        print(f"✗ Error with role {role_perm.role}: {e}")

print("\n=== Complete ===")
print("All roles are now properly configured in the database.")