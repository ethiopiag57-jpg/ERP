"""
URL Configuration for Admin Operations
"""
from django.urls import path
from . import export_views, bulk_views, notification_views, telegram_views, whatsapp_views, views

app_name = 'admin_operations'

urlpatterns = [
    # String Configuration
    path('string-configuration/', views.StringConfigurationView.as_view(), name='string_configuration'),
    
    # Export endpoints
    path('export/bookings/', export_views.export_bookings, name='export_bookings'),
    path('export/guests/', export_views.export_guests, name='export_guests'),
    path('export/revenue/', export_views.export_revenue, name='export_revenue'),
    path('export/staff/', export_views.export_staff, name='export_staff'),
    path('export/restaurant/', export_views.export_restaurant, name='export_restaurant'),
    path('export/history/', export_views.export_history, name='export_history'),
    
    # Bulk operations
    path('bulk/update-status/', bulk_views.bulk_update_status, name='bulk_update_status'),
    path('bulk/send-email/', bulk_views.bulk_send_email, name='bulk_send_email'),
    path('bulk/cancel/', bulk_views.bulk_cancel, name='bulk_cancel'),
    path('bulk/delete/', bulk_views.bulk_delete, name='bulk_delete'),
    
    # Notifications
    path('notifications/channels/', notification_views.get_channels, name='get_channels'),
    path('notifications/channels/<str:channel_id>/toggle/', notification_views.toggle_channel, name='toggle_channel'),
    path('notifications/channels/<str:channel_id>/config/', notification_views.update_channel_config, name='update_channel_config'),
    path('notifications/templates/', notification_views.get_templates, name='get_templates'),
    path('notifications/templates/<str:template_id>/', notification_views.update_template, name='update_template'),
    path('notifications/test/', notification_views.send_test_notification, name='send_test'),
    path('notifications/stats/', notification_views.get_notification_stats, name='notification_stats'),
    
    # Telegram Bot
    path('telegram/config/', telegram_views.TelegramConfigView.as_view(), name='telegram_config'),
    path('telegram/test/', telegram_views.TelegramTestView.as_view(), name='telegram_test'),
    path('telegram/test-message/', telegram_views.TelegramTestMessageView.as_view(), name='telegram_test_message'),
    path('telegram/employees/', telegram_views.TelegramEmployeesView.as_view(), name='telegram_employees'),
    path('telegram/send-credentials/', telegram_views.TelegramSendCredentialsView.as_view(), name='telegram_send_credentials'),
    
    # WhatsApp Bot
    path('whatsapp/config/', whatsapp_views.WhatsAppConfigView.as_view(), name='whatsapp_config'),
    path('whatsapp/test/', whatsapp_views.WhatsAppTestView.as_view(), name='whatsapp_test'),
    path('whatsapp/employees/', whatsapp_views.WhatsAppEmployeesView.as_view(), name='whatsapp_employees'),
    path('whatsapp/send-credentials/', whatsapp_views.WhatsAppSendCredentialsView.as_view(), name='whatsapp_send_credentials'),
]
