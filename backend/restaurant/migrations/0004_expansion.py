# Migration: Restaurant Module Expansion
# Adds: Outlet, Menu, MenuSchedule, ItemVariant, ModifierGroup, Modifier,
#       Combo, ComboItem, PriceRule, Promotion, CombinedTable, TableReservation,
#       KitchenStation, TrayCollection, PriorityLog
# Extends: RestaurantTable (outlet, floor plan), Order (order_type, room/pool/banquet fields),
#          OrderItem (variant, modifiers, KDS fields), MenuItem (name_am, description_am)

import django.db.models.deletion
import django.core.validators
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('restaurant', '0003_menuitem_detail_fields'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [

        # ── Outlet ──────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='Outlet',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100, unique=True)),
                ('type', models.CharField(choices=[('restaurant','Restaurant'),('bar','Bar'),('cafe','Café'),('pool','Pool'),('room_service','Room Service'),('banquet','Banquet')], default='restaurant', max_length=20)),
                ('description', models.TextField(blank=True)),
                ('capacity', models.PositiveSmallIntegerField(default=0)),
                ('open_time', models.TimeField(blank=True, null=True)),
                ('close_time', models.TimeField(blank=True, null=True)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'ordering': ['name']},
        ),

        # ── Menu ────────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='Menu',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=200, unique=True)),
                ('description', models.TextField(blank=True)),
                ('is_active', models.BooleanField(default=True)),
                ('categories', models.ManyToManyField(blank=True, related_name='menus', to='restaurant.category')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['name']},
        ),

        # ── MenuSchedule ────────────────────────────────────────────────────
        migrations.CreateModel(
            name='MenuSchedule',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('start_time', models.TimeField()),
                ('end_time', models.TimeField()),
                ('days_of_week', models.CharField(default='0,1,2,3,4,5,6', max_length=20)),
                ('is_default', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('menu', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='schedules', to='restaurant.menu')),
                ('outlet', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='menu_schedules', to='restaurant.outlet')),
            ],
            options={'ordering': ['outlet', 'start_time']},
        ),

        # ── MenuItem: add Amharic fields ─────────────────────────────────────
        migrations.AddField(
            model_name='menuitem',
            name='name_am',
            field=models.CharField(blank=True, max_length=200, help_text='Amharic translation'),
        ),
        migrations.AddField(
            model_name='menuitem',
            name='description_am',
            field=models.TextField(blank=True, help_text='Amharic description'),
        ),

        # ── ItemVariant ──────────────────────────────────────────────────────
        migrations.CreateModel(
            name='ItemVariant',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('label', models.CharField(max_length=50)),
                ('price', models.DecimalField(decimal_places=2, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ('is_active', models.BooleanField(default=True)),
                ('sort_order', models.PositiveSmallIntegerField(default=0)),
                ('menu_item', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='variants', to='restaurant.menuitem')),
            ],
            options={'ordering': ['sort_order', 'label'], 'unique_together': {('menu_item', 'label')}},
        ),

        # ── ModifierGroup ────────────────────────────────────────────────────
        migrations.CreateModel(
            name='ModifierGroup',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100)),
                ('required', models.BooleanField(default=False)),
                ('min_select', models.PositiveSmallIntegerField(default=0)),
                ('max_select', models.PositiveSmallIntegerField(default=1)),
                ('sort_order', models.PositiveSmallIntegerField(default=0)),
                ('menu_item', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='modifier_groups', to='restaurant.menuitem')),
            ],
            options={'ordering': ['sort_order', 'name']},
        ),

        # ── Modifier ─────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='Modifier',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100)),
                ('price_delta', models.DecimalField(decimal_places=2, default=0, max_digits=8)),
                ('is_active', models.BooleanField(default=True)),
                ('sort_order', models.PositiveSmallIntegerField(default=0)),
                ('group', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='modifiers', to='restaurant.modifiergroup')),
            ],
            options={'ordering': ['sort_order', 'name']},
        ),

        # ── Combo ────────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='Combo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=200)),
                ('description', models.TextField(blank=True)),
                ('image', models.ImageField(blank=True, null=True, upload_to='restaurant/combos/')),
                ('price', models.DecimalField(decimal_places=2, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['name']},
        ),

        # ── ComboItem ────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='ComboItem',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('quantity', models.PositiveSmallIntegerField(default=1)),
                ('is_substitutable', models.BooleanField(default=False)),
                ('combo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='components', to='restaurant.combo')),
                ('menu_item', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='restaurant.menuitem')),
                ('variant', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='restaurant.itemvariant')),
            ],
        ),

        # ── PriceRule ────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='PriceRule',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('rule_type', models.CharField(choices=[('outlet_override','Outlet Override'),('happy_hour','Happy Hour')], max_length=20)),
                ('price', models.DecimalField(blank=True, decimal_places=2, max_digits=8, null=True)),
                ('discount_pct', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('start_time', models.TimeField()),
                ('end_time', models.TimeField()),
                ('days_of_week', models.CharField(default='0,1,2,3,4,5,6', max_length=20)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('menu_item', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='price_rules', to='restaurant.menuitem')),
                ('outlet', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='price_rules', to='restaurant.outlet')),
            ],
            options={'ordering': ['menu_item', 'rule_type']},
        ),

        # ── Promotion ────────────────────────────────────────────────────────
        migrations.CreateModel(
            name='Promotion',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=200)),
                ('discount_type', models.CharField(choices=[('percentage','Percentage'),('fixed_amount','Fixed Amount'),('bogo','Buy One Get One')], max_length=20)),
                ('discount_value', models.DecimalField(decimal_places=2, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ('code', models.CharField(blank=True, max_length=50, null=True, unique=True)),
                ('valid_from', models.DateField()),
                ('valid_until', models.DateField()),
                ('max_usage', models.PositiveIntegerField(default=0)),
                ('usage_count', models.PositiveIntegerField(default=0, editable=False)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'ordering': ['-valid_from']},
        ),

        # ── KitchenStation ───────────────────────────────────────────────────
        migrations.CreateModel(
            name='KitchenStation',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100, unique=True)),
                ('description', models.TextField(blank=True)),
                ('colour', models.CharField(default='#6b7280', max_length=7)),
                ('is_active', models.BooleanField(default=True)),
                ('categories', models.ManyToManyField(blank=True, related_name='kitchen_station', to='restaurant.category')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'ordering': ['name']},
        ),

        # ── RestaurantTable: add outlet + floor plan fields ──────────────────
        migrations.AddField(
            model_name='restauranttable',
            name='outlet',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='tables', to='restaurant.outlet'),
        ),
        migrations.AddField(model_name='restauranttable', name='pos_x',  field=models.FloatField(default=10.0)),
        migrations.AddField(model_name='restauranttable', name='pos_y',  field=models.FloatField(default=10.0)),
        migrations.AddField(model_name='restauranttable', name='shape',  field=models.CharField(choices=[('round','Round'),('square','Square'),('rectangle','Rectangle')], default='square', max_length=20)),
        migrations.AddField(model_name='restauranttable', name='width',  field=models.FloatField(default=8.0)),
        migrations.AddField(model_name='restauranttable', name='height', field=models.FloatField(default=8.0)),

        # ── CombinedTable ────────────────────────────────────────────────────
        migrations.CreateModel(
            name='CombinedTable',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(blank=True, max_length=100)),
                ('total_seats', models.PositiveSmallIntegerField(default=0)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('tables', models.ManyToManyField(related_name='combinations', to='restaurant.restauranttable')),
            ],
        ),

        # ── TableReservation ─────────────────────────────────────────────────
        migrations.CreateModel(
            name='TableReservation',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('reservation_date', models.DateField()),
                ('reservation_time', models.TimeField()),
                ('party_size', models.PositiveSmallIntegerField(default=1)),
                ('guest_name', models.CharField(max_length=200)),
                ('guest_phone', models.CharField(blank=True, max_length=30)),
                ('special_requests', models.TextField(blank=True)),
                ('status', models.CharField(choices=[('pending','Pending'),('confirmed','Confirmed'),('cancelled','Cancelled'),('seated','Seated'),('no_show','No Show')], default='pending', max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('outlet', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reservations', to='restaurant.outlet')),
                ('tables', models.ManyToManyField(related_name='reservations', to='restaurant.restauranttable')),
            ],
            options={'ordering': ['reservation_date', 'reservation_time']},
        ),

        # ── Order: extend with new fields ────────────────────────────────────
        migrations.AddField(model_name='order', name='outlet',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='orders', to='restaurant.outlet')),
        migrations.AddField(model_name='order', name='combined_table',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='orders', to='restaurant.combinedtable')),
        migrations.AddField(model_name='order', name='order_type',
            field=models.CharField(choices=[('dine_in','Dine-in'),('takeaway','Takeaway'),('room_service','Room Service'),('pool_service','Pool Service'),('banquet','Banquet')], default='dine_in', max_length=20)),
        migrations.AddField(model_name='order', name='customer_phone',  field=models.CharField(blank=True, max_length=30)),
        migrations.AddField(model_name='order', name='room_number',     field=models.CharField(blank=True, max_length=20)),
        migrations.AddField(model_name='order', name='folio_number',    field=models.CharField(blank=True, max_length=50)),
        migrations.AddField(model_name='order', name='requested_delivery_time', field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name='order', name='delivery_status', field=models.CharField(blank=True, choices=[('ordered','Ordered'),('preparing','Preparing'),('out_for_delivery','Out for Delivery'),('delivered','Delivered')], max_length=30)),
        migrations.AddField(model_name='order', name='dispatch_at',     field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name='order', name='delivered_at',    field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name='order', name='zone_identifier', field=models.CharField(blank=True, max_length=50)),
        migrations.AddField(model_name='order', name='event_name',      field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name='order', name='pax_count',       field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name='order', name='is_priority',     field=models.BooleanField(default=False)),
        migrations.AddField(model_name='order', name='priority_reason', field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name='order', name='covers',          field=models.PositiveSmallIntegerField(default=0)),
        migrations.AddField(model_name='order', name='discount_amount', field=models.DecimalField(decimal_places=2, default=0, max_digits=10)),
        migrations.AddField(model_name='order', name='promotion',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='orders', to='restaurant.promotion')),
        migrations.AlterField(model_name='order', name='payment_method',
            field=models.CharField(blank=True, choices=[('cash','Cash'),('card','Card'),('mobile','Mobile Payment'),('room_charge','Room Charge')], max_length=20)),

        # ── OrderItem: extend with variant + KDS fields ──────────────────────
        migrations.AddField(model_name='orderitem', name='variant_label',    field=models.CharField(blank=True, max_length=50)),
        migrations.AddField(model_name='orderitem', name='modifiers_snapshot', field=models.CharField(blank=True, max_length=500)),
        migrations.AddField(model_name='orderitem', name='kitchen_station',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='order_items', to='restaurant.kitchenstation')),
        migrations.AddField(model_name='orderitem', name='station_status',   field=models.CharField(blank=True, choices=[('queued','Queued'),('preparing','Preparing'),('ready','Ready')], max_length=20)),
        migrations.AddField(model_name='orderitem', name='station_start_at', field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name='orderitem', name='station_ready_at', field=models.DateTimeField(blank=True, null=True)),

        # ── TrayCollection ───────────────────────────────────────────────────
        migrations.CreateModel(
            name='TrayCollection',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('collected_at', models.DateTimeField()),
                ('notes', models.CharField(blank=True, max_length=200)),
                ('collected_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to=settings.AUTH_USER_MODEL)),
                ('order', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='tray_collections', to='restaurant.order')),
            ],
            options={'ordering': ['-collected_at']},
        ),

        # ── PriorityLog ──────────────────────────────────────────────────────
        migrations.CreateModel(
            name='PriorityLog',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('is_set', models.BooleanField()),
                ('reason', models.CharField(blank=True, max_length=200)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('order', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='priority_logs', to='restaurant.order')),
                ('set_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to=settings.AUTH_USER_MODEL)),
            ],
            options={'ordering': ['-created_at']},
        ),
    ]
