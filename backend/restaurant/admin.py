from django.contrib import admin
from .models import Category, MenuItem, RestaurantTable, Order, OrderItem


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display  = ['name', 'order', 'created_at']
    ordering      = ['order', 'name']


class MenuItemInline(admin.TabularInline):
    model  = MenuItem
    extra  = 0
    fields = ['name', 'price', 'status', 'is_featured']


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display   = ['name', 'category', 'price', 'status', 'is_featured']
    list_filter    = ['category', 'status']
    search_fields  = ['name']


@admin.register(RestaurantTable)
class TableAdmin(admin.ModelAdmin):
    list_display = ['number', 'seats', 'status', 'note']
    list_filter  = ['status']


class OrderItemInline(admin.TabularInline):
    model  = OrderItem
    extra  = 0
    fields = ['item_name', 'unit_price', 'quantity', 'subtotal', 'notes']
    readonly_fields = ['subtotal']


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display   = ['id', 'table_number', 'customer_name', 'status', 'total', 'created_at']
    list_filter    = ['status']
    inlines        = [OrderItemInline]
    readonly_fields = ['subtotal', 'tax', 'total']
