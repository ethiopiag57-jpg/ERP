# Admin Quick Start Guide

## 🚀 Getting Started as Admin

Welcome! As an admin user, you have complete control over the hotel management system. This guide will help you get started quickly.

---

## 🔑 Login Information

**Admin Account**:
- Email: `admin@bloomaddis.com`
- Password: `admin123`
- Role: **Admin**

**Access Level**: Full system access

---

## 📍 Admin Dashboard Overview

When you log in, you'll see 3 main sections in the sidebar:

```
┌─────────────────────────────────┐
│  SYSTEM ADMINISTRATION          │
│                                 │
│  👥 Accounts                    │
│  🛡️  Role Permissions           │
│  ⚙️  Settings                   │
└─────────────────────────────────┘
```

---

## 1️⃣ Managing User Accounts

**Go to**: `/admin/accounts`

### Create New User Account:
1. Look for "Create Accounts from Employees" section
2. Click **"Load Employees"** button
3. See list of employees without accounts
4. Click **"Create Account"** next to employee name
5. System shows: Email, Password (save this!)
6. Account created instantly

### Assign Roles:
1. Find user in accounts list
2. Click role dropdown
3. Select new role:
   - `guest` - Website users only
   - `receptionist` - Front desk operations
   - `staff` - Basic employee access
   - `hr_manager` - HR module manager
   - `front_office_manager` - Booking/rooms manager
   - `restaurant_manager` - Restaurant module manager
   - `admin` - Full system access
4. Role changes immediately

### Deactivate User:
1. Find user in list
2. Click **"Deactivate"** button
3. Confirm action
4. User cannot log in anymore

---

## 2️⃣ Managing Roles & Permissions

**Go to**: `/admin/role-permissions`

### View Existing Roles:
- See all 7 built-in roles
- See custom roles you've created
- View permission count for each

### Create Custom Role:
1. Click **"Create New Role"** button
2. Enter role name (e.g., "Finance Manager")
3. Enter role key (lowercase, underscores: `finance_manager`)
4. Enter description
5. Click **"Create Role"**

### Edit Role Permissions:
1. Click **"Edit Permissions"** on any role
2. See 43 permissions across 7 modules:
   - **Bookings** (6 permissions)
   - **Rooms** (5 permissions)
   - **Guests** (4 permissions)
   - **HR** (15 permissions)
   - **Restaurant** (8 permissions)
   - **Reports** (3 permissions)
   - **Admin** (3 permissions)
3. Toggle permissions on/off
4. Click **"Save Permissions"**

### Delete Custom Role:
1. Click **"Delete"** next to custom role
2. Confirm deletion
3. Built-in roles cannot be deleted

---

## 3️⃣ System Settings (12 Tabs)

**Go to**: `/admin/settings`

### Tab 1: General Settings
**What**: Hotel information, contact, currency, tax

**Quick Setup**:
1. Update hotel name and tagline
2. Verify address and phone number
3. Set currency (USD or ETB for Ethiopia)
4. Set tax rate (%)
5. Click **"Save Changes"**

---

### Tab 2: Hours Configuration
**What**: Check-in/out times, dining hours, facility hours

**Quick Setup**:
1. Set check-in time: 15:00 - 23:00
2. Set check-out time: 12:00
3. Set restaurant hours (breakfast, lunch, dinner)
4. Set facility hours (pool, gym, spa)
5. Save

---

### Tab 3: Policies
**What**: Cancellation policy, minimum stay, house rules

**Quick Setup**:
1. Enter cancellation policy text
2. Set minimum stay (nights)
3. Review house rules (auto-generated)
4. Save

---

### Tab 4: Access
**What**: Guest WiFi credentials

**Quick Setup**:
1. Enter WiFi network name (SSID)
2. Enter WiFi password
3. Credentials displayed for guests
4. Save

---

### Tab 5: Facilities
**What**: Room amenities (WiFi, Pool, Parking, etc.)

**How to Add Amenity**:
1. Click **"Add Facility"**
2. Enter name (e.g., "Free WiFi")
3. Select icon from dropdown
4. Click **"Create"**

**How to Edit**:
- Hover over amenity
- Click pencil icon
- Update and save

**How to Delete**:
- Hover over amenity
- Click trash icon
- Confirm deletion

---

### Tab 6: Email Configuration ⭐ NEW
**What**: SMTP settings for automated emails

**Quick Setup**:
1. Toggle **"Enable Email"** ON
2. Enter SMTP details:
   - Host: `smtp.gmail.com`
   - Port: `587`
   - Username: your email
   - Password: your password (click eye to show/hide)
   - From address: `noreply@yourhotel.com`
3. Save

**Supported Providers**:
- Gmail: smtp.gmail.com:587
- Outlook: smtp.office365.com:587
- SendGrid: smtp.sendgrid.net:587
- Mailgun: smtp.mailgun.org:587

---

### Tab 7: Payment Gateway ⭐ NEW
**What**: Online payment processing

