"""
Test script for all configuration API endpoints
Run: python test_configuration_apis.py
"""
import requests
import json
from datetime import datetime

# Configuration
BASE_URL = 'http://localhost:8000/api/v1'
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'admin123'

# Colors for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
END = '\033[0m'


def print_success(message):
    print(f"{GREEN}✓ {message}{END}")


def print_error(message):
    print(f"{RED}✗ {message}{END}")


def print_info(message):
    print(f"{BLUE}ℹ {message}{END}")


def print_warning(message):
    print(f"{YELLOW}⚠ {message}{END}")


class ConfigurationAPITester:
    def __init__(self):
        self.token = None
        self.session = requests.Session()
    
    def login(self):
        """Login and get JWT token"""
        print_info("Logging in as admin...")
        try:
            response = self.session.post(
                f'{BASE_URL}/auth/login/',
                json={
                    'username': ADMIN_USERNAME,
                    'password': ADMIN_PASSWORD
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access')
                self.session.headers.update({
                    'Authorization': f'Bearer {self.token}'
                })
                print_success(f"Logged in successfully as {ADMIN_USERNAME}")
                return True
            else:
                print_error(f"Login failed: {response.status_code}")
                print(response.text)
                return False
        except Exception as e:
            print_error(f"Login error: {str(e)}")
            return False
    
    def test_system_settings(self):
        """Test System Settings API"""
        print_info("\n=== Testing System Settings API ===")
        
        # Test 1: Get grouped settings
        try:
            response = self.session.get(f'{BASE_URL}/config/system-settings/grouped/')
            if response.status_code == 200:
                data = response.json()
                print_success(f"Retrieved grouped settings: {len(data)} categories")
                print(f"  Categories: {', '.join(data.keys())}")
            else:
                print_error(f"Failed to get grouped settings: {response.status_code}")
        except Exception as e:
            print_error(f"Error getting settings: {str(e)}")
        
        # Test 2: Bulk update settings
        try:
            update_data = {
                'category': 'general',
                'settings': {
                    'hotelName': 'Bloom Addis Hotel - Updated',
                    'phone': '+251911999999'
                }
            }
            response = self.session.put(
                f'{BASE_URL}/config/system-settings/bulk_update/',
                json=update_data
            )
            if response.status_code == 200:
                data = response.json()
                print_success(f"Bulk update successful: {data['updated_count']} settings updated")
            else:
                print_error(f"Bulk update failed: {response.status_code}")
        except Exception as e:
            print_error(f"Error updating settings: {str(e)}")
    
    def test_config_backup(self):
        """Test Configuration Backup API"""
        print_info("\n=== Testing Configuration Backup API ===")
        
        # Test 1: Create backup
        try:
            backup_data = {
                'name': f'Test Backup - {datetime.now().strftime("%Y-%m-%d %H:%M")}',
                'configurations': ['System Settings', 'HR Configuration']
            }
            response = self.session.post(
                f'{BASE_URL}/config/backups/',
                json=backup_data
            )
            if response.status_code == 201:
                data = response.json()
                backup_id = data['id']
                print_success(f"Backup created: {data['name']}")
                print(f"  ID: {backup_id}, Size: {data['size_mb']} MB")
                return backup_id
            else:
                print_error(f"Backup creation failed: {response.status_code}")
                print(response.text)
                return None
        except Exception as e:
            print_error(f"Error creating backup: {str(e)}")
            return None
        
    def test_hr_configuration(self):
        """Test HR Configuration API"""
        print_info("\n=== Testing HR Configuration API ===")
        
        # Test 1: Get HR config
        try:
            response = self.session.get(f'{BASE_URL}/hr/configuration/')
            if response.status_code == 200:
                data = response.json()
                print_success("Retrieved HR configuration")
                if 'lateTime' in data:
                    print(f"  Late grace period: {data['lateTime']['gracePeriod']} minutes")
                if 'payroll' in data:
                    print(f"  Minimum wage: {data['payroll']['minimumWage']} ETB")
            else:
                print_error(f"Failed to get HR config: {response.status_code}")
        except Exception as e:
            print_error(f"Error getting HR config: {str(e)}")
        
        # Test 2: Update HR config
        try:
            update_data = {
                'lateTime': {
                    'gracePeriod': 20,
                    'deductionPerMinute': 10.00
                }
            }
            response = self.session.put(
                f'{BASE_URL}/hr/configuration/1/',
                json=update_data
            )
            if response.status_code == 200:
                print_success("HR configuration updated successfully")
            else:
                print_warning(f"HR config update returned: {response.status_code}")
                print(response.text)
        except Exception as e:
            print_error(f"Error updating HR config: {str(e)}")
    
    def test_restaurant_configuration(self):
        """Test Restaurant Configuration API"""
        print_info("\n=== Testing Restaurant Configuration API ===")
        
        # Test: Get restaurant config
        try:
            response = self.session.get(f'{BASE_URL}/restaurant/configuration/')
            if response.status_code == 200:
                data = response.json()
                print_success("Retrieved restaurant configuration")
                if 'general' in data:
                    print(f"  Restaurant: {data['general'].get('restaurantName', 'N/A')}")
                if 'operatingHours' in data:
                    print(f"  Dinner: {data['operatingHours'].get('dinnerStart', 'N/A')} - {data['operatingHours'].get('dinnerEnd', 'N/A')}")
            else:
                print_warning(f"Restaurant config returned: {response.status_code}")
                print(response.text)
        except Exception as e:
            print_error(f"Error getting restaurant config: {str(e)}")
    
    def test_frontoffice_configuration(self):
        """Test Front Office Configuration API"""
        print_info("\n=== Testing Front Office Configuration API ===")
        
        # Test: Get front office config
        try:
            response = self.session.get(f'{BASE_URL}/frontoffice/configuration/')
            if response.status_code == 200:
                data = response.json()
                print_success("Retrieved front office configuration")
                if 'checkInOut' in data:
                    print(f"  Check-in: {data['checkInOut'].get('checkInTime', 'N/A')}")
                    print(f"  Check-out: {data['checkInOut'].get('checkOutTime', 'N/A')}")
                if 'paymentDeposits' in data:
                    print(f"  Deposit rate: {data['paymentDeposits'].get('depositRate', 'N/A')}%")
            else:
                print_warning(f"Front office config returned: {response.status_code}")
                print(response.text)
        except Exception as e:
            print_error(f"Error getting front office config: {str(e)}")
    
    def run_all_tests(self):
        """Run all configuration API tests"""
        print(f"\n{BLUE}{'='*60}")
        print("Configuration API Test Suite")
        print(f"{'='*60}{END}\n")
        print(f"Base URL: {BASE_URL}")
        print(f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        
        # Login first
        if not self.login():
            print_error("\nCannot proceed without authentication. Exiting.")
            return
        
        # Run all tests
        self.test_system_settings()
        backup_id = self.test_config_backup()
        self.test_hr_configuration()
        self.test_restaurant_configuration()
        self.test_frontoffice_configuration()
        
        # Summary
        print(f"\n{BLUE}{'='*60}")
        print("Test Suite Complete")
        print(f"{'='*60}{END}\n")
        print_success("All configuration API endpoints tested!")
        
        if backup_id:
            print_info(f"\nBackup ID for testing restore: {backup_id}")
        
        print("\n" + YELLOW + "Note: Some endpoints may return 404 if migrations haven't been run." + END)
        print(YELLOW + "Run: python manage.py makemigrations && python manage.py migrate" + END)


if __name__ == '__main__':
    tester = ConfigurationAPITester()
    tester.run_all_tests()
