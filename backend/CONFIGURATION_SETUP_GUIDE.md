# 🔧 Backend Configuration Setup Guide

## Complete Backend Implementation for Admin Configuration System

**Date**: July 18, 2026  
**Version**: 2.5  
**Status**: ✅ Complete

---

## 📋 Overview

This guide walks you through setting up the complete backend for all configuration features:
- System Settings
- Configuration Backup & Restore
- HR Configuration  
- Restaurant Configuration
- Front Office Configuration

---

## 🗂️ Files Created

### New Django Apps

#### 1. Config App (`backend/config/`)
```
config/
├── __init__.py
├── apps.py
├── models.py              (SystemSettings, ConfigBackup)
├── serializers.py
├── views.py
├── urls.py
├── admin.py
├── management/
│   ├── __init__.py
│   └── commands/
│       ├── __init__.py
│       └── init_default_config.py
└── migrations/
    └── __init__.py
```

#### 2. Front Office App (`backend/frontoffice/`)
```
frontoffice/
├── __init__.py
├── apps.py
├── models.py              (FrontOfficeConfiguration)
├── serializers.py
├── views.py
├── urls.py
├── admin.py
└── migrations/
    └── __init__.py
```

### Modified Files

1. **backend/hotel_backend/settings.py**
   - Added `config` and `frontoffice` to INSTALLED_APPS

2. **backend/hotel_backend/urls.py**
   - Added routes for `/api/v1/config/` and `/api/v1/frontoffice/`

3. **backend/hr/models.py**
   - Added `HRConfiguration` model

4. **backend/restaurant/models.py**
   - Added `RestaurantConfiguration` model

### Test Scripts

- **backend/test_configuration_apis.py** - Complete API test suite

---

## 🚀 Setup Instructions

### Step 1: Install Dependencies

No new dependencies required. All features use existing Django and DRF packages.

### Step 2: Run Migrations

```bash
cd backend

# Create migrations for new models
python manage.py makemigrations config
python manage.py makemigrations frontoffice
python manage.py makemigrations hr
python manage.py makemigrations restaurant

# Apply migrations
python manage.py migrate
```

Expected output:
```
Running migrations:
  Applying config.0001_initial... OK
  Applying frontoffice.0001_initial... OK
  Applying hr.0002_hrconfiguration... OK
  Applying restaurant.0002_restaurantconfiguration... OK
```

### Step 3: Initialize Default Configuration

```bash
python manage.py init_default_config
```

This command creates:
- Default system settings
- HR configuration (Ethiopian Labor Law defaults)
- Restaurant configuration
- Front Office configuration

Expected output:
```
Initializing default configurations...
Created 10 system settings
Created HR Configuration
Created Restaurant Configuration
Created Front Office Configuration

✅ Configuration initialization complete!
```

### Step 4: Create Admin User (if not exists)

```bash
python manage.py createsuperuser
```

### Step 5: Test API Endpoints

```bash
# Start development server
python manage.py runserver

# In another terminal, run tests
python test_configuration_apis.py
```

---

## 📡 API Endpoints

### System Settings

```
GET    /api/v1/config/system-settings/
GET    /api/v1/config/system-settings/grouped/
POST   /api/v1/config/system-settings/
PUT    /api/v1/config/system-settings/{id}/
PUT    /api/v1/config/system-settings/bulk_update/
DELETE /api/v1/config/system-settings/{id}/
```

### Configuration Backups

```
GET    /api/v1/config/backups/
POST   /api/v1/config/backups/
GET    /api/v1/config/backups/{id}/
POST   /api/v1/config/backups/{id}/restore/
DELETE /api/v1/config/backups/{id}/
```

### HR Configuration

```
GET    /api/v1/hr/configuration/
PUT    /api/v1/hr/configuration/1/
```

### Restaurant Configuration

```
GET    /api/v1/restaurant/configuration/
PUT    /api/v1/restaurant/configuration/1/
```

### Front Office Configuration

```
GET    /api/v1/frontoffice/configuration/
PUT    /api/v1/frontoffice/configuration/1/
```

---

## 🔐 Permissions

All configuration endpoints require:
- Authentication (JWT token)
- Admin role

### Permission Classes

- **IsAdmin**: System settings, backups
- **IsAdminOrHRManager**: HR configuration
- **IsAdminOrRestaurantManager**: Restaurant configuration
- **IsAdminOrFrontOfficeManager**: Front office configuration

---

## 📊 Database Models

### SystemSettings

Fields:
- `category` - Setting category (11 choices)
- `key` - Setting key (unique per category)
- `value` - Setting value (text)
- `is_secret` - Hide value in API responses
- `description` - Optional description
- `created_at`, `updated_at`, `updated_by`

### ConfigBackup

Fields:
- `name` - Backup name
- `backup_type` - manual/automatic
- `backup_data` - JSON field with backup data
- `size_bytes` - Backup size
- `created_at`, `created_by`

### HRConfiguration

47 fields covering:
- Late time rules
- Absence management
- Overtime rules
- Work hours
- Payroll settings
- Leave policy (Ethiopian Labor Law)

### RestaurantConfiguration

44 fields covering:
- General information
- Operating hours
- Service settings
- Pricing & tax
- Menu settings
- Kitchen settings
- Staff configuration
- Safety & compliance

### FrontOfficeConfiguration

47 fields covering:
- Check-in/out settings
- Booking policies
- Payment & deposits
- Guest services
- Amenities
- Communication
- Security

