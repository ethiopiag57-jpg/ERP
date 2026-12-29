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
    title: 'Welcome to Bloom Addis Hotel',
    description: 'Experience the finest Ethiopian hospitality in the heart of Addis Ababa. Luxury rooms, world-class dining, and unforgettable moments await you.',
    bg: images.Slider1,
    btnNext: 'Explore Our Rooms',
  },
  {
    id: 2,
    title: 'A 4-Star Luxury Experience in Addis Ababa',
    description: 'Indulge in premium comfort with breathtaking city views, a rejuvenating spa, and curated experiences that celebrate the rich culture of Ethiopia.',
    bg: images.Slider2,
    btnNext: 'Book Your Stay',
  },
  {
    id: 3,
    title: 'Where Ethiopian Elegance Meets World-Class Comfort',
    description: 'From our signature suites to our rooftop restaurant, every detail is crafted to make your stay extraordinary. Your journey begins here.',
    bg: images.Slider3,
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
