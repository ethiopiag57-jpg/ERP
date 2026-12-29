from django.urls import path
from .views import (
    ReviewCreateView,
    PublicReviewListView,
    AdminReviewListView,
    AdminReviewDetailView,
)

urlpatterns = [
    # Guest / authenticated
    path('',          ReviewCreateView.as_view(),     name='review-create'),

    # Public
    path('public/',   PublicReviewListView.as_view(),  name='review-public-list'),

    # Admin
    path('admin/',            AdminReviewListView.as_view(),   name='admin-review-list'),
    path('admin/<int:pk>/',   AdminReviewDetailView.as_view(), name='admin-review-detail'),
]
