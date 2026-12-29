"""
Booking model for Bloom Addis Hotel.
Mirrors the frontend Booking TypeScript interface exactly.
"""
import random
import string
from django.db import models
from django.contrib.auth import get_user_model
from rooms.models import Room, PhysicalRoom

User = get_user_model()


def generate_confirmation_code():
    """Generate ABH-YYYYMMDD-XXXXX style code."""
    from datetime import date
    date_str = date.today().strftime('%Y%m%d')
    suffix   = ''.join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f'ABH-{date_str}-{suffix}'


class Booking(models.Model):
    STATUS_CHOICES = [
        ('pending',     'Pending'),
        ('confirmed',   'Confirmed'),
        ('checked-in',  'Checked In'),
        ('checked-out', 'Checked Out'),
        ('cancelled',   'Cancelled'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('unpaid',   'Unpaid'),
        ('paid',     'Paid'),
        ('credit',   'Credit Bill'),
        ('refunded', 'Refunded'),
    ]

    # Room reference (FK → keeps data even if Room record is updated)
    room             = models.ForeignKey(Room, on_delete=models.PROTECT, related_name='bookings')
    room_name        = models.CharField(max_length=200)   # snapshot at booking time
    room_image       = models.CharField(max_length=500, blank=True)  # URL snapshot

    # Guest (nullable so anonymous bookings are allowed as in the frontend)
    guest            = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='bookings',
        limit_choices_to={'role': 'guest'},
    )
    guest_name       = models.CharField(max_length=200)
    guest_email      = models.EmailField()
    guest_phone      = models.CharField(max_length=30)
    special_requests = models.TextField(blank=True)

    # Dates
    check_in         = models.DateField()
    check_out        = models.DateField()
    nights           = models.PositiveSmallIntegerField()

    # Pricing (snapshot so price changes don't affect existing bookings)
    price_per_night  = models.DecimalField(max_digits=8, decimal_places=2)
    total_price      = models.DecimalField(max_digits=10, decimal_places=2)

    # Guests
    adults           = models.PositiveSmallIntegerField(default=1)
    kids             = models.PositiveSmallIntegerField(default=0)

    # Status
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_status   = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='unpaid')

    # Physical room unit assigned to this booking (assigned at check-in)
    assigned_unit    = models.ForeignKey(
        PhysicalRoom,
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='assigned_bookings',
        help_text='Physical room number assigned at check-in.',
    )

    # Identifiers
    confirmation_code = models.CharField(max_length=50, unique=True, editable=False)
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.confirmation_code:
            # Ensure uniqueness
            code = generate_confirmation_code()
            while Booking.objects.filter(confirmation_code=code).exists():
                code = generate_confirmation_code()
            self.confirmation_code = code
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.confirmation_code} — {self.guest_name} → {self.room_name}'
    
    @property
    def folio_total(self):
        """Calculate total of all folio charges."""
        from django.db.models import Sum
        total = self.folio_charges.aggregate(total=Sum('amount'))['total']
        return total or 0
    
    @property
    def grand_total(self):
        """Total including room charges and folio charges."""
        return self.total_price + self.folio_total
