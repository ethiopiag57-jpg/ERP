"""
Review model for Bloom Addis Hotel.
A review is linked to a specific booking (checked-out) and the room it belongs to.
Each booking can only have one review.
"""
from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
from bookings.models import Booking
from rooms.models import Room

User = get_user_model()


class Review(models.Model):
    # Who reviewed
    guest        = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='reviews',
        limit_choices_to={'role': 'guest'},
    )
    guest_name   = models.CharField(max_length=200)  # snapshot (supports anon / edge cases)

    # What was reviewed
    booking      = models.OneToOneField(
        Booking, on_delete=models.CASCADE, related_name='review',
        help_text='One review per booking.'
    )
    room         = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='reviews')
    room_name    = models.CharField(max_length=200)  # snapshot

    # Star ratings per category (1–5)
    rating_room_comfort  = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], default=0)
    rating_cleanliness   = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], default=0)
    rating_service       = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], default=0)
    rating_food_dining   = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], default=0)
    rating_location      = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], default=0)
    rating_value         = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], default=0)

    # Calculated average (stored for easy querying)
    overall_rating = models.DecimalField(max_digits=3, decimal_places=1, default=0)

    # Review text
    title   = models.CharField(max_length=200)
    body    = models.TextField(max_length=2000)

    # Moderation
    is_published = models.BooleanField(default=False,
        help_text='Only published reviews appear publicly.')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        # Auto-calculate overall as average of non-zero category ratings
        cats = [
            self.rating_room_comfort, self.rating_cleanliness,
            self.rating_service, self.rating_food_dining,
            self.rating_location, self.rating_value,
        ]
        non_zero = [c for c in cats if c > 0]
        if non_zero:
            self.overall_rating = round(sum(non_zero) / len(non_zero), 1)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.guest_name} — {self.room_name} ({self.overall_rating}★)'
