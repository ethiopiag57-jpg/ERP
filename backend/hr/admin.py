"""HR admin registrations."""
from django.contrib import admin
from .models import (
    Department, Position, Employee, EmployeeDocument,
    FingerprintDevice, AttendanceRecord, Shift, ShiftAssignment,
    LeaveType, LeaveRequest,
)


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display  = ['name', 'manager', 'head_count']
    search_fields = ['name']


@admin.register(Position)
class PositionAdmin(admin.ModelAdmin):
    list_display  = ['title', 'department', 'level']
    list_filter   = ['department', 'level']


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display   = ['employee_id', 'name', 'department', 'position', 'status', 'hire_date']
    list_filter    = ['department', 'status', 'gender']
    search_fields  = ['name', 'employee_id', 'email']
    raw_id_fields  = ['user']


@admin.register(EmployeeDocument)
class EmployeeDocumentAdmin(admin.ModelAdmin):
    list_display = ['employee', 'doc_type', 'name', 'uploaded_at']
    list_filter  = ['doc_type']


@admin.register(FingerprintDevice)
class FingerprintDeviceAdmin(admin.ModelAdmin):
    list_display = ['name', 'device_id', 'ip_address', 'port', 'status', 'last_sync']
    list_filter  = ['status']


@admin.register(AttendanceRecord)
class AttendanceAdmin(admin.ModelAdmin):
    list_display  = ['employee', 'date', 'check_in', 'check_out', 'working_hours', 'status', 'source']
    list_filter   = ['status', 'source', 'date']
    search_fields = ['employee__name']
    date_hierarchy = 'date'


@admin.register(Shift)
class ShiftAdmin(admin.ModelAdmin):
    list_display  = ['name', 'shift_type', 'start_time', 'end_time', 'break_minutes', 'is_active']
    list_filter   = ['shift_type', 'is_active']
    filter_horizontal = ['departments']


@admin.register(ShiftAssignment)
class ShiftAssignmentAdmin(admin.ModelAdmin):
    list_display  = ['employee', 'shift', 'date', 'status']
    list_filter   = ['status', 'shift']
    date_hierarchy = 'date'


@admin.register(LeaveType)
class LeaveTypeAdmin(admin.ModelAdmin):
    list_display = ['name', 'days_allowed', 'paid']


@admin.register(LeaveRequest)
class LeaveRequestAdmin(admin.ModelAdmin):
    list_display  = ['employee', 'leave_type', 'start_date', 'end_date', 'days', 'status']
    list_filter   = ['status', 'leave_type']
    search_fields = ['employee__name']
    raw_id_fields = ['reviewed_by']

from .models import EmployeeLoan, LoanRepayment, LoanGuarantor


class LoanRepaymentInline(admin.TabularInline):
    model  = LoanRepayment
    extra  = 0
    fields = ['payment_date', 'amount', 'method', 'note']


class LoanGuarantorInline(admin.StackedInline):
    model  = LoanGuarantor
    extra  = 0
    fields = [
        'guarantor_name', 'national_id_passport', 'phone', 'email',
        'home_address', 'workplace_job_title', 'monthly_income',
        'relationship_to_employee',
        'secondary_guarantor_name', 'secondary_phone',
    ]


@admin.register(EmployeeLoan)
class EmployeeLoanAdmin(admin.ModelAdmin):
    list_display   = [
        'employee', 'loan_type', 'loan_amount', 'interest_rate',
        'total_repaid', 'remaining_balance', 'status', 'start_date',
    ]
    list_filter    = ['status', 'payment_method']
    search_fields  = ['employee__name', 'employee__employee_id', 'loan_type']
    raw_id_fields  = ['employee', 'approval_manager']
    readonly_fields = ['remaining_balance', 'created_at', 'updated_at']
    inlines        = [LoanGuarantorInline, LoanRepaymentInline]


@admin.register(LoanRepayment)
class LoanRepaymentAdmin(admin.ModelAdmin):
    list_display  = ['loan', 'amount', 'payment_date', 'method']
    list_filter   = ['method', 'payment_date']
    raw_id_fields = ['loan', 'payslip']


@admin.register(LoanGuarantor)
class LoanGuarantorAdmin(admin.ModelAdmin):
    list_display  = ['guarantor_name', 'loan', 'phone', 'workplace_job_title', 'monthly_income']
    search_fields = ['guarantor_name', 'national_id_passport']
    raw_id_fields = ['loan']
