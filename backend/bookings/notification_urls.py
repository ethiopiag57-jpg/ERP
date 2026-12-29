from django.urls import path
from .notification_views import (
    NotificationLogListView,
    NotificationLogDetailView,
    NotificationSettingsView,
    NotificationTestView,
)

urlpatterns = [
    path('',           NotificationLogListView.as_view(),   name='notification-list'),
    path('settings/',  NotificationSettingsView.as_view(),  name='notification-settings'),
    path('test/',      NotificationTestView.as_view(),      name='notification-test'),
    path('<int:pk>/',  NotificationLogDetailView.as_view(), name='notification-detail'),
]
