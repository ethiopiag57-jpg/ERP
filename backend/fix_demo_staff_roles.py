"""
Fix demo staff User accounts - change role from 'guest' to appropriate role
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from hr.models import Employee
from accounts.models import User

print("\n" + "="*70)
print("FIXING DEMO STAFF USER ROLES")
print("="*70)

# Map employee roles to user roles
role_mapping = {
    'staff': 'staff',              # Staff → staff role
    'supervisor': 'staff',         # Supervisor → staff role  
    'manager': 'manager',          # Manager → manager role
}

demo_ids = ['EMP001', 'EMP002', 'EMP003', 'EMP004']

for emp_id in demo_ids:
    try:
        emp = Employee.objects.get(employee_id=emp_id)
        
        if emp.user:
            old_role = emp.user.role
            new_role = role_mapping.get(emp.role, 'staff')
            
            emp.user.role = new_role
            emp.user.save()
            
            print(f"\n✅ {emp.name} ({emp_id})")
            print(f"   Employee Role: {emp.role}")
            print(f"   User Role: {old_role} → {new_role}")
        else:
            print(f"\n❌ {emp_id} - NO USER ACCOUNT")
            
    except Employee.DoesNotExist:
        print(f"\n❌ {emp_id} - NOT FOUND")

print("\n" + "="*70)
print("✅ DONE! Demo staff accounts updated")
print("="*70 + "\n")
