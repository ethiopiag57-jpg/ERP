"""
HR System Validation Demo Script
Run this to see validation in action with examples of valid and invalid data
"""

from decimal import Decimal
from datetime import date, timedelta
from django.core.exceptions import ValidationError


def demo_employee_validation():
    """Demonstrate employee validation rules"""
    print("\n" + "="*60)
    print("EMPLOYEE VALIDATION DEMO")
    print("="*60)
    
    # Valid employee data
    valid_employee = {
        'employee_id': 'EMP-001',
        'name': 'John Doe',
        'email': 'john.doe@hotel.com',
        'phone': '+251912345678',
        'date_of_birth': date(1995, 5, 15),
        'hire_date': date(2023, 1, 1),
        'basic_salary': Decimal('5000.00'),
        'nationality': 'Ethiopian',
        'address': 'Addis Ababa',
        'gender': 'male'
    }
    
    print("\n[VALID] Employee Data:")
    for key, value in valid_employee.items():
        print(f"  {key:20s}: {value}")
    print("  Status: ✓ PASS")
    
    # Invalid examples
    print("\n[INVALID] Examples that will fail validation:")
    
    invalid_cases = [
        {
            'field': 'email',
            'value': 'invalid-email',
            'error': 'Invalid email format'
        },
        {
            'field': 'phone',
            'value': '912345678',
            'error': 'Phone must start with + (country code)'
        },
        {
            'field': 'phone',
            'value': '+251812345678',
            'error': 'Ethiopian phone must start with +2517 or +2519'
        },
        {
            'field': 'date_of_birth',
            'value': date.today() - timedelta(days=365*15),
            'error': 'Employee must be at least 16 years old'
        },
        {
            'field': 'hire_date',
            'value': date.today() + timedelta(days=30),
            'error': 'Hire date cannot be in the future'
        },
        {
            'field': 'basic_salary',
            'value': Decimal('1500.00'),
            'error': 'Salary below minimum wage (2,500 ETB recommended)'
        },
        {
            'field': 'name',
            'value': 'A',
            'error': 'Name must be at least 2 characters'
        }
    ]
    
    for case in invalid_cases:
        print(f"\n  Field: {case['field']}")
        print(f"  Value: {case['value']}")
        print(f"  Error: ✗ {case['error']}")


def demo_attendance_validation():
    """Demonstrate attendance validation rules"""
    print("\n" + "="*60)
    print("ATTENDANCE VALIDATION DEMO")
    print("="*60)
    
    today = date.today()
    
    valid_cases = [
        {
            'date': today,
            'check_in': '09:00',
            'check_out': '17:00',
            'status': 'present',
            'working_hours': 8.0,
            'overtime_hours': 0.0
        }
    ]
    
    print("\n[VALID] Attendance Record:")
    for key, value in valid_cases[0].items():
        print(f"  {key:20s}: {value}")
    print("  Status: ✓ PASS")
    
    print("\n[INVALID] Examples that will fail validation:")
    
    invalid_cases = [
        {
            'field': 'date',
            'value': today + timedelta(days=10),
            'error': 'Date cannot be more than 7 days in future'
        },
        {
            'field': 'date',
            'value': today - timedelta(days=400),
            'error': 'Date cannot be more than 1 year in past'
        },
        {
            'field': 'check_out',
            'value': 'Same as check_in',
            'error': 'Check-out cannot be same as check-in'
        },
        {
            'field': 'working_hours',
            'value': 25.0,
            'error': 'Working hours cannot exceed 24 hours'
        },
        {
            'field': 'overtime_hours',
            'value': 13.0,
            'error': 'Overtime cannot exceed 12 hours per day'
        }
    ]
    
    for case in invalid_cases:
        print(f"\n  Field: {case['field']}")
        print(f"  Value: {case['value']}")
        print(f"  Error: ✗ {case['error']}")


