import os
import django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "hotel_backend.settings")
django.setup()

from hr.models import EmployeeDocument

deleted = 0
for doc in EmployeeDocument.objects.all():
    try:
        if not os.path.exists(doc.file.path):
            print(f"Deleting: {doc.name}")
            doc.delete()
            deleted += 1
    except Exception as e:
        print(f"Deleting invalid: {doc.name}")
        doc.delete()
        deleted += 1

print(f"\nDone! Deleted {deleted} invalid documents")
print(f"Remaining documents: {EmployeeDocument.objects.count()}")
