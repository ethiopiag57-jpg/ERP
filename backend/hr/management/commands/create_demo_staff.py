"""
Django management command to create demo staff accounts with sample data.
Usage: python manage.py create_demo_staff
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import datetime, timedelta, date
from decimal import Decimal
import random

from hr.models import (
    Department, Position, Employee, LeaveType, LeaveRequest,
    AttendanceRecord, Shift, ShiftAssignment, Payslip, PayrollRun,
    Allowance, EmployeeAllowance
)

User = get_user_model()


class Command(BaseCommand):
    help = 'Create demo staff accounts with sample HR data'

    def add_arguments(self, parser):
        parser.add_argument(
            '--delete',
            action='store_true',
            help='Delete existing demo data before creating new',
        )

    def handle(self, *args, **options):
        if options['delete']:
            self.stdout.write(self.style.WARNING('Deleting existing demo data...'))
            self.delete_demo_data()

        self.stdout.write(self.style.SUCCESS('Creating demo staff accounts...'))
        
        # Create departments if they don't exist
        departments = self.create_departments()
        
        # Create positions
        positions = self.create_positions(departments)
        
        # Create leave types
        leave_types = self.create_leave_types()
        
        # Create shifts
        shifts = self.create_shifts(departments)
        
        # Create allowance types
        allowances = self.create_allowances()
        
        # Create demo staff users and employees
        demo_staff = self.create_demo_staff(departments, positions)
        
        # Create employee allowances
        self.create_employee_allowances(demo_staff, allowances)
        
        # Create attendance records
        self.create_attendance_records(demo_staff)
        
        # Create shift assignments
        self.create_shift_assignments(demo_staff, shifts)
        
        # Create leave requests
        self.create_leave_requests(demo_staff, leave_types)
        
        # Create payroll data
        self.create_payroll_data(demo_staff)
        
        self.stdout.write(self.style.SUCCESS('\n' + '='*60))
        self.stdout.write(self.style.SUCCESS('Demo Staff Accounts Created Successfully!'))
        self.stdout.write(self.style.SUCCESS('='*60))
        
        self.stdout.write(self.style.SUCCESS('\n📋 DEMO ACCOUNTS:\n'))
        for staff in demo_staff:
            self.stdout.write(f"\n{staff['employee'].name} ({staff['employee'].position.title})")
            self.stdout.write(f"  📧 Email: {staff['user'].email}")
            self.stdout.write(f"  🔑 Password: {staff['password']}")
            self.stdout.write(f"  👤 Role: {staff['employee'].role}")
            self.stdout.write(f"  🆔 Employee ID: {staff['employee'].employee_id}")
            if staff['employee'].telegram_chat_id:
                self.stdout.write(f"  📱 Telegram: {staff['employee'].telegram_chat_id}")
        
        self.stdout.write(self.style.SUCCESS('\n\n🚀 QUICK START:'))
        self.stdout.write('1. Login with any email above and password')
        self.stdout.write('2. Navigate to /hr/staff/dashboard')
        self.stdout.write('3. View your personal HR data\n')
        
        self.stdout.write(self.style.SUCCESS('💡 API TEST:'))
        self.stdout.write('curl -X POST http://localhost:8000/api/v1/accounts/login/ \\')
        self.stdout.write('  -H "Content-Type: application/json" \\')
        self.stdout.write(f'  -d \'{{"email": "{demo_staff[0]["user"].email}", "password": "{demo_staff[0]["password"]}"}}\'')
        self.stdout.write('\n')

    def delete_demo_data(self):
        """Delete demo users and related data"""
        demo_emails = [
            'john.staff@bloomaddis.com',
            'sarah.supervisor@bloomaddis.com',
            'michael.manager@bloomaddis.com',
            'emily.staff@bloomaddis.com',
        ]
        User.objects.filter(email__in=demo_emails).delete()
        Employee.objects.filter(email__in=demo_emails).delete()

    def create_departments(self):
        """Create or get departments"""
        dept_data = [
            {'name': 'Front Office', 'description': 'Guest reception and check-in'},
            {'name': 'Housekeeping', 'description': 'Room cleaning and maintenance'},
            {'name': 'Food & Beverage', 'description': 'Restaurant and bar service'},
            {'name': 'Human Resources', 'description': 'HR and employee management'},
        ]
        
        departments = {}
        for data in dept_data:
            dept, created = Department.objects.get_or_create(
                name=data['name'],
                defaults={'description': data['description']}
            )
            departments[data['name']] = dept
            if created:
                self.stdout.write(f"  ✓ Created department: {dept.name}")
        
        return departments

    def create_positions(self, departments):
        """Create positions for departments"""
        position_data = [
            {'title': 'Receptionist', 'department': 'Front Office', 'level': 'staff'},
            {'title': 'Front Desk Supervisor', 'department': 'Front Office', 'level': 'supervisor'},
            {'title': 'Front Office Manager', 'department': 'Front Office', 'level': 'manager'},
            {'title': 'Housekeeper', 'department': 'Housekeeping', 'level': 'staff'},
            {'title': 'Waiter', 'department': 'Food & Beverage', 'level': 'staff'},
            {'title': 'HR Officer', 'department': 'Human Resources', 'level': 'specialist'},
        ]
        
        positions = {}
        for data in position_data:
            pos, created = Position.objects.get_or_create(
                title=data['title'],
                department=departments[data['department']],
                defaults={'level': data['level']}
            )
            positions[data['title']] = pos
        
        return positions

    def create_leave_types(self):
        """Create leave types"""
        leave_data = [
            {'name': 'Annual Leave', 'days_allowed': 21, 'paid': True},
            {'name': 'Sick Leave', 'days_allowed': 10, 'paid': True},
            {'name': 'Maternity Leave', 'days_allowed': 120, 'paid': True},
            {'name': 'Unpaid Leave', 'days_allowed': 30, 'paid': False},
        ]
        
        leave_types = {}
        for data in leave_data:
            lt, created = LeaveType.objects.get_or_create(
                name=data['name'],
                defaults={'days_allowed': data['days_allowed'], 'paid': data['paid']}
            )
            leave_types[data['name']] = lt
        
        return leave_types

    def create_shifts(self, departments):
        """Create shift schedules"""
        shift_data = [
            {
                'name': 'Morning Shift',
                'shift_type': 'morning',
                'start_time': '07:00',
                'end_time': '15:00',
                'break_minutes': 30,
                'color': 'bg-blue-400'
            },
            {
                'name': 'Evening Shift',
                'shift_type': 'evening',
                'start_time': '15:00',
                'end_time': '23:00',
                'break_minutes': 30,
                'color': 'bg-amber-400'
            },
            {
                'name': 'Night Shift',
                'shift_type': 'night',
                'start_time': '23:00',
                'end_time': '07:00',
                'break_minutes': 30,
                'color': 'bg-purple-400'
            },
        ]
        
        shifts = {}
        for data in shift_data:
            shift, created = Shift.objects.get_or_create(
                name=data['name'],
                defaults={
                    'shift_type': data['shift_type'],
                    'start_time': data['start_time'],
                    'end_time': data['end_time'],
                    'break_minutes': data['break_minutes'],
                    'color': data['color'],
                    'days_of_week': [1, 2, 3, 4, 5, 6, 7],
                }
            )
            shifts[data['name']] = shift
        
        return shifts

    def create_allowances(self):
        """Create allowance types"""
        allowance_data = [
            {'name': 'Housing Allowance', 'type': 'housing', 'is_taxable': True},
            {'name': 'Transport Allowance', 'type': 'transport', 'is_taxable': True},
            {'name': 'Meal Allowance', 'type': 'meals', 'is_taxable': True},
        ]
        
        allowances = {}
        for data in allowance_data:
            allow, created = Allowance.objects.get_or_create(
                name=data['name'],
                defaults={'type': data['type'], 'is_taxable': data['is_taxable']}
            )
            allowances[data['name']] = allow
        
        return allowances

    def create_demo_staff(self, departments, positions):
        """Create demo staff users and employees"""
        staff_data = [
            {
                'name': 'John Doe',
                'email': 'john.staff@bloomaddis.com',
                'password': 'demo123',
                'phone': '+251911234567',
                'employee_id': 'EMP001',
                'position': 'Receptionist',
                'department': 'Front Office',
                'role': 'staff',
                'gender': 'male',
                'dob': '1995-05-15',
                'hire_date': '2023-01-15',
                'basic_salary': Decimal('8000.00'),
                'telegram_chat_id': '',  # Employee can add later
            },
            {
                'name': 'Sarah Wilson',
                'email': 'sarah.supervisor@bloomaddis.com',
                'password': 'demo123',
                'phone': '+251911234568',
                'employee_id': 'EMP002',
                'position': 'Front Desk Supervisor',
                'department': 'Front Office',
                'role': 'supervisor',
                'gender': 'female',
                'dob': '1990-08-22',
                'hire_date': '2022-06-01',
                'basic_salary': Decimal('12000.00'),
                'telegram_chat_id': '',
            },
            {
                'name': 'Michael Brown',
                'email': 'michael.manager@bloomaddis.com',
                'password': 'demo123',
                'phone': '+251911234569',
                'employee_id': 'EMP003',
                'position': 'Front Office Manager',
                'department': 'Front Office',
                'role': 'manager',
                'gender': 'male',
                'dob': '1985-03-10',
                'hire_date': '2021-01-01',
                'basic_salary': Decimal('18000.00'),
                'telegram_chat_id': '',
            },
            {
                'name': 'Emily Johnson',
                'email': 'emily.staff@bloomaddis.com',
                'password': 'demo123',
                'phone': '+251911234570',
                'employee_id': 'EMP004',
                'position': 'Housekeeper',
                'department': 'Housekeeping',
                'role': 'staff',
                'gender': 'female',
                'dob': '1998-11-30',
                'hire_date': '2023-09-01',
                'basic_salary': Decimal('6000.00'),
                'telegram_chat_id': '',
            },
        ]
        
        created_staff = []
        
        for data in staff_data:
            # Create user
            user, user_created = User.objects.get_or_create(
                email=data['email'],
                defaults={
                    'name': data['name'],
                    'phone': data['phone'],
                    'role': 'guest',  # Users start as guest
                }
            )
            
            if user_created:
                user.set_password(data['password'])
                user.save()
            
            # Create employee
            employee, emp_created = Employee.objects.get_or_create(
                email=data['email'],
                defaults={
                    'user': user,
                    'name': data['name'],
                    'employee_id': data['employee_id'],
                    'phone': data['phone'],
                    'gender': data['gender'],
                    'dob': datetime.strptime(data['dob'], '%Y-%m-%d').date(),
                    'department': departments[data['department']],
                    'position': positions[data['position']],
                    'role': data['role'],
                    'hire_date': datetime.strptime(data['hire_date'], '%Y-%m-%d').date(),
                    'basic_salary': data['basic_salary'],
                    'status': 'active',
                    'telegram_chat_id': data['telegram_chat_id'],
                    'nationality': 'Ethiopian',
                }
            )
            
            if emp_created:
                self.stdout.write(self.style.SUCCESS(f"  ✓ Created: {employee.name}"))
            
            created_staff.append({
                'user': user,
                'employee': employee,
                'password': data['password'],
            })
        
        return created_staff

    def create_employee_allowances(self, staff_list, allowances):
        """Create allowances for employees"""
        today = date.today()
        
        for staff in staff_list:
            emp = staff['employee']
            
            # Housing allowance (30% of basic salary)
            EmployeeAllowance.objects.get_or_create(
                employee=emp,
                allowance=allowances['Housing Allowance'],
                defaults={
                    'amount': emp.basic_salary * Decimal('0.30'),
                    'effective_from': emp.hire_date,
                }
            )
            
            # Transport allowance (fixed 1500 ETB)
            EmployeeAllowance.objects.get_or_create(
                employee=emp,
                allowance=allowances['Transport Allowance'],
                defaults={
                    'amount': Decimal('1500.00'),
                    'effective_from': emp.hire_date,
                }
            )
            
            # Meal allowance (500 ETB)
            EmployeeAllowance.objects.get_or_create(
                employee=emp,
                allowance=allowances['Meal Allowance'],
                defaults={
                    'amount': Decimal('500.00'),
                    'effective_from': emp.hire_date,
                }
            )

    def create_attendance_records(self, staff_list):
        """Create attendance records for the past month"""
        today = date.today()
        start_date = today - timedelta(days=30)
        
        for staff in staff_list:
            emp = staff['employee']
            
            current_date = start_date
            while current_date <= today:
                # Skip some random days (weekends or absences)
                if random.random() < 0.15:  # 15% absence rate
                    status = 'absent'
                    check_in = None
                    check_out = None
                    working_hours = 0
                    late_minutes = 0
                elif random.random() < 0.1:  # 10% late rate
                    status = 'late'
                    check_in = datetime.combine(current_date, datetime.strptime('08:30', '%H:%M').time())
                    check_out = datetime.combine(current_date, datetime.strptime('16:35', '%H:%M').time())
                    working_hours = 7.5
                    late_minutes = 30
                else:
                    status = 'present'
                    check_in = datetime.combine(current_date, datetime.strptime('07:55', '%H:%M').time())
                    check_out = datetime.combine(current_date, datetime.strptime('16:00', '%H:%M').time())
                    working_hours = 8.0
                    late_minutes = 0
                
                # Add some overtime randomly
                overtime = Decimal(random.choice([0, 0, 0, 0.5, 1.0, 1.5, 2.0]))
                
                AttendanceRecord.objects.get_or_create(
                    employee=emp,
                    date=current_date,
                    defaults={
                        'check_in': check_in.time() if check_in else None,
                        'check_out': check_out.time() if check_out else None,
                        'working_hours': Decimal(str(working_hours)),
                        'late_minutes': late_minutes,
                        'overtime': overtime,
                        'status': status,
                        'source': 'fingerprint',
                    }
                )
                
                current_date += timedelta(days=1)

    def create_shift_assignments(self, staff_list, shifts):
        """Create shift assignments for the next 2 weeks"""
        today = date.today()
        
        shift_rotation = list(shifts.values())
        
        for staff in staff_list:
            emp = staff['employee']
            
            for i in range(14):  # Next 14 days
                shift_date = today + timedelta(days=i)
                shift = shift_rotation[i % len(shift_rotation)]
                
                ShiftAssignment.objects.get_or_create(
                    employee=emp,
                    date=shift_date,
                    shift=shift,
                    defaults={
                        'status': 'scheduled',
                    }
                )

    def create_leave_requests(self, staff_list, leave_types):
        """Create sample leave requests"""
        today = date.today()
        
        for staff in staff_list:
            emp = staff['employee']
            
            # Past approved leave
            past_date = today - timedelta(days=60)
            LeaveRequest.objects.get_or_create(
                employee=emp,
                start_date=past_date,
                defaults={
                    'leave_type': leave_types['Annual Leave'],
                    'end_date': past_date + timedelta(days=4),
                    'days': 5,
                    'reason': 'Family vacation',
                    'status': 'approved',
                }
            )
            
            # Pending leave request
            if random.random() < 0.5:  # 50% have pending requests
                future_date = today + timedelta(days=30)
                LeaveRequest.objects.get_or_create(
                    employee=emp,
                    start_date=future_date,
                    defaults={
                        'leave_type': leave_types['Annual Leave'],
                        'end_date': future_date + timedelta(days=6),
                        'days': 7,
                        'reason': 'Summer vacation',
                        'status': 'pending',
                    }
                )

    def create_payroll_data(self, staff_list):
        """Create payroll runs and payslips"""
        # Get current and last month
        today = date.today()
        current_month = today.strftime('%Y-%m')
        last_month = (today - timedelta(days=30)).strftime('%Y-%m')
        
        # Create last month's payroll (paid)
        payroll_last, created = PayrollRun.objects.get_or_create(
            month=last_month,
            defaults={
                'status': 'paid',
                'notes': 'Demo payroll for last month',
            }
        )
        
        if created:
            for staff in staff_list:
                emp = staff['employee']
                
                # Calculate demo payslip
                basic = emp.basic_salary
                housing = basic * Decimal('0.30')
                transport = Decimal('1500.00')
                meals = Decimal('500.00')
                gross = basic + housing + transport + meals
                pension_emp = basic * Decimal('0.07')
                taxable = gross - pension_emp
                tax = self.calculate_tax(taxable)
                net = gross - pension_emp - tax
                
                Payslip.objects.create(
                    run=payroll_last,
                    employee=emp,
                    basic_salary=basic,
                    housing_allowance=housing,
                    transport_allowance=transport,
                    meals_allowance=meals,
                    gross_income=gross,
                    pension_employee=pension_emp,
                    pension_employer=basic * Decimal('0.11'),
                    income_tax=tax,
                    taxable_income=taxable,
                    net_pay=net,
                    working_days=26,
                    overtime_hours=Decimal('8.0'),
                )
        
        # Create current month's payroll (draft)
        payroll_current, created = PayrollRun.objects.get_or_create(
            month=current_month,
            defaults={
                'status': 'draft',
                'notes': 'Demo payroll for current month',
            }
        )

    def calculate_tax(self, taxable_income):
        """Simple tax calculation (Ethiopian brackets)"""
        if taxable_income <= 2000:
            return Decimal('0')
        elif taxable_income <= 4000:
            return (taxable_income * Decimal('0.15') - Decimal('300'))
        elif taxable_income <= 7000:
            return (taxable_income * Decimal('0.20') - Decimal('500'))
        elif taxable_income <= 10000:
            return (taxable_income * Decimal('0.25') - Decimal('850'))
        else:
            return (taxable_income * Decimal('0.30') - Decimal('1350'))
