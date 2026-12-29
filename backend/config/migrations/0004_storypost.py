from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('config', '0003_add_tiktok_url'),
    ]

    operations = [
        migrations.CreateModel(
            name='StoryPost',
            fields=[
                ('id',         models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('image',      models.ImageField(blank=True, help_text='Upload an image for this story post', null=True, upload_to='story_posts/')),
                ('image_url',  models.URLField(blank=True, default='', help_text='External image URL (used if no upload)')),
                ('caption',    models.CharField(blank=True, default='', max_length=200)),
                ('hashtag',    models.CharField(blank=True, default='', help_text='e.g. #BloomAddis', max_length=100)),
                ('link',       models.URLField(blank=True, default='', help_text='Optional URL this post links to')),
                ('is_active',  models.BooleanField(default=True)),
                ('order',      models.PositiveSmallIntegerField(default=0, help_text='Lower = appears first')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name':        'Story Post',
                'verbose_name_plural': 'Story Posts',
                'ordering':            ['order', 'id'],
            },
        ),
    ]
