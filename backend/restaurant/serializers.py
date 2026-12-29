"""
Restaurant serializers — full expansion.
All existing serializers preserved unchanged for backward compatibility.
New serializers added below.
"""
from rest_framework import serializers
from .models import (
    Category, MenuItem, RestaurantTable, Order, OrderItem,
    Outlet, Menu, MenuSchedule,
    ItemVariant, ModifierGroup, Modifier,
    Combo, ComboItem, PriceRule, Promotion,
    CombinedTable, TableReservation,
    KitchenStation, TrayCollection, PriorityLog,
)


# ── helpers ───────────────────────────────────────────────────────────────────
def _build_image_url(obj, request):
    if obj.image_url_external:
        return obj.image_url_external
    if obj.image:
        if request:
            return request.build_absolute_uri(obj.image.url)
        from django.conf import settings
        import urllib.parse
        base = getattr(settings, 'RESTAURANT_BASE_URL', '')
        if base:
            parsed = urllib.parse.urlparse(base)
            return f'{parsed.scheme}://{parsed.hostname}:8000{obj.image.url}'
        return obj.image.url
    return None


# ─────────────────────────────────────────────────────────────────────────────
#  OUTLET
# ─────────────────────────────────────────────────────────────────────────────
class OutletSerializer(serializers.ModelSerializer):
    table_count = serializers.IntegerField(source='tables.count', read_only=True)

    class Meta:
        model  = Outlet
        fields = [
            'id', 'name', 'type', 'description', 'capacity',
            'open_time', 'close_time', 'is_active', 'table_count', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


# ─────────────────────────────────────────────────────────────────────────────
#  MENU (Named Menus)
# ─────────────────────────────────────────────────────────────────────────────
class MenuScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model  = MenuSchedule
        fields = ['id', 'menu', 'outlet', 'start_time', 'end_time',
                  'days_of_week', 'is_default', 'created_at']
        read_only_fields = ['id', 'created_at']


class MenuSerializer(serializers.ModelSerializer):
    schedules   = MenuScheduleSerializer(many=True, read_only=True)
    category_ids = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Category.objects.all(),
        source='categories', write_only=True, required=False,
    )
    categories  = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model  = Menu
        fields = ['id', 'name', 'description', 'is_active',
                  'category_ids', 'categories', 'schedules', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_categories(self, obj):
        return [{'id': c.id, 'name': c.name, 'icon': c.icon} for c in obj.categories.all()]

    def create(self, validated_data):
        cats = validated_data.pop('categories', [])
        menu = Menu.objects.create(**validated_data)
        menu.categories.set(cats)
        return menu

    def update(self, instance, validated_data):
        cats = validated_data.pop('categories', None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if cats is not None:
            instance.categories.set(cats)
        return instance


# ─────────────────────────────────────────────────────────────────────────────
#  CATEGORY  (unchanged + kitchen_station info)
# ─────────────────────────────────────────────────────────────────────────────
class CategorySerializer(serializers.ModelSerializer):
    item_count      = serializers.IntegerField(source='items.count', read_only=True)
    kitchen_station = serializers.SerializerMethodField()

    class Meta:
        model  = Category
        fields = ['id', 'name', 'description', 'icon', 'order',
                  'item_count', 'kitchen_station', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_kitchen_station(self, obj):
        ks = obj.kitchen_station.filter(is_active=True).first()
        if ks:
            return {'id': ks.id, 'name': ks.name, 'colour': ks.colour}
        return None


# ─────────────────────────────────────────────────────────────────────────────
#  VARIANTS
# ─────────────────────────────────────────────────────────────────────────────
class ItemVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model  = ItemVariant
        fields = ['id', 'menu_item', 'label', 'price', 'is_active', 'sort_order']
        read_only_fields = ['id']


# ─────────────────────────────────────────────────────────────────────────────
#  MODIFIERS
# ─────────────────────────────────────────────────────────────────────────────
class ModifierSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Modifier
        fields = ['id', 'group', 'name', 'price_delta', 'is_active', 'sort_order']
        read_only_fields = ['id']


class ModifierGroupSerializer(serializers.ModelSerializer):
    modifiers = ModifierSerializer(many=True, read_only=True)

    class Meta:
        model  = ModifierGroup
        fields = ['id', 'menu_item', 'name', 'required', 'min_select',
                  'max_select', 'sort_order', 'modifiers']
        read_only_fields = ['id']


# ─────────────────────────────────────────────────────────────────────────────
#  MENU ITEM  (extended with variants + modifier groups)
# ─────────────────────────────────────────────────────────────────────────────
class MenuItemSerializer(serializers.ModelSerializer):
    category_name     = serializers.CharField(source='category.name', read_only=True)
    image_url         = serializers.SerializerMethodField()
    dietary_tags_list = serializers.SerializerMethodField()
    allergens_list    = serializers.SerializerMethodField()
    variants          = ItemVariantSerializer(many=True, read_only=True)
    modifier_groups   = ModifierGroupSerializer(many=True, read_only=True)

    class Meta:
        model  = MenuItem
        fields = [
            'id', 'category', 'category_name', 'name', 'name_am',
            'description', 'description_am',
            'price', 'image', 'image_url', 'status', 'is_featured',
            'calories', 'prep_time', 'spice_level',
            'dietary_tags', 'dietary_tags_list',
            'allergens',    'allergens_list',
            'sort_order',
            'variants', 'modifier_groups',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_dietary_tags_list(self, obj) -> list:
        if not obj.dietary_tags:
            return []
        return [t.strip() for t in obj.dietary_tags.split(',') if t.strip()]

    def get_allergens_list(self, obj) -> list:
        if not obj.allergens:
            return []
        return [a.strip() for a in obj.allergens.split(',') if a.strip()]

    def get_image_url(self, obj):
        return _build_image_url(obj, self.context.get('request'))


# ─────────────────────────────────────────────────────────────────────────────
#  COMBOS
# ─────────────────────────────────────────────────────────────────────────────
class ComboItemSerializer(serializers.ModelSerializer):
    item_name    = serializers.CharField(source='menu_item.name', read_only=True)
    item_price   = serializers.DecimalField(source='menu_item.price',
                                            max_digits=8, decimal_places=2, read_only=True)
    variant_label = serializers.CharField(source='variant.label', read_only=True, default='')

    class Meta:
        model  = ComboItem
        fields = ['id', 'combo', 'menu_item', 'item_name', 'item_price',
                  'variant', 'variant_label', 'quantity', 'is_substitutable']
        read_only_fields = ['id']


class ComboSerializer(serializers.ModelSerializer):
    components       = ComboItemSerializer(many=True, read_only=True)
    components_input = serializers.ListField(
        child=serializers.DictField(), write_only=True, required=False
    )
    image_url        = serializers.SerializerMethodField()
    saving           = serializers.SerializerMethodField()

    class Meta:
        model  = Combo
        fields = ['id', 'name', 'description', 'image', 'image_url',
                  'price', 'is_active', 'components', 'components_input',
                  'saving', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def _sync_components(self, combo, components_data):
        combo.components.all().delete()
        for entry in components_data:
            menu_item_id = entry.get('menu_item')
            if not menu_item_id:
                continue
            qty = max(1, int(entry.get('quantity', 1) or 1))
            ComboItem.objects.create(
                combo=combo,
                menu_item_id=menu_item_id,
                quantity=qty,
                is_substitutable=bool(entry.get('is_substitutable', False)),
            )

    def create(self, validated_data):
        components_data = validated_data.pop('components_input', None)
        combo = super().create(validated_data)
        if components_data is not None:
            self._sync_components(combo, components_data)
        return combo

    def update(self, instance, validated_data):
        components_data = validated_data.pop('components_input', None)
        combo = super().update(instance, validated_data)
        if components_data is not None:
            self._sync_components(combo, components_data)
        return combo

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
        return None

    def get_saving(self, obj):
        """Calculate how much the combo saves vs buying components separately."""
        total = sum(
            (c.variant.price if c.variant else c.menu_item.price) * c.quantity
            for c in obj.components.all()
        )
        return float(total - obj.price)


# ─────────────────────────────────────────────────────────────────────────────
#  PRICE RULES & PROMOTIONS
# ─────────────────────────────────────────────────────────────────────────────
class PriceRuleSerializer(serializers.ModelSerializer):
    item_name   = serializers.CharField(source='menu_item.name', read_only=True)
    outlet_name = serializers.CharField(source='outlet.name',    read_only=True, default='')

    class Meta:
        model  = PriceRule
        fields = ['id', 'menu_item', 'item_name', 'outlet', 'outlet_name',
                  'rule_type', 'price', 'discount_pct',
                  'start_time', 'end_time', 'days_of_week', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class PromotionSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Promotion
        fields = ['id', 'name', 'discount_type', 'discount_value',
                  'code', 'valid_from', 'valid_until',
                  'max_usage', 'usage_count', 'is_active', 'created_at']
        read_only_fields = ['id', 'usage_count', 'created_at']


# ─────────────────────────────────────────────────────────────────────────────
#  RESTAURANT TABLE  (extended)
# ─────────────────────────────────────────────────────────────────────────────
class RestaurantTableSerializer(serializers.ModelSerializer):
    qr_url       = serializers.SerializerMethodField()
    order_count  = serializers.SerializerMethodField()
    outlet_name  = serializers.CharField(source='outlet.name', read_only=True, default='')

    class Meta:
        model  = RestaurantTable
        fields = [
            'id', 'number', 'seats', 'status',
            'outlet', 'outlet_name',
            'qr_image', 'qr_url', 'note', 'order_count',
            'pos_x', 'pos_y', 'shape', 'width', 'height',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_qr_url(self, obj):
        from django.conf import settings
        base = getattr(settings, 'RESTAURANT_BASE_URL', '').rstrip('/')
        if base:
            return f'{base}/restaurant/table/{obj.number}'
        request = self.context.get('request')
        if request:
            host     = request.get_host()
            scheme   = 'https' if request.is_secure() else 'http'
            hostname = host.split(':')[0]
            return f'{scheme}://{hostname}:5173/restaurant/table/{obj.number}'
        return f'http://localhost:5173/restaurant/table/{obj.number}'

    def get_order_count(self, obj):
        return obj.orders.filter(status__in=['new', 'pending', 'preparing', 'ready']).count()


# ─────────────────────────────────────────────────────────────────────────────
#  COMBINED TABLE
# ─────────────────────────────────────────────────────────────────────────────
class CombinedTableSerializer(serializers.ModelSerializer):
    table_numbers = serializers.SerializerMethodField()

    class Meta:
        model  = CombinedTable
        fields = ['id', 'name', 'tables', 'table_numbers', 'total_seats',
                  'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_table_numbers(self, obj):
        return [t.number for t in obj.tables.all()]


# ─────────────────────────────────────────────────────────────────────────────
#  TABLE RESERVATION
# ─────────────────────────────────────────────────────────────────────────────
class TableReservationSerializer(serializers.ModelSerializer):
    table_numbers = serializers.SerializerMethodField()
    outlet_name   = serializers.CharField(source='outlet.name', read_only=True, default='')

    class Meta:
        model  = TableReservation
        fields = [
            'id', 'tables', 'table_numbers', 'outlet', 'outlet_name',
            'reservation_date', 'reservation_time', 'party_size',
            'guest_name', 'guest_phone', 'special_requests',
            'status', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_table_numbers(self, obj):
        return [t.number for t in obj.tables.all()]


# ─────────────────────────────────────────────────────────────────────────────
#  KITCHEN STATION
# ─────────────────────────────────────────────────────────────────────────────
class KitchenStationSerializer(serializers.ModelSerializer):
    category_ids  = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Category.objects.all(),
        source='categories', write_only=True, required=False,
    )
    categories    = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model  = KitchenStation
        fields = ['id', 'name', 'description', 'colour', 'is_active',
                  'category_ids', 'categories', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_categories(self, obj):
        return [{'id': c.id, 'name': c.name} for c in obj.categories.all()]

    def create(self, validated_data):
        cats = validated_data.pop('categories', [])
        station = KitchenStation.objects.create(**validated_data)
        station.categories.set(cats)
        return station

    def update(self, instance, validated_data):
        cats = validated_data.pop('categories', None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if cats is not None:
            instance.categories.set(cats)
        return instance


# ─────────────────────────────────────────────────────────────────────────────
#  ORDER ITEM  (extended)
# ─────────────────────────────────────────────────────────────────────────────
class OrderItemSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(
        source='kitchen_station.name', read_only=True, default='')

    class Meta:
        model  = OrderItem
        fields = [
            'id', 'menu_item', 'item_name', 'variant_label',
            'unit_price', 'quantity', 'subtotal', 'notes',
            'modifiers_snapshot',
            'kitchen_station', 'station_name',
            'station_status', 'station_start_at', 'station_ready_at',
        ]
        read_only_fields = ['id', 'item_name', 'unit_price', 'subtotal']


class OrderItemCreateSerializer(serializers.Serializer):
    menu_item_id = serializers.IntegerField()
    variant_id   = serializers.IntegerField(required=False, allow_null=True)
    quantity     = serializers.IntegerField(min_value=1, max_value=50)
    notes        = serializers.CharField(required=False, allow_blank=True, default='')
    modifier_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, default=list)

    def validate_menu_item_id(self, value):
        try:
            item = MenuItem.objects.get(pk=value)
        except MenuItem.DoesNotExist:
            raise serializers.ValidationError('Menu item not found.')
        if item.status != 'available':
            raise serializers.ValidationError(f'"{item.name}" is currently out of stock.')
        self._item = item
        return value


# ─────────────────────────────────────────────────────────────────────────────
#  ORDER  (extended with all new fields)
# ─────────────────────────────────────────────────────────────────────────────
class OrderSerializer(serializers.ModelSerializer):
    items      = OrderItemSerializer(many=True, read_only=True)
    table_info = serializers.SerializerMethodField()
    outlet_name = serializers.CharField(source='outlet.name', read_only=True, default='')

    class Meta:
        model  = Order
        fields = [
            'id', 'table', 'table_number', 'table_info',
            'combined_table', 'outlet', 'outlet_name',
            'order_type', 'customer_name', 'customer_phone',
            'status', 'payment_method', 'notes',
            # room service
            'room_number', 'folio_number',
            'requested_delivery_time', 'delivery_status',
            'dispatch_at', 'delivered_at',
            # pool / banquet
            'zone_identifier', 'event_name', 'pax_count',
            # priority
            'is_priority', 'priority_reason',
            # covers
            'covers',
            # totals
            'subtotal', 'tax', 'discount_amount', 'total',
            'promotion',
            'items', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'table_number', 'subtotal', 'tax', 'total',
            'dispatch_at', 'delivered_at', 'created_at', 'updated_at',
        ]

    def get_table_info(self, obj):
        if obj.table:
            return {'id': obj.table.pk, 'number': obj.table.number, 'seats': obj.table.seats}
        return None


class OrderCreateSerializer(serializers.Serializer):
    """POST body for creating a new order — backward compatible."""
    table_id      = serializers.IntegerField(required=False, allow_null=True)
    table_number  = serializers.IntegerField(required=False, allow_null=True)
    combined_table_id = serializers.IntegerField(required=False, allow_null=True)
    outlet_id     = serializers.IntegerField(required=False, allow_null=True)
    order_type    = serializers.ChoiceField(
        choices=['dine_in','takeaway','room_service','pool_service','banquet'],
        default='dine_in', required=False)
    customer_name  = serializers.CharField(required=False, allow_blank=True, default='')
    customer_phone = serializers.CharField(required=False, allow_blank=True, default='')
    notes          = serializers.CharField(required=False, allow_blank=True, default='')
    room_number    = serializers.CharField(required=False, allow_blank=True, default='')
    folio_number   = serializers.CharField(required=False, allow_blank=True, default='')
    requested_delivery_time = serializers.DateTimeField(required=False, allow_null=True)
    zone_identifier = serializers.CharField(required=False, allow_blank=True, default='')
    event_name     = serializers.CharField(required=False, allow_blank=True, default='')
    pax_count      = serializers.IntegerField(required=False, allow_null=True)
    covers         = serializers.IntegerField(required=False, default=0)
    promotion_code = serializers.CharField(required=False, allow_blank=True, default='')
    items          = OrderItemCreateSerializer(many=True, default=list)

    def validate_table_id(self, value):
        if value is not None:
            try:
                self._table = RestaurantTable.objects.get(pk=value)
            except RestaurantTable.DoesNotExist:
                raise serializers.ValidationError('Table not found.')
        else:
            self._table = None
        return value

    def validate(self, attrs):
        # Resolve table_number → table
        table_number = attrs.pop('table_number', None)
        if table_number is not None and not attrs.get('table_id'):
            try:
                self._table = RestaurantTable.objects.get(number=table_number)
                attrs['table_id'] = self._table.pk
            except RestaurantTable.DoesNotExist:
                raise serializers.ValidationError({'table_number': 'Table not found.'})
        return attrs

    def create(self, validated_data):
        from decimal import Decimal
        from django.utils import timezone

        table   = getattr(self, '_table', None)
        items_data = validated_data.pop('items', [])
        promo_code = validated_data.pop('promotion_code', '')
        validated_data.pop('table_id', None)
        validated_data.pop('combined_table_id', None)

        # Resolve outlet
        outlet_id = validated_data.pop('outlet_id', None)
        outlet = None
        if outlet_id:
            from .models import Outlet as OutletModel
            outlet = OutletModel.objects.filter(pk=outlet_id).first()
        elif table and table.outlet_id:
            outlet = table.outlet

        # Resolve promotion
        promotion = None
        discount_amount = Decimal('0')
        if promo_code:
            from .models import Promotion as PromoModel
            today = timezone.now().date()
            promo = PromoModel.objects.filter(
                code=promo_code, is_active=True,
                valid_from__lte=today, valid_until__gte=today,
            ).first()
            if promo and (promo.max_usage == 0 or promo.usage_count < promo.max_usage):
                promotion = promo

        order = Order.objects.create(
            table         = table,
            table_number  = table.number if table else None,
            outlet        = outlet,
            order_type    = validated_data.get('order_type', 'dine_in'),
            customer_name  = validated_data.get('customer_name', ''),
            customer_phone = validated_data.get('customer_phone', ''),
            notes          = validated_data.get('notes', ''),
            room_number    = validated_data.get('room_number', ''),
            folio_number   = validated_data.get('folio_number', ''),
            requested_delivery_time = validated_data.get('requested_delivery_time'),
            zone_identifier = validated_data.get('zone_identifier', ''),
            event_name      = validated_data.get('event_name', ''),
            pax_count       = validated_data.get('pax_count'),
            covers          = validated_data.get('covers', 0),
            payment_method  = 'room_charge' if validated_data.get('folio_number') else '',
            promotion       = promotion,
            discount_amount = discount_amount,
            status          = 'new',
            delivery_status = 'ordered' if validated_data.get('order_type') == 'room_service' else '',
        )

        # Create order items with KDS routing
        for item_data in items_data:
            menu_item = MenuItem.objects.get(pk=item_data['menu_item_id'])

            # Resolve variant
            variant    = None
            unit_price = menu_item.price
            variant_label = ''
            if item_data.get('variant_id'):
                variant = menu_item.variants.filter(
                    pk=item_data['variant_id'], is_active=True).first()
                if variant:
                    unit_price    = variant.price
                    variant_label = variant.label

            # Resolve modifiers
            modifier_ids = item_data.get('modifier_ids', [])
            modifier_delta = Decimal('0')
            modifiers_snap = ''
            if modifier_ids:
                from .models import Modifier as ModifierModel
                mods = ModifierModel.objects.filter(pk__in=modifier_ids, is_active=True)
                modifier_delta = sum(m.price_delta for m in mods)
                modifiers_snap = ', '.join(
                    f'{m.name}({("+" if m.price_delta >= 0 else "")}{m.price_delta})'
                    for m in mods
                )
                unit_price += modifier_delta

            # KDS routing: find station for the item's category
            station = menu_item.category.kitchen_station.filter(is_active=True).first()

            OrderItem.objects.create(
                order              = order,
                menu_item          = menu_item,
                item_name          = menu_item.name,
                variant_label      = variant_label,
                unit_price         = unit_price,
                quantity           = item_data['quantity'],
                notes              = item_data.get('notes', ''),
                modifiers_snapshot = modifiers_snap,
                kitchen_station    = station,
                station_status     = 'queued' if station else '',
            )

        # Mark table occupied
        if table and table.status == 'available':
            table.status = 'occupied'
            table.save(update_fields=['status'])

        order.recalculate_totals()

        # Apply promotion discount after totals
        if promotion:
            if promotion.discount_type == 'percentage':
                discount_amount = order.subtotal * (promotion.discount_value / 100)
            elif promotion.discount_type == 'fixed_amount':
                discount_amount = min(promotion.discount_value, order.total)
            order.discount_amount = round(discount_amount, 2)
            order.total = max(0, order.total - order.discount_amount)
            order.save(update_fields=['discount_amount', 'total'])
            promotion.usage_count += 1
            promotion.save(update_fields=['usage_count'])

        return order


class OrderStatusUpdateSerializer(serializers.Serializer):
    VALID_TRANSITIONS = {
        'new':       {'pending', 'cancelled'},
        'pending':   {'preparing', 'cancelled'},
        'preparing': {'ready', 'cancelled'},
        'ready':     {'served'},
        'served':    {'paid'},
        'paid':      set(),
        'cancelled': set(),
    }

    status          = serializers.ChoiceField(choices=Order.STATUS_CHOICES, required=False)
    payment_method  = serializers.ChoiceField(choices=Order.PAYMENT_METHOD_CHOICES, required=False)
    delivery_status = serializers.ChoiceField(
        choices=['ordered','preparing','out_for_delivery','delivered'],
        required=False)
    is_priority     = serializers.BooleanField(required=False)
    priority_reason = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError('Provide at least one field.')
        new_status = attrs.get('status')
        if new_status and self.context.get('current_status'):
            current = self.context['current_status']
            allowed = self.VALID_TRANSITIONS.get(current, set())
            if new_status not in allowed:
                raise serializers.ValidationError({
                    'status': (
                        f'Cannot move from "{current}" to "{new_status}". '
                        f'Allowed: {sorted(allowed) or "none (terminal)"}.'
                    )
                })
        return attrs


# ─────────────────────────────────────────────────────────────────────────────
#  TRAY COLLECTION
# ─────────────────────────────────────────────────────────────────────────────
class TrayCollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model  = TrayCollection
        fields = ['id', 'order', 'collected_at', 'collected_by', 'notes']
        read_only_fields = ['id']


# ─────────────────────────────────────────────────────────────────────────────
#  PRIORITY LOG
# ─────────────────────────────────────────────────────────────────────────────
class PriorityLogSerializer(serializers.ModelSerializer):
    class Meta:
        model  = PriorityLog
        fields = ['id', 'order', 'set_by', 'is_set', 'reason', 'created_at']
        read_only_fields = ['id', 'created_at']


# ─────────────────────────────────────────────────────────────────────────────
#  DASHBOARD  (backward-compatible shape preserved)
# ─────────────────────────────────────────────────────────────────────────────
class RestaurantDashboardSerializer(serializers.Serializer):
    total_orders_today = serializers.IntegerField()
    revenue_today      = serializers.FloatField()
    average_check      = serializers.FloatField()
    covers             = serializers.IntegerField()
    available_tables   = serializers.IntegerField()
    occupied_tables    = serializers.IntegerField()
    pending_orders     = serializers.IntegerField()
    active_orders      = serializers.IntegerField()
    sales_by_outlet    = serializers.ListField(child=serializers.DictField())
    top_items          = serializers.ListField(child=serializers.DictField())
    recent_orders      = OrderSerializer(many=True)
