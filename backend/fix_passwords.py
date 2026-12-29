from accounts.models import User
creds = [
    ('admin@hotel.com',       'admin123'),
    ('meron@bloomhotel.com',  'Meron@123'),
    ('hrmanager@hotel.com',   'hr123'),
    ('abebe@bloomhotel.com',  'Abebe@123'),
    ('kebede@bloomhotel.com', 'Kebede@123'),
    ('tigist@bloomhotel.com', 'Tigist@123'),
    ('sara@bloomhotel.com',   'Sara@123'),
    ('hana@bloomhotel.com',   'Hana@123'),
    ('yonas@bloomhotel.com',  'Yonas@123'),
    ('frontmanager@hotel.com','front123'),
]
for e, p in creds:
    try:
        u = User.objects.get(email=e)
        u.set_password(p)
        u.save()
        print('OK', e, '->', p)
    except User.DoesNotExist:
        print('MISS', e)