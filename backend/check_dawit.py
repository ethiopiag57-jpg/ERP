import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from hr.models import Employee, LeaveBalance, LeaveRequest, LeaveType
from django.db.models import Sum
import datetime

today = datetime.date.today()

emp = Employee.objects.filter(name__icontains='Dawit').first()
print(f"Employee: {emp.name} ({emp.employee_id})")
print()

print("=== LEAVE BALANCES (2026) ===")
bals = LeaveBalance.objects.filter(employee=emp, year=2026).select_related('leave_type').order_by('leave_type__name')
for b in bals:
    print(f"  [{b.id}] {b.leave_type.name:20} | allocated={b.allocated_days} | used={b.used_days} | remaining={b.remaining_days}")

print(f"\n  Total balance records: {bals.count()}")
print(f"  Expected: {LeaveType.objects.count()} leave types")

print()
print("=== APPROVED REQUESTS ===")
for lr in LeaveRequest.objects.filter(employee=emp, status='approved').select_related('leave_type').order_by('start_date'):
    print(f"  {lr.leave_type.name:20} | {lr.start_date} -> {lr.end_date} ({lr.days}d) | STARTED={lr.start_date <= today}")

print()
print("=== LEAVE TYPES in DB ===")
for lt in LeaveType.objects.all().order_by('name'):
    print(f"  [{lt.id}] {lt.name}")
