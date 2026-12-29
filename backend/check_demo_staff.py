"""
Check demo staff accounts
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from hr.models import Employee
from accounts.models import User

print("\n" + "="*70)
print("DEMO STAFF ACCOUNTS CHECK")
print("="*70)

demo_ids = ['EMP001', 'EMP002', 'EMP003', 'EMP004']

for emp_id in demo_ids:
    try:
        emp = Employee.objects.get(employee_id=emp_id)
        print(f"\n✅ {emp.name} ({emp.employee_id})")
        print(f"   Email: {emp.email}")
        print(f"   Employee Role: {emp.role}")
        print(f"   Status: {emp.status}")
        
        if emp.user:
            print(f"   ✅ Has User Account")
            print(f"   User Email: {emp.user.email}")
            print(f"   User Role: {emp.user.role}")
            print(f"   User Active: {emp.user.is_active}")
            
            # Check if password works
            if emp.user.check_password('demo123'):
                print(f"   ✅ Password 'demo123' works")
            else:
                print(f"   ❌ Password 'demo123' DOES NOT work")
        else:
            print(f"   ❌ NO User Account Linked!")
            
    except Employee.DoesNotExist:
        print(f"\n❌ {emp_id} - NOT FOUND")

print("\n" + "="*70)
print("\nTesting Employee ID Login...")
print("="*70)

# Test login
for emp_id in ['EMP001']:
    try:
        from hr.models import Employee
        emp = Employee.objects.get(employee_id=emp_id)
        
        if emp.user and emp.user.check_password('demo123'):
            print(f"\n✅ {emp_id} login should work:")
            print(f"   Employee ID: {emp_id}")
            print(f"   Password: demo123")
            print(f"   Email: {emp.email}")
        else:
            print(f"\n❌ {emp_id} login will NOT work")
            
    except Exception as e:
        print(f"\n❌ Error checking {emp_id}: {e}")

print("\n" + "="*70)
