from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'configuration', views.FrontOfficeConfigurationViewSet, basename='frontoffice-configuration')

urlpatterns = [
    path('', include(router.urls)),
]
