"""
Migration 0003: Add detail fields to MenuItem
  - calories, prep_time, spice_level
  - dietary_tags, allergens
  - sort_order
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('restaurant', '0002_add_image_url_external'),
    ]

    operations = [
        migrations.AddField(
            model_name='menuitem',
            name='calories',
            field=models.PositiveSmallIntegerField(
                null=True, blank=True, help_text='kcal'
            ),
        ),
        migrations.AddField(
            model_name='menuitem',
            name='prep_time',
            field=models.PositiveSmallIntegerField(
                null=True, blank=True, help_text='Minutes to prepare'
            ),
        ),
        migrations.AddField(
            model_name='menuitem',
            name='spice_level',
            field=models.CharField(
                max_length=10,
                choices=[
                    ('',       'Not specified'),
                    ('mild',   'Mild'),
                    ('medium', 'Medium'),
                    ('hot',    'Hot'),
                    ('extra',  'Extra Hot'),
                ],
                default='',
                blank=True,
            ),
        ),
        migrations.AddField(
            model_name='menuitem',
            name='dietary_tags',
            field=models.CharField(
                max_length=200, blank=True, default='',
                help_text='Comma-separated: vegetarian,vegan,halal,gluten_free,dairy_free,nut_free'
            ),
        ),
        migrations.AddField(
            model_name='menuitem',
            name='allergens',
            field=models.CharField(
                max_length=300, blank=True, default='',
                help_text='Comma-separated: gluten,dairy,eggs,nuts,shellfish,soy'
            ),
        ),
        migrations.AddField(
            model_name='menuitem',
            name='sort_order',
            field=models.PositiveSmallIntegerField(
                default=0, help_text='Display order within category'
            ),
        ),
        migrations.AlterModelOptions(
            name='menuitem',
            options={'ordering': ['category', 'sort_order', 'name']},
        ),
    ]
