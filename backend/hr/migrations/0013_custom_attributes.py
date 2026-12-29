"""
Migration 0013 — Custom attribute definitions + Employee.custom_attributes JSON field.
"""
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('hr', '0012_employee_extended_profile'),
    ]

    operations = [
        # 1. Add custom_attributes JSONField to Employee
        migrations.AddField(
            model_name='employee',
            name='custom_attributes',
            field=models.JSONField(
                blank=True,
                default=dict,
                help_text='Admin-defined custom fields stored as key/value pairs',
            ),
        ),

        # 2. Create CustomAttributeDefinition table
        migrations.CreateModel(
            name='CustomAttributeDefinition',
            fields=[
                ('id',          models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name',        models.CharField(max_length=100, unique=True,
                                    help_text='snake_case key used in Employee.custom_attributes')),
                ('label',       models.CharField(max_length=200)),
                ('description', models.CharField(max_length=500, blank=True)),
                ('field_type',  models.CharField(max_length=20, default='text', choices=[
                    ('text','Text'),('number','Number'),('date','Date'),
                    ('select','Select (dropdown)'),('boolean','Yes / No'),('textarea','Textarea'),
                ])),
                ('section',     models.CharField(max_length=20, default='other', choices=[
                    ('personal','Personal Info'),('contact','Contact'),('employment','Employment'),
                    ('payroll','Payroll'),('banking','Banking'),('other','Other'),
                ])),
                ('required',    models.BooleanField(default=False)),
                ('options',     models.JSONField(default=list, blank=True,
                                    help_text='Allowed values for select fields')),
                ('placeholder', models.CharField(max_length=200, blank=True)),
                ('is_active',   models.BooleanField(default=True)),
                ('sort_order',  models.PositiveIntegerField(default=0)),
                ('created_at',  models.DateTimeField(auto_now_add=True)),
                ('updated_at',  models.DateTimeField(auto_now=True)),
                ('created_by',  models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='created_attributes',
                    to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={
                'verbose_name': 'Custom Attribute Definition',
                'ordering': ['section', 'sort_order', 'name'],
            },
        ),
    ]
