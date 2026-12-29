/**
 * botReply.ts — Client-side knowledge base for the live chat bot.
 * Kept in its own file so ChatContext.tsx (a React context) doesn't
 * export non-component symbols, which breaks Vite Fast Refresh.
 */

const KB: [RegExp, string][] = [
  [/hello|hi|hey|good (morning|afternoon|evening)/i,
   'Hello! 👋 Welcome to Bloom Addis Hotel. How can I assist you today?'],
  [/book|reserv|availab/i,
   'You can book directly on our website — browse Rooms, select your preferred room and click "Book Now". It takes less than 3 minutes!'],
  [/price|cost|rate|how much/i,
   'Our rooms start from $50/night (Standard Room) up to $850/night (Presidential Suite). All rates include free Wi-Fi, parking, breakfast, pool and fitness centre access.'],
  [/check.?in/i,
   'Check-in is from 3:00 PM. Early check-in from 1:00 PM can be arranged for Loyalty members.'],
  [/check.?out/i,
   'Check-out is at 12:00 noon. Late check-out until 2:00 PM is available on request.'],
  [/cancel/i,
   'Cancellations made more than 48 hours before check-in receive a full refund. Within 48 hours, one night is charged.'],
  [/spa|massage|wellness|treatment/i,
   'The Bloom Spa offers 20+ treatments including our signature Bloom Addis Ritual. Open Mon–Fri 7 AM–9 PM, Sat until 10 PM.'],
  [/restaur|dining|food|eat/i,
   'Our Entoto Main Restaurant is open daily 6:30 AM–10:30 PM. We also have the Bloom Rooftop Terrace, Abyssinia Lounge, and Addis Café.'],
  [/meeting|conference|event/i,
   'We have 6 fully equipped venues for 8–300 delegates. Email events@addisbloomhotel.com or call +251 11 551 7777 ext. 2.'],
  [/airport|transfer|pickup/i,
   'Private airport transfers from Bole International Airport are available. Please request at least 24 hours in advance.'],
  [/parking/i,
   'Free secure underground parking is available for all guests. Valet parking on request at no charge.'],
  [/wifi|internet/i,
   'Complimentary fibre-optic Wi-Fi (500 Mbps) is available throughout all hotel areas at no charge.'],
  [/breakfast/i,
   'Breakfast is included with Standard, Twin, Delux and Family rooms. Suites receive full à la carte breakfast.'],
  [/location|address|where/i,
   'We are on Bole Road, near Friendship Square, Addis Ababa — 10 minutes from Bole International Airport.'],
  [/pool|swim/i,
   'Our heated 25m indoor lap pool is open daily 6:00 AM–10:00 PM.'],
  [/gym|fitness|workout/i,
   'The Fitness Centre has full equipment plus personal training available. Open 24 hours for in-house guests.'],
  [/package|offer|deal|special/i,
   'We have great packages: Bed & Breakfast from $160/night, Romantic Escape from $480, Business Traveller Rate from $195, and Extended Stay saving 25% on 7+ nights. Visit our Special Packages section to learn more!'],
  [/thank/i,
   "You're very welcome! Is there anything else I can help you with?"],
  [/bye|goodbye|see you/i,
   'Thank you for contacting Bloom Addis Hotel. We look forward to welcoming you! 🌸'],
];

export function getBotReply(text: string): string {
  for (const [re, reply] of KB) {
    if (re.test(text)) return reply;
  }
  return 'Thank you for your message. A member of our team will reply shortly. For immediate assistance call +251 11 551 7777.';
}