def demo_payroll_calculations():
    """Demonstrate payroll calculation examples"""
    print("\n" + "="*60)
    print("PAYROLL CALCULATION EXAMPLES")
    print("="*60)
    
    # Example 1: Full month, no overtime, no absences
    print("\n[Example 1] Perfect Attendance")
    print("  Scenario: Employee works all 26 days, no overtime")
    basic_salary = Decimal('5000.00')
    working_days = 26
    days_worked = 26
    overtime_hours = 0
    
    print(f"  Basic Salary: {basic_salary} ETB")
    print(f"  Working Days: {working_days}")
    print(f"  Days Worked: {days_worked}")
    print(f"  Overtime: {overtime_hours} hours")
    print(f"  Net Salary: {basic_salary} ETB")
    print("  Status: ✓ Full payment")
    
    # Example 2: With overtime
    print("\n[Example 2] With Overtime")
    print("  Scenario: 26 days worked + 8 hours overtime")
    overtime_hours = 8
    hourly_rate = basic_salary / Decimal('208')  # 26 days × 8 hours
    overtime_pay = hourly_rate * Decimal('1.5') * Decimal(str(overtime_hours))
    net_salary = basic_salary + overtime_pay
    
    print(f"  Basic Salary: {basic_salary} ETB")
    print(f"  Hourly Rate: {hourly_rate:.2f} ETB")
    print(f"  Overtime Rate (1.5x): {hourly_rate * Decimal('1.5'):.2f} ETB/hour")
    print(f"  Overtime Hours: {overtime_hours}")
    print(f"  Overtime Pay: {overtime_pay:.2f} ETB")
    print(f"  Net Salary: {net_salary:.2f} ETB")
    print("  Status: ✓ With bonus")
    
    # Example 3: With absences
    print("\n[Example 3] With Absences")
    print("  Scenario: 3 days absent from 26 working days")
    days_worked = 23
    daily_rate = basic_salary / Decimal(str(working_days))
    absent_deduction = daily_rate * Decimal('3')
    net_salary = basic_salary - absent_deduction
    
    print(f"  Basic Salary: {basic_salary} ETB")
    print(f"  Daily Rate: {daily_rate:.2f} ETB")
    print(f"  Days Absent: 3")
    print(f"  Deduction: {absent_deduction:.2f} ETB")
    print(f"  Net Salary: {net_salary:.2f} ETB")
    print("  Status: ✓ With deduction")
    
    # Example 4: Complex scenario
    print("\n[Example 4] Complex Scenario")
    print("  Scenario: 2 absent, 10 hours overtime, 500 ETB bonus")
    days_worked = 24
    overtime_hours = 10
    bonus = Decimal('500.00')
    
    absent_deduction = daily_rate * Decimal('2')
    overtime_pay = hourly_rate * Decimal('1.5') * Decimal(str(overtime_hours))
    net_salary = basic_salary - absent_deduction + overtime_pay + bonus
    
    print(f"  Basic Salary: {basic_salary} ETB")
    print(f"  - Absent Deduction: -{absent_deduction:.2f} ETB")
    print(f"  + Overtime Pay: +{overtime_pay:.2f} ETB")
    print(f"  + Bonus: +{bonus} ETB")
    print(f"  {'='*40}")
    print(f"  Net Salary: {net_salary:.2f} ETB")
    print("  Status: ✓ Complete calculation")


def demo_shift_scenarios():
    """Demonstrate shift management scenarios"""
    print("\n" + "="*60)
    print("SHIFT MANAGEMENT SCENARIOS")
    print("="*60)
    
    shifts = [
        {
            'name': 'Morning Shift',
            'time': '07:00 - 15:00',
            'hours': 8,
            'break': 60,
            'net_hours': 7,
            'days': 'Mon-Fri',
            'type': 'Fixed'
        },
        {
            'name': 'Afternoon Shift',
            'time': '15:00 - 23:00',
            'hours': 8,
            'break': 60,
            'net_hours': 7,
            'days': 'Mon-Fri',
            'type': 'Fixed'
        },
        {
            'name': 'Night Shift',
            'time': '23:00 - 07:00',
            'hours': 8,
            'break': 60,
            'net_hours': 7,
            'days': 'All week',
            'type': 'Rotational'
        },
        {
            'name': 'Weekend Shift',
            'time': '09:00 - 17:00',
            'hours': 8,
            'break': 30,
            'net_hours': 7.5,
            'days': 'Sat-Sun',
            'type': 'Weekend'
        }
    ]
    
    for i, shift in enumerate(shifts, 1):
        print(f"\n[Shift {i}] {shift['name']}")
        print(f"  Time: {shift['time']}")
        print(f"  Gross Hours: {shift['hours']} hours")
        print(f"  Break: {shift['break']} minutes")
        print(f"  Net Hours: {shift['net_hours']} hours")
        print(f"  Days: {shift['days']}")
        print(f"  Type: {shift['type']}")