**Quick Setup**:
1. Toggle **"Enable Payments"** ON
2. Select payment provider:
   - **Stripe** (International cards)
   - **PayPal** (PayPal + cards)
   - **Chappa** (Ethiopian payments: CBE Birr, Telebirr)
3. Enter API keys:
   - For Stripe: Publishable Key + Secret Key
   - For PayPal: Client ID + Secret
   - For Chappa: Public Key + Secret Key
4. Use eye icon to show/hide secret keys
5. Save

---

### Tab 8: Security ⭐ NEW
**What**: Login security, 2FA, IP whitelisting

**Quick Setup**:
1. Set max login attempts: `5` (recommended)
2. Set session timeout: `60` minutes
3. Toggle **"Two-Factor Authentication"** (optional)
4. Add IP whitelist if needed (comma-separated):
   - Example: `192.168.1.1, 10.0.0.5`
   - ⚠️ Warning: Other IPs will be blocked
5. Save

**Security Best Practices**:
- Use strong passwords
- Enable 2FA for admin accounts
- Limit login attempts
- Set 30-60 minute timeouts
- Review user activity regularly
- Use HTTPS in production

---

### Tab 9: Notifications ⭐ NEW
**What**: Email and SMS notification preferences

**Email Notifications**:
1. Toggle ON for:
   - New booking confirmation
   - Check-in reminder (24h before)
   - Payment received

**SMS Notifications** (optional):
1. Toggle ON for:
   - New booking SMS
   - Check-in reminder SMS
2. When SMS enabled, configure provider:
   - Select Twilio, Nexmo, or Local
   - For Twilio:
     - Account SID
     - Auth Token
     - Phone Number
3. Save

---

### Tab 10: Branding ⭐ NEW
**What**: Theme colors, logos, custom CSS

**Quick Setup**:
1. **Theme Colors**:
   - Click color picker for Primary Color
   - Or enter hex: `#d4a574` (gold)
   - Set Secondary Color: `#1a1a1a` (black)
   
2. **Logos**:
   - Enter Logo URL (shows in header)
   - Enter Favicon URL (browser tab icon)
   - Preview appears automatically
   
3. **Custom CSS** (advanced):
   - Add custom styles in textarea
   - Example:
   ```css
   .btn-primary {
     background-color: #d4a574;
   }
   ```
4. Save

---

### Tab 11: Integrations ⭐ NEW
**What**: Google Analytics, Facebook Pixel, Google Maps

**Quick Setup**:
1. **Google Analytics**:
   - Enter tracking ID: `G-XXXXXXXXXX` (GA4)
   - Or: `UA-XXXXXXXXX-X` (Universal)
   
2. **Facebook Pixel**:
   - Enter Pixel ID for conversion tracking
   
3. **Google Maps**:
   - Enter API Key
   - Follow setup instructions:
     - Go to Google Cloud Console
     - Enable "Maps JavaScript API"
     - Create API Key
     - Paste here
4. Save

---

### Tab 12: Backup & Maintenance ⭐ NEW
**What**: Database backups and maintenance mode

**Automated Backups**:
1. Toggle **"Enable Automated Backups"** ON
2. Select frequency:
   - Hourly
   - **Daily** (recommended)
   - Weekly
   - Monthly
3. Set retention: `30` days
4. See last backup date
5. Click **"Run Manual Backup Now"** anytime

**Maintenance Mode**:
1. Toggle **"Enable Maintenance Mode"** ON
2. Customize message:
   - Default: "System under maintenance. We will be back soon."
3. ⚠️ Warning: Public website becomes unavailable
4. Admin and staff can still access dashboards
5. Use for system updates or scheduled maintenance
6. Save

---

## 🔄 Common Admin Workflows

### Workflow 1: Onboard New Employee
```
1. HR creates employee in HR module
2. Admin goes to Accounts page
3. Click "Load Employees"
4. Find employee name
5. Click "Create Account"
6. Save password shown
7. Give credentials to employee
8. Employee logs in with employee ID + password
```

### Workflow 2: Change User Role
```
1. Go to Accounts page
2. Find user in list
3. Click role dropdown
4. Select new role
5. Change applies immediately
```

### Workflow 3: Create Custom Role
```
1. Go to Role Permissions page
2. Click "Create New Role"
3. Enter: Finance Manager, finance_manager
4. Click "Create Role"
5. Click "Edit Permissions"
6. Toggle permissions needed
7. Save Permissions
8. Go to Accounts, assign role to users
```

### Workflow 4: Configure Email
```
1. Go to Settings → Email tab
2. Toggle "Enable Email" ON
3. Enter Gmail SMTP details
4. Use app password if 2FA enabled
5. Save Changes
6. Test with a booking
```

### Workflow 5: Enable Payments
```
1. Go to Settings → Payment tab
2. Toggle "Enable Payments" ON
3. Select Stripe (or PayPal/Chappa)
4. Get API keys from Stripe Dashboard
5. Enter Publishable Key
6. Enter Secret Key (hide with eye icon)
7. Save Changes
8. Test with test booking
```

