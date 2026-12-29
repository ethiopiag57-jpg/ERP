"""HR permissions — reuses IsAdminStaff and adds IsHRStaff."""
from rest_framework.permissions import BasePermission

# Roles allowed to access HR endpoints
HR_ALLOWED_ROLES = ('admin', 'manager', 'hr_officer', 'hr_manager',
                    'front_office_manager', 'receptionist', 'staff',
                    'restaurant_manager')

class IsHRStaff(BasePermission):
    """Allow any authenticated staff user to access HR endpoints."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            getattr(request.user, 'role', None) in HR_ALLOWED_ROLES
        )


class IsAdminOnly(BasePermission):
    """Allow only admin role."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            getattr(request.user, 'role', None) == 'admin'
        )
