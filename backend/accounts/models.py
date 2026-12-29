"""
Custom user model and profile types for Bloom Addis Hotel.

Roles:
  guest        – hotel guest / customer
  admin        – full admin
  manager      – front-office manager
  receptionist – check-in / check-out staff
"""
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra):
        extra.setdefault('role', 'admin')
        extra.setdefault('is_staff', True)
        extra.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ('guest',                  'Guest'),
        ('receptionist',           'Receptionist'),
        ('staff',                  'Staff'),
        ('hr_manager',             'HR Manager'),
        ('hr_officer',             'HR Officer'),
        ('front_office_manager',   'Front Office Manager'),
        ('manager',                'Manager'),
        ('restaurant_manager',     'Restaurant Manager'),
        ('admin',                  'Administrator'),
    ]

    email       = models.EmailField(unique=True)
    name        = models.CharField(max_length=200)
    phone       = models.CharField(max_length=30, blank=True)
    nationality = models.CharField(max_length=100, blank=True)
    role        = models.CharField(max_length=20, choices=ROLE_CHOICES, default='guest')
    is_active   = models.BooleanField(default=True)
    is_staff    = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['name']

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.name} <{self.email}> [{self.role}]'

    @property
    def is_admin_staff(self):
        return self.role in ('admin', 'manager', 'hr_manager', 'front_office_manager', 'restaurant_manager', 'receptionist', 'staff')

    @property
    def is_restaurant_staff(self):
        return self.role in ('admin', 'manager', 'restaurant_manager')


# ── Role Permissions Model ────────────────────────────────────────────────────

class RolePermission(models.Model):
    """
    Stores permissions for each role.
    All users with a role inherit these permissions.
    Custom roles created via the API are also supported — no choices constraint.
    """
    # No choices= here so custom roles can be stored without DB validation errors.
    role = models.CharField(max_length=50, unique=True)

    # Human-readable display name (auto-derived for built-in roles; stored for custom ones)
    role_display_name = models.CharField(
        max_length=100, blank=True,
        help_text='Display name. Auto-derived for built-in roles; set explicitly for custom roles.'
    )

    # Store permissions as JSON array
    permissions = models.JSONField(default=list, help_text='List of permission keys')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Built-in role → display name map (mirrors User.ROLE_CHOICES)
    BUILTIN_DISPLAY: dict = {
        'guest':                'Guest',
        'receptionist':         'Receptionist',
        'staff':                'Staff',
        'hr_manager':           'HR Manager',
        'hr_officer':           'HR Officer',
        'front_office_manager': 'Front Office Manager',
        'manager':              'Manager',
        'restaurant_manager':   'Restaurant Manager',
        'admin':                'Administrator',
    }

    class Meta:
        db_table = 'role_permissions'
        verbose_name = 'Role Permission'
        verbose_name_plural = 'Role Permissions'

    def get_display_name(self) -> str:
        """Return the human-readable name for this role."""
        if self.role_display_name:
            return self.role_display_name
        return self.BUILTIN_DISPLAY.get(self.role, self.role.replace('_', ' ').title())

    def __str__(self):
        return f'{self.get_display_name()} - {len(self.permissions)} permissions'

    def has_permission(self, permission_key):
        """Check if this role has a specific permission."""
        return permission_key in self.permissions

