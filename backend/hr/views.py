"""
HR Views — full CRUD for all HR module resources.
All endpoints require IsHRStaff (admin, manager, hr_officer).
"""
import logging
from django.utils import timezone
from django.db import models
from django.db.models import Sum, Q
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.exceptions import ValidationError

# Import Telegram integration
from .telegram_integration import (
    notify_shift_assignment,
    notify_leave_approved,
    notify_leave_rejected,
    notify_payslip_generated,
)

logger = logging.getLogger(__name__)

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
from .serializers import (
    DepartmentSerializer, PositionSerializer,
    EmployeeSerializer, EmployeeListSerializer, EmployeeDocumentSerializer,
    FingerprintDeviceSerializer, AttendanceRecordSerializer,
    ShiftSerializer, ShiftAssignmentSerializer,
    LeaveTypeSerializer, LeaveRequestSerializer, LeaveBalanceSerializer,
    TrainingProgramSerializer, EmployeeTrainingSerializer,
    PerformanceReviewSerializer, OnboardingTaskSerializer,
    EmployeeOnboardingSerializer, OnboardingTaskCompletionSerializer,
    HRConfigurationSerializer, PublicHolidaySerializer,
)
from .permissions import IsHRStaff

# ── Extra imports for export/import ───────────────────────────────────────────
import io, csv
from datetime import date as _date
from django.http import HttpResponse
import calendar as _calendar


def _try_pandas():
    try:
        import pandas as pd
        from openpyxl import load_workbook  # noqa – just check it's installed
        return pd
    except (ImportError, Exception):
        return None


# ── Payroll: scheduled-days helper ───────────────────────────────────────────
def _scheduled_days_for_month(employee, month: str, config) -> int:
    """
    Return the number of *scheduled* working days in the given month for
    an employee, based on:

    1. If the employee has ShiftAssignments in that month, count only the
       days whose weekday appears in the assigned shift's days_of_week.
    2. If no shift assignment exists, fall back to the most recent active
       Shift linked to the employee's department, and count days in the
       month matching that shift's days_of_week.
    3. If still nothing, derive a weekday set from config.standard_work_days
       (e.g. 5 → Mon–Fri [1..5], 6 → Mon–Sat [1..6]) and count those.

    Days are Mon=1 … Sun=7  (ISO weekday, matching Shift.days_of_week JSON).
    Public holidays are NOT subtracted — they are handled as attendance records.
    """
    year_int, mon_int = map(int, month.split('-'))
    _, days_in_month = _calendar.monthrange(year_int, mon_int)

    # 1 — shift assignments for this employee in this month
    assignments = ShiftAssignment.objects.filter(
        employee=employee,
        date__year=year_int,
        date__month=mon_int,
    ).select_related('shift')

    if assignments.exists():
        assigned_dates = set()
        for sa in assignments:
            dow = sa.shift.days_of_week or []
            if not dow or sa.date.isoweekday() in dow:
                assigned_dates.add(sa.date)
        return max(1, len(assigned_dates))

    # 2 — department's default shift
    dept_shift = None
    if employee.department_id:
        dept_shift = Shift.objects.filter(
            departments=employee.department,
            is_active=True,
        ).first()

    if dept_shift and dept_shift.days_of_week:
        working_weekdays = set(dept_shift.days_of_week)
        count = sum(
            1 for d in range(1, days_in_month + 1)
            if _date(year_int, mon_int, d).isoweekday() in working_weekdays
        )
        return max(1, count)

    # 3 — config fallback: standard_work_days per week → Mon-only weekdays
    std_days_per_week = getattr(config, 'standard_work_days', None) or 5
    try:
        std_days_per_week = max(1, min(7, int(std_days_per_week)))
    except (TypeError, ValueError):
        std_days_per_week = 5
    working_weekdays = set(range(1, std_days_per_week + 1))  # e.g. {1,2,3,4,5}
    count = sum(
        1 for d in range(1, days_in_month + 1)
        if _date(year_int, mon_int, d).isoweekday() in working_weekdays
    )
    return max(1, count)


# ── HR Dashboard ──────────────────────────────────────────────────────────────
class HRDashboardView(APIView):
    permission_classes = [IsHRStaff]

    def get(self, request):
        today = timezone.now().date()
        today_att = AttendanceRecord.objects.filter(date=today)
        devices   = FingerprintDevice.objects.all()
        last_sync = devices.filter(last_sync__isnull=False).order_by('-last_sync').first()

        return Response({
            'total_employees': Employee.objects.filter(status='active').count(),
            'present_today':   today_att.filter(status='present').count(),
            'absent_today':    today_att.filter(status='absent').count(),
            'late_today':      today_att.filter(status='late').count(),
            'on_leave':        today_att.filter(status='on_leave').count(),
            'overtime_today':  float(today_att.aggregate(t=Sum('overtime'))['t'] or 0),
            'device_online':   devices.filter(status='online').count(),
            'device_offline':  devices.filter(status='offline').count(),
            'last_sync_time':  last_sync.last_sync if last_sync else None,
            'pending_leaves':  LeaveRequest.objects.filter(status='pending').count(),
        })


# ── HR Configuration ──────────────────────────────────────────────────────────
class HRConfigurationView(APIView):
    """
    GET /api/v1/hr/configuration/ — retrieve singleton HR config
    POST/PUT /api/v1/hr/configuration/ — save singleton HR config
    """
    permission_classes = []  # Allow unauthenticated GET for defaults, POST/PUT require auth

    def get(self, request):
        try:
            config = HRConfiguration.objects.get()
        except HRConfiguration.DoesNotExist:
            # Create default config if it doesn't exist
            config = HRConfiguration.objects.create()
        serializer = HRConfigurationSerializer(config)
        return Response(serializer.data)

    def post(self, request):
        # Require authentication for POST
        if not request.user or not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        if not (hasattr(request.user, 'role') and request.user.role in ('admin', 'manager', 'hr_manager', 'hr_officer')):
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            config = HRConfiguration.objects.get()
        except HRConfiguration.DoesNotExist:
            config = HRConfiguration.objects.create()
        
        serializer = HRConfigurationSerializer(
            config, 
            data=request.data, 
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request):
        # Require authentication for PUT
        if not request.user or not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        if not (hasattr(request.user, 'role') and request.user.role in ('admin', 'manager', 'hr_manager', 'hr_officer')):
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            config = HRConfiguration.objects.get()
        except HRConfiguration.DoesNotExist:
            config = HRConfiguration.objects.create()
        
        serializer = HRConfigurationSerializer(
            config, 
            data=request.data, 
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)



# ── Departments ───────────────────────────────────────────────────────────────
class DepartmentListCreateView(generics.ListCreateAPIView):
    queryset           = Department.objects.all()
    serializer_class   = DepartmentSerializer
    permission_classes = [IsHRStaff]


class DepartmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Department.objects.all()
    serializer_class   = DepartmentSerializer
    permission_classes = [IsHRStaff]


# ── Positions ─────────────────────────────────────────────────────────────────
class PositionListCreateView(generics.ListCreateAPIView):
    serializer_class   = PositionSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = Position.objects.select_related('department').all()
        dept = self.request.query_params.get('department')
        if dept:
            qs = qs.filter(department_id=dept)
        return qs


class PositionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Position.objects.select_related('department').all()
    serializer_class   = PositionSerializer
    permission_classes = [IsHRStaff]


# ── Employees ─────────────────────────────────────────────────────────────────
class EmployeeListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return EmployeeListSerializer
        return EmployeeSerializer

    def get_queryset(self):
        qs = Employee.objects.select_related('department', 'position').prefetch_related('documents').all()
        dept   = self.request.query_params.get('department')
        status = self.request.query_params.get('status')
        search = self.request.query_params.get('search')
        if dept:   qs = qs.filter(department_id=dept)
        if status: qs = qs.filter(status=status)
        if search: qs = qs.filter(Q(name__icontains=search) | Q(employee_id__icontains=search) | Q(email__icontains=search))
        return qs
    
    def perform_create(self, serializer):
        """
        When creating an employee, automatically assign the default shifts
        (Mon–Fri weekday shift + Saturday shift) for the next N days
        based on HRConfiguration.default_weekday_shift /
        HRConfiguration.default_saturday_shift.
        """
        from datetime import date, timedelta

        employee = serializer.save()

        # Load HR config
        try:
            cfg = HRConfiguration.objects.get()
        except HRConfiguration.DoesNotExist:
            cfg = None

        weekday_shift  = getattr(cfg, 'default_weekday_shift',  None) if cfg else None
        saturday_shift = getattr(cfg, 'default_saturday_shift', None) if cfg else None
        days_ahead     = getattr(cfg, 'default_shift_days_ahead', 365) if cfg else 365

        if not weekday_shift and not saturday_shift:
            # No default shifts configured — try to find them by name as fallback
            try:
                weekday_shift  = Shift.objects.get(name='Standard Work Shift', is_active=True)
            except Shift.DoesNotExist:
                weekday_shift = None
            try:
                saturday_shift = Shift.objects.get(name='Saturday Shift', is_active=True)
            except Shift.DoesNotExist:
                saturday_shift = None

        if not weekday_shift and not saturday_shift:
            # Still nothing — skip silently
            return

        today = date.today()
        assignments_to_create = []

        for delta in range(days_ahead):
            d   = today + timedelta(days=delta)
            dow = d.weekday()          # 0=Mon … 6=Sun (Python)
            our_dow = (dow + 1) % 7    # 0=Sun, 1=Mon … 6=Sat

            if our_dow in [1, 2, 3, 4, 5] and weekday_shift:
                target_shift = weekday_shift
            elif our_dow == 6 and saturday_shift:
                target_shift = saturday_shift
            else:
                continue   # Sunday or no shift → skip

            # Skip if assignment already exists for this employee/date
            if ShiftAssignment.objects.filter(employee=employee, date=d).exists():
                continue

            assignments_to_create.append(
                ShiftAssignment(
                    employee = employee,
                    shift    = target_shift,
                    date     = d,
                    status   = 'scheduled',
                    note     = 'Auto-assigned on employee creation',
                )
            )

        if assignments_to_create:
            ShiftAssignment.objects.bulk_create(assignments_to_create, ignore_conflicts=True)


class EmployeeDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Employee.objects.select_related('department', 'position').prefetch_related('documents')
    serializer_class   = EmployeeSerializer
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


class EmployeeToggleStatusView(APIView):
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            employee = Employee.objects.get(pk=pk)
        except Employee.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        employee.status = 'inactive' if employee.status == 'active' else 'active'
        employee.save()
        return Response(EmployeeSerializer(employee, context={'request': request}).data)


# ── Employee Documents ────────────────────────────────────────────────────────
class EmployeeDocumentListCreateView(generics.ListCreateAPIView):
    serializer_class   = EmployeeDocumentSerializer
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return EmployeeDocument.objects.filter(employee_id=self.kwargs['employee_pk'])

    def perform_create(self, serializer):
        serializer.save(employee_id=self.kwargs['employee_pk'])


class EmployeeDocumentDetailView(generics.RetrieveDestroyAPIView):
    queryset           = EmployeeDocument.objects.all()
    serializer_class   = EmployeeDocumentSerializer
    permission_classes = [IsHRStaff]


# ── Fingerprint Devices ───────────────────────────────────────────────────────
class DeviceListCreateView(generics.ListCreateAPIView):
    queryset           = FingerprintDevice.objects.all()
    serializer_class   = FingerprintDeviceSerializer
    permission_classes = [IsHRStaff]


class DeviceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = FingerprintDevice.objects.all()
    serializer_class   = FingerprintDeviceSerializer
    permission_classes = [IsHRStaff]

    def perform_update(self, serializer):
        prev_status = self.get_object().status
        device = serializer.save()
        # Notify when device goes offline
        if device.status == 'offline' and prev_status != 'offline':
            try:
                from hotel_backend.notify import notify_hr_device
                notify_hr_device(
                    device_name=device.name,
                    location=device.location or device.branch or device.ip_address,
                    event='⚠️ Device Offline',
                    detail=f'Device {device.device_id} at {device.ip_address} went offline',
                    urgent=True,
                )
            except Exception:
                pass


