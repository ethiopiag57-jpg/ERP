"""
Migration 0006:
  1. Remove choices constraint from RolePermission.role  (allows custom roles)
  2. Add role_display_name field to RolePermission
  3. Update User.role choices to include hr_officer and manager
  4. Populate role_display_name for existing built-in role rows
"""
from django.db import migrations, models


BUILTIN_DISPLAY = {
    'guest':                'Guest',
    'receptionist':         'Receptionist',
    'staff':                'Staff',
    'hr_manager':           'HR Manager',
    'hr_officer':           'HR Officer',
    'front_office_manager': 'Front Office Manager',
    'manager':              'Manager',
    'restaurant_manager':   'Restaurant Manager',
    'admin':                'Administrator',
}


def populate_display_names(apps, schema_editor):
    RolePermission = apps.get_model('accounts', 'RolePermission')
    for rp in RolePermission.objects.all():
        if not rp.role_display_name:
            rp.role_display_name = BUILTIN_DISPLAY.get(
                rp.role,
                rp.role.replace('_', ' ').title()
            )
            rp.save(update_fields=['role_display_name'])


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0005_add_receptionist_role'),
    ]

    operations = [
        # 1. Drop choices constraint — just a plain CharField now
        migrations.AlterField(
            model_name='rolepermission',
            name='role',
            field=models.CharField(max_length=50, unique=True),
        ),

        # 2. Add display-name field
        migrations.AddField(
            model_name='rolepermission',
            name='role_display_name',
            field=models.CharField(
                blank=True,
                max_length=100,
                help_text='Display name. Auto-derived for built-in roles; set explicitly for custom roles.',
            ),
        ),

        # 3. Update User.role choices to include hr_officer + manager
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(
                choices=[
                    ('guest',                  'Guest'),
                    ('receptionist',           'Receptionist'),
                    ('staff',                  'Staff'),
                    ('hr_manager',             'HR Manager'),
                    ('hr_officer',             'HR Officer'),
                    ('front_office_manager',   'Front Office Manager'),
                    ('manager',                'Manager'),
                    ('restaurant_manager',     'Restaurant Manager'),
                    ('admin',                  'Administrator'),
                ],
                default='guest',
                max_length=20,
            ),
        ),

        # 4. Back-fill display names for existing rows
        migrations.RunPython(populate_display_names, migrations.RunPython.noop),
    ]
