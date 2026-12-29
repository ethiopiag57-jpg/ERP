import { LogoPhoto } from "../assets";
import { Link } from "react-router-dom";
import {
  FaPhoneAlt, FaEnvelope, FaMapMarkerAlt,
  FaFacebook, FaInstagram, FaTwitter, FaLinkedin,
  FaUser, FaUserShield, FaArrowRight,
} from "react-icons/fa";

const quickLinks = [
  { label: 'Home',           to: '/' },
  { label: 'Rooms & Suites', to: '/rooms' },
  { label: 'Restaurant',     to: '/restaurant' },
  { label: 'Meeting Rooms',  to: '/meetings' },
  { label: 'Spa & Wellness', to: '/spa' },
  { label: 'Contact Us',     to: '/contact' },
];

const services = [
  'Airport Transfers',
  '24-Hour Room Service',
  'Concierge & City Tours',
  'Business Centre',
  'Laundry & Dry Cleaning',
  'Valet Parking',
  'Ethiopian Coffee Ceremony',
  'Kids Activity Club',
];

const socials = [
  { icon: FaFacebook,  label: 'Facebook',  href: '#' },
  { icon: FaInstagram, label: 'Instagram', href: '#' },
  { icon: FaTwitter,   label: 'Twitter',   href: '#' },
  { icon: FaLinkedin,  label: 'LinkedIn',  href: '#' },
];

export default function Footer() {
  return (
    <footer className="bg-primary text-white">

      {/* ── CTA Strip ── */}
      <div className="border-b border-white/10 bg-white/5">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-xs mb-1">
              Bloom Addis Hotel · Addis Ababa
            </p>
            <h3 className="font-primary text-2xl text-white">
              Ready to experience luxury?
            </h3>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link to="/rooms"
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-full hover:bg-accent-hover transition-colors">
              Book a Room <FaArrowRight className="text-[9px]" />
            </Link>
            <Link to="/contact"
              className="flex items-center gap-2 border border-white/20 text-white font-tertiary uppercase tracking-[3px] text-xs px-6 py-3 rounded-full hover:border-accent hover:text-accent transition-colors">
              Contact Us
            </Link>
          </div>
        </div>
      </div>

      {/* ── Main Footer Grid ── */}
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">

          {/* Brand column */}
          <div>
            <Link to="/" aria-label="Bloom Addis Hotel Home">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-accent/40 shrink-0">
                  <img
                    src={LogoPhoto}
                    alt="Bloom Addis Hotel"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div>
                  <p className="font-primary text-[16px] text-white leading-tight">Bloom Addis</p>
                  <p className="font-tertiary uppercase tracking-[3px] text-[8px] text-accent">Hotel · Addis Ababa</p>
                </div>
              </div>
            </Link>
            <p className="text-white/50 text-sm leading-relaxed mb-6">
              A 4-star luxury destination in the heart of Addis Ababa — where authentic Ethiopian
              warmth meets world-class hospitality.
            </p>
            {/* Social icons */}
            <div className="flex gap-2">
              {socials.map(({ icon: Icon, label, href }) => (
                <a key={label} href={href} aria-label={label} target="_blank" rel="noreferrer"
                  className="w-9 h-9 rounded-xl border border-white/15 flex items-center justify-center text-white/40 hover:border-accent hover:text-accent transition-colors">
                  <Icon className="text-xs" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="font-tertiary uppercase tracking-[4px] text-xs text-white/40 mb-5">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {quickLinks.map(({ label, to }) => (
                <li key={label}>
                  <Link to={to}
                    className="text-white/60 hover:text-accent text-sm transition-colors flex items-center gap-2 group">
                    <span className="w-0 group-hover:w-3 h-px bg-accent transition-all duration-300 shrink-0" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="font-tertiary uppercase tracking-[4px] text-xs text-white/40 mb-5">
              Our Services
            </h4>
            <ul className="space-y-2.5">
              {services.map(s => (
                <li key={s} className="text-white/50 text-sm flex items-center gap-2">
                  <span className="w-1 h-1 bg-accent rounded-full shrink-0" />
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact + portals */}
          <div>
            <h4 className="font-tertiary uppercase tracking-[4px] text-xs text-white/40 mb-5">
              Contact & Portals
            </h4>

            <ul className="space-y-4 mb-8">
              <li className="flex gap-3 items-start">
                <FaMapMarkerAlt className="text-accent mt-0.5 shrink-0 text-sm" />
                <span className="text-white/60 text-sm leading-relaxed">
                  Bole Road, Near Friendship Square,<br />Addis Ababa, Ethiopia
                </span>
              </li>
              <li className="flex gap-3 items-center">
                <FaPhoneAlt className="text-accent shrink-0 text-sm" />
                <span className="text-white/60 text-sm">+251 11 551 7777</span>
              </li>
              <li className="flex gap-3 items-center">
                <FaEnvelope className="text-accent shrink-0 text-sm" />
                <span className="text-white/60 text-sm">info@addisbloomhotel.com</span>
              </li>
            </ul>

            {/* Portal links */}
            <div className="space-y-2.5">
              <Link to="/guest/login"
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-white/10 text-white/60 hover:border-accent hover:text-accent transition-colors group">
                <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center group-hover:bg-accent transition-colors">
                  <FaUser className="text-[10px] text-accent group-hover:text-white transition-colors" />
                </div>
                <div>
                  <p className="font-tertiary uppercase tracking-[2px] text-[10px]">Guest Portal</p>
                  <p className="text-[10px] text-white/30">Manage your bookings</p>
                </div>
              </Link>
              <Link to="/admin/login"
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-white/10 text-white/60 hover:border-yellow-500/50 hover:text-yellow-400 transition-colors group">
                <div className="w-7 h-7 rounded-full bg-yellow-500/10 flex items-center justify-center group-hover:bg-yellow-500/20 transition-colors">
                  <FaUserShield className="text-[10px] text-yellow-500" />
                </div>
                <div>
                  <p className="font-tertiary uppercase tracking-[2px] text-[10px]">Admin Portal</p>
                  <p className="text-[10px] text-white/30">Staff & management</p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-3 text-white/30 text-[10px] font-tertiary uppercase tracking-[2px]">
          <p>&copy; {new Date().getFullYear()} Bloom Addis Hotel. All Rights Reserved.</p>
          <div className="flex items-center gap-4">
            <span>4-Star · Addis Ababa, Ethiopia</span>
            <span className="text-white/10">|</span>
            <span>Est. 2006</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