class DeviceSyncView(APIView):
    """POST /api/v1/hr/devices/<pk>/sync/ — mark as syncing, update last_sync."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            device = FingerprintDevice.objects.get(pk=pk)
        except FingerprintDevice.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        prev_status  = device.status
        device.status    = 'online'
        device.last_sync = timezone.now()
        device.save()

        # Notify if device was previously offline
        try:
            from hotel_backend.notify import notify_hr_device
            if prev_status == 'offline':
                notify_hr_device(
                    device_name=device.name,
                    location=device.location or device.branch or device.ip_address,
                    event='Device Back Online',
                    detail=f'Synced at {device.last_sync.strftime("%d %b %Y %H:%M")}',
                    urgent=False,
                )
            else:
                notify_hr_device(
                    device_name=device.name,
                    location=device.location or device.branch or device.ip_address,
                    event='Device Synced',
                    detail=f'Synced at {device.last_sync.strftime("%d %b %Y %H:%M")}',
                    urgent=False,
                )
        except Exception:
            pass

        return Response(FingerprintDeviceSerializer(device).data)


# ── Attendance ────────────────────────────────────────────────────────────────
class AttendanceListCreateView(generics.ListCreateAPIView):
    serializer_class   = AttendanceRecordSerializer
    permission_classes = [IsHRStaff]
    pagination_class   = None  # return all records — the frontend filters client-side

    def get_queryset(self):
        qs   = AttendanceRecord.objects.select_related('employee', 'employee__department').all()
        date = self.request.query_params.get('date')
        emp  = self.request.query_params.get('employee')
        dept = self.request.query_params.get('department')
        month= self.request.query_params.get('month')   # YYYY-MM
        if date:  qs = qs.filter(date=date)
        if emp:   qs = qs.filter(employee_id=emp)
        if dept:  qs = qs.filter(employee__department_id=dept)
        if month: qs = qs.filter(date__startswith=month)
        return qs

    def perform_create(self, serializer):
        record = serializer.save()
        _fire_attendance_notification(record)


class AttendanceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = AttendanceRecord.objects.select_related('employee').all()
    serializer_class   = AttendanceRecordSerializer
    permission_classes = [IsHRStaff]

    def perform_update(self, serializer):
        record = serializer.save(edited=True)
        _fire_attendance_notification(record)


def _fire_attendance_notification(record):
    """Fire notification for late / absent / warning attendance events."""
    status_val = record.status
    if status_val not in ('late', 'absent', 'half_day'):
        return
    try:
        from hotel_backend.notify import notify_hr_attendance
        emp  = record.employee
        date = str(record.date)

        if status_val == 'late':
            mins = record.late_minutes or 0
            event  = f'Late Arrival — {mins} min late'
            detail = f'Check-in: {record.check_in}' if record.check_in else ''
        elif status_val == 'absent':
            event  = 'Absent — did not check in'
            detail = record.note or ''
        else:  # half_day
            event  = 'Half Day'
            detail = record.note or ''

        notify_hr_attendance(
            employee_name=emp.name,
            event=event,
            date=date,
            detail=detail,
        )
    except Exception:
        pass


# ── Helper: auto-assign a default shift to ALL active employees ───────────────
def _apply_default_shift_to_all(shift: 'Shift', days_ahead: int = 365):
    """
    Bulk-create ShiftAssignment rows for every active employee for the next
    `days_ahead` days (default 1 full year), on the days_of_week defined in
    the shift.
    Skips only if the EXACT SAME shift is already assigned on that date
    (different shifts on the same day are allowed).
    Uses bulk_create with ignore_conflicts for efficiency.
    """
    from datetime import date, timedelta
    today = date.today()
    employees = Employee.objects.filter(status__in=['active', 'on_leave', 'probation'])

    # Pre-fetch all existing assignments for this specific shift (efficient)
    existing = set(
        ShiftAssignment.objects
        .filter(shift=shift, date__gte=today)
        .values_list('employee_id', 'date')
    )

    to_create = []
    for emp in employees:
        for delta in range(days_ahead):
            d = today + timedelta(days=delta)
            # Convert Python weekday (0=Mon) → our format (0=Sun, 1=Mon…6=Sat)
            our_dow = (d.weekday() + 1) % 7
            if our_dow not in (shift.days_of_week or []):
                continue
            # Skip only if THIS shift is already assigned to THIS employee on this date
            if (emp.id, d) in existing:
                continue
            to_create.append(ShiftAssignment(
                employee=emp,
                shift=shift,
                date=d,
                status='scheduled',
                note=f'Auto-assigned — default shift "{shift.name}"',
            ))

    created_count = 0
    if to_create:
        # ignore_conflicts handles (employee, date, shift) unique_together gracefully
        result = ShiftAssignment.objects.bulk_create(to_create, ignore_conflicts=True)
        created_count = len(to_create)  # approximate (ignore_conflicts doesn't return exact count)
    return created_count


# ── Shifts ────────────────────────────────────────────────────────────────────
class ShiftListCreateView(generics.ListCreateAPIView):
    queryset           = Shift.objects.prefetch_related('departments').all()
    serializer_class   = ShiftSerializer
    permission_classes = [IsHRStaff]
    pagination_class   = None  # always return all shift types

    def perform_create(self, serializer):
        shift = serializer.save()
        # If created as default, auto-assign to all employees immediately
        if shift.is_default:
            cfg = HRConfiguration.objects.first()
            days_ahead = getattr(cfg, 'default_shift_days_ahead', 365) if cfg else 365
            _apply_default_shift_to_all(shift, days_ahead)


class ShiftDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Shift.objects.prefetch_related('departments').all()
    serializer_class   = ShiftSerializer
    permission_classes = [IsHRStaff]

    def perform_update(self, serializer):
        was_default = serializer.instance.is_default
        shift = serializer.save()
        # If is_default was just turned ON, assign to all employees
        if shift.is_default and not was_default:
            cfg = HRConfiguration.objects.first()
            days_ahead = getattr(cfg, 'default_shift_days_ahead', 365) if cfg else 365
            _apply_default_shift_to_all(shift, days_ahead)


# ── Shift Assignments ─────────────────────────────────────────────────────────
class ShiftAssignmentListCreateView(generics.ListCreateAPIView):
    serializer_class   = ShiftAssignmentSerializer
    permission_classes = [IsHRStaff]
    pagination_class   = None  # return all assignments — pagination handled client-side

    def get_queryset(self):
        qs         = ShiftAssignment.objects.select_related('employee', 'employee__department', 'shift').all()
        week_start = self.request.query_params.get('week_start')
        week_end   = self.request.query_params.get('week_end')
        emp        = self.request.query_params.get('employee')
        dept       = self.request.query_params.get('department')
        if week_start: qs = qs.filter(date__gte=week_start)
        if week_end:   qs = qs.filter(date__lte=week_end)
        if emp:        qs = qs.filter(employee_id=emp)
        if dept:       qs = qs.filter(employee__department_id=dept)
        return qs

    def perform_create(self, serializer):
        from rest_framework.exceptions import ValidationError

        employee = serializer.validated_data['employee']
        date_val = serializer.validated_data['date']
        shift    = serializer.validated_data['shift']

        # Check for existing assignment on the same date (only block if same shift)
        existing = ShiftAssignment.objects.filter(
            employee=employee,
            date=date_val,
            shift=shift,
        ).first()

        if existing:
            raise ValidationError({
                'detail': (
                    f'{employee.name} already has "{existing.shift.name}" shift '
                    f'assigned on {date_val}.'
                )
            })

        # Validate shift is active on this day of week
        # EXEMPT shifts (Boss Shift) skip day-of-week validation — they run every day
        if not shift.exempt_from_sign and shift.days_of_week:
            python_dow = date_val.weekday()          # 0=Mon … 6=Sun
            our_dow    = (python_dow + 1) % 7        # 0=Sun, 1=Mon … 6=Sat
            if our_dow not in shift.days_of_week:
                day_names = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
                raise ValidationError({
                    'detail': (
                        f'Shift "{shift.name}" is not active on {day_names[our_dow]}. '
                        f'Active days: {[day_names[d] for d in shift.days_of_week]}'
                    )
                })

        assignment = serializer.save()

        # ── Auto-record attendance for exempt shifts (Boss Shift / No Sign-In) ──
        # When an employee is assigned to an exempt shift, their attendance
        # is automatically recorded as "present" for that date — no sign-in needed.
        if shift.exempt_from_sign:
            try:
                from .utils import auto_record_exempt_attendance
                auto_record_exempt_attendance(employee, shift, date_val)
            except Exception:
                pass  # Attendance record failure does not block shift assignment

        # Send Telegram notification + log in Notification Center
        try:
            from hotel_backend.notify import notify_hr_shift_assigned
            shift = assignment.shift
            notify_hr_shift_assigned(
                employee_name=assignment.employee.name,
                shift_name=shift.name,
                start_time=str(shift.start_time),
                end_time=str(shift.end_time),
                start_date=str(date_val),
                end_date=str(date_val),
            )
        except Exception:
            pass
        # Also send direct employee Telegram (personal chat)
        notify_shift_assignment(
            assignment.employee,
            assignment.shift,
            assignment.date,
            assignment.date,
        )


class ShiftAssignmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = ShiftAssignment.objects.select_related('employee', 'shift').all()
    serializer_class   = ShiftAssignmentSerializer
    permission_classes = [IsHRStaff]


class ShiftSwapView(APIView):
    """POST /api/v1/hr/assignments/swap/  body: {a1: id, a2: id}"""
    permission_classes = [IsHRStaff]

    def post(self, request):
        a1_id = request.data.get('a1')
        a2_id = request.data.get('a2')
        try:
            a1 = ShiftAssignment.objects.get(pk=a1_id)
            a2 = ShiftAssignment.objects.get(pk=a2_id)
        except ShiftAssignment.DoesNotExist:
            return Response({'detail': 'Assignment not found.'}, status=status.HTTP_404_NOT_FOUND)

        a1_shift, a2_shift = a1.shift, a2.shift
        a1.shift, a1.status, a1.swapped_with = a2_shift, 'swapped', a2.employee
        a2.shift, a2.status, a2.swapped_with = a1_shift, 'swapped', a1.employee
        a1.save(); a2.save()

        return Response({
            'a1': ShiftAssignmentSerializer(a1).data,
            'a2': ShiftAssignmentSerializer(a2).data,
        })


# ── Leave Types ───────────────────────────────────────────────────────────────
class LeaveTypeListCreateView(generics.ListCreateAPIView):
    queryset           = LeaveType.objects.all()
    serializer_class   = LeaveTypeSerializer
    permission_classes = [IsHRStaff]


class LeaveTypeDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = LeaveType.objects.all()
    serializer_class   = LeaveTypeSerializer
    permission_classes = [IsHRStaff]


# ── Leave Requests ────────────────────────────────────────────────────────────

def _validate_leave_request(employee, leave_type, start_date, end_date, days, existing_id=None):
    """
    Shared leave request validation.
    Returns a list of error strings (empty = valid).
    Checks:
      1. End date not before start date
      2. Not a past date (warning only for HR, block for staff)
      3. Sufficient leave balance
      4. No overlapping approved/pending requests
      5. Minimum notice period (from HRConfiguration)
    """
    import datetime
    errors = []
    today = datetime.date.today()

    # 1. Date range
    if end_date < start_date:
        errors.append('End date cannot be before start date.')

    # 2. Past date block (only for non-HR submissions — HR can back-date)
    # Skipped here — HR is allowed to back-date.

    # 3. Balance check
    year = start_date.year
    try:
        bal = LeaveBalance.objects.get(employee=employee, leave_type=leave_type, year=year)
        # Include pending requests in the "used" count to prevent double-booking
        pending_days = (
            LeaveRequest.objects
            .filter(employee=employee, leave_type=leave_type, status__in=['pending','approved'],
                    start_date__year=year)
            .exclude(id=existing_id)
            .aggregate(t=Sum('days'))['t'] or 0
        )
        effective_used = float(bal.used_days) + pending_days
        effective_remaining = float(bal.allocated_days) - effective_used
        if days > effective_remaining:
            errors.append(
                f'Insufficient balance. Requesting {days}d but only {effective_remaining:.0f}d remaining '
                f'({float(bal.allocated_days):.0f}d allocated, {effective_used:.0f}d used/pending).'
            )
    except LeaveBalance.DoesNotExist:
        # No balance record — warn but don't block (HR can still create)
        pass

    # 4. Overlapping request check
    overlap_qs = LeaveRequest.objects.filter(
        employee=employee,
        status__in=['pending', 'approved'],
        start_date__lte=end_date,
        end_date__gte=start_date,
    )
    if existing_id:
        overlap_qs = overlap_qs.exclude(id=existing_id)
    if overlap_qs.exists():
        ov = overlap_qs.first()
        errors.append(
            f'Overlaps with an existing {ov.status} "{ov.leave_type.name}" request '
            f'({ov.start_date} → {ov.end_date}).'
        )

    # 5. Minimum notice period
    try:
        cfg = HRConfiguration.objects.get()
        min_notice = getattr(cfg, 'min_leave_notice_days', 3)
        if min_notice and min_notice > 0:
            notice_required = today + datetime.timedelta(days=min_notice)
            if start_date < notice_required and start_date >= today:
                errors.append(
                    f'Leave must be requested at least {min_notice} day(s) in advance. '
                    f'Earliest start date: {notice_required}.'
                )
    except HRConfiguration.DoesNotExist:
        pass

    return errors


class LeaveRequestListCreateView(generics.ListCreateAPIView):
    serializer_class   = LeaveRequestSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs     = LeaveRequest.objects.select_related('employee', 'leave_type', 'reviewed_by').all()
        status = self.request.query_params.get('status')
        emp    = self.request.query_params.get('employee')
        dept   = self.request.query_params.get('department')
        if status: qs = qs.filter(status=status)
        if emp:    qs = qs.filter(employee_id=emp)
        if dept:   qs = qs.filter(employee__department_id=dept)
        return qs

    def perform_create(self, serializer):
        employee   = serializer.validated_data['employee']
        leave_type = serializer.validated_data['leave_type']
        start_date = serializer.validated_data['start_date']
        end_date   = serializer.validated_data['end_date']
        days       = serializer.validated_data['days']

        errors = _validate_leave_request(employee, leave_type, start_date, end_date, days)
        if errors:
            raise ValidationError({'detail': ' | '.join(errors)})

        serializer.save()


class LeaveRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = LeaveRequest.objects.select_related('employee', 'leave_type').all()
    serializer_class   = LeaveRequestSerializer
    permission_classes = [IsHRStaff]


class LeaveReviewView(APIView):
    """POST /api/v1/hr/leaves/<pk>/review/  body: {status, review_note}"""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            leave = LeaveRequest.objects.get(pk=pk)
        except LeaveRequest.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('status')
        if new_status not in ('approved', 'rejected'):
            return Response({'detail': 'status must be "approved" or "rejected".'}, status=status.HTTP_400_BAD_REQUEST)

        previous_status = leave.status
        leave.status      = new_status
        leave.review_note = request.data.get('review_note', '')
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()
        leave.save()

        # ── Leave balance deduction / restoration ─────────────────────────────
        year = leave.start_date.year
        balance = LeaveBalance.get_or_create_for(leave.employee, leave.leave_type, year)
        if new_status == 'approved' and previous_status != 'approved':
            balance.deduct(leave.days)
        elif new_status == 'rejected' and previous_status == 'approved':
            balance.restore(leave.days)

        # ── Attendance integration ─────────────────────────────────────────────
        # When approved: create/update attendance records as 'on_leave' for each day
        # When rejected (was previously approved): delete those on_leave records
        import datetime as _dt
        if new_status == 'approved' and previous_status != 'approved':
            # Create attendance records for every day of the leave period
            cursor = leave.start_date
            created_att = 0
            while cursor <= leave.end_date:
                att, att_created = AttendanceRecord.objects.get_or_create(
                    employee=leave.employee,
                    date=cursor,
                    defaults=dict(
                        check_in=None,
                        check_out=None,
                        working_hours=0,
                        late_minutes=0,
                        early_departure_minutes=0,
                        overtime=0,
                        status='on_leave',
                        source='manual',
                        note=f'Leave: {leave.leave_type.name} (approved)',
                        edited=False,
                    ),
                )
                if not att_created and att.status not in ('on_leave',):
                    # Only overwrite if not already a real attendance record
                    # (fingerprint/present records take priority over leave)
                    if att.source == 'manual' and att.status in ('absent',):
                        att.status = 'on_leave'
                        att.note   = f'Leave: {leave.leave_type.name} (approved)'
                        att.save(update_fields=['status', 'note'])
                elif att_created:
                    created_att += 1
                cursor += _dt.timedelta(days=1)

        elif new_status == 'rejected' and previous_status == 'approved':
            # Remove on_leave attendance records that were auto-created for this leave
            AttendanceRecord.objects.filter(
                employee=leave.employee,
                date__gte=leave.start_date,
                date__lte=leave.end_date,
                status='on_leave',
                source='manual',
                note__contains=leave.leave_type.name,
            ).delete()

        # Send Telegram notification + log in Notification Center
        if new_status == 'approved':
            notify_leave_approved(leave.employee, leave)
            try:
                from hotel_backend.notify import notify_hr_leave_approved
                notify_hr_leave_approved(
                    employee_name=leave.employee.name,
                    leave_type=leave.leave_type.name,
                    start_date=str(leave.start_date),
                    end_date=str(leave.end_date),
                    days=leave.days,
                )
            except Exception:
                pass
            # Update employee status if approved and currently active
            today = timezone.now().date()
            if leave.start_date <= today <= leave.end_date:
                leave.employee.status = 'on_leave'
                leave.employee.save()
        elif new_status == 'rejected':
            notify_leave_rejected(leave.employee, leave, leave.review_note)
            try:
                from hotel_backend.notify import notify_hr_leave_rejected
                notify_hr_leave_rejected(
                    employee_name=leave.employee.name,
                    leave_type=leave.leave_type.name,
                    start_date=str(leave.start_date),
                    end_date=str(leave.end_date),
                    reason=leave.review_note or '',
                )
            except Exception:
                pass
            # If employee was set to on_leave because of this leave, revert
            today = timezone.now().date()
            if leave.start_date <= today <= leave.end_date:
                if leave.employee.status == 'on_leave':
                    leave.employee.status = 'active'
                    leave.employee.save()

        return Response(LeaveRequestSerializer(leave).data)


# ── Leave Balances ────────────────────────────────────────────────────────────
class LeaveBalanceListView(generics.ListCreateAPIView):
    """
    GET  /api/v1/hr/leave-balances/         — list all balances (filter by employee/year)
    POST /api/v1/hr/leave-balances/         — manually initialise/override a balance
    """
    serializer_class   = LeaveBalanceSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = LeaveBalance.objects.select_related('employee', 'leave_type', 'employee__department').all()
        emp  = self.request.query_params.get('employee')
        year = self.request.query_params.get('year')
        lt   = self.request.query_params.get('leave_type')
        if emp:  qs = qs.filter(employee_id=emp)
        if year: qs = qs.filter(year=year)
        if lt:   qs = qs.filter(leave_type_id=lt)
        return qs


class LeaveBalanceDetailView(generics.RetrieveUpdateAPIView):
    """PATCH /api/v1/hr/leave-balances/<pk>/  — HR can manually adjust allocated/carry-over days."""
    queryset           = LeaveBalance.objects.select_related('employee', 'leave_type').all()
    serializer_class   = LeaveBalanceSerializer
    permission_classes = [IsHRStaff]


class LeaveBalanceInitView(APIView):
    """
    POST /api/v1/hr/leave-balances/init/
    Body: { year: int }
    Creates a LeaveBalance row for every active employee × every leave type
    for the given year (idempotent — skips rows that already exist).
    Annual leave uses the accrual formula from HRConfiguration:
      allocated = base_days + floor(years_of_service / accrual_years) * accrual_days
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        import datetime, math
        year = int(request.data.get('year', datetime.date.today().year))
        employees   = Employee.objects.filter(status__in=['active', 'on_leave'])
        leave_types = LeaveType.objects.all()

        # Load HR config for accrual formula
        config = HRConfiguration.objects.first()
        base_days     = config.annual_leave_base_days    if config else 16
        accrual_days  = config.annual_leave_accrual_days if config else 1
        accrual_years = config.annual_leave_accrual_years if config else 2

        # Identify annual leave type (case-insensitive match)
        annual_lt = next(
            (lt for lt in leave_types if 'annual' in lt.name.lower()), None
        )

        created = 0
        for emp in employees:
            # Calculate years of service as of the start of the leave year
            years_of_service = 0
            if emp.hire_date:
                ref = datetime.date(year, 1, 1)
                delta = ref - emp.hire_date
                years_of_service = max(0, delta.days // 365)

            for lt in leave_types:
                # Use accrual formula for annual leave, standard days for others
                if annual_lt and lt.id == annual_lt.id:
                    accrual_bonus = (years_of_service // accrual_years) * accrual_days
                    allocated = base_days + accrual_bonus
                else:
                    allocated = lt.days_allowed

                _, was_created = LeaveBalance.objects.get_or_create(
                    employee=emp, leave_type=lt, year=year,
                    defaults={
                        'allocated_days': allocated,
                        'used_days':      0,
                        'carry_over':     0,
                    },
                )
                if was_created:
                    created += 1
        return Response({'created': created, 'year': year})



# ── Reports ───────────────────────────────────────────────────────────────────
class LeaveAccrualRecalcView(APIView):
    """
    POST /api/v1/hr/leave-balances/recalculate-accrual/
    Body: { year: int }
    Recalculates ALL leave type allocated_days for all employees:
      - Annual leave: base_days + floor(years_of_service / accrual_years) * accrual_days
      - All other types: exactly leave_type.days_allowed (no accrual, no pro-rating)
    Updates existing LeaveBalance rows in place.
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        import datetime
        year = int(request.data.get('year', datetime.date.today().year))

        config = HRConfiguration.objects.first()
        base_days     = config.annual_leave_base_days     if config else 16
        accrual_days  = config.annual_leave_accrual_days  if config else 1
        accrual_years = config.annual_leave_accrual_years if config else 2

        leave_types = LeaveType.objects.all()
        annual_lt = next(
            (lt for lt in leave_types if 'annual' in lt.name.lower()), None
        )

        employees = Employee.objects.filter(status__in=['active', 'on_leave'])
        updated = 0
        results = []

        for emp in employees:
            years_of_service = 0
            if emp.hire_date:
                ref = datetime.date(year, 1, 1)
                years_of_service = max(0, (ref - emp.hire_date).days // 365)

            emp_result = {
                'employee':         emp.name,
                'employee_id':      emp.employee_id,
                'years_of_service': years_of_service,
                'allocations':      {},
            }

            for lt in leave_types:
                # Annual leave → seniority accrual from HR config
                if annual_lt and lt.id == annual_lt.id:
                    accrual_bonus = (years_of_service // accrual_years) * accrual_days
                    allocated = base_days + accrual_bonus
                else:
                    # All other leave types → exact days_allowed, no accrual
                    allocated = lt.days_allowed

                lb, created = LeaveBalance.objects.get_or_create(
                    employee=emp, leave_type=lt, year=year,
                    defaults={'allocated_days': allocated, 'used_days': 0, 'carry_over': 0},
                )
                if not created and lb.allocated_days != allocated:
                    lb.allocated_days = allocated
                    lb.save(update_fields=['allocated_days'])

                emp_result['allocations'][lt.name] = allocated

            updated += 1
            results.append(emp_result)

        return Response({
            'year':    year,
            'updated': updated,
            'formula': f'Annual: {base_days} base + {accrual_days} day per {accrual_years} yrs | Others: exact days_allowed',
            'config': {
                'annual_leave_base_days':    base_days,
                'annual_leave_accrual_days': accrual_days,
                'annual_leave_accrual_years':accrual_years,
            },
            'results': results,
        })


class LeaveBalanceSyncView(APIView):
    """
    POST /api/v1/hr/leave-balances/sync/
    Body: { year: int (optional) }

    Recalculates used_days for every LeaveBalance record by summing
    approved leave requests. Fixes any mismatch caused by bulk-import /
    seeded data that bypassed the normal review flow.

    Returns:
        { fixed: int, skipped: int, checked: int, year: int|null }
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        from django.db.models import Sum as _Sum

        year = request.data.get('year')
        if year:
            try:
                year = int(year)
            except (ValueError, TypeError):
                return Response({'detail': 'year must be an integer.'}, status=status.HTTP_400_BAD_REQUEST)

        qs = LeaveBalance.objects.select_related('employee', 'leave_type').all()
        if year:
            qs = qs.filter(year=year)

        fixed   = 0
        skipped = 0

        for bal in qs:
            actual_used = (
                LeaveRequest.objects
                .filter(
                    employee    = bal.employee,
                    leave_type  = bal.leave_type,
                    status      = 'approved',
                    start_date__year = bal.year,
                )
                .aggregate(total=_Sum('days'))['total'] or 0
            )

            if float(bal.used_days) != float(actual_used):
                bal.used_days = actual_used
                bal.save(update_fields=['used_days', 'updated_at'])
                fixed += 1
            else:
                skipped += 1

        return Response({
            'fixed':   fixed,
            'skipped': skipped,
            'checked': fixed + skipped,
            'year':    year,
            'message': f'Synced {fixed} record(s). {skipped} were already correct.',
        })


class AttendanceSummaryView(APIView):
    """GET /api/v1/hr/reports/attendance/?month=YYYY-MM"""
    permission_classes = [IsHRStaff]

    def get(self, request):
        month = request.query_params.get('month', timezone.now().strftime('%Y-%m'))
        employees = Employee.objects.filter(status__in=['active','on_leave']).select_related('department')
        result = []
        for emp in employees:
            records = AttendanceRecord.objects.filter(employee=emp, date__startswith=month)
            result.append({
                'employee_id':   emp.employee_id,
                'name':          emp.name,
                'department':    emp.department.name,
                'present':       records.filter(status='present').count(),
                'late':          records.filter(status='late').count(),
                'absent':        records.filter(status='absent').count(),
                'on_leave':      records.filter(status='on_leave').count(),
                'total_hours':   float(records.aggregate(t=Sum('working_hours'))['t'] or 0),
                'overtime':      float(records.aggregate(t=Sum('overtime'))['t'] or 0),
                'late_minutes':  records.aggregate(t=Sum('late_minutes'))['t'] or 0,
            })
        return Response(result)


# ── Ethiopian Payroll Engine ───────────────────────────────────────────────────

from .models import Allowance, EmployeeAllowance, PayrollRun, Payslip
from .serializers import (
    AllowanceSerializer, EmployeeAllowanceSerializer,
    PayrollRunSerializer, PayrollRunListSerializer, PayslipSerializer,
)
from decimal import Decimal, ROUND_HALF_UP


# 2025/2026 Tax Brackets (Federal Income Tax Proclamation No. 1395/2025)
TAX_BRACKETS = [
    (Decimal('2000'),  Decimal('0.00'), Decimal('0')),
    (Decimal('4000'),  Decimal('0.15'), Decimal('300')),
    (Decimal('7000'),  Decimal('0.20'), Decimal('500')),
    (Decimal('10000'), Decimal('0.25'), Decimal('850')),
    (Decimal('14000'), Decimal('0.30'), Decimal('1350')),
    (None,             Decimal('0.35'), Decimal('2050')),
]

PENSION_EMPLOYEE_RATE = Decimal('0.07')   # 7% of basic salary — overridden by HRConfiguration.pension_rate
PENSION_EMPLOYER_RATE = Decimal('0.11')   # 11% of basic salary — overridden by HRConfiguration.employer_pension_rate


def calculate_income_tax(taxable_income: Decimal, hr_cfg=None) -> Decimal:
    """Compute PAYE using the shortcut method. Uses configured brackets if hr_cfg provided."""
    taxable_income = taxable_income.quantize(Decimal('0.01'))

    if hr_cfg:
        brackets = [
            (hr_cfg.tax_bracket1_limit, Decimal(str(hr_cfg.tax_bracket1_rate)) / 100, Decimal(str(hr_cfg.tax_bracket1_deductible))),
            (hr_cfg.tax_bracket2_limit, Decimal(str(hr_cfg.tax_bracket2_rate)) / 100, Decimal(str(hr_cfg.tax_bracket2_deductible))),
            (hr_cfg.tax_bracket3_limit, Decimal(str(hr_cfg.tax_bracket3_rate)) / 100, Decimal(str(hr_cfg.tax_bracket3_deductible))),
            (hr_cfg.tax_bracket4_limit, Decimal(str(hr_cfg.tax_bracket4_rate)) / 100, Decimal(str(hr_cfg.tax_bracket4_deductible))),
            (hr_cfg.tax_bracket5_limit, Decimal(str(hr_cfg.tax_bracket5_rate)) / 100, Decimal(str(hr_cfg.tax_bracket5_deductible))),
            (hr_cfg.tax_bracket6_limit, Decimal(str(hr_cfg.tax_bracket6_rate)) / 100, Decimal(str(hr_cfg.tax_bracket6_deductible))),
        ]
    else:
        brackets = [(limit, rate, ded) for limit, rate, ded in TAX_BRACKETS]

    for limit, rate, deductible in brackets:
        if limit == 0 or taxable_income <= Decimal(str(limit)):
            tax = (taxable_income * rate - deductible).quantize(Decimal('0.01'), ROUND_HALF_UP)
            return max(Decimal('0'), tax)
    return Decimal('0')


def compute_payslip(employee, month: str, override: dict = None) -> dict:
    """
    Attendance-aware payroll engine.

    Flow:
      1. Load PayrollConfig (working days, deduction mode, OT rates)
      2. Count actual attendance for the month from AttendanceRecord
      3. Auto-calculate OT pay from OT hours × hourly rate × multiplier (per shift type)
      4. Calculate absent-day deduction from daily rate
      5. Calculate late-arrival deduction (if enabled)
      6. Apply pension, income tax → net pay

    override keys: basic_salary, housing, transport, meals, other_allowances,
                   overtime_pay (manual lump sum — skips auto-OT if provided),
                   overtime_hours, other_deductions, working_days,
                   is_expatriate, absent_days (optional manual override),
                   ot_15_hrs, ot_175_hrs, ot_2_hrs, ot_25_hrs (explicit OT hour breakdown)
    """
    from datetime import date as dt_date
    o = override or {}
    basic = Decimal(str(o.get('basic_salary', 0) or 0))

    # ── Load config ────────────────────────────────────────────────────────────
    config = PayrollConfig.get()
    # Use actual working days from attendance records (no static 26)
    if 'working_days' in o and o['working_days']:
        std_days = int(o['working_days'])
    else:
        # Count scheduled working days for this employee in this month
        # based on their shift assignment / department shift / config days-per-week
        std_days = _scheduled_days_for_month(employee, month, config)

    # ── Active allowances ──────────────────────────────────────────────────────
    year, mon = month.split('-')
    period_end = dt_date(int(year), int(mon), 28)

    ea = EmployeeAllowance.objects.filter(
        employee=employee,
        effective_from__lte=period_end,
    ).filter(
        Q(effective_to__isnull=True) | Q(effective_to__gte=period_end)
    ).select_related('allowance')

    housing   = Decimal(str(o.get('housing',   sum(x.amount for x in ea if x.allowance.type=='housing')   or 0)))
    transport = Decimal(str(o.get('transport', sum(x.amount for x in ea if x.allowance.type=='transport') or 0)))
    meals     = Decimal(str(o.get('meals',     sum(x.amount for x in ea if x.allowance.type=='meals')     or 0)))
    other_all = Decimal(str(o.get('other_allowances', sum(x.amount for x in ea if x.allowance.type not in ('housing','transport','meals')) or 0)))
    other_ded = Decimal(str(o.get('other_deductions', 0) or 0))
    is_expat  = bool(o.get('is_expatriate', False))

    # ── Attendance for the month ───────────────────────────────────────────────
    att_records = AttendanceRecord.objects.filter(
        employee=employee,
        date__startswith=month,
    ).select_related('employee')
    days_present  = att_records.filter(status__in=['present', 'late', 'half_day']).count()
    days_absent   = att_records.filter(status='absent').count()
    days_late     = att_records.filter(status='late').count()
    days_half     = att_records.filter(status='half_day').count()
    total_late_min = att_records.aggregate(t=Sum('late_minutes'))['t'] or 0

    # If override explicitly passes absent_days, use that
    if 'absent_days' in o:
        days_absent = int(o['absent_days'])

    # ── OT Pay — auto-calculate from OT hours if not overridden ───────────────
    # Hourly rate = (basic / std_days) / 8  (standard 8-hour workday)
    hourly_rate = (basic / Decimal(std_days) / Decimal('8')).quantize(Decimal('0.0001'), ROUND_HALF_UP) if std_days > 0 else Decimal('0')

    if 'overtime_pay' in o and o['overtime_pay'] is not None and Decimal(str(o['overtime_pay'] or 0)) > 0:
        # Manual override provided — use it directly
        overtime = Decimal(str(o['overtime_pay']))
        ot_15_hrs  = Decimal(str(o.get('ot_15_hrs',  0) or 0))
        ot_175_hrs = Decimal(str(o.get('ot_175_hrs', 0) or 0))
        ot_2_hrs   = Decimal(str(o.get('ot_2_hrs',   0) or 0))
        ot_25_hrs  = Decimal(str(o.get('ot_25_hrs',  0) or 0))
    else:
        # Auto-calculate from OT hours breakdown passed in override or from attendance records
        # If explicit OT breakdown passed in override, use those
        ot_15_hrs  = Decimal(str(o.get('ot_15_hrs',  0) or 0))
        ot_175_hrs = Decimal(str(o.get('ot_175_hrs', 0) or 0))
        ot_2_hrs   = Decimal(str(o.get('ot_2_hrs',   0) or 0))
        ot_25_hrs  = Decimal(str(o.get('ot_25_hrs',  0) or 0))

        # If no explicit breakdown, use total OT from attendance records
        # (classified as standard 1.5x unless shift-type override is provided)
        if ot_15_hrs == 0 and ot_175_hrs == 0 and ot_2_hrs == 0 and ot_25_hrs == 0:
            total_ot_hrs = Decimal(str(
                float(att_records.aggregate(t=Sum('overtime'))['t'] or 0)
            ))
            ot_15_hrs = total_ot_hrs  # default all OT to standard rate

        overtime = (
            hourly_rate * ot_15_hrs  * Decimal(str(config.overtime_rate_standard)) +
            hourly_rate * ot_175_hrs * Decimal(str(config.overtime_rate_night))    +
            hourly_rate * ot_2_hrs   * Decimal(str(config.overtime_rate_weekend))  +
            hourly_rate * ot_25_hrs  * Decimal(str(config.overtime_rate_holiday))
        ).quantize(Decimal('0.01'), ROUND_HALF_UP)

    # ── Daily rate ─────────────────────────────────────────────────────────────
    base_for_daily = basic if config.daily_rate_basis == 'basic' else (basic + housing + transport + meals + other_all)
    daily_rate = (base_for_daily / Decimal(std_days)).quantize(Decimal('0.01'), ROUND_HALF_UP) if std_days > 0 else Decimal('0')

    # ── Absent deduction ───────────────────────────────────────────────────────
    absent_deduction = Decimal('0')
    if config.absent_deduction_mode == 'full_day':
        absent_deduction = (daily_rate * days_absent).quantize(Decimal('0.01'), ROUND_HALF_UP)
    elif config.absent_deduction_mode == 'half_day':
        absent_deduction = (daily_rate * Decimal('0.5') * days_absent).quantize(Decimal('0.01'), ROUND_HALF_UP)

    # Half-day deduction for half_day status
    half_day_deduction = (daily_rate * Decimal('0.5') * days_half).quantize(Decimal('0.01'), ROUND_HALF_UP)

    # ── Late deduction (optional) ──────────────────────────────────────────────
    late_deduction = Decimal('0')
    if config.late_deduction_enabled and total_late_min >= config.late_minutes_threshold:
        late_occurrences = days_late
        late_deduction = (
            daily_rate *
            (config.late_deduction_percent / Decimal('100')) *
            late_occurrences
        ).quantize(Decimal('0.01'), ROUND_HALF_UP)

    # ── Adjusted basic (attendance factor) ────────────────────────────────────
    attendance_deduction = absent_deduction + half_day_deduction + late_deduction
    adjusted_basic = max(Decimal('0'), basic - (attendance_deduction if config.daily_rate_basis == 'basic' else Decimal('0')))
    gross = adjusted_basic + housing + transport + meals + other_all + overtime
    if config.daily_rate_basis == 'gross':
        gross = max(Decimal('0'), gross - attendance_deduction)

    # ── Pension ────────────────────────────────────────────────────────────────
    try:
        hr_cfg = HRConfiguration.objects.get()
        emp_pension_rate    = Decimal(str(hr_cfg.pension_rate))       / Decimal('100')
        er_pension_rate     = Decimal(str(hr_cfg.employer_pension_rate)) / Decimal('100')
        tax_enabled         = hr_cfg.tax_deduction_enabled
        pension_enabled     = hr_cfg.pension_deduction_enabled
    except HRConfiguration.DoesNotExist:
        emp_pension_rate = PENSION_EMPLOYEE_RATE
        er_pension_rate  = PENSION_EMPLOYER_RATE
        tax_enabled      = True
        pension_enabled  = True

    # Pension base: capped at ETB 9,500 per Ethiopian law (POESSA)
    PENSION_CAP = Decimal('9500')
    pension_base     = min(adjusted_basic if config.daily_rate_basis == 'basic' else basic, PENSION_CAP)
    pension_emp      = (pension_base * emp_pension_rate).quantize(Decimal('0.01'), ROUND_HALF_UP) if (not is_expat and pension_enabled) else Decimal('0')
    pension_emp_er   = (pension_base * er_pension_rate).quantize(Decimal('0.01'), ROUND_HALF_UP)  if not is_expat else Decimal('0')

    # ── Income tax ─────────────────────────────────────────────────────────────
    taxable    = max(Decimal('0'), gross - pension_emp)
    income_tax = calculate_income_tax(taxable, hr_cfg=hr_cfg) if tax_enabled else Decimal('0')

    # ── Net pay ────────────────────────────────────────────────────────────────
    net = (gross - pension_emp - income_tax - other_ded).quantize(Decimal('0.01'), ROUND_HALF_UP)

    notes_parts = []
    if days_absent > 0:
        notes_parts.append(f'{days_absent} absent day(s) deducted (−ETB {absent_deduction})')
    if days_half > 0:
        notes_parts.append(f'{days_half} half-day(s) deducted (−ETB {half_day_deduction})')
    if late_deduction > 0:
        notes_parts.append(f'{days_late} late arrival(s) deducted (−ETB {late_deduction})')
    if overtime > 0:
        notes_parts.append(f'OT pay: +ETB {overtime}')

    total_ot_hours_calc = float(ot_15_hrs + ot_175_hrs + ot_2_hrs + ot_25_hrs)

    notes_parts = []
    if days_absent > 0:
        notes_parts.append(f'{days_absent} absent day(s) deducted (−ETB {absent_deduction})')
    if days_half > 0:
        notes_parts.append(f'{days_half} half-day(s) deducted (−ETB {half_day_deduction})')
    if late_deduction > 0:
        notes_parts.append(f'{days_late} late arrival(s) deducted (−ETB {late_deduction})')
    if overtime > 0:
        notes_parts.append(f'OT pay: +ETB {overtime}')

    return {
        'basic_salary':           basic,
        'housing_allowance':      housing,
        'transport_allowance':    transport,
        'meals_allowance':        meals,
        'other_allowances':       other_all,
        'overtime_pay':           overtime,
        'gross_income':           gross.quantize(Decimal('0.01')),
        'pension_employee':       pension_emp,
        'pension_employer':       pension_emp_er,
        'income_tax':             income_tax,
        # ── Separated deductions (NEW) ────────────────────────────────────────
        'attendance_deduction':   attendance_deduction,   # absent + half-day + late
        'other_deductions':       other_ded,              # manual loans/advances only
        # ── Result ────────────────────────────────────────────────────────────
        'taxable_income':         taxable.quantize(Decimal('0.01')),
        'net_pay':                net,
        'is_expatriate':          is_expat,
        'overtime_hours':         Decimal(str(total_ot_hours_calc)),
        'working_days':           std_days,
        # ── Attendance snapshot saved onto Payslip model ──────────────────────
        'days_present':           days_present,
        'days_absent':            days_absent,
        'days_late':              days_late,
        'days_half':              days_half,
        'notes':                  o.get('notes') or ' | '.join(notes_parts),
        # ── Internal context only — stripped before bulk_create ───────────────
        '_attendance': {
            'days_present':         days_present,
            'days_absent':          days_absent,
            'days_late':            days_late,
            'days_half':            days_half,
            'daily_rate':           float(daily_rate),
            'hourly_rate':          float(hourly_rate),
            'absent_deduction':     float(absent_deduction),
            'half_day_deduction':   float(half_day_deduction),
            'late_deduction':       float(late_deduction),
            'attendance_deduction': float(attendance_deduction),
            'ot_15_hrs':            float(ot_15_hrs),
            'ot_175_hrs':           float(ot_175_hrs),
            'ot_2_hrs':             float(ot_2_hrs),
            'ot_25_hrs':            float(ot_25_hrs),
        },
    }


# ── Allowance Views ────────────────────────────────────────────────────────────

class AllowanceListCreateView(generics.ListCreateAPIView):
    queryset           = Allowance.objects.all()
    serializer_class   = AllowanceSerializer
    permission_classes = [IsHRStaff]


class AllowanceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Allowance.objects.all()
    serializer_class   = AllowanceSerializer
    permission_classes = [IsHRStaff]


class EmployeeAllowanceListCreateView(generics.ListCreateAPIView):
    serializer_class   = EmployeeAllowanceSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        emp_id = self.kwargs.get('employee_pk')
        return EmployeeAllowance.objects.filter(employee_id=emp_id).select_related('allowance')

    def perform_create(self, serializer):
        serializer.save(employee_id=self.kwargs['employee_pk'])


class EmployeeAllowanceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = EmployeeAllowance.objects.select_related('allowance').all()
    serializer_class   = EmployeeAllowanceSerializer
    permission_classes = [IsHRStaff]


# ── Payroll Calculator (no DB write) ──────────────────────────────────────────

class PayrollCalculatorView(APIView):
    """
    POST /api/v1/hr/payroll/calculate/
    Body: { employee_id, month, basic_salary, housing, transport, meals,
            other_allowances, overtime_pay, overtime_hours, other_deductions,
            working_days, is_expatriate }
    Returns a full payslip breakdown without saving.
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        emp_id = request.data.get('employee_id')
        month  = request.data.get('month', '')
        try:
            employee = Employee.objects.get(pk=emp_id)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee not found.'}, status=status.HTTP_404_NOT_FOUND)

        result = compute_payslip(employee, month or '2026-07', request.data)
        # Convert Decimal to float for JSON serialisation
        return Response({k: float(v) if isinstance(v, Decimal) else v for k, v in result.items()})


# ── Payroll Run Views ──────────────────────────────────────────────────────────

class PayrollRunListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsHRStaff]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return PayrollRunListSerializer
        return PayrollRunSerializer

    def get_queryset(self):
        return PayrollRun.objects.prefetch_related('payslips').all()

    def create(self, request, *args, **kwargs):
        """
        Override create to use get_or_create — if a run for this month already
        exists, return it instead of raising a unique_together IntegrityError.
        """
        month = request.data.get('month', '').strip()
        if not month:
            return Response({'month': ['This field is required.']}, status=status.HTTP_400_BAD_REQUEST)

        # Validate month format YYYY-MM
        import re
        if not re.match(r'^\d{4}-\d{2}$', month):
            return Response({'month': ['Month must be in YYYY-MM format.']}, status=status.HTTP_400_BAD_REQUEST)

        run, created = PayrollRun.objects.get_or_create(
            month=month,
            defaults={
                'status': 'draft',
                'notes':  request.data.get('notes', ''),
            },
        )
        serializer = PayrollRunListSerializer(run)
        code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(serializer.data, status=code)


class PayrollRunDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = PayrollRun.objects.prefetch_related(
        'payslips__employee__department', 'payslips__employee__position'
    ).all()
    serializer_class   = PayrollRunSerializer
    permission_classes = [IsHRStaff]


class PayrollRunProcessView(APIView):
    """
    POST /api/v1/hr/payroll/<pk>/process/
    Computes payslips for all active employees and saves them to the run.
    <pk> can be the integer primary key OR the month string (YYYY-MM) for resilience.
    Accepts optional override data per employee: { overrides: { emp_id: {...} } }
    """
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        # Support lookup by pk (int) or by month string (YYYY-MM)
        import re
        run = None
        if re.match(r'^\d{4}-\d{2}$', str(pk)):
            # Looks like a month string — find or create
            run = PayrollRun.objects.filter(month=str(pk)).first()
        else:
            try:
                run = PayrollRun.objects.get(pk=int(pk))
            except (PayrollRun.DoesNotExist, ValueError):
                pass

        if run is None:
            return Response({'detail': 'Run not found.'}, status=status.HTTP_404_NOT_FOUND)

        if run.status == 'paid':
            return Response({'detail': 'Cannot re-process a paid run.'}, status=status.HTTP_400_BAD_REQUEST)

        overrides = request.data.get('overrides', {})
        employees = Employee.objects.filter(status='active').select_related('department', 'position')

        # Delete existing draft payslips
        run.payslips.all().delete()

        payslips = []
        for emp in employees:
            emp_override = overrides.get(str(emp.id), {})
            if 'basic_salary' not in emp_override:
                emp_override['basic_salary'] = float(emp.basic_salary or 0)
            data = compute_payslip(emp, run.month, emp_override)
            data.pop('_attendance', None)
            payslips.append(Payslip(run=run, employee=emp, **data))

        Payslip.objects.bulk_create(payslips)

        from django.db.models import Sum as _Sum
        agg = run.payslips.aggregate(
            tg=_Sum('gross_income'), tn=_Sum('net_pay'), tt=_Sum('income_tax'),
            tpe=_Sum('pension_employee'), tper=_Sum('pension_employer'),
        )
        run.total_gross             = agg['tg'] or 0
        run.total_net               = agg['tn'] or 0
        run.total_tax               = agg['tt'] or 0
        run.total_pension_employee  = agg['tpe'] or 0
        run.total_pension_employer  = agg['tper'] or 0
        run.status                  = 'draft'
        run.processed_by            = request.user
        run.save()

        return Response(PayrollRunSerializer(run, context={'request': request}).data)


class PayrollRunApproveView(APIView):
    """POST /api/v1/hr/payroll/<pk>/approve/"""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            run = PayrollRun.objects.get(pk=pk)
        except PayrollRun.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if run.status == 'paid':
            return Response({'detail': 'Already paid.'}, status=status.HTTP_400_BAD_REQUEST)
        run.status = 'approved' if run.status == 'draft' else 'paid'
        run.save()
        return Response(PayrollRunListSerializer(run).data)


class PayslipDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Payslip.objects.select_related('employee', 'employee__department', 'employee__position').all()
    serializer_class   = PayslipSerializer
    permission_classes = [IsHRStaff]


# ── Payroll Configuration ──────


# ── Staff Self-Service Views ──────────────────────────────────────────────────
class StaffDashboardView(APIView):
    """
    GET /api/v1/hr/staff/dashboard/
    Returns employee's own information: profile, attendance, leaves, shifts, payslips
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            employee = Employee.objects.select_related('department', 'position').get(user=request.user)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee profile not found.'}, status=status.HTTP_404_NOT_FOUND)

        today = timezone.now().date()
        current_month = today.strftime('%Y-%m')

        # Attendance summary for current month
        attendance_records = AttendanceRecord.objects.filter(
            employee=employee,
            date__startswith=current_month
        )
        attendance_summary = {
            'present': attendance_records.filter(status='present').count(),
            'late': attendance_records.filter(status='late').count(),
            'absent': attendance_records.filter(status='absent').count(),
            'on_leave': attendance_records.filter(status='on_leave').count(),
            'total_hours': float(attendance_records.aggregate(t=Sum('working_hours'))['t'] or 0),
            'overtime': float(attendance_records.aggregate(t=Sum('overtime'))['t'] or 0),
        }

        # Leave balance — prefer LeaveBalance model if records exist, fall back to computed
        leave_types = LeaveType.objects.all()
        leave_balance = []
        current_year = today.year
        for lt in leave_types:
            bal = LeaveBalance.objects.filter(
                employee=employee, leave_type=lt, year=current_year
            ).first()
            if bal:
                leave_balance.append({
                    'leave_type': lt.name,
                    'allowed':    float(bal.allocated_days),
                    'used':       float(bal.used_days),
                    'remaining':  float(bal.remaining_days),
                    'carry_over': float(bal.carry_over),
                })
            else:
                # Fallback: compute from approved requests
                used = LeaveRequest.objects.filter(
                    employee=employee, leave_type=lt, status='approved'
                ).aggregate(t=Sum('days'))['t'] or 0
                leave_balance.append({
                    'leave_type': lt.name,
                    'allowed':    lt.days_allowed,
                    'used':       used,
                    'remaining':  lt.days_allowed - used,
                    'carry_over': 0,
                })

        # Pending leave requests
        pending_leaves = LeaveRequest.objects.filter(
            employee=employee,
            status='pending'
        ).select_related('leave_type').order_by('-applied_on')[:5]

        # Recent shifts
        recent_shifts = ShiftAssignment.objects.filter(
            employee=employee,
            date__gte=today
        ).select_related('shift').order_by('date')[:10]

        # Latest payslip
        latest_payslip = Payslip.objects.filter(
            employee=employee
        ).select_related('run').order_by('-run__month').first()

        return Response({
            'employee': {
                'id': employee.id,
                'employee_id': employee.employee_id,
                'name': employee.name,
                'email': employee.email,
                'phone': employee.phone,
                'department': employee.department.name,
                'position': employee.position.title,
                'role': employee.role,
                'hire_date': employee.hire_date,
                'photo': request.build_absolute_uri(employee.photo.url) if employee.photo else None,
            },
            'attendance_summary': attendance_summary,
            'leave_balance': leave_balance,
            'pending_leaves': LeaveRequestSerializer(pending_leaves, many=True).data,
            'recent_shifts': ShiftAssignmentSerializer(recent_shifts, many=True).data,
            'latest_payslip': PayslipSerializer(latest_payslip).data if latest_payslip else None,
        })


class StaffLeaveRequestView(generics.ListCreateAPIView):
    """
    GET/POST /api/v1/hr/staff/leaves/
    Staff can view their own leave requests and create new ones
    """
    serializer_class = LeaveRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        try:
            employee = Employee.objects.get(user=self.request.user)
            return LeaveRequest.objects.filter(employee=employee).select_related('leave_type', 'reviewed_by').order_by('-applied_on')
        except Employee.DoesNotExist:
            return LeaveRequest.objects.none()

    def perform_create(self, serializer):
        try:
            employee = Employee.objects.get(user=self.request.user)
        except Employee.DoesNotExist:
            raise ValidationError('Employee profile not found.')

        leave_type = serializer.validated_data['leave_type']
        start_date = serializer.validated_data['start_date']
        end_date   = serializer.validated_data['end_date']
        days       = serializer.validated_data['days']

        # Full validation — staff cannot bypass balance/overlap checks
        errors = _validate_leave_request(employee, leave_type, start_date, end_date, days)
        if errors:
            raise ValidationError({'detail': ' | '.join(errors)})

        serializer.save(employee=employee)


class StaffAttendanceView(generics.ListAPIView):
    """
    GET /api/v1/hr/staff/attendance/?month=YYYY-MM
    Staff can view their own attendance records
    """
    serializer_class = AttendanceRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        try:
            employee = Employee.objects.get(user=self.request.user)
            qs = AttendanceRecord.objects.filter(employee=employee).order_by('-date')
            month = self.request.query_params.get('month')
            if month:
                qs = qs.filter(date__startswith=month)
            return qs
        except Employee.DoesNotExist:
            return AttendanceRecord.objects.none()


class StaffShiftView(generics.ListAPIView):
    """
    GET /api/v1/hr/staff/shifts/?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
    Staff can view their assigned shifts
    """
    serializer_class = ShiftAssignmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        try:
            employee = Employee.objects.get(user=self.request.user)
            qs = ShiftAssignment.objects.filter(employee=employee).select_related('shift').order_by('date')
            start_date = self.request.query_params.get('start_date')
            end_date = self.request.query_params.get('end_date')
            if start_date:
                qs = qs.filter(date__gte=start_date)
            if end_date:
                qs = qs.filter(date__lte=end_date)
            return qs
        except Employee.DoesNotExist:
            return ShiftAssignment.objects.none()


class StaffPayslipView(generics.ListAPIView):
    """
    GET /api/v1/hr/staff/payslips/
    Staff can view their own payslips
    """
    serializer_class = PayslipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        try:
            employee = Employee.objects.get(user=self.request.user)
            return Payslip.objects.filter(employee=employee).select_related('run').order_by('-run__month')
        except Employee.DoesNotExist:
            return Payslip.objects.none()


class StaffLeaveRecommendationView(APIView):
    """
    GET /api/v1/hr/staff/leave-recommendations/?leave_type_id=X&days=Y
    Returns recommendations for leave requests based on balance and availability
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            employee = Employee.objects.get(user=request.user)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee profile not found.'}, status=status.HTTP_404_NOT_FOUND)

        leave_type_id = request.query_params.get('leave_type_id')
        requested_days = int(request.query_params.get('days', 1))

        if not leave_type_id:
            return Response({'detail': 'leave_type_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            leave_type = LeaveType.objects.get(pk=leave_type_id)
        except LeaveType.DoesNotExist:
            return Response({'detail': 'Leave type not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Calculate used days
        used_days = LeaveRequest.objects.filter(
            employee=employee,
            leave_type=leave_type,
            status='approved'
        ).aggregate(t=Sum('days'))['t'] or 0

        remaining_days = leave_type.days_allowed - used_days

        # Check balance
        can_request = remaining_days >= requested_days
        recommendations = []

        if not can_request:
            recommendations.append({
                'type': 'error',
                'message': f'Insufficient leave balance. You have {remaining_days} days remaining, but requested {requested_days} days.',
            })
        else:
            recommendations.append({
                'type': 'success',
                'message': f'You have sufficient leave balance: {remaining_days} days remaining.',
            })

        # Check for overlapping requests
        today = timezone.now().date()
        overlapping = LeaveRequest.objects.filter(
            employee=employee,
            status__in=['pending', 'approved'],
            end_date__gte=today
        ).exists()

        if overlapping:
            recommendations.append({
                'type': 'warning',
                'message': 'You have pending or active leave requests. Please avoid overlapping dates.',
            })

        # Suggest best times (e.g., avoid month-end)
        from datetime import timedelta
        today = timezone.now().date()
        # Avoid last 3 days of month for leave requests
        if today.day >= 28:
            recommendations.append({
                'type': 'info',
                'message': 'Consider starting your leave next month for better processing time.',
            })

        return Response({
            'leave_type': leave_type.name,
            'allowed_days': leave_type.days_allowed,
            'used_days': used_days,
            'remaining_days': remaining_days,
            'requested_days': requested_days,
            'can_request': can_request,
            'recommendations': recommendations,
        })


# ── Staff Profile Update ──────────────────────────────────────────────────────
class StaffProfileUpdateView(APIView):
    """
    PATCH /api/v1/hr/staff/profile/
    Staff can update limited fields: phone, address, telegram_chat_id
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        try:
            employee = Employee.objects.get(user=request.user)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee profile not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Only allow updating specific fields
        allowed_fields = ['phone', 'address', 'telegram_chat_id']
        for field in allowed_fields:
            if field in request.data:
                setattr(employee, field, request.data[field])

        employee.save()

        return Response({
            'message': 'Profile updated successfully.',
            'employee': {
                'id': employee.id,
                'employee_id': employee.employee_id,
                'name': employee.name,
                'email': employee.email,
                'phone': employee.phone,
                'address': employee.address,
                'telegram_chat_id': employee.telegram_chat_id,
            }
        })


# ── Payroll Configuration ──────────────────────────────────────────────────────

from .serializers import PayrollConfigSerializer as _PayrollConfigSerializer


class PayrollConfigView(APIView):
    """
    GET  /api/v1/hr/payroll-config/   — retrieve singleton config
    PATCH /api/v1/hr/payroll-config/  — update config
    """
    permission_classes = [IsHRStaff]

    def get(self, request):
        config = PayrollConfig.get()
        return Response(_PayrollConfigSerializer(config).data)

    def patch(self, request):
        config = PayrollConfig.get()
        serializer = _PayrollConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AttendanceSummaryForPayrollView(APIView):
    """
    GET /api/v1/hr/payroll/attendance-summary/?month=YYYY-MM
    Returns per-employee attendance counts needed for payroll preview,
    including OT hours broken down by rate category (1.5×/1.75×/2×/2.5×).
    OT rate classification:
      - morning shift OT  → 1.5× (standard daytime)
      - evening shift OT  → 1.5× (daytime extension)
      - night shift OT    → 1.75× (night)
      - rotational OT     → 1.5× (standard unless otherwise classified)
      - weekend/Sunday OT → 2.0× (rest day)
      - public holiday OT → 2.5× (manual override only)
    """
    permission_classes = [IsHRStaff]

    def get(self, request):
        month = request.query_params.get('month', '')
        if not month:
            return Response({'detail': 'month parameter required.'}, status=status.HTTP_400_BAD_REQUEST)

        employees = Employee.objects.filter(status='active').select_related('department')
        config    = PayrollConfig.get()
        result    = []

        for emp in employees:
            att = AttendanceRecord.objects.filter(employee=emp, date__startswith=month)
            days_present  = att.filter(status__in=['present', 'late', 'half_day']).count()
            days_absent   = att.filter(status='absent').count()
            days_late     = att.filter(status='late').count()
            days_half     = att.filter(status='half_day').count()
            total_late    = att.aggregate(t=Sum('late_minutes'))['t'] or 0
            total_ot      = float(att.aggregate(t=Sum('overtime'))['t'] or 0)

            # ── OT breakdown by shift type ─────────────────────────────────────
            # Look up shift assignments for this employee in the given month to
            # classify each OT hour into the correct rate bucket.
            from .models import ShiftAssignment as _SA
            import datetime
            year_int, mon_int = map(int, month.split('-'))
            month_start = datetime.date(year_int, mon_int, 1)
            import calendar
            month_end   = datetime.date(year_int, mon_int, calendar.monthrange(year_int, mon_int)[1])

            shift_by_date = {}
            for sa in _SA.objects.filter(
                employee=emp, date__gte=month_start, date__lte=month_end
            ).select_related('shift'):
                shift_by_date[sa.date] = sa.shift

            ot_15 = ot_175 = ot_2 = ot_25 = 0.0
            for rec in att.filter(overtime__gt=0):
                ot_hrs = float(rec.overtime or 0)
                shift  = shift_by_date.get(rec.date)
                if shift:
                    stype = shift.shift_type
                else:
                    stype = 'morning'  # default classification
                dow = rec.date.weekday()  # 0=Mon … 6=Sun
                if dow == 6:  # Sunday = weekly rest
                    ot_2 += ot_hrs
                elif stype == 'night':
                    ot_175 += ot_hrs
                else:
                    ot_15 += ot_hrs

            # Daily rate preview (uses employee's actual basic_salary)
            basic = float(emp.basic_salary or 0)
            std   = _scheduled_days_for_month(emp, month, config)
            daily_rate   = round(basic / std, 2) if std > 0 else 0
            hourly_rate  = round(daily_rate / 8, 4)

            # OT pay preview
            ot_pay = round(
                hourly_rate * ot_15  * float(config.overtime_rate_standard) +
                hourly_rate * ot_175 * float(config.overtime_rate_night)    +
                hourly_rate * ot_2   * float(config.overtime_rate_weekend)  +
                hourly_rate * ot_25  * float(config.overtime_rate_holiday),
                2
            )

            attendance_pct = round((days_present / std) * 100, 1) if std else 100

            result.append({
                'employee_id':    emp.id,
                'employee_name':  emp.name,
                'employee_id_no': emp.employee_id,
                'department':     emp.department.name,
                'basic_salary':   basic,
                'days_present':   days_present,
                'days_absent':    days_absent,
                'days_late':      days_late,
                'days_half':      days_half,
                'late_minutes':   total_late,
                'overtime_hours': total_ot,
                'ot_15_hrs':      round(ot_15,  2),
                'ot_175_hrs':     round(ot_175, 2),
                'ot_2_hrs':       round(ot_2,   2),
                'ot_25_hrs':      round(ot_25,  2),
                'ot_pay_preview': ot_pay,
                'daily_rate':     daily_rate,
                'hourly_rate':    hourly_rate,
                'attendance_pct': attendance_pct,
                'std_days':       std,
            })

        return Response(result)


class PayrollBankExportView(APIView):
    """
    GET /api/v1/hr/payroll/<pk>/bank-export/
    Returns CSV-formatted bank transfer list for the payroll run.
    Columns: S/No, Employee Name, Employee ID, Department, Bank Account, Bank Code, Net Pay
    """
    permission_classes = [IsHRStaff]

    def get(self, request, pk):
        import csv
        import io
        try:
            run = PayrollRun.objects.get(pk=pk)
        except PayrollRun.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        slips = run.payslips.select_related('employee', 'employee__department').order_by('employee__name')

        buf = io.StringIO()
        buf.write('\ufeff')
        writer = csv.writer(buf)
        writer.writerow([
            'S/No', 'Full Name', 'Employee ID', 'Department',
            'Bank Code', 'Account Number', 'Branch', 'Net Pay (ETB)',
            'Month',
        ])
        total_net = 0.0
        for i, slip in enumerate(slips, 1):
            emp = slip.employee
            net_val = round(float(slip.net_pay), 2)
            total_net += net_val
            writer.writerow([
                i,
                emp.name,
                emp.employee_id,
                emp.department.name if emp.department else '',
                emp.bank_code or '',
                emp.bank_account_number or '',
                emp.bank_branch_name or '',
                f'{net_val:.2f}',
                run.month,
            ])
        writer.writerow([])
        writer.writerow([
            '', f'TOTAL ({slips.count()} employees)', '', '', '', '', '', f'{total_net:.2f}', run.month,
        ])

        from django.http import HttpResponse
        response = HttpResponse(buf.getvalue(), content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="bank_transfer_{run.month}.csv"'
        return response


class PayrollExcelExportView(APIView):
    """
    GET /api/v1/hr/payroll/<pk>/excel-export/
    Returns comprehensive Excel payroll report with multiple sheets:
    - Summary: Overview of the payroll run
    - Payslips: Detailed payslip information for all employees
    - Allowances: Breakdown of all allowances by employee
    - Deductions: Breakdown of all deductions
    - Attendance: Attendance summary affecting pay
    - Bank Transfer: Bank details for payment processing
    """
    permission_classes = [IsHRStaff]

    def get(self, request, pk):
        from openpyxl import Workbook
        from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
        from openpyxl.utils import get_column_letter
        from django.http import HttpResponse
        import io
        
        try:
            run = PayrollRun.objects.get(pk=pk)
        except PayrollRun.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        slips = run.payslips.select_related(
            'employee', 
            'employee__department', 
            'employee__position'
        ).prefetch_related(
            'employee__allowances__allowance'
        ).order_by('employee__name')

        # Create workbook
        wb = Workbook()
        
        # Define styles
        header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF", size=11)
        title_font = Font(bold=True, size=14, color="366092")
        bold_font = Font(bold=True)
        currency_format = '#,##0.00'
        thin_border = Border(
            left=Side(style='thin'),
            right=Side(style='thin'),
            top=Side(style='thin'),
            bottom=Side(style='thin')
        )

        # ═══════════════════════════════════════════════════════════════
        # SHEET 1: SUMMARY
        # ═══════════════════════════════════════════════════════════════
        ws_summary = wb.active
        ws_summary.title = "Summary"
        
        # Title
        ws_summary['A1'] = f'PAYROLL SUMMARY - {run.month}'
        ws_summary['A1'].font = title_font
        ws_summary.merge_cells('A1:D1')
        
        # Summary data
        summary_data = [
            ['', ''],
            ['Month:', run.month],
            ['Status:', run.status.upper()],
            ['Number of Employees:', slips.count()],
            ['', ''],
            ['Total Gross Income:', float(run.total_gross)],
            ['Total Income Tax:', float(run.total_tax)],
            ['Total Pension (Employee):', float(run.total_pension_employee)],
            ['Total Pension (Employer):', float(run.total_pension_employer)],
            ['Total Net Pay:', float(run.total_net)],
            ['', ''],
            ['Processed:', run.processed_at.strftime('%Y-%m-%d %H:%M') if run.processed_at else ''],
        ]
        
        for row_idx, (label, value) in enumerate(summary_data, start=2):
            ws_summary.cell(row=row_idx, column=1, value=label).font = bold_font
            cell = ws_summary.cell(row=row_idx, column=2, value=value)
            if isinstance(value, (int, float)) and value != 0:
                cell.number_format = currency_format
        
        ws_summary.column_dimensions['A'].width = 30
        ws_summary.column_dimensions['B'].width = 20

        # ═══════════════════════════════════════════════════════════════
        # SHEET 2: DETAILED PAYSLIPS
        # ═══════════════════════════════════════════════════════════════
        ws_payslips = wb.create_sheet("Payslips Detail")
        
        headers = [
            'S/No', 'Employee ID', 'Full Name', 'Department', 'Position',
            'Basic Salary', 'Housing Allow.', 'Transport Allow.', 'Meals Allow.', 
            'Other Allowances', 'Gross Income',
            'Income Tax', 'Pension (7%)', 'Other Deductions',
            'Total Deductions', 'Net Pay',
            'Days Present', 'Days Absent', 'Late Count', 'OT Hours'
        ]
        
        for col_idx, header in enumerate(headers, start=1):
            cell = ws_payslips.cell(row=1, column=col_idx, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = thin_border
        
        # Data rows
        for row_idx, slip in enumerate(slips, start=2):
            emp = slip.employee
            total_deductions = round(float(slip.gross_income) - float(slip.net_pay), 2)
            
            data = [
                row_idx - 1,  # S/No
                emp.employee_id,
                emp.name,
                emp.department.name if emp.department else '',
                emp.position.title if emp.position else '',
                round(float(slip.basic_salary), 2),
                round(float(slip.housing_allowance), 2),
                round(float(slip.transport_allowance), 2),
                round(float(slip.meals_allowance), 2),
                round(float(slip.other_allowances), 2),
                round(float(slip.gross_income), 2),
                round(float(slip.income_tax), 2),
                round(float(slip.pension_employee), 2),
                round(float(slip.other_deductions), 2),
                total_deductions,
                round(float(slip.net_pay), 2),
                int(slip.days_present or 0),
                int(slip.days_absent or 0),
                int(slip.days_late or 0),
                round(float(slip.overtime_hours or 0), 2),
            ]
            
            for col_idx, value in enumerate(data, start=1):
                cell = ws_payslips.cell(row=row_idx, column=col_idx, value=value)
                cell.border = thin_border
                # Format currency columns
                if col_idx >= 6 and col_idx <= 16:
                    cell.number_format = currency_format
                # Center align some columns
                if col_idx in [1, 2, 17, 18, 19, 20]:
                    cell.alignment = Alignment(horizontal='center')
        
        # Auto-width columns
        for col_idx in range(1, len(headers) + 1):
            ws_payslips.column_dimensions[get_column_letter(col_idx)].width = 15

        # ═══════════════════════════════════════════════════════════════
        # SHEET 3: ALLOWANCES BREAKDOWN
        # ═══════════════════════════════════════════════════════════════
        ws_allowances = wb.create_sheet("Allowances")
        
        allow_headers = ['S/No', 'Employee ID', 'Full Name', 'Allowance Type', 'Amount (ETB)', 'Is Taxable']
        
        for col_idx, header in enumerate(allow_headers, start=1):
            cell = ws_allowances.cell(row=1, column=col_idx, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center')
            cell.border = thin_border
        
        row_idx = 2
        for slip in slips:
            emp = slip.employee
            allowances = emp.allowances.select_related('allowance').all()
            
            for allow in allowances:
                data = [
                    row_idx - 1,
                    emp.employee_id,
                    emp.name,
                    allow.allowance.name,
                    float(allow.amount),
                    'Yes' if allow.allowance.is_taxable else 'No',
                ]
                
                for col_idx, value in enumerate(data, start=1):
                    cell = ws_allowances.cell(row=row_idx, column=col_idx, value=value)
                    cell.border = thin_border
                    if col_idx == 5:  # Amount column
                        cell.number_format = currency_format
                    if col_idx in [1, 2, 6]:
                        cell.alignment = Alignment(horizontal='center')
                
                row_idx += 1
        
        for col_idx in range(1, len(allow_headers) + 1):
            ws_allowances.column_dimensions[get_column_letter(col_idx)].width = 18

        # ═══════════════════════════════════════════════════════════════
        # SHEET 4: ATTENDANCE SUMMARY
        # ═══════════════════════════════════════════════════════════════
        ws_attendance = wb.create_sheet("Attendance")
        
        att_headers = [
            'S/No', 'Employee ID', 'Full Name', 'Department',
            'Days Present', 'Days Absent', 'Half Days', 'Late Count',
            'Overtime Hours', 'Absent Deduction', 'Late Deduction', 'OT Payment'
        ]
        
        for col_idx, header in enumerate(att_headers, start=1):
            cell = ws_attendance.cell(row=1, column=col_idx, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center')
            cell.border = thin_border
        
        for row_idx, slip in enumerate(slips, start=2):
            emp = slip.employee
            att_ded = round(float(slip.attendance_deduction or 0), 2)
            
            data = [
                row_idx - 1,
                emp.employee_id,
                emp.name,
                emp.department.name if emp.department else '',
                int(slip.days_present or 0),
                int(slip.days_absent or 0),
                int(slip.days_half or 0),
                int(slip.days_late or 0),
                round(float(slip.overtime_hours or 0), 2),
                att_ded,
                0,
                round(float(slip.overtime_pay or 0), 2),
            ]
            
            for col_idx, value in enumerate(data, start=1):
                cell = ws_attendance.cell(row=row_idx, column=col_idx, value=value)
                cell.border = thin_border
                if col_idx in [10, 11, 12]:  # Currency columns
                    cell.number_format = currency_format
                if col_idx in [1, 2, 5, 6, 7, 8]:
                    cell.alignment = Alignment(horizontal='center')
        
        for col_idx in range(1, len(att_headers) + 1):
            ws_attendance.column_dimensions[get_column_letter(col_idx)].width = 16

        # ═══════════════════════════════════════════════════════════════
        # SHEET 5: BANK TRANSFER LIST
        # ═══════════════════════════════════════════════════════════════
        ws_bank = wb.create_sheet("Bank Transfer")
        
        bank_headers = [
            'S/No', 'Full Name', 'Employee ID', 'Department',
            'Bank Code', 'Account Number', 'Branch', 'Net Pay (ETB)', 'Month'
        ]
        
        for col_idx, header in enumerate(bank_headers, start=1):
            cell = ws_bank.cell(row=1, column=col_idx, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center')
            cell.border = thin_border
        
        for row_idx, slip in enumerate(slips, start=2):
            emp = slip.employee
            
            data = [
                row_idx - 1,
                emp.name,
                emp.employee_id,
                emp.department.name if emp.department else '',
                emp.bank_code or '',
                emp.bank_account_number or '',
                emp.bank_branch_name or '',
                float(slip.net_pay),
                run.month,
            ]
            
            for col_idx, value in enumerate(data, start=1):
                cell = ws_bank.cell(row=row_idx, column=col_idx, value=value)
                cell.border = thin_border
                if col_idx == 6:  # Account Number as text
                    cell.number_format = '@'
                if col_idx == 8:  # Net pay
                    cell.number_format = currency_format
                if col_idx in [1, 3]:
                    cell.alignment = Alignment(horizontal='center')
        
        for col_idx in range(1, len(bank_headers) + 1):
            ws_bank.column_dimensions[get_column_letter(col_idx)].width = 18

        # ═══════════════════════════════════════════════════════════════
        # SHEET 6: TAX & PENSION BREAKDOWN
        # ═══════════════════════════════════════════════════════════════
        ws_tax = wb.create_sheet("Tax & Pension")
        
        tax_headers = [
            'S/No', 'Employee ID', 'Full Name', 'Taxable Income',
            'Income Tax', 'Tax Rate (%)', 'Pension Employee (7%)', 
            'Pension Employer (11%)', 'Total Pension'
        ]
        
        for col_idx, header in enumerate(tax_headers, start=1):
            cell = ws_tax.cell(row=1, column=col_idx, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center')
            cell.border = thin_border
        
        for row_idx, slip in enumerate(slips, start=2):
            emp = slip.employee
            taxable = round(float(slip.taxable_income), 2) if slip.taxable_income else 0
            tax_rate = round((float(slip.income_tax) / taxable * 100), 2) if taxable > 0 else 0
            
            data = [
                row_idx - 1,
                emp.employee_id,
                emp.name,
                taxable,
                round(float(slip.income_tax), 2),
                tax_rate,
                round(float(slip.pension_employee), 2),
                round(float(slip.pension_employer), 2),
                round(float(slip.pension_employee) + float(slip.pension_employer), 2),
            ]
            
            for col_idx, value in enumerate(data, start=1):
                cell = ws_tax.cell(row=row_idx, column=col_idx, value=value)
                cell.border = thin_border
                if col_idx in [4, 5, 7, 8, 9]:  # Currency columns
                    cell.number_format = currency_format
                if col_idx == 6:  # Percentage
                    cell.number_format = '0.00'
                if col_idx in [1, 2]:
                    cell.alignment = Alignment(horizontal='center')
        
        for col_idx in range(1, len(tax_headers) + 1):
            ws_tax.column_dimensions[get_column_letter(col_idx)].width = 18

        # Save to BytesIO and return as response
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        
        response = HttpResponse(
            output.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="payroll_detailed_{run.month}.xlsx"'
        return response


class PayrollFinalizeView(APIView):
    """
    POST /api/v1/hr/payroll/<pk>/finalize/
    Month-end closure (ENDO MON):
      1. Marks run as 'paid'
      2. Returns a summary JSON for the frontend archive display
    The frontend handles clearing attendance data (user must confirm).
    """
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            run = PayrollRun.objects.get(pk=pk)
        except PayrollRun.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        if run.status not in ('approved', 'draft'):
            return Response({'detail': f'Cannot finalize a run in status "{run.status}".'}, status=status.HTTP_400_BAD_REQUEST)

        run.status = 'paid'
        run.save()

        slips = run.payslips.select_related('employee', 'employee__department').order_by('employee__name')
        summary = {
            'month':              run.month,
            'status':             run.status,
            'employee_count':     slips.count(),
            'total_gross':        float(run.total_gross),
            'total_net':          float(run.total_net),
            'total_tax':          float(run.total_tax),
            'total_pension_emp':  float(run.total_pension_employee),
            'total_pension_er':   float(run.total_pension_employer),
            'payslips': [
                {
                    'name':       s.employee.name,
                    'employee_id': s.employee.employee_id,
                    'department': s.employee.department.name,
                    'gross':      float(s.gross_income),
                    'net_pay':    float(s.net_pay),
                    'tax':        float(s.income_tax),
                    'pension':    float(s.pension_employee),
                }
                for s in slips
            ],
        }
        return Response(summary)


# ── Training & Development Views ───────────────────────────────────────────────

class TrainingProgramListCreateView(generics.ListCreateAPIView):
    queryset           = TrainingProgram.objects.prefetch_related('departments').all()
    serializer_class   = TrainingProgramSerializer
    permission_classes = [IsHRStaff]


class TrainingProgramDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = TrainingProgram.objects.prefetch_related('departments').all()
    serializer_class   = TrainingProgramSerializer
    permission_classes = [IsHRStaff]


class EmployeeTrainingListCreateView(generics.ListCreateAPIView):
    serializer_class   = EmployeeTrainingSerializer
    permission_classes = [IsHRStaff]
    
    def get_queryset(self):
        queryset = EmployeeTraining.objects.select_related('employee', 'program')
        employee_id = self.request.query_params.get('employee_id')
        if employee_id:
            queryset = queryset.filter(employee_id=employee_id)
        return queryset


class EmployeeTrainingDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = EmployeeTraining.objects.select_related('employee', 'program')
    serializer_class   = EmployeeTrainingSerializer
    permission_classes = [IsHRStaff]


# ── Performance Review Views ───────────────────────────────────────────────────

class PerformanceReviewListCreateView(generics.ListCreateAPIView):
    serializer_class   = PerformanceReviewSerializer
    permission_classes = [IsHRStaff]
    
    def get_queryset(self):
        queryset = PerformanceReview.objects.select_related('employee', 'reviewer')
        employee_id = self.request.query_params.get('employee_id')
        if employee_id:
            queryset = queryset.filter(employee_id=employee_id)
        return queryset.order_by('-review_period_to')


class PerformanceReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = PerformanceReview.objects.select_related('employee', 'reviewer')
    serializer_class   = PerformanceReviewSerializer
    permission_classes = [IsHRStaff]


class PerformanceReviewSubmitView(APIView):
    """Submit a performance review for approval."""
    permission_classes = [IsHRStaff]
    
    def post(self, request, pk):
        try:
            review = PerformanceReview.objects.get(pk=pk)
        except PerformanceReview.DoesNotExist:
            return Response({'detail': 'Review not found'}, status=status.HTTP_404_NOT_FOUND)
        
        if review.is_submitted:
            return Response({'detail': 'Review already submitted'}, status=status.HTTP_400_BAD_REQUEST)
        
        review.is_submitted = True
        review.submitted_at = timezone.now()
        review.save()
        
        serializer = PerformanceReviewSerializer(review)
        return Response(serializer.data)


# ── Onboarding Views ───────────────────────────────────────────────────────────

class OnboardingTaskListCreateView(generics.ListCreateAPIView):
    queryset           = OnboardingTask.objects.all()
    serializer_class   = OnboardingTaskSerializer
    permission_classes = [IsHRStaff]


class OnboardingTaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = OnboardingTask.objects.all()
    serializer_class   = OnboardingTaskSerializer
    permission_classes = [IsHRStaff]


class EmployeeOnboardingListCreateView(generics.ListCreateAPIView):
    serializer_class   = EmployeeOnboardingSerializer
    permission_classes = [IsHRStaff]
    
    def get_queryset(self):
        return EmployeeOnboarding.objects.select_related('employee', 'buddy_assigned').prefetch_related('task_completions__task')
    
    def perform_create(self, serializer):
        """Auto-create onboarding tasks when onboarding record is created."""
        onboarding = serializer.save()
        # Create task completions for all mandatory onboarding tasks
        for task in OnboardingTask.objects.filter(is_mandatory=True):
            OnboardingTaskCompletion.objects.create(
                onboarding=onboarding,
                task=task,
                status='pending'
            )


class EmployeeOnboardingDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = EmployeeOnboarding.objects.select_related('employee', 'buddy_assigned').prefetch_related('task_completions')
    serializer_class   = EmployeeOnboardingSerializer
    permission_classes = [IsHRStaff]


class OnboardingTaskCompletionListView(generics.ListAPIView):
    serializer_class   = OnboardingTaskCompletionSerializer
    permission_classes = [IsHRStaff]
    
    def get_queryset(self):
        onboarding_id = self.request.query_params.get('onboarding_id')
        if onboarding_id:
            return OnboardingTaskCompletion.objects.filter(onboarding_id=onboarding_id).select_related('task', 'completed_by')
        return OnboardingTaskCompletion.objects.select_related('task', 'completed_by')


class OnboardingTaskCompletionUpdateView(generics.UpdateAPIView):
    queryset           = OnboardingTaskCompletion.objects.select_related('task', 'completed_by')
    serializer_class   = OnboardingTaskCompletionSerializer
    permission_classes = [IsHRStaff]
    
    def perform_update(self, serializer):
        instance = serializer.save()
        # Set completed_by and completed_at when marking as completed
        if instance.status == 'completed' and not instance.completed_at:
            instance.completed_by = self.request.user
            instance.completed_at = timezone.now()
            instance.save()


class OnboardingProgressView(APIView):
    """Get onboarding progress for an employee."""
    permission_classes = [IsHRStaff]
    
    def get(self, request, employee_id):
        try:
            onboarding = EmployeeOnboarding.objects.select_related('employee').prefetch_related('task_completions').get(employee_id=employee_id)
        except EmployeeOnboarding.DoesNotExist:
            return Response({'detail': 'Onboarding record not found'}, status=status.HTTP_404_NOT_FOUND)
        
        serializer = EmployeeOnboardingSerializer(onboarding)
        return Response(serializer.data)


# ── Analytics Views ────────────────────────────────────────────────────────────

class HRAnalyticsView(APIView):
    """Comprehensive HR analytics dashboard."""
    permission_classes = [IsHRStaff]
    
    def get(self, request):
        import datetime
        month = request.query_params.get('month')
        
        # Employee stats
        total_employees = Employee.objects.filter(status='active').count()
        new_employees_this_month = Employee.objects.filter(
            hire_date__year=timezone.now().year,
            hire_date__month=timezone.now().month
        ).count()
        
        # Attendance stats
        today = datetime.date.today()
        attendance_today = AttendanceRecord.objects.filter(date=today)
        present_count = attendance_today.filter(status='present').count()
        absent_count = attendance_today.filter(status='absent').count()
        late_count = attendance_today.filter(status='late').count()
        
        # Leave stats
        pending_leaves = LeaveRequest.objects.filter(status='pending').count()
        approved_leaves_this_month = LeaveRequest.objects.filter(
            status='approved',
            applied_on__year=timezone.now().year,
            applied_on__month=timezone.now().month
        ).count()
        
        # Training stats
        completed_trainings = EmployeeTraining.objects.filter(status='completed').count()
        pending_trainings = EmployeeTraining.objects.filter(status='pending').count()
        
        # Performance review stats
        submitted_reviews = PerformanceReview.objects.filter(is_submitted=True).count()
        pending_reviews = PerformanceReview.objects.filter(is_submitted=False).count()
        
        # Onboarding stats
        completed_onboarding = EmployeeOnboarding.objects.filter(status='completed').count()
        in_progress_onboarding = EmployeeOnboarding.objects.filter(status='in_progress').count()
        delayed_onboarding = EmployeeOnboarding.objects.filter(status='delayed').count()
        
        return Response({
            'employees': {
                'total_active': total_employees,
                'new_this_month': new_employees_this_month,
            },
            'attendance': {
                'present_today': present_count,
                'absent_today': absent_count,
                'late_today': late_count,
                'total_today': attendance_today.count(),
            },
            'leaves': {
                'pending': pending_leaves,
                'approved_this_month': approved_leaves_this_month,
            },
            'training': {
                'completed': completed_trainings,
                'pending': pending_trainings,
            },
            'performance': {
                'submitted_reviews': submitted_reviews,
                'pending_reviews': pending_reviews,
            },
            'onboarding': {
                'completed': completed_onboarding,
                'in_progress': in_progress_onboarding,
                'delayed': delayed_onboarding,
            },
        })


# ── Custom Attribute Definition Views ─────────────────────────────────────────

from .models      import CustomAttributeDefinition
from .serializers import CustomAttributeDefinitionSerializer


class CustomAttributeDefinitionListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/hr/custom-attributes/         — list all definitions (active filter optional)
    POST /api/v1/hr/custom-attributes/         — create new definition (admin only)
    """
    serializer_class   = CustomAttributeDefinitionSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = CustomAttributeDefinition.objects.all()
        active = self.request.query_params.get('active')
        if active is not None:
            qs = qs.filter(is_active=active.lower() in ('1', 'true', 'yes'))
        section = self.request.query_params.get('section')
        if section:
            qs = qs.filter(section=section)
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class CustomAttributeDefinitionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PUT/PATCH/DELETE /api/v1/hr/custom-attributes/<pk>/
    """
    queryset           = CustomAttributeDefinition.objects.all()
    serializer_class   = CustomAttributeDefinitionSerializer
    permission_classes = [IsHRStaff]


class CustomAttributesBulkSaveView(APIView):
    """
    POST /api/v1/hr/custom-attributes/bulk/
    Body: { attributes: [ {...}, {...} ] }
    Replaces the entire definition set (used by the frontend AdminEmployeeAttributes page).
    Only admins should call this.
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        attrs = request.data.get('attributes', [])
        if not isinstance(attrs, list):
            return Response({'detail': 'attributes must be a list.'}, status=status.HTTP_400_BAD_REQUEST)

        errors = []
        to_create = []
        to_update = []

        for idx, item in enumerate(attrs):
            attr_id = item.pop('id', None)
            if attr_id and str(attr_id).startswith('attr_'):
                # Frontend-generated ID — create new
                attr_id = None

            if attr_id:
                try:
                    instance = CustomAttributeDefinition.objects.get(pk=attr_id)
                    ser = CustomAttributeDefinitionSerializer(instance, data=item, partial=True, context={'request': request})
                    if ser.is_valid():
                        to_update.append((instance, ser.validated_data))
                    else:
                        errors.append({'index': idx, 'errors': ser.errors})
                except CustomAttributeDefinition.DoesNotExist:
                    errors.append({'index': idx, 'errors': 'Not found.'})
            else:
                ser = CustomAttributeDefinitionSerializer(data=item, context={'request': request})
                if ser.is_valid():
                    to_create.append(ser.validated_data)
                else:
                    errors.append({'index': idx, 'errors': ser.errors})

        if errors:
            return Response({'errors': errors}, status=status.HTTP_400_BAD_REQUEST)

        # Apply
        for instance, data in to_update:
            for k, v in data.items():
                setattr(instance, k, v)
            instance.save()

        created_objs = [
            CustomAttributeDefinition(created_by=request.user, **d)
            for d in to_create
        ]
        CustomAttributeDefinition.objects.bulk_create(created_objs, ignore_conflicts=True)

        all_attrs = CustomAttributeDefinition.objects.all()
        return Response(
            CustomAttributeDefinitionSerializer(all_attrs, many=True, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class EmployeeCustomAttributesView(APIView):
    """
    GET  /api/v1/hr/employees/<pk>/custom-attributes/   — retrieve custom_attributes dict
    PATCH /api/v1/hr/employees/<pk>/custom-attributes/  — update custom_attributes dict
    """
    permission_classes = [IsHRStaff]

    def get(self, request, pk):
        try:
            emp = Employee.objects.get(pk=pk)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'custom_attributes': emp.custom_attributes or {}})

    def patch(self, request, pk):
        try:
            emp = Employee.objects.get(pk=pk)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee not found.'}, status=status.HTTP_404_NOT_FOUND)

        incoming = request.data.get('custom_attributes', {})
        if not isinstance(incoming, dict):
            return Response({'detail': 'custom_attributes must be an object.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate required active attributes
        required_attrs = CustomAttributeDefinition.objects.filter(is_active=True, required=True)
        missing = [a.name for a in required_attrs if not incoming.get(a.name)]
        if missing:
            return Response(
                {'detail': f'Required attributes missing: {", ".join(missing)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        existing = emp.custom_attributes or {}
        existing.update(incoming)
        emp.custom_attributes = existing
        emp.save(update_fields=['custom_attributes', 'updated_at'])
        return Response({'custom_attributes': emp.custom_attributes})


# ── Public Holidays ───────────────────────────────────────────────────────────

class PublicHolidayListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/hr/holidays/          — list all active holidays
    POST /api/v1/hr/holidays/          — add a new holiday
    Query params:
        active=true/false (default: all)
        year=YYYY          — filter non-recurring holidays by year
    """
    serializer_class   = PublicHolidaySerializer
    permission_classes = []  # GET is public; POST guarded in perform_create

    def get_queryset(self):
        qs = PublicHoliday.objects.all()
        active = self.request.query_params.get('active')
        year   = self.request.query_params.get('year')
        if active == 'true':
            qs = qs.filter(is_active=True)
        elif active == 'false':
            qs = qs.filter(is_active=False)
        if year:
            from django.db.models import Q as Qf
            qs = qs.filter(
                Qf(recurring=True) | Qf(recurring=False, date__year=year)
            )
        return qs

    def perform_create(self, serializer):
        if not self.request.user or not self.request.user.is_authenticated:
            from rest_framework.exceptions import NotAuthenticated
            raise NotAuthenticated()
        serializer.save()


class PublicHolidayDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PATCH/PUT/DELETE /api/v1/hr/holidays/<pk>/
    """
    queryset           = PublicHoliday.objects.all()
    serializer_class   = PublicHolidaySerializer
    permission_classes = [IsHRStaff]


class PublicHolidayBulkView(APIView):
    """
    POST /api/v1/hr/holidays/bulk/
    Body: { holidays: [{name, date, recurring, note?}, …] }
    Replaces all existing holidays with the submitted list (idempotent reset).
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        incoming = request.data.get('holidays', [])
        if not isinstance(incoming, list):
            return Response({'detail': 'holidays must be a list.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = PublicHolidaySerializer(data=incoming, many=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        PublicHoliday.objects.all().delete()
        created = serializer.save()
        return Response(PublicHolidaySerializer(created, many=True).data, status=status.HTTP_201_CREATED)


# ══════════════════════════════════════════════════════════════════════════════
# Employee Export
# GET /api/v1/hr/employees/export/?format=excel|csv|json&department=&status=
# ══════════════════════════════════════════════════════════════════════════════
class EmployeeExportView(APIView):
    """
    Export all employees (or a filtered subset) to Excel, CSV, or JSON.

    Query params:
        format      excel (default) | csv | json
        department  department id (optional filter)
        status      active | inactive | on_leave (optional filter)
        search      name/id/email substring (optional filter)
    """
    permission_classes = [IsHRStaff]

    # ── Column definition ─────────────────────────────────────────────────────
    COLUMNS = [
        # (header label, callable(emp) → value)
        ('Employee ID',      lambda e: e.employee_id),
        ('Full Name',        lambda e: e.name),
        ('First Name',       lambda e: e.first_name),
        ('Middle Name',      lambda e: e.middle_name),
        ('Last Name',        lambda e: e.last_name),
        ('Email',            lambda e: e.email),
        ('Personal Email',   lambda e: e.personal_email),
        ('Phone',            lambda e: e.phone),
        ('Alt Phone',        lambda e: e.phone_alt),
        ('Gender',           lambda e: e.gender),
        ('Date of Birth',    lambda e: str(e.dob) if e.dob else ''),
        ('Nationality',      lambda e: e.nationality),
        ('National ID',      lambda e: e.national_id),
        ('Marital Status',   lambda e: e.marital_status),
        ('Religion',         lambda e: e.religion),
        ('Blood Type',       lambda e: e.blood_type),
        ('Address',          lambda e: e.address),
        ('Sub-city / Zone',  lambda e: e.sub_city_zone),
        ('Emergency Contact Name',  lambda e: e.emergency_contact_name),
        ('Emergency Contact Phone', lambda e: e.emergency_contact_phone),
        ('Department',       lambda e: e.department.name if e.department_id else ''),
        ('Position',         lambda e: e.position.title if e.position_id else ''),
        ('Role',             lambda e: e.role),
        ('Employment Type',  lambda e: e.employment_type),
        ('Contract Type',    lambda e: e.contract_type),
        ('Status',           lambda e: e.status),
        ('Hire Date',        lambda e: str(e.hire_date) if e.hire_date else ''),
        ('Probation End',    lambda e: str(e.probation_end_date) if e.probation_end_date else ''),
        ('Confirmation Date',lambda e: str(e.confirmation_date) if e.confirmation_date else ''),
        ('Work Location',    lambda e: e.work_location),
        ('Cost Centre',      lambda e: e.cost_center_code),
        ('Basic Salary',     lambda e: float(e.basic_salary)),
        ('Transport Allow.', lambda e: float(e.allowance_transport)),
        ('Housing Allow.',   lambda e: float(e.allowance_housing)),
        ('Salary Currency',  lambda e: e.salary_currency),
        ('Payment Method',   lambda e: e.payment_method),
        ('Bank Code',        lambda e: e.bank_code),
        ('Bank Account',     lambda e: e.bank_account_number),
        ('Bank Branch',      lambda e: e.bank_branch_name),
        ('Tax ID (TIN)',     lambda e: e.tax_id_tin),
        ('Pension Number',   lambda e: e.pension_number),
        ('Fingerprint ID',   lambda e: e.fingerprint_id),
        ('RFID Card',        lambda e: e.rfid_card),
        ('Telegram Chat ID', lambda e: e.telegram_chat_id),
    ]

    def get(self, request):
        fmt    = request.GET.get('format', 'excel').lower()
        dept   = request.GET.get('department')
        stat   = request.GET.get('status')
        search = request.GET.get('search')

        qs = Employee.objects.select_related('department', 'position').all()
        if dept:   qs = qs.filter(department_id=dept)
        if stat:   qs = qs.filter(status=stat)
        if search: qs = qs.filter(
            Q(name__icontains=search) |
            Q(employee_id__icontains=search) |
            Q(email__icontains=search)
        )

        headers  = [col[0] for col in self.COLUMNS]
        rows     = [[fn(e) for _, fn in self.COLUMNS] for e in qs]
        filename = f"employees_{_date.today().strftime('%Y-%m-%d')}"

        # ── JSON ──────────────────────────────────────────────────────────────
        if fmt == 'json':
            import json
            data = [dict(zip(headers, row)) for row in rows]
            content = json.dumps(data, indent=2, default=str).encode('utf-8')
            response = HttpResponse(content, content_type='application/json')
            response['Content-Disposition'] = f'attachment; filename="{filename}.json"'
            return response

        # ── CSV ───────────────────────────────────────────────────────────────
        if fmt == 'csv':
            response = HttpResponse(content_type='text/csv; charset=utf-8')
            response['Content-Disposition'] = f'attachment; filename="{filename}.csv"'
            response.write('\ufeff')   # UTF-8 BOM so Excel opens it correctly
            writer = csv.writer(response)
            writer.writerow(headers)
            writer.writerows(rows)
            return response

        # ── Excel (default) ───────────────────────────────────────────────────
        pd = _try_pandas()
        if pd is None:
            # Fallback to CSV if pandas/openpyxl not installed
            response = HttpResponse(content_type='text/csv; charset=utf-8')
            response['Content-Disposition'] = f'attachment; filename="{filename}.csv"'
            response.write('\ufeff')
            writer = csv.writer(response)
            writer.writerow(headers)
            writer.writerows(rows)
            return response

        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.utils import get_column_letter

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Employees'

        # Header row styling
        header_fill = PatternFill('solid', fgColor='1A2744')
        header_font = Font(bold=True, color='FFFFFF', size=10)
        for col_idx, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col_idx, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center', vertical='center')

        # Data rows
        for row_idx, row in enumerate(rows, 2):
            for col_idx, val in enumerate(row, 1):
                ws.cell(row=row_idx, column=col_idx, value=val)
            if row_idx % 2 == 0:
                even_fill = PatternFill('solid', fgColor='F2F4F7')
                for col_idx in range(1, len(headers) + 1):
                    ws.cell(row=row_idx, column=col_idx).fill = even_fill

        # Auto-size columns
        for col_idx, col_cells in enumerate(ws.columns, 1):
            max_len = max((len(str(c.value or '')) for c in col_cells), default=8)
            ws.column_dimensions[get_column_letter(col_idx)].width = min(max_len + 2, 40)

        # Freeze header row
        ws.freeze_panes = 'A2'

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        response = HttpResponse(
            buf.read(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        response['Content-Disposition'] = f'attachment; filename="{filename}.xlsx"'
        return response


# ══════════════════════════════════════════════════════════════════════════════
# Employee Import
# POST /api/v1/hr/employees/import/
# Body: multipart/form-data  { file: <csv or xlsx>, preview: "true"|"false" }
# ══════════════════════════════════════════════════════════════════════════════
class EmployeeImportView(APIView):
    """
    Import employees from a CSV or Excel file.

    Two modes (controlled by the `preview` field):
        preview=true  — validate rows, return preview (no DB writes)
        preview=false — create/update employees, return summary

    Required CSV/Excel columns (case-insensitive, spaces/underscores interchangeable):
        employee_id, full_name (or name), email, department, position, hire_date
    Optional columns — any field from EmployeeExportView.COLUMNS is accepted.

    Update logic: if a row's employee_id already exists → PATCH; otherwise → create.
    """
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser]

    # Normalise a header string to a lookup key
    @staticmethod
    def _norm(s: str) -> str:
        return s.strip().lower().replace(' ', '_').replace('-', '_').replace('/', '_').replace('.', '')

    # Map normalised header → Employee field name
    FIELD_MAP = {
        'employee_id':           'employee_id',
        'full_name':             'name',
        'name':                  'name',
        'first_name':            'first_name',
        'middle_name':           'middle_name',
        'last_name':             'last_name',
        'email':                 'email',
        'personal_email':        'personal_email',
        'phone':                 'phone',
        'alt_phone':             'phone_alt',
        'phone_alt':             'phone_alt',
        'gender':                'gender',
        'date_of_birth':         'dob',
        'dob':                   'dob',
        'nationality':           'nationality',
        'national_id':           'national_id',
        'marital_status':        'marital_status',
        'religion':              'religion',
        'blood_type':            'blood_type',
        'address':               'address',
        'sub_city__zone':        'sub_city_zone',
        'sub_city_zone':         'sub_city_zone',
        'employment_type':       'employment_type',
        'contract_type':         'contract_type',
        'status':                'status',
        'hire_date':             'hire_date',
        'probation_end':         'probation_end_date',
        'confirmation_date':     'confirmation_date',
        'work_location':         'work_location',
        'cost_centre':           'cost_center_code',
        'basic_salary':          'basic_salary',
        'transport_allow':       'allowance_transport',
        'transport_allowance':   'allowance_transport',
        'housing_allow':         'allowance_housing',
        'housing_allowance':     'allowance_housing',
        'salary_currency':       'salary_currency',
        'payment_method':        'payment_method',
        'bank_code':             'bank_code',
        'bank_account':          'bank_account_number',
        'bank_branch':           'bank_branch_name',
        'tax_id_tin':            'tax_id_tin',
        'pension_number':        'pension_number',
        'fingerprint_id':        'fingerprint_id',
        'rfid_card':             'rfid_card',
        'telegram_chat_id':      'telegram_chat_id',
    }

    def post(self, request):
        uploaded = request.FILES.get('file')
        preview  = request.data.get('preview', 'true').lower() == 'true'

        if not uploaded:
            return Response({'detail': 'No file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)

        ext = uploaded.name.rsplit('.', 1)[-1].lower()

        # ── Parse file into list-of-dicts ─────────────────────────────────────
        try:
            if ext == 'csv':
                content = uploaded.read().decode('utf-8-sig')   # strip BOM
                reader = csv.DictReader(io.StringIO(content))
                raw_rows = list(reader)
            elif ext in ('xlsx', 'xls'):
                pd = _try_pandas()
                if pd is None:
                    return Response(
                        {'detail': 'openpyxl/pandas not installed on server. Please upload a CSV instead.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                df = pd.read_excel(io.BytesIO(uploaded.read()), dtype=str)
                df = df.fillna('')
                raw_rows = df.to_dict('records')
            else:
                return Response(
                    {'detail': f'Unsupported file type ".{ext}". Please upload .csv or .xlsx.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        except Exception as e:
            return Response({'detail': f'Could not parse file: {e}'}, status=status.HTTP_400_BAD_REQUEST)

        # ── Normalise headers ─────────────────────────────────────────────────
        def normalise_row(raw: dict) -> dict:
            return {self._norm(k): str(v).strip() for k, v in raw.items()}

        rows = [normalise_row(r) for r in raw_rows]
        if not rows:
            return Response({'detail': 'File is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        # Check required columns
        REQUIRED = {'employee_id', 'email'}
        missing = REQUIRED - set(rows[0].keys())
        if missing:
            return Response(
                {'detail': f'Missing required columns: {", ".join(missing)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Load dept/position lookup tables
        dept_map = {d.name.lower(): d for d in Department.objects.all()}
        pos_map  = {p.title.lower(): p for p in Position.objects.all()}

        # ── Validate & build result rows ───────────────────────────────────────
        preview_rows = []
        errors = []
        to_create = []
        to_update = []

        for i, row in enumerate(rows, 1):
            emp_id = row.get('employee_id', '').strip().upper()
            email  = row.get('email', '').strip()
            action = 'update' if Employee.objects.filter(employee_id=emp_id).exists() else 'create'

            row_errors = []
            if not emp_id:  row_errors.append('employee_id is blank')
            if not email:   row_errors.append('email is blank')

            # Resolve department
            dept_name = row.get('department', '').strip().lower()
            dept_obj  = dept_map.get(dept_name)
            if dept_name and not dept_obj:
                row_errors.append(f'Department "{row.get("department")}" not found')

            # Resolve position
            pos_name = row.get('position', '').strip().lower()
            pos_obj  = pos_map.get(pos_name)
            if pos_name and not pos_obj and action == 'create' and not dept_obj:
                row_errors.append(f'Position "{row.get("position")}" not found')

            preview_rows.append({
                'row':        i,
                'employee_id': emp_id,
                'name':       row.get('full_name') or row.get('name', ''),
                'email':      email,
                'department': row.get('department', ''),
                'position':   row.get('position', ''),
                'hire_date':  row.get('hire_date', ''),
                'action':     action,
                'errors':     row_errors,
            })

            if row_errors:
                errors.append({'row': i, 'errors': row_errors})
            else:
                # Build Employee field dict
                emp_data = {'employee_id': emp_id, 'email': email}
                for norm_key, field_name in self.FIELD_MAP.items():
                    if norm_key in row and row[norm_key]:
                        emp_data[field_name] = row[norm_key]
                if dept_obj: emp_data['department'] = dept_obj
                if pos_obj:  emp_data['position']   = pos_obj

                if action == 'create':
                    to_create.append(emp_data)
                else:
                    to_update.append((emp_id, emp_data))

        if preview:
            return Response({
                'preview':    True,
                'total_rows': len(rows),
                'to_create':  len(to_create),
                'to_update':  len(to_update),
                'errors':     len(errors),
                'rows':       preview_rows,
            })

        # ── Actual import (preview=false) ─────────────────────────────────────
        if errors:
            return Response({
                'detail':  f'{len(errors)} row(s) have errors. Fix them and re-upload, or use preview=true first.',
                'errors':  errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        created_ids = []
        updated_ids = []
        failed      = []

        # Determine default department/position for create (first available)
        default_dept = Department.objects.first()
        default_pos  = Position.objects.first()

        for emp_data in to_create:
            try:
                if 'department' not in emp_data and default_dept:
                    emp_data['department'] = default_dept
                if 'position' not in emp_data and default_pos:
                    emp_data['position'] = default_pos
                if 'name' not in emp_data:
                    emp_data['name'] = emp_data.get('email', emp_data['employee_id'])
                if 'hire_date' not in emp_data:
                    emp_data['hire_date'] = _date.today()
                emp = Employee.objects.create(**emp_data)
                created_ids.append(emp.employee_id)
            except Exception as e:
                failed.append({'employee_id': emp_data.get('employee_id'), 'error': str(e)})

        for emp_id, emp_data in to_update:
            try:
                emp_data.pop('employee_id', None)
                Employee.objects.filter(employee_id=emp_id).update(**{
                    k: v for k, v in emp_data.items()
                    if not isinstance(v, (Department, Position))
                })
                emp = Employee.objects.get(employee_id=emp_id)
                if 'department' in emp_data: emp.department = emp_data['department']; emp.save(update_fields=['department'])
                if 'position'   in emp_data: emp.position   = emp_data['position'];   emp.save(update_fields=['position'])
                updated_ids.append(emp_id)
            except Exception as e:
                failed.append({'employee_id': emp_id, 'error': str(e)})

        return Response({
            'preview':  False,
            'created':  len(created_ids),
            'updated':  len(updated_ids),
            'failed':   len(failed),
            'created_ids': created_ids,
            'updated_ids': updated_ids,
            'failures':    failed,
        }, status=status.HTTP_200_OK)

# ── Employee Loans & Guarantors ───────────────────────────────────────────────

from .models import EmployeeLoan, LoanRepayment, LoanGuarantor
from .serializers import (
    EmployeeLoanSerializer, EmployeeLoanListSerializer,
    LoanRepaymentSerializer, LoanGuarantorSerializer,
)


class EmployeeLoanListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/hr/loans/               — list all loans (filterable)
    POST /api/v1/hr/loans/               — create new loan application
    """
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return EmployeeLoanListSerializer
        return EmployeeLoanSerializer

    def get_queryset(self):
        qs = EmployeeLoan.objects.select_related(
            'employee', 'employee__department', 'approval_manager'
        ).prefetch_related('guarantors', 'repayments').all()
        employee  = self.request.query_params.get('employee')
        loan_status = self.request.query_params.get('status')
        department  = self.request.query_params.get('department')
        search      = self.request.query_params.get('search')
        if employee:     qs = qs.filter(employee_id=employee)
        if loan_status:  qs = qs.filter(status=loan_status)
        if department:   qs = qs.filter(employee__department_id=department)
        if search:       qs = qs.filter(
            Q(employee__name__icontains=search) |
            Q(employee__employee_id__icontains=search) |
            Q(loan_type__icontains=search)
        )
        return qs


class EmployeeLoanDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PATCH/PUT/DELETE /api/v1/hr/loans/<pk>/
    """
    queryset = EmployeeLoan.objects.select_related(
        'employee', 'employee__department', 'approval_manager'
    ).prefetch_related('guarantors', 'repayments').all()
    serializer_class   = EmployeeLoanSerializer
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


class LoanApproveView(APIView):
    """
    POST /api/v1/hr/loans/<pk>/approve/
    Body: { approval_manager: <employee_id>, notes: "" }
    """
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            loan = EmployeeLoan.objects.get(pk=pk)
        except EmployeeLoan.DoesNotExist:
            return Response({'detail': 'Loan not found.'}, status=status.HTTP_404_NOT_FOUND)

        if loan.status not in ('pending',):
            return Response(
                {'detail': f'Cannot approve a loan with status "{loan.status}".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        mgr_id = request.data.get('approval_manager')
        if mgr_id:
            try:
                loan.approval_manager = Employee.objects.get(pk=mgr_id)
            except Employee.DoesNotExist:
                pass

        loan.status      = 'approved'
        loan.approved_at = timezone.now()
        loan.notes       = request.data.get('notes', loan.notes)
        loan.save()
        return Response(EmployeeLoanSerializer(loan, context={'request': request}).data)


class LoanRejectView(APIView):
    """
    POST /api/v1/hr/loans/<pk>/reject/
    Body: { rejection_reason: "..." }
    """
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            loan = EmployeeLoan.objects.get(pk=pk)
        except EmployeeLoan.DoesNotExist:
            return Response({'detail': 'Loan not found.'}, status=status.HTTP_404_NOT_FOUND)

        loan.status           = 'rejected'
        loan.rejection_reason = request.data.get('rejection_reason', '')
        loan.save()
        return Response(EmployeeLoanSerializer(loan, context={'request': request}).data)


class LoanSettleView(APIView):
    """POST /api/v1/hr/loans/<pk>/settle/ — mark as fully settled."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            loan = EmployeeLoan.objects.get(pk=pk)
        except EmployeeLoan.DoesNotExist:
            return Response({'detail': 'Loan not found.'}, status=status.HTTP_404_NOT_FOUND)

        loan.status        = 'settled'
        loan.total_repaid  = loan.loan_amount
        loan.save()   # remaining_balance auto-updated by model.save()
        return Response(EmployeeLoanSerializer(loan, context={'request': request}).data)


# ── Loan Repayments ───────────────────────────────────────────────────────────

class LoanRepaymentListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/hr/loans/<loan_pk>/repayments/   — list repayments for a loan
    POST /api/v1/hr/loans/<loan_pk>/repayments/   — record a new repayment
    """
    serializer_class   = LoanRepaymentSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        return LoanRepayment.objects.filter(loan_id=self.kwargs['loan_pk']).order_by('-payment_date')

    def perform_create(self, serializer):
        loan = EmployeeLoan.objects.get(pk=self.kwargs['loan_pk'])
        repayment = serializer.save(loan=loan)

        # Update loan totals
        loan.total_repaid    = loan.total_repaid + repayment.amount
        loan.installments_paid = loan.installments_paid + 1
        # Auto-mark as settled if remaining is zero
        if loan.total_repaid >= loan.loan_amount:
            loan.status = 'settled'
        elif loan.status == 'approved':
            loan.status = 'active'
        loan.save()   # remaining_balance auto-calculated in model.save()


class LoanRepaymentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/hr/repayments/<pk>/"""
    queryset           = LoanRepayment.objects.select_related('loan').all()
    serializer_class   = LoanRepaymentSerializer
    permission_classes = [IsHRStaff]


# ── Loan Guarantors ───────────────────────────────────────────────────────────

class LoanGuarantorListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/hr/loans/<loan_pk>/guarantors/
    POST /api/v1/hr/loans/<loan_pk>/guarantors/
    """
    serializer_class   = LoanGuarantorSerializer
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return LoanGuarantor.objects.filter(loan_id=self.kwargs['loan_pk'])

    def perform_create(self, serializer):
        serializer.save(loan_id=self.kwargs['loan_pk'])


class LoanGuarantorDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/hr/guarantors/<pk>/"""
    queryset           = LoanGuarantor.objects.select_related('loan').all()
    serializer_class   = LoanGuarantorSerializer
    permission_classes = [IsHRStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


class LoanSummaryView(APIView):
    """
    GET /api/v1/hr/loans/summary/
    Returns aggregate loan statistics for the HR dashboard.
    """
    permission_classes = [IsHRStaff]

    def get(self, request):
        from django.db.models import Count, Sum as DSum
        qs = EmployeeLoan.objects.all()
        totals = qs.aggregate(
            total_loans=Count('id'),
            total_disbursed=DSum('loan_amount'),
            total_repaid=DSum('total_repaid'),
            total_outstanding=DSum('remaining_balance'),
        )
        by_status = {
            item['status']: item['count']
            for item in qs.values('status').annotate(count=Count('id'))
        }
        return Response({
            'total_loans':       totals['total_loans'] or 0,
            'total_disbursed':   float(totals['total_disbursed'] or 0),
            'total_repaid':      float(totals['total_repaid'] or 0),
            'total_outstanding': float(totals['total_outstanding'] or 0),
            'by_status':         by_status,
        })


# ── Auto-Record Exempt Shifts (Boss Shift / No Sign-In) ───────────────────────

class AutoRecordExemptView(APIView):
    """
    POST /api/v1/hr/attendance/auto-record-exempt/

    Automatically records attendance as "present" for every active employee
    assigned to a shift that has `exempt_from_sign = True` on the given date.

    These employees (bosses, managers, executives) do NOT need to sign in/out.

    Body (JSON):
        { "date": "YYYY-MM-DD" }   ← optional; defaults to today

    Returns:
        {
            "date":    "2026-07-28",
            "created": 3,           ← new records written
            "skipped": 1,           ← already existed
            "details": [{ "employee": "...", "action": "created"|"skipped" }, ...]
        }
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        import datetime as _dt
        from decimal import Decimal

        raw = request.data.get('date')
        if raw:
            try:
                target_date = _dt.date.fromisoformat(str(raw))
            except ValueError:
                return Response(
                    {'detail': f'Invalid date "{raw}". Use YYYY-MM-DD.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            target_date = _dt.date.today()

        # Shifts that are exempt from sign-in
        exempt_shift_ids = list(
            Shift.objects.filter(exempt_from_sign=True, is_active=True).values_list('id', flat=True)
        )
        if not exempt_shift_ids:
            return Response({
                'date':    str(target_date),
                'created': 0,
                'skipped': 0,
                'details': [],
                'message': (
                    'No active exempt-from-sign shifts found. '
                    'Create a shift and enable "Exempt from Sign-In" first.'
                ),
            })

        # Assignments for today that belong to exempt shifts
        assignments = (
            ShiftAssignment.objects
            .select_related('employee', 'shift')
            .filter(
                date=target_date,
                shift_id__in=exempt_shift_ids,
                employee__status='active',
            )
        )

        created_count = 0
        skipped_count = 0
        details = []

        from .utils import auto_record_exempt_attendance

        for assignment in assignments:
            employee = assignment.employee
            shift    = assignment.shift

            record, was_created = auto_record_exempt_attendance(employee, shift, target_date)

            if was_created:
                created_count += 1
                details.append({
                    'employee':    employee.name,
                    'employee_id': employee.employee_id,
                    'action':      'created',
                    'shift':       shift.name,
                    'check_in':    str(shift.start_time),
                    'check_out':   str(shift.end_time),
                    'hours':       float(record.working_hours),
                })
            else:
                skipped_count += 1
                details.append({
                    'employee':    employee.name,
                    'employee_id': employee.employee_id,
                    'action':      'skipped',
                    'reason':      f'record already exists (status: {record.status})',
                })

        return Response({
            'date':    str(target_date),
            'created': created_count,
            'skipped': skipped_count,
            'details': details,
        }, status=status.HTTP_200_OK)


# ── Monthly Leave Accrual ─────────────────────────────────────────────────────

class LeaveMonthlyAccrualView(APIView):
    """
    POST /api/v1/hr/leave-balances/accrue-monthly/

    Adds one month's worth of leave to each active employee's allocated_days.
    Or recalculates from January for the full year if reset=true.

    Body (JSON, all optional):
        {
            "month": "2026-07",     ← default: current month
            "reset": false,          ← if true: recalculate from Jan
            "year": 2026             ← used with reset=true
        }

    Returns:
        { "updated": int, "skipped": int, "month": "YYYY-MM", "details": [...] }
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        import datetime
        from decimal import Decimal, ROUND_HALF_UP

        today    = datetime.date.today()
        reset    = bool(request.data.get('reset', False))
        raw_month = request.data.get('month')
        raw_year  = request.data.get('year')

        if reset:
            year       = int(raw_year) if raw_year else today.year
            up_to_month = today.month if today.year == year else 12
        else:
            if raw_month:
                try:
                    parsed = datetime.datetime.strptime(str(raw_month), '%Y-%m')
                    year   = parsed.year
                    month  = parsed.month
                except ValueError:
                    return Response(
                        {'detail': f'Invalid month "{raw_month}". Use YYYY-MM.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            else:
                year  = today.year
                month = today.month

        employees   = Employee.objects.filter(status__in=['active', 'on_leave', 'probation'])
        leave_types = LeaveType.objects.filter(days_allowed__gt=0)

        def monthly_accrual(days_per_year):
            return (Decimal(str(days_per_year)) / Decimal('12')).quantize(
                Decimal('0.1'), rounding=ROUND_HALF_UP
            )

        details = []
        updated = 0
        skipped = 0

        for emp in employees:
            if not emp.hire_date:
                skipped += 1
                continue

            for lt in leave_types:
                monthly  = monthly_accrual(lt.days_allowed)
                max_days = Decimal(str(lt.days_allowed))

                bal, _ = LeaveBalance.objects.get_or_create(
                    employee=emp, leave_type=lt, year=year,
                    defaults={'allocated_days': Decimal('0'), 'used_days': Decimal('0'), 'carry_over': Decimal('0')},
                )

                if reset:
                    # Recalculate from Jan based on months elapsed
                    first_month     = 1 if emp.hire_date <= datetime.date(year, 1, 1) else emp.hire_date.month
                    eligible_months = max(0, up_to_month - first_month + 1)
                    new_allocated   = min(monthly * eligible_months, max_days).quantize(
                        Decimal('0.1'), rounding=ROUND_HALF_UP
                    )
                else:
                    # Add one month — but don't exceed annual cap
                    month_start = datetime.date(year, month, 1)
                    if emp.hire_date > month_start:
                        skipped += 1
                        continue
                    new_allocated = min(bal.allocated_days + monthly, max_days)

                old_allocated = bal.allocated_days
                bal.allocated_days = new_allocated
                bal.save(update_fields=['allocated_days', 'updated_at'])
                updated += 1

                details.append({
                    'employee':    emp.name,
                    'leave_type':  lt.name,
                    'old':         float(old_allocated),
                    'added':       float(monthly) if not reset else float(new_allocated - old_allocated),
                    'new':         float(new_allocated),
                })

        month_label = f'{year}-{str(month).zfill(2)}' if not reset else f'{year}-01 → {year}-{str(up_to_month).zfill(2)}'
        return Response({
            'month':   month_label,
            'updated': updated,
            'skipped': skipped,
            'reset':   reset,
            'details': details,
        }, status=status.HTTP_200_OK)

# -- Document Manager: cross-employee list + PATCH -----------------------------

def _doc_to_dict(doc, request):
    """Serialize one EmployeeDocument to a response dict."""
    emp = doc.employee
    try:
        url = request.build_absolute_uri(doc.file.url) if doc.file else ""
    except Exception:
        url = ""
    return {
        "id":              doc.id,
        "employee_id":     emp.id,
        "employee_name":   emp.name,
        "employee_number": emp.employee_id,
        "department":      emp.department.name if emp.department_id else "",
        "doc_type":        doc.doc_type,
        "name":            doc.name,
        "file_url":        url,
        "uploaded_at":     doc.uploaded_at.isoformat(),
        "file_size":       doc.file_size,
        "file_extension":  doc.file_extension,
        "description":     doc.description,
        "tags":            doc.tags or [],
        "is_shared":       doc.is_shared,
        "folder_id":       doc.folder_id,
        "folder_name":     doc.folder.name if doc.folder_id else None,
        "folder_path":     doc.folder.path if doc.folder_id else None,
        "shared_with":     list(doc.shared_with.values_list('id', flat=True)),
        "uploaded_by_name": doc.uploaded_by.get_full_name() if doc.uploaded_by_id else None,
    }


class AllDocumentsView(APIView):
    permission_classes = [IsHRStaff]

    def get(self, request):
        qs = EmployeeDocument.objects.select_related(
            "employee", "employee__department", "folder", "uploaded_by"
        ).prefetch_related("shared_with").order_by("-uploaded_at")

        search    = request.query_params.get("search",     "").strip()
        doc_type  = request.query_params.get("doc_type",   "").strip()
        dept_id   = request.query_params.get("department", "").strip()
        emp_id    = request.query_params.get("employee",   "").strip()
        folder_id = request.query_params.get("folder",     "").strip()
        tags      = request.query_params.get("tags",       "").strip()

        if search:
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search) |
                Q(employee__name__icontains=search) |
                Q(employee__employee_id__icontains=search)
            )
        if doc_type:  qs = qs.filter(doc_type=doc_type)
        if dept_id:   qs = qs.filter(employee__department_id=dept_id)
        if emp_id:    qs = qs.filter(employee_id=emp_id)
        if folder_id == "root":
            qs = qs.filter(folder__isnull=True)
        elif folder_id:
            qs = qs.filter(folder_id=folder_id)
        if tags:
            for tag in tags.split(','):
                qs = qs.filter(tags__contains=tag.strip())

        return Response([_doc_to_dict(d, request) for d in qs])

    def post(self, request):
        """Upload a new document."""
        from .models import DocumentFolder
        emp_id   = request.data.get("employee_id")
        if not emp_id:
            return Response({"detail": "employee_id required."}, status=400)
        try:
            emp = Employee.objects.get(pk=emp_id)
        except Employee.DoesNotExist:
            return Response({"detail": "Employee not found."}, status=404)

        file_obj = request.FILES.get("file")
        if not file_obj:
            return Response({"detail": "file required."}, status=400)

        folder_id = request.data.get("folder_id") or None
        folder    = None
        if folder_id:
            try:
                folder = DocumentFolder.objects.get(pk=folder_id)
            except DocumentFolder.DoesNotExist:
                pass

        import json as _json
        tags_raw = request.data.get("tags", "[]")
        try:
            tags = _json.loads(tags_raw) if isinstance(tags_raw, str) else (tags_raw or [])
        except Exception:
            tags = []

        doc = EmployeeDocument.objects.create(
            employee=emp,
            doc_type=request.data.get("doc_type", "other"),
            name=request.data.get("name", file_obj.name),
            file=file_obj,
            folder=folder,
            description=request.data.get("description", ""),
            tags=tags,
            is_shared=bool(request.data.get("is_shared", False)),
            file_size=file_obj.size,
            uploaded_by=request.user if request.user.is_authenticated else None,
        )
        return Response(_doc_to_dict(doc, request), status=201)


class DocumentPatchView(APIView):
    permission_classes = [IsHRStaff]

    def patch(self, request, pk):
        from .models import DocumentFolder
        try:
            doc = EmployeeDocument.objects.select_related("folder").get(pk=pk)
        except EmployeeDocument.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)

        import json as _json

        if "name"        in request.data: doc.name        = request.data["name"].strip() or doc.name
        if "doc_type"    in request.data and request.data["doc_type"] in dict(EmployeeDocument.DOC_TYPES):
            doc.doc_type = request.data["doc_type"]
        if "description" in request.data: doc.description = request.data["description"]
        if "is_shared"   in request.data: doc.is_shared   = bool(request.data["is_shared"])
        if "folder_id"   in request.data:
            fid = request.data["folder_id"]
            if not fid:
                doc.folder = None
            else:
                try:
                    doc.folder = DocumentFolder.objects.get(pk=fid)
                except DocumentFolder.DoesNotExist:
                    pass
        if "tags" in request.data:
            tags_raw = request.data["tags"]
            try:
                doc.tags = _json.loads(tags_raw) if isinstance(tags_raw, str) else (tags_raw or [])
            except Exception:
                pass

        doc.save()

        # Update shared_with employees
        if "shared_with" in request.data:
            ids_raw = request.data["shared_with"]
            try:
                ids = _json.loads(ids_raw) if isinstance(ids_raw, str) else (ids_raw or [])
                doc.shared_with.set(Employee.objects.filter(pk__in=ids))
            except Exception:
                pass

        return Response(_doc_to_dict(doc, request))

    def delete(self, request, pk):
        try:
            doc = EmployeeDocument.objects.get(pk=pk)
        except EmployeeDocument.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        try:
            import os
            if doc.file and os.path.exists(doc.file.path):
                os.remove(doc.file.path)
        except Exception:
            pass
        doc.delete()
        return Response(status=204)


class DocumentBulkDeleteView(APIView):
    permission_classes = [IsHRStaff]

    def post(self, request):
        ids = request.data.get("ids", [])
        if not isinstance(ids, list):
            return Response({"detail": "ids must be a list."}, status=400)
        deleted = 0
        for doc_id in ids:
            try:
                doc = EmployeeDocument.objects.get(pk=doc_id)
                try:
                    import os
                    if doc.file and os.path.exists(doc.file.path):
                        os.remove(doc.file.path)
                except Exception:
                    pass
                doc.delete()
                deleted += 1
            except EmployeeDocument.DoesNotExist:
                pass
        return Response({"deleted": deleted})


class DocumentCopyView(APIView):
    """POST /api/v1/hr/documents/<pk>/copy/ — duplicate a document record."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        import shutil, os
        from django.core.files import File as DjFile
        try:
            doc = EmployeeDocument.objects.get(pk=pk)
        except EmployeeDocument.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)

        # Duplicate the file on disk
        try:
            old_path = doc.file.path
            root, ext = os.path.splitext(old_path)
            new_path  = f"{root}_copy{ext}"
            shutil.copy2(old_path, new_path)
            with open(new_path, 'rb') as f:
                new_doc = EmployeeDocument.objects.create(
                    employee=doc.employee,
                    doc_type=doc.doc_type,
                    name=f"Copy of {doc.name}",
                    file=DjFile(f, name=os.path.basename(new_path)),
                    folder=doc.folder,
                    description=doc.description,
                    tags=list(doc.tags or []),
                    is_shared=False,
                    file_size=doc.file_size,
                    uploaded_by=request.user if request.user.is_authenticated else None,
                )
        except Exception:
            # Fallback: create a record pointing to same file path if copy fails
            new_doc = EmployeeDocument.objects.create(
                employee=doc.employee,
                doc_type=doc.doc_type,
                name=f"Copy of {doc.name}",
                file=doc.file.name,
                folder=doc.folder,
                description=doc.description,
                tags=list(doc.tags or []),
                is_shared=False,
                file_size=doc.file_size,
            )
        return Response(_doc_to_dict(new_doc, request), status=201)


class DocumentMoveView(APIView):
    """POST /api/v1/hr/documents/<pk>/move/ — move to a different folder."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        from .models import DocumentFolder
        try:
            doc = EmployeeDocument.objects.get(pk=pk)
        except EmployeeDocument.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        folder_id = request.data.get("folder_id")
        if not folder_id:
            doc.folder = None
        else:
            try:
                doc.folder = DocumentFolder.objects.get(pk=folder_id)
            except DocumentFolder.DoesNotExist:
                return Response({"detail": "Folder not found."}, status=404)
        doc.save()
        return Response(_doc_to_dict(doc, request))


class DocumentShareView(APIView):
    """POST /api/v1/hr/documents/<pk>/share/ — update sharing."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            doc = EmployeeDocument.objects.get(pk=pk)
        except EmployeeDocument.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        emp_ids   = request.data.get("employee_ids", [])
        is_shared = bool(request.data.get("is_shared", True))
        doc.is_shared = is_shared
        doc.save()
        if isinstance(emp_ids, list):
            doc.shared_with.set(Employee.objects.filter(pk__in=emp_ids))
        return Response(_doc_to_dict(doc, request))


# ── Folder Views ──────────────────────────────────────────────────────────────

def _folder_to_dict(folder, include_children=False):
    d = {
        "id":         folder.id,
        "name":       folder.name,
        "parent_id":  folder.parent_id,
        "color":      folder.color,
        "path":       folder.path,
        "created_at": folder.created_at.isoformat(),
        "doc_count":  folder.documents.count(),
    }
    if include_children:
        d["children"] = [_folder_to_dict(c) for c in folder.children.all()]
    return d


class DocumentFolderListCreateView(APIView):
    permission_classes = [IsHRStaff]

    def get(self, request):
        from .models import DocumentFolder
        parent_id = request.query_params.get("parent", "").strip()
        if parent_id == "root" or parent_id == "":
            qs = DocumentFolder.objects.filter(parent__isnull=True).prefetch_related("children", "documents")
        else:
            qs = DocumentFolder.objects.filter(parent_id=parent_id).prefetch_related("children", "documents")
        return Response([_folder_to_dict(f, include_children=True) for f in qs])

    def post(self, request):
        from .models import DocumentFolder
        name      = (request.data.get("name") or "").strip()
        if not name:
            return Response({"detail": "name required."}, status=400)
        parent_id = request.data.get("parent_id") or None
        parent    = None
        if parent_id:
            try:
                parent = DocumentFolder.objects.get(pk=parent_id)
            except DocumentFolder.DoesNotExist:
                return Response({"detail": "Parent folder not found."}, status=404)
        folder = DocumentFolder.objects.create(
            name=name,
            parent=parent,
            color=request.data.get("color", "blue"),
            created_by=request.user if request.user.is_authenticated else None,
        )
        return Response(_folder_to_dict(folder), status=201)


class DocumentFolderDetailView(APIView):
    permission_classes = [IsHRStaff]

    def get(self, request, pk):
        from .models import DocumentFolder
        try:
            folder = DocumentFolder.objects.prefetch_related("children", "documents").get(pk=pk)
        except DocumentFolder.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        return Response(_folder_to_dict(folder, include_children=True))

    def patch(self, request, pk):
        from .models import DocumentFolder
        try:
            folder = DocumentFolder.objects.get(pk=pk)
        except DocumentFolder.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        if "name"  in request.data: folder.name  = request.data["name"].strip() or folder.name
        if "color" in request.data: folder.color = request.data["color"]
        if "parent_id" in request.data:
            pid = request.data["parent_id"]
            if not pid:
                folder.parent = None
            else:
                try:
                    folder.parent = DocumentFolder.objects.get(pk=pid)
                except DocumentFolder.DoesNotExist:
                    return Response({"detail": "Parent not found."}, status=404)
        folder.save()
        return Response(_folder_to_dict(folder))

    def delete(self, request, pk):
        from .models import DocumentFolder
        try:
            folder = DocumentFolder.objects.get(pk=pk)
        except DocumentFolder.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        # Move all contained documents to root (no orphan delete)
        EmployeeDocument.objects.filter(folder=folder).update(folder=None)
        folder.delete()
        return Response(status=204)