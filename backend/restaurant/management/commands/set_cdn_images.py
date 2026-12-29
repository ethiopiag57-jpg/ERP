"""
Management command: set_cdn_images
Sets image_url_external on every MenuItem to a direct Unsplash CDN URL.
These URLs work from any device (desktop, mobile, any network) — no proxy needed.

Usage:
    python manage.py set_cdn_images
"""
from django.core.management.base import BaseCommand
from restaurant.models import MenuItem

# Direct Unsplash CDN URLs — format=auto, fit=crop, w=800, q=80
# Fully public, no auth, work from any device on any network.
BASE = 'https://images.unsplash.com'

CDN_IMAGES = {
    # ── Breakfast ──────────────────────────────────────────────────────────
    'Ful Medames':
        f'{BASE}/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=800&q=80',
    'Firfir':
        f'{BASE}/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
    'Chechebsa':
        f'{BASE}/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
    'Eggs Benedict':
        f'{BASE}/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80',
    'Addis Fruit Platter':
        f'{BASE}/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=800&q=80',

    # ── Starters ───────────────────────────────────────────────────────────
    'Sambusa (3 pcs)':
        f'{BASE}/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=800&q=80',
    'Tibs Appetiser':
        f'{BASE}/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=800&q=80',
    'Shiro Dip':
        f'{BASE}/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=800&q=80',
    'Avocado Salad':
        f'{BASE}/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',

    # ── Main Course ────────────────────────────────────────────────────────
    'Doro Wat':
        f'{BASE}/photo-1574484284002-952d92456975?auto=format&fit=crop&w=800&q=80',
    'Tibs Firfir':
        f'{BASE}/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=800&q=80',
    'Kitfo':
        f'{BASE}/photo-1558030006-450675393462?auto=format&fit=crop&w=800&q=80',
    'Grilled Nile Perch':
        f'{BASE}/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
    'Lamb Alicha':
        f'{BASE}/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80',
    'Pasta Arrabiata':
        f'{BASE}/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=800&q=80',

    # ── Grills ─────────────────────────────────────────────────────────────
    '250g Beef Tenderloin':
        f'{BASE}/photo-1546964124-0cce460f38ef?auto=format&fit=crop&w=800&q=80',
    'Mixed Grill Platter':
        f'{BASE}/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
    'Grilled Chicken Half':
        f'{BASE}/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=800&q=80',
    'Lamb Chops (3 pcs)':
        f'{BASE}/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',

    # ── Vegan ──────────────────────────────────────────────────────────────
    'Vegetarian Beyaynetu':
        f'{BASE}/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    'Misir Wat':
        f'{BASE}/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    'Gomen':
        f'{BASE}/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=800&q=80',
    'Lentil Soup':
        f'{BASE}/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',

    # ── Desserts ───────────────────────────────────────────────────────────
    'Buhe Buhee Cake':
        f'{BASE}/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=800&q=80',
    'Mango Sorbet':
        f'{BASE}/photo-1488900128323-21503983a07e?auto=format&fit=crop&w=800&q=80',
    'Crème Brûlée':
        f'{BASE}/photo-1470124182917-cc6e71b22ecc?auto=format&fit=crop&w=800&q=80',
    'Chocolate Fondant':
        f'{BASE}/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',

    # ── Beverages ──────────────────────────────────────────────────────────
    'Traditional Coffee Ceremony':
        f'{BASE}/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    'Fresh Avocado Juice':
        f'{BASE}/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=800&q=80',
    'Tej – Honey Wine':
        f'{BASE}/photo-1474722883778-792e7990302f?auto=format&fit=crop&w=800&q=80',
    'Mango Lassi':
        f'{BASE}/photo-1553361371-9b22f78e8b1d?auto=format&fit=crop&w=800&q=80',
    'Addis Sunrise Cocktail':
        f'{BASE}/photo-1560508180-03f285f67ded?auto=format&fit=crop&w=800&q=80',
    'Mineral Water (500 ml)':
        f'{BASE}/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80',
}


class Command(BaseCommand):
    help = 'Set external CDN image URLs on all menu items.'

    def handle(self, *args, **options):
        updated = 0
        missing = []

        for item in MenuItem.objects.all():
            cdn_url = CDN_IMAGES.get(item.name)
            if cdn_url:
                item.image_url_external = cdn_url
                item.save(update_fields=['image_url_external'])
                updated += 1
                self.stdout.write(f'  ✓ {item.name}')
            else:
                missing.append(item.name)

        if missing:
            for m in missing:
                self.stdout.write(self.style.WARNING(f'  ⚠ No CDN URL for: {m!r}'))

        self.stdout.write(self.style.SUCCESS(
            f'\n✓ Done — {updated} items updated, {len(missing)} skipped.'
        ))
