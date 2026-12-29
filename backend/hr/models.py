"""
HR Module Models — Employee management, attendance, shifts, leave.
"""
from django.db import models
from django.contrib.auth import get_user_model
from decimal import Decimal

User = get_user_model()


class Department(models.Model):
    name        = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    manager     = models.CharField(max_length=200, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def head_count(self):
        return self.employees.filter(status='active').count()


class Position(models.Model):
    LEVEL_CHOICES = [
        ('staff',      'Staff'),
        ('supervisor', 'Supervisor'),
        ('manager',    'Manager'),
        ('specialist', 'Specialist'),
        ('director',   'Director'),
    ]
    title      = models.CharField(max_length=100)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='positions')
    level      = models.CharField(max_length=20, choices=LEVEL_CHOICES, default='staff')

    class Meta:
        ordering = ['title']

    def __str__(self):
        return f'{self.title} ({self.department.name})'


class Employee(models.Model):
    STATUS_CHOICES = [
        ('active',      'Active'),
        ('inactive',    'Inactive'),
        ('on_leave',    'On Leave'),
        ('terminated',  'Terminated'),
        ('probation',   'Probation'),
    ]
    GENDER_CHOICES = [
        ('male',   'Male'),
        ('female', 'Female'),
        ('other',  'Other'),
    ]
    ROLE_CHOICES = [
        ('staff',      'Staff'),
        ('supervisor', 'Supervisor'),
        ('manager',    'Manager'),
        ('hr_officer', 'HR Officer'),
    ]
    MARITAL_CHOICES = [
        ('single',   'Single'),
        ('married',  'Married'),
        ('divorced', 'Divorced'),
        ('widowed',  'Widowed'),
    ]
    CONTRACT_CHOICES = [
        ('permanent',    'Permanent'),
        ('contract',     'Contract'),
        ('part_time',    'Part Time'),
        ('internship',   'Internship'),
        ('probation',    'Probation'),
    ]
    EMPLOYMENT_TYPE_CHOICES = [
        ('full_time',  'Full Time'),
        ('part_time',  'Part Time'),
        ('remote',     'Remote'),
        ('hybrid',     'Hybrid'),
    ]
    PAYMENT_METHOD_CHOICES = [
        ('bank_transfer', 'Bank Transfer'),
        ('cash',          'Cash'),
        ('mobile_money',  'Mobile Money'),
    ]
    BLOOD_TYPE_CHOICES = [
        ('A+','A+'), ('A-','A-'), ('B+','B+'), ('B-','B-'),
        ('AB+','AB+'), ('AB-','AB-'), ('O+','O+'), ('O-','O-'),
    ]
    RELIGION_CHOICES = [
        ('orthodox',   'Orthodox'),
        ('muslim',     'Muslim'),
        ('protestant', 'Protestant'),
        ('catholic',   'Catholic'),
        ('other',      'Other'),
    ]

    # ── Core identity ───────────────────────────────────────────────────────
    employee_id      = models.CharField(max_length=20, unique=True)
    user             = models.OneToOneField(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='employee_profile')
    first_name       = models.CharField(max_length=100, blank=True)
    middle_name      = models.CharField(max_length=100, blank=True)
    last_name        = models.CharField(max_length=100, blank=True)
    name             = models.CharField(max_length=200)          # full display name (kept for compatibility)
    gender           = models.CharField(max_length=10, choices=GENDER_CHOICES, default='male')
    dob              = models.DateField(null=True, blank=True)
    place_of_birth   = models.CharField(max_length=200, blank=True)
    nationality      = models.CharField(max_length=100, blank=True)
    national_id      = models.CharField(max_length=50,  blank=True, help_text='National ID / Kebele ID number')
    marital_status   = models.CharField(max_length=20, choices=MARITAL_CHOICES, blank=True)
    religion         = models.CharField(max_length=20, choices=RELIGION_CHOICES, blank=True)
    blood_type       = models.CharField(max_length=5,  choices=BLOOD_TYPE_CHOICES, blank=True)
    disability_status= models.BooleanField(default=False)

    # ── Contact ─────────────────────────────────────────────────────────────
    email            = models.EmailField(unique=True)
    personal_email   = models.EmailField(blank=True)
    phone            = models.CharField(max_length=30, blank=True)
    phone_alt        = models.CharField(max_length=30, blank=True, help_text='Alternative personal phone')
    work_phone_ext   = models.CharField(max_length=20, blank=True, help_text='Work extension number')
    address          = models.TextField(blank=True)
    sub_city_zone    = models.CharField(max_length=200, blank=True)
    emergency_contact_name  = models.CharField(max_length=200, blank=True)
    emergency_contact_phone = models.CharField(max_length=30,  blank=True)

    # ── Assignment & structure ───────────────────────────────────────────────
    department       = models.ForeignKey(Department, on_delete=models.PROTECT, related_name='employees')
    position         = models.ForeignKey(Position,   on_delete=models.PROTECT, related_name='employees')
    role             = models.CharField(max_length=20, choices=ROLE_CHOICES, default='staff')
    supervisor       = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='subordinates')
    hire_date        = models.DateField()
    termination_date = models.DateField(null=True, blank=True)
    probation_end_date  = models.DateField(null=True, blank=True)
    confirmation_date   = models.DateField(null=True, blank=True)
    contract_type    = models.CharField(max_length=20, choices=CONTRACT_CHOICES, blank=True)
    employment_type  = models.CharField(max_length=20, choices=EMPLOYMENT_TYPE_CHOICES, blank=True, default='full_time')
    work_location    = models.CharField(max_length=200, blank=True)
    cost_center_code = models.CharField(max_length=50,  blank=True)
    legal_entity     = models.CharField(max_length=200, blank=True)
    status           = models.CharField(max_length=20,  choices=STATUS_CHOICES, default='active')

    # ── Payroll & compliance ─────────────────────────────────────────────────
    basic_salary     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    allowance_transport = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    allowance_housing   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    pay_grade_level  = models.CharField(max_length=50, blank=True)
    salary_currency  = models.CharField(max_length=10, blank=True, default='ETB')
    payment_method   = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, blank=True, default='bank_transfer')
    bank_code        = models.CharField(max_length=50, blank=True)
    bank_account_number = models.CharField(max_length=50, blank=True)
    bank_branch_name = models.CharField(max_length=200, blank=True)
    tax_id_tin       = models.CharField(max_length=50, blank=True, help_text='Tax ID / TIN number')
    pension_number   = models.CharField(max_length=50, blank=True)
    prev_pension_number = models.CharField(max_length=50, blank=True)
    income_tax_exempt= models.BooleanField(default=False)
    overtime_policy  = models.CharField(max_length=50, blank=True)

    # ── Biometrics & access ──────────────────────────────────────────────────
    photo            = models.ImageField(upload_to='hr/employees/', null=True, blank=True)
    fingerprint_id   = models.CharField(max_length=50, blank=True)
    rfid_card        = models.CharField(max_length=50, blank=True)
    telegram_chat_id = models.CharField(max_length=100, blank=True)

    # ── Custom Attributes (admin-defined post-deployment fields) ────────────
    custom_attributes = models.JSONField(default=dict, blank=True,
        help_text='Admin-defined custom fields stored as key/value pairs')

    # ── Audit ────────────────────────────────────────────────────────────────
    is_archived      = models.BooleanField(default=False)
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.employee_id} — {self.name}'


