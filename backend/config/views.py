import json
import re
import urllib.request
import urllib.error
from datetime import timedelta

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.views import APIView
from django.utils import timezone
from .models import SystemSettings, ConfigBackup, HotelSettings, SpecialPackage, StoryPost, SocialFeedConfig, PressAward
from .serializers import (
    SystemSettingsSerializer, ConfigBackupSerializer,
    HotelSettingsSerializer, SpecialPackageSerializer, StoryPostSerializer,
    SocialFeedConfigSerializer, PressAwardSerializer,
)


class IsAdmin(IsAuthenticated):
    """Only admin users can access"""
    def has_permission(self, request, view):
        return super().has_permission(request, view) and \
               request.user.role == 'admin'


class HasPackagesManage(IsAuthenticated):
    """Allow admin OR any authenticated user with packages.manage DB permission."""
    message = 'You do not have permission to perform this action.'

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.role == 'admin':
            return True
        # Check live DB permission
        from accounts.models import RolePermission
        try:
            rp = RolePermission.objects.get(role=request.user.role)
            return 'packages.manage' in rp.permissions
        except RolePermission.DoesNotExist:
            return False


class HasPressAwardsManage(IsAuthenticated):
    """Allow admin OR any authenticated user with press_awards.manage DB permission."""
    message = 'You do not have permission to perform this action.'

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.role == 'admin':
            return True
        # Check live DB permission
        from accounts.models import RolePermission
        try:
            rp = RolePermission.objects.get(role=request.user.role)
            return 'press_awards.manage' in rp.permissions
        except RolePermission.DoesNotExist:
            return False


