from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('rooms', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='room',
            name='quantity',
            field=models.PositiveSmallIntegerField(
                default=1,
                help_text='Number of physical rooms of this type available in the hotel',
            ),
        ),
    ]
