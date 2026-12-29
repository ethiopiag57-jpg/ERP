from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'system-settings', views.SystemSettingsViewSet, basename='system-settings')
router.register(r'backups', views.ConfigBackupViewSet, basename='config-backup')
router.register(r'packages', views.SpecialPackageViewSet, basename='special-package')
router.register(r'press-awards', views.PressAwardViewSet, basename='press-award')
router.register(r'story-posts', views.StoryPostViewSet, basename='story-post')

urlpatterns = [
    path('', include(router.urls)),
    path('hotel-settings/', views.HotelSettingsView.as_view(), name='hotel-settings'),
    path('social-feed/config/', views.SocialFeedConfigView.as_view(), name='social-feed-config'),
    path('social-feed/posts/',  views.SocialFeedPostsView.as_view(),  name='social-feed-posts'),
    path('app-update/',         views.AppUpdateView.as_view(),         name='app-update'),
    path('recommended-rooms/',  views.RecommendedRoomsView.as_view(),  name='recommended-rooms'),
]
