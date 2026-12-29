from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('bookings', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='ContactMessage',
            fields=[
                ('id',         models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name',       models.CharField(max_length=200)),
                ('email',      models.EmailField(max_length=254)),
                ('phone',      models.CharField(blank=True, max_length=30)),
                ('subject',    models.CharField(max_length=300)),
                ('message',    models.TextField()),
                ('status',     models.CharField(choices=[('new','New'),('read','Read'),('replied','Replied')], default='new', max_length=20)),
                ('read_at',    models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'ordering': ['-created_at']},
        ),
    ]
