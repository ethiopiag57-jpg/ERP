"""
FolioCharge model — tracks extra charges during a guest's stay.
"""
from django.db import models
from .models import Booking


class FolioCharge(models.Model):
    """
    Represents an extra charge added to a booking during the guest's stay.
    Examples: Restaurant, Bar, Spa, Laundry, Minibar, Room Service, etc.
    """
    
    CATEGORY_CHOICES = [
        ('room_charge',    'Room Charge'),
        ('laundry',        'Laundry'),
        ('service_charge', 'Service Charge'),
        ('restaurant',     'Restaurant'),
        ('bar',            'Bar'),
        ('spa',            'Spa'),
        ('minibar',        'Minibar'),
        ('room_service',   'Room Service'),
        ('telephone',      'Telephone'),
        ('parking',        'Parking'),
        ('other',          'Other'),
    ]
    
    booking     = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='folio_charges',
        help_text='The booking this charge belongs to'
    )
    
    category    = models.CharField(
        max_length=30,
        choices=CATEGORY_CHOICES,
        default='other',
        help_text='Type of charge'
    )
    
    description = models.CharField(
        max_length=200,
        help_text='Detailed description of the charge'
    )
    
    amount      = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text='Charge amount in USD'
    )
    
    charged_at  = models.DateTimeField(
        auto_now_add=True,
        help_text='When the charge was added'
    )
    
    added_by    = models.ForeignKey(
        'accounts.User',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='folio_charges_added',
        help_text='Staff member who added this charge'
    )
    
    notes       = models.TextField(
        blank=True,
        help_text='Additional notes about this charge'
    )
    
    class Meta:
        ordering = ['-charged_at']
        indexes = [
            models.Index(fields=['booking', '-charged_at']),
            models.Index(fields=['category']),
        ]
    
    def __str__(self):
        return f'{self.booking.confirmation_code} — {self.category}: ${self.amount}'