class DocumentFolder(models.Model):
    """Virtual folder for organising HR documents."""
    COLORS = [
        ('blue', 'Blue'), ('green', 'Green'), ('red', 'Red'),
        ('purple', 'Purple'), ('amber', 'Amber'), ('gray', 'Gray'),
    ]
    name       = models.CharField(max_length=200)
    parent     = models.ForeignKey(
        'self', null=True, blank=True,
        on_delete=models.CASCADE, related_name='children',
    )
    color      = models.CharField(max_length=20, choices=COLORS, default='blue')
    created_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='created_folders',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        unique_together = [['name', 'parent']]

    def __str__(self):
        return self.name

    @property
    def path(self):
        parts, node = [self.name], self.parent
        while node:
            parts.insert(0, node.name)
            node = node.parent
        return ' / '.join(parts)


class EmployeeDocument(models.Model):
    DOC_TYPES = [
        ('contract',    'Contract'),
        ('id',          'ID'),
        ('cv',          'CV'),
        ('certificate', 'Certificate'),
        ('other',       'Other'),
    ]
    employee    = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='documents')
    doc_type    = models.CharField(max_length=20, choices=DOC_TYPES, default='other')
    name        = models.CharField(max_length=200)
    file        = models.FileField(upload_to='hr/documents/')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    # Extended fields
    folder      = models.ForeignKey(
        DocumentFolder, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='documents',
    )
    description = models.TextField(blank=True)
    tags        = models.JSONField(default=list, blank=True)
    shared_with = models.ManyToManyField(
        Employee, blank=True, related_name='shared_documents',
    )
    is_shared   = models.BooleanField(default=False)
    file_size   = models.PositiveBigIntegerField(null=True, blank=True)
    uploaded_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='uploaded_documents',
    )

    def __str__(self):
        return f'{self.employee.name} — {self.name}'

    @property
    def file_extension(self):
        return self.name.rsplit('.', 1)[-1].lower() if '.' in self.name else ''


class FingerprintDevice(models.Model):
    STATUS_CHOICES = [
        ('online',  'Online'),
        ('offline', 'Offline'),
        ('syncing', 'Syncing'),
    ]
    name            = models.CharField(max_length=100)
    device_id       = models.CharField(max_length=50, unique=True)
    ip_address      = models.GenericIPAddressField()
    port            = models.PositiveIntegerField(default=4370)
    branch          = models.CharField(max_length=100, blank=True)
    location        = models.CharField(max_length=200, blank=True)
    timezone        = models.CharField(max_length=50, default='Africa/Addis_Ababa')
    status          = models.CharField(max_length=10, choices=STATUS_CHOICES, default='offline')
    last_sync       = models.DateTimeField(null=True, blank=True)
    employee_count  = models.PositiveIntegerField(default=0)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.ip_address}:{self.port})'


class AttendanceRecord(models.Model):
    STATUS_CHOICES = [
        ('present',  'Present'),
        ('absent',   'Absent'),
        ('late',     'Late'),
        ('half_day', 'Half Day'),
        ('on_leave', 'On Leave'),
    ]
    SOURCE_CHOICES = [
        ('fingerprint', 'Fingerprint'),
        ('manual',      'Manual'),
        ('rfid',        'RFID'),
    ]
    employee               = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance')
    date                   = models.DateField()
    check_in               = models.TimeField(null=True, blank=True)
    lunch_out              = models.TimeField(null=True, blank=True)   # Session 1 end / lunch start
    lunch_in               = models.TimeField(null=True, blank=True)   # Session 2 start / lunch end
    check_out              = models.TimeField(null=True, blank=True)
    working_hours          = models.DecimalField(max_digits=4, decimal_places=2, default=0)
    late_minutes           = models.PositiveIntegerField(default=0)
    early_departure_minutes= models.PositiveIntegerField(default=0)
    overtime               = models.DecimalField(max_digits=4, decimal_places=2, default=0)
    status                 = models.CharField(max_length=20, choices=STATUS_CHOICES, default='absent')
    source                 = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='fingerprint')
    note                   = models.TextField(blank=True)
    edited                 = models.BooleanField(default=False)
    created_at             = models.DateTimeField(auto_now_add=True)
    updated_at             = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', 'employee']
        unique_together = [['employee', 'date']]

    def __str__(self):
        return f'{self.employee.name} — {self.date} ({self.status})'