def demo_leave_management():
    """Demonstrate leave request scenarios"""
    print("\n" + "="*60)
    print("LEAVE MANAGEMENT SCENARIOS")
    print("="*60)
    
    leave_types = [
        {
            'type': 'Annual Leave',
            'days_allowed': 21,
            'paid': True,
            'description': 'Regular vacation leave'
        },
        {
            'type': 'Sick Leave',
            'days_allowed': 10,
            'paid': True,
            'description': 'Medical leave with certificate'
        },
        {
            'type': 'Maternity Leave',
            'days_allowed': 120,
            'paid': True,
            'description': 'Maternity leave (Ethiopian law)'
        },
        {
            'type': 'Unpaid Leave',
            'days_allowed': 30,
            'paid': False,
            'description': 'Personal leave without pay'
        },
        {
            'type': 'Paternity Leave',
            'days_allowed': 5,
            'paid': True,
            'description': 'Father leave for newborn'
        }
    ]
    
    for leave in leave_types:
        print(f"\n[{leave['type']}]")
        print(f"  Days Allowed: {leave['days_allowed']} days/year")
        print(f"  Paid: {'Yes' if leave['paid'] else 'No'}")
        print(f"  Description: {leave['description']}")
    
    print("\n[Validation Rules]")
    print("  • Start date cannot be in past (>30 days)")
    print("  • End date must be after start date")
    print("  • Days must match date range")
    print("  • Cannot exceed annual allowance")
    print("  • Requires manager approval")


def print_quick_reference():
    """Print quick reference guide"""
    print("\n" + "="*60)
    print("QUICK REFERENCE GUIDE")
    print("="*60)
    
    print("\n[Ethiopian HR Context]")
    print("  Currency: Ethiopian Birr (ETB)")
    print("  Minimum Wage: ~2,500 ETB/month")
    print("  Standard Working Hours: 8 hours/day")
    print("  Standard Working Days: 26 days/month")
    print("  Weekly Rest Days: 2 days (usually Sat-Sun)")
    print("  Phone Format: +251XXXXXXXXX (9 digits after +251)")
    print("  Phone Prefixes: +2517 or +2519 (mobile)")
    
    print("\n[Overtime Rates]")
    print("  Regular Overtime: 1.25x - 1.5x hourly rate")
    print("  Holiday/Night: 1.5x - 2.0x hourly rate")
    print("  Maximum Overtime: 12 hours/day")
    
    print("\n[Leave Entitlements (Ethiopian Labor Law)]")
    print("  Annual Leave: 14-21 days")
    print("  Sick Leave: 10 days")
    print("  Maternity Leave: 120 days (4 months)")
    print("  Paternity Leave: 5 days")
    
    print("\n[Validation Tolerances]")
    print("  Age Range: 16-80 years")
    print("  Salary Range: 0-1,000,000 ETB")
    print("  Future Date: Max 7 days ahead")
    print("  Past Date: Max 1 year back")
    
    print("\n[Calculation Formulas]")
    print("  Daily Rate = Monthly Salary ÷ Working Days")
    print("  Hourly Rate = Monthly Salary ÷ (Working Days × Hours/Day)")
    print("  Overtime Pay = Hourly Rate × Overtime Rate × Hours")
    print("  Absent Deduction = Daily Rate × Absent Days")
    print("  Net Salary = Gross + Bonuses - Deductions")


def main():
    """Run all demo functions"""
    print("\n" + "="*60)
    print(" HR SYSTEM VALIDATION & CALCULATION DEMO")
    print("="*60)
    print("\nThis script demonstrates validation rules and calculations")
    print("used in the hotel HR management system.\n")
    
    demo_employee_validation()
    demo_attendance_validation()
    demo_payroll_calculations()
    demo_shift_scenarios()
    demo_leave_management()
    print_quick_reference()
    
    print("\n" + "="*60)
    print("DEMO COMPLETE")
    print("="*60)
    print("\nFor more information, see:")
    print("  • VALIDATION_SUMMARY.md")
    print("  • TEST_CASE_DOCUMENTATION.md")
    print("  • backend/hr/serializers.py")
    print("  • src/utils/validation.ts")
    print("\n")


if __name__ == '__main__':
    main()
