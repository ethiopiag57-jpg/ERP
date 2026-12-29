import { BsCalendar } from "react-icons/bs";
import { useRef, useLayoutEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "../style/datepicker.css";
import { useRoomContext } from "../context/RoomContext";

type CheckOutProps = {
  popperPlacement?: "bottom-start" | "bottom-end";
  popperFullWidth?: boolean;
};

export default function CheckOut({
  popperPlacement = "bottom-start",
  popperFullWidth = false,
}: CheckOutProps) {
  const { checkIn, checkOut, setCheckOut, isCheckOutOpen, setIsCheckOutOpen, setIsCheckInOpen } = useRoomContext();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pickerRef  = useRef<any>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const selectedDate = checkOut ? new Date(checkOut + 'T00:00:00') : null;

  const minCheckOut = (() => {
    const base = checkIn ? new Date(checkIn + 'T00:00:00') : today;
    const d = new Date(base);
    d.setDate(d.getDate() + 1);
    return d;
  })();

  /* Sync external open state → DatePicker imperative API */
  const prevOpen = useRef(false);
  if (prevOpen.current !== isCheckOutOpen) {
    prevOpen.current = isCheckOutOpen;
    if (pickerRef.current) {
      if (isCheckOutOpen) pickerRef.current.setOpen(true);
      else pickerRef.current.setOpen(false);
    }
  }

  useLayoutEffect(() => {
    if (!popperFullWidth || !isCheckOutOpen) return;
    const w = wrapperRef.current?.offsetWidth;
    if (w) document.body.style.setProperty("--datepicker-popper-width", `${w}px`);
    return () => { document.body.style.removeProperty("--datepicker-popper-width"); };
  }, [popperFullWidth, isCheckOutOpen]);

  const openCalendar = () => {
    setIsCheckInOpen(false);
    setIsCheckOutOpen(true);
    pickerRef.current?.setOpen(true);
  };

  const handleChange = (date: Date | null) => {
    if (!date) return;
    setCheckOut(date.toISOString().split('T')[0]);
    setIsCheckOutOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative flex items-center h-full w-full min-w-0">
      {/* Calendar icon — opens the picker */}
      <div
        className="absolute right-1 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); openCalendar(); }}
        role="button" tabIndex={0} aria-label="Open check-out calendar"
        onKeyDown={(e) => e.key === "Enter" && openCalendar()}
      >
        <BsCalendar className="text-accent text-base" />
      </div>

      <DatePicker
        ref={pickerRef}
        selected={selectedDate}
        placeholderText="Check out"
        onChange={handleChange}
        minDate={minCheckOut}
        popperPlacement={popperPlacement}
        popperClassName={popperFullWidth ? "datepicker-popper-fullwidth" : undefined}
        onCalendarClose={() => setIsCheckOutOpen(false)}
        dateFormat="dd/MM/yyyy"
        className="w-full h-full"
      />
    </div>
  );
}
