import { AdultsDropdown, CheckIn, CheckOut, KidsDropdown } from './index';
import { useRoomContext } from '../context/RoomContext';
import { useNavigate } from 'react-router-dom';
import { BsCalendar2Check, BsCalendar2X, BsPeopleFill, BsEmojiSmile } from 'react-icons/bs';

/**
 * Booking form — dark glass panel (desktop) / white card (mobile).
 * On submit: filters available rooms in context then navigates to /rooms.
 */
export default function BookForm() {
  const { handleCheck } = useRoomContext();
  const navigate = useNavigate();

  const onSubmit = (e: React.FormEvent) => {
    handleCheck(e);       // filters rooms in context
    navigate('/rooms');   // always redirect — rooms page reads from context
  };

  return (
    <form onSubmit={onSubmit} className="w-full bookform-dark">
      <div className="
        bg-white
        lg:bg-[#0f0c09]/95 lg:backdrop-blur-xl
        border border-[#ede8e0] lg:border-accent/25
        rounded-2xl overflow-visible
        shadow-xl lg:shadow-2xl
      ">

        {/* ── Desktop row ─────────────────────────────────────────── */}
        <div className="hidden lg:flex items-stretch divide-x divide-white/[0.07]">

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

          {/* CTA */}
          <button
            type="submit"
            className="
              flex-none self-stretch
              bg-accent hover:bg-accent-hover active:scale-[0.97]
              text-white font-tertiary uppercase tracking-[3px] text-[11px]
              transition-all duration-300 rounded-r-2xl
              px-8 flex items-center justify-center
              min-w-[130px]
            "
          >
            Check Now
          </button>

        </div>

        {/* ── Mobile rows ─────────────────────────────────────────── */}
        <div className="lg:hidden">

          {/* Row 1 — dates */}
          <div className="grid grid-cols-2 divide-x divide-gray-100 border-b border-gray-100">
            <MobileCell label="Check In"><CheckIn /></MobileCell>
            <MobileCell label="Check Out"><CheckOut /></MobileCell>
          </div>

          {/* Row 2 — guests + CTA */}
          <div className="grid grid-cols-3 divide-x divide-gray-100 items-stretch">
            <MobileCell label="Adults"><AdultsDropdown /></MobileCell>
            <MobileCell label="Children"><KidsDropdown /></MobileCell>
            <button
              type="submit"
              className="
                min-h-[54px] rounded-br-2xl
                bg-accent hover:bg-accent-hover active:scale-[0.97]
                text-white font-tertiary uppercase tracking-[2px] text-[11px] font-semibold
                transition-all duration-300
                flex items-center justify-center
              "
            >
              Check Now
            </button>
          </div>

        </div>
      </div>
    </form>
  );
}

/* ── Desktop field ── label (16px) + input (40px) ── */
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
      {/* Label */}
      <div className="
        flex items-center gap-1.5
        font-tertiary uppercase tracking-[3px] text-[8px] text-white/30
        [&>svg]:text-accent [&>svg]:text-[9px]
      ">
        {icon}
        <span>{label}</span>
      </div>
      {/* Input area */}
      <div className="
        h-8 flex items-center overflow-visible
        [&_input]:bg-transparent
        [&_input]:text-[13px] [&_input]:text-white/80
        [&_input]:placeholder:text-white/30
        [&_input]:font-tertiary
        [&_input]:w-full [&_input]:min-w-[110px] [&_input]:h-full
        [&_input]:px-0
        [&_input]:outline-none [&_input]:border-0 [&_input]:ring-0
        [&_.react-datepicker-wrapper]:bg-transparent
        [&_.react-datepicker-wrapper]:px-0
        [&_.react-datepicker-wrapper]:min-w-[110px]
        [&_.dropdown-trigger]:px-0
        [&_.dropdown-trigger]:h-full
        [&_.dropdown-trigger]:w-full
        [&_.dropdown-trigger]:min-h-0
      ">
        {children}
      </div>
    </div>
  );
}

/* ── Mobile cell ── labeled stacked layout ── */
function MobileCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-center px-3 py-2 min-h-[54px]">
      <span className="font-tertiary uppercase tracking-[2px] text-[8px] text-gray-400 leading-none mb-1">
        {label}
      </span>
      <div className="
        h-[26px] flex items-center
        [&_input]:bg-transparent
        [&_input]:text-[12px] [&_input]:text-gray-800 [&_input]:font-medium
        [&_input]:placeholder:text-gray-400
        [&_input]:font-tertiary
        [&_input]:w-full [&_input]:h-full
        [&_input]:px-0
        [&_input]:outline-none [&_input]:border-0 [&_input]:ring-0
        [&_.react-datepicker-wrapper]:px-0 [&_.react-datepicker-wrapper]:w-full
        [&_.dropdown-trigger]:px-0
        [&_.dropdown-trigger]:text-[12px]
        [&_.dropdown-trigger]:w-full
        [&_.dropdown-trigger]:h-full
        [&_.dropdown-trigger]:min-h-0
      ">
        {children}
      </div>
    </div>
  );
}
