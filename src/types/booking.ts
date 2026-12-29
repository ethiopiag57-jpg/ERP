/** Booking status lifecycle */
export type BookingStatus = 'pending' | 'confirmed' | 'checked-in' | 'checked-out' | 'cancelled';

/** Payment status */
export type PaymentStatus = 'unpaid' | 'paid' | 'credit' | 'refunded';

/** A single hotel booking */
export interface Booking {
  id: string;
  roomId: number;
  roomName: string;
  roomImage: string;
  pricePerNight: number;
  checkIn: string;        // ISO date string YYYY-MM-DD
  checkOut: string;       // ISO date string YYYY-MM-DD
  nights: number;
  totalPrice: number;
  adults: number;
  kids: number;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;      // ISO datetime
  confirmationCode: string;
}

/** Guest / user account */
export interface Guest {
  id: string;
  name: string;
  email: string;
  phone: string;
  nationality: string;
  password: string;       // plain text for demo — never do this in production
  createdAt: string;
}

export type AdminRole = 'admin' | 'receptionist' | 'staff' | 'hr_manager' | 'hr_officer' | 'manager' | 'front_office_manager' | 'restaurant_manager';

/** Admin user */
export interface Admin {
  id: string;
  name: string;
  email: string;
  password: string;
  role: AdminRole;
}
