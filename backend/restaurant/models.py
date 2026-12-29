"""
Restaurant models — Bloom Addis Hotel
Expanded to include: Outlets, Named Menus, Variants, Modifier Groups,
Combos, Price Rules, Promotions, Reservations, Combined Tables,
Kitchen Stations, KDS routing, Room Service tracking.
All new models carry safe defaults for backward compatibility.
"""
from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator

User = get_user_model()


# ─────────────────────────────────────────────────────────────────────────────
#  OUTLET
# ─────────────────────────────────────────────────────────────────────────────
class Outlet(models.Model):
    TYPE_CHOICES = [
        ('restaurant',   'Restaurant'),
        ('bar',          'Bar'),
        ('cafe',         'Café'),
        ('pool',         'Pool'),
        ('room_service', 'Room Service'),
        ('banquet',      'Banquet'),
    ]
    name        = models.CharField(max_length=100, unique=True)
    type        = models.CharField(max_length=20, choices=TYPE_CHOICES, default='restaurant')
    description = models.TextField(blank=True)
    capacity    = models.PositiveSmallIntegerField(default=0, help_text='Total seats')
    open_time   = models.TimeField(null=True, blank=True)
    close_time  = models.TimeField(null=True, blank=True)
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.get_type_display()})'


# ─────────────────────────────────────────────────────────────────────────────
#  CATEGORY  (unchanged — just add kitchen_station FK below after station def)
# ─────────────────────────────────────────────────────────────────────────────
class Category(models.Model):
    name        = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    icon        = models.CharField(max_length=50, blank=True)
    order       = models.PositiveSmallIntegerField(default=0)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', 'name']
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name


# ─────────────────────────────────────────────────────────────────────────────
#  NAMED MENU  (groups categories, assignable to outlets + schedules)
# ─────────────────────────────────────────────────────────────────────────────
class Menu(models.Model):
    """A named menu (e.g. 'Breakfast Menu', 'Pool Menu') groups categories."""
    name        = models.CharField(max_length=200, unique=True)
    description = models.TextField(blank=True)
    is_active   = models.BooleanField(default=True)
    categories  = models.ManyToManyField(Category, blank=True, related_name='menus')
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class MenuSchedule(models.Model):
    """Time window during which a Menu is active for an Outlet."""
    DAYS = [
        (0, 'Monday'), (1, 'Tuesday'), (2, 'Wednesday'),
        (3, 'Thursday'), (4, 'Friday'), (5, 'Saturday'), (6, 'Sunday'),
    ]
    menu       = models.ForeignKey(Menu, on_delete=models.CASCADE, related_name='schedules')
    outlet     = models.ForeignKey(Outlet, on_delete=models.CASCADE, related_name='menu_schedules')
    start_time = models.TimeField()
    end_time   = models.TimeField()
    # Store days as comma-separated integers "0,1,2" — simple, queryable
    days_of_week = models.CharField(max_length=20, default='0,1,2,3,4,5,6',
                                    help_text='Comma-separated day numbers 0=Mon … 6=Sun')
    is_default  = models.BooleanField(default=False,
                                      help_text='Fallback menu for the outlet when no schedule matches')
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['outlet', 'start_time']

    def __str__(self):
        return f'{self.menu.name} @ {self.outlet.name} {self.start_time}–{self.end_time}'


