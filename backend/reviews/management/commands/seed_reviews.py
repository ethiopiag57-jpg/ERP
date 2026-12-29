"""
Seed demo reviews for rooms.
Creates sample guest reviews with realistic ratings and comments.

Usage:
    python manage.py seed_reviews
    python manage.py seed_reviews --clear  # Delete existing reviews first
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
import random

from reviews.models import Review
from rooms.models import Room
from bookings.models import Booking

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed demo reviews for testing'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Delete all existing reviews before seeding',
        )

    def handle(self, *args, **options):
        if options['clear']:
            self.stdout.write('Clearing existing reviews...')
            Review.objects.all().delete()
            self.stdout.write(self.style.SUCCESS('✓ Cleared all reviews'))

        # Sample review data
        reviews_data = [
            {
                'title': 'Exceptional Stay at Bloom Addis!',
                'body': 'My stay at Bloom Addis Hotel exceeded all expectations. The room was immaculately clean, spacious, and beautifully designed with modern Ethiopian touches. The staff went above and beyond to ensure our comfort, and the breakfast buffet was outstanding. The location is perfect for both business and leisure travelers. Highly recommended!',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 5, 'location': 5, 'value': 5},
            },
            {
                'title': 'Perfect for Business Travel',
                'body': 'Stayed here for a week-long business trip. The room was quiet, well-equipped with a large desk and fast WiFi. The proximity to Bole International Airport is a huge plus. The meeting facilities are professional and the business center staff were very helpful. Will definitely return on my next visit to Addis.',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 4, 'location': 5, 'value': 4},
            },
            {
                'title': 'Wonderful Ethiopian Hospitality',
                'body': 'From check-in to check-out, the staff made us feel like family. The traditional Ethiopian coffee ceremony in the morning was a delightful touch. Our room had a beautiful view of the Entoto Mountains. The spa was relaxing and rejuvenating. A truly memorable experience that showcased the best of Ethiopian hospitality.',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 5, 'location': 4, 'value': 5},
            },
            {
                'title': 'Great Value and Service',
                'body': 'Excellent hotel for the price. The room was clean and comfortable with all necessary amenities. Staff were friendly and always willing to help. The restaurant serves delicious Ethiopian and international cuisine. Minor issue with AC but was fixed promptly. Overall, a great experience and good value for money.',
                'ratings': {'comfort': 4, 'clean': 5, 'service': 5, 'food': 4, 'location': 4, 'value': 5},
            },
            {
                'title': 'Luxury in the Heart of Addis',
                'body': 'The premium suite was absolutely stunning! Spacious, elegantly furnished, and equipped with every comfort you could imagine. The bathroom was like a spa with a rainfall shower and luxury toiletries. Room service was prompt and professional. The rooftop terrace offers breathtaking city views. Worth every penny!',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 5, 'location': 5, 'value': 4},
            },
            {
                'title': 'Comfortable and Convenient',
                'body': 'Stayed for three nights and had a pleasant experience. The bed was very comfortable and I slept well every night. The location on Bole Road made it easy to get around the city. Breakfast had good variety. Only downside was limited parking, but the valet service helped. Would stay again.',
                'ratings': {'comfort': 5, 'clean': 4, 'service': 4, 'food': 4, 'location': 5, 'value': 4},
            },
            {
                'title': 'Impressed by the Details',
                'body': 'What stood out was the attention to detail - from the welcome drink to the nightly turndown service. The room had everything we needed including a mini-bar, safe, and iron. The gym was well-equipped and the pool area was clean. Staff remembered our names and preferences. These little touches made a big difference.',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 4, 'location': 4, 'value': 4},
            },
            {
                'title': 'Perfect Honeymoon Destination',
                'body': 'We celebrated our honeymoon at Bloom Addis and it was magical. The hotel arranged a romantic room setup with flowers and champagne. The staff were so warm and congratulated us throughout our stay. We enjoyed couples spa treatments and romantic dinners. The memories we made here will last forever. Thank you to the entire team!',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 5, 'location': 4, 'value': 5},
            },
            {
                'title': 'Excellent for Families',
                'body': 'Traveled with my family and the hotel accommodated us wonderfully. Our room was spacious enough for all of us. The kids loved the pool and the staff were patient and kind with them. The restaurant had options that pleased both adults and children. Safe, clean, and family-friendly. A great choice for families visiting Addis.',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 4, 'location': 4, 'value': 4},
            },
            {
                'title': 'Highly Recommend!',
                'body': 'One of the best hotels I have stayed in Africa. Everything from the elegant lobby to the well-appointed rooms speaks of quality. The concierge helped us plan our city tours and arranged reliable transportation. Breakfast was fresh and delicious with both local and international options. Security was visible and we felt safe throughout. Will definitely return!',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 5, 'location': 5, 'value': 4},
            },
            {
                'title': 'Good Stay with Minor Issues',
                'body': 'Overall a good experience. The room was nice and clean, bed was comfortable. WiFi was fast which was important for work. Had a small issue with hot water one morning but maintenance fixed it quickly. Food at the restaurant was tasty but a bit pricey. Staff were helpful. Would recommend with these minor notes.',
                'ratings': {'comfort': 4, 'clean': 5, 'service': 4, 'food': 4, 'location': 4, 'value': 3},
            },
            {
                'title': 'Beautiful Rooms and Great Service',
                'body': 'The room exceeded my expectations - modern design with traditional Ethiopian art pieces. Very Instagram-worthy! The bed was extremely comfortable and blackout curtains ensured good sleep. Housekeeping kept everything spotless. The spa offers excellent massages. Great place for both work and relaxation.',
                'ratings': {'comfort': 5, 'clean': 5, 'service': 5, 'food': 4, 'location': 4, 'value': 4},
            },
        ]

        guest_names = [
            'Sarah Johnson', 'Michael Chen', 'Aisha Mohammed', 'David Anderson',
            'Fatima Hassan', 'James Williams', 'Tigist Bekele', 'Robert Taylor',
            'Meron Alemayehu', 'Emma Wilson', 'Ahmed Ali', 'Jennifer Martinez',
        ]

        # Get rooms
        rooms = list(Room.objects.all())
        if not rooms:
            self.stdout.write(self.style.ERROR('✗ No rooms found. Please seed rooms first.'))
            return

        # Get or create demo guests
        guests = []
        for i, name in enumerate(guest_names[:len(reviews_data)]):
            email = f'guest{i+1}@example.com'
            guest, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'name': name,
                    'phone': f'+251911{100000 + i}',
                    'nationality': random.choice(['Ethiopian', 'American', 'British', 'German', 'French']),
                    'role': 'guest',
                }
            )
            if created:
                guest.set_password('guest123')
                guest.save()
            guests.append(guest)

        created_count = 0
        for i, (guest, review_data) in enumerate(zip(guests, reviews_data)):
            # Select a random room
            room = random.choice(rooms)

            # Create or get a checked-out booking for this guest/room
            check_out_date = timezone.now().date() - timedelta(days=random.randint(7, 90))
            check_in_date = check_out_date - timedelta(days=random.randint(1, 5))

            booking, booking_created = Booking.objects.get_or_create(
                guest=guest,
                room=room,
                check_in=check_in_date,
                defaults={
                    'check_out': check_out_date,
                    'nights': (check_out_date - check_in_date).days,
                    'adults': random.randint(1, 3),
                    'kids': random.randint(0, 2),
                    'guest_name': guest.name,
                    'guest_email': guest.email,
                    'guest_phone': guest.phone,
                    'status': 'checked-out',
                    'payment_status': 'paid',
                    'total_price': float(room.price) * (check_out_date - check_in_date).days,
                    'price_per_night': float(room.price),
                }
            )

            # Ensure booking is checked-out
            if booking.status != 'checked-out':
                booking.status = 'checked-out'
                booking.save()

            # Check if review already exists for this booking
            if hasattr(booking, 'review'):
                self.stdout.write(f'  ⊙ Review already exists for {guest.name} - {room.name}')
                continue

            # Create review
            ratings = review_data['ratings']
            review = Review.objects.create(
                guest=guest,
                guest_name=guest.name,
                booking=booking,
                room=room,
                room_name=room.name,
                title=review_data['title'],
                body=review_data['body'],
                rating_room_comfort=ratings.get('comfort', 5),
                rating_cleanliness=ratings.get('clean', 5),
                rating_service=ratings.get('service', 5),
                rating_food_dining=ratings.get('food', 4),
                rating_location=ratings.get('location', 4),
                rating_value=ratings.get('value', 4),
                is_published=True,  # Auto-publish demo reviews
                created_at=timezone.now() - timedelta(days=random.randint(1, 60)),
            )
            # overall_rating is auto-calculated on save
            created_count += 1
            self.stdout.write(
                f'  ✓ Created review: {guest.name} - {room.name} ({review.overall_rating}★)'
            )

        self.stdout.write(
            self.style.SUCCESS(f'\n✓ Successfully seeded {created_count} reviews!')
        )
        self.stdout.write(f'  Total reviews in database: {Review.objects.count()}')
        self.stdout.write(f'  Published reviews: {Review.objects.filter(is_published=True).count()}')
