/** Single facility item — icon is stored as a string name (e.g. 'FaWifi').
 *  It is resolved to a real component at render time via ICON_MAP in RoomDetails.
 *  Storing a string instead of an IconType prevents react-icons v5 forwardRef objects
 *  from ending up in React state/context, which breaks lazy module initialisation. */
export interface Facility {
  name: string;
  icon: string;
}

/** Room entity used in RoomContext, Room card, and RoomDetails page. */
export interface Room {
  id: number;
  name: string;
  description: string;
  facilities: Facility[];
  size: number;
  maxPerson: number;
  price: number;
  image: string;
  imageLg: string;
  images?: string[];
  isAvailable: boolean;
  quantity: number;
}
