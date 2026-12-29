from django.urls import path
from .views import PackageListView, AdminPackageListCreateView, AdminPackageDetailView

urlpatterns = [
    # Public
    path('',            PackageListView.as_view(),            name='package-list'),
    # Admin CRUD
    path('admin/',      AdminPackageListCreateView.as_view(), name='admin-package-list'),
    path('admin/<int:pk>/', AdminPackageDetailView.as_view(), name='admin-package-detail'),
]
