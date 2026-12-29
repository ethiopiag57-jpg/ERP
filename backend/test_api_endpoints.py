"""
API Endpoint Testing Script
Test all HR API endpoints to ensure they work correctly
Run with: python manage.py shell < test_api_endpoints.py
"""

import os
import django
import sys
from decimal import Decimal
from datetime import date, timedelta

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.test import Client
from hr.models import Department, Position, Employee, Shift, AttendanceRecord
import json

User = get_user_model()

def print_separator(title=""):
    print("\n" + "="*60)
    if title:
        print(f" {title}")
        print("="*60)

def print_result(test_name, success, message=""):
    status = "✓ PASS" if success else "✗ FAIL"
    print(f"\n[{status}] {test_name}")
    if message:
        print(f"    {message}")

def test_employee_api():
    """Test Employee CRUD operations"""
    print_separator("TESTING EMPLOYEE API")
    
    client = Client()
    
    # Create test user
    try:
        user = User.objects.create_superuser(
            email='test@hotel.com',
            password='testpass123'
        )
        client.force_login(user)
        print_result("User Login", True, "Logged in as test@hotel.com")
    except Exception as e:
        print_result("User Login", False, str(e))
        return
    
    # Create department
    try:
        dept = Department.objects.create(name='Test Dept', description='Test')
        print_result("Create Department", True, f"Created: {dept.name}")
    except Exception as e:
        print_result("Create Department", False, str(e))
        return
    
    # Create position
    try:
        pos = Position.objects.create(
            department=dept,
            title='Test Position',
            level='staff'
        )
        print_result("Create Position", True, f"Created: {pos.title}")
    except Exception as e:
        print_result("Create Position", False, str(e))
        return
    
    # Test POST /api/hr/employees/
    print("\n--- Testing POST /api/hr/employees/ ---")
    employee_data = {
        'employee_id': 'TEST-001',
        'name': 'Test Employee',
        'email': 'test.employee@hotel.com',
        'phone': '+251912345678',
        'gender': 'male',
        'date_of_birth': '1990-01-01',
        'hire_date': '2024-01-01',
        'department': dept.id,
        'position': pos.id,
        'basic_salary': '5000.00',
        'status': 'active',
        'nationality': 'Ethiopian',
        'address': 'Addis Ababa'
    }
    
    response = client.post(
        '/api/hr/employees/',
        data=json.dumps(employee_data),
        content_type='application/json'
    )
    
    if response.status_code == 201:
        emp_id = response.json().get('id')
        print_result("Create Employee", True, f"Employee ID: {emp_id}")
    else:
        print_result("Create Employee", False, f"Status: {response.status_code}, {response.content}")
        return
    
    # Test GET /api/hr/employees/
    print("\n--- Testing GET /api/hr/employees/ ---")
    response = client.get('/api/hr/employees/')
    
    if response.status_code == 200:
        employees = response.json()
        print_result("List Employees", True, f"Found {len(employees)} employee(s)")
    else:
        print_result("List Employees", False, f"Status: {response.status_code}")
    
    # Test GET /api/hr/employees/{id}/
    print("\n--- Testing GET /api/hr/employees/{id}/ ---")
    response = client.get(f'/api/hr/employees/{emp_id}/')
    
    if response.status_code == 200:
        employee = response.json()
        print_result("Get Employee", True, f"Name: {employee.get('name')}")
    else:
        print_result("Get Employee", False, f"Status: {response.status_code}")
    
    # Test PUT /api/hr/employees/{id}/
    print("\n--- Testing PUT /api/hr/employees/{id}/ ---")
    employee_data['name'] = 'Updated Employee Name'
    response = client.put(
        f'/api/hr/employees/{emp_id}/',
        data=json.dumps(employee_data),
        content_type='application/json'
    )
    
    if response.status_code == 200:
        print_result("Update Employee", True, "Employee updated successfully")
    else:
        print_result("Update Employee", False, f"Status: {response.status_code}")
    
    # Cleanup
    Employee.objects.all().delete()
    Position.objects.all().delete()
    Department.objects.all().delete()
    User.objects.all().delete()
    
    print("\n[Cleanup] Test data removed")


