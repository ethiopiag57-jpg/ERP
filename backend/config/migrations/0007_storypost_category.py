from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('config', '0006_pressaward'),
    ]

    operations = [
        migrations.AddField(
            model_name='storypost',
            name='category',
            field=models.CharField(
                max_length=20,
                blank=True,
                default='',
                choices=[
                    ('',        'All / Uncategorised'),
                    ('Rooms',   'Rooms'),
                    ('Suites',  'Suites'),
                    ('Dining',  'Dining'),
                    ('Wellness','Wellness'),
                ],
                help_text='Gallery category used for filtering on the homepage',
            ),
        ),
    ]
