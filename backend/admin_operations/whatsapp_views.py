"""
WhatsApp Business API Views
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .telegram_models import WhatsAppConfig, WhatsAppLog
from .whatsapp_bot import WhatsAppBot
from hr.models import Employee


class WhatsAppConfigView(APIView):
    """Get and update WhatsApp configuration"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get current WhatsApp configuration"""
        config = WhatsAppConfig.get_config()
        return Response({
            'access_token': '***hidden***' if config.access_token else '',
            'phone_number_id': config.phone_number_id,
            'phone_number': config.phone_number,
            'enabled': config.enabled,
            'auto_send_credentials': config.auto_send_credentials,
            'welcome_message': config.welcome_message,
            'credentials_template': config.credentials_template,
        })
    
    def post(self, request):
        """Save WhatsApp configuration"""
        config = WhatsAppConfig.get_config()
        
        # Update fields
        access_token = request.data.get('access_token', '')
        if access_token and access_token != '***hidden***':
            config.access_token = access_token
        
        config.phone_number_id = request.data.get('phone_number_id', config.phone_number_id)
        config.phone_number = request.data.get('phone_number', config.phone_number)
        config.enabled = request.data.get('enabled', config.enabled)
        config.auto_send_credentials = request.data.get('auto_send_credentials', config.auto_send_credentials)
        config.welcome_message = request.data.get('welcome_message', config.welcome_message)
        config.credentials_template = request.data.get('credentials_template', config.credentials_template)
        
        config.save()
        
        return Response({
            'detail': 'Configuration saved successfully',
            'phone_number': config.phone_number,
        })


class WhatsAppTestView(APIView):
    """Test WhatsApp connection"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Test API connection with provided credentials"""
        access_token = request.data.get('access_token', '')
        phone_number_id = request.data.get('phone_number_id', '')
        
        if not access_token or access_token == '***hidden***':
            config = WhatsAppConfig.get_config()
            access_token = config.access_token
        
        if not phone_number_id:
            config = WhatsAppConfig.get_config()
            phone_number_id = config.phone_number_id
        
        if not access_token or not phone_number_id:
            return Response({
                'detail': 'Access token and Phone Number ID are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Test connection
        bot = WhatsAppBot(access_token, phone_number_id)
        result = bot.test_connection()
        
        if result:
            return Response(result)
        else:
            return Response({
                'detail': 'Invalid credentials or connection failed'
            }, status=status.HTTP_400_BAD_REQUEST)


class WhatsAppEmployeesView(APIView):
    """Get list of employees with their WhatsApp status"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all employees with WhatsApp info"""
        employees = Employee.objects.filter(status='active').select_related('department', 'position')
        
        employee_list = []
        for emp in employees:
            # Get last whatsapp message
            last_log = emp.whatsapp_logs.filter(success=True).first()
            
            employee_list.append({
                'employee_id': emp.employee_id,
                'name': emp.name,
                'email': emp.email,
                'phone': emp.phone or '',
                'whatsapp_verified': bool(emp.phone),
                'last_message_at': last_log.sent_at.isoformat() if last_log else None,
            })
        
        return Response({
            'employees': employee_list,
            'count': len(employee_list),
        })


class WhatsAppSendCredentialsView(APIView):
    """Send login credentials to employee via WhatsApp"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Send credentials to employee"""
        employee_id = request.data.get('employee_id')
        email = request.data.get('email')
        password = request.data.get('password')
        
        if not all([employee_id, email, password]):
            return Response({
                'detail': 'employee_id, email, and password are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get employee
        try:
            employee = Employee.objects.get(employee_id=employee_id)
        except Employee.DoesNotExist:
            return Response({
                'detail': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Check if employee has phone number
        if not employee.phone:
            return Response({
                'detail': 'Employee phone number is not set'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get config
        config = WhatsAppConfig.get_config()
        
        if not config.enabled or not config.access_token:
            return Response({
                'detail': 'WhatsApp is not enabled or configured'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Send message
        bot = WhatsAppBot(config.access_token, config.phone_number_id)
        result = bot.send_credentials(
            phone_number=employee.phone,
            email=email,
            password=password,
            template=config.credentials_template
        )
        
        # Log the attempt
        WhatsAppLog.objects.create(
            employee=employee,
            phone_number=employee.phone,
            message_type='credentials',
            message=f"Credentials sent to {email}",
            success=result['success'],
            error_message='' if result['success'] else 'Failed to send message'
        )
        
        if result['success']:
            return Response({
                'detail': 'Credentials sent successfully',
                'employee_id': employee_id,
            })
        else:
            return Response({
                'detail': 'Failed to send credentials via WhatsApp'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