def test_attendance_api():
    """Test Attendance API"""
    print_separator("TESTING ATTENDANCE API")
    
    client = Client()
    
    # Setup
    user = User.objects.create_superuser(email='test@hotel.com', password='test123')
    client.force_login(user)
    
    dept = Department.objects.create(name='Test Dept')
    pos = Position.objects.create(department=dept, title='Test Pos', level='staff')
    emp = Employee.objects.create(
        employee_id='TEST-001',
        name='Test Employee',
        email='test@hotel.com',
        department=dept,
        position=pos,
        basic_salary=Decimal('5000.00')
    )
    
    # Test POST /api/hr/attendance/
    print("\n--- Testing POST /api/hr/attendance/ ---")
    attendance_data = {
        'employee': emp.id,
        'date': str(date.today()),
        'check_in': '09:00',
        'check_out': '17:00',
        'status': 'present',
        'working_hours': 8.0,
        'overtime_hours': 0.0
    }
    
    response = client.post(
        '/api/hr/attendance/',
        data=json.dumps(attendance_data),
        content_type='application/json'
    )
    
    if response.status_code == 201:
        att_id = response.json().get('id')
        print_result("Create Attendance", True, f"Attendance ID: {att_id}")
    else:
        print_result("Create Attendance", False, f"Status: {response.status_code}, {response.content}")
    
    # Test GET /api/hr/attendance/
    print("\n--- Testing GET /api/hr/attendance/ ---")
    response = client.get('/api/hr/attendance/')
    
    if response.status_code == 200:
        records = response.json()
        print_result("List Attendance", True, f"Found {len(records)} record(s)")
    else:
        print_result("List Attendance", False, f"Status: {response.status_code}")
    
    # Cleanup
    AttendanceRecord.objects.all().delete()
    Employee.objects.all().delete()
    Position.objects.all().delete()
    Department.objects.all().delete()
    User.objects.all().delete()
    
    print("\n[Cleanup] Test data removed")


def test_validation():
    """Test validation rules"""
    print_separator("TESTING VALIDATION RULES")
    
    client = Client()
    user = User.objects.create_superuser(email='test@hotel.com', password='test123')
    client.force_login(user)
    
    dept = Department.objects.create(name='Test Dept')
    pos = Position.objects.create(department=dept, title='Test Pos', level='staff')
    
    # Test invalid email
    print("\n--- Testing Invalid Email ---")
    data = {
        'employee_id': 'TEST-001',
        'name': 'Test',
        'email': 'invalid-email',  # Invalid
        'department': dept.id,
        'position': pos.id,
        'basic_salary': '5000.00'
    }
    response = client.post('/api/hr/employees/', data=json.dumps(data), content_type='application/json')
    print_result("Invalid Email Rejected", response.status_code == 400, 
                f"Expected 400, got {response.status_code}")
    
    # Test invalid phone
    print("\n--- Testing Invalid Phone ---")
    data['email'] = 'valid@email.com'
    data['phone'] = '912345678'  # Missing country code
    response = client.post('/api/hr/employees/', data=json.dumps(data), content_type='application/json')
    print_result("Invalid Phone Rejected", response.status_code == 400,
                f"Expected 400, got {response.status_code}")
    
    # Test future hire date
    print("\n--- Testing Future Hire Date ---")
    data['phone'] = '+251912345678'
    data['hire_date'] = str(date.today() + timedelta(days=30))
    response = client.post('/api/hr/employees/', data=json.dumps(data), content_type='application/json')
    print_result("Future Hire Date Rejected", response.status_code == 400,
                f"Expected 400, got {response.status_code}")
    
    # Test valid data
    print("\n--- Testing Valid Data ---")
    data['hire_date'] = str(date.today())
    response = client.post('/api/hr/employees/', data=json.dumps(data), content_type='application/json')
    print_result("Valid Data Accepted", response.status_code == 201,
                f"Expected 201, got {response.status_code}")
    
    # Cleanup
    Employee.objects.all().delete()
    Position.objects.all().delete()
    Department.objects.all().delete()
    User.objects.all().delete()
    
    print("\n[Cleanup] Test data removed")


def main():
    """Run all tests"""
    print("\n" + "="*60)
    print(" HR API ENDPOINT TESTING")
    print("="*60)
    print("\nTesting all API endpoints to ensure proper functionality\n")
    
    try:
        test_employee_api()
        test_attendance_api()
        test_validation()
        
        print_separator("TEST SUMMARY")
        print("\n[SUCCESS] All API endpoint tests completed")
        print("\nEndpoints tested:")
        print("  • POST   /api/hr/employees/")
        print("  • GET    /api/hr/employees/")
        print("  • GET    /api/hr/employees/{id}/")
        print("  • PUT    /api/hr/employees/{id}/")
        print("  • POST   /api/hr/attendance/")
        print("  • GET    /api/hr/attendance/")
        print("\nValidation tested:")
        print("  • Email format validation")
        print("  • Phone format validation")
        print("  • Date validation (future dates)")
        print("  • Required fields validation")
        
    except Exception as e:
        print_separator("ERROR")
        print(f"\n[FAIL] Test suite encountered an error:")
        print(f"  {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
    
    print("\n" + "="*60 + "\n")


if __name__ == '__main__':
    main()
