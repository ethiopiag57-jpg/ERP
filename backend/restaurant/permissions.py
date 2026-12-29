"""
Permission classes for the restaurant module.
"""
from rest_framework.permissions import BasePermission


class IsRestaurantManager(BasePermission):
    """
    Allow access to users with role = 'restaurant_manager',
    or any existing admin-staff role (admin, manager, front_office_manager, receptionist).
    """
    message = 'Restaurant Manager access required.'

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.user.role in (
            'restaurant_manager', 'admin', 'manager', 'front_office_manager', 'receptionist',
        )


class IsRestaurantStaffOrReadOnly(BasePermission):
    """
    Safe (read) methods are open to everyone (AllowAny for GET/HEAD/OPTIONS).
    Write methods require restaurant_manager / admin / manager / front_office_manager / receptionist.
    """
    def has_permission(self, request, view):
        from rest_framework.permissions import SAFE_METHODS
        if request.method in SAFE_METHODS:
            return True   # public read access — menu display
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role in ('restaurant_manager', 'admin', 'manager', 'front_office_manager', 'receptionist')
        )
