"""
Create one account for each role for testing
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

User = get_user_model()


class Command(BaseCommand):
    help = 'Create one account for each role for testing'

    def handle(self, *args, **options):
        self.stdout.write('Creating user accounts for each role...\n')
        
        roles_data = [
            {'email': 'admin@hotel.com', 'name': 'Admin User', 'role': 'admin', 'password': 'admin123'},
            {'email': 'receptionist@hotel.com', 'name': 'Reception Staff', 'role': 'receptionist', 'password': 'reception123'},
            {'email': 'staff@hotel.com', 'name': 'Hotel Staff', 'role': 'staff', 'password': 'staff123'},
            {'email': 'hrmanager@hotel.com', 'name': 'HR Manager', 'role': 'hr_manager', 'password': 'hr123'},
            {'email': 'frontmanager@hotel.com', 'name': 'Front Office Manager', 'role': 'front_office_manager', 'password': 'front123'},
            {'email': 'restaurant@hotel.com', 'name': 'Restaurant Manager', 'role': 'restaurant_manager', 'password': 'restaurant123'},
            {'email': 'guest@hotel.com', 'name': 'Hotel Guest', 'role': 'guest', 'password': 'guest123'},
        ]

        for user_data in roles_data:
            user, created = User.objects.get_or_create(
                email=user_data['email'],
                defaults={
                    'name': user_data['name'],
                    'role': user_data['role'],
                    'is_staff': user_data['role'] != 'guest'
                }
            )
            if created:
                user.set_password(user_data['password'])
                user.save()
                self.stdout.write(f'✓ Created: {user_data["email"]} ({user_data["role"]})')
            else:
                self.stdout.write(f'- Exists: {user_data["email"]} ({user_data["role"]})')

        self.stdout.write(self.style.SUCCESS('\n✅ All accounts ready!'))
        self.stdout.write('\nTest accounts:')
        for user_data in roles_data:
            role_display = user_data["role"].replace('_', ' ').upper()
            self.stdout.write(f'  {role_display}: {user_data["email"]} / {user_data["password"]}')