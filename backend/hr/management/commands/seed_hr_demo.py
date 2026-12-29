"""
Management command: seed_hr_demo
Usage:
    python manage.py seed_hr_demo           # safe upsert — won't duplicate
    python manage.py seed_hr_demo --reset   # clears everything first

Seeds the HR module with complete, realistic demo data including:
  - Departments, Positions
  - Employees with ALL attributes (personal, contact, employment, payroll, banking, biometrics)
  - Fingerprint Devices
  - Shifts + Shift Assignments (current week)
  - Attendance Records (today + last 7 days)
  - Leave Types + Leave Requests
  - Custom Attribute Definitions (passport, driving license, accommodation, etc.)
  - HR Configuration (late policy, payroll, leave policy)
"""
import datetime
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone
from hr.models import (
    Department, Position, Employee, FingerprintDevice,
    AttendanceRecord, Shift, ShiftAssignment,
    LeaveType, LeaveRequest, LeaveBalance,
    CustomAttributeDefinition, HRConfiguration,
)


class Command(BaseCommand):
    help = 'Seed HR module with complete demo data (all attributes)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset', action='store_true',
            help='Delete ALL existing HR data before seeding',
        )

    def handle(self, *args, **options):
        if options['reset']:
            self.stdout.write(self.style.WARNING('  Clearing all HR data…'))
            LeaveRequest.objects.all().delete()
            ShiftAssignment.objects.all().delete()
            AttendanceRecord.objects.all().delete()
            Employee.objects.all().delete()
            FingerprintDevice.objects.all().delete()
            Shift.objects.all().delete()
            Position.objects.all().delete()
            Department.objects.all().delete()
            LeaveType.objects.all().delete()
            CustomAttributeDefinition.objects.all().delete()
            self.stdout.write(self.style.WARNING('  All HR data cleared.\n'))

        today = datetime.date.today()
        self.stdout.write(self.style.HTTP_INFO(f'  Seeding HR data for date: {today}\n'))

        # ── 1. HR Configuration ───────────────────────────────────────────────
        self.stdout.write('  [1/10] HR Configuration…')
        cfg, _ = HRConfiguration.objects.get_or_create(pk=1)
        cfg.late_grace_period          = 15
        cfg.late_deduction_per_minute  = Decimal('5.00')
        cfg.late_warning_threshold     = 3
        cfg.late_suspension_threshold  = 5
        cfg.absence_deduction_per_day  = Decimal('200.00')
        cfg.overtime_enabled           = True
        cfg.overtime_rate              = 150
        cfg.standard_work_hours        = 8
        cfg.standard_work_days         = 6
        cfg.payroll_day                = 30
        cfg.payroll_currency           = 'ETB'
        cfg.minimum_wage               = Decimal('2500.00')
        cfg.pension_rate               = 7
        cfg.employer_pension_rate      = 11
        cfg.annual_leave_days          = 14
        cfg.sick_leave_days            = 15
        cfg.maternity_leave_days       = 120
        cfg.paternity_leave_days       = 5
        cfg.save()
        self.stdout.write(self.style.SUCCESS('    ✓ HR Configuration saved'))

        # ── 2. Custom Attribute Definitions ──────────────────────────────────
        self.stdout.write('  [2/10] Custom Attribute Definitions…')
        attr_defs = [
            dict(name='passport_number',     label='Passport Number',        field_type='text',    section='personal',   required=False, options=[],    placeholder='e.g. EP123456',          description='International travel document number'),
            dict(name='driving_license',     label='Driving License',        field_type='text',    section='personal',   required=False, options=[],    placeholder='e.g. 0012345678',        description='Ethiopian driving license number'),
            dict(name='tin_number',          label='TIN Number',             field_type='text',    section='personal',   required=False, options=[],    placeholder='e.g. 0123456789',        description='Taxpayer Identification Number'),
            dict(name='accommodation_type',  label='Accommodation Type',     field_type='select',  section='employment', required=False, options=['Hotel Provided','Own House','Rented','Family','Other'], placeholder='', description='Type of accommodation'),
            dict(name='shirt_size',          label='Uniform Shirt Size',     field_type='select',  section='employment', required=False, options=['XS','S','M','L','XL','XXL'],  placeholder='',       description='For uniform ordering'),
            dict(name='shoe_size',           label='Uniform Shoe Size',      field_type='number',  section='employment', required=False, options=[],    placeholder='e.g. 42',                description='European shoe size'),
            dict(name='has_vehicle',         label='Has Personal Vehicle',   field_type='boolean', section='contact',    required=False, options=[],    placeholder='Yes',                    description='Does the employee own a vehicle?'),
            dict(name='vehicle_plate',       label='Vehicle Plate Number',   field_type='text',    section='contact',    required=False, options=[],    placeholder='e.g. AA 12345',          description='Vehicle plate number if applicable'),
            dict(name='previous_employer',   label='Previous Employer',      field_type='text',    section='employment', required=False, options=[],    placeholder='Company name',           description='Most recent previous employer'),
            dict(name='education_level',     label='Education Level',        field_type='select',  section='personal',   required=False, options=['Primary','Secondary','Diploma','Degree','Masters','PhD'], placeholder='', description='Highest education level'),
            dict(name='field_of_study',      label='Field of Study',         field_type='text',    section='personal',   required=False, options=[],    placeholder='e.g. Business Management', description='University field of study'),
            dict(name='medical_insurance',   label='Medical Insurance No.',  field_type='text',    section='payroll',    required=False, options=[],    placeholder='Insurance card number',  description='Health insurance card number'),
            dict(name='meal_allowance_type', label='Meal Allowance',         field_type='select',  section='payroll',    required=False, options=['Hotel Canteen','Cash Allowance','None'], placeholder='', description='How employee receives meal benefit'),
        ]
        for i, a in enumerate(attr_defs):
            obj, created = CustomAttributeDefinition.objects.get_or_create(
                name=a['name'],
                defaults={**a, 'is_active': True, 'sort_order': i},
            )
            if not created:
                # update if exists
                for k, v in a.items():
                    setattr(obj, k, v)
                obj.sort_order = i
                obj.is_active  = True
                obj.save()
        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(attr_defs)} custom attribute definitions saved'))

        # ── 3. Departments ────────────────────────────────────────────────────
        self.stdout.write('  [3/10] Departments…')
        dept_data = [
            dict(name='Front Office',   description='Guest reception, check-in/out, and concierge services', manager='Abebe Girma'),
            dict(name='Housekeeping',   description='Room cleaning, laundry, and maintenance',               manager='Sara Tadesse'),
            dict(name='Restaurant',     description='Food and beverage service, kitchen operations',         manager='Dawit Haile'),
            dict(name='Security',       description='Hotel security, safety, and access control',            manager='Kebede Alemu'),
            dict(name='Administration', description='HR, finance, accounting, and general management',       manager='Meron Bekele'),
        ]
        depts = {}
        for d in dept_data:
            obj, _ = Department.objects.get_or_create(name=d['name'], defaults=d)
            depts[d['name']] = obj
        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(depts)} departments'))

        # ── 4. Positions ──────────────────────────────────────────────────────
        self.stdout.write('  [4/10] Positions…')
        pos_data = [
            ('Receptionist',        'Front Office',   'staff'),
            ('Front Desk Manager',  'Front Office',   'manager'),
            ('Housekeeper',         'Housekeeping',   'staff'),
            ('Head Housekeeper',    'Housekeeping',   'supervisor'),
            ('Waiter',              'Restaurant',     'staff'),
            ('Chef',                'Restaurant',     'specialist'),
            ('Security Guard',      'Security',       'staff'),
            ('Security Supervisor', 'Security',       'supervisor'),
            ('HR Officer',          'Administration', 'manager'),
            ('Accountant',          'Administration', 'specialist'),
        ]
        positions = {}
        for title, dept_name, level in pos_data:
            obj, _ = Position.objects.get_or_create(
                title=title, department=depts[dept_name],
                defaults={'level': level},
            )
            positions[title] = obj
        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(positions)} positions'))

        # ── 5. Employees (all attributes) ─────────────────────────────────────
        self.stdout.write('  [5/10] Employees with all attributes…')
        emp_data = [
          {
            'employee_id': 'EMP-001', 'name': 'Abebe Girma',
            'first_name': 'Abebe', 'middle_name': 'Bekele', 'last_name': 'Girma',
            'email': 'abebe@bloomhotel.com', 'phone': '+251911001001',
            'gender': 'male', 'dob': '1985-03-12',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Bole',
            'place_of_birth': 'Addis Ababa', 'national_id': 'ID001122334',
            'marital_status': 'married', 'religion': 'orthodox',
            'blood_type': 'O+', 'disability_status': False,
            'personal_email': 'abebe.personal@gmail.com',
            'phone_alt': '+251911001002', 'work_phone_ext': '101',
            'sub_city_zone': 'Bole Sub-City', 'emergency_contact_name': 'Tigist Girma',
            'emergency_contact_phone': '+251911009001',
            'dept': 'Front Office', 'pos': 'Front Desk Manager',
            'role': 'manager', 'hire_date': '2020-01-15',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Main Building — Front Desk',
            'status': 'active', 'basic_salary': 15000,
            'allowance_transport': 1500, 'allowance_housing': 2000,
            'pay_grade_level': 'G6', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'CBE', 'bank_account_number': '1000234567890',
            'bank_branch_name': 'Bole Branch',
            'tax_id_tin': '0011223344', 'pension_number': 'PEN001122',
            'fingerprint_id': 'FP001', 'rfid_card': 'RF001',
            'telegram_chat_id': '123456001',
            'custom_attributes': {'passport_number': 'EP001234', 'education_level': 'Degree', 'field_of_study': 'Hospitality Management', 'accommodation_type': 'Own House'},
          },
          {
            'employee_id': 'EMP-002', 'name': 'Sara Tadesse',
            'first_name': 'Sara', 'middle_name': 'Alemu', 'last_name': 'Tadesse',
            'email': 'sara@bloomhotel.com', 'phone': '+251922002002',
            'gender': 'female', 'dob': '1990-07-22',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Kazanchis',
            'place_of_birth': 'Bahir Dar', 'national_id': 'ID002233445',
            'marital_status': 'single', 'religion': 'orthodox',
            'blood_type': 'A+', 'disability_status': False,
            'personal_email': 'sara.tadesse@gmail.com',
            'phone_alt': '', 'work_phone_ext': '202',
            'sub_city_zone': 'Kirkos Sub-City',
            'emergency_contact_name': 'Alemu Tadesse', 'emergency_contact_phone': '+251922009002',
            'dept': 'Housekeeping', 'pos': 'Head Housekeeper',
            'role': 'supervisor', 'hire_date': '2019-06-01',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Main Building — Housekeeping Office',
            'status': 'active', 'basic_salary': 12000,
            'allowance_transport': 1000, 'allowance_housing': 1500,
            'pay_grade_level': 'G5', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'Awash', 'bank_account_number': '01334455667',
            'bank_branch_name': 'Kazanchis Branch',
            'tax_id_tin': '0022334455', 'pension_number': 'PEN002233',
            'fingerprint_id': 'FP002', 'rfid_card': 'RF002',
            'telegram_chat_id': '123456002',
            'custom_attributes': {'education_level': 'Diploma', 'field_of_study': 'Hotel Management', 'accommodation_type': 'Rented', 'shirt_size': 'M'},
          },
          {
            'employee_id': 'EMP-003', 'name': 'Dawit Haile',
            'first_name': 'Dawit', 'middle_name': 'Tesfaye', 'last_name': 'Haile',
            'email': 'dawit@bloomhotel.com', 'phone': '+251933003003',
            'gender': 'male', 'dob': '1988-11-30',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Piassa',
            'place_of_birth': 'Dire Dawa', 'national_id': 'ID003344556',
            'marital_status': 'married', 'religion': 'protestant',
            'blood_type': 'B+', 'disability_status': False,
            'personal_email': 'dawit.haile@yahoo.com',
            'phone_alt': '+251933003004', 'work_phone_ext': '301',
            'sub_city_zone': 'Arada Sub-City',
            'emergency_contact_name': 'Marta Haile', 'emergency_contact_phone': '+251933009003',
            'dept': 'Restaurant', 'pos': 'Chef',
            'role': 'manager', 'hire_date': '2021-03-10',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Restaurant — Main Kitchen',
            'status': 'active', 'basic_salary': 18000,
            'allowance_transport': 1500, 'allowance_housing': 2500,
            'pay_grade_level': 'G7', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'Abyssinia', 'bank_account_number': '03123456789',
            'bank_branch_name': 'Piassa Branch',
            'tax_id_tin': '0033445566', 'pension_number': 'PEN003344',
            'fingerprint_id': 'FP003', 'rfid_card': '',
            'telegram_chat_id': '123456003',
            'custom_attributes': {'education_level': 'Degree', 'field_of_study': 'Culinary Arts', 'previous_employer': 'Hilton Addis Ababa', 'accommodation_type': 'Hotel Provided'},
          },
          {
            'employee_id': 'EMP-004', 'name': 'Meron Bekele',
            'first_name': 'Meron', 'middle_name': 'Worku', 'last_name': 'Bekele',
            'email': 'meron@bloomhotel.com', 'phone': '+251944004004',
            'gender': 'female', 'dob': '1992-05-18',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Sarbet',
            'place_of_birth': 'Addis Ababa', 'national_id': 'ID004455667',
            'marital_status': 'married', 'religion': 'orthodox',
            'blood_type': 'AB+', 'disability_status': False,
            'personal_email': 'meron.bekele@gmail.com',
            'phone_alt': '', 'work_phone_ext': '401',
            'sub_city_zone': 'Yeka Sub-City',
            'emergency_contact_name': 'Worku Bekele', 'emergency_contact_phone': '+251944009004',
            'dept': 'Administration', 'pos': 'HR Officer',
            'role': 'hr_officer', 'hire_date': '2020-09-01',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Admin Building — HR Office',
            'status': 'active', 'basic_salary': 14000,
            'allowance_transport': 1200, 'allowance_housing': 1800,
            'pay_grade_level': 'G6', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'CBE', 'bank_account_number': '1000987654321',
            'bank_branch_name': 'Sarbet Branch',
            'tax_id_tin': '0044556677', 'pension_number': 'PEN004455',
            'fingerprint_id': 'FP004', 'rfid_card': 'RF004',
            'telegram_chat_id': '123456004',
            'custom_attributes': {'education_level': 'Masters', 'field_of_study': 'Human Resources Management', 'accommodation_type': 'Own House', 'medical_insurance': 'INS-HR-004'},
          },
          {
            'employee_id': 'EMP-005', 'name': 'Kebede Alemu',
            'first_name': 'Kebede', 'middle_name': 'Girma', 'last_name': 'Alemu',
            'email': 'kebede@bloomhotel.com', 'phone': '+251955005005',
            'gender': 'male', 'dob': '1983-01-25',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Megenagna',
            'place_of_birth': 'Jimma', 'national_id': 'ID005566778',
            'marital_status': 'married', 'religion': 'muslim',
            'blood_type': 'O-', 'disability_status': False,
            'personal_email': 'kebede.a@gmail.com',
            'phone_alt': '+251955005006', 'work_phone_ext': '501',
            'sub_city_zone': 'Yeka Sub-City',
            'emergency_contact_name': 'Fatuma Alemu', 'emergency_contact_phone': '+251955009005',
            'dept': 'Security', 'pos': 'Security Supervisor',
            'role': 'supervisor', 'hire_date': '2018-11-20',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Main Building — Security Post',
            'status': 'active', 'basic_salary': 10000,
            'allowance_transport': 800, 'allowance_housing': 1000,
            'pay_grade_level': 'G5', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'Dashen', 'bank_account_number': '05234567890',
            'bank_branch_name': 'Megenagna Branch',
            'tax_id_tin': '0055667788', 'pension_number': 'PEN005566',
            'fingerprint_id': 'FP005', 'rfid_card': '',
            'telegram_chat_id': '123456005',
            'custom_attributes': {'driving_license': 'DL0056789', 'has_vehicle': 'true', 'vehicle_plate': 'AA 34567', 'education_level': 'Secondary'},
          },
          {
            'employee_id': 'EMP-006', 'name': 'Tigist Worku',
            'first_name': 'Tigist', 'middle_name': 'Haile', 'last_name': 'Worku',
            'email': 'tigist@bloomhotel.com', 'phone': '+251966006006',
            'gender': 'female', 'dob': '1995-09-14',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, CMC',
            'place_of_birth': 'Hawassa', 'national_id': 'ID006677889',
            'marital_status': 'single', 'religion': 'protestant',
            'blood_type': 'A-', 'disability_status': False,
            'personal_email': 'tigist.worku@gmail.com',
            'phone_alt': '', 'work_phone_ext': '102',
            'sub_city_zone': 'Bole Sub-City',
            'emergency_contact_name': 'Haile Worku', 'emergency_contact_phone': '+251966009006',
            'dept': 'Front Office', 'pos': 'Receptionist',
            'role': 'staff', 'hire_date': '2022-01-10',
            'probation_end_date': '2022-07-10', 'confirmation_date': '2022-07-15',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Main Building — Front Desk',
            'status': 'active', 'basic_salary': 10000,
            'allowance_transport': 800, 'allowance_housing': 1000,
            'pay_grade_level': 'G4', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'CBE', 'bank_account_number': '1000112233445',
            'bank_branch_name': 'CMC Branch',
            'tax_id_tin': '0066778899', 'pension_number': 'PEN006677',
            'fingerprint_id': 'FP006', 'rfid_card': 'RF006',
            'telegram_chat_id': '123456006',
            'custom_attributes': {'education_level': 'Degree', 'field_of_study': 'Tourism and Hotel Management', 'shirt_size': 'S', 'accommodation_type': 'Rented'},
          },
          {
            'employee_id': 'EMP-007', 'name': 'Yonas Tesfaye',
            'first_name': 'Yonas', 'middle_name': 'Bekele', 'last_name': 'Tesfaye',
            'email': 'yonas@bloomhotel.com', 'phone': '+251977007007',
            'gender': 'male', 'dob': '1997-04-02',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Lideta',
            'place_of_birth': 'Adama', 'national_id': 'ID007788990',
            'marital_status': 'single', 'religion': 'orthodox',
            'blood_type': 'B-', 'disability_status': False,
            'personal_email': '', 'phone_alt': '', 'work_phone_ext': '',
            'sub_city_zone': 'Lideta Sub-City',
            'emergency_contact_name': 'Tesfaye Bekele', 'emergency_contact_phone': '+251977009007',
            'dept': 'Restaurant', 'pos': 'Waiter',
            'role': 'staff', 'hire_date': '2023-05-15',
            'contract_type': 'contract', 'employment_type': 'part_time',
            'work_location': 'Restaurant — Dining Hall',
            'status': 'inactive', 'basic_salary': 7000,
            'allowance_transport': 500, 'allowance_housing': 0,
            'pay_grade_level': 'G3', 'salary_currency': 'ETB',
            'payment_method': 'cash',
            'bank_code': '', 'bank_account_number': '', 'bank_branch_name': '',
            'tax_id_tin': '0077889900', 'pension_number': '',
            'fingerprint_id': '', 'rfid_card': '',
            'telegram_chat_id': '',
            'custom_attributes': {'education_level': 'Secondary', 'shirt_size': 'L', 'meal_allowance_type': 'Hotel Canteen'},
          },
          {
            'employee_id': 'EMP-008', 'name': 'Hana Girma',
            'first_name': 'Hana', 'middle_name': 'Tesfaye', 'last_name': 'Girma',
            'email': 'hana@bloomhotel.com', 'phone': '+251988008008',
            'gender': 'female', 'dob': '1993-12-07',
            'nationality': 'Ethiopian', 'address': 'Addis Ababa, Yeka',
            'place_of_birth': 'Gondar', 'national_id': 'ID008899001',
            'marital_status': 'married', 'religion': 'orthodox',
            'blood_type': 'O+', 'disability_status': False,
            'personal_email': 'hana.girma@gmail.com',
            'phone_alt': '', 'work_phone_ext': '203',
            'sub_city_zone': 'Yeka Sub-City',
            'emergency_contact_name': 'Tesfaye Girma', 'emergency_contact_phone': '+251988009008',
            'dept': 'Housekeeping', 'pos': 'Housekeeper',
            'role': 'staff', 'hire_date': '2021-08-20',
            'contract_type': 'permanent', 'employment_type': 'full_time',
            'work_location': 'Main Building — Floors 1-5',
            'status': 'on_leave', 'basic_salary': 9000,
            'allowance_transport': 700, 'allowance_housing': 800,
            'pay_grade_level': 'G4', 'salary_currency': 'ETB',
            'payment_method': 'bank_transfer',
            'bank_code': 'Awash', 'bank_account_number': '01556677889',
            'bank_branch_name': 'Yeka Branch',
            'tax_id_tin': '0088990011', 'pension_number': 'PEN008899',
            'fingerprint_id': 'FP008', 'rfid_card': 'RF008',
            'telegram_chat_id': '123456008',
            'custom_attributes': {'education_level': 'Diploma', 'shirt_size': 'M', 'accommodation_type': 'Hotel Provided', 'medical_insurance': 'INS-HK-008'},
          },
        ]

        employees = {}
        for e in emp_data:
            defaults = dict(
                name=e['name'], first_name=e['first_name'],
                middle_name=e['middle_name'], last_name=e['last_name'],
                email=e['email'], phone=e['phone'],
                gender=e['gender'],
                dob=datetime.date.fromisoformat(e['dob']),
                nationality=e['nationality'], address=e['address'],
                place_of_birth=e['place_of_birth'], national_id=e['national_id'],
                marital_status=e['marital_status'], religion=e['religion'],
                blood_type=e['blood_type'], disability_status=e['disability_status'],
                personal_email=e.get('personal_email', ''),
                phone_alt=e.get('phone_alt', ''), work_phone_ext=e.get('work_phone_ext', ''),
                sub_city_zone=e.get('sub_city_zone', ''),
                emergency_contact_name=e.get('emergency_contact_name', ''),
                emergency_contact_phone=e.get('emergency_contact_phone', ''),
                department=depts[e['dept']], position=positions[e['pos']],
                role=e.get('role', 'staff'),
                hire_date=datetime.date.fromisoformat(e['hire_date']),
                probation_end_date=datetime.date.fromisofo why setile employment_typermat(e['probation_end_date']) if e.get('probation_end_date') else None,
                confirmation_date=datetime.date.fromisoformat(e['confirmation_date']) if e.get('confirmation_date') else None,
                contract_type=e.get('contract_type', 'permanent'),
                employment_type=e.get('employment_type', 'full_time'),
                work_location=e.get('work_location', ''),
                status=e['status'],
                basic_salary=Decimal(str(e['basic_salary'])),
                allowance_transport=Decimal(str(e.get('allowance_transport', 0))),
                allowance_housing=Decimal(str(e.get('allowance_housing', 0))),
                pay_grade_level=e.get('pay_grade_level', ''),
                salary_currency=e.get('salary_currency', 'ETB'),
                payment_method=e.get('payment_method', 'bank_transfer'),
                bank_code=e.get('bank_code', ''),
                bank_account_number=e.get('bank_account_number', ''),
                bank_branch_name=e.get('bank_branch_name', ''),
                tax_id_tin=e.get('tax_id_tin', ''),
                pension_number=e.get('pension_number', ''),
                fingerprint_id=e.get('fingerprint_id', ''),
                rfid_card=e.get('rfid_card', ''),
                telegram_chat_id=e.get('telegram_chat_id', ''),
                custom_attributes=e.get('custom_attributes', {}),
            )
            obj, created = Employee.objects.get_or_create(
                employee_id=e['employee_id'], defaults=defaults
            )
            if not created:
                for k, v in defaults.items():
                    setattr(obj, k, v)
                obj.save()
            employees[e['employee_id']] = obj

        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(employees)} employees with all attributes'))

        # ── 6. Fingerprint Devices ────────────────────────────────────────────
        self.stdout.write('  [6/10] Fingerprint Devices…')
        device_data = [
            dict(name='Main Entrance',  device_id='ZK-001', ip_address='192.168.1.100', port=4370, branch='Main Building',   location='Lobby Main Entrance',    timezone='Africa/Addis_Ababa', status='online',  last_sync=timezone.now()-datetime.timedelta(hours=1),   employee_count=8),
            dict(name='Staff Entrance', device_id='ZK-002', ip_address='192.168.1.101', port=4370, branch='Main Building',   location='Staff Side Entrance',    timezone='Africa/Addis_Ababa', status='online',  last_sync=timezone.now()-datetime.timedelta(hours=1, minutes=2), employee_count=8),
            dict(name='Restaurant',     device_id='ZK-003', ip_address='192.168.1.102', port=4370, branch='Restaurant Wing', location='Kitchen Entry Door',     timezone='Africa/Addis_Ababa', status='offline', last_sync=timezone.now()-datetime.timedelta(hours=12), employee_count=10),
        ]
        for d in device_data:
            FingerprintDevice.objects.update_or_create(device_id=d['device_id'], defaults=d)
        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(device_data)} fingerprint devices'))

        # ── 7. Shifts ─────────────────────────────────────────────────────────
        self.stdout.write('  [7/10] Shifts…')
        shift_data = [
            dict(name='Morning Shift',    shift_type='morning',    start_time='06:00', end_time='14:00', break_minutes=30, color='bg-amber-400',   dept_names=['Front Office','Housekeeping','Restaurant','Security','Administration'], days_of_week=[1,2,3,4,5,6], description='Standard morning shift — 6am to 2pm'),
            dict(name='Evening Shift',    shift_type='evening',    start_time='14:00', end_time='22:00', break_minutes=30, color='bg-blue-500',    dept_names=['Front Office','Housekeeping','Restaurant','Security'],                  days_of_week=[1,2,3,4,5,6], description='Afternoon to evening — 2pm to 10pm'),
            dict(name='Night Shift',      shift_type='night',      start_time='22:00', end_time='06:00', break_minutes=60, color='bg-indigo-700',  dept_names=['Security','Front Office'],                                             days_of_week=[0,1,2,3,4,5,6],description='Overnight security and reception'),
            dict(name='Rotational Shift', shift_type='rotational', start_time='06:00', end_time='14:00', break_minutes=30, color='bg-purple-500',  dept_names=['Housekeeping','Restaurant'],                                           days_of_week=[1,2,3,4,5],   description='Rotates weekly between morning, evening, night'),
            dict(name='Flexible Hours',   shift_type='flexible',   start_time='08:00', end_time='17:00', break_minutes=60, color='bg-emerald-500', dept_names=['Administration'],                                                      days_of_week=[1,2,3,4,5],   description='Flexible start/end within core hours'),
        ]
        shifts = {}
        for s in shift_data:
            obj, _ = Shift.objects.get_or_create(
                name=s['name'],
                defaults=dict(
                    shift_type=s['shift_type'], start_time=s['start_time'],
                    end_time=s['end_time'], break_minutes=s['break_minutes'],
                    color=s['color'], description=s['description'],
                    days_of_week=s['days_of_week'], is_active=True,
                ),
            )
            obj.departments.set([depts[n] for n in s['dept_names']])
            shifts[s['name']] = obj
        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(shifts)} shifts'))

        # ── 8. Shift Assignments (current week) ───────────────────────────────
        self.stdout.write('  [8/10] Shift Assignments…')
        week_monday = today - datetime.timedelta(days=today.weekday())
        assign_plan = [
            ('EMP-001', 'Morning Shift',    [0,1,2,3,4]),
            ('EMP-002', 'Evening Shift',    [0,1,2,3,4]),
            ('EMP-003', 'Rotational Shift', [0,1,2,3,4]),
            ('EMP-004', 'Flexible Hours',   [0,1,2,3,4]),
            ('EMP-005', 'Night Shift',      [0,1,2,3,4,5,6]),
            ('EMP-006', 'Morning Shift',    [0,1,2,3,4]),
            ('EMP-008', 'Morning Shift',    []),  # on leave — no assignments
        ]
        assignment_count = 0
        for emp_id, shift_name, offsets in assign_plan:
            emp   = employees[emp_id]
            shift = shifts[shift_name]
            for offset in offsets:
                date = week_monday + datetime.timedelta(days=offset)
                _, created = ShiftAssignment.objects.get_or_create(
                    employee=emp, shift=shift, date=date,
                    defaults={'status': 'scheduled', 'note': ''},
                )
                if created:
                    assignment_count += 1
        self.stdout.write(self.style.SUCCESS(f'    ✓ {assignment_count} shift assignments created'))

        # ── 9. Attendance (today + last 7 days) ───────────────────────────────
        self.stdout.write('  [9/10] Attendance Records…')
        att_today = [
            ('EMP-001', '08:02', '17:05', '9.05',  2,  0,  '0.08', 'present',  'fingerprint', ''),
            ('EMP-002', '08:25', '17:00', '8.58',  25, 0,  '0.00', 'late',     'fingerprint', ''),
            ('EMP-003', '07:55', '16:30', '8.58',  0,  30, '0.00', 'present',  'fingerprint', ''),
            ('EMP-004', '08:00', '18:00', '10.0',  0,  0,  '1.00', 'present',  'fingerprint', ''),
            ('EMP-005', None,    None,    '0.00',  0,  0,  '0.00', 'absent',   'fingerprint', ''),
            ('EMP-006', '08:05', '17:00', '8.92',  5,  0,  '0.00', 'present',  'fingerprint', ''),
            ('EMP-007', None,    None,    '0.00',  0,  0,  '0.00', 'absent',   'fingerprint', ''),
            ('EMP-008', None,    None,    '0.00',  0,  0,  '0.00', 'on_leave', 'manual',      'Annual leave approved'),
        ]
        att_count = 0
        for row in att_today:
            emp_id, ci, co, wh, late, early, ot, status, source, note = row
            _, created = AttendanceRecord.objects.get_or_create(
                employee=employees[emp_id], date=today,
                defaults=dict(check_in=ci, check_out=co, working_hours=wh,
                    late_minutes=late, early_departure_minutes=early, overtime=ot,
                    status=status, source=source, note=note),
            )
            if created:
                att_count += 1
        # Also seed last 6 days
        for days_ago in range(1, 7):
            past_date = today - datetime.timedelta(days=days_ago)
            for emp_id, ci, co, wh, late, early, ot, status, source, note in att_today:
                if status in ('on_leave', 'absent'):
                    continue
                _, created = AttendanceRecord.objects.get_or_create(
                    employee=employees[emp_id], date=past_date,
                    defaults=dict(check_in=ci, check_out=co, working_hours=wh,
                        late_minutes=0, early_departure_minutes=0, overtime='0.00',
                        status='present', source='fingerprint', note=''),
                )
                if created:
                    att_count += 1
        self.stdout.write(self.style.SUCCESS(f'    ✓ {att_count} attendance records created'))

        # ── 10. Leave Types + Requests ────────────────────────────────────────
        self.stdout.write('  [10/10] Leave Types & Requests…')
        lt_data = [
            ('Annual Leave',    14, True,  'Ethiopian Labour Law — 14 days minimum per year'),
            ('Sick Leave',      15, True,  'Medical leave with or without certificate'),
            ('Maternity Leave', 120, True, 'Ethiopian Labour Law — 4 months maternity benefit'),
            ('Paternity Leave', 5,   True,  'Paternity leave for new fathers'),
            ('Unpaid Leave',    30, False, 'Leave without pay — up to 30 days per year'),
            ('Bereavement Leave',3,  True,  'Bereavement/funeral leave'),
            ('Marriage Leave',  3,   True,  'Wedding leave'),
        ]
        leave_types = {}
        for name, days, paid, desc in lt_data:
            obj, _ = LeaveType.objects.get_or_create(
                name=name, defaults=dict(days_allowed=days, paid=paid, description=desc)
            )
            leave_types[name] = obj

        lr_data = [
            ('EMP-008', 'Annual Leave',
             today - datetime.timedelta(days=2),
             today + datetime.timedelta(days=5),
             5, 'Family vacation — pre-approved', 'approved', 'Approved by HR manager'),
            ('EMP-005', 'Sick Leave',
             today, today + datetime.timedelta(days=1),
             2, 'Seasonal flu — doctor visit', 'pending', ''),
            ('EMP-006', 'Annual Leave',
             today + datetime.timedelta(days=10),
             today + datetime.timedelta(days=14),
             5, 'Travel plans', 'pending', ''),
        ]
        lr_count = 0
        for emp_id, lt_name, start, end, days, reason, req_status, note in lr_data:
            lr, created = LeaveRequest.objects.get_or_create(
                employee=employees[emp_id], leave_type=leave_types[lt_name],
                start_date=start,
                defaults=dict(end_date=end, days=days, reason=reason,
                    status=req_status, review_note=note),
            )
            if created:
                lr_count += 1
                # If seeded as approved, deduct from leave balance (mirrors review flow)
                if req_status == 'approved':
                    year = start.year
                    try:
                        bal = LeaveBalance.get_or_create_for(lr.employee, lr.leave_type, year)
                        bal.deduct(days)
                    except Exception:
                        pass  # balance may not exist yet — sync_leave_balances covers this
        self.stdout.write(self.style.SUCCESS(f'    ✓ {len(leave_types)} leave types, {lr_count} leave requests'))

        # ── Final summary ─────────────────────────────────────────────────────
        self.stdout.write(self.style.SUCCESS(
            f'\n  ╔══════════════════════════════════════════╗'
            f'\n  ║   HR SEED COMPLETED SUCCESSFULLY         ║'
            f'\n  ╠══════════════════════════════════════════╣'
            f'\n  ║  Departments      : {Department.objects.count():<5}                 ║'
            f'\n  ║  Positions        : {Position.objects.count():<5}                 ║'
            f'\n  ║  Employees        : {Employee.objects.count():<5}                 ║'
            f'\n  ║  Custom Attr Defs : {CustomAttributeDefinition.objects.count():<5}                 ║'
            f'\n  ║  Devices          : {FingerprintDevice.objects.count():<5}                 ║'
            f'\n  ║  Shifts           : {Shift.objects.count():<5}                 ║'
            f'\n  ║  Shift Assignments: {ShiftAssignment.objects.count():<5}                 ║'
            f'\n  ║  Attendance       : {AttendanceRecord.objects.count():<5}                 ║'
            f'\n  ║  Leave Types      : {LeaveType.objects.count():<5}                 ║'
            f'\n  ║  Leave Requests   : {LeaveRequest.objects.count():<5}                 ║'
            f'\n  ╚══════════════════════════════════════════╝'
        ))
        self.stdout.write(
            f'\n  Run with --reset to clear and re-seed: '
            f'python manage.py seed_hr_demo --reset\n'
        )
