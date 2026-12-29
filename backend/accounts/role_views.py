"""
API views for managing role permissions (Admin only)
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import RolePermission
from .permissions import IsAdmin


# All available permissions with descriptions
AVAILABLE_PERMISSIONS = {
    # ── Booking module ─────────────────────────────────────────────────────────
    'bookings.view':              'View Bookings',
    'bookings.create':            'Create Bookings',
    'bookings.edit':              'Edit Bookings',
    'bookings.delete':            'Delete Bookings',
    'bookings.checkin':           'Check-in Guests',
    'bookings.checkout':          'Check-out Guests',
    # ── Rooms module ───────────────────────────────────────────────────────────
    'rooms.view':                 'View Rooms',
    'rooms.create':               'Create Rooms',
    'rooms.edit':                 'Edit Rooms',
    'rooms.delete':               'Delete Rooms',
    'rooms.availability':         'Manage Availability',
    # ── Packages module ────────────────────────────────────────────────────────
    'packages.view':              'View Packages & Offers',
    'packages.manage':            'Manage Packages & Offers',
    # ── Press & Awards module ──────────────────────────────────────────────────
    'press_awards.view':          'View Press & Awards',
    'press_awards.manage':        'Manage Press & Awards',
    # ── Guests module ──────────────────────────────────────────────────────────
    'guests.view':                'View Guests',
    'guests.create':              'Create Guests',
    'guests.edit':                'Edit Guests',
    'guests.delete':              'Delete Guests',
    # ── HR — management ────────────────────────────────────────────────────────
    'hr.view':                    'View HR Dashboard',
    'hr.employees.view':          'View Employees',
    'hr.employees.create':        'Create Employees',
    'hr.employees.edit':          'Edit Employees',
    'hr.employees.delete':        'Delete Employees',
    'hr.attendance.view':         'View Attendance',
    'hr.attendance.manage':       'Manage Attendance',
    'hr.leaves.view':             'View All Leave Requests',
    'hr.leaves.approve':          'Approve / Reject Leave Requests',
    'hr.shifts.view':             'View Shifts',
    'hr.shifts.manage':           'Manage Shifts',
    'hr.payroll.view':            'View Payroll',
    'hr.payroll.process':         'Process Payroll',
    'hr.calendar.view':           'View HR Calendar (Holidays & Weekends)',
    'hr.devices.view':            'View Fingerprint Devices',
    'hr.devices.manage':          'Manage Fingerprint Devices',
    'hr.training.view':           'View Training Programs',
    'hr.training.create':         'Create Training Programs',
    'hr.training.edit':           'Edit Training Programs',
    'hr.training.delete':         'Delete Training Programs',
    'hr.training.track':          'Track Employee Training',
    'hr.performance.view':        'View Performance Reviews',
    'hr.performance.create':      'Create Performance Reviews',
    'hr.performance.edit':        'Edit Performance Reviews',
    'hr.performance.delete':      'Delete Performance Reviews',
    'hr.performance.submit':      'Submit Performance Reviews',
    'hr.onboarding.view':         'View Onboarding',
    'hr.onboarding.create':       'Create Onboarding',
    'hr.onboarding.edit':         'Edit Onboarding',
    'hr.onboarding.delete':       'Delete Onboarding',
    'hr.onboarding.track':        'Track Onboarding Tasks',
    'hr.documents.view':          'View Employee Documents',
    'hr.documents.upload':        'Upload Documents',
    'hr.documents.delete':        'Delete Documents',
    'hr.documents.download':      'Download Documents',
    'hr.analytics.view':          'View HR Analytics',
    'hr.access.manage':           'Manage HR Access Control',
    # ── HR — Recruitment module ─────────────────────────────────────────────────
    'hr.recruitment.view':        'View Recruitment Pipeline',
    'hr.recruitment.requisition': 'Submit & Approve Vacancy Requisitions',
    'hr.recruitment.vacancy':     'Create & Publish Job Vacancies',
    'hr.recruitment.screen':      'Screen CVs & Shortlist Candidates',
    'hr.recruitment.assess':      'Send Assessments & Schedule Interviews',
    'hr.recruitment.offer':       'Create & Send Offer Letters',
    'hr.recruitment.convert':     'Convert Accepted Candidates to Employees',
    # ── HR — employee self-service ──────────────────────────────────────────────
    # These control whether a role can access My Leave / My Profile pages.
    # Grant to any employee role. Revoke to block access.
    'hr.leave.self_service':      'My Leave — view own balance & submit requests',
    'hr.profile.self_service':    'My Profile — view & update own employee profile',
    # ── Restaurant module ──────────────────────────────────────────────────────
    'restaurant.view':            'View Restaurant Dashboard',
    'restaurant.menu.view':       'View Menu',
    'restaurant.menu.manage':     'Manage Menu',
    'restaurant.orders.view':     'View Orders',
    'restaurant.orders.manage':   'Manage Orders',
    'restaurant.tables.view':     'View Tables',
    'restaurant.tables.manage':   'Manage Tables',
    # ── Reports / Analytics ────────────────────────────────────────────────────
    'reports.view':               'View Reports',
    'reports.export':             'Export Reports',
    'analytics.view':             'View Analytics',
    # ── Admin system ───────────────────────────────────────────────────────────
    'admin.accounts':             'Manage User Accounts',
    'admin.settings':             'Manage System Settings',
    'admin.roles':                'Manage Roles & Permissions',
}


class RolePermissionsListView(APIView):
    """
    GET /api/v1/auth/admin/role-permissions/
    List all roles and their permissions
    
    POST /api/v1/auth/admin/role-permissions/
    Create a new custom role
    """
    permission_classes = [IsAdmin]
    
    def get(self, request):
        roles = RolePermission.objects.all()
        data = [{
            'role': rp.role,
            'role_display': rp.get_display_name(),
            'permissions': rp.permissions,
            'permission_count': len(rp.permissions),
        } for rp in roles]

        return Response({
            'roles': data,
            'available_permissions': AVAILABLE_PERMISSIONS,
        })
    
    def post(self, request):
        """Create a new custom role"""
        role_key = request.data.get('role')
        role_display = request.data.get('role_display', '').strip()
        permissions = request.data.get('permissions', [])

        # Validate inputs
        if not role_key or not role_display:
            return Response(
                {'detail': 'Role key and display name are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate role key format (lowercase, underscores only)
        import re
        if not re.match(r'^[a-z_]+$', role_key):
            return Response(
                {'detail': 'Role key must be lowercase letters and underscores only.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if role already exists
        if RolePermission.objects.filter(role=role_key).exists():
            return Response(
                {'detail': f'Role "{role_key}" already exists.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate permissions
        invalid = [p for p in permissions if p not in AVAILABLE_PERMISSIONS]
        if invalid:
            return Response(
                {'detail': f'Invalid permissions: {", ".join(invalid)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create new role — store display name so it's retrievable later
        role_perm = RolePermission.objects.create(
            role=role_key,
            role_display_name=role_display,
            permissions=permissions,
        )

        return Response({
            'detail': f'Role "{role_display}" created successfully.',
            'role': role_perm.role,
            'role_display': role_perm.get_display_name(),
            'permissions': role_perm.permissions,
            'permission_count': len(role_perm.permissions),
        }, status=status.HTTP_201_CREATED)


class RolePermissionDetailView(APIView):
    """
    GET/PUT/DELETE /api/v1/auth/admin/role-permissions/<role>/
    Get, update or delete permissions for a specific role
    """
    permission_classes = [IsAdmin]
    
    def get(self, request, role):
        try:
            role_perm = RolePermission.objects.get(role=role)
            return Response({
                'role': role_perm.role,
                'role_display': role_perm.get_display_name(),
                'permissions': role_perm.permissions,
            })
        except RolePermission.DoesNotExist:
            return Response(
                {'detail': 'Role not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

    def put(self, request, role):
        """Update permissions for a role"""
        try:
            role_perm = RolePermission.objects.get(role=role)

            # Get new permissions from request
            new_permissions = request.data.get('permissions', [])

            # Validate that all permissions are valid
            invalid = [p for p in new_permissions if p not in AVAILABLE_PERMISSIONS]
            if invalid:
                return Response(
                    {'detail': f'Invalid permissions: {", ".join(invalid)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Update permissions
            role_perm.permissions = new_permissions
            role_perm.save()

            return Response({
                'detail': f'Permissions updated for {role_perm.get_display_name()}',
                'role': role_perm.role,
                'permissions': role_perm.permissions,
                'permission_count': len(role_perm.permissions),
            })

        except RolePermission.DoesNotExist:
            return Response(
                {'detail': 'Role not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

    def delete(self, request, role):
        """Delete a custom role"""
        try:
            role_perm = RolePermission.objects.get(role=role)

            # Prevent deleting built-in roles
            builtin_roles = [
                'guest', 'receptionist', 'staff',
                'hr_manager', 'hr_officer',
                'front_office_manager', 'manager',
                'restaurant_manager', 'admin',
            ]
            if role in builtin_roles:
                return Response(
                    {'detail': 'Cannot delete built-in roles.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            role_display = role_perm.get_display_name()
            role_perm.delete()

            return Response({
                'detail': f'Role "{role_display}" deleted successfully.',
            })

        except RolePermission.DoesNotExist:
            return Response(
                {'detail': 'Role not found.'},
                status=status.HTTP_404_NOT_FOUND
            )


class AvailablePermissionsView(APIView):
    """
    GET /api/v1/auth/admin/available-permissions/
    Get list of all available permissions
    """
    permission_classes = [IsAdmin]
    
    def get(self, request):
        # Group permissions by module
        grouped = {}
        for key, label in AVAILABLE_PERMISSIONS.items():
            module = key.split('.')[0]
            if module not in grouped:
                grouped[module] = []
            grouped[module].append({'key': key, 'label': label})
        
        return Response({
            'permissions': AVAILABLE_PERMISSIONS,
            'grouped': grouped,
        })


class PublicRolePermissionsView(APIView):
    """
    GET /api/v1/auth/role-permissions/public/
    Returns the permissions for every role — no auth required.
    Used by the frontend canAccess() check so any logged-in user
    (including staff/receptionist) can load their role's permissions.
    """
    permission_classes = []  # public

    def get(self, request):
        roles = RolePermission.objects.all()
        data = {rp.role: rp.permissions for rp in roles}
        return Response(data)


class MyPermissionsView(APIView):
    """
    GET /api/v1/auth/my-permissions/
    Returns the permissions for the currently logged-in user's role.
    Used by the frontend to check live access for self-service pages.
    """
    permission_classes = []  # auth optional — returns empty list if unauthenticated

    def get(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response({'role': None, 'permissions': []})
        role = getattr(request.user, 'role', 'guest')
        try:
            rp = RolePermission.objects.get(role=role)
            perms = rp.permissions
        except RolePermission.DoesNotExist:
            perms = []
        return Response({'role': role, 'permissions': perms})