# ─────────────────────────────────────────────────────────────────────────────
#  MENU ITEM
# ─────────────────────────────────────────────────────────────────────────────
class MenuItem(models.Model):
    STATUS_CHOICES = [
        ('available',    'Available'),
        ('out_of_stock', 'Out of Stock'),
    ]
    SPICE_CHOICES = [
        ('',       'Not specified'),
        ('mild',   'Mild'),
        ('medium', 'Medium'),
        ('hot',    'Hot'),
        ('extra',  'Extra Hot'),
    ]

    category    = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='items')
    name        = models.CharField(max_length=200)
    name_am     = models.CharField(max_length=200, blank=True, help_text='Amharic translation')
    description = models.TextField(blank=True)
    description_am = models.TextField(blank=True, help_text='Amharic description')
    price       = models.DecimalField(max_digits=8, decimal_places=2)
    image       = models.ImageField(upload_to='restaurant/menu/', null=True, blank=True)
    image_url_external = models.URLField(max_length=500, blank=True, default='')
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')
    is_featured = models.BooleanField(default=False)

    calories    = models.PositiveSmallIntegerField(null=True, blank=True)
    prep_time   = models.PositiveSmallIntegerField(null=True, blank=True, help_text='Minutes')
    spice_level = models.CharField(max_length=10, choices=SPICE_CHOICES, default='', blank=True)
    dietary_tags = models.CharField(max_length=200, blank=True, default='')
    allergens    = models.CharField(max_length=300, blank=True, default='')
    sort_order   = models.PositiveSmallIntegerField(default=0)

    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['category', 'sort_order', 'name']

    def __str__(self):
        return f'{self.name} ({self.category.name})'


# ─────────────────────────────────────────────────────────────────────────────
#  VARIANTS  (size/portion options per item)
# ─────────────────────────────────────────────────────────────────────────────
class ItemVariant(models.Model):
    menu_item  = models.ForeignKey(MenuItem, on_delete=models.CASCADE, related_name='variants')
    label      = models.CharField(max_length=50, help_text='e.g. Small / Medium / Large')
    price      = models.DecimalField(max_digits=8, decimal_places=2,
                                     validators=[MinValueValidator(0)])
    is_active  = models.BooleanField(default=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'label']
        unique_together = [('menu_item', 'label')]

    def __str__(self):
        return f'{self.menu_item.name} — {self.label} (${self.price})'


# ─────────────────────────────────────────────────────────────────────────────
#  MODIFIER GROUPS & MODIFIERS
# ─────────────────────────────────────────────────────────────────────────────
class ModifierGroup(models.Model):
    menu_item   = models.ForeignKey(MenuItem, on_delete=models.CASCADE,
                                    related_name='modifier_groups')
    name        = models.CharField(max_length=100, help_text='e.g. Extras, Sides')
    required    = models.BooleanField(default=False)
    min_select  = models.PositiveSmallIntegerField(default=0)
    max_select  = models.PositiveSmallIntegerField(default=1)
    sort_order  = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'name']

    def __str__(self):
        return f'{self.menu_item.name} → {self.name}'


class Modifier(models.Model):
    group       = models.ForeignKey(ModifierGroup, on_delete=models.CASCADE,
                                    related_name='modifiers')
    name        = models.CharField(max_length=100)
    price_delta = models.DecimalField(max_digits=8, decimal_places=2, default=0,
                                      help_text='Price adjustment (positive, negative, or zero)')
    is_active   = models.BooleanField(default=True)
    sort_order  = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'name']

    def __str__(self):
        sign = '+' if self.price_delta >= 0 else ''
        return f'{self.name} ({sign}{self.price_delta})'


# ─────────────────────────────────────────────────────────────────────────────
#  COMBOS & PACKAGES
# ─────────────────────────────────────────────────────────────────────────────
class Combo(models.Model):
    name        = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    image       = models.ImageField(upload_to='restaurant/combos/', null=True, blank=True)
    price       = models.DecimalField(max_digits=8, decimal_places=2,
                                      validators=[MinValueValidator(0)])
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} (${self.price})'


class ComboItem(models.Model):
    combo      = models.ForeignKey(Combo, on_delete=models.CASCADE, related_name='components')
    menu_item  = models.ForeignKey(MenuItem, on_delete=models.CASCADE)
    variant    = models.ForeignKey(ItemVariant, null=True, blank=True, on_delete=models.SET_NULL)
    quantity   = models.PositiveSmallIntegerField(default=1)
    is_substitutable = models.BooleanField(default=False)

    class Meta:
        ordering = ['menu_item__name']

    def __str__(self):
        return f'{self.quantity}x {self.menu_item.name} in {self.combo.name}'


