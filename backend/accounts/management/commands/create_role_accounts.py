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

        # Also ensure the 8 named quick-login employees (EMP-001..EMP-008) exist
        try:
            from datetime import date
            from hr.models import Department, Position, Employee

            quick_emps = [
                ('EMP-001', 'Abebe',  'Girma',   'abebe@bloomhotel.com',  'Abebe@123',  'staff',              'Front Office',   'Front Desk Manager', 'active',   'full_time', '2020-01-15'),
                ('EMP-002', 'Sara',   'Tadesse', 'sara@bloomhotel.com',   'Sara@123',   'staff',              'Housekeeping',   'Head Housekeeper',   'active',   'full_time', '2019-06-01'),
                ('EMP-003', 'Dawit',  'Haile',   'dawit@bloomhotel.com',  'Dawit@123',  'restaurant_manager', 'Restaurant',     'Chef',               'active',   'full_time', '2021-03-10'),
                ('EMP-004', 'Meron',  'Bekele',  'meron@bloomhotel.com',  'Meron@123',  'hr_officer',         'Administration', 'HR Officer',         'active',   'full_time', '2020-09-01'),
                ('EMP-005', 'Kebede', 'Alemu',   'kebede@bloomhotel.com', 'Kebede@123', 'staff',              'Security',       'Security Supervisor','active',   'full_time', '2018-11-20'),
                ('EMP-006', 'Tigist', 'Worku',   'tigist@bloomhotel.com', 'Tigist@123', 'staff',              'Front Office',   'Receptionist',       'active',   'full_time', '2022-01-10'),
                ('EMP-007', 'Yonas',  'Tesfaye', 'yonas@bloomhotel.com',  'Yonas@123',  'staff',              'Restaurant',     'Waiter',             'inactive', 'part_time', '2023-05-15'),
                ('EMP-008', 'Hana',   'Girma',   'hana@bloomhotel.com',   'Hana@123',   'staff',              'Housekeeping',   'Housekeeper',        'on_leave', 'full_time', '2021-08-20'),
            ]
            for emp_id, fn, ln, email, pwd, role, dept_name, pos_title, st, etype, hdate in quick_emps:
                dept, _ = Department.objects.get_or_create(name=dept_name)
                pos, _  = Position.objects.get_or_create(title=pos_title, defaults={'department': dept})
                user, u_created = User.objects.get_or_create(
                    email=email,
                    defaults={'name': f'{fn} {ln}', 'role': role, 'is_staff': True},
                )
                if u_created:
                    user.set_password(pwd)
                    user.save()
                if not Employee.objects.filter(employee_id=emp_id).exists():
                    Employee.objects.create(
                        employee_id=emp_id,
                        user=user,
                        first_name=fn,
                        last_name=ln,
                        name=f'{fn} {ln}',
                        email=email,
                        department=dept,
                        position=pos,
                        status=st,
                        employment_type=etype,
                        hire_date=date.fromisoformat(hdate),
                    )
        except Exception as exc:
            self.stdout.write(self.style.WARNING(f'Quick employee seed skipped: {exc}'))

        self.stdout.write(self.style.SUCCESS('\n✅ All accounts ready!'))
        self.stdout.write('\nTest accounts:')
        for user_data in roles_data:
            role_display = user_data["role"].replace('_', ' ').upper()
            self.stdout.write(f'  {role_display}: {user_data["email"]} / {user_data["password"]}')