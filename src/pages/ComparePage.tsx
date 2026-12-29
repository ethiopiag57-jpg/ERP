import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ScrollToTop } from '../components';
import { useRoomContext } from '../context/RoomContext';
import { FaCheck, FaTimes, FaArrowRight, FaPlus } from 'react-icons/fa';
import { BsArrowsFullscreen, BsPeople } from 'react-icons/bs';
import type { Facility, Room } from '../types';

const MAX_COMPARE = 3;

const ALL_FACILITIES = [
  'Free WiFi','Coffee Maker','Espresso Machine','Rain Shower','Jacuzzi Bath',
  'Free Parking','Valet Parking','Swimming Pool','Private Pool Access',
  'Breakfast Incl.','Full Breakfast','Fitness Center','Mini Bar','Premium Bar',
  '55" Smart TV','Climate Control','Butler Service','Spa Access',
];

export default function ComparePage() {
  const { rooms } = useRoomContext();
  const [selected, setSelected] = useState<number[]>([]);

  const toggle = (id: number) => {
    setSelected(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : prev.length < MAX_COMPARE ? [...prev, id] : prev
    );
  };

  const compared = rooms.filter(r => selected.includes(r.id));

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <ScrollToTop />
      <div className="container mx-auto max-w-7xl px-4">

        {/* Header */}
        <div className="text-center mb-10">
          <span className="section-label">Bloom Addis Hotel</span>
          <h1 className="font-primary text-4xl mb-2">Compare Rooms</h1>
          <p className="text-gray-400 text-sm">Select up to {MAX_COMPARE} rooms to compare side by side.</p>
        </div>

        {/* Room selector chips */}
        <div className="flex flex-wrap gap-2 justify-center mb-10">
          {rooms.map(r => (
            <button key={r.id} onClick={() => toggle(r.id)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-tertiary uppercase tracking-[2px] border transition-all
                ${selected.includes(r.id)
                  ? 'bg-accent text-white border-accent'
                  : selected.length >= MAX_COMPARE
                    ? 'border-gray-100 text-gray-300 cursor-not-allowed'
                    : 'border-gray-200 text-gray-500 hover:border-accent hover:text-accent'}`}
              disabled={!selected.includes(r.id) && selected.length >= MAX_COMPARE}
            >
              {selected.includes(r.id) ? <FaCheck className="text-[9px]" /> : <FaPlus className="text-[9px]" />}
              {r.name}
            </button>
          ))}
        </div>

        {compared.length === 0 ? (
          <div className="text-center py-20 text-gray-300">
            <p className="text-xl mb-4">Select rooms above to start comparing</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">

              {/* Room images & names */}
              <thead>
                <tr>
                  <th className="w-40 text-left p-4 font-tertiary uppercase tracking-[2px] text-xs text-gray-400 bg-gray-100 border border-gray-200">
                    Feature
                  </th>
                  {compared.map(r => (
                    <th key={r.id} className="p-0 border border-gray-200 relative">
                      <div className="relative">
                        <img src={r.imageLg} alt={r.name} className="w-full h-40 object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-end p-4">
                          <p className="font-primary text-white text-lg">{r.name}</p>
                          <p className="text-accent font-tertiary text-sm">${r.price}/night</p>
                        </div>
                        <button onClick={() => toggle(r.id)}
                          className="absolute top-2 right-2 w-6 h-6 bg-white/90 flex items-center justify-center text-gray-500 hover:text-red-500 hover:bg-red-50 transition-colors">
                          <FaTimes className="text-[10px]" />
                        </button>
                      </div>
                    </th>
                  ))}
                  {compared.length < MAX_COMPARE && (
                    <th className="border border-dashed border-gray-200 bg-gray-50">
                      <div className="flex flex-col items-center justify-center h-40 text-gray-300 gap-2">
                        <FaPlus className="text-2xl" />
                        <p className="font-tertiary uppercase tracking-[2px] text-[10px]">Add Room</p>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody>
                {/* Basic specs */}
                {(
                  [
                    { label: 'Room Size',   render: (r: Room) => <><BsArrowsFullscreen className="inline text-accent mr-1" />{r.size}m²</> },
                    { label: 'Max Guests',  render: (r: Room) => <><BsPeople className="inline text-accent mr-1" />{r.maxPerson} persons</> },
                    { label: 'Price/Night', render: (r: Room) => <span className="text-accent font-semibold">${r.price}</span> },
                  ] as { label: string; render: (r: Room) => React.ReactNode }[]
                ).map(({ label, render }) => (
                  <tr key={label} className="border-b border-gray-100 hover:bg-accent/5 transition-colors">
                    <td className="p-4 font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400 bg-gray-50 border-r border-gray-200">{label}</td>
                    {compared.map(r => (
                      <td key={r.id} className="p-4 text-center text-sm border-r border-gray-100">{render(r)}</td>
                    ))}
                    {compared.length < MAX_COMPARE && <td className="bg-gray-50/50" />}
                  </tr>
                ))}

                {/* Facilities header */}
                <tr className="bg-primary text-white">
                  <td colSpan={compared.length + 2} className="px-4 py-3">
                    <span className="font-tertiary uppercase tracking-[3px] text-xs">Facilities & Amenities</span>
                  </td>
                </tr>

                {/* Facility rows */}
                {ALL_FACILITIES.map(fac => (
                  <tr key={fac} className="border-b border-gray-100 hover:bg-accent/5 transition-colors">
                    <td className="p-4 text-xs text-gray-500 bg-gray-50 border-r border-gray-200">{fac}</td>
                    {compared.map(r => {
                      const has = r.facilities.some((f: Facility) => f.name === fac);
                      return (
                        <td key={r.id} className="p-4 text-center border-r border-gray-100">
                          {has
                            ? <FaCheck className="text-green-500 mx-auto text-sm" />
                            : <FaTimes className="text-gray-200 mx-auto text-sm" />}
                        </td>
                      );
                    })}
                    {compared.length < MAX_COMPARE && <td className="bg-gray-50/50" />}
                  </tr>
                ))}

                {/* Book Now row */}
                <tr>
                  <td className="p-4 bg-gray-50" />
                  {compared.map(r => (
                    <td key={r.id} className="p-4 border-r border-gray-100">
                      <Link
                        to={`/book/${r.id}`}
                        className="flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs py-3 w-full hover:bg-accent-hover transition-colors"
                      >
                        Book Now <FaArrowRight className="text-[9px]" />
                      </Link>
                    </td>
                  ))}
                  {compared.length < MAX_COMPARE && <td className="bg-gray-50/50" />}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
