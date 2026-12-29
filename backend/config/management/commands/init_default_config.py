from django.core.management.base import BaseCommand
from config.models import SystemSettings
from hr.models import HRConfiguration
from restaurant.models import RestaurantConfiguration
from frontoffice.models import FrontOfficeConfiguration


class Command(BaseCommand):
    help = 'Initialize default configuration for all modules'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('Initializing default configurations...'))
        
        # Initialize System Settings
        defaults = {
            'general': {
                'hotel_name': 'Bloom Addis Hotel',
                'address': 'Bole, Addis Ababa, Ethiopia',
                'phone': '+251911123456',
                'email': 'info@bloomaddis.com',
                'currency': 'ETB',
                'timezone': 'Africa/Addis_Ababa',
            },
            'hours': {
                'check_in_time': '14:00',
                'check_out_time': '11:00',
                'reception_open': '00:00',
                'reception_close': '23:59',
            }
        }
        
        count = 0
        for category, settings in defaults.items():
            for key, value in settings.items():
                _, created = SystemSettings.objects.get_or_create(
                    category=category,
                    key=key,
                    defaults={'value': str(value)}
                )
                if created:
                    count += 1
        
        self.stdout.write(self.style.SUCCESS(f'Created {count} system settings'))
        
        # Initialize HR Configuration
        hr_config, created = HRConfiguration.objects.get_or_create(id=1)
        if created:
            self.stdout.write(self.style.SUCCESS('Created HR Configuration'))
        else:
            self.stdout.write(self.style.WARNING('HR Configuration already exists'))
        
        # Initialize Restaurant Configuration
        rest_config, created = RestaurantConfiguration.objects.get_or_create(id=1)
        if created:
            self.stdout.write(self.style.SUCCESS('Created Restaurant Configuration'))
        else:
            self.stdout.write(self.style.WARNING('Restaurant Configuration already exists'))
        
        # Initialize Front Office Configuration
        fo_config, created = FrontOfficeConfiguration.objects.get_or_create(id=1)
        if created:
            self.stdout.write(self.style.SUCCESS('Created Front Office Configuration'))
        else:
            self.stdout.write(self.style.WARNING('Front Office Configuration already exists'))
        
        self.stdout.write(self.style.SUCCESS('\n✅ Configuration initialization complete!'))
