"""
Custom DRF permission classes for Bloom Addis Hotel.
"""
from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Allow access only to admin users."""
    message = 'Administrator access required.'

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == 'admin'
        )


class IsAdminStaff(BasePermission):
    """Allow access only to admin, manager, or receptionist users."""
    message = 'Admin or staff access required.'

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_admin_staff
        )


class IsGuestOwnerOrAdminStaff(BasePermission):
    """Allow guests to access only their own resources; staff can access all."""
    message = 'You do not have permission to access this resource.'

    def has_object_permission(self, request, view, obj):
        if request.user.is_admin_staff:
            return True
        # Object must have a guest field pointing to the requesting user
        guest = getattr(obj, 'guest', None)
        return guest == request.user
