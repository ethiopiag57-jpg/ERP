"""
chat/bot_replies.py
===================
Knowledge base for the auto-reply bot.
Mirrors the frontend BOT_KB in ChatContext.tsx so answers are consistent
whether the user sees the website widget or the server-side bot.
"""
import re
from typing import List, Tuple

KB: List[Tuple[str, str]] = [
    (r'hello|hi|hey|good (morning|afternoon|evening)',
     'Hello! 👋 Welcome to Bloom Addis Hotel. How can I assist you today?'),

    (r'book|reserv|availab',
     'You can book directly on our website — browse Rooms, select your preferred room '
     'and click "Book Now". It takes less than 3 minutes!'),

    (r'price|cost|rate|how much',
     'Our rooms start from $50/night (Standard) up to $850/night (Presidential Suite). '
     'All rates include free Wi-Fi, parking, breakfast, pool and fitness centre access.'),

    (r'check.?in',
     'Check-in is from 3:00 PM. Early check-in from 1:00 PM can be arranged for Loyalty members.'),

    (r'check.?out',
     'Check-out is at 12:00 noon. Late check-out until 2:00 PM is available on request.'),

    (r'cancel',
     'Cancellations more than 48 hours before check-in receive a full refund. '
     'Within 48 hours, one night is charged.'),

    (r'spa|massage|wellness|treatment',
     'The Bloom Spa offers 20+ treatments including our signature Bloom Addis Ritual. '
     'Open Mon–Fri 7 AM–9 PM, Sat until 10 PM.'),

    (r'restaur|dining|food|eat',
     'Our Entoto Main Restaurant is open daily 6:30 AM–10:30 PM. '
     'We also have the Bloom Rooftop Terrace, Abyssinia Lounge, and Addis Café.'),

    (r'meeting|conference|event',
     'We have 6 fully equipped venues for 8–300 delegates. '
     'Email events@addisbloomhotel.com or call +251 11 551 7777 ext. 2.'),

    (r'airport|transfer|pickup',
     'Private airport transfers from Bole International Airport are available. '
     'Please request at least 24 hours in advance.'),

    (r'parking',
     'Free secure underground parking is available for all guests. Valet parking on request.'),

    (r'wifi|internet',
     'Complimentary fibre-optic Wi-Fi (500 Mbps) is available throughout the hotel at no charge.'),

    (r'breakfast',
     'Breakfast is included with Standard, Twin, Delux and Family rooms. '
     'Suites receive full à la carte breakfast.'),

    (r'location|address|where',
     'We are on Bole Road, near Friendship Square, Addis Ababa — '
     '10 minutes from Bole International Airport.'),

    (r'pool|swim',
     'Our heated 25m indoor lap pool is open daily 6:00 AM–10:00 PM.'),

    (r'gym|fitness|workout',
     'The Fitness Centre has full equipment plus personal training. Open 24 hours for guests.'),

    (r'thank',
     "You're very welcome! Is there anything else I can help you with?"),

    (r'bye|goodbye|see you',
     'Thank you for contacting Bloom Addis Hotel. We look forward to welcoming you! 🌸'),
]


def get_bot_reply(text: str) -> str:
    """Return the best matching bot reply for the given guest message."""
    for pattern, reply in KB:
        if re.search(pattern, text, re.IGNORECASE):
            return reply
    return (
        'Thank you for your message. A member of our team will reply shortly. '
        'For immediate assistance call +251 11 551 7777.'
    )