# ─────────────────────────────────────────────────────────────────────────────
#  PRICE RULES  (outlet-specific / happy-hour overrides)
# ─────────────────────────────────────────────────────────────────────────────
class PriceRule(models.Model):
    RULE_TYPE_CHOICES = [
        ('outlet_override', 'Outlet Override'),
        ('happy_hour',      'Happy Hour'),
    ]
    DAY_CHOICES = [(i, d) for i, d in enumerate(
        ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'])]

    menu_item   = models.ForeignKey(MenuItem, on_delete=models.CASCADE,
                                    related_name='price_rules')
    outlet      = models.ForeignKey(Outlet, null=True, blank=True,
                                    on_delete=models.CASCADE, related_name='price_rules',
                                    help_text='Null = applies to all outlets')
    rule_type   = models.CharField(max_length=20, choices=RULE_TYPE_CHOICES)
    price       = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True,
                                      help_text='Override price (mutually exclusive with discount_pct)')
    discount_pct = models.PositiveSmallIntegerField(null=True, blank=True,
                                                    help_text='Percentage discount 0-100')
    start_time  = models.TimeField()
    end_time    = models.TimeField()
    days_of_week = models.CharField(max_length=20, default='0,1,2,3,4,5,6')
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['menu_item', 'rule_type']

    def __str__(self):
        return f'{self.menu_item.name} — {self.rule_type}'


# ─────────────────────────────────────────────────────────────────────────────
#  PROMOTIONS
# ─────────────────────────────────────────────────────────────────────────────
class Promotion(models.Model):
    DISCOUNT_TYPE_CHOICES = [
        ('percentage',   'Percentage'),
        ('fixed_amount', 'Fixed Amount'),
        ('bogo',         'Buy One Get One'),
    ]
    name            = models.CharField(max_length=200)
    discount_type   = models.CharField(max_length=20, choices=DISCOUNT_TYPE_CHOICES)
    discount_value  = models.DecimalField(max_digits=8, decimal_places=2,
                                          validators=[MinValueValidator(0)])
    code            = models.CharField(max_length=50, blank=True, unique=True,
                                       null=True, help_text='Optional redemption code')
    valid_from      = models.DateField()
    valid_until     = models.DateField()
    max_usage       = models.PositiveIntegerField(default=0,
                                                  help_text='0 = unlimited')
    usage_count     = models.PositiveIntegerField(default=0, editable=False)
    is_active       = models.BooleanField(default=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-valid_from']

    def __str__(self):
        return f'{self.name} ({self.discount_type})'


# ─────────────────────────────────────────────────────────────────────────────
#  RESTAURANT TABLE  (extended with outlet + floor plan)
# ─────────────────────────────────────────────────────────────────────────────
class RestaurantTable(models.Model):
    STATUS_CHOICES = [
        ('available', 'Available'),
        ('occupied',  'Occupied'),
        ('reserved',  'Reserved'),
    ]
    SHAPE_CHOICES = [
        ('round',     'Round'),
        ('square',    'Square'),
        ('rectangle', 'Rectangle'),
    ]

    number   = models.PositiveSmallIntegerField(unique=True)
    seats    = models.PositiveSmallIntegerField(default=2)
    status   = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')
    outlet   = models.ForeignKey(Outlet, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name='tables')
    qr_image = models.ImageField(upload_to='restaurant/qr/', null=True, blank=True)
    note     = models.CharField(max_length=200, blank=True)

    # Floor plan positioning (percentages 0-100)
    pos_x    = models.FloatField(default=10.0, help_text='% from left')
    pos_y    = models.FloatField(default=10.0, help_text='% from top')
    shape    = models.CharField(max_length=20, choices=SHAPE_CHOICES, default='square')
    width    = models.FloatField(default=8.0,  help_text='Canvas units')
    height   = models.FloatField(default=8.0,  help_text='Canvas units')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['number']

    def __str__(self):
        return f'Table {self.number} ({self.seats} seats) — {self.status}'

    @property
    def qr_url(self):
        from django.conf import settings
        base = getattr(settings, 'RESTAURANT_BASE_URL', 'http://localhost:5173')
        return f'{base}/restaurant/table/{self.number}'


# ─────────────────────────────────────────────────────────────────────────────
#  COMBINED TABLES
# ─────────────────────────────────────────────────────────────────────────────
class CombinedTable(models.Model):
    tables     = models.ManyToManyField(RestaurantTable, related_name='combinations')
    name       = models.CharField(max_length=100, blank=True)
    total_seats = models.PositiveSmallIntegerField(default=0)
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Combined Table — {self.total_seats} seats'


# ─────────────────────────────────────────────────────────────────────────────
#  TABLE RESERVATIONS
# ─────────────────────────────────────────────────────────────────────────────
class TableReservation(models.Model):
    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('seated',    'Seated'),
        ('no_show',   'No Show'),
    ]
    tables           = models.ManyToManyField(RestaurantTable, related_name='reservations')
    reservation_date = models.DateField()
    reservation_time = models.TimeField()
    party_size       = models.PositiveSmallIntegerField(default=1)
    guest_name       = models.CharField(max_length=200)
    guest_phone      = models.CharField(max_length=30, blank=True)
    special_requests = models.TextField(blank=True)
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES,
                                        default='pending')
    outlet           = models.ForeignKey(Outlet, null=True, blank=True,
                                         on_delete=models.SET_NULL,
                                         related_name='reservations')
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['reservation_date', 'reservation_time']

    def __str__(self):
        return (f'Reservation — {self.guest_name} '
                f'{self.reservation_date} {self.reservation_time} [{self.status}]')


