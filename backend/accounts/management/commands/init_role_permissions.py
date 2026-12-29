"""
Initialize default role permissions
"""
from django.core.management.base import BaseCommand
from accounts.models import RolePermission


class Command(BaseCommand):
    help = 'Initialize default role permissions'

    def handle(self, *args, **options):
        self.stdout.write('Initializing role permissions...\n')
        
        # All available permissions
        all_permissions = [
            # Bookings
            'bookings.view', 'bookings.create', 'bookings.edit', 'bookings.delete',
            'bookings.checkin', 'bookings.checkout',
            # Rooms
            'rooms.view', 'rooms.create', 'rooms.edit', 'rooms.delete', 'rooms.availability',
            # Packages & Press Awards & Gallery
            'packages.view', 'packages.manage',
            'press_awards.view', 'press_awards.manage',
            'gallery.view', 'gallery.manage',
            # Guests
            'guests.view', 'guests.create', 'guests.edit', 'guests.delete',
            # HR management
            'hr.view', 'hr.employees.view', 'hr.employees.create', 'hr.employees.edit',
            'hr.employees.delete', 'hr.attendance.view', 'hr.attendance.manage',
            'hr.leaves.view', 'hr.leaves.approve', 'hr.shifts.view', 'hr.shifts.manage',
            'hr.payroll.view', 'hr.payroll.process', 'hr.devices.view', 'hr.devices.manage',
            'hr.calendar.view',
            # New HR Advanced Features
            'hr.training.view', 'hr.training.create', 'hr.training.edit', 'hr.training.delete',
            'hr.training.track',
            'hr.performance.view', 'hr.performance.create', 'hr.performance.edit',
            'hr.performance.delete', 'hr.performance.submit',
            'hr.onboarding.view', 'hr.onboarding.create', 'hr.onboarding.edit',
            'hr.onboarding.delete', 'hr.onboarding.track',
            'hr.documents.view', 'hr.documents.upload', 'hr.documents.delete',
            'hr.documents.download',
            'hr.analytics.view', 'hr.access.manage',
            # HR self-service (employee portal pages)
            'hr.leave.self_service', 'hr.profile.self_service',
            # Restaurant
            'restaurant.view', 'restaurant.menu.view', 'restaurant.menu.manage',
            'restaurant.orders.view', 'restaurant.orders.manage',
            'restaurant.tables.view', 'restaurant.tables.manage',
            'restaurant.outlets.manage',
            # Reports
            'reports.view', 'reports.export', 'analytics.view',
            # Admin
            'admin.accounts', 'admin.settings', 'admin.roles',
        ]
        
        # Default permissions for each role
        defaults = {
            'guest': [],

            'receptionist': [
                'bookings.view', 'bookings.create', 'bookings.edit',
                'bookings.checkin', 'bookings.checkout',
                'guests.view', 'guests.create', 'guests.edit',
                'rooms.view',
                'hr.leave.self_service', 'hr.profile.self_service',
            ],

            'staff': [
                'hr.leave.self_service', 'hr.profile.self_service',
            ],

            'hr_manager': [
                'hr.view', 'hr.employees.view', 'hr.employees.create', 'hr.employees.edit',
                'hr.attendance.view', 'hr.attendance.manage',
                'hr.leaves.view', 'hr.leaves.approve',
                'hr.shifts.view', 'hr.shifts.manage',
                'hr.payroll.view', 'hr.payroll.process',
                'hr.calendar.view',
                'hr.devices.view', 'hr.devices.manage',
                'hr.training.view', 'hr.training.create', 'hr.training.edit', 'hr.training.delete',
                'hr.training.track',
                'hr.performance.view', 'hr.performance.create', 'hr.performance.edit',
                'hr.performance.delete', 'hr.performance.submit',
                'hr.onboarding.view', 'hr.onboarding.create', 'hr.onboarding.edit',
                'hr.onboarding.delete', 'hr.onboarding.track',
                'hr.documents.view', 'hr.documents.upload', 'hr.documents.delete',
                'hr.documents.download',
                'hr.analytics.view',
                'hr.id_cards.view',
                'hr.recruitment.view', 'hr.recruitment.requisition', 'hr.recruitment.vacancy',
                'hr.recruitment.screen', 'hr.recruitment.assess', 'hr.recruitment.offer',
                'hr.recruitment.convert',
                'hr.leave.self_service', 'hr.profile.self_service',
                'reports.view',
            ],

            'hr_officer': [
                'hr.view', 'hr.employees.view', 'hr.employees.edit',
                'hr.attendance.view', 'hr.attendance.manage',
                'hr.leaves.view', 'hr.leaves.approve',
                'hr.shifts.view', 'hr.shifts.manage',
                'hr.calendar.view',
                'hr.documents.view', 'hr.documents.upload', 'hr.documents.download',
                'hr.id_cards.view',
                'hr.recruitment.view', 'hr.recruitment.screen',
                'hr.leave.self_service', 'hr.profile.self_service',
                'reports.view',
            ],

            'front_office_manager': [
                'bookings.view', 'bookings.create', 'bookings.edit', 'bookings.delete',
                'bookings.checkin', 'bookings.checkout',
                'rooms.view', 'rooms.edit', 'rooms.availability',
                'packages.view', 'packages.manage',
                'press_awards.view', 'press_awards.manage',
                'gallery.view', 'gallery.manage',
                'guests.view', 'guests.create', 'guests.edit',
                'reports.view', 'reports.export', 'analytics.view',
                'hr.leave.self_service', 'hr.profile.self_service',
            ],

            # manager has the same scope as front_office_manager
            'manager': [
                'bookings.view', 'bookings.create', 'bookings.edit', 'bookings.delete',
                'bookings.checkin', 'bookings.checkout',
                'rooms.view', 'rooms.edit', 'rooms.availability',
                'packages.view', 'packages.manage',
                'press_awards.view', 'press_awards.manage',
                'gallery.view', 'gallery.manage',
                'guests.view', 'guests.create', 'guests.edit',
                'reports.view', 'reports.export', 'analytics.view',
                'hr.leave.self_service', 'hr.profile.self_service',
            ],

            'restaurant_manager': [
                'restaurant.view', 'restaurant.menu.view', 'restaurant.menu.manage',
                'restaurant.orders.view', 'restaurant.orders.manage',
                'restaurant.tables.view', 'restaurant.tables.manage',
                'restaurant.outlets.manage',
                'reports.view',
                'hr.leave.self_service', 'hr.profile.self_service',
            ],

            'admin': all_permissions,
        }
        
        # Display names for built-in roles
        display_names = {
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

        for role, perms in defaults.items():
            role_perm, created = RolePermission.objects.get_or_create(
                role=role,
                defaults={
                    'permissions': perms,
                    'role_display_name': display_names.get(role, ''),
                }
            )
            # Always sync permissions and display name
            changed = False
            if role_perm.permissions != perms:
                role_perm.permissions = perms
                changed = True
            if not role_perm.role_display_name and role in display_names:
                role_perm.role_display_name = display_names[role]
                changed = True
            if changed:
                role_perm.save()
                self.stdout.write(self.style.SUCCESS(f'✅ Updated: {role} ({len(perms)} permissions)'))
            elif created:
                self.stdout.write(self.style.SUCCESS(f'✅ Created: {role} ({len(perms)} permissions)'))
            else:
                self.stdout.write(f'   {role} already up to date ({len(role_perm.permissions)} permissions)')
        
        self.stdout.write(self.style.SUCCESS('\n✅ Done!'))
