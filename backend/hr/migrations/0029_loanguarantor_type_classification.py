from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0028_document_folder_sharing'),
    ]

    operations = [
        migrations.AddField(
            model_name='loanguarantor',
            name='guarantor_type',
            field=models.CharField(
                choices=[
                    ('loan',       'Loan Guarantor'),
                    ('warranty',   'Warranty / Asset Guarantee'),
                    ('employment', 'Employment Guarantor'),
                    ('other',      'Other'),
                ],
                default='loan',
                help_text='Purpose: loan, warranty, employment confirmation, or other',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='loanguarantor',
            name='classification',
            field=models.CharField(
                choices=[
                    ('individual',   'Individual'),
                    ('company',      'Company / Organisation'),
                    ('government',   'Government Entity'),
                    ('internal',     'Internal (Hotel Staff)'),
                ],
                default='individual',
                help_text='Legal classification of the guarantor entity',
                max_length=20,
            ),
        ),
    ]
