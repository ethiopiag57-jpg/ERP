"""
Create admin user for testing
Run with: python create_admin.py
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from accounts.models import User

# Create admin user
email = "admin@hotel.com"
password = "Admin@123"

if User.objects.filter(email=email).exists():
    print(f"✓ Admin user already exists: {email}")
else:
    user = User.objects.create_user(
        email=email,
        password=password,
        name="System Administrator",
        phone="+251912345678",
        nationality="Ethiopian",
        role="admin"
    )
    user.is_staff = True
    user.is_superuser = True
    user.save()
    print(f"✓ Admin user created successfully!")
    print(f"  Email: {email}")
    print(f"  Password: {password}")
    print(f"  Role: admin")

print("\nYou can now login to:")
print("- Admin Portal: http://localhost:3000/admin/login")
print("- Django Admin: http://localhost:8000/admin/")
