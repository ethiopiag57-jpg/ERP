"""
Management command: python manage.py seed_rooms

Seeds the database with rooms, facilities, and demo accounts.
Copies the bundled PNG room images from the React frontend assets into
Django's MEDIA_ROOT so the API returns real image URLs.

Image source (relative to this file):
  ../../../../src/assets/img/rooms/{id}.png      → room.image   (thumbnail)
  ../../../../src/assets/img/rooms/{id}-lg.png   → room.image_lg (large)
"""
import shutil
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

from rooms.models import Room, Facility, RoomFacility

User = get_user_model()

# ── Path helpers ──────────────────────────────────────────────────────────────
# This file lives at:
#   backend/rooms/management/commands/seed_rooms.py
# Frontend assets live at:
#   src/assets/img/rooms/
_THIS_DIR    = Path(__file__).resolve().parent          # commands/
_BACKEND_DIR = _THIS_DIR.parents[3]                     # project root
_IMG_DIR     = _BACKEND_DIR / 'src' / 'assets' / 'img' / 'rooms'

# ── Facility lists ────────────────────────────────────────────────────────────
STANDARD_FACILITIES = [
    ('Free WiFi',       'FaWifi'),
    ('Coffee Maker',    'FaCoffee'),
    ('Rain Shower',     'FaBath'),
    ('Free Parking',    'FaParking'),
    ('Swimming Pool',   'FaSwimmingPool'),
    ('Breakfast Incl.', 'FaHotdog'),
    ('Fitness Center',  'FaStopwatch'),
    ('Mini Bar',        'FaCocktail'),
]

PREMIUM_FACILITIES = [
    ('Free WiFi',            'FaWifi'),
    ('Espresso Machine',     'FaCoffee'),
    ('Jacuzzi Bath',         'FaBath'),
    ('Valet Parking',        'FaParking'),
    ('Private Pool Access',  'FaSwimmingPool'),
    ('Full Breakfast',       'FaHotdog'),
    ('Fitness Center',       'FaStopwatch'),
    ('Premium Bar',          'FaCocktail'),
    ('55" Smart TV',         'FaTv'),
    ('Climate Control',      'FaSnowflake'),
    ('Butler Service',       'FaConciergeBell'),
    ('Spa Access',           'FaSpa'),
]