class Shift(models.Model):
    TYPE_CHOICES = [
        ('morning',    'Morning'),
        ('evening',    'Evening'),
        ('night',      'Night'),
        ('rotational', 'Rotational'),
        ('flexible',   'Flexible'),
    ]
    name          = models.CharField(max_length=100, unique=True)
    shift_type    = models.CharField(max_length=20, choices=TYPE_CHOICES, default='morning')
    start_time    = models.TimeField()
    end_time      = models.TimeField()
    break_minutes = models.PositiveIntegerField(default=30)
    # Two-session support: morning session → lunch break → afternoon session
    split_session = models.BooleanField(default=False)
    lunch_start   = models.TimeField(null=True, blank=True)   # when splitSession, S1 ends here
    lunch_end     = models.TimeField(null=True, blank=True)   # when splitSession, S2 starts here
    color         = models.CharField(max_length=50, default='bg-amber-400')
    departments   = models.ManyToManyField(Department, blank=True, related_name='shifts')
    description   = models.TextField(blank=True)
    days_of_week  = models.JSONField(default=list)   # [1,2,3,4,5] — Mon=1
    is_active     = models.BooleanField(default=True)
    is_default    = models.BooleanField(default=False, 
        help_text='If True, this shift is shown to all employees automatically and can be edited')
    exempt_from_sign = models.BooleanField(default=False,
        help_text=(
            'If True, employees assigned to this shift do NOT need to sign in/out. '
            'Their attendance is automatically recorded as "present" every working day. '
            'Designed for managers, bosses, and executives.'
        ))
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['start_time']

    def __str__(self):
        return self.name


class ShiftAssignment(models.Model):
    STATUS_CHOICES = [
        ('scheduled',  'Scheduled'),
        ('completed',  'Completed'),
        ('missed',     'Missed'),
        ('swapped',    'Swapped'),
    ]
    employee      = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='shift_assignments')
    shift         = models.ForeignKey(Shift,    on_delete=models.CASCADE, related_name='assignments')
    date          = models.DateField()
    status        = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    note          = models.TextField(blank=True)
    swapped_with  = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL, related_name='swap_assignments')
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date', 'employee']
        unique_together = [['employee', 'date', 'shift']]

    def __str__(self):
        return f'{self.employee.name} — {self.shift.name} on {self.date}'


