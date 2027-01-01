import { AdultsDropdown, CheckIn, CheckOut, KidsDropdown } from './index';
import { useRoomContext } from '../context/RoomContext';
import { useNavigate } from 'react-router-dom';
import { BsCalendar2Check, BsCalendar2X, BsPeopleFill, BsEmojiSmile } from 'react-icons/bs';
import { FaArrowRight } from 'react-icons/fa';

/**
 * Unified dark-luxury booking bar on both desktop and mobile.
 * On submit: filters available rooms in context then navigates to /rooms.
 */
export default function BookForm() {
  const { handleCheck, checkIn, checkOut, adults, kids } = useRoomContext();
  const navigate = useNavigate();

  const onSubmit = (e: React.FormEvent) => {
    handleCheck(e);
    const a = parseInt(adults, 10) || 1;
    const k = parseInt(kids, 10) || 0;
    const params = new URLSearchParams({
      check_in: checkIn,
      check_out: checkOut,
      adults: String(a),
      kids: String(k),
    });
    navigate(`/rooms?${params.toString()}`);
  };

  return (
    <form onSubmit={onSubmit} className="w-full bookform-dark">
      <div className="
        bg-[#16110c]/95 backdrop-blur-xl
        border border-accent/25
        rounded-2xl overflow-visible
        shadow-2xl
      ">

        {/* ── Desktop row ─────────────────────────────────────────── */}
        <div className="hidden lg:flex items-stretch divide-x divide-white/[0.08]">

          <DesktopField icon={<BsCalendar2Check />} label="Check In" minWidth="160px">
            <CheckIn />
          </DesktopField>

          <DesktopField icon={<BsCalendar2X />} label="Check Out" minWidth="160px">
            <CheckOut />
          </DesktopField>

          <DesktopField icon={<BsPeopleFill />} label="Adults">
            <AdultsDropdown />
          </DesktopField>

          <DesktopField icon={<BsEmojiSmile />} label="Children">
            <KidsDropdown />
          </DesktopField>

          <button
            type="submit"
            className="
              flex-none self-stretch
              bg-accent hover:bg-accent-hover active:scale-[0.98]
              text-white font-tertiary uppercase tracking-[3px] text-[11px]
              transition-all duration-300 rounded-r-2xl
              px-8 flex items-center justify-center gap-2
              min-w-[155px]
            "
          >
            <span>Check Now</span>
            <FaArrowRight className="text-[9px]" />
          </button>

        </div>

        {/* ── Mobile luxury dark-glass card (compact height) ──────── */}
        <div className="lg:hidden p-2.5 space-y-2 bookform-compact">

          {/* Row 1 — Check In & Check Out */}
          <div className="grid grid-cols-2 gap-2">
            <MobileField icon={<BsCalendar2Check />} label="Check In">
              <CheckIn />
            </MobileField>
            <MobileField icon={<BsCalendar2X />} label="Check Out">
              <CheckOut />
            </MobileField>
          </div>

          {/* Row 2 — Adults & Children */}
          <div className="grid grid-cols-2 gap-2">
            <MobileField icon={<BsPeopleFill />} label="Adults">
              <AdultsDropdown />
            </MobileField>
            <MobileField icon={<BsEmojiSmile />} label="Children">
              <KidsDropdown />
            </MobileField>
          </div>

          {/* Row 3 — Compact Full-width Gold CTA */}
          <button
            type="submit"
            className="
              w-full py-2.5 rounded-xl
              bg-accent hover:bg-accent-hover active:scale-[0.99]
              text-white font-tertiary uppercase tracking-[2.5px] text-[10px] font-semibold
              shadow-lg shadow-accent/20 transition-all duration-300
              flex items-center justify-center gap-2
            "
          >
            <span>Check Availability</span>
            <FaArrowRight className="text-[9px]" />
          </button>

        </div>
      </div>
    </form>
  );
}

/* ── Desktop field ── */
function DesktopField({
  icon,
  label,
  children,
  minWidth,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  minWidth?: string;
}) {
  return (
    <div
      className="flex-1 flex flex-col justify-center px-5 py-2.5 gap-0.5"
      style={{ minWidth: minWidth ?? '120px' }}
    >
      <div className="
        flex items-center gap-1.5
        font-tertiary uppercase tracking-[3px] text-[8px] text-white/45
        [&>svg]:text-accent [&>svg]:text-[9px]
      ">
        {icon}
        <span>{label}</span>
      </div>
      <div className="
        h-8 flex items-center overflow-visible
        [&_input]:bg-transparent
        [&_input]:text-[13px] [&_input]:text-white/90
        [&_input]:placeholder:text-white/35
        [&_input]:font-tertiary
        [&_input]:w-full [&_input]:min-w-[110px] [&_input]:h-full
        [&_input]:px-0
        [&_input]:outline-none [&_input]:border-0 [&_input]:ring-0
        [&_.react-datepicker-wrapper]:bg-transparent
        [&_.react-datepicker-wrapper]:px-0
        [&_.react-datepicker-wrapper]:min-w-[110px]
        [&_.dropdown-trigger]:px-0
        [&_.dropdown-trigger]:text-white/90
        [&_.dropdown-trigger]:h-full
        [&_.dropdown-trigger]:w-full
        [&_.dropdown-trigger]:min-h-0
      ">
        {children}
      </div>
    </div>
  );
}

/* ── Mobile glass tile field ── */
function MobileField({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-center bg-white/[0.05] border border-white/10 rounded-xl px-3 py-1.5">
      <div className="flex items-center gap-1.5 font-tertiary uppercase tracking-[2px] text-[8px] text-white/50 leading-none mb-1 [&>svg]:text-accent [&>svg]:text-[9px]">
        {icon}
        <span>{label}</span>
      </div>
      <div className="
        h-[22px] flex items-center overflow-visible
        [&_input]:bg-transparent
        [&_input]:text-[12px] [&_input]:text-white [&_input]:font-medium
        [&_input]:placeholder:text-white/40
        [&_input]:font-tertiary
        [&_input]:w-full [&_input]:h-full
        [&_input]:px-0
        [&_input]:outline-none [&_input]:border-0 [&_input]:ring-0
        [&_.react-datepicker-wrapper]:bg-transparent
        [&_.react-datepicker-wrapper]:px-0
        [&_.react-datepicker-wrapper]:w-full
        [&_.dropdown-trigger]:px-0
        [&_.dropdown-trigger]:text-[12px]
        [&_.dropdown-trigger]:text-white
        [&_.dropdown-trigger]:w-full
        [&_.dropdown-trigger]:h-full
        [&_.dropdown-trigger]:min-h-0
      ">
        {children}
      </div>
    </div>
  );
}