### Workflow 6: Customize Branding
```
1. Go to Settings → Branding tab
2. Pick primary color (gold: #d4a574)
3. Upload logo URL
4. Upload favicon URL
5. Add custom CSS if needed
6. Save Changes
7. Refresh to see changes
```

### Workflow 7: Run System Backup
```
1. Go to Settings → Backup tab
2. Click "Run Manual Backup Now"
3. Confirm backup
4. Check "Last Backup Date" updated
5. Automated backups run daily
```

### Workflow 8: Enable Maintenance Mode
```
1. Go to Settings → Backup tab
2. Scroll to Maintenance Mode
3. Toggle "Enable Maintenance Mode" ON
4. Customize message for guests
5. Save Changes
6. Public site shows maintenance page
7. Admin still works normally
8. When done, toggle OFF
```

---

## 🎯 Daily Admin Tasks

### Morning Check:
- [ ] Review new user accounts
- [ ] Check for permission requests
- [ ] Review system settings
- [ ] Check last backup date

### Weekly Tasks:
- [ ] Review all user accounts
- [ ] Update role permissions if needed
- [ ] Check security settings
- [ ] Review notification logs

### Monthly Tasks:
- [ ] Audit user access levels
- [ ] Review custom roles
- [ ] Update hotel information if changed
- [ ] Check integrations working
- [ ] Verify backups running

---

## 🆘 Troubleshooting

### Problem: Can't log in
**Solution**:
- Verify email is correct
- Check password (case-sensitive)
- Try password reset
- Contact super admin

### Problem: User can't access module
**Solution**:
- Go to Role Permissions
- Check user's role permissions
- Toggle missing permission ON
- Save permissions

### Problem: Email not sending
**Solution**:
- Go to Settings → Email
- Verify SMTP settings
- Check credentials
- For Gmail: use app password
- Test with different SMTP provider

### Problem: Payment not working
**Solution**:
- Go to Settings → Payment
- Verify "Enable Payments" is ON
- Check API keys are correct
- Test with Stripe test keys first
- Check provider dashboard for errors

### Problem: Settings not saving
**Solution**:
- Check browser console for errors
- Try clearing localStorage
- Reload page
- Try different browser

---

## 📱 Mobile Access

Admin panel fully responsive:
- All pages work on mobile
- Touch-friendly buttons
- Optimized layouts
- Access from phone/tablet

---

## 🔐 Security Tips

1. **Change default admin password immediately**
2. **Enable 2FA for admin account**
3. **Review user accounts regularly**
4. **Limit admin role to essential personnel**
5. **Use strong passwords** (12+ characters, mixed case, numbers, symbols)
6. **Don't share admin credentials**
7. **Log out when done**
8. **Monitor login attempts**
9. **Use IP whitelist if possible**
10. **Keep backup of all settings**

---

## 📊 Admin Capabilities Summary

| Feature | What You Can Do |
|---------|----------------|
| **Accounts** | Create, edit, deactivate user accounts |
| **Roles** | Create custom roles, assign permissions |
| **General Settings** | Update hotel info, contact, currency |
| **Hours** | Set check-in/out, dining, facility hours |
| **Policies** | Configure cancellation, minimum stay |
| **Access** | Manage WiFi credentials |
| **Facilities** | Add/edit/delete room amenities |
| **Email** | Configure SMTP for automated emails |
| **Payment** | Setup Stripe/PayPal/Chappa gateways |
| **Security** | Set login limits, 2FA, IP whitelist |
| **Notifications** | Configure Email/SMS notifications |
| **Branding** | Customize colors, logos, CSS |
| **Integrations** | Add Analytics, Pixel, Maps |
| **Backup** | Automate backups, maintenance mode |

---

## 📖 Additional Resources

- `ADMIN_CONFIGURATION_COMPLETE.md` - Complete admin guide
- `ADMIN_ADVANCED_CONFIGURATION.md` - Advanced settings guide
- `ROLE_MANAGEMENT_COMPLETE.md` - Roles and permissions guide
- `COMPLETE_SYSTEM_DOCUMENTATION.md` - Full system documentation

---

## ✅ Admin Checklist (First Time Setup)

**Initial Setup**:
- [ ] Change admin password
- [ ] Enable 2FA
- [ ] Update hotel information
- [ ] Set check-in/out times
- [ ] Configure WiFi credentials
- [ ] Add room amenities
- [ ] Setup email (SMTP)
- [ ] Configure payment gateway
- [ ] Set security limits
- [ ] Enable email notifications
- [ ] Customize branding
- [ ] Add Google Analytics
- [ ] Enable automated backups

**User Management**:
- [ ] Create accounts for employees
- [ ] Assign appropriate roles
- [ ] Review all permissions
- [ ] Create custom roles if needed

**Testing**:
- [ ] Test email notifications
- [ ] Test payment processing
- [ ] Test user logins
- [ ] Test role permissions
- [ ] Verify backups working

---

*Quick Start Guide v2.0*
*Last Updated: July 17, 2026*
*Happy Administrating! 🎉*
