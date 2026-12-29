from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('config', '0004_storypost'),
    ]

    operations = [
        migrations.CreateModel(
            name='SocialFeedConfig',
            fields=[
                ('id',                       models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('instagram_access_token',   models.TextField(blank=True, default='', help_text='Instagram Graph API long-lived access token')),
                ('instagram_user_id',        models.CharField(blank=True, default='', help_text='Instagram Business/Creator account numeric ID', max_length=50)),
                ('instagram_posts_limit',    models.PositiveSmallIntegerField(default=8, help_text='Number of recent posts to fetch')),
                ('instagram_cache_minutes',  models.PositiveIntegerField(default=30, help_text='How long to cache the fetched posts (minutes)')),
                ('instagram_enabled',        models.BooleanField(default=False)),
                ('_instagram_cache',         models.JSONField(blank=True, default=list)),
                ('_instagram_cache_at',      models.DateTimeField(blank=True, null=True)),
                ('updated_at',               models.DateTimeField(auto_now=True)),
                ('updated_by', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='social_feed_config_updates',
                    to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={
                'verbose_name': 'Social Feed Config',
                'verbose_name_plural': 'Social Feed Config',
            },
        ),
    ]