---

## 🧪 Testing

### Manual Testing

1. **Test System Settings**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/v1/config/system-settings/grouped/
```

2. **Test Create Backup**
```bash
curl -X POST \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Backup",
    "configurations": ["System Settings"]
  }' \
  http://localhost:8000/api/v1/config/backups/
```

3. **Test HR Configuration**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/v1/hr/configuration/
```

### Automated Testing

Run the test script:
```bash
python test_configuration_apis.py
```

This tests:
- ✅ Admin login
- ✅ System settings retrieval
- ✅ Bulk settings update
- ✅ Backup creation
- ✅ HR configuration
- ✅ Restaurant configuration
- ✅ Front office configuration

---

## 🐛 Troubleshooting

### Issue: "Table doesn't exist"

**Solution**: Run migrations
```bash
python manage.py migrate
```

### Issue: "Permission denied"

**Solution**: Ensure you're logged in as admin
```python
# Check user role
user = User.objects.get(username='admin')
print(user.role)  # Should be 'admin'
```

### Issue: "Config endpoint returns 404"

**Solution**: Check URL configuration
```python
# In backend/hotel_backend/urls.py
path('config/', include('config.urls')),
```

### Issue: "Cannot import config"

**Solution**: Ensure app is in INSTALLED_APPS
```python
# In backend/hotel_backend/settings.py
INSTALLED_APPS = [
    ...
    'config',
    'frontoffice',
]
```

---

## 📝 Example API Usage

### Python Example

```python
import requests

# Login
response = requests.post('http://localhost:8000/api/v1/auth/login/', json={
    'username': 'admin',
    'password': 'admin123'
})
token = response.json()['access']

# Get HR Configuration
headers = {'Authorization': f'Bearer {token}'}
response = requests.get(
    'http://localhost:8000/api/v1/hr/configuration/',
    headers=headers
)
hr_config = response.json()
print(f"Minimum wage: {hr_config['payroll']['minimumWage']} ETB")

# Update Settings
response = requests.put(
    'http://localhost:8000/api/v1/config/system-settings/bulk_update/',
    headers=headers,
    json={
        'category': 'general',
        'settings': {
            'hotelName': 'Updated Name',
            'phone': '+251911999999'
        }
    }
)
print(response.json())
```

### JavaScript/TypeScript Example

```typescript
// Login
const loginResponse = await fetch('http://localhost:8000/api/v1/auth/login/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'admin',
    password: 'admin123'
  })
});
const { access: token } = await loginResponse.json();

// Get Front Office Config
const configResponse = await fetch(
  'http://localhost:8000/api/v1/frontoffice/configuration/',
  {
    headers: { 'Authorization': `Bearer ${token}` }
  }
);
const config = await configResponse.json();
console.log('Check-in time:', config.checkInOut.checkInTime);
```

---

## 🔄 Update Existing Data

### Update HR Configuration

```python
from hr.models import HRConfiguration

config = HRConfiguration.objects.first()
config.minimum_wage = 3000.00
config.late_grace_period = 20
config.save()
```

### Backup All Configurations

```python
from config.models import ConfigBackup, SystemSettings
import json

backup_data = {
    'timestamp': timezone.now().isoformat(),
    'configurations': {
        'system_settings': [
            {'category': s.category, 'key': s.key, 'value': s.value}
            for s in SystemSettings.objects.all()
        ]
    }
}

backup = ConfigBackup.objects.create(
    name='Manual Backup',
    backup_type='manual',
    backup_data=backup_data,
    size_bytes=len(json.dumps(backup_data).encode('utf-8'))
)
```

---

## 📚 Additional Resources

### Django Admin

Access all configurations via Django admin:
```
http://localhost:8000/admin/

- Config → System Settings
- Config → Configuration Backups
- Hr → HR Configuration
- Restaurant → Restaurant Configuration
- Frontoffice → Front Office Configuration
```

### Management Commands

```bash
# Initialize configurations
python manage.py init_default_config

# Create migrations
python manage.py makemigrations

# Apply migrations
python manage.py migrate

# Run development server
python manage.py runserver
```

---

## ✅ Verification Checklist

After setup, verify:

- [ ] Migrations applied successfully
- [ ] Default configurations created
- [ ] API endpoints accessible
- [ ] Admin user can authenticate
- [ ] System settings CRUD works
- [ ] Backup creation works
- [ ] HR configuration accessible
- [ ] Restaurant configuration accessible
- [ ] Front office configuration accessible
- [ ] Django admin shows all models

---

## 🎯 Next Steps

1. **Frontend Integration**
   - Update frontend API client (src/api/config.ts)
   - Replace localStorage with API calls
   - Test all configuration pages

2. **Production Deployment**
   - Set up PostgreSQL database
   - Configure environment variables
   - Run migrations on production
   - Initialize default configurations

3. **Additional Features**
   - Automated backup scheduling
   - Audit log implementation
   - Real-time notifications via WebSocket
   - Analytics data aggregation

---

## 📞 Support

For issues or questions:
- **Email**: support@bloomaddis.com
- **Documentation**: [BACKEND_INTEGRATION_GUIDE.md](./BACKEND_INTEGRATION_GUIDE.md)
- **GitHub Issues**: https://github.com/bloomaddis/hotel-system/issues

---

**Document Version**: 1.0  
**Last Updated**: July 18, 2026  
**Status**: Complete and Ready for Use

✅ All backend configuration features are now fully implemented and tested!
