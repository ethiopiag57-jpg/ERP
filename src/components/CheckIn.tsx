import { BsCalendar } from "react-icons/bs";
import { useRef, useLayoutEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "../style/datepicker.css";
import { useRoomContext } from "../context/RoomContext";

type CheckInProps = {
  popperPlacement?: "bottom-start" | "bottom-end";
  popperFullWidth?: boolean;
};

export default function CheckIn({
  popperPlacement = "bottom-start",
  popperFullWidth = false,
}: CheckInProps) {
  const { checkIn, setCheckIn, checkOut, setCheckOut, isCheckInOpen, setIsCheckInOpen, setIsCheckOutOpen } = useRoomContext();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pickerRef  = useRef<any>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const selectedDate = checkIn ? new Date(checkIn + 'T00:00:00') : null;

  /* Sync external open state → DatePicker imperative API */
  const prevOpen = useRef(false);
  if (prevOpen.current !== isCheckInOpen) {
    prevOpen.current = isCheckInOpen;
    if (pickerRef.current) {
      if (isCheckInOpen) pickerRef.current.setOpen(true);
      else pickerRef.current.setOpen(false);
    }
  }

  useLayoutEffect(() => {
    if (!popperFullWidth || !isCheckInOpen) return;
    const w = wrapperRef.current?.offsetWidth;
    if (w) document.body.style.setProperty("--datepicker-popper-width", `${w}px`);
    return () => { document.body.style.removeProperty("--datepicker-popper-width"); };
  }, [popperFullWidth, isCheckInOpen]);

  const openCalendar = () => {
    setIsCheckOutOpen(false);
    setIsCheckInOpen(true);
    pickerRef.current?.setOpen(true);
  };

  const handleChange = (date: Date | null) => {
    if (!date) return;
    const newCheckIn = date.toISOString().split('T')[0];
    setCheckIn(newCheckIn);
    if (checkOut && checkOut <= newCheckIn) {
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      setCheckOut(next.toISOString().split('T')[0]);
    }
    setIsCheckInOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative flex items-center h-full w-full min-w-0">
      {/* Calendar icon — opens the picker */}
      <div
        className="absolute right-1 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); openCalendar(); }}
        role="button" tabIndex={0} aria-label="Open check-in calendar"
        onKeyDown={(e) => e.key === "Enter" && openCalendar()}
      >
        <BsCalendar className="text-accent text-base" />
      </div>

      <DatePicker
        ref={pickerRef}
        selected={selectedDate}
        placeholderText="Check in"
        onChange={handleChange}
        minDate={today}
        popperPlacement={popperPlacement}
        popperClassName={popperFullWidth ? "datepicker-popper-fullwidth" : undefined}
        onCalendarClose={() => setIsCheckInOpen(false)}
        dateFormat="dd/MM/yyyy"
        className="w-full h-full"
      />
    </div>
  );
}
