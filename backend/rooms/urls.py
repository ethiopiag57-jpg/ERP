from django.urls import path
from .views import (
    RoomListView,
    RoomDetailView,
    RoomAvailabilityView,
    AdminRoomListView,
    AdminRoomCreateView,
    AdminRoomDetailView,
    AdminRoomGalleryView,
    AdminRoomGalleryDeleteView,
    FacilityListView,
    FacilityDetailView,
    AdminPhysicalRoomListView,
    AdminPhysicalRoomDetailView,
    AdminAvailableUnitsView,
)

urlpatterns = [
    # Public
    path('',                             RoomListView.as_view(),              name='room-list'),
    path('<int:pk>/',                    RoomDetailView.as_view(),             name='room-detail'),
    path('<int:pk>/availability/',       RoomAvailabilityView.as_view(),       name='room-availability'),

    # Facilities
    path('facilities/',                  FacilityListView.as_view(),           name='facility-list'),
    path('facilities/<int:pk>/',         FacilityDetailView.as_view(),         name='facility-detail'),

    # Physical room units — must come before generic admin/<int:pk> routes
    path('admin/units/',                        AdminPhysicalRoomListView.as_view(),   name='admin-unit-list'),
    path('admin/units/available/',              AdminAvailableUnitsView.as_view(),     name='admin-unit-available'),
    path('admin/units/<int:pk>/',               AdminPhysicalRoomDetailView.as_view(), name='admin-unit-detail'),

    # Admin room management — gallery routes MUST come before <int:pk> to avoid routing conflict
    path('admin/',                       AdminRoomListView.as_view(),          name='admin-room-list'),
    path('admin/create/',                AdminRoomCreateView.as_view(),        name='admin-room-create'),
    path('admin/gallery/<int:image_id>/',AdminRoomGalleryDeleteView.as_view(), name='admin-room-gallery-delete'),
    path('admin/<int:pk>/',              AdminRoomDetailView.as_view(),        name='admin-room-detail'),
    path('admin/<int:pk>/gallery/',      AdminRoomGalleryView.as_view(),       name='admin-room-gallery'),
]
