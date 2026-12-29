import type { SliderSlide } from '../types';
import images from '../assets';

// Options for Adults dropdown in BookForm; first char used for total guest count in RoomContext.
export const adultsList: { name: string }[] = [
  { name: '1 Adult' },
  { name: '2 Adults' },
  { name: '3 Adults' },
  { name: '4 Adults' },
];

// Options for Kids dropdown; "0 Kid" displayed as "No Kid" in KidsDropdown.
export const kidsList: { name: string }[] = [
  { name: '0 Kid' },
  { name: '1 Kid' },
  { name: '2 Kids' },
  { name: '3 Kids' },
  { name: '4 Kids' },
];

// Hero slider slides: id, title, description, background image path, CTA button text.
export const sliderData: SliderSlide[] = [
  {
    id: 1,
    title: 'Ethiopian Elegance, Modern Luxury',
    description: 'Discover serene 4-star suites, rooftop dining, and bespoke hospitality in the heart of Bole Road, Addis Ababa.',
    bg: images.Room8ImgLg,
    btnNext: 'Explore Our Rooms',
  },
  {
    id: 2,
    title: 'A Sanctuary Above Addis Ababa',
    description: 'Architectural suites, restorative wellness at Bloom Spa, and private concierge care tailored to every stay.',
    bg: images.Room1ImgLg,
    btnNext: 'Reserve Your Stay',
  },
  {
    id: 3,
    title: 'Timeless Comfort on Bole Road',
    description: 'From executive suites to curated culinary experiences, every moment at Bloom Addis is designed to linger.',
    bg: images.Slider1,
    btnNext: 'Discover More',
  },
];

// Rules shown in Room Details sidebar (check-in/out times, no smoking, no pet).
export const hotelRules: { rules: string }[] = [
  { rules: 'Check-in: 3:00 PM – 11:00 PM' },
  { rules: 'Check-out: 12:00 Noon' },
  { rules: 'No Smoking in Rooms' },
  { rules: 'No Pets Allowed' },
  { rules: 'Quiet Hours: 10:00 PM – 7:00 AM' },
  { rules: 'Valid ID Required at Check-in' },
];
