import { useRoomContext } from '../context/RoomContext';
import { BsChevronDown } from 'react-icons/bs';
import { kidsList } from '../data';
import { Menu } from '@headlessui/react';

/**
 * Dropdown to select number of kids. Same pattern as AdultsDropdown: Headless UI Menu + RoomContext.
 * Displays "No Kid" when kids === '0 Kid'; otherwise shows the selected option (e.g. "2 Kids").
 */
export default function KidsDropdown() {
  const { kids, setKids } = useRoomContext();

  return (
    <Menu as="div" className="headless-menu-root w-full h-full relative">
      <Menu.Button className="dropdown-trigger w-full h-full flex items-center justify-between gap-1 px-3 sm:px-6 text-xs sm:text-sm outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 border-0 focus:border-0">
        <span className="truncate">{kids === '0 Kid' ? 'No Kid' : kids}</span>
        <BsChevronDown className="dropdown-chevron text-sm sm:text-base text-accent-hover shrink-0 transition-transform duration-200 ease-out" />
      </Menu.Button>
      <Menu.Items
        as="ul"
        transition
        className="dropdown-panel bg-white text-gray-800 absolute left-0 min-w-[130px] w-full flex flex-col z-50 border border-accent/20 shadow-lg rounded-b-xl overflow-hidden transition ease-out duration-200 data-[closed]:scale-95 data-[closed]:opacity-0 data-[enter]:duration-200 data-[leave]:duration-150 outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 focus-visible:ring-0"
        modal={false}
      >
        {kidsList.map(({ name }, idx) => (
          <Menu.Item
            as="li"
            key={idx}
            onClick={() => setKids(name)}
            className="h-10 hover:bg-accent hover:text-white w-full flex items-center justify-center cursor-pointer border-b border-gray-200 last:border-b-0 outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 focus-visible:ring-0"
          >
            {name}
          </Menu.Item>
        ))}
      </Menu.Items>
    </Menu>
  );
}
