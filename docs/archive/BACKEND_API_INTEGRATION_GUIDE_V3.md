# Backend API Integration Guide - Version 3.0 Features

## Overview

This document outlines the backend API endpoints that need to be implemented to support the new Version 3.0 admin features. Currently, the frontend components use **mock data** for demonstration. To use **real data**, the backend Django APIs must be created.

---

## 🎯 Required Backend Implementation

### Status Overview

| Feature | Frontend Status | Backend Status | Priority |
|---------|----------------|----------------|----------|
| Data Export | ✅ Complete | ❌ Need Implementation | High |
| Data Import | ✅ Complete | ❌ Need Implementation | High |
| Bulk Operations | ✅ Complete | ❌ Need Implementation | Medium |
| Notification Management | ✅ Complete | ❌ Need Implementation | Medium |

---

## 📤 1. Data Export API Endpoints

### Required Endpoints

#### 1.1 Bookings Export
```python
GET /api/v1/admin/export/bookings/
Query Parameters:
  - date_from: string (YYYY-MM-DD) - optional
  - date_to: string (YYYY-MM-DD) - optional
  - format: string (excel|csv|json) - default: excel
  
Response: Binary file download
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="bookings_2026-07-18.xlsx"
```

**Data to Export:**
- Booking ID
- Confirmation Code
- Guest Name
- Guest Email
- Guest Phone
- Room Name
- Check-in Date
- Check-out Date
- Nights
- Total Price
- Status
- Payment Status
- Created Date

#### 1.2 Guests Export
```python
GET /api/v1/admin/export/guests/
Query Parameters:
  - date_from: string - optional (registration date)
  - date_to: string - optional
  - format: string (excel|csv|json)
  
Response: Binary file download
```

**Data to Export:**
- Guest ID
- Name
- Email
- Phone
- Nationality
- Total Bookings
- Total Spent
- Registration Date
- Last Booking Date
- VIP Status

#### 1.3 Revenue Export
```python
GET /api/v1/admin/export/revenue/
Query Parameters:
  - date_from: string - optional
  - date_to: string - optional
  - format: string (excel|pdf)
  
Response: Binary file download
```

**Data to Export:**
- Date
- Total Bookings
- Room Revenue
- Restaurant Revenue
- Other Revenue
- Total Revenue
- Occupancy Rate
- Average Daily Rate

#### 1.4 Occupancy Export
```python
GET /api/v1/admin/export/occupancy/
Query Parameters:
  - date_from: string - optional
  - date_to: string - optional
  - format: string (csv|excel)
  
Response: Binary file download
```

**Data to Export:**
- Date
- Total Rooms
- Occupied Rooms
- Available Rooms
- Occupancy Percentage
- Room Type Breakdown

#### 1.5 Staff Export
```python
GET /api/v1/admin/export/staff/
Query Parameters:
  - department: string - optional
  - format: string (excel|csv)
  
Response: Binary file download
```

**Data to Export:**
- Employee ID
- Name
- Email
- Phone
- Department
- Position
- Role
- Hire Date
- Salary
- Status

#### 1.6 Restaurant Sales Export
```python
GET /api/v1/admin/export/restaurant/
Query Parameters:
  - date_from: string - optional
  - date_to: string - optional
  - format: string (excel|csv)
  
Response: Binary file download
```

**Data to Export:**
- Date
- Order Count
- Total Sales
- Top Items
- Average Order Value
- Peak Hours

#### 1.7 Audit Logs Export
```python
GET /api/v1/admin/export/audit/
Query Parameters:
  - date_from: string - optional
  - date_to: string - optional
  - user_id: integer - optional
  - action_type: string - optional
  - format: string (csv|json)
  
Response: Binary file download
```

**Data to Export:**
- Timestamp
- User
- Action
- Resource
- Details
- IP Address
- Status

#### 1.8 Financial Statement Export
```python
GET /api/v1/admin/export/financial/
Query Parameters:
  - date_from: string - required
  - date_to: string - required
  - format: string (pdf|excel)
  
Response: Binary file download (PDF preferred)
```

**Data to Export:**
- Income Statement
- Balance Sheet
- Cash Flow
- Revenue by Category
- Expenses by Category
- Profit/Loss Summary

#### 1.9 Export History
```python
GET /api/v1/admin/export/history/
Response: JSON
[
  {
    "id": 1,
    "export_type": "bookings",
    "format": "excel",
    "date_from": "2026-07-01",
    "date_to": "2026-07-31",
    "file_size": "2.4 MB",
    "created_by": "admin@hotel.com",
    "created_at": "2026-07-18T14:30:00Z",
    "download_url": "/media/exports/bookings_2026-07-18.xlsx"
  }
]
```

