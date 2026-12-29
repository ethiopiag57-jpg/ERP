import django, os, sys
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
sys.path.insert(0, '.')
django.setup()
from accounts.models import User

demo = [
    ('john.staff@bloomaddis.com',  'demo123', 'John Doe',      'staff'),
    ('jane.staff@bloomaddis.com',  'demo123', 'Jane Smith',    'staff'),
    ('mike.staff@bloomaddis.com',  'demo123', 'Mike Johnson',  'manager'),
    ('emily.staff@bloomaddis.com', 'demo123', 'Emily Johnson', 'staff'),
]

for email, pw, name, role in demo:
    u, created = User.objects.get_or_create(email=email, defaults={'name': name, 'role': role, 'is_active': True})
    u.name = name
    u.role = role
    u.is_active = True
    u.set_password(pw)
    u.save()
    tag = 'CREATED' if created else 'UPDATED'
    print(tag + ': ' + email + ' / ' + pw + '  role=' + role + '  ok=' + str(u.check_password(pw)))
