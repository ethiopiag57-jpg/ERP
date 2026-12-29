from django.contrib import admin
from .models import Booking
from .folio_models import FolioCharge


class FolioChargeInline(admin.TabularInline):
    """Inline editor for folio charges within booking detail."""
    model = FolioCharge
    extra = 0
    readonly_fields = ['charged_at', 'added_by']
    fields = ['category', 'description', 'amount', 'charged_at', 'added_by', 'notes']


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display    = [
        'confirmation_code', 'guest_name', 'room_name',
        'check_in', 'check_out', 'nights',
        'total_price', 'folio_total', 'grand_total',
        'status', 'payment_status', 'created_at',
    ]
    list_filter     = ['status', 'payment_status', 'check_in']
    search_fields   = ['confirmation_code', 'guest_name', 'guest_email', 'room_name']
    readonly_fields = ['confirmation_code', 'created_at', 'updated_at', 'folio_total', 'grand_total']
    ordering        = ['-created_at']
    list_editable   = ['status', 'payment_status']
    inlines         = [FolioChargeInline]

    fieldsets = (
        ('Confirmation',  {'fields': ('confirmation_code', 'created_at', 'updated_at')}),
        ('Room',          {'fields': ('room', 'room_name', 'room_image')}),
        ('Guest',         {'fields': ('guest', 'guest_name', 'guest_email', 'guest_phone', 'special_requests')}),
        ('Dates',         {'fields': ('check_in', 'check_out', 'nights', 'adults', 'kids')}),
        ('Pricing',       {'fields': ('price_per_night', 'total_price', 'folio_total', 'grand_total')}),
        ('Status',        {'fields': ('status', 'payment_status')}),
    )


@admin.register(FolioCharge)
class FolioChargeAdmin(admin.ModelAdmin):
    list_display    = ['id', 'booking', 'category', 'description', 'amount', 'charged_at', 'added_by']
    list_filter     = ['category', 'charged_at']
    search_fields   = ['booking__confirmation_code', 'description', 'notes']
    readonly_fields = ['charged_at']
    ordering        = ['-charged_at']
    
    fieldsets = (
        (None, {'fields': ('booking', 'category', 'description', 'amount')}),
        ('Metadata', {'fields': ('charged_at', 'added_by', 'notes')}),
    )