---

## 📥 2. Data Import API Endpoints

### Required Endpoints

#### 2.1 Import Validation
```python
POST /api/v1/admin/import/validate/
Content-Type: multipart/form-data

Request Body:
  - file: binary (Excel/CSV)
  - import_type: string (bookings|guests|rooms|staff|menu)
  
Response: JSON
{
  "valid": true,
  "row_count": 150,
  "errors": [
    {
      "row": 23,
      "field": "email",
      "message": "Invalid email format"
    }
  ],
  "warnings": [
    {
      "row": 45,
      "field": "check_in",
      "message": "Date is in the past"
    }
  ]
}
```

#### 2.2 Execute Import
```python
POST /api/v1/admin/import/execute/
Content-Type: multipart/form-data

Request Body:
  - file: binary (Excel/CSV/JSON)
  - import_type: string (bookings|guests|rooms|staff|menu)
  - skip_errors: boolean (default: false)
  
Response: JSON
{
  "success": true,
  "records_processed": 150,
  "records_imported": 145,
  "records_failed": 5,
  "errors": [
    {
      "row": 23,
      "data": {...},
      "error": "Invalid email format"
    }
  ],
  "import_id": 123
}
```

#### 2.3 Download Import Template
```python
GET /api/v1/admin/import/template/{template_type}/
Path Parameters:
  - template_type: string (bookings|guests|rooms|staff|menu)
  
Response: Binary file download (Excel template with headers)
```

#### 2.4 Import History
```python
GET /api/v1/admin/import/history/
Response: JSON
[
  {
    "id": 1,
    "import_type": "bookings",
    "file_name": "bookings_bulk.xlsx",
    "records_processed": 150,
    "records_imported": 145,
    "records_failed": 5,
    "created_by": "admin@hotel.com",
    "created_at": "2026-07-18T15:30:00Z",
    "status": "completed"
  }
]
```

---

## ⚡ 3. Bulk Operations API Endpoints

### Required Endpoints

#### 3.1 Bulk Update Status
```python
POST /api/v1/admin/bulk/update-status/
Content-Type: application/json

Request Body:
{
  "entity_type": "bookings",  // or "guests", "rooms"
  "ids": [1, 2, 3, 4, 5],
  "status": "confirmed"  // depends on entity type
}

Response: JSON
{
  "success": true,
  "updated_count": 5,
  "failed_count": 0,
  "errors": []
}
```

#### 3.2 Bulk Send Email
```python
POST /api/v1/admin/bulk/send-email/
Content-Type: application/json

Request Body:
{
  "entity_type": "bookings",  // or "guests"
  "ids": [1, 2, 3],
  "email_template": "check_in_reminder",  // or custom
  "subject": "Your stay begins tomorrow",
  "message": "Custom message...",  // optional
  "send_immediately": true
}

Response: JSON
{
  "success": true,
  "emails_sent": 3,
  "emails_failed": 0,
  "errors": []
}
```

#### 3.3 Bulk Export Selected
```python
POST /api/v1/admin/bulk/export/
Content-Type: application/json

Request Body:
{
  "entity_type": "bookings",
  "ids": [1, 2, 3, 4, 5],
  "format": "excel"  // or "csv", "json"
}

Response: Binary file download
```

#### 3.4 Bulk Cancel Bookings
```python
POST /api/v1/admin/bulk/cancel/
Content-Type: application/json

Request Body:
{
  "booking_ids": [1, 2, 3],
  "reason": "Maintenance",  // optional
  "send_notification": true,
  "refund": false
}

Response: JSON
{
  "success": true,
  "cancelled_count": 3,
  "failed_count": 0,
  "errors": []
}
```

#### 3.5 Bulk Delete
```python
POST /api/v1/admin/bulk/delete/
Content-Type: application/json

Request Body:
{
  "entity_type": "bookings",  // or "guests", "rooms"
  "ids": [1, 2, 3],
  "confirm": true  // safety check
}

Response: JSON
{
  "success": true,
  "deleted_count": 3,
  "failed_count": 0,
  "errors": []
}
```

---

## 📧 4. Notification Management API Endpoints

### Required Endpoints

#### 4.1 Get Notification Channels
```python
GET /api/v1/admin/notifications/channels/
Response: JSON
{
  "channels": [
    {
      "id": "email",
      "name": "Email Notifications",
      "enabled": true,
      "config": {
        "smtp_host": "smtp.gmail.com",
        "smtp_port": 587,
        "from_email": "noreply@bloomaddis.com"
      }
    },
    {
      "id": "sms",
      "name": "SMS Messages",
      "enabled": true,
      "config": {
        "provider": "twilio",
        "api_key": "***"
      }
    }
  ]
}
```

