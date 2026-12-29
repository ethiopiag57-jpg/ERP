"""
Notification Management Views
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status
from django.core.mail import send_mail
from django.conf import settings

from .models import NotificationChannel, NotificationTemplate, NotificationLog
from .serializers import (
    NotificationChannelSerializer,
    NotificationTemplateSerializer,
    NotificationLogSerializer
)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_channels(request):
    """Get all notification channels"""
    channels = NotificationChannel.objects.all()
    serializer = NotificationChannelSerializer(channels, many=True)
    return Response({'channels': serializer.data})


@api_view(['POST'])
@permission_classes([IsAdminUser])
def toggle_channel(request, channel_id):
    """Enable/disable a notification channel"""
    try:
        channel = NotificationChannel.objects.get(channel_id=channel_id)
        channel.enabled = not channel.enabled
        channel.save()
        
        return Response({
            'success': True,
            'channel': channel_id,
            'enabled': channel.enabled
        })
    except NotificationChannel.DoesNotExist:
        return Response(
            {'error': 'Channel not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def update_channel_config(request, channel_id):
    """Update channel configuration"""
    try:
        channel = NotificationChannel.objects.get(channel_id=channel_id)
        channel.config = request.data
        channel.save()
        
        return Response({
            'success': True,
            'message': 'Configuration updated'
        })
    except NotificationChannel.DoesNotExist:
        return Response(
            {'error': 'Channel not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_templates(request):
    """Get all notification templates"""
    templates = NotificationTemplate.objects.all()
    serializer = NotificationTemplateSerializer(templates, many=True)
    return Response({'templates': serializer.data})


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_template(request, template_id):
    """Get a single template"""
    try:
        template = NotificationTemplate.objects.get(template_id=template_id)
        serializer = NotificationTemplateSerializer(template)
        return Response(serializer.data)
    except NotificationTemplate.DoesNotExist:
        return Response(
            {'error': 'Template not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def update_template(request, template_id):
    """Update a notification template"""
    try:
        template = NotificationTemplate.objects.get(template_id=template_id)
        
        if 'subject' in request.data:
            template.subject = request.data['subject']
        if 'body' in request.data:
            template.body = request.data['body']
        if 'enabled' in request.data:
            template.enabled = request.data['enabled']
        if 'channel' in request.data:
            template.channel = request.data['channel']
        
        template.save()
        
        serializer = NotificationTemplateSerializer(template)
        return Response({
            'success': True,
            'template': serializer.data
        })
    except NotificationTemplate.DoesNotExist:
        return Response(
            {'error': 'Template not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def send_test_notification(request):
    """Send a test notification"""
    template_id = request.data.get('template_id')
    channel = request.data.get('channel')
    recipient = request.data.get('recipient')
    test_data = request.data.get('test_data', {})
    
    try:
        template = NotificationTemplate.objects.get(template_id=template_id)
        
        # Replace variables in template
        subject = template.subject
        body = template.body
        for key, value in test_data.items():
            subject = subject.replace(f'{{{{{key}}}}}', str(value))
            body = body.replace(f'{{{{{key}}}}}', str(value))
        
        # Send based on channel
        if channel == 'email':
            send_mail(
                subject,
                body,
                settings.DEFAULT_FROM_EMAIL,
                [recipient],
                fail_silently=False,
            )
            
            # Log notification
            NotificationLog.objects.create(
                template=template,
                channel=channel,
                recipient=recipient,
                subject=subject,
                status='sent'
            )
            
            return Response({
                'success': True,
                'message': 'Test notification sent'
            })
        else:
            return Response(
                {'error': f'Channel {channel} not yet implemented'},
                status=status.HTTP_501_NOT_IMPLEMENTED
            )
    
    except NotificationTemplate.DoesNotExist:
        return Response(
            {'error': 'Template not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_notification_stats(request):
    """Get notification statistics"""
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    
    logs = NotificationLog.objects.all()
    if date_from:
        logs = logs.filter(sent_at__gte=date_from)
    if date_to:
        logs = logs.filter(sent_at__lte=date_to)
    
    total_sent = logs.count()
    delivered = logs.filter(status='delivered').count()
    failed = logs.filter(status='failed').count()
    opened = logs.filter(status='opened').count()
    
    delivery_rate = (delivered / total_sent * 100) if total_sent > 0 else 0
    open_rate = (opened / delivered * 100) if delivered > 0 else 0
    
    # By channel
    by_channel = {}
    for channel in ['email', 'sms', 'push', 'in_app']:
        count = logs.filter(channel=channel).count()
        if count > 0:
            by_channel[channel] = count
    
    # By template
    by_template = {}
    for log in logs.values('template__template_id', 'template__name').distinct():
        template_logs = logs.filter(template__template_id=log['template__template_id'])
        by_template[log['template__name']] = template_logs.count()
    
    return Response({
        'total_sent': total_sent,
        'delivery_rate': round(delivery_rate, 1),
        'open_rate': round(open_rate, 1),
        'failed': failed,
        'by_channel': by_channel,
        'by_template': by_template
    })
