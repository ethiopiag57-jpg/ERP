"""
Management command: seed_press_awards
Usage: python manage.py seed_press_awards [--clear]

Populates the PressAward table with realistic sample data for
Bloom Addis Hotel — matching the static fallback shown on the homepage.
Pass --clear to wipe existing records before seeding.
"""
from django.core.management.base import BaseCommand
from config.models import PressAward


AWARDS = [
    dict(item_type='award', year='2024', title='Best Luxury Hotel',          body='Ethiopian Hospitality Awards',       quote='', icon='FaAward', color='text-yellow-500',  order=0),
    dict(item_type='award', year='2024', title='Top Rated Hotel',            body='East Africa Travel Excellence',      quote='', icon='FaStar',  color='text-accent',      order=1),
    dict(item_type='award', year='2023', title='Best Business Hotel',        body='African Business Travel Awards',     quote='', icon='FaAward', color='text-blue-500',    order=2),
    dict(item_type='award', year='2023', title="Travellers' Choice Award",   body='Continental Travel Guide',           quote='', icon='FaStar',  color='text-green-500',   order=3),
    dict(item_type='award', year='2022', title='Sustainable Tourism Award',  body='Green Hotel Initiative Ethiopia',    quote='', icon='FaAward', color='text-emerald-500', order=4),
    dict(item_type='award', year='2022', title='Best Hotel Restaurant',      body='Addis Ababa Food & Wine Festival',   quote='', icon='FaStar',  color='text-red-400',     order=5),
    dict(item_type='award', year='2021', title='Excellence in Hospitality',  body='East Africa Tourism Summit',        quote='', icon='FaMedal', color='text-yellow-500',  order=6),
    dict(item_type='award', year='2021', title='Outstanding Service Award',  body='Africa Hotel Awards',               quote='', icon='FaCertificate', color='text-purple-500', order=7),
]

PRESS = [
    dict(
        item_type='press', year='', title='CNN Travel', body='CNN Travel',
        quote='"One of Africa\'s finest 4-star properties — a masterclass in Ethiopian luxury."',
        icon='FaRegNewspaper', color='text-accent', order=0,
    ),
    dict(
        item_type='press', year='', title='Forbes Africa', body='Forbes Africa',
        quote='"Bloom Addis sets the gold standard for business hospitality in East Africa."',
        icon='FaRegNewspaper', color='text-accent', order=1,
    ),
    dict(
        item_type='press', year='', title='Condé Nast Traveller', body='Condé Nast Traveller',
        quote='"Impeccable service, stunning cuisine, and an authentic Ethiopian soul."',
        icon='FaRegNewspaper', color='text-accent', order=2,
    ),
    dict(
        item_type='press', year='', title='The Guardian', body='The Guardian',
        quote='"A rare hotel that genuinely makes you feel at home — only far more luxurious."',
        icon='FaRegNewspaper', color='text-accent', order=3,
    ),
    dict(
        item_type='press', year='2024', title='Lonely Planet', body='Lonely Planet',
        quote='"The crown jewel of Addis Ababa\'s accommodation scene."',
        icon='FaRegNewspaper', color='text-accent', order=4,
    ),
    dict(
        item_type='press', year='2023', title='Travel + Leisure', body='Travel + Leisure',
        quote='"An extraordinary blend of Ethiopian culture and five-star comfort."',
        icon='FaRegNewspaper', color='text-accent', order=5,
    ),
]


class Command(BaseCommand):
    help = 'Seed sample Press & Awards data for Bloom Addis Hotel'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Delete all existing PressAward records before seeding',
        )

    def handle(self, *args, **options):
        if options['clear']:
            deleted, _ = PressAward.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Cleared {deleted} existing records.'))

        created = 0
        skipped = 0

        for data in AWARDS + PRESS:
            obj, was_created = PressAward.objects.get_or_create(
                item_type=data['item_type'],
                title=data['title'],
                body=data['body'],
                defaults={
                    'year':      data['year'],
                    'quote':     data['quote'],
                    'icon':      data['icon'],
                    'color':     data['color'],
                    'order':     data['order'],
                    'is_active': True,
                },
            )
            if was_created:
                created += 1
            else:
                skipped += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Done — {created} created, {skipped} already existed.'
            )
        )
        self.stdout.write(f'  Awards: {PressAward.objects.filter(item_type="award").count()}')
        self.stdout.write(f'  Press:  {PressAward.objects.filter(item_type="press").count()}')