#### 4.2 Toggle Channel
```python
POST /api/v1/admin/notifications/channels/{channel_id}/toggle/
Response: JSON
{
  "success": true,
  "channel": "email",
  "enabled": false
}
```

#### 4.3 Update Channel Config
```python
PUT /api/v1/admin/notifications/channels/{channel_id}/config/
Content-Type: application/json

Request Body:
{
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_user": "user@gmail.com",
  "smtp_password": "app_password",
  "from_email": "noreply@bloomaddis.com"
}

Response: JSON
{
  "success": true,
  "message": "Configuration updated"
}
```

#### 4.4 Get Notification Templates
```python
GET /api/v1/admin/notifications/templates/
Response: JSON
{
  "templates": [
    {
      "id": "booking-confirmation",
      "name": "Booking Confirmation",
      "channels": ["email"],
      "trigger": "booking_created",
      "subject": "Your booking is confirmed",
      "body": "Dear {{guest_name}}...",
      "enabled": true,
      "recipients": "guest"
    }
  ]
}
```

#### 4.5 Update Template
```python
PUT /api/v1/admin/notifications/templates/{template_id}/
Content-Type: application/json

Request Body:
{
  "subject": "Updated subject",
  "body": "Updated body with {{variables}}",
  "enabled": true,
  "channels": ["email", "sms"]
}

Response: JSON
{
  "success": true,
  "template": {...}
}
```

#### 4.6 Send Test Notification
```python
POST /api/v1/admin/notifications/test/
Content-Type: application/json

Request Body:
{
  "template_id": "booking-confirmation",
  "channel": "email",
  "recipient": "test@example.com",
  "test_data": {
    "guest_name": "John Doe",
    "check_in": "2026-07-20"
  }
}

Response: JSON
{
  "success": true,
  "message": "Test notification sent"
}
```

#### 4.7 Notification Statistics
```python
GET /api/v1/admin/notifications/stats/
Query Parameters:
  - date_from: string - optional
  - date_to: string - optional
  
Response: JSON
{
  "total_sent": 1247,
  "delivery_rate": 98.3,
  "open_rate": 67.2,
  "failed": 23,
  "by_channel": {
    "email": 980,
    "sms": 250,
    "push": 17
  },
  "by_template": {
    "booking-confirmation": 450,
    "check-in-reminder": 320
  }
}
```

---

## 🔧 Implementation Guide

### Django Implementation Steps

#### Step 1: Create Export Views

```python
# backend/admin_api/views.py

from django.http import HttpResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
import pandas as pd
from io import BytesIO

@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_bookings(request):
    """Export bookings to Excel/CSV"""
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    format_type = request.GET.get('format', 'excel')
    
    # Query bookings
    bookings = Booking.objects.all()
    if date_from:
        bookings = bookings.filter(check_in__gte=date_from)
    if date_to:
        bookings = bookings.filter(check_out__lte=date_to)
    
    # Prepare data
    data = []
    for booking in bookings:
        data.append({
            'Booking ID': booking.id,
            'Confirmation Code': booking.confirmation_code,
            'Guest Name': booking.guest_name,
            'Guest Email': booking.guest_email,
            'Room': booking.room.name,
            'Check-in': booking.check_in,
            'Check-out': booking.check_out,
            'Total Price': float(booking.total_price),
            'Status': booking.status,
            'Payment Status': booking.payment_status,
        })
    
    # Create DataFrame
    df = pd.DataFrame(data)
    
    # Export based on format
    if format_type == 'excel':
        output = BytesIO()
        with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
            df.to_excel(writer, index=False, sheet_name='Bookings')
        output.seek(0)
        
        response = HttpResponse(
            output.read(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="bookings_{date.today()}.xlsx"'
        
    elif format_type == 'csv':
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="bookings_{date.today()}.csv"'
        df.to_csv(path_or_buf=response, index=False)
    
    return response
```

#### Step 2: Create Import Views

```python
@api_view(['POST'])
@permission_classes([IsAdminUser])
def import_bookings(request):
    """Import bookings from Excel/CSV"""
    file = request.FILES.get('file')
    skip_errors = request.data.get('skip_errors', False)
    
    # Read file
    if file.name.endswith('.xlsx'):
        df = pd.read_excel(file)
    elif file.name.endswith('.csv'):
        df = pd.read_csv(file)
    else:
        return Response({'error': 'Invalid file format'}, status=400)
    
    # Validate and import
    results = {
        'records_processed': 0,
        'records_imported': 0,
        'records_failed': 0,
        'errors': []
    }
    
    for index, row in df.iterrows():
        results['records_processed'] += 1
        try:
            # Validate data
            room = Room.objects.get(name=row['Room Name'])
            guest = User.objects.get(email=row['Guest Email'])
            
            # Create booking
            booking = Booking.objects.create(
                room=room,
                guest=guest,
                guest_name=row['Guest Name'],
                guest_email=row['Guest Email'],
                check_in=row['Check-in Date'],
                check_out=row['Check-out Date'],
                total_price=row['Total Price'],
                status=row['Status']
            )
            results['records_imported'] += 1
            
        except Exception as e:
            results['records_failed'] += 1
            results['errors'].append({
                'row': index + 2,
                'error': str(e)
            })
            if not skip_errors:
                break
    
    return Response(results)
```