class LeaveType(models.Model):
    name         = models.CharField(max_length=100, unique=True)
    days_allowed = models.PositiveIntegerField(default=21)
    paid         = models.BooleanField(default=True)
    description  = models.TextField(blank=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class LeaveRequest(models.Model):
    STATUS_CHOICES = [
        ('pending',  'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    employee       = models.ForeignKey(Employee,  on_delete=models.CASCADE, related_name='leaves')
    leave_type     = models.ForeignKey(LeaveType, on_delete=models.PROTECT, related_name='requests')
    start_date     = models.DateField()
    end_date       = models.DateField()
    days           = models.PositiveIntegerField()
    reason         = models.TextField(blank=True)
    status         = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    applied_on     = models.DateTimeField(auto_now_add=True)
    reviewed_by    = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='reviewed_leaves')
    review_note    = models.TextField(blank=True)
    reviewed_at    = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-applied_on']

    def __str__(self):
        return f'{self.employee.name} — {self.leave_type.name} ({self.status})'


class LeaveBalance(models.Model):
    """
    Tracks per-employee, per-leave-type annual leave balance.
    Automatically deducted when a LeaveRequest is approved.
    Carries over up to HRConfiguration.max_carry_over_days from the previous year.
    """
    employee       = models.ForeignKey(Employee,  on_delete=models.CASCADE, related_name='leave_balances')
    leave_type     = models.ForeignKey(LeaveType, on_delete=models.CASCADE, related_name='balances')
    year           = models.PositiveIntegerField(default=2026)
    allocated_days = models.DecimalField(max_digits=5, decimal_places=1, default=0,
        help_text='Total days allocated for the year (entitlement + carry-over)')
    used_days      = models.DecimalField(max_digits=5, decimal_places=1, default=0,
        help_text='Days consumed by approved leave requests')
    carry_over     = models.DecimalField(max_digits=5, decimal_places=1, default=0,
        help_text='Days carried over from previous year')
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [['employee', 'leave_type', 'year']]
        ordering = ['employee', 'leave_type', '-year']

    def __str__(self):
        return (f'{self.employee.name} — {self.leave_type.name} '
                f'{self.year}: {self.remaining_days}d remaining')

    @property
    def remaining_days(self):
        return max(Decimal('0'), self.allocated_days - self.used_days)

    @classmethod
    def get_or_create_for(cls, employee, leave_type, year=None):
        """Return or initialise a balance record for the given employee/type/year."""
        import datetime
        y = year or datetime.date.today().year
        obj, created = cls.objects.get_or_create(
            employee=employee, leave_type=leave_type, year=y,
            defaults={'allocated_days': Decimal(str(leave_type.days_allowed)), 'used_days': Decimal('0'), 'carry_over': Decimal('0')},
        )
        return obj

    def deduct(self, days):
        """Deduct approved days; clamped to zero."""
        self.used_days = min(self.allocated_days, self.used_days + Decimal(str(days)))
        self.save(update_fields=['used_days', 'updated_at'])

    def restore(self, days):
        """Restore days when an approved request is rejected/cancelled."""
        self.used_days = max(Decimal('0'), self.used_days - Decimal(str(days)))
        self.save(update_fields=['used_days', 'updated_at'])


# ── Payroll Module ─────────────────────────────────────────────────────────────

class Allowance(models.Model):
    """Named allowance types for the hotel (housing, transport, meals, etc.)."""
    ALLOWANCE_TYPES = [
        ('housing',    'Housing Allowance'),
        ('transport',  'Transport Allowance'),
        ('meals',      'Meals Allowance'),
        ('phone',      'Phone Allowance'),
        ('clothing',   'Clothing Allowance'),
        ('other',      'Other Taxable Allowance'),
    ]
    name         = models.CharField(max_length=100)
    type         = models.CharField(max_length=20, choices=ALLOWANCE_TYPES, default='other')
    is_taxable   = models.BooleanField(default=True)
    description  = models.TextField(blank=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class EmployeeAllowance(models.Model):
    """Monthly allowance assigned to a specific employee."""
    employee  = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='allowances')
    allowance = models.ForeignKey(Allowance, on_delete=models.CASCADE)
    amount    = models.DecimalField(max_digits=10, decimal_places=2)
    effective_from = models.DateField()
    effective_to   = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['allowance__name']

    def __str__(self):
        return f'{self.employee.name} — {self.allowance.name}: {self.amount}'


# ── Training & Development ────────────────────────────────────────────────────

class TrainingProgram(models.Model):
    STATUS_CHOICES = [
        ('active',     'Active'),
        ('inactive',   'Inactive'),
        ('archived',   'Archived'),
    ]
    title           = models.CharField(max_length=200)
    description     = models.TextField()
    provider        = models.CharField(max_length=200, blank=True)
    duration_hours  = models.PositiveIntegerField(default=8)
    certificate_required = models.BooleanField(default=True)
    cost            = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    departments     = models.ManyToManyField(Department, blank=True, related_name='training_programs')
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['title']

    def __str__(self):
        return self.title


class EmployeeTraining(models.Model):
    STATUS_CHOICES = [
        ('pending',      'Pending'),
        ('in_progress',  'In Progress'),
        ('completed',    'Completed'),
        ('failed',       'Failed'),
    ]
    employee        = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='trainings')
    program         = models.ForeignKey(TrainingProgram, on_delete=models.CASCADE)
    start_date      = models.DateField()
    end_date        = models.DateField(null=True, blank=True)
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    score           = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    certificate_url = models.URLField(blank=True)
    notes           = models.TextField(blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-start_date']
        unique_together = [['employee', 'program', 'start_date']]

    def __str__(self):
        return f'{self.employee.name} — {self.program.title}'


# ── Performance Management ────────────────────────────────────────────────────

class PerformanceReview(models.Model):
    RATING_CHOICES = [
        ('poor',       'Poor (1)'),
        ('below_avg',  'Below Average (2)'),
        ('average',    'Average (3)'),
        ('good',       'Good (4)'),
        ('excellent',  'Excellent (5)'),
    ]
    employee        = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='performance_reviews')
    reviewer        = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='reviewed_employees')
    review_period_from = models.DateField()
    review_period_to   = models.DateField()
    
    # Ratings
    performance_rating     = models.CharField(max_length=20, choices=RATING_CHOICES, default='average')
    communication_rating   = models.CharField(max_length=20, choices=RATING_CHOICES, default='average')
    teamwork_rating        = models.CharField(max_length=20, choices=RATING_CHOICES, default='average')
    attendance_rating      = models.CharField(max_length=20, choices=RATING_CHOICES, default='average')
    technical_skills_rating = models.CharField(max_length=20, choices=RATING_CHOICES, default='average')
    
    # Comments
    strengths       = models.TextField(blank=True)
    improvements    = models.TextField(blank=True)
    goals_next_period = models.TextField(blank=True)
    overall_comment = models.TextField(blank=True)
    
    # Status
    is_submitted    = models.BooleanField(default=False)
    submitted_at    = models.DateTimeField(null=True, blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-review_period_to']
        unique_together = [['employee', 'review_period_from', 'review_period_to']]

    def __str__(self):
        return f'{self.employee.name} — Review {self.review_period_from} to {self.review_period_to}'


# ── Onboarding ────────────────────────────────────────────────────────────────

class OnboardingTask(models.Model):
    CATEGORY_CHOICES = [
        ('documentation', 'Documentation'),
        ('training',      'Training'),
        ('equipment',     'Equipment'),
        ('system_access', 'System Access'),
        ('introduction',  'Introduction'),
    ]
    title           = models.CharField(max_length=200)
    description     = models.TextField(blank=True)
    category        = models.CharField(max_length=30, choices=CATEGORY_CHOICES)
    days_from_hire  = models.PositiveIntegerField(default=0, help_text='Days after hiring when task should be completed')
    is_mandatory    = models.BooleanField(default=True)
    responsible_department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ['days_from_hire']

    def __str__(self):
        return self.title


class EmployeeOnboarding(models.Model):
    STATUS_CHOICES = [
        ('not_started', 'Not Started'),
        ('in_progress', 'In Progress'),
        ('completed',   'Completed'),
        ('delayed',     'Delayed'),
    ]
    employee        = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name='onboarding')
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='not_started')
    buddy_assigned  = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL, related_name='onboarded_employees')
    start_date      = models.DateField()
    expected_completion = models.DateField()
    actual_completion = models.DateField(null=True, blank=True)
    notes           = models.TextField(blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.employee.name} Onboarding'


class OnboardingTaskCompletion(models.Model):
    STATUS_CHOICES = [
        ('pending',    'Pending'),
        ('completed',  'Completed'),
        ('skipped',    'Skipped'),
    ]
    onboarding      = models.ForeignKey(EmployeeOnboarding, on_delete=models.CASCADE, related_name='task_completions')
    task            = models.ForeignKey(OnboardingTask, on_delete=models.CASCADE)
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    completed_by    = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    completed_at    = models.DateTimeField(null=True, blank=True)
    notes           = models.TextField(blank=True)

    class Meta:
        unique_together = [['onboarding', 'task']]

    def __str__(self):
        return f'{self.onboarding.employee.name} — {self.task.title}'


class PayrollRun(models.Model):
    """A monthly payroll processing run."""
    STATUS_CHOICES = [
        ('draft',     'Draft'),
        ('approved',  'Approved'),
        ('paid',      'Paid'),
    ]
    month        = models.CharField(max_length=7)   # 'YYYY-MM'
    status       = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft')
    processed_by = models.ForeignKey(
        'accounts.User', null=True, blank=True, on_delete=models.SET_NULL
    )
    processed_at = models.DateTimeField(auto_now_add=True)
    notes        = models.TextField(blank=True)
    total_gross  = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_net    = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_tax    = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_pension_employee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_pension_employer = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        ordering = ['-month']
        unique_together = [['month']]

    def __str__(self):
        return f'Payroll {self.month} ({self.status})'


