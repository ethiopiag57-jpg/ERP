"""
Root URL configuration for Bloom Addis Hotel API.
All API routes are versioned under /api/v1/.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from bookings.newsletter_views import (
    NewsletterSubscribeView, ContactFormView,
    AdminContactListView, AdminContactDetailView,
    AdminContactSendEmailView, AdminContactSendTelegramView,
)


def health_check(request):
    """Simple health check endpoint for load balancers and deploy scripts."""
    return HttpResponse("OK", content_type="text/plain")


urlpatterns = [
    path('admin/', admin.site.urls),

    # Health check — used by deploy scripts and uptime monitors
    path('health/', health_check, name='health-check'),

    # API v1
    path('api/v1/', include([
        path('auth/',       include('accounts.urls')),
        path('rooms/',      include('rooms.urls')),
        path('bookings/',   include('bookings.urls')),
        path('reviews/',    include('reviews.urls')),
        path('restaurant/', include('restaurant.urls')),
        path('hr/',         include('hr.urls')),
        path('config/',     include('config.urls')),
        path('frontoffice/', include('frontoffice.urls')),
        path('admin/',      include('admin_operations.urls')),  # Admin operations
        path('recruitment/', include('recruitment.urls')),     # Recruitment workflow
        path('chat/',        include('chat.urls')),            # Live chat ↔ Telegram
        path('packages/',    include('packages.urls')),        # Special Offers & Packages
        path('newsletter/', include([            path('subscribe/', NewsletterSubscribeView.as_view(), name='newsletter-subscribe'),
        ])),
        path('contact/',    ContactFormView.as_view(), name='contact-form'),
        path('contact/admin/',          AdminContactListView.as_view(),         name='contact-admin-list'),
        path('contact/admin/<int:pk>/', AdminContactDetailView.as_view(),       name='contact-admin-detail'),
        path('contact/admin/<int:pk>/send-email/',    AdminContactSendEmailView.as_view(),    name='contact-send-email'),
        path('contact/admin/<int:pk>/send-telegram/', AdminContactSendTelegramView.as_view(), name='contact-send-telegram'),

        # Notification Center
        path('notifications/',              include('bookings.notification_urls')),
    ])),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
