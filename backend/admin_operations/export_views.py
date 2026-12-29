"""
Export Views - Data export functionality
"""
import csv
import io
import json
from datetime import datetime, date
from io import BytesIO

from django.http import HttpResponse
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from bookings.models import Booking
from accounts.models import User
from rooms.models import Room
from hr.models import Employee
from restaurant.models import Order, MenuItem
from .models import ExportHistory


def get_file_size(bytes_count):
    """Convert bytes to human-readable format"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if bytes_count < 1024.0:
            return f"{bytes_count:.1f} {unit}"
        bytes_count /= 1024.0
    return f"{bytes_count:.1f} TB"


def _build_export_response(data, sheet_name, format_type, base_name):
    """Generate Excel, CSV, or JSON response without requiring pandas"""
    today_str = date.today().strftime('%Y-%m-%d')
    if format_type == 'excel':
        try:
            import openpyxl
            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = sheet_name
            if data:
                headers = list(data[0].keys())
                ws.append(headers)
                for item in data:
                    ws.append([item.get(h, '') for h in headers])
            output = BytesIO()
            wb.save(output)
            output.seek(0)
            content = output.read()
            response = HttpResponse(
                content,
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            response['Content-Disposition'] = f'attachment; filename="{base_name}_{today_str}.xlsx"'
            return response, content
        except Exception:
            # Fallback to CSV if openpyxl fails
            format_type = 'csv'

    if format_type == 'json':
        content = json.dumps(data, indent=2, default=str).encode('utf-8')
        response = HttpResponse(content, content_type='application/json')
        response['Content-Disposition'] = f'attachment; filename="{base_name}_{today_str}.json"'
        return response, content

    # Default to CSV
    output = io.StringIO()
    if data:
        writer = csv.DictWriter(output, fieldnames=list(data[0].keys()))
        writer.writeheader()
        writer.writerows(data)
    content = output.getvalue().encode('utf-8')
    response = HttpResponse(content, content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="{base_name}_{today_str}.csv"'
    return response, content


@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_bookings(request):
    """Export bookings to Excel/CSV"""
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    format_type = request.GET.get('format', 'excel')
    
    # Query bookings
    bookings = Booking.objects.select_related('room', 'guest').all()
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
            'Guest Phone': booking.guest_phone,
            'Room': booking.room.name if booking.room else 'N/A',
            'Check-in': booking.check_in.strftime('%Y-%m-%d') if booking.check_in else '',
            'Check-out': booking.check_out.strftime('%Y-%m-%d') if booking.check_out else '',
            'Nights': booking.nights,
            'Price/Night': float(booking.price_per_night or 0),
            'Total Price': float(booking.total_price or 0),
            'Adults': booking.adults,
            'Kids': booking.kids,
            'Status': booking.status,
            'Payment Status': booking.payment_status,
            'Special Requests': booking.special_requests or '',
            'Created At': booking.created_at.strftime('%Y-%m-%d %H:%M') if booking.created_at else '',
        })
    
    response, content = _build_export_response(data, 'Bookings', format_type, 'bookings')
    
    # Log export
    ExportHistory.objects.create(
        export_type='bookings',
        format=format_type,
        date_from=date_from,
        date_to=date_to,
        file_size=get_file_size(len(content)),
        record_count=len(data),
        created_by=request.user
    )
    
    return response


@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_guests(request):
    """Export guest database"""
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    format_type = request.GET.get('format', 'excel')
    
    # Query guests
    guests = User.objects.filter(role='guest')
    if date_from:
        guests = guests.filter(created_at__gte=date_from)
    if date_to:
        guests = guests.filter(created_at__lte=date_to)
    
    # Prepare data
    data = []
    for guest in guests:
        bookings = Booking.objects.filter(guest=guest)
        data.append({
            'Guest ID': guest.id,
            'Name': guest.name,
            'Email': guest.email,
            'Phone': guest.phone or '',
            'Nationality': guest.nationality or '',
            'Total Bookings': bookings.count(),
            'Total Spent': float(sum(b.total_price or 0 for b in bookings)),
            'Registration Date': guest.created_at.strftime('%Y-%m-%d') if guest.created_at else '',
            'Last Booking': bookings.last().created_at.strftime('%Y-%m-%d') if bookings.exists() and bookings.last().created_at else 'N/A',
        })
    
    response, content = _build_export_response(data, 'Guests', format_type, 'guests')
    
    ExportHistory.objects.create(
        export_type='guests',
        format=format_type,
        date_from=date_from,
        date_to=date_to,
        file_size=get_file_size(len(content)),
        record_count=len(data),
        created_by=request.user
    )
    
    return response


@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_revenue(request):
    """Export revenue report"""
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    format_type = request.GET.get('format', 'excel')
    
    # Query bookings for revenue
    bookings = Booking.objects.filter(payment_status='paid')
    if date_from:
        bookings = bookings.filter(created_at__gte=date_from)
    if date_to:
        bookings = bookings.filter(created_at__lte=date_to)
    
    # Group by date
    revenue_by_date = {}
    for booking in bookings:
        date_key = booking.created_at.date() if booking.created_at else date.today()
        if date_key not in revenue_by_date:
            revenue_by_date[date_key] = {
                'date': date_key.strftime('%Y-%m-%d'),
                'bookings': 0,
                'room_revenue': 0.0,
                'total_revenue': 0.0,
            }
        revenue_by_date[date_key]['bookings'] += 1
        revenue_by_date[date_key]['room_revenue'] += float(booking.total_price or 0)
        revenue_by_date[date_key]['total_revenue'] += float(booking.total_price or 0)
    
    data = sorted(revenue_by_date.values(), key=lambda x: x['date'])
    response, content = _build_export_response(data, 'Revenue', format_type, 'revenue')
    
    ExportHistory.objects.create(
        export_type='revenue',
        format=format_type,
        date_from=date_from,
        date_to=date_to,
        file_size=get_file_size(len(content)),
        record_count=len(data),
        created_by=request.user
    )
    
    return response


@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_staff(request):
    """Export staff records"""
    format_type = request.GET.get('format', 'excel')
    department = request.GET.get('department')
    
    # Query employees
    employees = Employee.objects.select_related('department', 'position').all()
    if department:
        employees = employees.filter(department__name=department)
    
    # Prepare data
    data = []
    for emp in employees:
        data.append({
            'Employee ID': emp.employee_id,
            'Name': emp.name,
            'Email': emp.email or '',
            'Phone': emp.phone or '',
            'Department': emp.department.name if emp.department else 'N/A',
            'Position': emp.position.title if emp.position else 'N/A',
            'Hire Date': emp.hire_date.strftime('%Y-%m-%d') if emp.hire_date else 'N/A',
            'Employment Type': emp.employment_type or '',
            'Status': emp.status or '',
        })
    
    response, content = _build_export_response(data, 'Staff', format_type, 'staff')
    
    ExportHistory.objects.create(
        export_type='staff',
        format=format_type,
        file_size=get_file_size(len(content)),
        record_count=len(data),
        created_by=request.user
    )
    
    return response


@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_restaurant(request):
    """Export restaurant sales"""
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    format_type = request.GET.get('format', 'excel')
    
    # Query orders
    orders = Order.objects.all()
    if date_from:
        orders = orders.filter(created_at__gte=date_from)
    if date_to:
        orders = orders.filter(created_at__lte=date_to)
    
    # Prepare data
    data = []
    for order in orders:
        data.append({
            'Order ID': order.id,
            'Date': order.created_at.strftime('%Y-%m-%d %H:%M') if order.created_at else '',
            'Table': order.table.number if order.table else 'Takeout',
            'Customer': order.customer_name or '',
            'Items': order.items.count(),
            'Subtotal': float(order.subtotal or 0),
            'Tax': float(order.tax or 0),
            'Total': float(order.total or 0),
            'Status': order.status or '',
            'Payment Method': order.payment_method or '',
        })
    
    response, content = _build_export_response(data, 'Restaurant Sales', format_type, 'restaurant_sales')
    
    ExportHistory.objects.create(
        export_type='restaurant',
        format=format_type,
        date_from=date_from,
        date_to=date_to,
        file_size=get_file_size(len(content)),
        record_count=len(data),
        created_by=request.user
    )
    
    return response


@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_history(request):
    """Get export history"""
    history = ExportHistory.objects.filter(created_by=request.user)[:20]
    
    data = [{
        'id': h.id,
        'export_type': h.export_type,
        'format': h.format,
        'date_from': h.date_from,
        'date_to': h.date_to,
        'file_size': h.file_size,
        'record_count': h.record_count,
        'created_at': h.created_at.isoformat() if h.created_at else None,
        'download_url': h.file_path.url if h.file_path else None,
    } for h in history]
    
    return Response(data)
