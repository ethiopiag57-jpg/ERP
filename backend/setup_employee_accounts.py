#!/usr/bin/env python
import os
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from django.contrib.auth import get_user_model
from hr.models import Employee

User = get_user_model()

def setup_employee_user_accounts():
    """Create user accounts for existing employees"""
    print("=== Setting up User Accounts for Real Employees ===\n")
    
    # Employee to User account mapping
    employee_accounts = [
        {
            'employee_id': 'EMP-001',
            'email': 'abebe@bloomhotel.com',
            'password': 'Abebe@123',
            'role': 'staff',
        },
        {
            'employee_id': 'EMP-002', 
            'email': 'sara@bloomhotel.com',
            'password': 'Sara@123',
            'role': 'staff',
        },
        {
            'employee_id': 'EMP-003',
            'email': 'dawit@bloomhotel.com', 
            'password': 'Dawit@123',
            'role': 'restaurant_manager',
        },
        {
            'employee_id': 'EMP-004',
            'email': 'meron@bloomhotel.com',
            'password': 'Meron@123', 
            'role': 'hr_officer',
        },
        {
            'employee_id': 'EMP-005',
            'email': 'kebede@bloomhotel.com',
            'password': 'Kebede@123',
            'role': 'staff',
        },
        {
            'employee_id': 'EMP-006',
            'email': 'tigist@bloomhotel.com',
            'password': 'Tigist@123',
            'role': 'staff',
        },
        {
            'employee_id': 'EMP-007',
            'email': 'yonas@bloomhotel.com',
            'password': 'Yonas@123',
            'role': 'staff',
        },
        {
            'employee_id': 'EMP-008',
            'email': 'hana@bloomhotel.com', 
            'password': 'Hana@123',
            'role': 'staff',
        },
    ]
    
    created_count = 0
    updated_count = 0
    
    for acc_data in employee_accounts:
        try:
            # Find the employee
            employee = Employee.objects.get(employee_id=acc_data['employee_id'])
            print(f"Processing {employee.name} ({acc_data['employee_id']})")
            
            # Check if user account already exists
            user, created = User.objects.get_or_create(
                email=acc_data['email'],
                defaults={
                    'name': employee.name,
                    'phone': employee.phone,
                    'role': acc_data['role'],
                    'is_staff': acc_data['role'] != 'guest'
                }
            )
            
            if created:
                user.set_password(acc_data['password'])
                user.save()
                print(f"  ✓ Created user account: {acc_data['email']}")
                created_count += 1
            else:
                # Update password and role if needed
                user.set_password(acc_data['password'])
                user.role = acc_data['role']
                user.is_staff = acc_data['role'] != 'guest'
                user.name = employee.name
                user.phone = employee.phone
                user.save()
                print(f"  ✓ Updated user account: {acc_data['email']}")
                updated_count += 1
            
            # Link user to employee if not already linked
            if not employee.user:
                employee.user = user
                employee.save()
                print(f"  ✓ Linked employee {acc_data['employee_id']} to user account")
            
        except Employee.DoesNotExist:
            print(f"  ✗ Employee {acc_data['employee_id']} not found in HR system")
        except Exception as e:
            print(f"  ✗ Error processing {acc_data['employee_id']}: {e}")
    
    print(f"\n=== Summary ===")
    print(f"✓ Created: {created_count} new user accounts")
    print(f"✓ Updated: {updated_count} existing accounts")
    print(f"✓ Total employees with user accounts: {created_count + updated_count}")
    
    # List all employee accounts
    print(f"\n=== Employee Login Accounts ===")
    for acc_data in employee_accounts:
        try:
            employee = Employee.objects.get(employee_id=acc_data['employee_id'])
            role_display = dict(User.ROLE_CHOICES).get(acc_data['role'], acc_data['role'])
            print(f"  {employee.name} ({acc_data['employee_id']})")
            print(f"    Email: {acc_data['email']}")
            print(f"    Password: {acc_data['password']}")
            print(f"    Role: {role_display}")
            print(f"    Department: {employee.department.name if employee.department else 'N/A'}")
            print(f"    Position: {employee.position.title if employee.position else 'N/A'}")
            print(f"    Status: {employee.status}")
            print()
        except Employee.DoesNotExist:
            continue

if __name__ == '__main__':
    setup_employee_user_accounts()