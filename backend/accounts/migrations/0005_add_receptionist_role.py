# Generated migration for adding receptionist role

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0004_rolepermission'),
    ]

    operations = [
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(
                choices=[
                    ('guest', 'Guest'),
                    ('receptionist', 'Receptionist'),
                    ('staff', 'Staff'),
                    ('hr_manager', 'HR Manager'),
                    ('front_office_manager', 'Front Office Manager'),
                    ('restaurant_manager', 'Restaurant Manager'),
                    ('admin', 'Administrator')
                ],
                default='guest',
                max_length=20
            ),
        ),
    ]
