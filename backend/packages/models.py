"""
Special Offers / Packages for Bloom Addis Hotel.
"""
from django.db import models


class Package(models.Model):
    BADGE_CHOICES = [
        ('percent',   'Percent Off'),
        ('exclusive', 'Exclusive'),
        ('free_night','Free Night'),
        ('custom',    'Custom'),
    ]

    title        = models.CharField(max_length=200)
    subtitle     = models.CharField(max_length=200, blank=True, help_text='Short tag line shown above the title')
    description  = models.TextField(blank=True)
    badge        = models.CharField(max_length=100, blank=True, help_text='e.g. 20% OFF, EXCLUSIVE, 1 NIGHT FREE')
    badge_type   = models.CharField(max_length=20, choices=BADGE_CHOICES, default='custom')
    # Original & discounted price — both optional
    original_price   = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True,
                                           help_text='Price before discount (USD/night)')
    discounted_price = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True,
                                           help_text='Price after discount (USD/night)')
    image        = models.ImageField(upload_to='packages/', blank=True)
    is_active    = models.BooleanField(default=True, help_text='Show on the home page')
    order        = models.PositiveSmallIntegerField(default=0, help_text='Display order (lower = first)')
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']
        verbose_name = 'Package'
        verbose_name_plural = 'Packages'

    def __str__(self):
        return self.title