class Payslip(models.Model):
    """Individual payslip for one employee in one payroll run."""
    run          = models.ForeignKey(PayrollRun, on_delete=models.CASCADE, related_name='payslips')
    employee     = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='payslips')

    # Earnings
    basic_salary         = models.DecimalField(max_digits=10, decimal_places=2)
    housing_allowance    = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    transport_allowance  = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    meals_allowance      = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    other_allowances     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    overtime_pay         = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    gross_income         = models.DecimalField(max_digits=10, decimal_places=2)

    # Deductions — split clearly
    pension_employee     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    pension_employer     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    income_tax           = models.DecimalField(max_digits=10, decimal_places=2)
    attendance_deduction = models.DecimalField(max_digits=10, decimal_places=2, default=0,
        help_text='Total absent + half-day + late deductions from attendance')
    other_deductions     = models.DecimalField(max_digits=10, decimal_places=2, default=0,
        help_text='Manual deductions: loans, advances, penalties entered by HR')

    # Result
    taxable_income       = models.DecimalField(max_digits=10, decimal_places=2)
    net_pay              = models.DecimalField(max_digits=10, decimal_places=2)

    # Attendance context stored at payroll time
    days_present         = models.PositiveSmallIntegerField(default=0)
    days_absent          = models.PositiveSmallIntegerField(default=0)
    days_late            = models.PositiveSmallIntegerField(default=0)
    days_half            = models.PositiveSmallIntegerField(default=0)

    # Metadata
    is_expatriate        = models.BooleanField(default=False)
    overtime_hours       = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    working_days         = models.PositiveSmallIntegerField(
        default=0,
        help_text='Scheduled working days for this employee in this month (computed from shift, not a fixed constant)',
    )
    notes                = models.TextField(blank=True)

    class Meta:
        ordering = ['employee__name']
        unique_together = [['run', 'employee']]

    def __str__(self):
        return f'{self.employee.name} — {self.run.month} net={self.net_pay}'


class PayrollConfig(models.Model):
    """
    Hotel-wide payroll configuration.
    Only one record should exist (singleton — enforced in view).
    """
    ABSENT_DEDUCTION_MODES = [
        ('full_day',   'Deduct full daily rate per absent day'),
        ('half_day',   'Deduct half daily rate per absent day'),
        ('none',       'No deduction — fixed salary regardless'),
    ]
    DAILY_RATE_BASIS = [
        ('basic',  'Basic salary ÷ working days'),
        ('gross',  'Gross salary ÷ working days'),
    ]

    # Working days configuration
    standard_working_days  = models.PositiveSmallIntegerField(
        default=26,
        help_text=(
            'Fallback working days per month used only when no shift assignment '
            'or department shift can be found for an employee. '
            'Primary calculation uses the employee\'s actual shift schedule.'
        ),
    )
    daily_rate_basis       = models.CharField(
        max_length=10, choices=DAILY_RATE_BASIS, default='basic',
        help_text='Which salary component is divided to get the daily rate',
    )
    absent_deduction_mode  = models.CharField(
        max_length=10, choices=ABSENT_DEDUCTION_MODES, default='full_day',
    )
    # Late arrival deduction
    late_deduction_enabled = models.BooleanField(default=False)
    late_minutes_threshold = models.PositiveSmallIntegerField(
        default=30,
        help_text='Minutes late before a deduction is applied',
    )
    late_deduction_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('0.5'),
        help_text='Percent of daily rate deducted per late occurrence',
    )
    # Overtime
    overtime_rate_standard  = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('1.5'),  help_text='Daytime OT multiplier')
    overtime_rate_night     = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('1.75'), help_text='Nighttime OT multiplier')
    overtime_rate_weekend   = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('2.0'),  help_text='Weekend OT multiplier')
    overtime_rate_holiday   = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('2.5'),  help_text='Public holiday OT multiplier')

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Payroll Configuration'

    def __str__(self):
        return f'Payroll Config (working days={self.standard_working_days})'

    @classmethod
    def get(cls) -> 'PayrollConfig':
        """Always returns the single config record, creating defaults if missing."""
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj



