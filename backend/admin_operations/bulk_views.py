"""
Bulk Operations Views
"""
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status

from bookings.models import Booking
from accounts.models import User
from rooms.models import Room
from .models import BulkOperationLog
from django.core.mail import send_mail
from django.conf import settings


@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_update_status(request):
    """Update status for multiple entities"""
    entity_type = request.data.get('entity_type')
    ids = request.data.get('ids', [])
    new_status = request.data.get('status')
    
    if not ids or not new_status:
        return Response(
            {'error': 'Missing required fields'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    success_count = 0
    failed_count = 0
    errors = []
    
    try:
        if entity_type == 'bookings':
            for booking_id in ids:
                try:
                    booking = Booking.objects.get(id=booking_id)
                    booking.status = new_status
                    booking.save()
                    success_count += 1
                except Booking.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Booking {booking_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Booking {booking_id}: {str(e)}")
        
        elif entity_type == 'rooms':
            for room_id in ids:
                try:
                    room = Room.objects.get(id=room_id)
                    room.is_available = (new_status == 'available')
                    room.save()
                    success_count += 1
                except Room.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Room {room_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Room {room_id}: {str(e)}")
        
        elif entity_type == 'guests':
            # Guest status update could mean activating/deactivating accounts
            for user_id in ids:
                try:
                    user = User.objects.get(id=user_id, role='guest')
                    user.is_active = (new_status == 'active')
                    user.save()
                    success_count += 1
                except User.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Guest {user_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Guest {user_id}: {str(e)}")
        
        # Log operation
        BulkOperationLog.objects.create(
            operation_type='update_status',
            entity_type=entity_type,
            entity_ids=ids,
            success_count=success_count,
            failed_count=failed_count,
            details={'new_status': new_status, 'errors': errors},
            created_by=request.user
        )
        
        return Response({
            'success': True,
            'updated_count': success_count,
            'failed_count': failed_count,
            'errors': errors
        })
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_send_email(request):
    """Send emails to multiple entities"""
    entity_type = request.data.get('entity_type')
    ids = request.data.get('ids', [])
    email_template = request.data.get('email_template', 'custom')
    subject = request.data.get('subject', '')
    message = request.data.get('message', '')
    
    if not ids or not subject:
        return Response(
            {'error': 'Missing required fields'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    success_count = 0
    failed_count = 0
    errors = []
    
    try:
        if entity_type == 'bookings':
            for booking_id in ids:
                try:
                    booking = Booking.objects.get(id=booking_id)
                    send_mail(
                        subject,
                        message,
                        settings.DEFAULT_FROM_EMAIL,
                        [booking.guest_email],
                        fail_silently=False,
                    )
                    success_count += 1
                except Booking.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Booking {booking_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Booking {booking_id}: {str(e)}")
        
        elif entity_type == 'guests':
            for user_id in ids:
                try:
                    user = User.objects.get(id=user_id, role='guest')
                    send_mail(
                        subject,
                        message,
                        settings.DEFAULT_FROM_EMAIL,
                        [user.email],
                        fail_silently=False,
                    )
                    success_count += 1
                except User.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Guest {user_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Guest {user_id}: {str(e)}")
        
        # Log operation
        BulkOperationLog.objects.create(
            operation_type='send_email',
            entity_type=entity_type,
            entity_ids=ids,
            success_count=success_count,
            failed_count=failed_count,
            details={'subject': subject, 'template': email_template, 'errors': errors},
            created_by=request.user
        )
        
        return Response({
            'success': True,
            'emails_sent': success_count,
            'emails_failed': failed_count,
            'errors': errors
        })
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_cancel(request):
    """Cancel multiple bookings"""
    booking_ids = request.data.get('booking_ids', [])
    reason = request.data.get('reason', '')
    send_notification = request.data.get('send_notification', True)
    refund = request.data.get('refund', False)
    
    if not booking_ids:
        return Response(
            {'error': 'No booking IDs provided'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    success_count = 0
    failed_count = 0
    errors = []
    
    for booking_id in booking_ids:
        try:
            booking = Booking.objects.get(id=booking_id)
            booking.status = 'cancelled'
            if refund:
                booking.payment_status = 'refunded'
            booking.save()
            
            # Send notification
            if send_notification:
                try:
                    send_mail(
                        'Booking Cancellation',
                        f'Your booking {booking.confirmation_code} has been cancelled. Reason: {reason}',
                        settings.DEFAULT_FROM_EMAIL,
                        [booking.guest_email],
                        fail_silently=True,
                    )
                except:
                    pass  # Don't fail if email fails
            
            success_count += 1
        except Booking.DoesNotExist:
            failed_count += 1
            errors.append(f"Booking {booking_id} not found")
        except Exception as e:
            failed_count += 1
            errors.append(f"Booking {booking_id}: {str(e)}")
    
    # Log operation
    BulkOperationLog.objects.create(
        operation_type='cancel',
        entity_type='bookings',
        entity_ids=booking_ids,
        success_count=success_count,
        failed_count=failed_count,
        details={'reason': reason, 'refund': refund, 'errors': errors},
        created_by=request.user
    )
    
    return Response({
        'success': True,
        'cancelled_count': success_count,
        'failed_count': failed_count,
        'errors': errors
    })


@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_delete(request):
    """Delete multiple entities"""
    entity_type = request.data.get('entity_type')
    ids = request.data.get('ids', [])
    confirm = request.data.get('confirm', False)
    
    if not confirm:
        return Response(
            {'error': 'Confirmation required for bulk delete'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if not ids:
        return Response(
            {'error': 'No IDs provided'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    success_count = 0
    failed_count = 0
    errors = []
    
    try:
        if entity_type == 'bookings':
            for booking_id in ids:
                try:
                    booking = Booking.objects.get(id=booking_id)
                    booking.delete()
                    success_count += 1
                except Booking.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Booking {booking_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Booking {booking_id}: {str(e)}")
        
        elif entity_type == 'rooms':
            for room_id in ids:
                try:
                    room = Room.objects.get(id=room_id)
                    room.delete()
                    success_count += 1
                except Room.DoesNotExist:
                    failed_count += 1
                    errors.append(f"Room {room_id} not found")
                except Exception as e:
                    failed_count += 1
                    errors.append(f"Room {room_id}: {str(e)}")
        
        # Log operation
        BulkOperationLog.objects.create(
            operation_type='delete',
            entity_type=entity_type,
            entity_ids=ids,
            success_count=success_count,
            failed_count=failed_count,
            details={'errors': errors},
            created_by=request.user
        )
        
        return Response({
            'success': True,
            'deleted_count': success_count,
            'failed_count': failed_count,
            'errors': errors
        })
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
