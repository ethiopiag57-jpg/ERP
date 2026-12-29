"""
Serializers for the accounts app.
"""
from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Full user info — used for profile endpoints."""
    class Meta:
        model  = User
        fields = ['id', 'email', 'name', 'phone', 'nationality', 'role', 'created_at']
        read_only_fields = ['id', 'role', 'created_at']


class GuestRegisterSerializer(serializers.ModelSerializer):
    """Register a new guest account."""
    password  = serializers.CharField(write_only=True, min_length=6)
    password2 = serializers.CharField(write_only=True, label='Confirm Password')

    class Meta:
        model  = User
        fields = ['email', 'name', 'phone', 'nationality', 'password', 'password2']

    def validate(self, attrs):
        if attrs['password'] != attrs.pop('password2'):
            raise serializers.ValidationError({'password2': 'Passwords do not match.'})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(role='guest', **validated_data)


class AdminCreateSerializer(serializers.ModelSerializer):
    """Create an admin/manager/receptionist account (superadmin only)."""
    password = serializers.CharField(write_only=True, min_length=6)
    ALLOWED_ROLES = ['admin', 'hr_manager', 'front_office_manager', 'restaurant_manager', 'staff']

    class Meta:
        model  = User
        fields = ['email', 'name', 'phone', 'role', 'password']

    def validate_role(self, value):
        if value not in self.ALLOWED_ROLES:
            raise serializers.ValidationError(f'Role must be one of {self.ALLOWED_ROLES}')
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            is_staff=True,
            **validated_data,
        )
        return user


class LoginSerializer(serializers.Serializer):
    """Email + password → JWT pair + user info."""
    email    = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, attrs):
        from django.contrib.auth import authenticate
        user = authenticate(
            request=self.context.get('request'),
            username=attrs['email'],
            password=attrs['password'],
        )
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled.')
        attrs['user'] = user
        return attrs


class TokenResponseSerializer(serializers.Serializer):
    """Return access + refresh tokens alongside user info."""
    @staticmethod
    def get_tokens(user):
        refresh = RefreshToken.for_user(user)
        return {
            'access':  str(refresh.access_token),
            'refresh': str(refresh),
            'user':    UserSerializer(user).data,
        }


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField()
    new_password = serializers.CharField(min_length=6)

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Old password is incorrect.')
        return value