class HRConfiguration(models.Model):
    """Store HR policies and configuration - Ethiopian Labor Law compliant"""
    
    # Late Time Rules
    late_grace_period = models.IntegerField(default=15, help_text="Minutes")
    late_deduction_start = models.IntegerField(default=16, help_text="Minutes")
    late_deduction_per_minute = models.DecimalField(max_digits=10, decimal_places=2, default=5.00)
    late_warning_threshold = models.IntegerField(default=3, help_text="Times per month")
    late_suspension_threshold = models.IntegerField(default=5, help_text="Times per month")
    
    # Absence Rules
    absence_deduction_per_day = models.DecimalField(max_digits=10, decimal_places=2, default=200.00)
    unpaid_leave_deduction = models.IntegerField(default=100, help_text="Percentage")
    absence_warning_threshold = models.IntegerField(default=2)
    absence_suspension_threshold = models.IntegerField(default=3)
    absence_late_to_absent_enabled = models.BooleanField(default=False, help_text="Auto-mark shift as absent when late beyond threshold")
    absence_late_to_absent_minutes = models.IntegerField(default=60, help_text="Minutes late before the shift is counted as absent")
    require_medical_certificate = models.BooleanField(default=True)
    medical_certificate_days = models.IntegerField(default=3)
    
    # Overtime Rules
    overtime_enabled = models.BooleanField(default=True)
    overtime_rate = models.IntegerField(default=150, help_text="Percentage")
    overtime_min_minutes = models.IntegerField(default=30)
    weekend_overtime_rate = models.IntegerField(default=200)
    holiday_overtime_rate = models.IntegerField(default=250)
    overtime_approval_required = models.BooleanField(default=True)
    
    # Work Hours
    standard_work_hours = models.IntegerField(default=8)
    standard_work_days = models.IntegerField(default=6)
    monthly_work_hours = models.IntegerField(default=192)
    break_duration = models.IntegerField(default=60, help_text="Minutes")
    break_paid = models.BooleanField(default=True)
    break_deduction_if_missed = models.BooleanField(default=False, help_text="Apply deduction when break is skipped")
    check_in_tolerance = models.IntegerField(default=5, help_text="Minutes before shift start that check-in is allowed")
    check_out_tolerance = models.IntegerField(default=5, help_text="Minutes after shift end before overtime is triggered")

    # Early Leave Rules
    early_leave_grace_period = models.IntegerField(default=10, help_text="Minutes early allowed without penalty")
    early_leave_deduction = models.DecimalField(max_digits=10, decimal_places=2, default=50.00, help_text="ETB deducted per early leave occurrence")
    early_leave_warning_threshold = models.IntegerField(default=3, help_text="Early leave occurrences per month before a warning")
    
    # Payroll
    payroll_day = models.IntegerField(default=30)
    payroll_currency = models.CharField(max_length=3, default='ETB')
    minimum_wage = models.DecimalField(max_digits=10, decimal_places=2, default=2500.00)
    tax_deduction_enabled = models.BooleanField(default=True)
    pension_deduction_enabled = models.BooleanField(default=True)
    pension_rate = models.IntegerField(default=7, help_text="Percentage")
    employer_pension_rate = models.IntegerField(default=11, help_text="Percentage")

    # Configurable Income Tax Brackets (6 brackets, limit=0 means top/unlimited)
    tax_bracket1_limit      = models.IntegerField(default=2000)
    tax_bracket1_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_bracket1_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_bracket2_limit      = models.IntegerField(default=4000)
    tax_bracket2_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=15)
    tax_bracket2_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=300)
    tax_bracket3_limit      = models.IntegerField(default=7000)
    tax_bracket3_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=20)
    tax_bracket3_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=500)
    tax_bracket4_limit      = models.IntegerField(default=10000)
    tax_bracket4_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=25)
    tax_bracket4_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=850)
    tax_bracket5_limit      = models.IntegerField(default=14000)
    tax_bracket5_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=30)
    tax_bracket5_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=1350)
    tax_bracket6_limit      = models.IntegerField(default=0, help_text="0 = unlimited top bracket")
    tax_bracket6_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=35)
    tax_bracket6_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=2050)
    
    # Leave Policy (Ethiopian Labor Law)
    annual_leave_days = models.IntegerField(default=16, help_text="Base annual leave days")
    annual_leave_base_days = models.IntegerField(default=16, help_text="Starting annual leave days (e.g. 16)")
    annual_leave_accrual_days = models.IntegerField(default=1, help_text="Extra days added per accrual period (e.g. 1)")
    annual_leave_accrual_years = models.IntegerField(default=2, help_text="Years of service per extra day (e.g. every 2 years)")
    sick_leave_days = models.IntegerField(default=15)
    maternity_leave_days = models.IntegerField(default=120)
    paternity_leave_days = models.IntegerField(default=5)
    carry_over_leave = models.BooleanField(default=True)
    max_carry_over_days = models.IntegerField(default=5)
    # Extended leave types
    bereavement_leave_days = models.IntegerField(default=3, help_text="Days for bereavement/funeral leave")
    marriage_leave_days = models.IntegerField(default=3, help_text="Days for marriage/wedding leave")
    study_leave_days = models.IntegerField(default=5, help_text="Paid study/exam leave days per year")
    # Unpaid leave
    unpaid_leave_enabled = models.BooleanField(default=True)
    max_unpaid_leave_days = models.IntegerField(default=30)
    # Expiry policy
    leave_expiry_enabled = models.BooleanField(default=True, help_text="Carried-over balance expires after N months")
    leave_expiry_months = models.IntegerField(default=12)
    # Advance leave
    leave_advance_enabled = models.BooleanField(default=False, help_text="Allow borrowing future leave entitlement")
    max_advance_leave_days = models.IntegerField(default=5)
    # Approval & notice
    require_leave_approval = models.BooleanField(default=True)
    min_leave_notice_days = models.IntegerField(default=3, help_text="Minimum days in advance a request must be submitted")
    half_day_leave_enabled = models.BooleanField(default=True)

    # ── Seniority-based Leave Accrual ─────────────────────────────────────────
    # Employees earn leave based on how long they have worked.
    # The policy uses three tiers: probation (< 6 months), junior (6–12 months),
    # and standard (≥ 1 year).  Set a tier to 0 to disable it (use base days).
    seniority_accrual_enabled = models.BooleanField(
        default=False,
        help_text="Enable seniority-based leave entitlement tiers"
    )
    # Tier 1: < 6 months (probation / new hire)
    seniority_under_6m_days = models.IntegerField(
        default=0,
        help_text="Annual leave days for employees with < 6 months tenure (0 = no leave during probation)"
    )
    # Tier 2: 6 months – 1 year
    seniority_6m_to_1y_days = models.IntegerField(
        default=7,
        help_text="Annual leave days for employees with 6–12 months tenure"
    )
    # Tier 3: ≥ 1 year (standard entitlement, uses annual_leave_days)
    # No extra field needed — the standard annual_leave_days applies.

    # ── Weekend Days ──────────────────────────────────────────────────────────
    weekend_days = models.JSONField(
        default=list,
        blank=True,
        help_text='Day-of-week ints (0=Sun … 6=Sat) treated as weekend/off-days',
    )

    # ── Default Shift Auto-Assignment ─────────────────────────────────────────
    # When an employee is created the system will auto-assign these two shifts
    # for the next `default_shift_days_ahead` days.
    default_weekday_shift = models.ForeignKey(
        'Shift', null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='default_weekday_config',
        help_text='Shift auto-assigned Mon–Fri for every new employee',
    )
    default_saturday_shift = models.ForeignKey(
        'Shift', null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='default_saturday_config',
        help_text='Shift auto-assigned on Saturdays for every new employee',
    )
    default_shift_days_ahead = models.PositiveIntegerField(
        default=365,
        help_text='How many days ahead to auto-assign default shifts when an employee is created',
    )

    # ── Split Session (Two-Session Shift) Rules ───────────────────────────────
    split_session_enabled = models.BooleanField(
        default=True,
        help_text='Apply penalties when an employee misses one session of a split shift',
    )
    SPLIT_SESSION_MISSED_RULE_CHOICES = [
        ('half_day',       'Count as Half Day'),
        ('full_absent',    'Count as Full Absent'),
        ('deduction_only', 'Fixed Deduction Only'),
    ]
    split_session_missed_rule = models.CharField(
        max_length=20,
        choices=SPLIT_SESSION_MISSED_RULE_CHOICES,
        default='half_day',
        help_text='What penalty to apply when one session of a split shift is missed',
    )
    split_session_missed_deduction = models.DecimalField(
        max_digits=10, decimal_places=2,
        default=50,
        help_text='ETB deduction per missed session (only used when rule=deduction_only)',
    )
    split_session_grace_minutes = models.IntegerField(
        default=10,
        help_text='Grace window (minutes) for late lunch return before penalty applies',
    )
    split_session_lunch_max_minutes = models.IntegerField(
        default=90,
        help_text='Maximum allowed lunch break duration in minutes',
    )
    split_session_lunch_over_deduction = models.DecimalField(
        max_digits=10, decimal_places=2,
        default=20,
        help_text='ETB deducted per extra minute over the maximum lunch duration',
    )

    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    
    class Meta:
        verbose_name = "HR Configuration"
        verbose_name_plural = "HR Configurations"
    
    def __str__(self):
        return f"HR Configuration (Updated: {self.updated_at.strftime('%Y-%m-%d')})"


