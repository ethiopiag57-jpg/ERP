"""
Telegram Bot API Views
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q

from .telegram_models import TelegramConfig, TelegramLog
from .telegram_bot import TelegramBot
from hr.models import Employee


class TelegramConfigView(APIView):
    """Get and update Telegram bot configuration"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get current Telegram configuration"""
        config = TelegramConfig.get_config()
        return Response({
            'bot_token': '***hidden***' if config.bot_token else '',  # Hide token for security
            'bot_username': config.bot_username,
            'bot_enabled': config.bot_enabled,
            'auto_send_credentials': config.auto_send_credentials,
            'welcome_message': config.welcome_message,
            'credentials_template': config.credentials_template,
        })
    
    def post(self, request):
        """Save Telegram configuration"""
        config = TelegramConfig.get_config()
        
        # Update fields
        bot_token = request.data.get('bot_token', '')
        if bot_token and bot_token != '***hidden***':
            config.bot_token = bot_token
        
        config.bot_username = request.data.get('bot_username', config.bot_username)
        config.bot_enabled = request.data.get('bot_enabled', config.bot_enabled)
        config.auto_send_credentials = request.data.get('auto_send_credentials', config.auto_send_credentials)
        config.welcome_message = request.data.get('welcome_message', config.welcome_message)
        config.credentials_template = request.data.get('credentials_template', config.credentials_template)
        
        config.save()
        
        return Response({
            'detail': 'Configuration saved successfully',
            'bot_username': config.bot_username,
        })


class TelegramTestView(APIView):
    """Test Telegram bot connection"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Test bot connection with provided token"""
        bot_token = request.data.get('bot_token', '')
        
        if not bot_token or bot_token == '***hidden***':
            # Use saved token
            config = TelegramConfig.get_config()
            bot_token = config.bot_token
        
        if not bot_token:
            return Response({
                'detail': 'Bot token is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Test connection
        bot = TelegramBot(bot_token)
        result = bot.test_connection()
        
        if result:
            return Response(result)
        else:
            return Response({
                'detail': 'Invalid bot token or connection failed'
            }, status=status.HTTP_400_BAD_REQUEST)


class TelegramEmployeesView(APIView):
    """Get list of employees with their Telegram connection status"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all employees with Telegram info"""
        employees = Employee.objects.filter(status='active').select_related('department', 'position')
        
        employee_list = []
        for emp in employees:
            # Get last telegram message
            last_log = emp.telegram_logs.filter(success=True).first()
            
            employee_list.append({
                'employee_id': emp.employee_id,
                'name': emp.name,
                'email': emp.email,
                'telegram_chat_id': emp.telegram_chat_id or None,
                'telegram_username': None,  # Would need to be stored separately
                'verified': bool(emp.telegram_chat_id),
                'last_message_at': last_log.sent_at.isoformat() if last_log else None,
            })
        
        return Response({
            'employees': employee_list,
            'count': len(employee_list),
        })


class TelegramTestMessageView(APIView):
    """Test sending a message to a specific chat ID"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Send test message to chat ID"""
        chat_id = request.data.get('chat_id')
        test_message = request.data.get('message', '🧪 Test message from Bloom Addis Hotel Admin\n\nIf you see this, the bot is working!')
        
        if not chat_id:
            return Response({
                'detail': 'chat_id is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get bot config
        config = TelegramConfig.get_config()
        
        if not config.bot_enabled or not config.bot_token:
            return Response({
                'detail': 'Telegram bot is not enabled or configured'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Send test message
        bot = TelegramBot(config.bot_token)
        result = bot.send_message(chat_id, test_message)
        
        if result.get('success'):
            return Response({
                'detail': 'Test message sent successfully',
                'chat_id': chat_id,
                'message': test_message,
            })
        else:
            return Response({
                'detail': 'Failed to send test message',
                'error': result.get('error', 'Unknown error'),
                'chat_id': chat_id,
            }, status=status.HTTP_400_BAD_REQUEST)


class TelegramTestMessageView(APIView):
    """Test sending a message to a specific chat ID"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Send test message to chat ID"""
        chat_id = request.data.get('chat_id')
        test_message = request.data.get('message', '🧪 Test message from Bloom Addis Hotel Admin\n\nIf you see this, the bot is working!')
        
        if not chat_id:
            return Response({
                'detail': 'chat_id is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get bot config
        config = TelegramConfig.get_config()
        
        if not config.bot_enabled or not config.bot_token:
            return Response({
                'detail': 'Telegram bot is not enabled or configured'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Send test message
        bot = TelegramBot(config.bot_token)
        result = bot.send_message(chat_id, test_message)
        
        if result.get('success'):
            return Response({
                'detail': 'Test message sent successfully',
                'chat_id': chat_id,
                'message': test_message,
            })
        else:
            return Response({
                'detail': 'Failed to send test message',
                'error': result.get('error', 'Unknown error'),
                'chat_id': chat_id,
            }, status=status.HTTP_400_BAD_REQUEST)


class TelegramSendCredentialsView(APIView):
    """Send login credentials to employee via Telegram"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Send credentials to employee"""
        employee_id = request.data.get('employee_id')
        email = request.data.get('email')
        password = request.data.get('password')
        telegram_id = request.data.get('telegram_id')  # ✅ NEW: Accept from modal
        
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
        
        # ✅ NEW: Determine which chat ID to use
        # Priority: telegram_id (from modal) > stored telegram_chat_id > error
        chat_id = telegram_id or employee.telegram_chat_id
        
        if not chat_id:
            return Response({
                'detail': 'Employee is not connected to Telegram and no Telegram ID provided'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # ✅ NEW: If telegram_id provided, store it for future use
        if telegram_id and telegram_id != employee.telegram_chat_id:
            employee.telegram_chat_id = telegram_id
            employee.save()
        
        # Get bot config
        config = TelegramConfig.get_config()
        
        if not config.bot_enabled or not config.bot_token:
            return Response({
                'detail': 'Telegram bot is not enabled or configured'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Send message
        bot = TelegramBot(config.bot_token)
        result = bot.send_credentials(
            chat_id=chat_id,  # ✅ Use determined chat_id
            email=email,
            password=password,
            template=config.credentials_template
        )
        
        success = result.get('success', False)
        error_message = result.get('error', '')
        
        # Log the attempt
        TelegramLog.objects.create(
            employee=employee,
            chat_id=chat_id,  # ✅ Log with actual chat_id used
            message_type='credentials',
            message=f"Credentials sent to {email}",
            success=success,
            error_message=error_message
        )
        
        if success:
            return Response({
                'detail': 'Credentials sent successfully',
                'employee_id': employee_id,
            })
        else:
            return Response({
                'detail': f'Failed to send credentials via Telegram',
                'error': error_message,
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
