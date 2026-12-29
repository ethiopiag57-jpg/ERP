"""Admin Operations Views"""
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsAdminStaff
from .models import StringConfiguration
from .serializers import StringConfigurationSerializer


class StringConfigurationView(APIView):
    """
    GET /api/v1/admin/string-configuration/ — retrieve singleton string config
    POST/PUT /api/v1/admin/string-configuration/ — save/update string config
    """
    permission_classes = [IsAdminStaff]

    def get(self, request):
        try:
            config = StringConfiguration.objects.get()
        except StringConfiguration.DoesNotExist:
            # Create default config if it doesn't exist
            config = StringConfiguration.objects.create()
        
        serializer = StringConfigurationSerializer(config)
        return Response(serializer.data)

    def post(self, request):
        try:
            config = StringConfiguration.objects.get()
        except StringConfiguration.DoesNotExist:
            config = StringConfiguration.objects.create()
        
        serializer = StringConfigurationSerializer(
            config,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request):
        try:
            config = StringConfiguration.objects.get()
        except StringConfiguration.DoesNotExist:
            config = StringConfiguration.objects.create()
        
        serializer = StringConfigurationSerializer(
            config,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
