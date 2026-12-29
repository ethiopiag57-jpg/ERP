"""
WhatsApp Business API Integration for Hotel Staff Notifications
"""
import requests
from typing import Dict, Optional


class WhatsAppBot:
    """WhatsApp Business API wrapper for sending messages to employees"""
    
    def __init__(self, access_token: str, phone_number_id: str):
        self.access_token = access_token
        self.phone_number_id = phone_number_id
        self.api_url = f"https://graph.instagram.com/v18.0/{phone_number_id}/messages"
    
    def test_connection(self) -> Optional[Dict]:
        """Test WhatsApp API connection"""
        try:
            response = requests.get(
                f"https://graph.instagram.com/v18.0/{self.phone_number_id}",
                params={'access_token': self.access_token},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                return {
                    'status': 'success',
                    'phone_number_id': data.get('id', ''),
                    'phone_number': data.get('display_phone_number', ''),
                }
            return None
        except requests.exceptions.RequestException:
            return None
    
    def send_message(self, phone_number: str, message: str) -> bool:
        """Send a message to WhatsApp"""
        try:
            payload = {
                "messaging_product": "whatsapp",
                "to": phone_number,
                "type": "text",
                "text": {"body": message}
            }
            
            response = requests.post(
                self.api_url,
                json=payload,
                params={'access_token': self.access_token},
                timeout=10
            )
            
            data = response.json()
            return response.status_code == 200 and data.get('messages', [{}])[0].get('id')
        except requests.exceptions.RequestException:
            return False
    
    def send_credentials(self, phone_number: str, email: str, password: str, template: str) -> Dict:
        """Send login credentials using template"""
        message = template.replace('{email}', email).replace('{password}', password)
        success = self.send_message(phone_number, message)
        return {
            'success': success,
            'phone_number': phone_number,
            'message_sent': success
        }