# ── Custom Attribute Definitions ──────────────────────────────────────────────

class CustomAttributeDefinition(models.Model):
    """
    Admin-defined extra fields for Employee records.
    Stored as a site-wide schema; values are saved in Employee.custom_attributes (JSON).
    """
    FIELD_TYPES = [
        ('text',     'Text'),
        ('number',   'Number'),
        ('date',     'Date'),
        ('select',   'Select (dropdown)'),
        ('boolean',  'Yes / No'),
        ('textarea', 'Textarea'),
    ]
    SECTION_CHOICES = [
        ('personal',   'Personal Info'),
        ('contact',    'Contact'),
        ('employment', 'Employment'),
        ('payroll',    'Payroll'),
        ('banking',    'Banking'),
        ('other',      'Other'),
    ]

    name        = models.CharField(max_length=100, unique=True,
                      help_text='snake_case key used in Employee.custom_attributes')
    label       = models.CharField(max_length=200)
    description = models.CharField(max_length=500, blank=True)
    field_type  = models.CharField(max_length=20, choices=FIELD_TYPES, default='text')
    section     = models.CharField(max_length=20, choices=SECTION_CHOICES, default='other')
    required    = models.BooleanField(default=False)
    options     = models.JSONField(default=list, blank=True,
                      help_text='List of allowed values for select fields')
    placeholder = models.CharField(max_length=200, blank=True)
    is_active   = models.BooleanField(default=True)
    sort_order  = models.PositiveIntegerField(default=0)
    created_by  = models.ForeignKey(User, null=True, blank=True,
                      on_delete=models.SET_NULL, related_name='created_attributes')
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['section', 'sort_order', 'name']
        verbose_name = 'Custom Attribute Definition'

    def __str__(self):
        return f'{self.label} ({self.name}) [{self.field_type}]'


# ── Public Holidays ───────────────────────────────────────────────────────────

class PublicHoliday(models.Model):
    """
    Organization-wide public holidays used by the payroll engine and HR calendar.

    • For recurring (yearly) holidays store the date as the canonical year's date;
      the ``recurring`` flag tells consumers to match by MM-DD only.
    • For one-off holidays the exact date is matched.
    """
    name      = models.CharField(max_length=200)
    date      = models.DateField(
        help_text='Full date (YYYY-MM-DD). For recurring holidays use any year — only MM-DD is matched.'
    )
    recurring = models.BooleanField(
        default=True,
        help_text='If True this holiday repeats every year on the same MM-DD.',
    )
    is_active = models.BooleanField(default=True)
    note      = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['date', 'name']
        verbose_name = 'Public Holiday'
        verbose_name_plural = 'Public Holidays'

    def __str__(self):
        import datetime
        tag = '(yearly)' if self.recurring else (self.date.year if isinstance(self.date, datetime.date) else str(self.date)[:4])
        date_str = self.date.strftime('%b %d') if isinstance(self.date, datetime.date) else str(self.date)[5:]
        return f'{self.name} — {date_str} {tag}'


# ── Employee Loans (Lon) ──────────────────────────────────────────────────────

