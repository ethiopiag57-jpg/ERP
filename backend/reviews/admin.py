from django.contrib import admin
from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display  = ('guest_name', 'room_name', 'overall_rating', 'is_published', 'created_at')
    list_filter   = ('is_published', 'room')
    list_editable = ('is_published',)
    search_fields = ('guest_name', 'room_name', 'title', 'body')
    readonly_fields = ('overall_rating', 'created_at', 'updated_at')
    ordering = ('-created_at',)