# ── Room definitions ──────────────────────────────────────────────────────────
ROOMS = [
    {
        'id': 1, 'name': 'Standard Room',
        'description': (
            'A comfortable and elegantly appointed room offering a tranquil retreat '
            'in the heart of Addis Ababa. Featuring plush bedding, modern amenities, '
            'and warm Ethiopian-inspired décor that reflects the rich cultural heritage of the city.'
        ),
        'size': 30, 'max_person': 1, 'price': '50.00', 'tier': 'standard', 'quantity': 10,
    },
    {
        'id': 2, 'name': 'Twin Room',
        'description': (
            'Spacious and light-filled, our Twin Room blends contemporary comfort with '
            'authentic African artistry. Enjoy sweeping views of Addis Ababa while relaxing '
            'in a thoughtfully designed space crafted for the discerning traveller.'
        ),
        'size': 38, 'max_person': 2, 'price': '60.00', 'tier': 'standard', 'quantity': 8,
    },
    {
        'id': 3, 'name': 'Delux Room',
        'description': (
            'The Delux Room offers a refined sanctuary with premium linens, a marble bathroom, '
            'and carefully curated local artwork. A perfect choice for couples seeking a romantic '
            'escape or professionals requiring a peaceful workspace.'
        ),
        'size': 50, 'max_person': 3, 'price': '55.00', 'tier': 'standard', 'quantity': 6,
    },
    {
        'id': 4, 'name': 'Family Room',
        'description': (
            'Ideal for families exploring Addis Ababa, our Family Room features a spacious layout '
            'with a shared living area and bespoke children\'s amenities. Every detail has been '
            'considered to ensure a relaxing, enjoyable stay for the whole family.'
        ),
        'size': 55, 'max_person': 4, 'price': '70.00', 'tier': 'standard', 'quantity': 5,
    },
    {
        'id': 5, 'name': 'Family Suite',
        'description': (
            'Ideal for families exploring Addis Ababa, our Family Suite features two bedrooms, '
            'a shared living area, and bespoke children\'s amenities. Every detail has been '
            'considered to ensure a relaxing, enjoyable stay for the whole family.'
        ),
        'size': 90, 'max_person': 5, 'price': '340.00', 'tier': 'standard', 'quantity': 4,
    },
    {
        'id': 6, 'name': 'Junior Suite',
        'description': (
            'The Junior Suite features a generous open-plan layout with a dedicated lounge, '
            'king-size bed, and a stunning city panorama. Designed for those who desire extra '
            'space and an elevated level of comfort and privacy.'
        ),
        'size': 75, 'max_person': 4, 'price': '380.00', 'tier': 'premium', 'quantity': 4,
    },
    {
        'id': 7, 'name': 'Executive Suite',
        'description': (
            'An exceptional retreat for business and leisure travellers alike, the Executive Suite '
            'offers a private workspace, butler service, and access to our exclusive Executive Lounge. '
            'Savour panoramic views of the Entoto Mountains from your private balcony.'
        ),
        'size': 110, 'max_person': 4, 'price': '480.00', 'tier': 'premium', 'quantity': 3,
    },
    {
        'id': 8, 'name': 'Presidential Suite',
        'description': (
            'The crown jewel of Bloom Addis Hotel. Our Presidential Suite features two bedrooms, '
            'a grand living room, a private dining area, and a wraparound terrace with breathtaking '
            'city and mountain views. An unparalleled experience for the most distinguished guests.'
        ),
        'size': 180, 'max_person': 6, 'price': '850.00', 'tier': 'premium', 'quantity': 2,
    },
]

DEMO_GUESTS = [
    {'email': 'abebe@example.com',  'name': 'Abebe Girma',    'phone': '+251911234567', 'nationality': 'Ethiopian', 'password': 'guest123'},
    {'email': 'sara@example.com',   'name': 'Sara Tadesse',   'phone': '+251922345678', 'nationality': 'Ethiopian', 'password': 'guest123'},
    {'email': 'james@example.com',  'name': 'James Thornton', 'phone': '+447911123456', 'nationality': 'British',   'password': 'guest123'},
]

DEMO_ADMINS = [
    {'email': 'admin@addisbloom.com',   'name': 'Admin Addis',   'role': 'admin',   'password': 'admin123'},
    {'email': 'manager@addisbloom.com', 'name': 'Front Manager', 'role': 'manager', 'password': 'admin123'},
]


def _attach_image(room: Room, src_path: Path, field_name: str, dest_name: str) -> bool:
    """
    Copy src_path into MEDIA_ROOT and assign it to room.<field_name>.
    Returns True if the image was attached, False if the source file was not found.
    """
    if not src_path.exists():
        return False

    media_subdir = settings.MEDIA_ROOT / ('rooms/lg' if 'lg' in dest_name else 'rooms')
    media_subdir.mkdir(parents=True, exist_ok=True)
    dest_path = media_subdir / dest_name

    # Only copy if destination doesn't already exist (avoid redundant I/O on re-runs)
    if not dest_path.exists():
        shutil.copy2(str(src_path), str(dest_path))

    # Assign relative path to the ImageField (relative to MEDIA_ROOT)
    relative = dest_path.relative_to(settings.MEDIA_ROOT)
    setattr(room, field_name, str(relative))
    return True