# ─────────────────────────────────────────────────────────────────────────────
#  KITCHEN STATIONS
# ─────────────────────────────────────────────────────────────────────────────
class KitchenStation(models.Model):
    name        = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    colour      = models.CharField(max_length=7, default='#6b7280',
                                   help_text='Hex colour for KDS header')
    is_active   = models.BooleanField(default=True)
    categories  = models.ManyToManyField(Category, blank=True,
                                         related_name='kitchen_station')
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


# ─────────────────────────────────────────────────────────────────────────────
#  ORDER  (extended with order_type, outlet, priority, folio)
# ─────────────────────────────────────────────────────────────────────────────
class Order(models.Model):
    STATUS_CHOICES = [
        ('new',       'New'),
        ('pending',   'Pending'),
        ('preparing', 'Preparing'),
        ('ready',     'Ready'),
        ('served',    'Served'),
        ('paid',      'Paid'),
        ('cancelled', 'Cancelled'),
    ]
    PAYMENT_METHOD_CHOICES = [
        ('cash',        'Cash'),
        ('card',        'Card'),
        ('mobile',      'Mobile Payment'),
        ('room_charge', 'Room Charge'),
    ]
    ORDER_TYPE_CHOICES = [
        ('dine_in',      'Dine-in'),
        ('takeaway',     'Takeaway'),
        ('room_service', 'Room Service'),
        ('pool_service', 'Pool Service'),
        ('banquet',      'Banquet'),
    ]

    table         = models.ForeignKey(RestaurantTable, null=True, blank=True,
                                      on_delete=models.SET_NULL, related_name='orders')
    table_number  = models.PositiveSmallIntegerField(null=True, blank=True)
    combined_table = models.ForeignKey(CombinedTable, null=True, blank=True,
                                       on_delete=models.SET_NULL, related_name='orders')
    outlet        = models.ForeignKey(Outlet, null=True, blank=True,
                                      on_delete=models.SET_NULL, related_name='orders')
    order_type    = models.CharField(max_length=20, choices=ORDER_TYPE_CHOICES,
                                     default='dine_in')
    customer_name = models.CharField(max_length=200, blank=True)
    customer_phone = models.CharField(max_length=30, blank=True)
    status        = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES,
                                      blank=True)
    notes         = models.TextField(blank=True)

    # Room service fields
    room_number       = models.CharField(max_length=20, blank=True)
    folio_number      = models.CharField(max_length=50, blank=True)
    requested_delivery_time = models.DateTimeField(null=True, blank=True)
    delivery_status   = models.CharField(max_length=30, blank=True,
                                         choices=[
                                             ('ordered',          'Ordered'),
                                             ('preparing',        'Preparing'),
                                             ('out_for_delivery', 'Out for Delivery'),
                                             ('delivered',        'Delivered'),
                                         ])
    dispatch_at   = models.DateTimeField(null=True, blank=True)
    delivered_at  = models.DateTimeField(null=True, blank=True)

    # Pool / zone service
    zone_identifier = models.CharField(max_length=50, blank=True,
                                       help_text='Pool zone or lounger number')
    # Banquet
    event_name    = models.CharField(max_length=200, blank=True)
    pax_count     = models.PositiveSmallIntegerField(null=True, blank=True)

    # Priority
    is_priority   = models.BooleanField(default=False)
    priority_reason = models.CharField(max_length=200, blank=True)

    # Cover count (dine-in)
    covers        = models.PositiveSmallIntegerField(default=0)

    subtotal      = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax           = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total         = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    promotion     = models.ForeignKey(Promotion, null=True, blank=True,
                                      on_delete=models.SET_NULL, related_name='orders')

    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        tbl = f'Table {self.table_number}' if self.table_number else self.order_type
        return f'Order #{self.pk} — {tbl} [{self.status}]'

    def recalculate_totals(self):
        from decimal import Decimal
        subtotal = sum(item.subtotal for item in self.items.all())
        tax      = subtotal * Decimal('0.15')
        self.subtotal = round(subtotal, 2)
        self.tax      = round(tax, 2)
        self.total    = round(subtotal + tax - self.discount_amount, 2)
        self.save(update_fields=['subtotal', 'tax', 'total'])


