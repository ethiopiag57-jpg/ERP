import type { Room } from '../types';
import images from '../assets';

// Facilities use string icon names — resolved to real components at render time
// via ICON_MAP in RoomDetails. Storing icon component objects here would pull
// react-icons v5 forwardRef objects into the module graph and crash React's
// lazy initialiser with "Cannot convert object to primitive value".

const standardFacilities = [
  { name: 'Free WiFi',       icon: 'FaWifi'         },
  { name: 'Coffee Maker',    icon: 'FaCoffee'        },
  { name: 'Rain Shower',     icon: 'FaBath'          },
  { name: 'Free Parking',    icon: 'FaParking'       },
  { name: 'Swimming Pool',   icon: 'FaSwimmingPool'  },
  { name: 'Breakfast Incl.', icon: 'FaHotdog'        },
  { name: 'Fitness Center',  icon: 'FaStopwatch'     },
  { name: 'Mini Bar',        icon: 'FaCocktail'      },
];

const premiumFacilities = [
  { name: 'Free WiFi',           icon: 'FaWifi'          },
  { name: 'Espresso Machine',    icon: 'FaCoffee'        },
  { name: 'Jacuzzi Bath',        icon: 'FaBath'          },
  { name: 'Valet Parking',       icon: 'FaParking'       },
  { name: 'Private Pool Access', icon: 'FaSwimmingPool'  },
  { name: 'Full Breakfast',      icon: 'FaHotdog'        },
  { name: 'Fitness Center',      icon: 'FaStopwatch'     },
  { name: 'Premium Bar',         icon: 'FaCocktail'      },
  { name: '55" Smart TV',        icon: 'FaTv'            },
  { name: 'Climate Control',     icon: 'FaSnowflake'     },
  { name: 'Butler Service',      icon: 'FaConciergeBell' },
  { name: 'Spa Access',          icon: 'FaSpa'           },
];

export const roomData: Room[] = [
  {
    id: 1, name: 'Standard Room',
    description: 'A comfortable and elegantly appointed room offering a tranquil retreat in the heart of Addis Ababa. Featuring plush bedding, modern amenities, and warm Ethiopian-inspired décor.',
    facilities: [...standardFacilities], size: 30, maxPerson: 1, price: 50,
    image: images.Room1Img, imageLg: images.Room1ImgLg,
    images: [images.Room1ImgLg, images.Room3ImgLg, images.Room5ImgLg, images.Room7ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 2, name: 'Twin Room',
    description: 'Spacious and light-filled, our Twin Room blends contemporary comfort with authentic African artistry. Enjoy sweeping views of Addis Ababa.',
    facilities: [...standardFacilities], size: 38, maxPerson: 2, price: 60,
    image: images.Room2Img, imageLg: images.Room2ImgLg,
    images: [images.Room2ImgLg, images.Room4ImgLg, images.Room6ImgLg, images.Room8ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 3, name: 'Delux Room',
    description: 'The Delux Room offers a refined sanctuary with premium linens, a marble bathroom, and carefully curated local artwork.',
    facilities: [...standardFacilities], size: 50, maxPerson: 3, price: 55,
    image: images.Room3Img, imageLg: images.Room3ImgLg,
    images: [images.Room3ImgLg, images.Room1ImgLg, images.Room5ImgLg, images.Room2ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 4, name: 'Family Room',
    description: "Ideal for families exploring Addis Ababa, our Family Room features a spacious layout with a shared living area and bespoke children's amenities.",
    facilities: [...standardFacilities], size: 55, maxPerson: 4, price: 70,
    image: images.Room4Img, imageLg: images.Room4ImgLg,
    images: [images.Room4ImgLg, images.Room6ImgLg, images.Room2ImgLg, images.Room8ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 5, name: 'Family Suite',
    description: "Two bedrooms, a shared living area, and bespoke children's amenities for the whole family.",
    facilities: [...standardFacilities], size: 90, maxPerson: 5, price: 340,
    image: images.Room5Img, imageLg: images.Room5ImgLg,
    images: [images.Room5ImgLg, images.Room7ImgLg, images.Room3ImgLg, images.Room1ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 6, name: 'Junior Suite',
    description: 'A generous open-plan layout with a dedicated lounge, king-size bed, and a stunning city panorama.',
    facilities: [...premiumFacilities], size: 75, maxPerson: 4, price: 380,
    image: images.Room6Img, imageLg: images.Room6ImgLg,
    images: [images.Room6ImgLg, images.Room8ImgLg, images.Room4ImgLg, images.Room2ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 7, name: 'Executive Suite',
    description: 'Private workspace, butler service, and access to our exclusive Executive Lounge with panoramic views of the Entoto Mountains.',
    facilities: [...premiumFacilities], size: 110, maxPerson: 4, price: 480,
    image: images.Room7Img, imageLg: images.Room7ImgLg,
    images: [images.Room7ImgLg, images.Room5ImgLg, images.Room3ImgLg, images.Room1ImgLg],
    isAvailable: true, quantity: 1,
  },
  {
    id: 8, name: 'Presidential Suite',
    description: 'The crown jewel of Bloom Addis Hotel — two bedrooms, a grand living room, private dining, and a wraparound terrace with breathtaking city and mountain views.',
    facilities: [...premiumFacilities], size: 180, maxPerson: 6, price: 850,
    image: images.Room8Img, imageLg: images.Room8ImgLg,
    images: [images.Room8ImgLg, images.Room6ImgLg, images.Room4ImgLg, images.Room2ImgLg],
    isAvailable: true, quantity: 1,
  },
];
