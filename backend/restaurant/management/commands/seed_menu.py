"""
Management command: seed_menu
Seeds full restaurant data:
  - 7 Categories
  - 50 Menu Items (with calories, prep_time, spice_level, dietary_tags, allergens, image URLs)
  - 3 Outlets
  - 4 Named Menus & Menu Schedules
  - Item Variants (sizes/portions)
  - Modifier Groups & Modifiers (add-ons/customisations)
  - Combos & Combo Items
  - Pricing Rules (happy-hour & outlet rules)
  - Promotions (discount codes, BOGO, fixed off)
  - 12 Restaurant Tables

Usage:
    python manage.py seed_menu            # add/update without wiping
    python manage.py seed_menu --reset    # wipe restaurant catalog and re-seed
"""
from datetime import date, time, timedelta
from decimal import Decimal
import urllib.request
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from restaurant.models import (
    Category, MenuItem, RestaurantTable,
    Outlet, Menu, MenuSchedule,
    ItemVariant, ModifierGroup, Modifier,
    Combo, ComboItem, PriceRule, Promotion,
)


CATEGORIES = [
    {'name': 'Breakfast',   'icon': '☕',  'order': 1, 'description': 'Morning favourites served 6:30 – 11:00 AM'},
    {'name': 'Starters',    'icon': '🥗',  'order': 2, 'description': 'Light bites, soups, and sharers'},
    {'name': 'Main Course', 'icon': '🍽️', 'order': 3, 'description': 'Ethiopian classics and continental dishes'},
    {'name': 'Grills',      'icon': '🔥',  'order': 4, 'description': 'Charcoal-grilled meats from the Bloom Terrace'},
    {'name': 'Vegan',       'icon': '🌿',  'order': 5, 'description': 'Plant-based dishes made with local produce'},
    {'name': 'Desserts',    'icon': '🍮',  'order': 6, 'description': 'Traditional sweets and artisan pastries'},
    {'name': 'Beverages',   'icon': '🥤',  'order': 7, 'description': 'Hot drinks, fresh juices, and signature cocktails'},
]

