"""
Bloom Addis Hotel — Full Email Service
Handles: booking confirmation, payment notify, check-in reminder,
         cancellation, newsletter welcome, contact form.
Sender: mulukencs16@gmail.com  (Gmail App Password via settings)
"""
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.utils.html import strip_tags
import threading
import logging

logger = logging.getLogger(__name__)

# ── Hotel constants ────────────────────────────────────────────────────────────
H_NAME    = 'Bloom Addis Hotel'
H_SUB     = '4-Star Luxury · Addis Ababa, Ethiopia'
H_ADDR    = 'Bole Road, Near Friendship Square, Addis Ababa, Ethiopia'
H_PHONE   = '+251 11 551 7777'
H_EMAIL   = 'mulukencs16@gmail.com'
H_WEB     = 'https://addisbloomhotel.com'
H_CHECKIN  = '3:00 PM'
H_CHECKOUT = '12:00 Noon'
ACCENT    = '#a37d4c'
DARK      = '#0a0a0a'
LIGHT_BG  = '#faf8f5'


# ── Base HTML shell ────────────────────────────────────────────────────────────
def _shell(title: str, body: str, preheader: str = '') -> str:
    pre = f'<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">{preheader}&nbsp;</div>' if preheader else ''
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<style>
  *{{box-sizing:border-box;margin:0;padding:0}}
  body{{background:{LIGHT_BG};font-family:'Segoe UI',Helvetica,Arial,sans-serif;
        color:{DARK};-webkit-font-smoothing:antialiased}}
  a{{color:{ACCENT};text-decoration:none}}
  .wrap{{max-width:600px;margin:32px auto;background:#fff;border-top:4px solid {ACCENT}}}
  .hdr{{background:{DARK};padding:32px 40px;text-align:center}}
  .hdr-name{{color:{ACCENT};font-size:20px;letter-spacing:5px;text-transform:uppercase;
             font-weight:400;margin:0}}
  .hdr-sub{{color:rgba(255,255,255,.35);font-size:10px;letter-spacing:3px;
            text-transform:uppercase;margin:6px 0 0}}
  .bdy{{padding:40px 40px 32px}}
  .h1{{font-size:26px;font-weight:300;color:{DARK};margin-bottom:6px;line-height:1.3}}
  .sub{{color:#888;font-size:13px;margin-bottom:28px}}
  .code-wrap{{background:{LIGHT_BG};border:1px solid rgba(163,125,76,.25);
              border-left:5px solid {ACCENT};padding:24px 32px;margin:24px 0;text-align:center}}
  .code{{font-size:28px;letter-spacing:5px;color:{ACCENT};font-weight:700}}
  .code-label{{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#aaa;
               margin-bottom:8px}}
  .tbl{{width:100%;border-collapse:collapse;margin:20px 0}}
  .tbl td{{padding:11px 0;border-bottom:1px solid #f0ede8;font-size:13px;vertical-align:top}}
  .tbl td.lbl{{color:#999;width:38%;padding-right:12px}}
  .tbl td.val{{color:{DARK};font-weight:500}}
  .total-row td{{border-bottom:none;padding-top:16px;font-size:15px}}
  .badge{{display:inline-block;padding:4px 12px;font-size:11px;letter-spacing:2px;
          text-transform:uppercase;border-radius:2px}}
  .badge-green{{background:#dcfce7;color:#15803d}}
  .badge-yellow{{background:#fef9c3;color:#a16207}}
  .badge-blue{{background:#dbeafe;color:#1d4ed8}}
  .badge-red{{background:#fee2e2;color:#b91c1c}}
  .btn{{display:inline-block;background:{ACCENT};color:#fff!important;padding:14px 36px;
        font-size:11px;letter-spacing:3px;text-transform:uppercase;text-decoration:none;
        margin:8px 4px;font-family:inherit}}
  .btn-outline{{background:transparent;border:1.5px solid {ACCENT};color:{ACCENT}!important}}
  .box{{background:{LIGHT_BG};border-left:4px solid {ACCENT};padding:16px 20px;margin:20px 0;
        font-size:13px;color:#555;line-height:1.7}}
  .divider{{height:1px;background:linear-gradient(90deg,transparent,{ACCENT}55,transparent);
            margin:28px 0}}
  .info-grid{{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:20px 0}}
  .info-cell{{background:{LIGHT_BG};padding:16px 20px;border-top:3px solid {ACCENT}}}
  .info-cell .num{{font-size:22px;color:{ACCENT};font-weight:600}}
  .info-cell .lbl{{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#aaa;
                   margin-top:4px}}
  .checklist li{{font-size:13px;color:#555;line-height:2.2;list-style:none;
                 padding-left:20px;position:relative}}
  .checklist li::before{{content:"✓";color:{ACCENT};position:absolute;left:0;font-weight:700}}
  .warn-box{{background:#fff8ed;border:1px solid #f3d897;border-left:4px solid #d97706;
             padding:14px 18px;margin:20px 0;font-size:13px;color:#78350f}}
  .ftr{{background:{DARK};padding:28px 40px;text-align:center}}
  .ftr p{{color:rgba(255,255,255,.25);font-size:11px;margin:4px 0;letter-spacing:.5px}}
  .ftr a{{color:{ACCENT};font-size:11px}}
  .social a{{margin:0 8px}}
  @media(max-width:640px){{
    .wrap{{margin:0;border-top:none}}
    .bdy,.hdr,.ftr{{padding:24px 20px}}
    .info-grid{{grid-template-columns:1fr}}
  }}
</style></head>
<body>{pre}
<div class="wrap">
  <div class="hdr">
    <p class="hdr-name">{H_NAME}</p>
    <p class="hdr-sub">{H_SUB}</p>
  </div>
  <div class="bdy">{body}</div>
  <div class="ftr">
    <p>{H_ADDR}</p>
    <p style="margin-top:6px"><a href="tel:{H_PHONE}">{H_PHONE}</a>
      &nbsp;·&nbsp; <a href="mailto:{H_EMAIL}">{H_EMAIL}</a></p>
    <p style="margin-top:14px;color:rgba(255,255,255,.12)">
      © {H_NAME}. All Rights Reserved.
    </p>
  </div>
</div>
</body></html>"""


# ── Send helper (runs in background thread) ────────────────────────────────────
def _send(subject: str, html: str, to: list, reply_to: str = None):
    """Send email in a daemon thread so it never blocks the API response."""
    def _go():
        try:
            from_email = getattr(settings, 'DEFAULT_FROM_EMAIL',
                                 f'{H_NAME} <{H_EMAIL}>')
            msg = EmailMultiAlternatives(
                subject=subject,
                body=strip_tags(html),
                from_email=from_email,
                to=to,
                reply_to=[reply_to] if reply_to else None,
            )
            msg.attach_alternative(html, 'text/html')
            msg.send(fail_silently=False)
            logger.info('✉ SENT "%s" → %s', subject[:60], ', '.join(to))
        except Exception as exc:
            logger.error(
                '✉ FAILED "%s" → %s\n'
                '  Error type : %s\n'
                '  Detail     : %s\n'
                '  Hint       : Check EMAIL_HOST_PASSWORD env var and that\n'
                '               "Less secure app access" / App Password is\n'
                '               correctly set for %s',
                subject[:60], to,
                type(exc).__name__, exc,
                getattr(settings, 'EMAIL_HOST_USER', '?'),
            )
    t = threading.Thread(target=_go, daemon=True)
    t.start()

def _badge(status: str) -> str:
    cls = {
        'confirmed':   'badge-green',
        'pending':     'badge-yellow',
        'checked-in':  'badge-blue',
        'checked-out': 'badge-blue',
        'cancelled':   'badge-red',
        'paid':        'badge-green',
        'unpaid':      'badge-yellow',
        'refunded':    'badge-blue',
    }.get(status, 'badge-yellow')
    return f'<span class="badge {cls}">{status.replace("-"," ").title()}</span>'


# ── 1. BOOKING CONFIRMATION (to guest) ────────────────────────────────────────
def send_booking_confirmation(booking) -> None:
    """
    Rich HTML booking confirmation sent immediately after booking is created.
    Adapts subject line and payment block to payment method chosen:
      - pay_now  → "Booking Confirmed & Paid"
      - pay_on_arrival → "Reservation Confirmed – Pay on Arrival"
    """
    if not booking.guest_email:
        return

    tax      = round(float(booking.total_price) - float(booking.price_per_night) * booking.nights, 2)
    subtotal = float(booking.price_per_night) * booking.nights
    is_paid  = booking.payment_status == 'paid'

    special_block = ''
    if booking.special_requests:
        special_block = f'''
<div class="box">
  <strong>Special Requests Noted:</strong><br>{booking.special_requests}
</div>'''

    if is_paid:
        payment_note = (
            f'<div class="box" style="border-left-color:#15803d;background:#f0fdf4">'
            f'<strong>✅ Payment Received</strong><br>'
            f'Your card has been charged <strong>${booking.total_price}</strong>. '
            f'No further action is needed — your room is fully secured.</div>'
        )
        headline    = 'Booking Confirmed! 🌸'
        sub_line    = 'Your reservation at Bloom Addis Hotel is confirmed and paid.'
        total_label = 'Total Charged'
        subj_prefix = '✅ Booking Confirmed'
        preheader   = f'Paid & confirmed! Code: {booking.confirmation_code}'
    else:
        payment_note = (
            f'<div class="warn-box">'
            f'💳 <strong>Pay on Arrival</strong><br>'
            f'No charge has been made today. Your room is reserved and waiting for you. '
            f'Please bring a valid payment method (cash ETB / USD or card) to complete '
            f'the payment of <strong>${booking.total_price}</strong> at check-in.</div>'
        )
        headline    = 'Reservation Confirmed 🌸'
        sub_line    = 'Your room is reserved. Payment of ${} is due at check-in.'.format(booking.total_price)
        total_label = 'Total Due at Check-In'
        subj_prefix = '🏨 Reservation Confirmed – Pay on Arrival'
        preheader   = f'Your room is reserved! Pay ${booking.total_price} at check-in. Code: {booking.confirmation_code}'

    body = f"""
<p class="h1">{headline}</p>
<p class="sub">{sub_line}</p>

<!-- Confirmation code -->
<div class="code-wrap">
  <p class="code-label">Your Confirmation Code</p>
  <p class="code">{booking.confirmation_code}</p>
  <p style="font-size:11px;color:#bbb;margin-top:8px">
    Save this code — you'll need it at check-in
  </p>
</div>

<!-- Stay summary grid -->
<div class="info-grid">
  <div class="info-cell">
    <div class="num">{booking.check_in.strftime('%d %b')}</div>
    <div class="lbl">Check-In · {H_CHECKIN}</div>
  </div>
  <div class="info-cell">
    <div class="num">{booking.check_out.strftime('%d %b')}</div>
    <div class="lbl">Check-Out · {H_CHECKOUT}</div>
  </div>
  <div class="info-cell">
    <div class="num">{booking.nights}</div>
    <div class="lbl">Night{'s' if booking.nights > 1 else ''}</div>
  </div>
  <div class="info-cell">
    <div class="num">{booking.adults + (booking.kids or 0)}</div>
    <div class="lbl">Guest{'s' if (booking.adults + (booking.kids or 0)) > 1 else ''}</div>
  </div>
</div>

<!-- Full booking table -->
<table class="tbl">
  <tr><td class="lbl">Guest Name</td>
      <td class="val">{booking.guest_name}</td></tr>
  <tr><td class="lbl">Room</td>
      <td class="val">{booking.room_name}</td></tr>
  <tr><td class="lbl">Check-In Date</td>
      <td class="val">{booking.check_in.strftime('%A, %d %B %Y')}</td></tr>
  <tr><td class="lbl">Check-In Time</td>
      <td class="val">{H_CHECKIN} (Early check-in from 1:00 PM on request)</td></tr>
  <tr><td class="lbl">Check-Out Date</td>
      <td class="val">{booking.check_out.strftime('%A, %d %B %Y')}</td></tr>
  <tr><td class="lbl">Check-Out Time</td>
      <td class="val">{H_CHECKOUT} (Late check-out until 2:00 PM on request)</td></tr>
  <tr><td class="lbl">Adults</td>
      <td class="val">{booking.adults}</td></tr>
  {'<tr><td class="lbl">Children</td><td class="val">' + str(booking.kids) + '</td></tr>' if booking.kids else ''}
  <tr><td class="lbl">Booking Status</td>
      <td class="val">{_badge(booking.status)}</td></tr>
</table>

<div class="divider"></div>

<!-- Payment breakdown -->
<p style="font-size:15px;font-weight:600;margin-bottom:12px">💳 Payment Summary</p>
<table class="tbl">
  <tr><td class="lbl">Rate</td>
      <td class="val">${booking.price_per_night} × {booking.nights} night{'s' if booking.nights > 1 else ''}</td></tr>
  <tr><td class="lbl">Subtotal</td>
      <td class="val">${subtotal:.2f}</td></tr>
  <tr><td class="lbl">Tax &amp; Service (15%)</td>
      <td class="val">${tax:.2f}</td></tr>
  <tr class="total-row">
    <td class="lbl"><strong>{total_label}</strong></td>
    <td class="val"><strong style="font-size:18px;color:{ACCENT}">${booking.total_price}</strong></td>
  </tr>
  <tr><td class="lbl">Payment Status</td>
      <td class="val">{_badge(booking.payment_status)}</td></tr>
</table>

{payment_note}

{special_block}

<div class="divider"></div>

<!-- What to bring / hotel rules -->
<p style="font-size:15px;font-weight:600;margin-bottom:12px">📋 Before You Arrive</p>
<ul class="checklist">
  <li>Valid government-issued photo ID required at check-in</li>
  <li>Credit card required for incidental deposit at check-in</li>
  <li>Free secure underground parking available (request ahead)</li>
  <li>Complimentary high-speed Wi-Fi throughout the hotel</li>
  <li>Breakfast included — served 6:30 AM–10:30 AM daily</li>
  <li>Swimming pool &amp; fitness centre: open 6:00 AM–10:00 PM</li>
</ul>

<div class="divider"></div>

<!-- CTA buttons -->
<div style="text-align:center;margin:28px 0">
  <a href="{H_WEB}/guest/bookings" class="btn">View My Booking</a>
  <a href="{H_WEB}/contact" class="btn btn-outline">Contact Concierge</a>
</div>

<div class="divider"></div>

<!-- Cancellation policy -->
<div class="warn-box">
  ⚠ <strong>Cancellation Policy:</strong> Cancel more than 48 hours before check-in
  for a full refund. Cancellations within 48 hours are charged one night's room rate.
  To cancel, visit My Bookings or call {H_PHONE}.
</div>

<p style="font-size:13px;color:#777;line-height:1.8;margin-top:20px">
  A warm welcome awaits you at Bloom Addis Hotel. Our team is dedicated to making
  your stay truly exceptional. Should you have any questions before your arrival,
  please don't hesitate to reach out — we are here 24 hours a day, 7 days a week.
</p>

<p style="margin-top:20px;font-size:14px">
  With warm regards,<br>
  <strong style="color:{ACCENT}">The Bloom Addis Team</strong><br>
  <span style="font-size:11px;color:#aaa">{H_PHONE} · {H_EMAIL}</span>
</p>
"""
    html = _shell(
        title=f'{"Booking" if is_paid else "Reservation"} Confirmed — {booking.confirmation_code}',
        body=body,
        preheader=preheader,
    )
    _send(
        subject=f'{subj_prefix} — {booking.confirmation_code} | {H_NAME}',
        html=html,
        to=[booking.guest_email],
        reply_to=H_EMAIL,
    )


# ── 2. STAFF BOOKING NOTIFICATION ─────────────────────────────────────────────
def send_booking_notification_to_staff(booking) -> None:
    """Alert email to front desk when a new booking arrives."""
    staff_email = getattr(settings, 'HOTEL_STAFF_EMAIL', H_EMAIL)

    body = f"""
<p class="h1" style="font-size:20px">📬 New Reservation Received</p>
<p class="sub">A new booking has been confirmed on the system.</p>

<div class="code-wrap" style="text-align:left">
  <p class="code-label">Confirmation Code</p>
  <p class="code" style="font-size:22px">{booking.confirmation_code}</p>
</div>

<table class="tbl">
  <tr><td class="lbl">Guest</td>
      <td class="val">{booking.guest_name}</td></tr>
  <tr><td class="lbl">Email</td>
      <td class="val"><a href="mailto:{booking.guest_email}">{booking.guest_email}</a></td></tr>
  <tr><td class="lbl">Phone</td>
      <td class="val">{booking.guest_phone or '—'}</td></tr>
  <tr><td class="lbl">Room</td>
      <td class="val">{booking.room_name}</td></tr>
  <tr><td class="lbl">Check-In</td>
      <td class="val">{booking.check_in.strftime('%A, %d %B %Y')} at {H_CHECKIN}</td></tr>
  <tr><td class="lbl">Check-Out</td>
      <td class="val">{booking.check_out.strftime('%A, %d %B %Y')} at {H_CHECKOUT}</td></tr>
  <tr><td class="lbl">Nights</td>
      <td class="val">{booking.nights}</td></tr>
  <tr><td class="lbl">Guests</td>
      <td class="val">{booking.adults} adult{'s' if booking.adults > 1 else ''}
        {f', {booking.kids} children' if booking.kids else ''}</td></tr>
  <tr><td class="lbl">Total</td>
      <td class="val"><strong style="color:{ACCENT}">${booking.total_price}</strong></td></tr>
  <tr><td class="lbl">Payment</td>
      <td class="val">{_badge(booking.payment_status)}</td></tr>
  <tr><td class="lbl">Status</td>
      <td class="val">{_badge(booking.status)}</td></tr>
  {'<tr><td class="lbl">Special Requests</td><td class="val" style="color:#d97706">' + booking.special_requests + '</td></tr>' if booking.special_requests else ''}
</table>

<div style="text-align:center;margin:24px 0">
  <a href="{H_WEB}/admin/bookings" class="btn">Open Admin Panel</a>
</div>
"""
    html = _shell(
        title=f'New Booking — {booking.confirmation_code}',
        body=body,
    )
    _send(
        subject=f'📬 New Booking: {booking.confirmation_code} — {booking.guest_name} ({booking.room_name})',
        html=html,
        to=[staff_email],
        reply_to=booking.guest_email,
    )


# ── 3. PAYMENT NOTIFICATION (to guest) ────────────────────────────────────────
def send_payment_notification(booking) -> None:
    """
    Sent when admin changes payment_status.
    Handles all three transitions:
      unpaid   → 'Pay on Arrival' reminder (e.g., admin switched method)
      paid     → 'Payment Received' confirmation
      refunded → 'Refund Processed' notification
    Triggered from AdminBookingDetailView PATCH.
    """
    if not booking.guest_email:
        return

    if booking.payment_status == 'paid':
        icon, headline, colour = '💚', 'Payment Received', '#15803d'
        message = (
            f'We have successfully received your payment of '
            f'<strong>${booking.total_price}</strong> for your upcoming stay. '
            f'Your booking is fully confirmed — we look forward to welcoming you!'
        )
        amount_label = 'Amount Paid'

    elif booking.payment_status == 'refunded':
        icon, headline, colour = '🔵', 'Refund Processed', '#1d4ed8'
        message = (
            f'Your refund of <strong>${booking.total_price}</strong> has been processed. '
            f'Please allow 3–7 business days for the amount to appear in your account. '
            f'We hope to welcome you back in the future.'
        )
        amount_label = 'Amount Refunded'

    elif booking.payment_status == 'unpaid':
        icon, headline, colour = '🏨', 'Pay on Arrival – Reminder', '#d97706'
        message = (
            f'Your booking has been updated to <strong>Pay on Arrival</strong>. '
            f'No charge will be made in advance. Please bring a valid payment method '
            f'(cash ETB / USD or card) to complete payment of '
            f'<strong>${booking.total_price}</strong> at check-in.'
        )
        amount_label = 'Amount Due at Check-In'

    else:
        return

    body = f"""
<p class="h1">{icon} {headline}</p>
<p class="sub">Booking reference: <strong>{booking.confirmation_code}</strong></p>

<div class="code-wrap">
  <p class="code-label">{amount_label}</p>
  <p class="code" style="color:{colour}">${booking.total_price}</p>
  <p style="font-size:11px;color:#bbb;margin-top:6px">{_badge(booking.payment_status)}</p>
</div>

<table class="tbl">
  <tr><td class="lbl">Guest</td>         <td class="val">{booking.guest_name}</td></tr>
  <tr><td class="lbl">Room</td>          <td class="val">{booking.room_name}</td></tr>
  <tr><td class="lbl">Check-In</td>      <td class="val">{booking.check_in.strftime('%A, %d %B %Y')} at {H_CHECKIN}</td></tr>
  <tr><td class="lbl">Check-Out</td>     <td class="val">{booking.check_out.strftime('%A, %d %B %Y')} at {H_CHECKOUT}</td></tr>
  <tr><td class="lbl">Nights</td>        <td class="val">{booking.nights}</td></tr>
  <tr><td class="lbl">Booking Status</td><td class="val">{_badge(booking.status)}</td></tr>
  <tr class="total-row">
    <td class="lbl"><strong>{amount_label}</strong></td>
    <td class="val"><strong style="font-size:18px;color:{colour}">${booking.total_price}</strong></td>
  </tr>
</table>

<p style="font-size:13px;color:#777;margin-top:16px;line-height:1.8">{message}</p>

<div style="text-align:center;margin:24px 0">
  <a href="{H_WEB}/guest/bookings" class="btn">View My Booking</a>
  <a href="{H_WEB}/contact" class="btn btn-outline">Contact Us</a>
</div>

<p style="font-size:13px;color:#aaa;margin-top:20px">
  Questions? Call us at {H_PHONE} or email
  <a href="mailto:{H_EMAIL}">{H_EMAIL}</a>
</p>
"""
    html = _shell(
        title=f'{headline} — {booking.confirmation_code}',
        body=body,
        preheader=f'{headline} — ${booking.total_price} · {booking.confirmation_code}',
    )
    _send(
        subject=f'{icon} {headline} — ${booking.total_price} | {H_NAME}',
        html=html,
        to=[booking.guest_email],
        reply_to=H_EMAIL,
    )


# ── 4. CHECK-IN REMINDER (sent 1 day before check-in) ─────────────────────────
def send_checkin_reminder(booking) -> None:
    """
    Warm reminder email with check-in details, directions, and what to expect.
    Call this from a management command or Celery beat task.
    """
    if not booking.guest_email:
        return

    body = f"""
<p class="h1">🌅 Your Stay Begins Tomorrow!</p>
<p class="sub">We're getting everything ready for your arrival.</p>

<div class="info-grid">
  <div class="info-cell">
    <div class="num">{booking.check_in.strftime('%d %b')}</div>
    <div class="lbl">Check-In Tomorrow</div>
  </div>
  <div class="info-cell">
    <div class="num">{H_CHECKIN}</div>
    <div class="lbl">From This Time</div>
  </div>
</div>

<table class="tbl">
  <tr><td class="lbl">Room</td>       <td class="val">{booking.room_name}</td></tr>
  <tr><td class="lbl">Code</td>       <td class="val"><strong style="color:{ACCENT}">{booking.confirmation_code}</strong></td></tr>
  <tr><td class="lbl">Guests</td>     <td class="val">{booking.adults} adult{'s' if booking.adults > 1 else ''}
    {f'+ {booking.kids} children' if booking.kids else ''}</td></tr>
  <tr><td class="lbl">Check-Out</td>  <td class="val">{booking.check_out.strftime('%A, %d %B')} at {H_CHECKOUT}</td></tr>
</table>

<div class="divider"></div>

<p style="font-size:15px;font-weight:600;margin-bottom:12px">📍 Getting Here</p>
<div class="box">
  <strong>Address:</strong> {H_ADDR}<br>
  <strong>From Airport:</strong> ~8 minutes by car (5.2 km from Bole International Airport)<br>
  <strong>Google Maps:</strong>
  <a href="https://www.google.com/maps/dir/?api=1&destination=8.9960,38.7852">
    Get Directions →
  </a>
</div>

<p style="font-size:15px;font-weight:600;margin-bottom:12px">✅ Check-In Checklist</p>
<ul class="checklist">
  <li>Bring a valid government-issued photo ID (passport preferred)</li>
  <li>Have your confirmation code ready: <strong>{booking.confirmation_code}</strong></li>
  <li>A credit card is required for incidental deposit at check-in</li>
  <li>Free valet parking available — let the team know in advance</li>
  <li>Early check-in from 1:00 PM — call ahead to confirm availability</li>
</ul>

<div class="divider"></div>

<p style="font-size:15px;font-weight:600;margin-bottom:12px">🏨 During Your Stay</p>
<ul class="checklist">
  <li>Breakfast: Entoto Restaurant · 6:30 AM – 10:30 AM</li>
  <li>Pool &amp; Gym: 6:00 AM – 10:00 PM · free for all guests</li>
  <li>Room Service: 24 hours · full menu available</li>
  <li>Bloom Spa: book in advance for best availability</li>
  <li>Concierge: available 24/7 for tours, transfers, and reservations</li>
</ul>

<div style="text-align:center;margin:28px 0">
  <a href="tel:{H_PHONE}" class="btn">Call Concierge</a>
  <a href="{H_WEB}/guest/bookings" class="btn btn-outline">View Booking</a>
</div>

<p style="font-size:13px;color:#777;line-height:1.8;margin-top:16px">
  If you need anything before your arrival — a room upgrade, a special arrangement,
  or airport transfer — just reply to this email or call us any time.
</p>

<p style="margin-top:20px;font-size:14px">
  See you tomorrow! 🌸<br>
  <strong style="color:{ACCENT}">The Bloom Addis Team</strong>
</p>
"""
    html = _shell(
        title=f'Check-In Tomorrow — {booking.confirmation_code}',
        body=body,
        preheader=f'Your stay at {H_NAME} begins tomorrow. Check-in from {H_CHECKIN}.',
    )
    _send(
        subject=f'🌅 See You Tomorrow! Check-In at {H_CHECKIN} — {H_NAME}',
        html=html,
        to=[booking.guest_email],
        reply_to=H_EMAIL,
    )


# ── 5. BOOKING CANCELLATION (to guest) ────────────────────────────────────────
def send_cancellation_email(booking) -> None:
    """Sent when a guest cancels or admin cancels a booking."""
    if not booking.guest_email:
        return

    refund_note = (
        '<div class="box">💚 <strong>Refund:</strong> '
        f'Your payment of <strong>${booking.total_price}</strong> will be refunded '
        'within 3–7 business days to your original payment method.</div>'
    ) if booking.payment_status == 'refunded' else (
        '<div class="warn-box">ℹ Your booking was unpaid so no charge was made.</div>'
    )

    body = f"""
<p class="h1">Booking Cancelled</p>
<p class="sub">Confirmation code: <strong>{booking.confirmation_code}</strong></p>

<table class="tbl">
  <tr><td class="lbl">Guest</td>     <td class="val">{booking.guest_name}</td></tr>
  <tr><td class="lbl">Room</td>      <td class="val">{booking.room_name}</td></tr>
  <tr><td class="lbl">Check-In</td>  <td class="val">{booking.check_in.strftime('%d %B %Y')}</td></tr>
  <tr><td class="lbl">Check-Out</td> <td class="val">{booking.check_out.strftime('%d %B %Y')}</td></tr>
  <tr><td class="lbl">Total</td>     <td class="val">${booking.total_price}</td></tr>
  <tr><td class="lbl">Status</td>    <td class="val">{_badge('cancelled')}</td></tr>
</table>

{refund_note}

<p style="font-size:13px;color:#777;line-height:1.8;margin-top:16px">
  We're sorry to see you go. We hope to welcome you to {H_NAME} in the future.
  If you have any questions about your cancellation, please contact us.
</p>

<div style="text-align:center;margin:24px 0">
  <a href="{H_WEB}/rooms" class="btn">Browse Rooms</a>
</div>

<p style="font-size:13px;color:#aaa">
  {H_PHONE} &nbsp;·&nbsp; {H_EMAIL}
</p>
"""
    html = _shell(
        title=f'Booking Cancelled — {booking.confirmation_code}',
        body=body,
        preheader=f'Your booking {booking.confirmation_code} has been cancelled.',
    )
    _send(
        subject=f'Booking Cancelled — {booking.confirmation_code} | {H_NAME}',
        html=html,
        to=[booking.guest_email],
        reply_to=H_EMAIL,
    )


# ── 6. NEWSLETTER WELCOME ──────────────────────────────────────────────────────
def send_newsletter_welcome(email: str, name: str = '') -> bool:
    greeting = f'Dear {name},' if name else 'Dear Valued Guest,'
    body = f"""
<p class="h1">Welcome to the Bloom Addis Family! 🌸</p>
<p class="sub">{greeting}</p>

<p style="font-size:14px;color:#555;line-height:1.9;margin-bottom:20px">
  Thank you for subscribing to the <strong>{H_NAME}</strong> newsletter.
  You're now first in line for our most exclusive offers, seasonal packages,
  and insider stories from the heart of Addis Ababa.
</p>

<div class="info-grid">
  <div class="info-cell"><div class="num">20%</div><div class="lbl">Member Discounts</div></div>
  <div class="info-cell"><div class="num">24/7</div><div class="lbl">Concierge Access</div></div>
  <div class="info-cell"><div class="num">4★</div><div class="lbl">Luxury Experience</div></div>
  <div class="info-cell"><div class="num">120</div><div class="lbl">Rooms &amp; Suites</div></div>
</div>

<p style="font-size:14px;color:#555;line-height:1.9;margin:20px 0">
  What to expect in your inbox:
</p>
<ul class="checklist">
  <li>Exclusive seasonal offers — subscriber-only rates</li>
  <li>Early access to new room launches and packages</li>
  <li>Addis Ababa travel guides and hotel news</li>
  <li>Spa, dining and events promotions</li>
</ul>

<div style="text-align:center;margin:28px 0">
  <a href="{H_WEB}/rooms" class="btn">Browse Our Rooms</a>
</div>

<div class="divider"></div>

<p style="font-size:12px;color:#bbb;text-align:center;line-height:1.8">
  You received this email because you subscribed at {H_WEB}.<br>
  To unsubscribe, reply with "UNSUBSCRIBE" in the subject line.
</p>
"""
    html = _shell(
        title=f'Welcome to {H_NAME}',
        body=body,
        preheader=f'You are now subscribed to exclusive offers from {H_NAME}.',
    )
    try:
        _send(
            subject=f'🌸 Welcome to {H_NAME} — You\'re Subscribed!',
            html=html,
            to=[email],
            reply_to=H_EMAIL,
        )
        return True
    except Exception as exc:
        logger.error('Newsletter welcome failed: %s', exc)
        return False


# ── 7. CONTACT FORM — acknowledgement to guest ────────────────────────────────
def send_contact_acknowledgement(name: str, email: str,
                                  subject_line: str, message: str) -> bool:
    body = f"""
<p class="h1">We've Received Your Message</p>
<p class="sub">Dear {name}, thank you for reaching out.</p>

<p style="font-size:14px;color:#555;line-height:1.9;margin-bottom:20px">
  A member of our team will respond to your enquiry within
  <strong>24 hours</strong>. For urgent matters, please call us directly
  at <a href="tel:{H_PHONE}">{H_PHONE}</a>.
</p>

<div class="box">
  <strong>Subject:</strong> {subject_line}<br><br>
  <strong>Your message:</strong><br>
  <span style="color:#555">{message}</span>
</div>

<table class="tbl">
  <tr><td class="lbl">Name</td>    <td class="val">{name}</td></tr>
  <tr><td class="lbl">Email</td>   <td class="val">{email}</td></tr>
  <tr><td class="lbl">Subject</td> <td class="val">{subject_line}</td></tr>
</table>

<div style="text-align:center;margin:24px 0">
  <a href="tel:{H_PHONE}" class="btn">Call Us Now</a>
  <a href="{H_WEB}" class="btn btn-outline">Visit Website</a>
</div>

<p style="font-size:13px;color:#aaa;margin-top:16px">
  {H_PHONE} &nbsp;·&nbsp; {H_EMAIL}<br>
  {H_ADDR}
</p>
"""
    html = _shell(
        title=f'Message Received — {H_NAME}',
        body=body,
        preheader=f'We received your message and will reply within 24 hours.',
    )
    try:
        _send(
            subject=f'✉ Message Received — We\'ll Be in Touch | {H_NAME}',
            html=html,
            to=[email],
            reply_to=H_EMAIL,
        )
        return True
    except Exception as exc:
        logger.error('Contact acknowledgement failed: %s', exc)
        return False


# ── 8. CONTACT FORM — notification to staff ───────────────────────────────────
def send_contact_notification_to_staff(name: str, email: str, phone: str,
                                        subject_line: str, message: str) -> bool:
    staff_email = getattr(settings, 'HOTEL_STAFF_EMAIL', H_EMAIL)
    body = f"""
<p class="h1" style="font-size:20px">📨 New Contact Form Submission</p>

<table class="tbl">
  <tr><td class="lbl">Name</td>    <td class="val">{name}</td></tr>
  <tr><td class="lbl">Email</td>
      <td class="val"><a href="mailto:{email}">{email}</a></td></tr>
  <tr><td class="lbl">Phone</td>   <td class="val">{phone or '—'}</td></tr>
  <tr><td class="lbl">Subject</td> <td class="val">{subject_line}</td></tr>
</table>

<div class="box">
  <strong>Message:</strong><br><br>
  <span style="color:#333;font-size:14px">{message}</span>
</div>

<div style="text-align:center;margin:24px 0">
  <a href="mailto:{email}?subject=Re: {subject_line}" class="btn">
    Reply to Guest
  </a>
</div>
"""
    html = _shell(title=f'Contact Form — {name}', body=body)
    try:
        _send(
            subject=f'📨 Contact: {subject_line} — {name}',
            html=html,
            to=[staff_email],
            reply_to=email,
        )
        return True
    except Exception as exc:
        logger.error('Contact staff notification failed: %s', exc)
        return False
