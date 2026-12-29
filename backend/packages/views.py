from rest_framework import generics, status, permissions
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminStaff
from .models import Package
from .serializers import PackageSerializer


# ── Public: active packages ────────────────────────────────────────────────────
class PackageListView(generics.ListAPIView):
    """GET /api/v1/packages/  — public, returns only active packages."""
    serializer_class   = PackageSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class   = None

    def get_queryset(self):
        return Package.objects.filter(is_active=True)


# ── Admin: full CRUD ───────────────────────────────────────────────────────────
class AdminPackageListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/v1/packages/admin/"""
    serializer_class   = PackageSerializer
    permission_classes = [IsAdminStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]
    pagination_class   = None
    queryset           = Package.objects.all()

    def perform_create(self, serializer):
        serializer.save()

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx


class AdminPackageDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/packages/admin/<id>/"""
    serializer_class   = PackageSerializer
    permission_classes = [IsAdminStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]
    queryset           = Package.objects.all()

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)
