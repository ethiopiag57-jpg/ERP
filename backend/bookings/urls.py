from django.urls import path
from .views import (
    BookingCreateView,
    BookingByCodeView,
    GuestBookingListView,
    GuestCancelBookingView,
    AdminBookingListView,
    AdminBookingDetailView,
    AdminBookingCreateView,
    AdminBookingChargeView,
    AdminGuestSearchView,
    AdminGuestBookingHistoryView,
    AdminDashboardView,
)
from .folio_views import (
    FolioChargeListCreateView,
    FolioChargeDetailView,
    FolioClearView,
)
from .stripe_views import (
    StripeCreateCheckoutSessionView,
    StripeVerifySessionView,
    StripeWebhookView,
)
from rooms.views import AdminAssignUnitView

urlpatterns = [
    # Guest / Public
    path('',                            BookingCreateView.as_view(),             name='booking-create'),
    path('my/',                         GuestBookingListView.as_view(),          name='my-bookings'),
    path('<int:pk>/cancel/',            GuestCancelBookingView.as_view(),        name='booking-cancel'),
    path('confirm/<str:code>/',         BookingByCodeView.as_view(),             name='booking-by-code'),

    # Stripe international payment checkout
    path('stripe/create-checkout-session/', StripeCreateCheckoutSessionView.as_view(), name='stripe-create-session'),
    path('stripe/verify-session/',          StripeVerifySessionView.as_view(),         name='stripe-verify-session'),
    path('stripe/webhook/',                 StripeWebhookView.as_view(),               name='stripe-webhook'),

    # Folio endpoints (guest + staff)
    path('<int:booking_id>/folio/',     FolioChargeListCreateView.as_view(),     name='folio-list-create'),
    path('<int:booking_id>/folio/clear/', FolioClearView.as_view(),              name='folio-clear'),
    path('folio/<int:charge_id>/',      FolioChargeDetailView.as_view(),         name='folio-detail'),

    # Admin — dashboard MUST come before <int:pk> so it is not shadowed
    path('admin/',                      AdminBookingListView.as_view(),          name='admin-booking-list'),
    path('admin/create/',               AdminBookingCreateView.as_view(),        name='admin-booking-create'),
    path('admin/dashboard/',            AdminDashboardView.as_view(),            name='admin-dashboard'),
    path('admin/guests/',               AdminGuestSearchView.as_view(),          name='admin-guest-search'),
    path('admin/guests/<int:guest_id>/bookings/', AdminGuestBookingHistoryView.as_view(), name='admin-guest-bookings'),
    path('admin/<int:pk>/',             AdminBookingDetailView.as_view(),        name='admin-booking-detail'),
    path('admin/<int:pk>/charges/',     AdminBookingChargeView.as_view(),        name='admin-booking-charges'),
    path('admin/<int:booking_id>/assign-unit/', AdminAssignUnitView.as_view(),   name='admin-assign-unit'),
]