class EmployeeLoan(models.Model):
    """
    Tracks employee loans / salary advances including repayment schedule,
    interest, and linked approval manager.
    """
    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('approved',  'Approved'),
        ('active',    'Active'),        # disbursed and being repaid
        ('settled',   'Settled'),       # fully paid
        ('rejected',  'Rejected'),
        ('cancelled', 'Cancelled'),
    ]
    PAYMENT_METHOD_CHOICES = [
        ('cash',             'Cash'),
        ('bank_transfer',    'Bank Transfer'),
        ('salary_deduction', 'Salary Deduction'),
    ]

    # ── Core ─────────────────────────────────────────────────────────────────
    employee          = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='loans')
    loan_type         = models.CharField(max_length=100, blank=True, default='Salary Advance',
                            help_text='e.g. Salary Advance, Emergency Loan, Housing Loan')
    loan_amount       = models.DecimalField(max_digits=14, decimal_places=2,
                            help_text='Total principal disbursed')
    interest_rate     = models.DecimalField(max_digits=5, decimal_places=2, default=0,
                            help_text='Annual interest rate (%)')
    total_repaid      = models.DecimalField(max_digits=14, decimal_places=2, default=0,
                            help_text='Cumulative amount repaid so far')
    remaining_balance = models.DecimalField(max_digits=14, decimal_places=2, default=0,
                            help_text='Calculated: loan_amount - total_repaid (updated on save)')

    # ── Schedule ─────────────────────────────────────────────────────────────
    start_date        = models.DateField(help_text='Disbursement / start date')
    expected_end_date = models.DateField(null=True, blank=True,
                            help_text='Target repayment completion date')
    installment_amount= models.DecimalField(max_digits=14, decimal_places=2, default=0,
                            help_text='Monthly salary deduction amount')
    installments_total= models.PositiveIntegerField(default=1,
                            help_text='Total number of installment months')
    installments_paid = models.PositiveIntegerField(default=0)

    # ── Financial details ────────────────────────────────────────────────────
    payment_method    = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES,
                            default='salary_deduction')
    purpose           = models.TextField(blank=True)

    # ── Approval ─────────────────────────────────────────────────────────────
    status            = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    approval_manager  = models.ForeignKey(Employee, null=True, blank=True,
                            on_delete=models.SET_NULL, related_name='approved_loans',
                            help_text='Manager who authorised this loan')
    approved_at       = models.DateTimeField(null=True, blank=True)
    rejection_reason  = models.TextField(blank=True)

    # ── Legal document ───────────────────────────────────────────────────────
    loan_agreement    = models.FileField(upload_to='hr/loans/agreements/', null=True, blank=True,
                            help_text='Signed loan agreement (PDF)')

    # ── Audit ────────────────────────────────────────────────────────────────
    notes             = models.TextField(blank=True)
    created_at        = models.DateTimeField(auto_now_add=True)
    updated_at        = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Employee Loan'

    def __str__(self):
        return f'{self.employee.name} — Loan {self.loan_amount} ({self.status})'

    def save(self, *args, **kwargs):
        """Auto-calculate remaining balance on every save."""
        self.remaining_balance = max(Decimal('0'), self.loan_amount - self.total_repaid)
        super().save(*args, **kwargs)


class LoanRepayment(models.Model):
    """
    Individual repayment instalment records for an EmployeeLoan.
    Used to build the repayment history and update total_repaid.
    """
    PAYMENT_METHOD_CHOICES = EmployeeLoan.PAYMENT_METHOD_CHOICES

    loan         = models.ForeignKey(EmployeeLoan, on_delete=models.CASCADE, related_name='repayments')
    amount       = models.DecimalField(max_digits=14, decimal_places=2)
    payment_date = models.DateField()
    method       = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES,
                       default='salary_deduction')
    note         = models.TextField(blank=True)
    payslip      = models.ForeignKey(Payslip, null=True, blank=True,
                       on_delete=models.SET_NULL, related_name='loan_repayments',
                       help_text='Payslip that triggered this deduction (if salary deduction)')
    created_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-payment_date']

    def __str__(self):
        return f'Repayment {self.amount} on {self.payment_date} for {self.loan}'


# ── Loan Guarantors (Warent) ──────────────────────────────────────────────────

class LoanGuarantor(models.Model):
    """
    Guarantor / warranty record linked to an EmployeeLoan.
    Stores legal identification, contact, and financial verification details.
    """
    loan                    = models.ForeignKey(EmployeeLoan, on_delete=models.CASCADE,
                                  related_name='guarantors')

    # ── Classification ───────────────────────────────────────────────────────
    GUARANTOR_TYPE_CHOICES = [
        ('loan',       'Loan Guarantor'),
        ('warranty',   'Warranty / Asset Guarantee'),
        ('employment', 'Employment Guarantor'),
        ('other',      'Other'),
    ]
    guarantor_type          = models.CharField(
                                  max_length=20,
                                  choices=GUARANTOR_TYPE_CHOICES,
                                  default='loan',
                                  help_text='Purpose: loan, warranty, employment confirmation, or other')

    CLASSIFICATION_CHOICES = [
        ('individual',   'Individual'),
        ('company',      'Company / Organisation'),
        ('government',   'Government Entity'),
        ('internal',     'Internal (Hotel Staff)'),
    ]
    classification          = models.CharField(
                                  max_length=20,
                                  choices=CLASSIFICATION_CHOICES,
                                  default='individual',
                                  help_text='Legal classification of the guarantor entity')

    # ── Primary guarantor identity ───────────────────────────────────────────
    guarantor_name          = models.CharField(max_length=200)
    national_id_passport    = models.CharField(max_length=100, blank=True,
                                  help_text='National ID or Passport number for legal identification')
    id_copy                 = models.FileField(upload_to='hr/loans/guarantors/', null=True, blank=True,
                                  help_text='Scanned copy of the guarantor identification document')
    home_address            = models.TextField(blank=True,
                                  help_text='Guarantor residential address')
    workplace_job_title     = models.CharField(max_length=200, blank=True,
                                  help_text='Guarantor employer / job title - verifies financial stability')
    monthly_income          = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True,
                                  help_text='Guarantor monthly income (for risk assessment)')
    phone                   = models.CharField(max_length=30, blank=True)
    email                   = models.EmailField(blank=True)
    relationship_to_employee= models.CharField(max_length=100, blank=True,
                                  help_text='e.g. Colleague, Family, Friend')

    # ── Secondary / backup guarantor ─────────────────────────────────────────
    secondary_guarantor_name= models.CharField(max_length=200, blank=True,
                                  help_text='Backup contact if the primary guarantor is unreachable')
    secondary_phone         = models.CharField(max_length=30, blank=True)
    secondary_national_id   = models.CharField(max_length=100, blank=True)
    secondary_address       = models.TextField(blank=True)

    # ── Audit ────────────────────────────────────────────────────────────────
    notes                   = models.TextField(blank=True)
    created_at              = models.DateTimeField(auto_now_add=True)
    updated_at              = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['guarantor_name']
        verbose_name = 'Loan Guarantor'

    def __str__(self):
        return f'{self.guarantor_name} → {self.loan}'
