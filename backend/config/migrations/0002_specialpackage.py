from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('config', '0001_hotel_settings'),
    ]

    operations = [
        migrations.CreateModel(
            name='SpecialPackage',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('badge', models.CharField(max_length=50, help_text='Short label shown in the header strip e.g. "Best Value"')),
                ('title', models.CharField(max_length=200)),
                ('description', models.TextField()),
                ('price', models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text='Leave blank to show a percentage-saving label instead')),
                ('original_price', models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)),
                ('saving_label', models.CharField(max_length=50, blank=True, default='', help_text='e.g. "Save 25%" — shown when price is blank')),
                ('validity', models.CharField(max_length=100, default='Valid year-round')),
                ('cta_label', models.CharField(max_length=50, default='Book Now')),
                ('is_highlight', models.BooleanField(default=False, help_text='Highlight this card with an accent border')),
                ('is_active', models.BooleanField(default=True)),
                ('order', models.PositiveSmallIntegerField(default=0, help_text='Lower numbers appear first')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Special Package',
                'verbose_name_plural': 'Special Packages',
                'ordering': ['order', 'id'],
            },
        ),
    ]
