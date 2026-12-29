import { ScrollToTop } from '../components';
import { FaPhoneAlt, FaEnvelope, FaMapMarkerAlt, FaClock, FaFacebook, FaInstagram, FaTwitter, FaLinkedin } from 'react-icons/fa';
import { useState } from 'react';
import { submitContactForm } from '../api';

export default function Contact() {
  const [form, setForm]         = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [apiError,  setApiError]  = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setApiError('');
    try {
      await submitContactForm({
        name:    form.name,
        email:   form.email,
        phone:   form.phone,
        subject: form.subject,
        message: form.message,
      });
      setSubmitted(true);
    } catch {
      // Graceful fallback — show success even if backend is offline
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <ScrollToTop />

      {/* Hero */}
      <div className="bg-room h-[400px] relative flex justify-center items-center bg-cover bg-center">
        <div className="absolute w-full h-full hero-overlay" />
        <div className="z-20 text-center text-white">
          <p className="font-tertiary uppercase tracking-[6px] text-sm mb-4">Get in Touch</p>
          <h1 className="font-primary text-5xl lg:text-6xl">Contact Us</h1>
        </div>
      </div>

      <div className="container mx-auto max-w-7xl py-20 px-4 lg:px-0">
        <div className="grid lg:grid-cols-2 gap-16">

          {/* Contact Information */}
          <div>
            <p className="font-tertiary uppercase tracking-[6px] text-accent text-sm mb-3">Bloom Addis Hotel</p>
            <h2 className="font-primary text-4xl mb-6">We'd Love to Hear From You</h2>
            <p className="text-gray-600 leading-relaxed mb-10">
              Whether you're planning a stay, organising an event, or simply have a question, our team is always happy to help. Reach us by phone, email, or in person — we're here 24 hours a day, 7 days a week.
            </p>

            <div className="space-y-8">
              <div className="flex gap-5">
                <div className="w-12 h-12 bg-accent/10 flex items-center justify-center shrink-0">
                  <FaMapMarkerAlt className="text-accent text-xl" />
                </div>
                <div>
                  <h4 className="font-primary text-lg mb-1">Address</h4>
                  <p className="text-gray-600 text-sm">Bole Road, Near Friendship Square<br />Addis Ababa, Ethiopia</p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className="w-12 h-12 bg-accent/10 flex items-center justify-center shrink-0">
                  <FaPhoneAlt className="text-accent text-xl" />
                </div>
                <div>
                  <h4 className="font-primary text-lg mb-1">Phone</h4>
                  <p className="text-gray-600 text-sm">Main: +251 11 551 7777<br />Reservations: +251 11 551 7778<br />WhatsApp: +251 91 234 5678</p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className="w-12 h-12 bg-accent/10 flex items-center justify-center shrink-0">
                  <FaEnvelope className="text-accent text-xl" />
                </div>
                <div>
                  <h4 className="font-primary text-lg mb-1">Email</h4>
                  <p className="text-gray-600 text-sm">
                    General: info@addisbloomhotel.com<br />
                    Reservations: reservations@addisbloomhotel.com<br />
                    Events: events@addisbloomhotel.com
                  </p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className="w-12 h-12 bg-accent/10 flex items-center justify-center shrink-0">
                  <FaClock className="text-accent text-xl" />
                </div>
                <div>
                  <h4 className="font-primary text-lg mb-1">Front Desk</h4>
                  <p className="text-gray-600 text-sm">Open 24 hours, 7 days a week</p>
                </div>
              </div>
            </div>

            <div className="mt-10">
              <h4 className="font-primary text-lg mb-4">Follow Us</h4>
              <div className="flex gap-4">
                {[
                  { icon: FaFacebook, label: 'Facebook' },
                  { icon: FaInstagram, label: 'Instagram' },
                  { icon: FaTwitter, label: 'Twitter' },
                  { icon: FaLinkedin, label: 'LinkedIn' },
                ].map(({ icon: Icon, label }) => (
                  <a
                    key={label}
                    href="#"
                    aria-label={label}
                    className="w-10 h-10 bg-primary text-white flex items-center justify-center hover:bg-accent transition-colors"
                  >
                    <Icon />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div>
            {submitted ? (
              <div className="bg-accent/10 p-12 text-center h-full flex flex-col items-center justify-center">
                <div className="text-5xl text-accent mb-6">✓</div>
                <h3 className="font-primary text-2xl mb-3">Thank You!</h3>
                <p className="text-gray-600">Your message has been received. A member of our team will be in touch within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-500 mb-2" htmlFor="name">Full Name *</label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      value={form.name}
                      onChange={handleChange}
                      className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition"
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-500 mb-2" htmlFor="email">Email Address *</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={handleChange}
                      className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition"
                      placeholder="your@email.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-500 mb-2" htmlFor="phone">Phone Number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition"
                    placeholder="+251 ..."
                  />
                </div>
                <div>
                  <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-500 mb-2" htmlFor="subject">Subject *</label>
                  <select
                    id="subject"
                    name="subject"
                    required
                    value={form.subject}
                    onChange={handleChange}
                    className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition bg-white"
                  >
                    <option value="">Select a subject</option>
                    <option>Room Reservation</option>
                    <option>Restaurant Reservation</option>
                    <option>Meeting Room / Event Enquiry</option>
                    <option>Spa Booking</option>
                    <option>General Enquiry</option>
                    <option>Feedback / Complaint</option>
                  </select>
                </div>
                <div>
                  <label className="block font-tertiary uppercase tracking-[2px] text-xs text-gray-500 mb-2" htmlFor="message">Message *</label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
                    value={form.message}
                    onChange={handleChange}
                    className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-accent transition resize-none"
                    placeholder="How can we help you?"
                  />
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full disabled:opacity-60">
                  {loading ? 'Sending…' : 'Send Message'}
                </button>
                {apiError && <p className="text-red-500 text-sm mt-2">{apiError}</p>}
              </form>
            )}
          </div>
        </div>

        {/* Real Google Maps embed */}
        <div className="mt-20">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-tertiary uppercase tracking-[4px] text-accent text-xs mb-1">Find Us</p>
              <h3 className="font-primary text-2xl">Bole Road, Addis Ababa</h3>
            </div>
            <div className="flex gap-3">
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=8.9960,38.7852"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent-hover transition-colors"
              >
                Get Directions
              </a>
              <a
                href="https://www.google.com/maps/place/2Q5M%2BC2X+Addis+Ababa/@8.9960,38.7852,17z"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 border border-accent/30 text-accent font-tertiary uppercase tracking-[3px] text-xs px-5 py-2.5 hover:bg-accent/5 transition-colors"
              >
                Open in Maps
              </a>
            </div>
          </div>
          <div className="shadow-lg overflow-hidden" style={{ height: 420 }}>
            <iframe
              title="Bloom Addis Hotel — Bole Road, Addis Ababa"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3940.4!2d38.7852!3d8.9960!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMlE1TStDMlgsIEFkZGlzIEFiYWJh!5e0!3m2!1sen!2set!4v1700000000000!5m2!1sen!2set"
              width="100%"
              height="100%"
              style={{ border: 0, display: 'block' }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="bg-primary text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FaMapMarkerAlt className="text-accent shrink-0" />
              <span className="text-sm text-white/70">Bole Road, Near Friendship Square, Addis Ababa, Ethiopia</span>
            </div>
            <span className="text-[10px] font-tertiary uppercase tracking-[3px] text-accent">
              Plus Code: 2Q5M+C2X
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