# (category, name, desc, price, featured, photo_id, calories, prep_time, spice, dietary_tags, allergens)
ITEMS = [
    # ── Breakfast (7) ────────────────────────────────────────────────────────────
    ('Breakfast', 'Ful Medames',
     'Slow-cooked fava beans with spiced butter, a boiled egg, and warm injera',
     12.00, True,  'photo-1543339308-43e59d6b73a6', 480, 15, 'mild', 'halal', 'eggs,dairy'),
    ('Breakfast', 'Firfir',
     'Shredded injera sautéed in rich berbere sauce with clarified butter',
     14.00, False, 'photo-1567620905732-2d1ec7ab7445', 520, 15, 'medium', 'halal', 'dairy'),
    ('Breakfast', 'Chechebsa',
     'Layered flatbread with mitmita spice and honey butter — a Harar classic',
     11.00, False, 'photo-1504674900247-0877df9cc836', 460, 12, 'mild', 'vegetarian,halal', 'gluten,dairy'),
    ('Breakfast', 'Eggs Benedict',
     'Two poached eggs on toasted sourdough with hollandaise and smoked salmon',
     16.00, False, 'photo-1509722747041-616f39b57569', 540, 18, '', '', 'eggs,dairy,gluten'),
    ('Breakfast', 'Addis Fruit Platter',
     'Seasonal Ethiopian fruits — mango, papaya, avocado, and passion fruit with honey',
     10.00, False, 'photo-1490474418585-ba9bad8fd0ea', 240, 10, '', 'vegetarian,gluten_free,nut_free', ''),
    ('Breakfast', 'Genfo Porridge',
     'Traditional roasted barley porridge served with spiced kibbe butter and berbere',
     11.50, False, 'photo-1517673132405-a56a62b18caf', 430, 15, 'mild', 'vegetarian,halal', 'gluten,dairy'),
    ('Breakfast', 'Kategna Crispy Injera',
     'Toasted crispy injera brushed with spiced nitir kibbe and mitmita',
     9.50,  False, 'photo-1565299624946-b28f40a0ae38', 350, 10, 'medium', 'vegetarian,halal', 'dairy'),

    # ── Starters (7) ─────────────────────────────────────────────────────────────
    ('Starters', 'Sambusa (3 pcs)',
     'Crispy pastry triangles filled with spiced lentils and caramelised onion',
     9.00,  False, 'photo-1601050690117-94f5f6fa8bd7', 380, 12, 'mild', 'vegan,halal', 'gluten'),
    ('Starters', 'Tibs Appetiser',
     'Bite-sized sautéed beef with rosemary, jalapeño, and a dipping sauce',
     13.00, True,  'photo-1544025162-d76694265947', 410, 15, 'medium', 'halal,gluten_free', ''),
    ('Starters', 'Shiro Dip',
     'Smooth chickpea flour stew with garlic butter, served with injera strips',
     8.00,  False, 'photo-1612929633738-8fe44f7ec841', 310, 12, 'mild', 'vegetarian,halal', 'dairy'),
    ('Starters', 'Avocado Salad',
     'Sliced local avocado, tomato, red onion, chilli, and lemon dressing',
     11.00, False, 'photo-1512621776951-a57141f2eefd', 290, 10, '', 'vegan,gluten_free,nut_free', ''),
    ('Starters', 'Azifa Lentil Salad',
     'Chilled green lentils tossed with mustard seed, jalapeño, and shallots',
     9.50,  False, 'photo-1546069901-ba9599a7e63c', 260, 10, 'mild', 'vegan,gluten_free', 'mustard'),
    ('Starters', 'Tomato Fitfit',
     'Fresh diced tomatoes, red onion, and green chilli tossed with torn injera',
     8.50,  False, 'photo-1540189549336-e6e99c3679fe', 280, 10, 'mild', 'vegan,halal', ''),
    ('Starters', 'Spiced Beef Carpaccio',
     'Thinly sliced seared beef tenderloin with mitmita oil and wild rocket',
     15.00, False, 'photo-1544025162-d76694265947', 320, 12, 'mild', 'halal,gluten_free', ''),

    # ── Main Course (9) ──────────────────────────────────────────────────────────
    ('Main Course', 'Doro Wat',
     "Ethiopia's signature chicken stew in berbere sauce with a boiled egg on injera",
     28.00, True,  'photo-1574484284002-952d92456975', 740, 25, 'hot', 'halal,gluten_free', 'eggs,dairy'),
    ('Main Course', 'Tibs Firfir',
     'Sautéed lamb cubes with rosemary, jalapeño, and torn injera',
     32.00, True,  'photo-1529193591184-b1d58069ecdd', 690, 22, 'medium', 'halal,gluten_free', 'dairy'),
    ('Main Course', 'Kitfo',
     'Ethiopian steak tartare — minced beef with mitmita and kibbe, served rare or cooked',
     35.00, True,  'photo-1558030006-450675393462', 640, 18, 'extra', 'halal,gluten_free', 'dairy'),
    ('Main Course', 'Grilled Nile Perch',
     'Whole fillet grilled with lemon-herb butter, seasonal vegetables, and saffron rice',
     38.00, False, 'photo-1519708227418-c8fd9a32b7a2', 560, 25, '', 'halal,gluten_free', 'dairy'),
    ('Main Course', 'Lamb Alicha',
     'Mild lamb stew with turmeric, ginger, and fresh herbs — served with injera',
     30.00, False, 'photo-1547592180-85f173990554', 650, 25, 'mild', 'halal,gluten_free', 'dairy'),
    ('Main Course', 'Pasta Arrabiata',
     'Penne in a fiery tomato-chilli sauce with fresh basil and parmesan',
     20.00, False, 'photo-1555949258-eb67b1ef0ceb', 580, 18, 'medium', 'vegetarian', 'gluten,dairy'),
    ('Main Course', 'Bozena Shiro',
     'Rich spiced chickpea stew simmered with tender diced beef and kibbe',
     24.00, False, 'photo-1585937421612-70a008356fbe', 610, 20, 'medium', 'halal,gluten_free', 'dairy'),
    ('Main Course', 'Zilzil Tibs',
     'Strips of tender prime beef pan-seared with onions, garlic, and awaze sauce',
     33.00, True,  'photo-1544025162-d76694265947', 670, 20, 'medium', 'halal,gluten_free', ''),
    ('Main Course', 'Key Wat (Spicy Beef Stew)',
     'Slow-braised beef cubes in rich berbere, cardamom, and spiced butter',
     29.00, False, 'photo-1574484284002-952d92456975', 710, 25, 'hot', 'halal,gluten_free', 'dairy'),

    # ── Grills (7) ───────────────────────────────────────────────────────────────
    ('Grills', '250g Beef Tenderloin',
     'AAA-grade tenderloin, charcoal-grilled to order with roasted potatoes and chimichurri',
     45.00, True,  'photo-1546964124-0cce460f38ef', 720, 25, '', 'halal,gluten_free', ''),
    ('Grills', 'Mixed Grill Platter',
     'Beef skewer, lamb chop, chicken breast, and tibs — served with injera and salad',
     55.00, True,  'photo-1555939594-58d7cb561ad1', 1050, 30, 'mild', 'halal,gluten_free', ''),
    ('Grills', 'Grilled Chicken Half',
     'Free-range chicken marinated in berbere yoghurt, grilled over charcoal',
     26.00, False, 'photo-1527477396000-e27163b481c2', 590, 25, 'medium', 'halal,gluten_free', 'dairy'),
    ('Grills', 'Lamb Chops (3 pcs)',
     'Rosemary-marinated chops, charcoal-grilled with roasted root vegetables',
     42.00, False, 'photo-1544025162-d76694265947', 680, 22, '', 'halal,gluten_free', ''),
    ('Grills', 'Shekla Tibs (Clay Pot)',
     'Sizzling marinated beef served over live embers in a traditional clay pot',
     36.00, True,  'photo-1555939594-58d7cb561ad1', 740, 22, 'medium', 'halal,gluten_free', ''),
    ('Grills', 'Peri-Peri Chicken Skewers',
     'Charcoal-grilled chicken brochettes glazed with Ethiopian bird-eye chilli',
     24.00, False, 'photo-1527477396000-e27163b481c2', 510, 20, 'hot', 'halal,gluten_free', ''),
    ('Grills', 'Grilled Tilapia Whole',
     'Lake Ziway whole tilapia marinated with garlic, lemon, and mitmita',
     31.00, False, 'photo-1519708227418-c8fd9a32b7a2', 540, 25, 'mild', 'halal,gluten_free', ''),

    # ── Vegan (7) ────────────────────────────────────────────────────────────────
    ('Vegan', 'Vegetarian Beyaynetu',
     'A colourful combination of eight Ethiopian vegetable stews — the classic fasting plate',
     22.00, True,  'photo-1512621776951-a57141f2eefd', 580, 18, 'mild', 'vegan,halal,gluten_free', ''),
    ('Vegan', 'Misir Wat',
     'Spiced red lentil stew simmered with berbere and onion — served with injera',
     16.00, False, 'photo-1585937421612-70a008356fbe', 440, 15, 'medium', 'vegan,halal,gluten_free', ''),
    ('Vegan', 'Gomen',
     'Ethiopian collard greens sautéed with garlic, ginger, and chilli',
     14.00, False, 'photo-1518779578993-ec3579fee39f', 260, 12, 'mild', 'vegan,halal,gluten_free', ''),
    ('Vegan', 'Lentil Soup',
     'Yellow split peas slow-cooked with cumin and lemon — with fresh bread',
     12.00, False, 'photo-1547592166-23ac45744acd', 310, 12, '', 'vegan,halal', 'gluten'),
    ('Vegan', 'Kik Alicha',
     'Mild yellow split-pea stew cooked with turmeric, garlic, and olive oil',
     15.00, False, 'photo-1585937421612-70a008356fbe', 410, 15, '', 'vegan,halal,gluten_free', ''),
    ('Vegan', 'Atkilt Wat',
     'Slow-braised cabbage, carrots, and potatoes with turmeric and cumin',
     14.50, False, 'photo-1540420773420-3366772f4999', 320, 15, '', 'vegan,halal,gluten_free', ''),
    ('Vegan', 'Fasting Shiro Tegamino',
     'Bubbling clay-pot roasted chickpea stew with olive oil and green chilli',
     16.50, True,  'photo-1612929633738-8fe44f7ec841', 430, 15, 'mild', 'vegan,halal,gluten_free', ''),

    # ── Desserts (6) ─────────────────────────────────────────────────────────────
    ('Desserts', 'Buhe Honey Cake',
     'Ethiopian spiced honey cake with whipped cream and cardamom syrup',
     10.00, False, 'photo-1588195538326-c5b1e9f80a1b', 420, 10, '', 'vegetarian', 'gluten,dairy,eggs'),
    ('Desserts', 'Mango Sorbet',
     'Hand-churned local mango sorbet with a coconut tuile',
     8.00,  False, 'photo-1488900128323-21503983a07e', 210, 5, '', 'vegan,gluten_free', ''),
    ('Desserts', 'Crème Brûlée',
     'Classic vanilla custard with a caramelised sugar crust',
     11.00, False, 'photo-1470124182917-cc6e71b22ecc', 460, 10, '', 'vegetarian,gluten_free', 'dairy,eggs'),
    ('Desserts', 'Chocolate Fondant',
     'Warm dark chocolate cake with a molten centre and vanilla ice cream',
     13.00, True,  'photo-1606313564200-e75d5e30476c', 540, 15, '', 'vegetarian', 'gluten,dairy,eggs'),
    ('Desserts', 'Tiramisu Addis',
     'Mascarpone cream layered with Ethiopian Yirgacheffe espresso-soaked ladyfingers',
     12.00, False, 'photo-1571877227200-a0d98ea607e9', 490, 10, '', 'vegetarian', 'gluten,dairy,eggs'),
    ('Desserts', 'Baklava & Honey Pastry',
     'Crisp phyllo pastry layered with roasted pistachios and wildflower honey',
     9.50,  False, 'photo-1519676867240-f03562e64548', 390, 8, '', 'vegetarian', 'gluten,nuts,dairy'),

    # ── Beverages (7) ────────────────────────────────────────────────────────────
    ('Beverages', 'Traditional Coffee Ceremony',
     'Full Ethiopian ceremony — three rounds: abol, tona, and baraka with popcorn',
     18.00, True,  'photo-1495474472287-4d71bcdd2085', 40,  20, '', 'vegan,halal,gluten_free', ''),
    ('Beverages', 'Fresh Avocado Juice',
     'Blended Addis avocado with milk, sugar, and a hint of vanilla',
     9.00,  True,  'photo-1623065422902-30a2d299bbe4', 310, 6, '', 'vegetarian,gluten_free', 'dairy'),
    ('Beverages', 'Tej – Honey Wine',
     'Traditional Ethiopian honey mead, served chilled in a berele glass',
     14.00, False, 'photo-1474722883778-792e7990302f', 190, 3, '', 'vegan,gluten_free', ''),
    ('Beverages', 'Mango Lassi',
     'Chilled mango blended with yoghurt and a pinch of cardamom',
     8.00,  False, 'photo-1553361371-9b22f78e8b1d', 250, 5, '', 'vegetarian,halal,gluten_free', 'dairy'),
    ('Beverages', 'Addis Sunrise Cocktail',
     'Passion fruit, mango, grenadine, and soda — non-alcoholic signature drink',
     12.00, False, 'photo-1560508180-03f285f67ded', 180, 5, '', 'vegan,halal,gluten_free', ''),
    ('Beverages', 'Mineral Water (500 ml)',
     'Chilled still or sparkling mineral water',
     3.00,  False, 'photo-1548839140-29a749e1cf4d', 0,   2, '', 'vegan,halal,gluten_free', ''),
    ('Beverages', 'Spiced Ethiopian Tea (Shai)',
     'Black tea brewed with fresh cinnamon, cloves, and cardamom',
     5.00,  False, 'photo-1544787219-7f47ccb76574', 25,  5, '', 'vegan,halal,gluten_free', ''),
]

