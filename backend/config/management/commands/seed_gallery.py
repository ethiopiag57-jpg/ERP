"""
Management command: seed_gallery
Usage: python manage.py seed_gallery [--clear]

Populates the StoryPost table with sample gallery posts for
Bloom Addis Hotel, using external image URLs so no file upload is needed.
Pass --clear to wipe existing records before seeding.
"""
from django.core.management.base import BaseCommand
from config.models import StoryPost


GALLERY_POSTS = [
    # ── Rooms ─────────────────────────────────────────────────────────────────
    dict(
        caption='Our elegantly appointed Standard Rooms — comfort at its finest.',
        hashtag='#StandardRoom', category='Rooms',
        image_url='https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&q=80',
        order=0,
    ),
    dict(
        caption='Twin Room — bright, spacious, and perfectly suited for two.',
        hashtag='#TwinRoom', category='Rooms',
        image_url='https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80',
        order=1,
    ),
    dict(
        caption='Deluxe Room — a premium sanctuary with every luxury detail.',
        hashtag='#DeluxeRoom', category='Rooms',
        image_url='https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
        order=2,
    ),
    # ── Suites ────────────────────────────────────────────────────────────────
    dict(
        caption='Family Suite — generous space designed for togetherness in luxury.',
        hashtag='#FamilySuite', category='Suites',
        image_url='https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&q=80',
        order=3,
    ),
    dict(
        caption='Junior Suite — panoramic city views from the heart of Bole Road.',
        hashtag='#JuniorSuite', category='Suites',
        image_url='https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
        order=4,
    ),
    dict(
        caption='Executive Suite — breathtaking views of the Entoto Mountains.',
        hashtag='#ExecutiveSuite', category='Suites',
        image_url='https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
        order=5,
    ),
    # ── Dining ────────────────────────────────────────────────────────────────
    dict(
        caption='Savour the finest Ethiopian cuisine at our award-winning restaurant.',
        hashtag='#EthiopianCuisine', category='Dining',
        image_url='https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
        order=6,
    ),
    dict(
        caption='Abyssinia Lounge — fine Ethiopian wines and cocktails until 1:00 AM.',
        hashtag='#AbyssiniaLounge', category='Dining',
        image_url='https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&q=80',
        order=7,
    ),
    dict(
        caption='Start your morning with a traditional Ethiopian coffee ceremony.',
        hashtag='#CoffeeCeremony', category='Dining',
        image_url='https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800&q=80',
        order=8,
    ),
    # ── Wellness ──────────────────────────────────────────────────────────────
    dict(
        caption='Bloom Spa — ancient Ethiopian botanical wisdom meets modern wellness.',
        hashtag='#BloomSpa', category='Wellness',
        image_url='https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?w=800&q=80',
        order=9,
    ),
    dict(
        caption='Heated indoor pool — open daily from 6:00 AM to 10:00 PM.',
        hashtag='#SwimmingPool', category='Wellness',
        image_url='https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80',
        order=10,
    ),
    dict(
        caption='Fully equipped fitness centre with personal training available.',
        hashtag='#FitnessCentre', category='Wellness',
        image_url='https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80',
        order=11,
    ),
]


class Command(BaseCommand):
    help = 'Seed sample Gallery (StoryPost) data for Bloom Addis Hotel'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Delete all existing StoryPost records before seeding',
        )

    def handle(self, *args, **options):
        if options['clear']:
            deleted, _ = StoryPost.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Cleared {deleted} existing records.'))

        created = 0
        skipped = 0

        for data in GALLERY_POSTS:
            obj, was_created = StoryPost.objects.get_or_create(
                caption=data['caption'],
                defaults={
                    'hashtag':   data['hashtag'],
                    'category':  data['category'],
                    'image_url': data['image_url'],
                    'is_active': True,
                    'order':     data['order'],
                },
            )
            if was_created:
                created += 1
            else:
                # update category on existing records
                if obj.category != data['category']:
                    obj.category = data['category']
                    obj.save(update_fields=['category'])
                skipped += 1

        self.stdout.write(self.style.SUCCESS(
            f'Done — {created} created, {skipped} already existed.'
        ))
        for cat in ['Rooms', 'Suites', 'Dining', 'Wellness']:
            n = StoryPost.objects.filter(category=cat).count()
            self.stdout.write(f'  {cat}: {n}')
        self.stdout.write(f'  Total: {StoryPost.objects.count()}')
