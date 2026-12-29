"""
Telegram Bot Integration for Hotel Staff Notifications
"""
import requests
from typing import Dict, Optional


class TelegramBot:
    """Telegram Bot wrapper for sending messages to employees"""
    
    def __init__(self, bot_token: str):
        self.bot_token = bot_token
        self.api_url = f"https://api.telegram.org/bot{bot_token}"
    
    def test_connection(self) -> Optional[Dict]:
        """Test bot connection and get bot info"""
        try:
            response = requests.get(f"{self.api_url}/getMe", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if data.get('ok'):
                    result = data.get('result', {})
                    return {
                        'status': 'success',
                        'bot_name': result.get('first_name', ''),
                        'bot_username': result.get('username', ''),
                    }
            return None
        except requests.exceptions.RequestException:
            return None
    
    def send_message(self, chat_id: str, message: str, parse_mode: str = 'HTML') -> Dict:
        """Send a message to a Telegram chat. Returns dict with status and optional error"""
        try:
            # Convert chat_id to integer (Telegram API requirement)
            try:
                chat_id_int = int(chat_id)
            except (ValueError, TypeError):
                return {
                    'success': False,
                    'error': f'Invalid chat_id format: {chat_id}. Must be numeric.'
                }
            
            response = requests.post(
                f"{self.api_url}/sendMessage",
                json={
                    'chat_id': chat_id_int,
                    'text': message,
                    'parse_mode': parse_mode,
                },
                timeout=10
            )
            
            data = response.json()
            
            if response.status_code == 200 and data.get('ok'):
                return {'success': True}
            else:
                error_msg = data.get('description', 'Unknown error')
                return {
                    'success': False,
                    'error': error_msg,
                    'status_code': response.status_code
                }
        except requests.exceptions.RequestException as e:
            return {
                'success': False,
                'error': f'Request failed: {str(e)}'
            }
    
    def send_credentials(self, chat_id: str, email: str, password: str, template: str) -> Dict:
        """Send login credentials using template. Returns dict with status and error if any"""
        message = template.replace('{email}', email).replace('{password}', password)
        return self.send_message(chat_id, message)
