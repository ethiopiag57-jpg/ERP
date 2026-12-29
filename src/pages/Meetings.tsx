import { ScrollToTop } from '../components';
import {
  FaUsers, FaBuilding, FaCheck, FaPhoneAlt, FaEnvelope,
} from 'react-icons/fa';
import { MdEventSeat, MdOutlineVideoCall } from 'react-icons/md';

const meetingRooms = [
  {
    name: 'Bloom Addis Meeting Room 1',
    capacity: 12,
    size: 45,
    price: 380,
    setupStyles: ['Boardroom'],
    highlights: ['85" Interactive Display', '4K Video Conferencing', 'Executive Catering', 'Dedicated AV Tech'],
  },
  {
    name: 'Bloom Addis Meeting Room 2',
    capacity: 8,
    size: 25,
    price: 220,
    setupStyles: ['Boardroom', 'U-Shape'],
    highlights: ['60" Smart TV', 'Whiteboard', 'Executive Floor', 'Private Entrance'],
  },
];

const inclusions = [
  'High-speed Wi-Fi',
  'Stationery & writing materials',
  'Projector / screen or TV',
  'Flip chart & whiteboard',
  'Water & mints on tables',
  'Events coordinator',
  'Business centre access',
  'Secure parking',
];

export default function Meetings() {
  return (
    <section>
      <ScrollToTop />

      {/* Hero */}
      <div className="bg-room h-[400px] relative flex justify-center items-center bg-cover bg-center">
        <div className="absolute w-full h-full hero-overlay" />
        <div className="z-20 text-center text-white">
          <p className="font-tertiary uppercase tracking-[6px] text-sm mb-3">Corporate &amp; Events</p>
          <h1 className="font-primary text-5xl lg:text-6xl">Meeting Rooms &amp; Events</h1>
        </div>
      </div>

      <div className="container mx-auto max-w-6xl py-16 px-4 lg:px-0">

        {/* Intro */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-3">Bloom Addis Hotel</p>
          <h2 className="font-primary text-4xl mb-4">Small Meeting Rooms</h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            Two private, fully equipped meeting rooms for small teams and executive sessions —
            up to 12 guests, in the heart of Addis Ababa.
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
          {[
            { icon: FaBuilding,          value: '2',   label: 'Meeting Rooms'    },
            { icon: FaUsers,             value: '12',  label: 'Max Capacity'     },
            { icon: MdOutlineVideoCall,  value: '4K',  label: 'Video Conferencing'},
            { icon: FaCheck,             value: '24/7', label: 'Technical Support'},
          ].map(({ icon: Icon, value, label }) => (
            <div key={label} className="bg-accent/8 p-6 text-center">
              <Icon className="text-2xl text-accent mx-auto mb-2" />
              <p className="font-primary text-3xl">{value}</p>
              <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Room cards — information only, no booking */}
        <div className="mb-16">
          <h2 className="font-primary text-3xl text-center mb-10">Our Spaces</h2>
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {meetingRooms.map(({ name, capacity, size, price, setupStyles, highlights }) => (
              <div key={name}
                className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col">

                {/* Card header */}
                <div className="bg-accent/8 px-6 py-5 flex items-center gap-3">
                  <FaBuilding className="text-2xl text-accent shrink-0" />
                  <div>
                    <h3 className="font-primary text-lg leading-tight">{name}</h3>
                    <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-accent mt-0.5">
                      From ${price.toLocaleString()} / day
                    </p>
                  </div>
                </div>

                {/* Card body */}
                <div className="px-6 py-5 flex-1 flex flex-col gap-4">

                  {/* Capacity + size */}
                  <div className="flex gap-6 text-sm text-gray-500 font-tertiary uppercase tracking-[1px]">
                    <span className="flex items-center gap-1.5">
                      <FaUsers className="text-accent text-xs" /> {capacity} guests
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MdEventSeat className="text-accent text-sm" /> {size} m²
                    </span>
                  </div>

                  {/* Setup styles */}
                  <div className="flex flex-wrap gap-1.5">
                    {setupStyles.map(s => (
                      <span key={s}
                        className="bg-primary text-white font-tertiary uppercase tracking-[1px] text-[9px] px-2.5 py-0.5">
                        {s}
                      </span>
                    ))}
                  </div>

                  {/* Highlights */}
                  <ul className="space-y-1.5 mt-auto">
                    {highlights.map(h => (
                      <li key={h} className="flex items-center gap-2 text-xs text-gray-600">
                        <FaCheck className="text-accent text-[9px] shrink-0" /> {h}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Standard inclusions */}
        <div className="grid lg:grid-cols-2 gap-10 mb-16 items-start">
          <div>
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-xs mb-2">Every Room Includes</p>
            <h2 className="font-primary text-3xl mb-5">Standard Inclusions</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {inclusions.map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-gray-600">
                  <FaCheck className="text-accent text-xs shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="bg-primary text-white p-8">
            <h3 className="font-primary text-2xl mb-2">Enquire About a Space</h3>
            <p className="text-white/60 text-sm mb-6 leading-relaxed">
              Our events team is ready to help you plan the perfect meeting or event.
            </p>
            <div className="space-y-3 text-sm">
              <a href="tel:+251115517777"
                className="flex items-center gap-3 text-white/80 hover:text-accent transition-colors">
                <FaPhoneAlt className="text-accent shrink-0" />
                +251 11 551 7777
              </a>
              <a href="mailto:events@addisbloomhotel.com"
                className="flex items-center gap-3 text-white/80 hover:text-accent transition-colors">
                <FaEnvelope className="text-accent shrink-0" />
                events@addisbloomhotel.com
              </a>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
