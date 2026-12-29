from rest_framework import serializers
from .models import Package


def _media_url(request, path) -> str:
    if not path:
        return ''
    url = str(path)
    if url.startswith('http'):
        return url
    if not url.startswith('/'):
        url = '/media/' + url.lstrip('/')
    if request is not None:
        return request.build_absolute_uri(url)
    return url


class PackageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model  = Package
        fields = [
            'id', 'title', 'subtitle', 'description',
            'badge', 'badge_type',
            'original_price', 'discounted_price',
            'image', 'image_url',
            'is_active', 'order',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'image_url']

    def get_image_url(self, obj):
        req = self.context.get('request')
        return _media_url(req, obj.image.url if obj.image else '')
