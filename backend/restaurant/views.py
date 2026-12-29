"""
Restaurant views — full expansion.
All existing endpoints preserved. New endpoints added.
"""
import socket
from decimal import Decimal
from django.db.models import Sum, Count, F, Q
from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import (
    Category, MenuItem, RestaurantTable, Order, OrderItem,
    Outlet, Menu, MenuSchedule,
    ItemVariant, ModifierGroup, Modifier,
    Combo, ComboItem, PriceRule, Promotion,
    CombinedTable, TableReservation,
    KitchenStation, TrayCollection, PriorityLog,
)
from .serializers import (
    CategorySerializer, MenuItemSerializer, RestaurantTableSerializer,
    OrderSerializer, OrderCreateSerializer, OrderStatusUpdateSerializer,
    OutletSerializer,
    MenuSerializer, MenuScheduleSerializer,
    ItemVariantSerializer, ModifierGroupSerializer, ModifierSerializer,
    ComboSerializer, ComboItemSerializer,
    PriceRuleSerializer, PromotionSerializer,
    CombinedTableSerializer, TableReservationSerializer,
    KitchenStationSerializer, TrayCollectionSerializer, PriorityLogSerializer,
)
from .permissions import IsRestaurantManager, IsRestaurantStaffOrReadOnly


# ─────────────────────────────────────────────────────────────────────────────
#  PUBLIC — digital menu
# ─────────────────────────────────────────────────────────────────────────────
def _build_public_menu_payload(categories_qs, request, table=None):
    now = timezone.localtime(timezone.now())
    today = now.date()
    dow = str(now.weekday())
    cur_time = now.time()
    outlet_id = getattr(table, 'outlet_id', None) if table else None

    # Active price rules matching day/time (and outlet if applicable)
    active_rules = PriceRule.objects.filter(
        is_active=True,
        start_time__lte=cur_time,
        end_time__gte=cur_time,
    ).filter(days_of_week__contains=dow)
    if outlet_id:
        active_rules = active_rules.filter(Q(outlet_id=outlet_id) | Q(outlet__isnull=True))
    else:
        active_rules = active_rules.filter(outlet__isnull=True)

    rules_by_item = {}
    for rule in active_rules:
        rules_by_item.setdefault(rule.menu_item_id, []).append(rule)

    data = []
    for cat in categories_qs:
        items = cat.items.filter(status='available').prefetch_related('variants', 'modifier_groups__modifiers')
        serialized = MenuItemSerializer(items, many=True, context={'request': request}).data
        for item_dict in serialized:
            item_rules = rules_by_item.get(item_dict['id'], [])
            base_price = Decimal(str(item_dict['price']))
            best_price = base_price
            best_label = ''
            for r in item_rules:
                if r.price is not None:
                    cand = Decimal(str(r.price))
                elif r.discount_pct:
                    cand = (base_price * (Decimal('100') - Decimal(str(r.discount_pct))) / Decimal('100')).quantize(Decimal('0.01'))
                else:
                    continue
                if cand < best_price:
                    best_price = cand
                    best_label = f"{r.rule_type.replace('_', ' ').title()}" + (f" (-{r.discount_pct}%)" if r.discount_pct else '')
            item_dict['effective_price'] = f"{best_price:.2f}"
            item_dict['price_rule_label'] = best_label
        data.append({
            'id':          cat.id,
            'name':        cat.name,
            'description': cat.description,
            'icon':        cat.icon,
            'items':       serialized,
        })

    # Active combos
    combos = Combo.objects.filter(is_active=True).prefetch_related('components__menu_item', 'components__variant')
    combos_data = ComboSerializer(combos, many=True, context={'request': request}).data

    # Active promotions valid today
    promos = Promotion.objects.filter(
        is_active=True,
        valid_from__lte=today,
        valid_until__gte=today,
    )
    promos_data = PromotionSerializer(promos, many=True, context={'request': request}).data

    # Active named menus
    named_menus = Menu.objects.filter(is_active=True).prefetch_related('categories')
    named_menus_data = [
        {
            'id': m.id,
            'name': m.name,
            'description': m.description,
            'category_ids': list(m.categories.values_list('id', flat=True)),
        }
        for m in named_menus
    ]

    # Active schedule right now
    sched_qs = MenuSchedule.objects.filter(
        start_time__lte=cur_time,
        end_time__gte=cur_time,
    ).filter(days_of_week__contains=dow).select_related('menu', 'outlet')
    if outlet_id:
        sched_qs = sched_qs.filter(outlet_id=outlet_id)
    active_sched = sched_qs.first()
    active_schedule_data = {
        'menu_id': active_sched.menu_id,
        'menu_name': active_sched.menu.name,
        'outlet_name': active_sched.outlet.name,
        'start_time': str(active_sched.start_time)[:5],
        'end_time': str(active_sched.end_time)[:5],
    } if active_sched else None

    return {
        'categories': data,
        'combos': combos_data,
        'promotions': promos_data,
        'named_menus': named_menus_data,
        'active_schedule': active_schedule_data,
    }