TABLES = [
    {'number': 1,  'seats': 2, 'note': 'Window seat — garden view'},
    {'number': 2,  'seats': 2, 'note': 'Window seat — garden view'},
    {'number': 3,  'seats': 4, 'note': 'Centre table'},
    {'number': 4,  'seats': 4, 'note': 'Centre table'},
    {'number': 5,  'seats': 4, 'note': 'Near entrance'},
    {'number': 6,  'seats': 6, 'note': 'Family table — corner'},
    {'number': 7,  'seats': 6, 'note': 'Family table — corner'},
    {'number': 8,  'seats': 8, 'note': 'Private dining alcove'},
    {'number': 9,  'seats': 2, 'note': 'Rooftop terrace'},
    {'number': 10, 'seats': 2, 'note': 'Rooftop terrace'},
    {'number': 11, 'seats': 4, 'note': 'Rooftop terrace'},
    {'number': 12, 'seats': 4, 'note': 'Rooftop terrace'},
]


class Command(BaseCommand):
    help = 'Seed 50 menu items with variants, modifiers, combos, pricing rules, promotions, menus, schedules, outlets, and tables.'

    def add_arguments(self, parser):
        parser.add_argument('--reset', action='store_true', help='Delete existing restaurant catalog before seeding.')
        parser.add_argument('--images', action='store_true', help='Download Unsplash images locally as well.')

    def _fetch_image(self, photo_id: str, item_name: str):
        url = f'https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w=800&q=75'
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (AddisBloom/1.0)'})
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = resp.read()
            filename = item_name.lower().replace(' ', '_').replace('/', '_')[:40] + '.jpg'
            return ContentFile(data, name=filename)
        except Exception as exc:
            self.stdout.write(self.style.WARNING(f'    ⚠ Image download failed for "{item_name}": {exc}'))
            return None

    def handle(self, *args, **options):
        if options['reset']:
            Promotion.objects.all().delete()
            PriceRule.objects.all().delete()
            ComboItem.objects.all().delete()
            Combo.objects.all().delete()
            Modifier.objects.all().delete()
            ModifierGroup.objects.all().delete()
            ItemVariant.objects.all().delete()
            MenuSchedule.objects.all().delete()
            Menu.objects.all().delete()
            MenuItem.objects.all().delete()
            Category.objects.all().delete()
            RestaurantTable.objects.all().delete()
            Outlet.objects.all().delete()
            self.stdout.write(self.style.WARNING('  ↳ Existing restaurant catalog wiped.'))

        # ── 1. Outlets ───────────────────────────────────────────────────────────
        main_outlet, _ = Outlet.objects.get_or_create(
            name='Main Dining Room',
            defaults={'type': 'dining', 'description': 'Signature Ethiopian & continental dining hall', 'is_active': True},
        )
        rooftop_outlet, _ = Outlet.objects.get_or_create(
            name='Bloom Rooftop Terrace',
            defaults={'type': 'bar', 'description': 'Charcoal grills, cocktails, and panoramic city views', 'is_active': True},
        )
        Outlet.objects.get_or_create(
            name='Poolside Lounge',
            defaults={'type': 'poolside', 'description': 'Light bites, juices, and coffee service', 'is_active': True},
        )

        # ── 2. Categories ────────────────────────────────────────────────────────
        cat_map: dict[str, Category] = {}
        for c in CATEGORIES:
            obj, _ = Category.objects.get_or_create(
                name=c['name'],
                defaults={'icon': c['icon'], 'order': c['order'], 'description': c['description']},
            )
            cat_map[obj.name] = obj

        # ── 3. 50 Menu Items ─────────────────────────────────────────────────────
        item_map: dict[str, MenuItem] = {}
        created_items = 0
        fetch_images = options.get('images', False)

        for idx, (cat_name, name, desc, price, featured, photo_id, cal, prep, spice, dietary, allergens) in enumerate(ITEMS, start=1):
            cat = cat_map[cat_name]
            ext_url = f'https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w=800&q=75'
            item, created = MenuItem.objects.update_or_create(
                name=name,
                category=cat,
                defaults={
                    'description':        desc,
                    'price':              Decimal(str(price)),
                    'status':             'available',
                    'is_featured':        featured,
                    'calories':           cal,
                    'prep_time':          prep,
                    'spice_level':        spice,
                    'dietary_tags':       dietary,
                    'allergens':          allergens,
                    'sort_order':         idx,
                    'image_url_external': ext_url,
                },
            )
            item_map[name] = item
            if created:
                created_items += 1
            if fetch_images and not item.image:
                img_file = self._fetch_image(photo_id, name)
                if img_file:
                    item.image.save(img_file.name, img_file, save=True)

        self.stdout.write(f'  Menu Items: {len(item_map)} total ({created_items} newly created).')

        # ── 4. Named Menus & Schedules ───────────────────────────────────────────
        breakfast_menu, _ = Menu.objects.get_or_create(
            name='Breakfast Menu',
            defaults={'description': 'Morning classics & fresh fruit platters', 'is_active': True},
        )
        breakfast_menu.categories.set([cat_map['Breakfast'], cat_map['Beverages']])

        all_day_menu, _ = Menu.objects.get_or_create(
            name='All-Day Dining Menu',
            defaults={'description': 'Complete Ethiopian & continental selection', 'is_active': True},
        )
        all_day_menu.categories.set(list(cat_map.values()))

        vegan_menu, _ = Menu.objects.get_or_create(
            name='Vegan & Fasting Menu',
            defaults={'description': '100% plant-based Ethiopian fasting specialities', 'is_active': True},
        )
        vegan_menu.categories.set([cat_map['Vegan'], cat_map['Starters'], cat_map['Beverages']])

        rooftop_menu, _ = Menu.objects.get_or_create(
            name='Rooftop Grill & Lounge',
            defaults={'description': 'Charcoal grills, starters, desserts & cocktails', 'is_active': True},
        )
        rooftop_menu.categories.set([cat_map['Starters'], cat_map['Grills'], cat_map['Desserts'], cat_map['Beverages']])

        MenuSchedule.objects.get_or_create(
            menu=breakfast_menu, outlet=main_outlet, start_time=time(6, 30), end_time=time(11, 0),
            defaults={'days_of_week': '0,1,2,3,4,5,6', 'is_default': False},
        )
        MenuSchedule.objects.get_or_create(
            menu=all_day_menu, outlet=main_outlet, start_time=time(0, 0), end_time=time(23, 59),
            defaults={'days_of_week': '0,1,2,3,4,5,6', 'is_default': True},
        )
        MenuSchedule.objects.get_or_create(
            menu=rooftop_menu, outlet=rooftop_outlet, start_time=time(12, 0), end_time=time(23, 30),
            defaults={'days_of_week': '0,1,2,3,4,5,6', 'is_default': True},
        )

        # ── 5. Variants (Sizes & Portions across all categories) ─────────────────
        variant_specs = [
            # Breakfast
            ('Ful Medames',                 [('Single Bowl', 12.00), ('Sharing Bowl (2 Guests)', 21.00)]),
            ('Firfir',                      [('Regular', 14.00), ('Large', 19.00)]),
            ('Eggs Benedict',               [('2 Eggs Standard', 16.00), ('3 Eggs Deluxe', 21.00)]),
            ('Addis Fruit Platter',         [('Personal', 10.00), ('Table Sharing', 18.00)]),
            # Starters
            ('Sambusa (3 pcs)',             [('3 Pieces', 9.00), ('6 Pieces', 16.00), ('12 Pieces Party', 29.00)]),
            ('Tibs Appetiser',              [('Small Plate', 13.00), ('Sharing Plate', 22.00)]),
            ('Avocado Salad',               [('Side Salad', 11.00), ('Main Bowl', 16.00)]),
            # Main Course
            ('Doro Wat',                    [('Half Portion', 20.00), ('Full Portion', 28.00), ('Family Platter', 48.00)]),
            ('Tibs Firfir',                 [('Regular', 32.00), ('Large', 42.00)]),
            ('Kitfo',                       [('Regular (180g)', 35.00), ('Large (280g)', 46.00)]),
            ('Grilled Nile Perch',          [('Single Fillet', 38.00), ('Whole Fish (For 2)', 68.00)]),
            ('Pasta Arrabiata',             [('Regular', 20.00), ('Large', 26.00)]),
            ('Zilzil Tibs',                 [('Regular', 33.00), ('Large', 44.00)]),
            # Grills
            ('250g Beef Tenderloin',        [('250g Standard', 45.00), ('350g Chef Cut', 58.00)]),
            ('Mixed Grill Platter',         [('For 2 Guests', 55.00), ('For 4 Guests', 98.00)]),
            ('Grilled Chicken Half',        [('Half Chicken', 26.00), ('Whole Chicken', 46.00)]),
            ('Lamb Chops (3 pcs)',          [('3 Chops', 42.00), ('5 Chops', 64.00)]),
            # Vegan
            ('Vegetarian Beyaynetu',        [('Single Plate', 22.00), ('Sharing for 2', 38.00)]),
            ('Misir Wat',                   [('Regular', 16.00), ('Large', 22.00)]),
            ('Lentil Soup',                 [('Cup', 8.00), ('Full Bowl', 12.00)]),
            # Desserts
            ('Mango Sorbet',                [('1 Scoop', 5.00), ('2 Scoops', 8.00), ('3 Scoops', 11.00)]),
            ('Chocolate Fondant',           [('Classic Single', 13.00), ('With Double Gelato', 17.00)]),
            # Beverages
            ('Traditional Coffee Ceremony', [('For 2 Guests', 18.00), ('For 4 Guests', 30.00)]),
            ('Fresh Avocado Juice',         [('Regular (350ml)', 9.00), ('Large (500ml)', 12.00)]),
            ('Tej – Honey Wine',            [('Single Berele (250ml)', 14.00), ('Carafe (750ml)', 36.00)]),
            ('Mango Lassi',                 [('Regular', 8.00), ('Large', 11.00)]),
            ('Mineral Water (500 ml)',      [('500 ml', 3.00), ('1 Litre', 5.50)]),
            ('Spiced Ethiopian Tea (Shai)', [('Cup', 5.00), ('Pot for 2', 9.00)]),
        ]
        for item_name, opts in variant_specs:
            mi = item_map.get(item_name)
            if not mi:
                continue
            for idx, (label, vprice) in enumerate(opts):
                ItemVariant.objects.get_or_create(
                    menu_item=mi, label=label,
                    defaults={'price': Decimal(str(vprice)), 'is_active': True, 'sort_order': idx},
                )

        # ── 6. Modifier Groups & Modifiers ───────────────────────────────────────
        def add_mod_group(item_name, grp_name, required, min_s, max_s, mods):
            mi = item_map.get(item_name)
            if not mi:
                return
            grp, _ = ModifierGroup.objects.get_or_create(
                menu_item=mi, name=grp_name,
                defaults={'required': required, 'min_select': min_s, 'max_select': max_s, 'sort_order': 0},
            )
            for idx, (m_name, delta) in enumerate(mods):
                Modifier.objects.get_or_create(
                    group=grp, name=m_name,
                    defaults={'price_delta': Decimal(str(delta)), 'is_active': True, 'sort_order': idx},
                )

        for bdish in ('Ful Medames', 'Firfir', 'Chechebsa', 'Eggs Benedict'):
            add_mod_group(bdish, 'Breakfast Extras', False, 0, 3, [
                ('Extra Boiled Egg', 1.50),
                ('Spiced Kibbe Butter', 2.00),
                ('Warm Teff Injera', 2.50),
            ])
        for starter in ('Sambusa (3 pcs)', 'Tibs Appetiser', 'Shiro Dip', 'Avocado Salad'):
            add_mod_group(starter, 'Dip & Spice Options', False, 0, 2, [
                ('Extra Awaze Sauce', 1.50),
                ('Fresh Green Chilli', 0.50),
                ('Grilled Flatbread', 2.00),
            ])
        for dish in ('Doro Wat', 'Tibs Firfir', 'Key Wat (Spicy Beef Stew)', 'Zilzil Tibs', 'Lamb Alicha', 'Bozena Shiro', 'Vegetarian Beyaynetu', 'Misir Wat'):
            add_mod_group(dish, 'Bread & Sides', False, 0, 3, [
                ('Extra Teff Injera', 2.50),
                ('Side Ayib (Fresh Cheese)', 3.50),
                ('Extra Boiled Egg', 1.50),
            ])
            add_mod_group(dish, 'Spice Preference', False, 0, 1, [
                ('Mild', 0.00),
                ('Medium', 0.00),
                ('Extra Hot (Mitmita)', 0.50),
            ])
        for steak in ('250g Beef Tenderloin', 'Lamb Chops (3 pcs)', 'Mixed Grill Platter', 'Shekla Tibs (Clay Pot)'):
            add_mod_group(steak, 'Grill Doneness', True, 1, 1, [
                ('Medium Rare', 0.00),
                ('Medium', 0.00),
                ('Well Done', 0.00),
            ])
            add_mod_group(steak, 'Sauces & Sides', False, 0, 3, [
                ('Peppercorn Sauce', 2.00),
                ('Awaze Dip', 1.50),
                ('Garlic Herb Butter', 1.50),
                ('Roasted Potatoes', 4.00),
            ])
        add_mod_group('Kitfo', 'Preparation Style', True, 1, 1, [
            ('Traditional (Raw)', 0.00),
            ('Leb-Leb (Lightly Warmed)', 0.00),
            ('Yebesele (Well Cooked)', 0.00),
        ])
        for drink in ('Fresh Avocado Juice', 'Mango Lassi', 'Addis Sunrise Cocktail', 'Spiced Ethiopian Tea (Shai)'):
            add_mod_group(drink, 'Customise Drink', False, 0, 2, [
                ('Extra Honey Drizzle', 1.00),
                ('Less Sugar', 0.00),
                ('Extra Ice', 0.00),
            ])
        for dessert in ('Buhe Honey Cake', 'Crème Brûlée', 'Chocolate Fondant', 'Tiramisu Addis'):
            add_mod_group(dessert, 'Dessert Toppings', False, 0, 2, [
                ('Scoop of Vanilla Gelato', 3.00),
                ('Whipped Cream', 1.50),
                ('Roasted Pistachios', 2.00),
            ])

        # ── 7. Combos ────────────────────────────────────────────────────────────
        combos_spec = [
            ('Ethiopian Feast for 2', 'Signature Doro Wat, Vegetarian Beyaynetu & 2 Fresh Avocado Juices', 58.00, [
                ('Doro Wat', 1), ('Vegetarian Beyaynetu', 1), ('Fresh Avocado Juice', 2),
            ]),
            ('Addis Morning Bundle', 'Ful Medames, Chechebsa & Traditional Coffee Ceremony', 34.00, [
                ('Ful Medames', 1), ('Chechebsa', 1), ('Traditional Coffee Ceremony', 1),
            ]),
            ('Rooftop Grill & Sip', '250g Beef Tenderloin, Sambusa (3 pcs) & Addis Sunrise Cocktail', 56.00, [
                ('250g Beef Tenderloin', 1), ('Sambusa (3 pcs)', 1), ('Addis Sunrise Cocktail', 1),
            ]),
            ('Plant-Based Tasting Combo', 'Vegetarian Beyaynetu, Misir Wat & Spiced Ethiopian Tea', 36.00, [
                ('Vegetarian Beyaynetu', 1), ('Misir Wat', 1), ('Spiced Ethiopian Tea (Shai)', 1),
            ]),
        ]
        for cname, cdesc, cprice, comps in combos_spec:
            combo, _ = Combo.objects.get_or_create(
                name=cname,
                defaults={'description': cdesc, 'price': Decimal(str(cprice)), 'is_active': True},
            )
            if combo.components.count() == 0:
                for iname, qty in comps:
                    mi = item_map.get(iname)
                    if mi:
                        ComboItem.objects.create(combo=combo, menu_item=mi, quantity=qty)

        # ── 8. Pricing Rules (Happy Hour & Outlet Specials) ──────────────────────
        for item_name, pct in [
            ('Addis Sunrise Cocktail', 20),
            ('Fresh Avocado Juice', 15),
            ('Sambusa (3 pcs)', 15),
            ('Tej – Honey Wine', 20),
        ]:
            mi = item_map.get(item_name)
            if mi:
                PriceRule.objects.get_or_create(
                    menu_item=mi, rule_type='happy_hour',
                    defaults={
                        'outlet': None,
                        'discount_pct': pct,
                        'start_time': time(0, 0),
                        'end_time': time(23, 59),
                        'days_of_week': '0,1,2,3,4,5,6',
                        'is_active': True,
                    },
                )

        # ── 9. Promotions ────────────────────────────────────────────────────────
        today = date.today()
        promos_spec = [
            ('Welcome Guest 15% Off', 'percentage', Decimal('15.00'), 'BLOOM15', 500),
            ('Weekend Grill $5 Off',  'fixed_amount', Decimal('5.00'), 'GRILL5', 200),
            ('Coffee Ceremony BOGO',  'bogo', Decimal('1.00'), 'COFFEE2X1', 100),
        ]
        for pname, ptype, pval, pcode, pmax in promos_spec:
            Promotion.objects.get_or_create(
                name=pname,
                defaults={
                    'discount_type': ptype,
                    'discount_value': pval,
                    'code': pcode,
                    'valid_from': today - timedelta(days=7),
                    'valid_until': today + timedelta(days=90),
                    'max_usage': pmax,
                    'is_active': True,
                },
            )

        # ── 10. Tables ───────────────────────────────────────────────────────────
        for t in TABLES:
            outlet = rooftop_outlet if t['number'] >= 9 else main_outlet
            RestaurantTable.objects.get_or_create(
                number=t['number'],
                defaults={'seats': t['seats'], 'note': t['note'], 'outlet': outlet},
            )

        self.stdout.write(self.style.SUCCESS('✓ Full restaurant seed (50 items + all options) complete.'))
