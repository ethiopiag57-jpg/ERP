"""
Serializers for the reviews app.
"""
from rest_framework import serializers
from bookings.models import Booking
from .models import Review


class ReviewCreateSerializer(serializers.Serializer):
    """
    POST /api/v1/reviews/
    Matches the GuestReview.tsx form payload exactly.
    """
    booking_id            = serializers.IntegerField()
    title                 = serializers.CharField(max_length=200)
    body                  = serializers.CharField(max_length=2000)
    rating_room_comfort   = serializers.IntegerField(min_value=0, max_value=5, default=0)
    rating_cleanliness    = serializers.IntegerField(min_value=0, max_value=5, default=0)
    rating_service        = serializers.IntegerField(min_value=0, max_value=5, default=0)
    rating_food_dining    = serializers.IntegerField(min_value=0, max_value=5, default=0)
    rating_location       = serializers.IntegerField(min_value=0, max_value=5, default=0)
    rating_value          = serializers.IntegerField(min_value=0, max_value=5, default=0)

    def validate_booking_id(self, value):
        try:
            booking = Booking.objects.get(pk=value)
        except Booking.DoesNotExist:
            raise serializers.ValidationError('Booking not found.')

        if booking.status != 'checked-out':
            raise serializers.ValidationError(
                'You can only review a completed (checked-out) stay.'
            )

        if hasattr(booking, 'review'):
            raise serializers.ValidationError(
                'You have already submitted a review for this booking.'
            )

        self._booking = booking
        return value

    def validate(self, attrs):
        cats = [
            attrs.get('rating_room_comfort', 0),
            attrs.get('rating_cleanliness', 0),
            attrs.get('rating_service', 0),
            attrs.get('rating_food_dining', 0),
            attrs.get('rating_location', 0),
            attrs.get('rating_value', 0),
        ]
        if all(c == 0 for c in cats):
            raise serializers.ValidationError(
                'Please rate at least one category.'
            )
        return attrs

    def create(self, validated_data):
        booking = self._booking
        # 'guest' is passed via serializer.save(guest=request.user), which
        # DRF merges into validated_data before calling create().
        guest   = validated_data.pop('guest', None)

        review = Review.objects.create(
            guest                = guest,
            guest_name           = booking.guest_name,
            booking              = booking,
            room                 = booking.room,
            room_name            = booking.room_name,
            title                = validated_data['title'],
            body                 = validated_data['body'],
            rating_room_comfort  = validated_data.get('rating_room_comfort', 0),
            rating_cleanliness   = validated_data.get('rating_cleanliness', 0),
            rating_service       = validated_data.get('rating_service', 0),
            rating_food_dining   = validated_data.get('rating_food_dining', 0),
            rating_location      = validated_data.get('rating_location', 0),
            rating_value         = validated_data.get('rating_value', 0),
        )
        return review


class ReviewSerializer(serializers.ModelSerializer):
    """Full review detail — used for read responses."""
    class Meta:
        model  = Review
        fields = [
            'id', 'guest', 'guest_name',
            'booking', 'room', 'room_name',
            'rating_room_comfort', 'rating_cleanliness', 'rating_service',
            'rating_food_dining', 'rating_location', 'rating_value',
            'overall_rating', 'title', 'body',
            'is_published', 'created_at',
        ]
        read_only_fields = ['id', 'guest', 'guest_name', 'room', 'room_name',
                            'overall_rating', 'is_published', 'created_at']


class PublicReviewSerializer(serializers.ModelSerializer):
    """Published reviews shown on the public website."""
    class Meta:
        model  = Review
        fields = [
            'id', 'guest_name', 'room_name',
            'overall_rating',
            'rating_room_comfort', 'rating_cleanliness', 'rating_service',
            'rating_food_dining', 'rating_location', 'rating_value',
            'title', 'body', 'created_at',
        ]