class SystemSettingsViewSet(viewsets.ModelViewSet):
    """API endpoint for system settings (Admin only)"""
    queryset = SystemSettings.objects.all()
    serializer_class = SystemSettingsSerializer
    permission_classes = [IsAdmin]
    
    @action(detail=False, methods=['get'])
    def grouped(self, request):
        """Return settings grouped by category"""
        settings = self.get_queryset()
        grouped = {}
        
        for setting in settings:
            if setting.category not in grouped:
                grouped[setting.category] = {}
            
            # Convert snake_case key to camelCase for frontend
            key_camel = self._to_camel_case(setting.key)
            value = '***' if setting.is_secret else setting.value
            grouped[setting.category][key_camel] = value
        
        return Response(grouped)
    
    @action(detail=False, methods=['put'])
    def bulk_update(self, request):
        """Update multiple settings at once"""
        category = request.data.get('category')
        settings_data = request.data.get('settings', {})
        
        if not category:
            return Response(
                {'error': 'Category is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        updated_count = 0
        for key, value in settings_data.items():
            # Convert camelCase to snake_case
            key_snake = self._to_snake_case(key)
            setting, created = SystemSettings.objects.update_or_create(
                category=category,
                key=key_snake,
                defaults={
                    'value': str(value),
                    'updated_by': request.user
                }
            )
            updated_count += 1
        
        return Response({
            'success': True,
            'message': 'Settings updated successfully',
            'updated_count': updated_count
        })
    
    def _to_camel_case(self, snake_str):
        """Convert snake_case to camelCase"""
        components = snake_str.split('_')
        return components[0] + ''.join(x.title() for x in components[1:])
    
    def _to_snake_case(self, camel_str):
        """Convert camelCase to snake_case"""
        return re.sub(r'(?<!^)(?=[A-Z])', '_', camel_str).lower()


class ConfigBackupViewSet(viewsets.ModelViewSet):
    """API endpoint for configuration backups"""
    queryset = ConfigBackup.objects.all()
    serializer_class = ConfigBackupSerializer
    permission_classes = [IsAdmin]
    
    def create(self, request):
        """Create a new backup"""
        name = request.data.get('name')
        configurations = request.data.get('configurations', [])
        
        if not name:
            return Response(
                {'error': 'Backup name is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Collect backup data
        backup_data = {
            'timestamp': timezone.now().isoformat(),
            'configurations': {}
        }
        
        # Add system settings if requested
        if 'System Settings' in configurations:
            settings = SystemSettings.objects.all()
            backup_data['configurations']['system_settings'] = [
                {
                    'category': s.category,
                    'key': s.key,
                    'value': s.value,
                    'is_secret': s.is_secret
                }
                for s in settings
            ]
        
        # Calculate size
        backup_json = json.dumps(backup_data)
        size_bytes = len(backup_json.encode('utf-8'))
        
        # Create backup
        backup = ConfigBackup.objects.create(
            name=name,
            backup_type='manual',
            backup_data=backup_data,
            size_bytes=size_bytes,
            created_by=request.user
        )
        
        serializer = self.get_serializer(backup)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def restore(self, request, pk=None):
        """Restore a backup"""
        backup = self.get_object()
        
        try:
            # Restore system settings
            if 'system_settings' in backup.backup_data.get('configurations', {}):
                settings_data = backup.backup_data['configurations']['system_settings']
                for setting_data in settings_data:
                    SystemSettings.objects.update_or_create(
                        category=setting_data['category'],
                        key=setting_data['key'],
                        defaults={
                            'value': setting_data['value'],
                            'is_secret': setting_data.get('is_secret', False),
                            'updated_by': request.user
                        }
                    )
            
            return Response({
                'success': True,
                'message': f'Backup "{backup.name}" restored successfully'
            })
        except Exception as e:
            return Response(
                {'error': f'Restore failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class HotelSettingsView(APIView):
    """
    GET  /api/v1/config/hotel-settings/  — retrieve singleton (any authenticated user)
    PATCH/POST /api/v1/config/hotel-settings/  — partial update (admin only)
    Supports both JSON and multipart/form-data (for logo / favicon file uploads).
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        # Public GET — hotel branding (name, logo) needed on login page before auth
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return []   # AllowAny for reads
        # Only admins can write
        return [IsAdmin()]

    def get(self, request):
        obj = HotelSettings.get_settings()
        serializer = HotelSettingsSerializer(obj, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        return self._update(request)

    def patch(self, request):
        return self._update(request)

    def _update(self, request):
        obj = HotelSettings.get_settings()
        serializer = HotelSettingsSerializer(
            obj,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SocialFeedConfigView(APIView):
    """
    GET  /api/v1/config/social-feed/config/  — retrieve config (admin only, token masked)
    PATCH/POST                               — save credentials (admin only)
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        return [IsAdmin()]

    def get(self, request):
        obj = SocialFeedConfig.get_config()
        serializer = SocialFeedConfigSerializer(obj)
        return Response(serializer.data)

    def post(self, request):
        return self._update(request)

    def patch(self, request):
        return self._update(request)

    def _update(self, request):
        obj = SocialFeedConfig.get_config()
        serializer = SocialFeedConfigSerializer(obj, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(updated_by=request.user)
            # Bust the cache when credentials change
            SocialFeedConfig.objects.filter(pk=1).update(
                _instagram_cache=[],
                _instagram_cache_at=None,
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SocialFeedPostsView(APIView):
    """
    GET /api/v1/config/social-feed/posts/
    Public endpoint — proxies Instagram Graph API and caches results in DB.
    Falls back to empty list if not configured or API fails.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        cfg = SocialFeedConfig.get_config()

        if not cfg.instagram_enabled or not cfg.instagram_access_token:
            return Response({'instagram': []})

        # Check cache freshness
        cache_ttl = timedelta(minutes=cfg.instagram_cache_minutes or 30)
        cache_valid = (
            cfg._instagram_cache_at and
            cfg._instagram_cache and
            (timezone.now() - cfg._instagram_cache_at) < cache_ttl
        )

        if cache_valid:
            return Response({'instagram': cfg._instagram_cache})

        # Fetch from Instagram Graph API
        posts = self._fetch_instagram(cfg)

        # Persist cache
        SocialFeedConfig.objects.filter(pk=1).update(
            _instagram_cache=posts,
            _instagram_cache_at=timezone.now(),
        )

        return Response({'instagram': posts})

    def _fetch_instagram(self, cfg):
        """
        Calls Instagram Graph API:
        GET /{user-id}/media?fields=id,media_type,media_url,thumbnail_url,permalink,caption,timestamp
        """
        limit = cfg.instagram_posts_limit or 8
        fields = 'id,media_type,media_url,thumbnail_url,permalink,caption,timestamp'
        url = (
            f'https://graph.instagram.com/{cfg.instagram_user_id}/media'
            f'?fields={fields}&limit={limit}&access_token={cfg.instagram_access_token}'
        )
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'BloomHotel/1.0'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode())
            posts = []
            for item in data.get('data', []):
                media_type = item.get('media_type', '')
                posts.append({
                    'id':          item.get('id'),
                    'media_type':  media_type,
                    'image_url':   item.get('media_url') if media_type != 'VIDEO'
                                   else item.get('thumbnail_url', ''),
                    'video_url':   item.get('media_url') if media_type == 'VIDEO' else None,
                    'permalink':   item.get('permalink', ''),
                    'caption':     (item.get('caption') or '')[:120],
                    'timestamp':   item.get('timestamp', ''),
                    'source':      'instagram',
                })
            return posts
        except Exception as exc:
            # Log but don't crash — return empty so UI falls back gracefully
            import logging
            logging.getLogger(__name__).warning('Instagram feed fetch failed: %s', exc)
            return []


class PressAwardViewSet(viewsets.ModelViewSet):
    """
    Public GET  /api/v1/config/press-awards/      — active items (no auth)
    Staff CRUD  /api/v1/config/press-awards/{id}/ — requires press_awards.manage permission
    """
    serializer_class = PressAwardSerializer

    def get_queryset(self):
        # Any authenticated non-guest staff sees all items in the admin panel
        is_staff = (
            self.request.user and
            self.request.user.is_authenticated and
            getattr(self.request.user, 'role', 'guest') != 'guest'
        )
        if self.request.method in ('GET', 'HEAD', 'OPTIONS') and not is_staff:
            return PressAward.objects.filter(is_active=True)
        return PressAward.objects.all()

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [HasPressAwardsManage()]


class StoryPostViewSet(viewsets.ModelViewSet):
    """
    Public GET  /api/v1/config/story-posts/      — list active posts (no auth)
    Admin CRUD  /api/v1/config/story-posts/{id}/ — full CRUD (admin only)
    """
    serializer_class = StoryPostSerializer
    parser_classes   = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        is_admin = (
            self.request.user and
            self.request.user.is_authenticated and
            getattr(self.request.user, 'role', '') == 'admin'
        )
        if self.request.method in ('GET', 'HEAD', 'OPTIONS') and not is_admin:
            return StoryPost.objects.filter(is_active=True)
        return StoryPost.objects.all()

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsAdmin()]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx


class SpecialPackageViewSet(viewsets.ModelViewSet):
    """
    Public GET  /api/v1/config/packages/         — list active packages (no auth)
    Admin/FOM CRUD  /api/v1/config/packages/{id}/ — requires packages.manage permission
    """
    serializer_class = SpecialPackageSerializer

    def get_queryset(self):
        # Authenticated users with manage permission can see all packages
        is_manager = (
            self.request.user and self.request.user.is_authenticated
            and getattr(self.request.user, 'role', '') in ('admin',)
        )
        # Show all to any authenticated staff for admin panel reads
        if self.request.user and self.request.user.is_authenticated and \
                getattr(self.request.user, 'role', '') != 'guest':
            return SpecialPackage.objects.all()
        # Public: only active
        return SpecialPackage.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [HasPackagesManage()]


class AppUpdateView(APIView):
    """
    GET /api/v1/config/app-update/
    Public — returns the latest app announcement/update notice.
    Admin sets the message via system settings key 'app_update_message'.
    Returns null if no active announcement.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            setting = SystemSettings.objects.filter(
                category='announcements',
                key='app_update_message',
            ).first()
            if not setting or not setting.value or setting.value.strip() in ('', 'null', 'none'):
                return Response({'update': None})
            return Response({
                'update': {
                    'message':  setting.value,
                    'type':     'info',      # info | warning | success
                    'updated_at': setting.updated_at.isoformat() if hasattr(setting, 'updated_at') else None,
                }
            })
        except Exception:
            return Response({'update': None})


class RecommendedRoomsView(APIView):
    """
    GET /api/v1/config/recommended-rooms/
    Public — returns featured/recommended rooms.
    Returns the top 3 rooms: featured ones first, then by price ascending.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        from rooms.models import Room
        from rooms.serializers import RoomListSerializer

        # Featured rooms first, then by popularity (lower price = more bookings typically)
        rooms = Room.objects.filter(is_available=True).order_by('-tier', 'price')[:6]
        serializer = RoomListSerializer(rooms, many=True, context={'request': request})
        return Response({
            'rooms': serializer.data,
            'count': rooms.count(),
        })
