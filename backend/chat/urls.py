"""
chat/urls.py — mounted at /api/v1/chat/
"""
from django.urls import path
from . import views

app_name = 'chat'

urlpatterns = [
    # Guest-facing (no auth required)
    path('send/',              views.ChatSendView.as_view(),           name='send'),
    path('messages/',          views.ChatMessagesView.as_view(),       name='messages'),

    # Admin-facing (auth required)
    path('sessions/',          views.ChatSessionsView.as_view(),       name='sessions'),
    path('sessions/<str:session_id>/messages/',
                               views.ChatSessionDetailView.as_view(),  name='session-messages'),
    path('staff-reply/',       views.ChatStaffReplyView.as_view(),     name='staff-reply'),
    path('session/close/',     views.ChatCloseSessionView.as_view(),   name='close-session'),

    # Telegram webhook (no auth — called by Telegram servers)
    path('webhook/telegram/',  views.TelegramWebhookView.as_view(),   name='tg-webhook'),

    # Webhook management (auth required)
    path('webhook/set/',       views.TelegramWebhookManageView.as_view(), name='webhook-set'),
    path('webhook/info/',      views.TelegramWebhookInfoView.as_view(),   name='webhook-info'),
]
