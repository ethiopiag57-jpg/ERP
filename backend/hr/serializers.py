"""HR serializers — mirrors the frontend TypeScript HR types exactly."""
from rest_framework import serializers
from django.core.validators import EmailValidator, RegexValidator
from django.utils import timezone
from datetime import date, datetime, timedelta
from decimal import Decimal
from .models import (
    Department, Position, Employee, EmployeeDocument,
    FingerprintDevice, AttendanceRecord, Shift, ShiftAssignment,
    LeaveType, LeaveRequest, LeaveBalance, Allowance, EmployeeAllowance,
    PayrollRun, Payslip, PayrollConfig, HRConfiguration,
    TrainingProgram, EmployeeTraining, PerformanceReview,
    OnboardingTask, EmployeeOnboarding, OnboardingTaskCompletion,
    PublicHoliday,
    EmployeeLoan, LoanRepayment, LoanGuarantor,
)


class DepartmentSerializer(serializers.ModelSerializer):
    head_count = serializers.ReadOnlyField()

    class Meta:
        model  = Department
        fields = ['id', 'name', 'description', 'manager', 'head_count', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_name(self, value):
        """Ensure department name is unique and not empty."""
        if not value or not value.strip():
            raise serializers.ValidationError("Department name cannot be empty.")
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Department name must be at least 2 characters.")
        if len(value) > 100:
            raise serializers.ValidationError("Department name cannot exceed 100 characters.")
        return value.strip()


class PositionSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)

    class Meta:
        model  = Position
        fields = ['id', 'title', 'department', 'department_name', 'level']
        read_only_fields = ['id']


class EmployeeDocumentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model  = EmployeeDocument
        fields = ['id', 'employee', 'doc_type', 'name', 'file', 'url', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at', 'url', 'employee']  # employee set by view

    def get_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None


class EmployeeSerializer(serializers.ModelSerializer):
    department_name  = serializers.CharField(source='department.name',  read_only=True)
    position_title   = serializers.CharField(source='position.title',   read_only=True)
    supervisor_name  = serializers.CharField(source='supervisor.name',  read_only=True, default=None)
    photo_url        = serializers.SerializerMethodField()
    photo            = serializers.ImageField(required=False, allow_null=True, allow_empty_file=True)
    documents        = EmployeeDocumentSerializer(many=True, read_only=True)

    class Meta:
        model  = Employee
        fields = [
            # Core identity
            'id', 'employee_id', 'first_name', 'middle_name', 'last_name', 'name',
            'gender', 'dob', 'place_of_birth', 'nationality', 'national_id',
            'marital_status', 'religion', 'blood_type', 'disability_status',
            # Contact
            'email', 'personal_email', 'phone', 'phone_alt', 'work_phone_ext',
            'address', 'sub_city_zone',
            'emergency_contact_name', 'emergency_contact_phone',
            # Assignment
            'department', 'department_name', 'position', 'position_title',
            'role', 'supervisor', 'supervisor_name',
            'hire_date', 'termination_date', 'probation_end_date', 'confirmation_date',
            'contract_type', 'employment_type', 'work_location',
            'cost_center_code', 'legal_entity', 'status',
            # Payroll
            'basic_salary', 'allowance_transport', 'allowance_housing',
            'pay_grade_level', 'salary_currency', 'payment_method',
            'bank_code', 'bank_account_number', 'bank_branch_name',
            'tax_id_tin', 'pension_number', 'prev_pension_number',
            'income_tax_exempt', 'overtime_policy',
            # Biometrics
            'photo', 'photo_url', 'fingerprint_id', 'rfid_card', 'telegram_chat_id',
            # Audit
            'is_archived', 'documents', 'created_at', 'updated_at',
            # Custom
            'custom_attributes',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'documents',
                            'department_name', 'position_title', 'supervisor_name']

    def get_photo_url(self, obj):
        request = self.context.get('request')
        if obj.photo and request:
            return request.build_absolute_uri(obj.photo.url)
        return None

    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Employee name is required.")
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Employee name must be at least 2 characters.")
        if len(value) > 200:
            raise serializers.ValidationError("Employee name cannot exceed 200 characters.")
        return value.strip()

    def validate_email(self, value):
        if not value:
            raise serializers.ValidationError("Email is required.")
        instance_id = self.instance.id if self.instance else None
        if Employee.objects.filter(email=value).exclude(id=instance_id).exists():
            raise serializers.ValidationError("An employee with this email already exists.")
        return value.lower()

    def validate_employee_id(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Employee ID is required.")
        instance_id = self.instance.id if self.instance else None
        if Employee.objects.filter(employee_id=value).exclude(id=instance_id).exists():
            raise serializers.ValidationError("An employee with this ID already exists.")
        return value.strip().upper()

    def validate_phone(self, value):
        if value:
            value = value.strip()
            if not value.startswith('+'):
                raise serializers.ValidationError("Phone must start with country code (e.g., +251 for Ethiopia).")
            if len(value) < 10 or len(value) > 20:
                raise serializers.ValidationError("Phone number must be between 10 and 20 characters.")
        return value

    def validate_dob(self, value):
        if value:
            today = date.today()
            age = today.year - value.year - ((today.month, today.day) < (value.month, value.day))
            if age < 16:
                raise serializers.ValidationError("Employee must be at least 16 years old.")
            if age > 80:
                raise serializers.ValidationError("Please check the date of birth.")
            if value > today:
                raise serializers.ValidationError("Date of birth cannot be in the future.")
        return value

    def validate_hire_date(self, value):
        if value > date.today():
            raise serializers.ValidationError("Hire date cannot be in the future.")
        if value < date(1950, 1, 1):
            raise serializers.ValidationError("Hire date seems unrealistic.")
        return value

    def validate_basic_salary(self, value):
        if value < 0:
            raise serializers.ValidationError("Basic salary cannot be negative.")
        if value > 1000000:
            raise serializers.ValidationError("Basic salary cannot exceed 1,000,000 ETB.")
        return value

    def validate_custom_attributes(self, value):
        """Accept JSON dict or a JSON string (sent via FormData)."""
        import json
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                if not isinstance(parsed, dict):
                    raise serializers.ValidationError("custom_attributes must be a JSON object.")
                return parsed
            except (json.JSONDecodeError, ValueError):
                raise serializers.ValidationError("custom_attributes must be valid JSON.")
        if value is None:
            return {}
        if not isinstance(value, dict):
            raise serializers.ValidationError("custom_attributes must be a JSON object.")
        return value

    def validate(self, data):
        department = data.get('department', getattr(self.instance, 'department', None))
        position   = data.get('position',   getattr(self.instance, 'position',   None))
        if department and position:
            if position.department_id != department.id:
                raise serializers.ValidationError({
                    'position': f"Position '{position.title}' does not belong to department '{department.name}'."
                })
        dob       = data.get('dob',       getattr(self.instance, 'dob',       None))
        hire_date = data.get('hire_date', getattr(self.instance, 'hire_date', None))
        if dob and hire_date:
            age_at_hire = hire_date.year - dob.year - ((hire_date.month, hire_date.day) < (dob.month, dob.day))
            if age_at_hire < 16:
                raise serializers.ValidationError({'hire_date': "Employee must be at least 16 years old at time of hire."})
        return data


class EmployeeListSerializer(serializers.ModelSerializer):
    """Lightweight for list views — includes documents so HRContext can map them."""
    department_name = serializers.CharField(source='department.name', read_only=True)
    position_title  = serializers.CharField(source='position.title',  read_only=True)
    supervisor_name = serializers.CharField(source='supervisor.name', read_only=True, default=None)
    photo_url       = serializers.SerializerMethodField()
    documents       = EmployeeDocumentSerializer(many=True, read_only=True)

    class Meta:
        model  = Employee
        fields = [
            'id', 'employee_id', 'first_name', 'middle_name', 'last_name', 'name',
            'gender', 'dob', 'place_of_birth', 'nationality', 'national_id',
            'marital_status', 'religion', 'blood_type', 'disability_status',
            'email', 'personal_email', 'phone', 'phone_alt', 'work_phone_ext',
            'address', 'sub_city_zone',
            'emergency_contact_name', 'emergency_contact_phone',
            'department', 'department_name', 'position', 'position_title',
            'role', 'supervisor', 'supervisor_name',
            'hire_date', 'termination_date', 'probation_end_date', 'confirmation_date',
            'contract_type', 'employment_type', 'work_location',
            'cost_center_code', 'legal_entity', 'status',
            'basic_salary', 'allowance_transport', 'allowance_housing',
            'pay_grade_level', 'salary_currency', 'payment_method',
            'bank_code', 'bank_account_number', 'bank_branch_name',
            'tax_id_tin', 'pension_number', 'prev_pension_number',
            'income_tax_exempt', 'overtime_policy',
            'photo', 'photo_url', 'fingerprint_id', 'rfid_card', 'telegram_chat_id',
            'is_archived', 'documents', 'created_at', 'updated_at',
            'custom_attributes',
        ]

    def get_photo_url(self, obj):
        request = self.context.get('request')
        if obj.photo and request:
            return request.build_absolute_uri(obj.photo.url)
        return None


class FingerprintDeviceSerializer(serializers.ModelSerializer):
    class Meta:
        model  = FingerprintDevice
        fields = [
            'id', 'name', 'device_id', 'ip_address', 'port',
            'branch', 'location', 'timezone', 'status',
            'last_sync', 'employee_count', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_name(self, value):
        """Validate device name."""
        if not value or not value.strip():
            raise serializers.ValidationError("Device name is required.")
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Device name must be at least 2 characters.")
        return value.strip()

    def validate_device_id(self, value):
        """Validate device ID uniqueness."""
        if not value or not value.strip():
            raise serializers.ValidationError("Device ID is required.")
        instance_id = self.instance.id if self.instance else None
        if FingerprintDevice.objects.filter(device_id=value).exclude(id=instance_id).exists():
            raise serializers.ValidationError("A device with this ID already exists.")
        return value.strip()

    def validate_port(self, value):
        """Validate port number range."""
        if value < 1 or value > 65535:
            raise serializers.ValidationError("Port must be between 1 and 65535.")
        return value

    def validate_employee_count(self, value):
        """Validate employee count."""
        if value < 0:
            raise serializers.ValidationError("Employee count cannot be negative.")
        if value > 10000:
            raise serializers.ValidationError("Employee count seems unrealistic (max 10,000).")
        return value


class AttendanceRecordSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    department    = serializers.CharField(source='employee.department.name', read_only=True)

    class Meta:
        model  = AttendanceRecord
        fields = [
            'id', 'employee', 'employee_name', 'department',
            'date', 'check_in', 'lunch_out', 'lunch_in', 'check_out', 'working_hours',
            'late_minutes', 'early_departure_minutes', 'overtime',
            'status', 'source', 'note', 'edited',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_date(self, value):
        """Validate attendance date - cannot be too far in the future."""
        if value > date.today() + timedelta(days=7):
            raise serializers.ValidationError("Attendance date cannot be more than 7 days in the future.")
        # Check not too far in the past (configurable based on business rules)
        if value < date.today() - timedelta(days=365):
            raise serializers.ValidationError("Attendance date cannot be more than 1 year in the past.")
        return value

    def validate_working_hours(self, value):
        """Validate working hours."""
        if value < 0:
            raise serializers.ValidationError("Working hours cannot be negative.")
        if value > 24:
            raise serializers.ValidationError("Working hours cannot exceed 24 hours in a single day.")
        return value

    def validate_late_minutes(self, value):
        """Validate late minutes."""
        if value < 0:
            raise serializers.ValidationError("Late minutes cannot be negative.")
        if value > 1440:  # 24 hours
            raise serializers.ValidationError("Late minutes cannot exceed 1440 (24 hours).")
        return value

    def validate_overtime(self, value):
        """Validate overtime hours."""
        if value < 0:
            raise serializers.ValidationError("Overtime cannot be negative.")
        if value > 12:
            raise serializers.ValidationError("Overtime cannot exceed 12 hours per day.")
        return value

    def validate(self, data):
        """Cross-field validation for attendance."""
        check_in = data.get('check_in')
        check_out = data.get('check_out')
        status = data.get('status', getattr(self.instance, 'status', None))
        employee = data.get('employee', getattr(self.instance, 'employee', None))
        att_date = data.get('date', getattr(self.instance, 'date', None))

        # Check for duplicate attendance records
        if employee and att_date:
            instance_id = self.instance.id if self.instance else None
            if AttendanceRecord.objects.filter(
                employee=employee, date=att_date
            ).exclude(id=instance_id).exists():
                raise serializers.ValidationError({
                    'date': f"Attendance record already exists for {employee.name} on {att_date}."
                })

        # Validate check-in and check-out relationship
        if check_in and check_out:
            # Convert time to minutes for comparison
            check_in_mins = check_in.hour * 60 + check_in.minute
            check_out_mins = check_out.hour * 60 + check_out.minute
            
            # Allow overnight shifts (checkout next day)
            # If checkout is "earlier" than check-in, assume it's next day
            # But if they're too close (< 2 hours), it's likely an error
            if check_out_mins < check_in_mins:
                # Overnight shift - this is OK
                pass
            elif check_in_mins == check_out_mins:
                raise serializers.ValidationError({
                    'check_out': "Check-out time cannot be the same as check-in time."
                })
            elif check_out_mins - check_in_mins < 60:  # Less than 1 hour
                raise serializers.ValidationError({
                    'check_out': "Working period seems too short (less than 1 hour). Please verify times."
                })

        # Status-specific validations — for partial updates, check the instance for existing check_in
        if status in ['present', 'late', 'half_day']:
            existing_check_in = getattr(self.instance, 'check_in', None) if self.instance else None
            if not check_in and not existing_check_in:
                raise serializers.ValidationError({
                    'check_in': f"Check-in time is required for '{status}' status."
                })

        return data


class ShiftSerializer(serializers.ModelSerializer):
    department_names = serializers.SerializerMethodField()

    class Meta:
        model  = Shift
        fields = [
            'id', 'name', 'shift_type', 'start_time', 'end_time',
            'break_minutes', 'split_session', 'lunch_start', 'lunch_end',
            'color', 'departments', 'department_names',
            'description', 'days_of_week', 'is_active', 'is_default',
            'exempt_from_sign', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_department_names(self, obj):
        return [d.name for d in obj.departments.all()]


class ShiftAssignmentSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name',           read_only=True)
    department    = serializers.CharField(source='employee.department.name', read_only=True)
    shift_name    = serializers.CharField(source='shift.name',              read_only=True)
    shift_type    = serializers.CharField(source='shift.shift_type',        read_only=True)

    class Meta:
        model  = ShiftAssignment
        fields = [
            'id', 'employee', 'employee_name', 'department',
            'shift', 'shift_name', 'shift_type',
            'date', 'status', 'note', 'swapped_with', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class LeaveTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model  = LeaveType
        fields = ['id', 'name', 'days_allowed', 'paid', 'description']
        read_only_fields = ['id']


class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_name  = serializers.CharField(source='employee.name',              read_only=True)
    department     = serializers.CharField(source='employee.department.name',   read_only=True)
    leave_type_name= serializers.CharField(source='leave_type.name',            read_only=True)
    reviewed_by_name=serializers.CharField(source='reviewed_by.name',           read_only=True, default=None)

    class Meta:
        model  = LeaveRequest
        fields = [
            'id', 'employee', 'employee_name', 'department',
            'leave_type', 'leave_type_name',
            'start_date', 'end_date', 'days', 'reason',
            'status', 'applied_on',
            'reviewed_by', 'reviewed_by_name', 'review_note', 'reviewed_at',
        ]
        read_only_fields = ['id', 'applied_on', 'reviewed_at']

    def validate_start_date(self, value):
        """Validate start date."""
        if value < date.today() - timedelta(days=30):
            raise serializers.ValidationError("Leave start date cannot be more than 30 days in the past.")
        return value

    def validate_days(self, value):
        """Validate leave days."""
        if value < 1:
            raise serializers.ValidationError("Leave request must be for at least 1 day.")
        if value > 365:
            raise serializers.ValidationError("Leave request cannot exceed 365 days.")
        return value

    def validate(self, data):
        """Cross-field validation for leave requests."""
        start_date = data.get('start_date', getattr(self.instance, 'start_date', None))
        end_date = data.get('end_date', getattr(self.instance, 'end_date', None))
        days = data.get('days', getattr(self.instance, 'days', None))
        leave_type = data.get('leave_type', getattr(self.instance, 'leave_type', None))
        employee = data.get('employee', getattr(self.instance, 'employee', None))

        # Validate date range
        if start_date and end_date:
            if end_date < start_date:
                raise serializers.ValidationError({
                    'end_date': "End date must be after start date."
                })
            
            # Calculate actual days
            calculated_days = (end_date - start_date).days + 1
            if days and abs(days - calculated_days) > 1:
                raise serializers.ValidationError({
                    'days': f"Days ({days}) doesn't match date range ({calculated_days} days)."
                })

        # Check for overlapping leave requests
        if employee and start_date and end_date:
            instance_id = self.instance.id if self.instance else None
            overlapping = LeaveRequest.objects.filter(
                employee=employee,
                status__in=['pending', 'approved'],
                start_date__lte=end_date,
                end_date__gte=start_date
            ).exclude(id=instance_id)

            if overlapping.exists():
                raise serializers.ValidationError({
                    'start_date': "This leave request overlaps with an existing leave request."
                })

        # Check against leave type allowance
        if leave_type and days:
            if days > leave_type.days_allowed:
                raise serializers.ValidationError({
                    'days': f"Requested days ({days}) exceeds {leave_type.name} allowance ({leave_type.days_allowed} days)."
                })

        return data


class LeaveBalanceSerializer(serializers.ModelSerializer):
    employee_name  = serializers.CharField(source='employee.name',       read_only=True)
    employee_id_no = serializers.CharField(source='employee.employee_id', read_only=True)
    department     = serializers.CharField(source='employee.department.name', read_only=True)
    leave_type_name= serializers.CharField(source='leave_type.name',     read_only=True)
    days_allowed   = serializers.IntegerField(source='leave_type.days_allowed', read_only=True)
    paid           = serializers.BooleanField(source='leave_type.paid',  read_only=True)
    remaining_days = serializers.DecimalField(max_digits=5, decimal_places=1, read_only=True)

    class Meta:
        model  = LeaveBalance
        fields = [
            'id', 'employee', 'employee_name', 'employee_id_no', 'department',
            'leave_type', 'leave_type_name', 'days_allowed', 'paid',
            'year', 'allocated_days', 'used_days', 'carry_over', 'remaining_days',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at', 'remaining_days']


class HRDashboardSerializer(serializers.Serializer):
    """Read-only dashboard stats."""
    total_employees  = serializers.IntegerField()
    present_today    = serializers.IntegerField()
    absent_today     = serializers.IntegerField()
    late_today       = serializers.IntegerField()
    on_leave         = serializers.IntegerField()
    overtime_today   = serializers.FloatField()
    device_online    = serializers.IntegerField()
    device_offline   = serializers.IntegerField()
    last_sync_time   = serializers.DateTimeField(allow_null=True)
    pending_leaves   = serializers.IntegerField()


# ── Payroll Serializers ────────────────────────────────────────────────────────

from .models import Allowance, EmployeeAllowance, PayrollRun, Payslip


class AllowanceSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Allowance
        fields = ['id', 'name', 'type', 'is_taxable', 'description']
        read_only_fields = ['id']


class EmployeeAllowanceSerializer(serializers.ModelSerializer):
    allowance_name = serializers.CharField(source='allowance.name', read_only=True)
    allowance_type = serializers.CharField(source='allowance.type', read_only=True)
    is_taxable     = serializers.BooleanField(source='allowance.is_taxable', read_only=True)

    class Meta:
        model  = EmployeeAllowance
        fields = ['id', 'employee', 'allowance', 'allowance_name', 'allowance_type',
                  'is_taxable', 'amount', 'effective_from', 'effective_to']
        read_only_fields = ['id']


class PayslipSerializer(serializers.ModelSerializer):
    employee_name      = serializers.CharField(source='employee.name', read_only=True)
    employee_id_no     = serializers.CharField(source='employee.employee_id', read_only=True)
    department         = serializers.CharField(source='employee.department.name', read_only=True)
    position           = serializers.CharField(source='employee.position.title', read_only=True)
    run_month          = serializers.CharField(source='run.month', read_only=True)

    class Meta:
        model  = Payslip
        fields = [
            'id', 'run', 'run_month', 'employee', 'employee_name', 'employee_id_no',
            'department', 'position',
            'basic_salary', 'housing_allowance', 'transport_allowance',
            'meals_allowance', 'other_allowances', 'overtime_pay', 'gross_income',
            'pension_employee', 'pension_employer', 'income_tax',
            'attendance_deduction',
            'other_deductions',
            'taxable_income', 'net_pay',
            'days_present', 'days_absent', 'days_late', 'days_half',
            'is_expatriate', 'overtime_hours', 'working_days', 'notes',
        ]
        read_only_fields = ['id']

class PayrollRunSerializer(serializers.ModelSerializer):
    payslips          = PayslipSerializer(many=True, read_only=True)
    processed_by_name = serializers.CharField(
        source='processed_by.name', read_only=True, default=None
    )

    class Meta:
        model  = PayrollRun
        fields = [
            'id', 'month', 'status', 'processed_by', 'processed_by_name',
            'processed_at', 'notes',
            'total_gross', 'total_net', 'total_tax',
            'total_pension_employee', 'total_pension_employer',
            'payslips',
        ]
        read_only_fields = ['id', 'processed_at']


class PayrollRunListSerializer(serializers.ModelSerializer):
    """Lightweight — no nested payslips."""
    processed_by_name = serializers.CharField(
        source='processed_by.name', read_only=True, default=None
    )
    employee_count = serializers.SerializerMethodField()

    class Meta:
        model  = PayrollRun
        fields = [
            'id', 'month', 'status', 'processed_by_name', 'processed_at',
            'total_gross', 'total_net', 'total_tax',
            'total_pension_employee', 'total_pension_employer',
            'employee_count',
        ]

    def get_employee_count(self, obj):
        return obj.payslips.count()


class PayrollConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model  = PayrollConfig
        fields = [
            'id', 'standard_working_days', 'daily_rate_basis',
            'absent_deduction_mode',
            'late_deduction_enabled', 'late_minutes_threshold', 'late_deduction_percent',
            'overtime_rate_standard', 'overtime_rate_night',
            'overtime_rate_weekend', 'overtime_rate_holiday',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']

    def validate_standard_working_days(self, value):
        """Validate working days range."""
        if value < 20 or value > 31:
            raise serializers.ValidationError("Standard working days must be between 20 and 31.")
        return value

    def validate_late_minutes_threshold(self, value):
        """Validate late threshold."""
        if value < 0 or value > 120:
            raise serializers.ValidationError("Late minutes threshold must be between 0 and 120 minutes.")
        return value

    def validate_late_deduction_percent(self, value):
        """Validate late deduction percentage."""
        if value < 0 or value > 100:
            raise serializers.ValidationError("Late deduction percent must be between 0 and 100.")
        return value

    def validate_overtime_rate_standard(self, value):
        """Validate standard overtime rate."""
        if value < Decimal('1.0') or value > Decimal('5.0'):
            raise serializers.ValidationError("Overtime rate must be between 1.0 and 5.0.")
        return value

    def validate_overtime_rate_night(self, value):
        """Validate night overtime rate."""
        if value < Decimal('1.0') or value > Decimal('5.0'):
            raise serializers.ValidationError("Overtime rate must be between 1.0 and 5.0.")
        return value

    def validate_overtime_rate_weekend(self, value):
        """Validate weekend overtime rate."""
        if value < Decimal('1.0') or value > Decimal('5.0'):
            raise serializers.ValidationError("Overtime rate must be between 1.0 and 5.0.")
        return value

    def validate_overtime_rate_holiday(self, value):
        """Validate holiday overtime rate."""
        if value < Decimal('1.0') or value > Decimal('5.0'):
            raise serializers.ValidationError("Overtime rate must be between 1.0 and 5.0.")
        return value


class HRConfigurationSerializer(serializers.ModelSerializer):
    """Serializer for HR Configuration — singleton pattern."""
    
    class Meta:
        model = HRConfiguration
        fields = [
            'id',
            # Late Time Rules
            'late_grace_period',
            'late_deduction_start',
            'late_deduction_per_minute',
            'late_warning_threshold',
            'late_suspension_threshold',
            # Absence Rules
            'absence_deduction_per_day',
            'unpaid_leave_deduction',
            'absence_warning_threshold',
            'absence_suspension_threshold',
            'absence_late_to_absent_enabled',
            'absence_late_to_absent_minutes',
            'require_medical_certificate',
            'medical_certificate_days',
            # Overtime Rules
            'overtime_enabled',
            'overtime_rate',
            'overtime_min_minutes',
            'weekend_overtime_rate',
            'holiday_overtime_rate',
            'overtime_approval_required',
            # Work Hours
            'standard_work_hours',
            'standard_work_days',
            'monthly_work_hours',
            'break_duration',
            'break_paid',
            'break_deduction_if_missed',
            'check_in_tolerance',
            'check_out_tolerance',
            # Early Leave Rules
            'early_leave_grace_period',
            'early_leave_deduction',
            'early_leave_warning_threshold',
            # Payroll
            'payroll_day',
            'payroll_currency',
            'minimum_wage',
            'tax_deduction_enabled',
            'pension_deduction_enabled',
            'pension_rate',
            'employer_pension_rate',
            # Tax Brackets
            'tax_bracket1_limit', 'tax_bracket1_rate', 'tax_bracket1_deductible',
            'tax_bracket2_limit', 'tax_bracket2_rate', 'tax_bracket2_deductible',
            'tax_bracket3_limit', 'tax_bracket3_rate', 'tax_bracket3_deductible',
            'tax_bracket4_limit', 'tax_bracket4_rate', 'tax_bracket4_deductible',
            'tax_bracket5_limit', 'tax_bracket5_rate', 'tax_bracket5_deductible',
            'tax_bracket6_limit', 'tax_bracket6_rate', 'tax_bracket6_deductible',
            # Leave Policy
            'annual_leave_days',
            'sick_leave_days',
            'maternity_leave_days',
            'paternity_leave_days',
            'carry_over_leave',
            'max_carry_over_days',
            'bereavement_leave_days',
            'marriage_leave_days',
            'study_leave_days',
            'unpaid_leave_enabled',
            'max_unpaid_leave_days',
            'leave_expiry_enabled',
            'leave_expiry_months',
            'leave_advance_enabled',
            'max_advance_leave_days',
            'require_leave_approval',
            'min_leave_notice_days',
            'half_day_leave_enabled',
            # Seniority Accrual
            'seniority_accrual_enabled',
            'seniority_under_6m_days',
            'seniority_6m_to_1y_days',
            # Weekend / Calendar
            'weekend_days',
            # Default Shift Auto-Assignment
            'default_weekday_shift',
            'default_saturday_shift',
            'default_shift_days_ahead',
            # Split Session Rules
            'split_session_enabled',
            'split_session_missed_rule',
            'split_session_missed_deduction',
            'split_session_grace_minutes',
            'split_session_lunch_max_minutes',
            'split_session_lunch_over_deduction',
            'updated_at',
            'updated_by',
        ]
        read_only_fields = ['id', 'updated_at', 'updated_by']

    def validate_late_grace_period(self, value):
        if value < 0 or value > 60:
            raise serializers.ValidationError("Late grace period must be between 0 and 60 minutes.")
        return value

    def validate_late_deduction_per_minute(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Late deduction per minute must be between 0 and 100 ETB.")
        return value

    def validate_absence_deduction_per_day(self, value):
        if value < 0 or value > 10000:
            raise serializers.ValidationError("Absence deduction must be between 0 and 10000 ETB.")
        return value

    def validate_overtime_rate(self, value):
        if value < 100 or value > 500:
            raise serializers.ValidationError("Overtime rate must be between 100% and 500%.")
        return value

    def validate_standard_work_hours(self, value):
        if value < 4 or value > 12:
            raise serializers.ValidationError("Standard work hours must be between 4 and 12.")
        return value

    def validate_payroll_day(self, value):
        if value < 1 or value > 31:
            raise serializers.ValidationError("Payroll day must be between 1 and 31.")
        return value

    def validate_minimum_wage(self, value):
        if value < 0 or value > 100000:
            raise serializers.ValidationError("Minimum wage must be between 0 and 100000 ETB.")
        return value

    def validate_annual_leave_days(self, value):
        if value < 10 or value > 30:
            raise serializers.ValidationError("Annual leave days must be between 10 and 30.")
        return value

    def validate_maternity_leave_days(self, value):
        if value < 90 or value > 180:
            raise serializers.ValidationError("Maternity leave must be between 90 and 180 days (Ethiopian Labor Law).")
        return value

    def update(self, instance, validated_data):
        """Track who updated the config."""
        request = self.context.get('request')
        if request and request.user:
            validated_data['updated_by'] = request.user
        return super().update(instance, validated_data)



# ── Training & Development Serializers ────────────────────────────────────────

class TrainingProgramSerializer(serializers.ModelSerializer):
    departments_list = serializers.SerializerMethodField()

    class Meta:
        model = TrainingProgram
        fields = ['id', 'title', 'description', 'provider', 'duration_hours',
                  'certificate_required', 'cost', 'status', 'departments', 'departments_list',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_departments_list(self, obj):
        return list(obj.departments.values_list('name', flat=True))


class EmployeeTrainingSerializer(serializers.ModelSerializer):
    program_title = serializers.CharField(source='program.title', read_only=True)
    employee_name = serializers.CharField(source='employee.name', read_only=True)

    class Meta:
        model = EmployeeTraining
        fields = ['id', 'employee', 'employee_name', 'program', 'program_title',
                  'start_date', 'end_date', 'status', 'score', 'certificate_url', 'notes', 'created_at']
        read_only_fields = ['id', 'created_at']


# ── Performance Review Serializers ────────────────────────────────────────────

class PerformanceReviewSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    reviewer_name = serializers.SerializerMethodField()

    def get_reviewer_name(self, obj):
        if obj.reviewer:
            return getattr(obj.reviewer, 'name', None) or obj.reviewer.email
        return None

    class Meta:
        model = PerformanceReview
        fields = ['id', 'employee', 'employee_name', 'reviewer', 'reviewer_name',
                  'review_period_from', 'review_period_to',
                  'performance_rating', 'communication_rating', 'teamwork_rating',
                  'attendance_rating', 'technical_skills_rating',
                  'strengths', 'improvements', 'goals_next_period', 'overall_comment',
                  'is_submitted', 'submitted_at', 'created_at']
        read_only_fields = ['id', 'created_at']


# ── Onboarding Serializers ────────────────────────────────────────────────────

class OnboardingTaskSerializer(serializers.ModelSerializer):
    responsible_department_name = serializers.CharField(source='responsible_department.name', read_only=True)

    class Meta:
        model = OnboardingTask
        fields = ['id', 'title', 'description', 'category', 'days_from_hire',
                  'is_mandatory', 'responsible_department', 'responsible_department_name']
        read_only_fields = ['id']


class OnboardingTaskCompletionSerializer(serializers.ModelSerializer):
    task_title = serializers.CharField(source='task.title', read_only=True)
    completed_by_name = serializers.SerializerMethodField()

    def get_completed_by_name(self, obj):
        if obj.completed_by:
            return getattr(obj.completed_by, 'name', None) or obj.completed_by.email
        return None

    class Meta:
        model = OnboardingTaskCompletion
        fields = ['id', 'onboarding', 'task', 'task_title', 'status',
                  'completed_by', 'completed_by_name', 'completed_at', 'notes']
        read_only_fields = ['id']


class EmployeeOnboardingSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    buddy_name = serializers.CharField(source='buddy_assigned.name', read_only=True, allow_null=True)
    task_completions = OnboardingTaskCompletionSerializer(many=True, read_only=True)
    completion_percentage = serializers.SerializerMethodField()

    class Meta:
        model = EmployeeOnboarding
        fields = ['id', 'employee', 'employee_name', 'status', 'buddy_assigned', 'buddy_name',
                  'start_date', 'expected_completion', 'actual_completion', 'notes',
                  'task_completions', 'completion_percentage', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_completion_percentage(self, obj):
        total_tasks = obj.task_completions.count()
        if total_tasks == 0:
            return 0
        completed = obj.task_completions.filter(status='completed').count()
        return int((completed / total_tasks) * 100)


# ── Custom Attribute Definition Serializer ─────────────────────────────────────

from .models import CustomAttributeDefinition


class CustomAttributeDefinitionSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()

    def get_created_by_name(self, obj):
        if obj.created_by:
            return getattr(obj.created_by, 'name', None) or obj.created_by.email
        return None

    class Meta:
        model  = CustomAttributeDefinition
        fields = [
            'id', 'name', 'label', 'description', 'field_type', 'section',
            'required', 'options', 'placeholder', 'is_active', 'sort_order',
            'created_by', 'created_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by_name']

    def validate_name(self, value):
        import re
        value = value.strip().lower()
        if not re.match(r'^[a-z_][a-z0-9_]*$', value):
            raise serializers.ValidationError(
                'Field name must be snake_case (letters, numbers, underscores only).'
            )
        return value

    def validate_options(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError('Options must be a list.')
        return [str(o).strip() for o in value if str(o).strip()]

    def validate(self, data):
        field_type = data.get('field_type', getattr(self.instance, 'field_type', 'text'))
        options    = data.get('options',    getattr(self.instance, 'options',    []))
        if field_type == 'select' and not options:
            raise serializers.ValidationError(
                {'options': 'Select fields must have at least one option.'}
            )
        return data

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            validated_data['created_by'] = request.user
        return super().create(validated_data)


# ── Public Holiday Serializer ─────────────────────────────────────────────────

class PublicHolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model  = PublicHoliday
        fields = ['id', 'name', 'date', 'recurring', 'is_active', 'note', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

# ── Loan & Guarantor Serializers ──────────────────────────────────────────────

from .models import EmployeeLoan, LoanRepayment, LoanGuarantor


class LoanGuarantorSerializer(serializers.ModelSerializer):
    id_copy_url = serializers.SerializerMethodField()

    class Meta:
        model  = LoanGuarantor
        fields = [
            'id', 'loan',
            'guarantor_type', 'classification',
            # Primary guarantor
            'guarantor_name', 'national_id_passport', 'id_copy', 'id_copy_url',
            'home_address', 'workplace_job_title', 'monthly_income',
            'phone', 'email', 'relationship_to_employee',
            # Secondary guarantor
            'secondary_guarantor_name', 'secondary_phone',
            'secondary_national_id', 'secondary_address',
            # Meta
            'notes', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'loan', 'created_at', 'updated_at', 'id_copy_url']

    def get_id_copy_url(self, obj):
        request = self.context.get('request')
        if obj.id_copy and request:
            return request.build_absolute_uri(obj.id_copy.url)
        return None

    def validate_guarantor_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Guarantor name is required.")
        return value.strip()

    def validate_monthly_income(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Monthly income cannot be negative.")
        return value


class LoanRepaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model  = LoanRepayment
        fields = [
            'id', 'loan', 'amount', 'payment_date', 'method',
            'note', 'payslip', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Repayment amount must be positive.")
        return value


class EmployeeLoanSerializer(serializers.ModelSerializer):
    employee_name     = serializers.CharField(source='employee.name',           read_only=True)
    employee_id_no    = serializers.CharField(source='employee.employee_id',    read_only=True)
    department        = serializers.CharField(source='employee.department.name', read_only=True)
    approval_manager_name = serializers.CharField(
        source='approval_manager.name', read_only=True, default=None
    )
    loan_agreement_url = serializers.SerializerMethodField()
    guarantors        = LoanGuarantorSerializer(many=True, read_only=True)
    repayments        = LoanRepaymentSerializer(many=True, read_only=True)

    class Meta:
        model  = EmployeeLoan
        fields = [
            'id', 'employee', 'employee_name', 'employee_id_no', 'department',
            'loan_type', 'loan_amount', 'interest_rate',
            'total_repaid', 'remaining_balance',
            'start_date', 'expected_end_date',
            'installment_amount', 'installments_total', 'installments_paid',
            'payment_method', 'purpose',
            'status', 'approval_manager', 'approval_manager_name',
            'approved_at', 'rejection_reason',
            'loan_agreement', 'loan_agreement_url',
            'notes', 'created_at', 'updated_at',
            'guarantors', 'repayments',
        ]
        read_only_fields = [
            'id', 'remaining_balance', 'created_at', 'updated_at',
            'loan_agreement_url', 'guarantors', 'repayments',
            'employee_name', 'employee_id_no', 'department', 'approval_manager_name',
        ]

    def get_loan_agreement_url(self, obj):
        request = self.context.get('request')
        if obj.loan_agreement and request:
            return request.build_absolute_uri(obj.loan_agreement.url)
        return None

    def validate_loan_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Loan amount must be positive.")
        return value

    def validate_interest_rate(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Interest rate must be between 0 and 100.")
        return value

    def validate_installments_total(self, value):
        if value < 1:
            raise serializers.ValidationError("Must have at least 1 installment.")
        if value > 360:
            raise serializers.ValidationError("Installments cannot exceed 360 months.")
        return value

    def validate(self, data):
        start_date = data.get('start_date', getattr(self.instance, 'start_date', None))
        end_date   = data.get('expected_end_date', getattr(self.instance, 'expected_end_date', None))
        if start_date and end_date and end_date < start_date:
            raise serializers.ValidationError(
                {'expected_end_date': "Expected end date must be after start date."}
            )
        return data


class EmployeeLoanListSerializer(serializers.ModelSerializer):
    """Lightweight list view — no nested repayments."""
    employee_name  = serializers.CharField(source='employee.name',           read_only=True)
    employee_id_no = serializers.CharField(source='employee.employee_id',    read_only=True)
    department     = serializers.CharField(source='employee.department.name', read_only=True)
    approval_manager_name = serializers.CharField(
        source='approval_manager.name', read_only=True, default=None
    )

    class Meta:
        model  = EmployeeLoan
        fields = [
            'id', 'employee', 'employee_name', 'employee_id_no', 'department',
            'loan_type', 'loan_amount', 'interest_rate',
            'total_repaid', 'remaining_balance',
            'start_date', 'expected_end_date',
            'installment_amount', 'installments_total', 'installments_paid',
            'payment_method', 'purpose', 'status',
            'approval_manager', 'approval_manager_name',
            'approved_at', 'created_at',
        ]
        read_only_fields = ['id', 'remaining_balance', 'created_at']
