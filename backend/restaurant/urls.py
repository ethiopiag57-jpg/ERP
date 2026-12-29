"""
Restaurant URL patterns — full expansion.
All existing routes preserved. New routes added.
Mounted at /api/v1/restaurant/ in hotel_backend/urls.py
"""
from django.urls import path
from .views import (
    # Public
    NetworkInfoView,
    PublicMenuView, PublicTableMenuView,
    # Outlets
    OutletListCreateView, OutletDetailView,
    # Named Menus
    MenuListCreateView, MenuDetailView,
    MenuScheduleListCreateView, MenuScheduleDetailView,
    # Categories
    CategoryListCreateView, CategoryDetailView,
    # Menu Items
    MenuItemListCreateView, MenuItemDetailView,
    # Variants
    VariantListCreateView, VariantDetailView,
    # Modifier Groups & Modifiers
    ModifierGroupListCreateView, ModifierGroupDetailView,
    ModifierListCreateView, ModifierDetailView,
    # Combos
    ComboListCreateView, ComboDetailView,
    # Price Rules & Promotions
    PriceRuleListCreateView, PriceRuleDetailView,
    PromotionListCreateView, PromotionDetailView, ValidatePromotionView,
    # Tables
    TableListCreateView, TableDetailView, TableQRView, MoveTableView,
    # Combined Tables & Reservations
    CombinedTableListCreateView, CombinedTableDetailView,
    ReservationListCreateView, ReservationDetailView,
    # Orders
    OrderListCreateView, OrderDetailView,
    # Room Service
    RoomServiceOrdersView, TrayCollectionListCreateView,
    # Kitchen / KDS
    KitchenStationListCreateView, KitchenStationDetailView,
    KDSView, KDSMarkReadyView,
    # Dashboard & Reports
    RestaurantDashboardView, RestaurantReportsView,
    RoomServiceReportView, KitchenPerformanceReportView,
)

urlpatterns = [
    # ── Public digital menu ──────────────────────────────────────────────────
    path('network-info/',                      NetworkInfoView.as_view(),              name='restaurant-network-info'),
    path('menu/',                              PublicMenuView.as_view(),               name='restaurant-menu'),
    path('table/<int:number>/menu/',           PublicTableMenuView.as_view(),          name='table-menu'),

    # ── Outlets ──────────────────────────────────────────────────────────────
    path('outlets/',                           OutletListCreateView.as_view(),         name='outlet-list'),
    path('outlets/<int:pk>/',                  OutletDetailView.as_view(),             name='outlet-detail'),

    # ── Named Menus ──────────────────────────────────────────────────────────
    path('menus/',                             MenuListCreateView.as_view(),           name='menu-list'),
    path('menus/<int:pk>/',                    MenuDetailView.as_view(),               name='menu-detail'),
    path('menu-schedules/',                    MenuScheduleListCreateView.as_view(),   name='menu-schedule-list'),
    path('menu-schedules/<int:pk>/',           MenuScheduleDetailView.as_view(),       name='menu-schedule-detail'),

    # ── Categories ───────────────────────────────────────────────────────────
    path('categories/',                        CategoryListCreateView.as_view(),       name='category-list'),
    path('categories/<int:pk>/',               CategoryDetailView.as_view(),           name='category-detail'),

    # ── Menu Items ───────────────────────────────────────────────────────────
    path('menu-items/',                        MenuItemListCreateView.as_view(),       name='menu-item-list'),
    path('menu-items/<int:pk>/',               MenuItemDetailView.as_view(),           name='menu-item-detail'),

    # ── Variants ─────────────────────────────────────────────────────────────
    path('variants/',                          VariantListCreateView.as_view(),        name='variant-list'),
    path('variants/<int:pk>/',                 VariantDetailView.as_view(),            name='variant-detail'),

    # ── Modifier Groups & Modifiers ──────────────────────────────────────────
    path('modifier-groups/',                   ModifierGroupListCreateView.as_view(),  name='modifier-group-list'),
    path('modifier-groups/<int:pk>/',          ModifierGroupDetailView.as_view(),      name='modifier-group-detail'),
    path('modifiers/',                         ModifierListCreateView.as_view(),       name='modifier-list'),
    path('modifiers/<int:pk>/',                ModifierDetailView.as_view(),           name='modifier-detail'),

    # ── Combos ───────────────────────────────────────────────────────────────
    path('combos/',                            ComboListCreateView.as_view(),          name='combo-list'),
    path('combos/<int:pk>/',                   ComboDetailView.as_view(),              name='combo-detail'),

    # ── Price Rules & Promotions ─────────────────────────────────────────────
    path('price-rules/',                       PriceRuleListCreateView.as_view(),      name='price-rule-list'),
    path('price-rules/<int:pk>/',              PriceRuleDetailView.as_view(),          name='price-rule-detail'),
    path('promotions/',                        PromotionListCreateView.as_view(),      name='promotion-list'),
    path('promotions/<int:pk>/',               PromotionDetailView.as_view(),          name='promotion-detail'),
    path('promotions/validate/',               ValidatePromotionView.as_view(),        name='promotion-validate'),

    # ── Tables ───────────────────────────────────────────────────────────────
    path('tables/',                            TableListCreateView.as_view(),          name='table-list'),
    path('tables/<int:pk>/',                   TableDetailView.as_view(),              name='table-detail'),
    path('tables/<int:pk>/qr/',                TableQRView.as_view(),                  name='table-qr'),
    path('tables/<int:pk>/move/',              MoveTableView.as_view(),                name='table-move'),

    # ── Combined Tables & Reservations ──────────────────────────────────────
    path('combined-tables/',                   CombinedTableListCreateView.as_view(),  name='combined-table-list'),
    path('combined-tables/<int:pk>/',          CombinedTableDetailView.as_view(),      name='combined-table-detail'),
    path('reservations/',                      ReservationListCreateView.as_view(),    name='reservation-list'),
    path('reservations/<int:pk>/',             ReservationDetailView.as_view(),        name='reservation-detail'),

    # ── Orders ───────────────────────────────────────────────────────────────
    path('orders/',                            OrderListCreateView.as_view(),          name='order-list'),
    path('orders/<int:pk>/',                   OrderDetailView.as_view(),              name='order-detail'),

    # ── Room Service ─────────────────────────────────────────────────────────
    path('room-service/',                      RoomServiceOrdersView.as_view(),        name='room-service-orders'),
    path('tray-collections/',                  TrayCollectionListCreateView.as_view(), name='tray-collection-list'),

    # ── Kitchen / KDS ────────────────────────────────────────────────────────
    path('kitchen-stations/',                  KitchenStationListCreateView.as_view(), name='kitchen-station-list'),
    path('kitchen-stations/<int:pk>/',         KitchenStationDetailView.as_view(),     name='kitchen-station-detail'),
    path('kds/',                               KDSView.as_view(),                      name='kds'),
    path('kds/<int:pk>/ready/',                KDSMarkReadyView.as_view(),             name='kds-ready'),

    # ── Dashboard & Reports ──────────────────────────────────────────────────
    path('dashboard/',                         RestaurantDashboardView.as_view(),      name='restaurant-dashboard'),
    path('reports/',                           RestaurantReportsView.as_view(),        name='restaurant-reports'),
    path('reports/room-service/',              RoomServiceReportView.as_view(),        name='room-service-report'),
    path('reports/kitchen/',                   KitchenPerformanceReportView.as_view(), name='kitchen-report'),
]