class NetworkInfoView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        lan_ip = ''
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.settimeout(0.5)
            s.connect(('8.8.8.8', 80))
            lan_ip = s.getsockname()[0]
            s.close()
        except Exception:
            try:
                lan_ip = socket.gethostbyname(socket.gethostname())
            except Exception:
                lan_ip = ''
        return Response({'lan_ip': lan_ip})


class PublicMenuView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        categories = Category.objects.prefetch_related('items').all()
        table_number = request.query_params.get('table')
        table = None
        if table_number:
            table = RestaurantTable.objects.filter(number=table_number).first()
        payload = _build_public_menu_payload(categories, request, table=table)
        payload['table'] = table_number
        return Response(payload)


class PublicTableMenuView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, number):
        try:
            table = RestaurantTable.objects.get(number=number)
        except RestaurantTable.DoesNotExist:
            return Response({'detail': 'Table not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Determine which menu to show based on outlet + schedule
        categories_qs = Category.objects.prefetch_related('items').all()

        # If table has an outlet with scheduled menus, filter categories
        if table.outlet_id:
            now  = timezone.localtime(timezone.now())
            dow  = str(now.weekday())
            time = now.time()
            schedule = MenuSchedule.objects.filter(
                outlet_id=table.outlet_id,
                start_time__lte=time,
                end_time__gte=time,
            ).filter(days_of_week__contains=dow).select_related('menu').first()

            if not schedule:
                schedule = MenuSchedule.objects.filter(
                    outlet_id=table.outlet_id, is_default=True
                ).select_related('menu').first()

            if schedule:
                categories_qs = schedule.menu.categories.prefetch_related('items').all()

        data = []
        for cat in categories_qs:
            items = cat.items.filter(status='available')
            data.append({
                'id':    cat.id,
                'name':  cat.name,
                'icon':  cat.icon,
                'items': MenuItemSerializer(items, many=True, context={'request': request}).data,
            })
        return Response({
            'table':      RestaurantTableSerializer(table, context={'request': request}).data,
            'categories': data,
        })


# ─────────────────────────────────────────────────────────────────────────────
#  OUTLET
# ─────────────────────────────────────────────────────────────────────────────
class OutletListCreateView(generics.ListCreateAPIView):
    queryset           = Outlet.objects.all()
    serializer_class   = OutletSerializer
    permission_classes = [IsRestaurantStaffOrReadOnly]


class OutletDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Outlet.objects.all()
    serializer_class   = OutletSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  NAMED MENUS
# ─────────────────────────────────────────────────────────────────────────────
class MenuListCreateView(generics.ListCreateAPIView):
    queryset           = Menu.objects.prefetch_related('categories', 'schedules').all()
    serializer_class   = MenuSerializer
    permission_classes = [IsRestaurantStaffOrReadOnly]


class MenuDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Menu.objects.prefetch_related('categories', 'schedules').all()
    serializer_class   = MenuSerializer
    permission_classes = [IsRestaurantManager]


class MenuScheduleListCreateView(generics.ListCreateAPIView):
    serializer_class   = MenuScheduleSerializer
    permission_classes = [IsRestaurantManager]

    def get_queryset(self):
        qs = MenuSchedule.objects.all()
        menu_id   = self.request.query_params.get('menu')
        outlet_id = self.request.query_params.get('outlet')
        if menu_id:
            qs = qs.filter(menu_id=menu_id)
        if outlet_id:
            qs = qs.filter(outlet_id=outlet_id)
        return qs


class MenuScheduleDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = MenuSchedule.objects.all()
    serializer_class   = MenuScheduleSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  CATEGORY
# ─────────────────────────────────────────────────────────────────────────────
class CategoryListCreateView(generics.ListCreateAPIView):
    queryset           = Category.objects.all()
    serializer_class   = CategorySerializer
    permission_classes = [IsRestaurantStaffOrReadOnly]


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Category.objects.all()
    serializer_class   = CategorySerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  MENU ITEMS
# ─────────────────────────────────────────────────────────────────────────────
class MenuItemListCreateView(generics.ListCreateAPIView):
    serializer_class   = MenuItemSerializer
    permission_classes = [IsRestaurantStaffOrReadOnly]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = MenuItem.objects.select_related('category').prefetch_related(
            'variants', 'modifier_groups__modifiers').all()
        cat_id = self.request.query_params.get('category')
        sf     = self.request.query_params.get('status')
        if cat_id:
            qs = qs.filter(category_id=cat_id)
        if sf:
            qs = qs.filter(status=sf)
        return qs


class MenuItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = MenuItem.objects.select_related('category').prefetch_related(
        'variants', 'modifier_groups__modifiers').all()
    serializer_class   = MenuItemSerializer
    permission_classes = [IsRestaurantManager]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


# ─────────────────────────────────────────────────────────────────────────────
#  VARIANTS
# ─────────────────────────────────────────────────────────────────────────────
class VariantListCreateView(generics.ListCreateAPIView):
    serializer_class   = ItemVariantSerializer
    permission_classes = [IsRestaurantManager]

    def get_queryset(self):
        qs = ItemVariant.objects.all()
        item_id = self.request.query_params.get('menu_item')
        if item_id:
            qs = qs.filter(menu_item_id=item_id)
        return qs


class VariantDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = ItemVariant.objects.all()
    serializer_class   = ItemVariantSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  MODIFIER GROUPS & MODIFIERS
# ─────────────────────────────────────────────────────────────────────────────
class ModifierGroupListCreateView(generics.ListCreateAPIView):
    serializer_class   = ModifierGroupSerializer
    permission_classes = [IsRestaurantManager]

    def get_queryset(self):
        qs = ModifierGroup.objects.prefetch_related('modifiers').all()
        item_id = self.request.query_params.get('menu_item')
        if item_id:
            qs = qs.filter(menu_item_id=item_id)
        return qs


class ModifierGroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = ModifierGroup.objects.prefetch_related('modifiers').all()
    serializer_class   = ModifierGroupSerializer
    permission_classes = [IsRestaurantManager]


class ModifierListCreateView(generics.ListCreateAPIView):
    serializer_class   = ModifierSerializer
    permission_classes = [IsRestaurantManager]

    def get_queryset(self):
        qs = Modifier.objects.all()
        group_id = self.request.query_params.get('group')
        if group_id:
            qs = qs.filter(group_id=group_id)
        return qs


class ModifierDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Modifier.objects.all()
    serializer_class   = ModifierSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  COMBOS
# ─────────────────────────────────────────────────────────────────────────────
class ComboListCreateView(generics.ListCreateAPIView):
    queryset           = Combo.objects.prefetch_related('components__menu_item').all()
    serializer_class   = ComboSerializer
    permission_classes = [IsRestaurantStaffOrReadOnly]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


class ComboDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Combo.objects.prefetch_related('components__menu_item').all()
    serializer_class   = ComboSerializer
    permission_classes = [IsRestaurantManager]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


# ─────────────────────────────────────────────────────────────────────────────
#  PRICE RULES
# ─────────────────────────────────────────────────────────────────────────────
class PriceRuleListCreateView(generics.ListCreateAPIView):
    queryset           = PriceRule.objects.select_related('menu_item', 'outlet').all()
    serializer_class   = PriceRuleSerializer
    permission_classes = [IsRestaurantManager]


class PriceRuleDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = PriceRule.objects.all()
    serializer_class   = PriceRuleSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  PROMOTIONS
# ─────────────────────────────────────────────────────────────────────────────
class PromotionListCreateView(generics.ListCreateAPIView):
    queryset           = Promotion.objects.all()
    serializer_class   = PromotionSerializer
    permission_classes = [IsRestaurantManager]


class PromotionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Promotion.objects.all()
    serializer_class   = PromotionSerializer
    permission_classes = [IsRestaurantManager]


class ValidatePromotionView(APIView):
    """POST /api/v1/restaurant/promotions/validate/ — check a code."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = request.data.get('code', '')
        today = timezone.now().date()
        promo = Promotion.objects.filter(
            code=code, is_active=True,
            valid_from__lte=today, valid_until__gte=today,
        ).first()
        if not promo:
            return Response({'valid': False, 'detail': 'Code not found or expired.'})
        if promo.max_usage > 0 and promo.usage_count >= promo.max_usage:
            return Response({'valid': False, 'detail': 'Code usage limit reached.'})
        return Response({'valid': True, 'promotion': PromotionSerializer(promo).data})


# ─────────────────────────────────────────────────────────────────────────────
#  TABLE management
# ─────────────────────────────────────────────────────────────────────────────
class TableListCreateView(generics.ListCreateAPIView):
    queryset           = RestaurantTable.objects.select_related('outlet').all()
    serializer_class   = RestaurantTableSerializer
    permission_classes = [IsRestaurantManager]


class TableDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = RestaurantTable.objects.select_related('outlet').all()
    serializer_class   = RestaurantTableSerializer
    permission_classes = [IsRestaurantManager]


class TableQRView(APIView):
    permission_classes = [IsRestaurantManager]

    def get(self, request, pk):
        try:
            table = RestaurantTable.objects.get(pk=pk)
        except RestaurantTable.DoesNotExist:
            return Response({'detail': 'Table not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'table_number': table.number, 'qr_url': table.qr_url})


class MoveTableView(APIView):
    """POST /restaurant/tables/<id>/move/ — move active order to another table."""
    permission_classes = [IsRestaurantManager]

    def post(self, request, pk):
        target_id = request.data.get('target_table_id')
        if not target_id:
            return Response({'detail': 'target_table_id required.'}, status=400)
        try:
            source = RestaurantTable.objects.get(pk=pk)
            target = RestaurantTable.objects.get(pk=target_id)
        except RestaurantTable.DoesNotExist:
            return Response({'detail': 'Table not found.'}, status=404)

        # Move active orders
        active = Order.objects.filter(
            table=source,
            status__in=['new', 'pending', 'preparing', 'ready', 'served']
        )
        if not active.exists():
            return Response({'detail': 'No active orders on source table.'}, status=400)

        active.update(table=target, table_number=target.number)
        source.status = 'available'
        target.status = 'occupied'
        source.save(update_fields=['status'])
        target.save(update_fields=['status'])

        return Response({'detail': f'Orders moved from Table {source.number} to Table {target.number}.'})


# ─────────────────────────────────────────────────────────────────────────────
#  COMBINED TABLES
# ─────────────────────────────────────────────────────────────────────────────
class CombinedTableListCreateView(generics.ListCreateAPIView):
    queryset           = CombinedTable.objects.prefetch_related('tables').filter(is_active=True)
    serializer_class   = CombinedTableSerializer
    permission_classes = [IsRestaurantManager]


class CombinedTableDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = CombinedTable.objects.prefetch_related('tables').all()
    serializer_class   = CombinedTableSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  RESERVATIONS
# ─────────────────────────────────────────────────────────────────────────────
class ReservationListCreateView(generics.ListCreateAPIView):
    serializer_class   = TableReservationSerializer
    permission_classes = [IsRestaurantManager]

    def get_queryset(self):
        qs = TableReservation.objects.prefetch_related('tables').select_related('outlet').all()
        date_filter = self.request.query_params.get('date')
        status_filter = self.request.query_params.get('status')
        if date_filter:
            qs = qs.filter(reservation_date=date_filter)
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class ReservationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = TableReservation.objects.prefetch_related('tables').all()
    serializer_class   = TableReservationSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  KITCHEN STATIONS
# ─────────────────────────────────────────────────────────────────────────────
class KitchenStationListCreateView(generics.ListCreateAPIView):
    queryset           = KitchenStation.objects.prefetch_related('categories').all()
    serializer_class   = KitchenStationSerializer
    permission_classes = [IsRestaurantManager]


class KitchenStationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = KitchenStation.objects.prefetch_related('categories').all()
    serializer_class   = KitchenStationSerializer
    permission_classes = [IsRestaurantManager]


# ─────────────────────────────────────────────────────────────────────────────
#  KDS — Kitchen Display
# ─────────────────────────────────────────────────────────────────────────────
class KDSView(APIView):
    """
    GET /restaurant/kds/?station=<id>
    Returns active order items for a kitchen station.
    """
    permission_classes = [IsRestaurantManager]

    def get(self, request):
        station_id = request.query_params.get('station')
        qs = OrderItem.objects.select_related(
            'order', 'menu_item', 'kitchen_station'
        ).filter(
            order__status__in=['new', 'pending', 'preparing'],
            station_status__in=['queued', 'preparing'],
        ).order_by('-order__is_priority', 'order__created_at')

        if station_id:
            qs = qs.filter(kitchen_station_id=station_id)

        from .serializers import OrderItemSerializer
        return Response(OrderItemSerializer(qs, many=True).data)


class KDSMarkReadyView(APIView):
    """PATCH /restaurant/kds/<item_id>/ready/ — mark an item ready."""
    permission_classes = [IsRestaurantManager]

    def patch(self, request, pk):
        try:
            item = OrderItem.objects.select_related('order').get(pk=pk)
        except OrderItem.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        item.station_status  = 'ready'
        item.station_ready_at = timezone.now()
        item.save(update_fields=['station_status', 'station_ready_at'])

        # Check if all items for this order are ready → auto-advance order
        order = item.order
        if order.status == 'preparing':
            all_ready = not order.items.exclude(
                station_status__in=['ready', '']
            ).exists()
            if all_ready:
                order.status = 'ready'
                order.save(update_fields=['status'])

        from .serializers import OrderItemSerializer
        return Response(OrderItemSerializer(item).data)


# ─────────────────────────────────────────────────────────────────────────────
#  ORDER management
# ─────────────────────────────────────────────────────────────────────────────
class OrderListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.AllowAny()]
        return [IsRestaurantManager()]

    def get(self, request):
        qs = Order.objects.prefetch_related('items__menu_item').select_related(
            'table', 'outlet').all()
        sf   = request.query_params.get('status')
        tf   = request.query_params.get('table')
        df   = request.query_params.get('date')
        otype = request.query_params.get('order_type')
        outlet = request.query_params.get('outlet')
        room   = request.query_params.get('room')
        search = request.query_params.get('search', '')
        if sf:
            qs = qs.filter(status=sf)
        if tf:
            qs = qs.filter(table_number=tf)
        if df:
            qs = qs.filter(created_at__date=df)
        if otype:
            qs = qs.filter(order_type=otype)
        if outlet:
            qs = qs.filter(outlet_id=outlet)
        if room:
            qs = qs.filter(room_number=room)
        if search:
            qs = qs.filter(
                Q(customer_name__icontains=search) | Q(id__icontains=search)
            )
        return Response(OrderSerializer(qs, many=True).data)

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    permission_classes = [IsRestaurantManager]

    def _get(self, pk):
        try:
            return Order.objects.prefetch_related('items__menu_item').get(pk=pk)
        except Order.DoesNotExist:
            return None

    def get(self, request, pk):
        order = self._get(pk)
        if not order:
            return Response({'detail': 'Not found.'}, status=404)
        return Response(OrderSerializer(order).data)

    def patch(self, request, pk):
        order = self._get(pk)
        if not order:
            return Response({'detail': 'Not found.'}, status=404)

        serializer = OrderStatusUpdateSerializer(
            data=request.data, context={'current_status': order.status})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if 'status' in data:
            order.status = data['status']
        if 'payment_method' in data:
            order.payment_method = data['payment_method']
        if 'delivery_status' in data:
            ds = data['delivery_status']
            order.delivery_status = ds
            if ds == 'out_for_delivery' and not order.dispatch_at:
                order.dispatch_at = timezone.now()
            if ds == 'delivered' and not order.delivered_at:
                order.delivered_at = timezone.now()
        if 'is_priority' in data:
            old = order.is_priority
            order.is_priority = data['is_priority']
            order.priority_reason = data.get('priority_reason', '')
            if old != order.is_priority:
                PriorityLog.objects.create(
                    order=order,
                    set_by=request.user if request.user.is_authenticated else None,
                    is_set=order.is_priority,
                    reason=order.priority_reason,
                )
        order.save()

        # Free table when order ends
        if data.get('status') in ('paid', 'cancelled') and order.table:
            active = Order.objects.filter(
                table=order.table,
                status__in=['new', 'pending', 'preparing', 'ready', 'served'],
            ).exclude(pk=order.pk)
            if not active.exists():
                order.table.status = 'available'
                order.table.save(update_fields=['status'])

        return Response(OrderSerializer(order).data)

    def delete(self, request, pk):
        order = self._get(pk)
        if not order:
            return Response({'detail': 'Not found.'}, status=404)
        if order.table:
            others = Order.objects.filter(
                table=order.table,
                status__in=['new', 'pending', 'preparing', 'ready', 'served'],
            ).exclude(pk=order.pk)
            if not others.exists():
                order.table.status = 'available'
                order.table.save(update_fields=['status'])
        order.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────────────────────────────────────────
#  ROOM SERVICE
# ─────────────────────────────────────────────────────────────────────────────
class RoomServiceOrdersView(APIView):
    """GET /restaurant/room-service/ — active room service orders."""
    permission_classes = [IsRestaurantManager]

    def get(self, request):
        qs = Order.objects.prefetch_related('items').filter(
            order_type='room_service'
        ).exclude(delivery_status='delivered').order_by('room_number', '-created_at')
        return Response(OrderSerializer(qs, many=True).data)


class TrayCollectionListCreateView(generics.ListCreateAPIView):
    serializer_class   = TrayCollectionSerializer
    permission_classes = [IsRestaurantManager]

    def get_queryset(self):
        qs = TrayCollection.objects.all()
        order_id = self.request.query_params.get('order')
        if order_id:
            qs = qs.filter(order_id=order_id)
        return qs

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(collected_by=user)


# ─────────────────────────────────────────────────────────────────────────────
#  DASHBOARD  (backward-compatible)
# ─────────────────────────────────────────────────────────────────────────────
class RestaurantDashboardView(APIView):
    permission_classes = [IsRestaurantManager]

    def get(self, request):
        today  = timezone.now().date()
        orders = Order.objects.all()

        today_orders = orders.filter(created_at__date=today)
        paid_today   = today_orders.filter(status='paid')
        total_orders_today = today_orders.count()
        revenue_today = float(paid_today.aggregate(t=Sum('total'))['t'] or 0)

        paid_count_today = paid_today.count()
        average_check = round(revenue_today / paid_count_today, 2) if paid_count_today else 0.0

        covers = 0
        table_seats = {t.number: t.seats for t in RestaurantTable.objects.all()}
        for o in paid_today.values('table_number'):
            tn = o['table_number']
            covers += table_seats.get(tn, 2) if tn else 2

        available_tables = RestaurantTable.objects.filter(status='available').count()
        occupied_tables  = RestaurantTable.objects.filter(status='occupied').count()
        pending_orders   = orders.filter(status__in=['new', 'pending']).count()
        active_orders    = orders.filter(
            status__in=['new', 'pending', 'preparing', 'ready', 'served']).count()

        outlet_qs = (
            OrderItem.objects
            .filter(order__created_at__date=today, order__status='paid')
            .select_related('menu_item__category')
            .values(outlet=F('menu_item__category__name'))
            .annotate(revenue=Sum('subtotal'), orders=Count('order', distinct=True))
            .order_by('-revenue')
        )
        sales_by_outlet = [
            {'outlet': row['outlet'] or 'Uncategorised',
             'revenue': float(row['revenue'] or 0),
             'orders':  row['orders']}
            for row in outlet_qs
        ]

        top_items = list(
            OrderItem.objects.values('item_name')
            .annotate(total_qty=Sum('quantity'))
            .order_by('-total_qty')[:5]
        )
        recent = orders.prefetch_related('items__menu_item')[:10]

        return Response({
            'total_orders_today': total_orders_today,
            'revenue_today':      revenue_today,
            'average_check':      average_check,
            'covers':             covers,
            'available_tables':   available_tables,
            'occupied_tables':    occupied_tables,
            'pending_orders':     pending_orders,
            'active_orders':      active_orders,
            'sales_by_outlet':    sales_by_outlet,
            'top_items':          top_items,
            'recent_orders':      OrderSerializer(recent, many=True).data,
        })


# ─────────────────────────────────────────────────────────────────────────────
#  REPORTS
# ─────────────────────────────────────────────────────────────────────────────
class RestaurantReportsView(APIView):
    permission_classes = [IsRestaurantManager]

    def get(self, request):
        period = request.query_params.get('period', 'daily')
        orders = Order.objects.filter(status='paid')
        today  = timezone.now().date()

        if period == 'daily':
            from datetime import timedelta
            data = []
            for i in range(6, -1, -1):
                d = today - timedelta(days=i)
                dq = orders.filter(created_at__date=d)
                data.append({'date': str(d), 'orders': dq.count(),
                             'revenue': float(dq.aggregate(t=Sum('total'))['t'] or 0)})
        elif period == 'weekly':
            from datetime import timedelta
            data = []
            for i in range(7, -1, -1):
                ws = today - timedelta(weeks=i, days=today.weekday())
                we = ws + timedelta(days=6)
                wq = orders.filter(created_at__date__gte=ws, created_at__date__lte=we)
                data.append({'week': f'W{ws.isocalendar()[1]} ({ws})',
                             'orders': wq.count(),
                             'revenue': float(wq.aggregate(t=Sum('total'))['t'] or 0)})
        else:
            months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
            data = []
            for mi, mn in enumerate(months, 1):
                mq = orders.filter(created_at__year=today.year, created_at__month=mi)
                data.append({'month': mn, 'orders': mq.count(),
                             'revenue': float(mq.aggregate(t=Sum('total'))['t'] or 0)})

        status_breakdown = {
            item['status']: item['count']
            for item in Order.objects.values('status').annotate(count=Count('id'))
        }
        top_items = list(
            OrderItem.objects.values('item_name')
            .annotate(qty=Sum('quantity'), revenue=Sum('subtotal'))
            .order_by('-qty')[:10]
        )
        return Response({'period': period, 'data': data,
                         'status_breakdown': status_breakdown, 'top_items': top_items})


class RoomServiceReportView(APIView):
    """GET /restaurant/reports/room-service/?period=daily|weekly|monthly"""
    permission_classes = [IsRestaurantManager]

    def get(self, request):
        from datetime import timedelta
        from django.db.models import Avg, ExpressionWrapper, DurationField
        period = request.query_params.get('period', 'daily')
        today  = timezone.now().date()
        orders = Order.objects.filter(order_type='room_service', status='paid')

        if period == 'weekly':
            from_date = today - timedelta(weeks=4)
        elif period == 'monthly':
            from_date = today.replace(day=1, month=1)
        else:
            from_date = today - timedelta(days=6)

        period_orders = orders.filter(created_at__date__gte=from_date)
        revenue = float(period_orders.aggregate(t=Sum('total'))['t'] or 0)

        delivered = period_orders.exclude(delivered_at__isnull=True)
        avg_delivery = None
        if delivered.exists():
            avg_secs = 0
            count = 0
            for o in delivered:
                diff = (o.delivered_at - o.created_at).total_seconds()
                avg_secs += diff
                count += 1
            avg_delivery = round(avg_secs / count / 60, 1) if count else None

        top_items = list(
            OrderItem.objects.filter(order__order_type='room_service',
                                     order__status='paid',
                                     order__created_at__date__gte=from_date)
            .values('item_name')
            .annotate(qty=Sum('quantity'))
            .order_by('-qty')[:10]
        )

        return Response({
            'period':         period,
            'revenue':        revenue,
            'order_count':    period_orders.count(),
            'avg_delivery_minutes': avg_delivery,
            'top_items':      top_items,
        })


class KitchenPerformanceReportView(APIView):
    """GET /restaurant/reports/kitchen/ — station throughput + prep time stats."""
    permission_classes = [IsRestaurantManager]

    def get(self, request):
        from datetime import timedelta
        today = timezone.now().date()
        from_date = today - timedelta(days=6)

        # Items completed (station_status=ready) in last 7 days
        completed = OrderItem.objects.filter(
            station_status='ready',
            station_ready_at__date__gte=from_date,
            station_start_at__isnull=False,
        ).select_related('kitchen_station', 'menu_item')

        station_data = {}
        item_data    = {}

        for oi in completed:
            secs = (oi.station_ready_at - oi.station_start_at).total_seconds()
            mins = secs / 60

            # Per station
            sname = oi.kitchen_station.name if oi.kitchen_station else 'General'
            if sname not in station_data:
                station_data[sname] = {'total_secs': 0, 'count': 0}
            station_data[sname]['total_secs'] += secs
            station_data[sname]['count']      += 1

            # Per item
            iname = oi.item_name
            expected = oi.menu_item.prep_time or 0
            on_time  = mins <= expected if expected else True
            if iname not in item_data:
                item_data[iname] = {'total_secs': 0, 'count': 0, 'on_time': 0}
            item_data[iname]['total_secs'] += secs
            item_data[iname]['count']      += 1
            if on_time:
                item_data[iname]['on_time'] += 1

        stations = [
            {'station': s, 'avg_prep_minutes': round(v['total_secs'] / v['count'] / 60, 1),
             'items_completed': v['count']}
            for s, v in station_data.items()
        ]
        items = [
            {'item': i, 'avg_prep_minutes': round(v['total_secs'] / v['count'] / 60, 1),
             'count': v['count'],
             'on_time_pct': round(v['on_time'] / v['count'] * 100, 1)}
            for i, v in item_data.items()
        ]

        return Response({'stations': stations, 'items': items, 'period_days': 7})