#### Step 3: Create Bulk Operation Views

```python
@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_update_status(request):
    """Update status for multiple bookings"""
    entity_type = request.data.get('entity_type')
    ids = request.data.get('ids', [])
    new_status = request.data.get('status')
    
    if entity_type == 'bookings':
        updated = Booking.objects.filter(id__in=ids).update(status=new_status)
    elif entity_type == 'rooms':
        updated = Room.objects.filter(id__in=ids).update(status=new_status)
    
    return Response({
        'success': True,
        'updated_count': updated
    })
```

#### Step 4: Create Notification Views

```python
@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_notification_templates(request):
    """Get all notification templates"""
    templates = NotificationTemplate.objects.all()
    serializer = NotificationTemplateSerializer(templates, many=True)
    return Response({'templates': serializer.data})

@api_view(['PUT'])
@permission_classes([IsAdminUser])
def update_notification_template(request, template_id):
    """Update a notification template"""
    template = NotificationTemplate.objects.get(id=template_id)
    template.subject = request.data.get('subject', template.subject)
    template.body = request.data.get('body', template.body)
    template.enabled = request.data.get('enabled', template.enabled)
    template.save()
    
    return Response({
        'success': True,
        'template': NotificationTemplateSerializer(template).data
    })
```

#### Step 5: Add URL Patterns

```python
# backend/admin_api/urls.py

from django.urls import path
from . import views

urlpatterns = [
    # Export endpoints
    path('export/bookings/', views.export_bookings),
    path('export/guests/', views.export_guests),
    path('export/revenue/', views.export_revenue),
    path('export/history/', views.export_history),
    
    # Import endpoints
    path('import/validate/', views.validate_import),
    path('import/execute/', views.execute_import),
    path('import/template/<str:template_type>/', views.download_template),
    path('import/history/', views.import_history),
    
    # Bulk operations
    path('bulk/update-status/', views.bulk_update_status),
    path('bulk/send-email/', views.bulk_send_email),
    path('bulk/export/', views.bulk_export),
    path('bulk/cancel/', views.bulk_cancel),
    path('bulk/delete/', views.bulk_delete),
    
    # Notifications
    path('notifications/channels/', views.get_channels),
    path('notifications/channels/<str:channel_id>/toggle/', views.toggle_channel),
    path('notifications/templates/', views.get_templates),
    path('notifications/templates/<int:template_id>/', views.update_template),
    path('notifications/stats/', views.get_notification_stats),
]
```

---

## 📦 Required Python Packages

Add to `backend/requirements.txt`:

```
pandas==2.0.3
openpyxl==3.1.2
xlsxwriter==3.1.2
django-import-export==3.2.0
celery==5.3.1  # for async tasks
redis==4.6.0  # for celery broker
```

---

## 🔐 Security Considerations

1. **Authentication**: All endpoints require admin authentication
2. **File Upload Limits**: Set maximum file size (10 MB recommended)
3. **Rate Limiting**: Implement rate limiting for bulk operations
4. **Validation**: Strict input validation for imports
5. **Audit Logging**: Log all bulk operations and exports
6. **File Cleanup**: Auto-delete exported files after 24 hours

---

## ✅ Testing Checklist

- [ ] Test export with different date ranges
- [ ] Test export with large datasets (1000+ records)
- [ ] Test import validation with invalid data
- [ ] Test import with duplicate entries
- [ ] Test bulk operations with 100+ items
- [ ] Test notification sending
- [ ] Test file download speeds
- [ ] Test concurrent operations

---

## 📝 Next Steps

1. **Phase 1**: Implement Export APIs (Priority: High)
2. **Phase 2**: Implement Import APIs (Priority: High)
3. **Phase 3**: Implement Bulk Operations (Priority: Medium)
4. **Phase 4**: Implement Notifications (Priority: Medium)
5. **Phase 5**: Testing and Optimization
6. **Phase 6**: Documentation and Training

---

**Document Version:** 1.0  
**Last Updated:** July 18, 2026  
**Status:** Backend Implementation Required  