# ─────────────────────────────────────────────────────────────────────────────
#  ORDER ITEM  (extended with variant + modifier snapshot)
# ─────────────────────────────────────────────────────────────────────────────
class OrderItem(models.Model):
    order       = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    menu_item   = models.ForeignKey(MenuItem, on_delete=models.PROTECT,
                                    related_name='order_items')
    variant_label = models.CharField(max_length=50, blank=True,
                                     help_text='Snapshot of chosen variant label')
    item_name   = models.CharField(max_length=200)
    unit_price  = models.DecimalField(max_digits=8, decimal_places=2)
    quantity    = models.PositiveSmallIntegerField(default=1)
    subtotal    = models.DecimalField(max_digits=10, decimal_places=2)
    notes       = models.CharField(max_length=200, blank=True)

    # Modifier snapshot: JSON-like comma-separated "Name(+delta)" strings
    modifiers_snapshot = models.CharField(max_length=500, blank=True)

    # KDS routing
    kitchen_station = models.ForeignKey(KitchenStation, null=True, blank=True,
                                        on_delete=models.SET_NULL,
                                        related_name='order_items')
    station_status  = models.CharField(max_length=20, blank=True,
                                       choices=[
                                           ('queued',    'Queued'),
                                           ('preparing', 'Preparing'),
                                           ('ready',     'Ready'),
                                       ])
    station_start_at = models.DateTimeField(null=True, blank=True)
    station_ready_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        self.subtotal = self.unit_price * self.quantity
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.quantity}x {self.item_name} @ {self.unit_price}'


# ─────────────────────────────────────────────────────────────────────────────
#  TRAY COLLECTION  (room service)
# ─────────────────────────────────────────────────────────────────────────────
class TrayCollection(models.Model):
    order        = models.ForeignKey(Order, on_delete=models.CASCADE,
                                     related_name='tray_collections')
    collected_at = models.DateTimeField()
    collected_by = models.ForeignKey(User, null=True, blank=True,
                                     on_delete=models.SET_NULL)
    notes        = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ['-collected_at']

    def __str__(self):
        return f'Tray collected — Order #{self.order_id}'


