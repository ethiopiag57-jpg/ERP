from django.contrib import admin
from .models import Room, RoomImage, Facility, RoomFacility


class RoomImageInline(admin.TabularInline):
    model = RoomImage
    extra = 1


class RoomFacilityInline(admin.TabularInline):
    model = RoomFacility
    extra = 1


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display    = ['name', 'tier', 'price', 'size', 'max_person', 'quantity', 'is_available']
    list_filter     = ['tier', 'is_available']
    search_fields   = ['name']
    list_editable   = ['is_available', 'price', 'quantity']
    inlines         = [RoomFacilityInline, RoomImageInline]


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display  = ['name', 'icon_name']
    search_fields = ['name']


@admin.register(RoomImage)
class RoomImageAdmin(admin.ModelAdmin):
    list_display = ['room', 'order']
