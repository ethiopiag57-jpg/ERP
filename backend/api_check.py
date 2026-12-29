"""
Full API connectivity check — tests every major endpoint.
Run: python api_check.py
"""
import os, django, json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

import requests
BASE = 'http://localhost:8000/api/v1'
OK   = '✅'
FAIL = '❌'
WARN = '⚠️ '

results = []

def check(label, method, path, expected_status, data=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token: headers['Authorization'] = f'Bearer {token}'
    try:
        url = f'{BASE}{path}'
        if method == 'GET':
            r = requests.get(url, headers=headers, timeout=5)
        else:
            r = requests.post(url, json=data, headers=headers, timeout=5)
        ok = r.status_code == expected_status
        icon = OK if ok else FAIL
        results.append((icon, label, r.status_code, expected_status))
        return r if ok else None
    except requests.ConnectionError:
        results.append((FAIL, label, 'CONNECTION REFUSED', expected_status))
        return None
    except Exception as e:
        results.append((FAIL, label, str(e)[:40], expected_status))
        return None

print("=" * 60)
print("  API CONNECTIVITY CHECK — Bloom Addis Hotel")
print("=" * 60)

# ── 1. Auth ───────────────────────────────────────────────────────────────────
print("\n[ AUTH ]")
r = check('Admin login',     'POST', '/auth/login/',  200, {'email':'admin@hotel.com','password':'admin123'})
admin_token = r.json().get('access') if r else None

r2 = check('Guest login',    'POST', '/auth/login/',  200, {'email':'abebe@example.com','password':'guest123'})
guest_token = r2.json().get('access') if r2 else None

check('Role perms (public)', 'GET', '/auth/role-permissions/public/', 200)
check('My perms (admin)',     'GET', '/auth/my-permissions/', 200, token=admin_token)

# ── 2. Rooms ─────────────────────────────────────────────────────────────────
print("\n[ ROOMS ]")
r3 = check('List rooms (public)',    'GET', '/rooms/', 200)
if r3:
    from rooms.models import Room
    cnt = Room.objects.count()
    api_cnt = len(r3.json().get('results', r3.json()))
    icon = OK if api_cnt == cnt else WARN
    results.append((icon, f'Room count: API={api_cnt} DB={cnt}', api_cnt, cnt))

check('Room detail (public)', 'GET', '/rooms/1/', 200)
check('Availability check',   'GET', '/rooms/1/availability/?check_in=2026-09-01&check_out=2026-09-02', 200)

# ── 3. Bookings ───────────────────────────────────────────────────────────────
print("\n[ BOOKINGS ]")
check('My bookings (guest)',  'GET', '/bookings/my/', 200, token=guest_token)
check('Create booking',       'POST', '/bookings/', 201,
      {'room_id':1,'check_in':'2026-09-10','check_out':'2026-09-11',
       'adults':1,'kids':0,'guest_name':'Test Guest',
       'guest_email':'test@example.com','guest_phone':'',
       'payment_method':'pay_on_arrival'})
check('Admin bookings list',  'GET', '/bookings/admin/', 200, token=admin_token)

# ── 4. Restaurant ─────────────────────────────────────────────────────────────
print("\n[ RESTAURANT ]")
check('Public menu',          'GET', '/restaurant/menu/', 200)
check('Categories',           'GET', '/restaurant/categories/', 200)
check('Menu items',           'GET', '/restaurant/menu-items/', 200)
check('Tables',               'GET', '/restaurant/tables/', 200, token=admin_token)
check('Dashboard',            'GET', '/restaurant/dashboard/', 200, token=admin_token)

# ── 5. HR ─────────────────────────────────────────────────────────────────────
print("\n[ HR ]")
check('Employees',            'GET', '/hr/employees/', 200, token=admin_token)
check('Departments',          'GET', '/hr/departments/', 200, token=admin_token)
check('Attendance',           'GET', '/hr/attendance/', 200, token=admin_token)
check('Payroll',              'GET', '/hr/payroll/', 200, token=admin_token)
check('Shifts',               'GET', '/hr/shifts/', 200, token=admin_token)
check('Leaves',               'GET', '/hr/leaves/', 200, token=admin_token)

# ── 6. Config ─────────────────────────────────────────────────────────────────
print("\n[ CONFIG ]")
check('Hotel settings',       'GET', '/config/hotel-settings/', 200)
check('Press awards',         'GET', '/config/press-awards/', 200)
check('Packages (config)',    'GET', '/config/packages/', 200)
check('Packages (public)',    'GET', '/packages/', 200)

# ── 7. Accounts ───────────────────────────────────────────────────────────────
print("\n[ ACCOUNTS ]")
check('Admin users list',     'GET', '/auth/admin/users/', 200, token=admin_token)
check('Role permissions',     'GET', '/auth/admin/role-permissions/', 200, token=admin_token)
check('Available perms',      'GET', '/auth/admin/available-permissions/', 200, token=admin_token)

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
passed = sum(1 for r in results if r[0] == OK)
failed = sum(1 for r in results if r[0] == FAIL)
warned = sum(1 for r in results if r[0] == WARN)
total  = len(results)

print(f"  Results: {passed}/{total} passed  |  {failed} failed  |  {warned} warnings")
print("=" * 60)

for icon, label, got, exp in results:
    if icon != OK:
        print(f"  {icon}  {label:<45} got={got}  expected={exp}")

if failed == 0:
    print(f"\n  {OK}  All APIs responding correctly!")
else:
    print(f"\n  {FAIL}  {failed} endpoint(s) need attention — see above")
print("=" * 60)

# Cleanup test booking
try:
    from bookings.models import Booking
    Booking.objects.filter(guest_email='test@example.com', guest_name='Test Guest').delete()
except: pass