# ─────────────────────────────────────────────────────────────────────────────
#  PRIORITY LOG
# ─────────────────────────────────────────────────────────────────────────────
class PriorityLog(models.Model):
    order      = models.ForeignKey(Order, on_delete=models.CASCADE,
                                   related_name='priority_logs')
    set_by     = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    is_set     = models.BooleanField()
    reason     = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        action = 'Set' if self.is_set else 'Cleared'
        return f'Priority {action} — Order #{self.order_id}'


# ─────────────────────────────────────────────────────────────────────────────
#  RESTAURANT CONFIGURATION  (unchanged)
# ─────────────────────────────────────────────────────────────────────────────
class RestaurantConfiguration(models.Model):
    restaurant_name = models.CharField(max_length=200, default='Bloom Addis Restaurant')
    capacity = models.IntegerField(default=100)
    phone = models.CharField(max_length=20, default='+251911123456')
    email = models.EmailField(default='restaurant@bloomaddis.com')
    description = models.TextField(blank=True)
    breakfast_start = models.TimeField(default='06:00')
    breakfast_end   = models.TimeField(default='10:00')
    lunch_start     = models.TimeField(default='12:00')
    lunch_end       = models.TimeField(default='15:00')
    dinner_start    = models.TimeField(default='18:00')
    dinner_end      = models.TimeField(default='22:00')
    bar_start       = models.TimeField(default='16:00')
    bar_end         = models.TimeField(default='00:00')
    reservations_enabled    = models.BooleanField(default=True)
    walk_in_enabled         = models.BooleanField(default=True)
    takeaway_enabled        = models.BooleanField(default=True)
    delivery_enabled        = models.BooleanField(default=False)
    max_party_size          = models.IntegerField(default=12)
    min_advance_booking     = models.IntegerField(default=2)
    service_charge_enabled  = models.BooleanField(default=True)
    service_charge_rate     = models.IntegerField(default=10)
    vat_enabled             = models.BooleanField(default=True)
    vat_rate                = models.IntegerField(default=15)
    tips_enabled            = models.BooleanField(default=True)
    happy_hour_enabled      = models.BooleanField(default=False)
    happy_hour_start        = models.TimeField(default='17:00')
    happy_hour_end          = models.TimeField(default='19:00')
    happy_hour_discount     = models.IntegerField(default=20)
    qr_menu_enabled         = models.BooleanField(default=True)
    digital_menu_enabled    = models.BooleanField(default=True)
    print_menu_available    = models.BooleanField(default=True)
    show_allergen_info      = models.BooleanField(default=True)
    show_dietary_options    = models.BooleanField(default=True)
    kds_enabled             = models.BooleanField(default=True)
    auto_print_orders       = models.BooleanField(default=True)
    kitchen_printer_ip      = models.GenericIPAddressField(null=True, blank=True)
    low_stock_alert_enabled = models.BooleanField(default=True)
    low_stock_threshold     = models.IntegerField(default=10)
    min_waiters_per_shift   = models.IntegerField(default=3)
    min_chefs_per_shift     = models.IntegerField(default=2)
    tables_per_waiter       = models.IntegerField(default=5)
    haccp_enabled           = models.BooleanField(default=True)
    temperature_logging     = models.BooleanField(default=True)
    sanitation_checks_enabled = models.BooleanField(default=True)
    food_expiry_tracking    = models.BooleanField(default=True)
    updated_at              = models.DateTimeField(auto_now=True)
    updated_by              = models.ForeignKey(User, on_delete=models.SET_NULL,
                                                null=True, blank=True)

    class Meta:
        verbose_name = 'Restaurant Configuration'
        verbose_name_plural = 'Restaurant Configurations'

    def __str__(self):
        return f'{self.restaurant_name} Configuration'