class Command(BaseCommand):
    help = 'Seed rooms, facilities, and demo accounts. Attaches real room images.'

    def handle(self, *args, **options):

        # ── 1. Facilities ──────────────────────────────────────────────────────
        self.stdout.write('Seeding facilities...')
        all_fac = {**{n: (n, ic) for n, ic in STANDARD_FACILITIES},
                   **{n: (n, ic) for n, ic in PREMIUM_FACILITIES}}
        facility_objs: dict = {}
        for name, icon in all_fac.values():
            obj, _ = Facility.objects.get_or_create(name=name, defaults={'icon_name': icon})
            facility_objs[name] = obj

        # ── 2. Rooms + images ──────────────────────────────────────────────────
        self.stdout.write('Seeding rooms...')
        images_found = _IMG_DIR.exists()
        if not images_found:
            self.stdout.write(self.style.WARNING(
                f'  ⚠  Image directory not found: {_IMG_DIR}\n'
                '     Rooms will be seeded without images.\n'
                '     Run from the project root or ensure src/assets/img/rooms/ exists.'
            ))

        for rd in ROOMS:
            facilities = PREMIUM_FACILITIES if rd['tier'] == 'premium' else STANDARD_FACILITIES
            room, created = Room.objects.update_or_create(
                pk=rd['id'],
                defaults={
                    'name':         rd['name'],
                    'description':  rd['description'],
                    'size':         rd['size'],
                    'max_person':   rd['max_person'],
                    'price':        rd['price'],
                    'tier':         rd['tier'],
                    'is_available': True,
                    'quantity':     rd.get('quantity', 1),
                },
            )

            # Attach images from frontend assets
            if images_found:
                room_id = rd['id']
                thumb_src = _IMG_DIR / f'{room_id}.png'
                large_src = _IMG_DIR / f'{room_id}-lg.png'

                thumb_ok = _attach_image(room, thumb_src, 'image',    f'{room_id}.png')
                large_ok = _attach_image(room, large_src, 'image_lg', f'{room_id}-lg.png')

                if thumb_ok or large_ok:
                    room.save(update_fields=['image', 'image_lg'])
                    self.stdout.write(f'  {"Created" if created else "Updated"}: {room.name} ✓ images attached')
                else:
                    self.stdout.write(f'  {"Created" if created else "Updated"}: {room.name} (no images found for id={room_id})')
            else:
                self.stdout.write(f'  {"Created" if created else "Updated"}: {room.name}')

            # Assign facilities
            RoomFacility.objects.filter(room=room).delete()
            for name, _ in facilities:
                RoomFacility.objects.get_or_create(room=room, facility=facility_objs[name])

        # ── 3. Demo guests ─────────────────────────────────────────────────────
        self.stdout.write('Seeding demo guests...')
        for g in DEMO_GUESTS:
            user, created = User.objects.get_or_create(
                email=g['email'],
                defaults={
                    'name':        g['name'],
                    'phone':       g['phone'],
                    'nationality': g['nationality'],
                    'role':        'guest',
                },
            )
            if created:
                user.set_password(g['password'])
                user.save()
                self.stdout.write(f'  Created guest: {user.email}')
            else:
                self.stdout.write(f'  Exists:        {user.email}')

        # ── 4. Demo admins ─────────────────────────────────────────────────────
        self.stdout.write('Seeding demo admins...')
        for a in DEMO_ADMINS:
            user, created = User.objects.get_or_create(
                email=a['email'],
                defaults={
                    'name':     a['name'],
                    'role':     a['role'],
                    'is_staff': True,
                },
            )
            if created:
                user.set_password(a['password'])
                user.save()
                self.stdout.write(f'  Created admin: {user.email}')
            else:
                self.stdout.write(f'  Exists:        {user.email}')

        self.stdout.write(self.style.SUCCESS('\n✅  Database seeded successfully!'))
        self.stdout.write('\nDemo accounts:')
        self.stdout.write('  Guest:   abebe@example.com       / guest123')
        self.stdout.write('  Guest:   sara@example.com        / guest123')
        self.stdout.write('  Guest:   james@example.com       / guest123')
        self.stdout.write('  Admin:   admin@addisbloom.com    / admin123')
        self.stdout.write('  Manager: manager@addisbloom.com  / admin123')
