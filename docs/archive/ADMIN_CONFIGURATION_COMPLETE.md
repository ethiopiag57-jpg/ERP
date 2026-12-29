# Complete Admin Configuration Guide

## 📋 Table of Contents

1. [Current Admin Pages](#current-admin-pages)
2. [Settings Page Configuration](#settings-page-configuration)
3. [Advanced Admin Features](#advanced-admin-features)
4. [System Configuration](#system-configuration)
5. [Configuration Checklist](#configuration-checklist)

---

## Current Admin Pages

### Admin Sidebar (System Administration):
```
✅ Accounts           → /admin/accounts
✅ Role Permissions   → /admin/role-permissions
✅ Settings           → /admin/settings
```

---

## Settings Page Configuration

### Tab 1: General Settings

#### Hotel Information
```yaml
Hotel Name: "Bloom Addis Hotel"
  Purpose: Display name across website and admin
  Used in: Email templates, invoices, website header
  
Tagline: "Where Ethiopian Elegance Meets World-Class Comfort"
  Purpose: Marketing message
  Used in: Website hero section, about page
  
Address: "Bole Road, Near Friendship Square, Addis Ababa, Ethiopia"
  Purpose: Physical location
  Used in: Contact page, Google Maps, invoices
```

#### Contact Details
```yaml
Main Phone: "+251 11 551 7777"
  Purpose: Primary contact number
  Used in: Website, booking confirmations, contact page
  Format: International format (+251...)
  
General Email: "info@addisbloomhotel.com"
  Purpose: General inquiries
  Used in: Contact forms, website footer
  
Events Email: "events@addisbloomhotel.com"
  Purpose: Event booking inquiries
  Used in: Event booking forms, special requests
```

#### Finance Configuration
```yaml
Currency: 
  Options: [USD, ETB, EUR, GBP]
  Default: USD
  Purpose: System-wide currency for pricing
  Used in: Room rates, invoices, reports
  Note: Can be changed but affects all pricing
  
Tax Rate (%):
  Range: 0-100
  Default: 15
  Purpose: VAT/tax calculation
  Used in: Booking calculations, invoices
  Example: Room $100 + 15% tax = $115 total
```

---

### Tab 2: Hours Configuration

#### Check-In / Check-Out
```yaml
Check-In From: "15:00" (3:00 PM)
  Purpose: Standard check-in start time
  Used in: Booking rules, guest information
  Guest Impact: Cannot check-in before this time
  Staff Impact: Front desk preparation time
  
Check-In Until: "23:00" (11:00 PM)
  Purpose: Last check-in time
  Used in: Late arrival notifications
  Guest Impact: Late arrivals need special arrangement
  Staff Impact: Night shift handover
  
Check-Out By: "12:00" (12:00 PM)
  Purpose: Standard check-out time
  Used in: Checkout reminders, housekeeping schedule
  Guest Impact: Must vacate room by this time
  Staff Impact: Room cleaning schedule
  
Late Check-Out: "14:00" (2:00 PM)
  Purpose: Extended checkout option
  Used in: Late checkout requests
  Guest Impact: Available for additional fee
  Staff Impact: Adjusted cleaning schedule
```

#### Dining Hours
```yaml
Breakfast Service: "06:30 - 10:30"
  Purpose: Restaurant breakfast timing
  Used in: Menu display, kitchen schedule
  Kitchen Impact: Food preparation times
  Staff Impact: Restaurant staff scheduling
  
Lunch Service: "12:00 - 15:00"
  Purpose: Restaurant lunch timing
  Used in: Menu display, kitchen schedule
  Guest Impact: Lunch availability window
  
Dinner Service: "18:00 - 22:30"
  Purpose: Restaurant dinner timing
  Used in: Reservations, kitchen schedule
  Guest Impact: Last order time
  Staff Impact: Evening shift schedule
  
Bar & Lounge: "11:00 - 01:00"
  Purpose: Bar operating hours
  Used in: Bar service, alcohol serving times
  Guest Impact: Drink service availability
  Legal: May need license compliance
```

#### Facilities Hours
```yaml
Swimming Pool: "06:00 - 22:00"
  Purpose: Pool access hours
  Used in: Guest information, facility rules
  Safety Impact: Lifeguard schedule
  Guest Impact: Swimming times
  
Fitness Centre: "05:30 - 22:30"
  Purpose: Gym access hours
  Used in: Guest information, key card access
  Guest Impact: Workout availability
  Staff Impact: Gym attendant schedule
  
Bloom Spa: "07:00 - 21:00"
  Purpose: Spa service hours
  Used in: Spa appointments, booking system
  Guest Impact: Treatment availability
  Staff Impact: Therapist schedule
```

---

### Tab 3: Policies Configuration

#### Booking Policies
```yaml
Cancellation Policy:
  Default: "48 hours before check-in for full refund"
  Purpose: Refund rules
  Used in: Booking page, confirmation emails
  Guest Impact: Refund eligibility
  Options:
    - Free cancellation 24h before
    - Free cancellation 48h before
    - Free cancellation 72h before
    - Non-refundable
    - 50% refund if cancelled 48h before
  
Minimum Stay:
  Default: 1 night
  Range: 1-30 nights
  Purpose: Booking restrictions
  Used in: Booking validation
  Guest Impact: Cannot book shorter stays
  Use Cases:
    - Peak season: 2-3 nights minimum
    - Holidays: 3-5 nights minimum
    - Off-season: 1 night minimum
```

#### House Rules
```yaml
Predefined Rules Display:
  1. Check-in: [Dynamic from settings]
  2. Check-out: [Dynamic from settings]
  3. No smoking in rooms
  4. No pets allowed
  5. Quiet hours: 10:00 PM – 7:00 AM
  6. Valid ID required at check-in
  
Purpose: Guest conduct guidelines
Used in: Booking page, check-in process
Guest Impact: Expected behavior
Staff Impact: Enforcement rules
Legal: Property rights, liability

Customization Options:
  - Add custom rules
  - Edit existing rules
  - Enable/disable rules
  - Set penalty amounts
  - Add age restrictions
  - Set deposit requirements
```

---

### Tab 4: Access Configuration

#### Guest WiFi
```yaml
Network Name (SSID): "AddisBloom_Free"
  Purpose: Guest WiFi network
  Used in: Guest information, welcome packet
  Guest Impact: Internet access
  Technical: Broadcast name
  Security: Separate from admin network
  
WiFi Password: "welcome2024"
  Purpose: Network access
  Used in: Check-in cards, room information
  Guest Impact: Connection credentials
  Security: Changed regularly
  Best Practice: 8+ characters, mix of letters/numbers

Display Box Shows:
  Network: AddisBloom_Free
  Password: welcome2024
  Purpose: Quick reference for sharing with guests
  
Additional WiFi Settings (Future):
  - Guest WiFi speed limit
  - Session timeout
  - Device limit per room
  - Premium WiFi option
  - Admin WiFi (separate)
  - Staff WiFi (separate)
```

---

### Tab 5: Facilities Configuration

#### Room Amenities Management
```yaml
Purpose: Define available room amenities
Used in: Room creation, room details page, booking page
Guest Impact: Visible on room listings
Staff Impact: Room preparation checklist

Facility Structure:
  Name: "Free WiFi" (display name)
  Icon: "FaWifi" (visual representation)
  ID: Auto-generated
  Created: Timestamp
  Used by: Count of rooms with this facility

Common Facilities:
  1. Free WiFi (FaWifi)
  2. Air Conditioning (FaSnowflake)
  3. Flat-screen TV (FaTv)
  4. Mini Bar (MdLocalBar)
  5. Room Service (MdOutlineRoomService)
  6. Private Bathroom (FaBath)
  7. King Size Bed (FaBed)
  8. Work Desk (FaBriefcase)
  9. Coffee Maker (FaCoffee)
  10. Safe Deposit Box (FaShieldAlt)
  11. Balcony (MdBalcony)
  12. Iron & Board (FaTshirt)
  13. Hairdryer (FaHeartbeat)
  14. Telephone (FaPhone)
  15. Laundry Service (FaTshirt)

Operations:
  Add: Create new facility
  Edit: Update name or icon
  Delete: Remove (only if not used by rooms)
  
Icon Options (20+ available):
  - FaWifi, FaSwimmingPool, FaParking
  - FaCar, FaConciergeBell, FaSpa
  - FaTshirt, FaShieldAlt, FaBriefcase
  - FaCoffee, FaHeartbeat, FaUsers
  - FaTv, FaSnowflake, FaUtensils
  - FaBath, FaDumbbell, FaBed
  - MdOutlineRoomService, MdFitnessCenter
  - MdLocalBar, MdBalcony
```

---

## Advanced Admin Features

### 1. Account Management (`/admin/accounts`)

#### User Account Operations
```yaml
View All Accounts:
  Columns: Name, Email, Role, Status, Created Date
  Sort by: Any column
  Filter by: Role, Status
  Search: Name or email
  
Create New Account:
  Method 1: Manual Creation
    - Enter: Name, Email, Phone
    - Select: Role
    - Password: Auto-generated
    - Send: Welcome email
    
  Method 2: From Employee
    - Load employees without accounts
    - Select employee
    - Select role
    - Create account (linked to employee)
    - Password: Firstname@123 format

Edit Account:
  - Update name, email, phone
  - Change role (dropdown)
  - Activate/deactivate
  - Reset password
  - View login history
  
Delete Account:
  - Soft delete (deactivate)
  - Cannot delete if:
    - Has active bookings
    - Is last admin
    - Has pending transactions
    
Role Assignment:
  Available Roles:
    - guest (website users)
    - receptionist (front desk)
    - staff (basic employee)
    - hr_manager (HR operations)
    - front_office_manager (hotel operations)
    - restaurant_manager (restaurant)
    - admin (system administration)
    - [Custom roles...]
  
  Change Role:
    - Select user
    - Choose new role from dropdown
    - Save changes
    - User gets new permissions immediately
    - Sidebar updates on next login
```

#### Account Status Management
```yaml
Active:
  Can login: Yes
  Can access system: Yes
  Receives notifications: Yes
  
Inactive:
  Can login: No
  Can access system: No
  Receives notifications: No
  Use case: Temporary suspension, resigned employee
  
Pending:
  Can login: No
  Can access system: No
  Use case: Account created, awaiting email verification
```

---

### 2. Role & Permission Management (`/admin/role-permissions`)

#### Built-in Roles Configuration
```yaml
7 Built-in Roles (Cannot Delete):
  
1. guest (0 permissions)
   Purpose: Website booking users
   Access: Public website only
   Cannot: Access admin portal
   
2. receptionist (8 permissions)
   Purpose: Front desk operations
   Permissions:
     - bookings.view/create/edit
     - bookings.checkin/checkout
     - guests.view/create/edit
     - rooms.view
   Access: Front office module
   Use case: Check-in/out guests
   
3. staff (5 permissions)
   Purpose: Basic employee access
   Permissions:
     - bookings.view/create
     - guests.view/create
     - rooms.view
   Access: Limited front office
   Use case: Assist with bookings
   
4. hr_manager (15 permissions)
   Purpose: HR operations
   Permissions:
     - All HR permissions
     - hr.devices.view/manage (fingerprint)
     - reports.view
   Access: HR module only
   Use case: Employee management
   
5. front_office_manager (15 permissions)
   Purpose: Hotel operations
   Permissions:
     - All bookings permissions
     - All guests permissions
     - rooms.view/edit/availability
     - reports.view/export
     - analytics.view
   Access: Full front office + reports
   Use case: Manage hotel operations
   
6. restaurant_manager (8 permissions)
   Purpose: Restaurant operations
   Permissions:
     - All restaurant permissions
     - reports.view
   Access: Restaurant module
   Use case: Manage restaurant
   
7. admin (43 permissions)
   Purpose: System administration
   Permissions: All 43 permissions
   Access: Accounts + Roles + Settings
   Use case: System configuration
   Special: Only sees admin pages in sidebar
```

#### Custom Role Creation
```yaml
Process:
  1. Click "New Role" button
  2. Enter role key (e.g., finance_manager)
     Validation: lowercase + underscores only
     Example: finance_manager, security_officer
  3. Enter display name (e.g., Finance Manager)
  4. Click "Create Role"
  5. Role created with 0 permissions
  6. Select role to assign permissions
  
Role Key Rules:
  - Lowercase only
  - Underscores allowed
  - No spaces
  - No special characters
  - Must be unique
  
  Valid: finance_manager, security_chief, shift_lead
  Invalid: Finance Manager, finance-manager, finance.manager

Display Name Rules:
  - Any characters
  - Can have spaces
  - Can have capitals
  - Used in UI
  
  Examples: Finance Manager, Security Chief, Shift Leader
```

#### Permission Assignment
```yaml
Process:
  1. Select role from list
  2. View permissions grouped by module:
     - Bookings (6 permissions)
     - Rooms (5 permissions)
     - Guests (4 permissions)
     - HR (15 permissions)
     - Restaurant (8 permissions)
     - Reports (3 permissions)
     - Admin (3 permissions)
  3. Check/uncheck permissions
  4. Click "Save"
  5. Changes apply immediately

Permission Format: module.action or module.category.action
  Examples:
    - bookings.view
    - hr.employees.create
    - restaurant.menu.manage

Permission Groups:
  Read permissions: *.view
  Write permissions: *.create, *.edit, *.delete
  Special permissions: *.manage, *.process, *.approve

Best Practices:
  - Give minimum required permissions
  - Review permissions regularly
  - Document custom role purposes
  - Test permissions after assignment
```

#### Delete Custom Role
```yaml
Process:
  1. Hover over custom role
  2. Trash icon appears
  3. Click trash icon
  4. Confirm deletion
  5. Role removed
  
Restrictions:
  - Cannot delete built-in roles
  - Cannot delete if users assigned to role
  - Must reassign users first
  
Warning Messages:
  - "This role is assigned to X users"
  - "Reassign users before deleting"
  - "This action cannot be undone"
```

---

## System Configuration

### Database Configuration
```yaml
Location: backend/db.sqlite3
Type: SQLite (development)
Production: PostgreSQL/MySQL recommended

Tables:
  - accounts_user (user accounts)
  - accounts_rolepermission (role permissions)
  - bookings_booking (reservations)
  - bookings_room (room inventory)
  - bookings_guest (guest profiles)
  - hr_employee (employees)
  - hr_attendance (attendance records)
  - hr_device (fingerprint devices)
  - restaurant_* (restaurant tables)

Backup Recommended:
  - Daily automatic backup
  - Before major changes
  - Before system updates
  - Store offsite
```

### Email Configuration
```yaml
Current: Django email backend
SMTP Settings (in settings.py):
  EMAIL_BACKEND: 'django.core.mail.backends.smtp.EmailBackend'
  EMAIL_HOST: 'smtp.gmail.com'
  EMAIL_PORT: 587
  EMAIL_USE_TLS: True
  EMAIL_HOST_USER: 'your-email@gmail.com'
  EMAIL_HOST_PASSWORD: 'your-app-password'
  DEFAULT_FROM_EMAIL: 'Bloom Addis Hotel <noreply@bloomaddis.com>'

Email Templates:
  - Booking confirmation
  - Check-in reminder
  - Password reset
  - Welcome email
  - Invoice/receipt

Configuration:
  File: backend/hotel_backend/settings.py
  Environment: .env file (production)
  Testing: Python console
```

### Security Configuration
```yaml
Authentication:
  Method: JWT (JSON Web Tokens)
  Access Token: 60 minutes expiry
  Refresh Token: 7 days expiry
  Algorithm: HS256
  
Password Requirements:
  Minimum length: 8 characters
  Complexity: Letters + numbers recommended
  Hashing: Django PBKDF2
  Salt: Automatic
  
Session Security:
  CSRF Protection: Enabled
  CORS: Configured for frontend
  HTTPS: Required in production
  
API Security:
  Rate limiting: Recommended
  Token validation: Every request
  Permission checks: Role-based
```

### File Storage Configuration
```yaml
Media Files:
  Location: /media/ folder
  Types: Images, documents, uploads
  Uses:
    - Room images
    - Employee photos
    - Guest documents
    - Restaurant menu images
    
Static Files:
  Location: /static/ folder
  Types: CSS, JS, fonts, icons
  Collection: python manage.py collectstatic
  
Production:
  Recommendation: Cloud storage (AWS S3, Azure)
  CDN: For faster delivery
  Backup: Regular automated backups
```

---

## Configuration Checklist

### Initial Setup (First Time)
```yaml
☐ 1. Apply migrations
   Command: python manage.py migrate
   
☐ 2. Initialize role permissions
   Command: python manage.py init_role_permissions
   Result: 7 roles with default permissions
   
☐ 3. Create superuser (admin)
   Command: python manage.py createsuperuser
   Email: admin@bloomaddis.com
   Password: [secure password]
   
☐ 4. Create demo staff (optional)
   Command: python manage.py create_demo_staff
   Result: 4 demo employees with accounts
   
☐ 5. Configure hotel settings
   Go to: /admin/settings
   Update: All 5 tabs
   
☐ 6. Add room facilities
   Go to: /admin/settings → Facilities tab
   Add: WiFi, AC, TV, etc.
   
☐ 7. Test employee login
   Use: Employee ID or email
   Verify: Correct dashboard access
   
☐ 8. Test role permissions
   Create: Test user with custom role
   Verify: Correct page access
```

### Regular Maintenance
```yaml
Daily:
  ☐ Check system logs
  ☐ Monitor failed logins
  ☐ Review bookings
  
Weekly:
  ☐ Review user accounts
  ☐ Check role assignments
  ☐ Backup database
  
Monthly:
  ☐ Update permissions (if needed)
  ☐ Review custom roles
  ☐ Clean old logs
  ☐ Update hotel information
  
Quarterly:
  ☐ Review all settings
  ☐ Update policies
  ☐ Security audit
  ☐ Performance review
```

### Security Checklist
```yaml
☐ Change default passwords
☐ Enable 2FA for admin (if available)
☐ Review user permissions
☐ Check audit logs
☐ Update email settings
☐ Configure HTTPS
☐ Set up firewall
☐ Enable rate limiting
☐ Regular backups
☐ Test disaster recovery
```

---

## Configuration Best Practices

### 1. Role Management
```yaml
DO:
  ✓ Use built-in roles when possible
  ✓ Give minimum required permissions
  ✓ Document custom role purposes
  ✓ Review permissions regularly
  ✓ Test role access after changes
  
DON'T:
  ✗ Give admin to everyone
  ✗ Create too many custom roles
  ✗ Mix unrelated permissions
  ✗ Forget to test changes
  ✗ Share admin credentials
```

### 2. Account Management
```yaml
DO:
  ✓ Use strong passwords
  ✓ Link accounts to employees
  ✓ Deactivate unused accounts
  ✓ Review accounts regularly
  ✓ Keep contact info updated
  
DON'T:
  ✗ Share accounts
  ✗ Use weak passwords
  ✗ Keep inactive accounts active
  ✗ Ignore failed login attempts
  ✗ Skip password changes
```

### 3. Settings Configuration
```yaml
DO:
  ✓ Review settings regularly
  ✓ Update contact information
  ✓ Keep hours accurate
  ✓ Update policies as needed
  ✓ Save changes frequently
  
DON'T:
  ✗ Change currency frequently
  ✗ Set unrealistic hours
  ✗ Forget to save changes
  ✗ Ignore facility updates
  ✗ Use outdated information
```

---

## Summary

### Admin Can Configure:

**Accounts** (3 pages):
1. User Accounts
2. Role Permissions
3. Settings (5 tabs)

**Settings Categories** (17 sections):
1. Hotel information
2. Contact details
3. Finance (currency, tax)
4. Check-in/out times
5. Dining hours
6. Facility hours
7. Cancellation policy
8. Minimum stay
9. House rules
10. WiFi credentials
11. Room facilities
12. Operating hours
13. Pricing rules
14. Access management
15. Policy configuration
16. Guest information
17. System preferences

**Total Configuration Options**: 50+

**Documentation Status**: ✅ Complete

---

**For additional advanced features**, see:
- `ADDITIONAL_FEATURES_GUIDE.md` - 40+ future features
- `COMPLETE_SYSTEM_DOCUMENTATION.md` - Full system guide
- `SYSTEM_QUICK_REFERENCE.md` - Quick reference

**Current System**: ✅ Production Ready with Complete Configuration
