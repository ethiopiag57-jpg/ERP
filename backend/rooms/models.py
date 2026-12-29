"""
Room models for Bloom Addis Hotel.
"""
from django.db import models


class PhysicalRoom(models.Model):
    """
    A concrete, bookable physical room unit belonging to a room category (Room).
    e.g. Room 101, 102, 103 are all physical units of type "Deluxe Suite".
    """
    STATUS_CHOICES = [
        ('available',     'Available'),
        ('maintenance',   'Maintenance'),
        ('out_of_service','Out of Service'),
    ]

    room_type  = models.ForeignKey(
        'Room',
        on_delete=models.CASCADE,
        related_name='units',
        help_text='The room category/type this physical unit belongs to.',
    )
    room_number = models.CharField(
        max_length=20,
        unique=True,
        help_text='Room identifier, e.g. "101", "201A", "Penthouse".',
    )
    floor       = models.PositiveSmallIntegerField(
        null=True, blank=True,
        help_text='Floor number (optional).',
    )
    notes       = models.TextField(blank=True)
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['room_type', 'room_number']
        verbose_name = 'Physical Room Unit'
        verbose_name_plural = 'Physical Room Units'

    def __str__(self):
        return f'Room {self.room_number} ({self.room_type.name})'

    @property
    def is_occupied_today(self):
        """Return True if this unit has an active checked-in booking today."""
        from django.utils import timezone
        today = timezone.localdate()
        return self.assigned_bookings.filter(
            status='checked-in',
            check_in__lte=today,
            check_out__gt=today,
        ).exists()


class Room(models.Model):
    TIER_CHOICES = [
        ('standard', 'Standard'),
        ('premium',  'Premium'),
    ]

    name        = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    size        = models.PositiveIntegerField(help_text='Room area in m²')
    max_person  = models.PositiveSmallIntegerField()
    price       = models.DecimalField(max_digits=8, decimal_places=2, help_text='Price per night in USD')
    tier        = models.CharField(max_length=20, choices=TIER_CHOICES, default='standard')
    is_available = models.BooleanField(default=True)
    quantity    = models.PositiveSmallIntegerField(
        default=1,
        help_text='Number of physical rooms of this type available in the hotel',
    )
    image       = models.ImageField(upload_to='rooms/', blank=True)
    image_lg    = models.ImageField(upload_to='rooms/lg/', blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['price']

    def __str__(self):
        return f'{self.name} (${self.price}/night)'


class RoomImage(models.Model):
    """Extra gallery images for a room."""
    room  = models.ForeignKey(Room, related_name='gallery', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='rooms/gallery/')
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f'Image #{self.order} — {self.room.name}'


class Facility(models.Model):
    """A facility (amenity) that can be assigned to rooms."""
    name      = models.CharField(max_length=100, unique=True)
    icon_name = models.CharField(max_length=100, blank=True, help_text='React-Icons name, e.g. FaWifi')

    class Meta:
        verbose_name_plural = 'Facilities'
        ordering = ['name']

    def __str__(self):
        return self.name


class RoomFacility(models.Model):
    """Many-to-many through table for Room ↔ Facility."""
    room     = models.ForeignKey(Room, related_name='facilities', on_delete=models.CASCADE)
    facility = models.ForeignKey(Facility, related_name='rooms', on_delete=models.CASCADE)

    class Meta:
        unique_together = ('room', 'facility')

    def __str__(self):
        return f'{self.room.name} — {self.facility.name}'
