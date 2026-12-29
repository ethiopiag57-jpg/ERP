from django.contrib import admin
from .models import Package


@admin.register(Package)
class PackageAdmin(admin.ModelAdmin):
    list_display  = ['title', 'badge', 'original_price', 'discounted_price', 'is_active', 'order']
    list_editable = ['is_active', 'order']
    ordering      = ['order', '-created_at']
