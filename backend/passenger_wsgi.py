import os
import sys

# Add the backend folder to Python path
sys.path.insert(0, os.path.dirname(__file__))

# Tell Django which settings to use
os.environ['DJANGO_SETTINGS_MODULE'] = 'hotel_backend.settings_cpanel'

# Load the Django WSGI application
from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
