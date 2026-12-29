from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('config', '0005_socialfeedconfig'),
    ]

    operations = [
        migrations.CreateModel(
            name='PressAward',
            fields=[
                ('id',        models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('item_type', models.CharField(
                    choices=[('award', 'Award'), ('press', 'Press Mention')],
                    default='award', max_length=10,
                )),
                ('year',      models.CharField(blank=True, default='', max_length=10)),
                ('title',     models.CharField(max_length=200)),
                ('body',      models.CharField(help_text='Awarding body / publication name', max_length=300)),
                ('quote',     models.TextField(blank=True, default='')),
                ('icon',      models.CharField(
                    choices=[
                        ('FaAward', 'Award Trophy'), ('FaStar', 'Star'),
                        ('FaRegNewspaper', 'Newspaper'), ('FaMedal', 'Medal'),
                        ('FaCertificate', 'Certificate'),
                    ],
                    default='FaAward', max_length=30,
                )),
                ('color',     models.CharField(
                    choices=[
                        ('text-yellow-500', 'Gold'), ('text-accent', 'Accent'),
                        ('text-blue-500', 'Blue'), ('text-green-500', 'Green'),
                        ('text-emerald-500', 'Emerald'), ('text-red-400', 'Red'),
                        ('text-purple-500', 'Purple'),
                    ],
                    default='text-yellow-500', max_length=30,
                )),
                ('is_active',  models.BooleanField(default=True)),
                ('order',      models.PositiveSmallIntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name':        'Press / Award',
                'verbose_name_plural': 'Press & Awards',
                'ordering':            ['order', 'id'],
            },
        ),
    ]
