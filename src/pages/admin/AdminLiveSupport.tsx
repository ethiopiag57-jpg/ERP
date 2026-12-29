/**
 * AdminLiveSupport — Staff-side live chat console.
 * Features:
 * - Unread session rows highlighted with gold left-border + warm background
 * - New incoming messages animate in with a slide+glow effect
 * - Unread message bubbles have a subtle gold ring + "NEW" badge
 * - Pulsing dot on the header icon when there are unread messages
 * - Fully responsive: tabs on mobile, two-panel on desktop
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import {
  FaComments, FaUserTie, FaRobot, FaPaperPlane,
  FaCircle, FaTimes, FaSearch, FaInbox,
  FaCheckDouble, FaUsers, FaBell,
} from 'react-icons/fa';
import { useChat } from '../../context/ChatContext';
import { useBooking } from '../../context/BookingContext';
import type { ChatMessage } from '../../context/ChatContext';
import { ChatNotificationBar } from '../../components';

/* ─── tiny helpers ──────────────────────────────────────────────────────────── */
function nowStr() {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

/* is this message "new" — sent within the last 8 seconds and unread? */
function isNew(m: ChatMessage) {
  return !m.read && m.from !== 'staff';
}

export default function AdminLiveSupport() {
  const { sessions, sendAsStaff, markRead, closeSession, setTyping, totalUnread } = useChat();
  const { currentAdmin } = useBooking();
  const staffName = currentAdmin?.name ?? 'Staff';

  const [activeId,  setActiveId]  = useState<string | null>(null);
  const [input,     setInput]     = useState('');
  const [search,    setSearch]    = useState('');
  const [showList,  setShowList]  = useState(true);
  /* track ids of messages that just arrived so we can animate them */
  const [newMsgIds, setNewMsgIds] = useState<Set<string>>(new Set());

  const bottomRef   = useRef<HTMLDivElement>(null);
  const inputRef    = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevLengths = useRef<Record<string, number>>({});

  const active   = sessions.find(s => s.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  /* detect newly arrived messages across ALL sessions */
  useEffect(() => {
    const ids: string[] = [];
    sessions.forEach(s => {
      const prev = prevLengths.current[s.id] ?? 0;
      if (s.messages.length > prev) {
        s.messages.slice(prev).forEach(m => {
          if (m.from !== 'staff') ids.push(m.id);
        });
      }
      prevLengths.current[s.id] = s.messages.length;
    });
    if (ids.length > 0) {
      setNewMsgIds(prev => {
        const next = new Set(prev);
        ids.forEach(id => next.add(id));
        return next;
      });
      /* clear glow after 4 s */
      const t = setTimeout(() => {
        setNewMsgIds(prev => {
          const next = new Set(prev);
          ids.forEach(id => next.delete(id));
          return next;
        });
      }, 4000);
      return () => clearTimeout(t);
    }
  }, [sessions]);

  /* auto-scroll */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  /* mark read + focus on open */
  useEffect(() => {
    if (activeId) { markRead(activeId); inputRef.current?.focus(); }
  }, [activeId, markRead]);

  /* select first session on load */
  useEffect(() => {
    if (!activeId && sessions.length > 0) {
      const first = sessions.find(s => s.isOpen) ?? sessions[0];
      setActiveId(first.id);
    }
  }, [sessions, activeId]);

  const filtered = sessions.filter(s =>
    s.guestName.toLowerCase().includes(search.toLowerCase()) ||
    s.lastMessage.toLowerCase().includes(search.toLowerCase())
  );

  const sendReply = useCallback(() => {
    if (!input.trim() || !activeId) return;
    sendAsStaff(activeId, input.trim(), staffName);
    setTyping(activeId, null);
    setInput('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [input, activeId, sendAsStaff, staffName, setTyping]);

  const handleTyping = (val: string) => {
    setInput(val);
    if (!activeId) return;
    setTyping(activeId, 'staff');
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(activeId!, null), 2000);
  };

  const openSession = (id: string) => {
    setActiveId(id);
    markRead(id);
    setShowList(false);
  };

  const openCount   = sessions.filter(s => s.isOpen).length;
  const closedCount = sessions.filter(s => !s.isOpen).length;

  return (
    <div className="flex flex-col h-full -m-6 lg:-m-8">

      {/* ── Page header ── */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <FaComments className="text-accent text-lg" />
            {totalUnread > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white
                text-[8px] font-bold flex items-center justify-center animate-bounce shadow-md">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
          </div>
          <div>
            <h1 className="font-primary text-2xl text-primary leading-tight">Live Support</h1>
            <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400">
              Guest Chat Console
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-5">
          <StatBadge icon={<FaUsers />}      label="Open"   value={openCount}   color="text-green-500" />
          <StatBadge icon={<FaBell />}       label="Unread" value={totalUnread} color="text-red-500"   pulse={totalUnread > 0} />
          <StatBadge icon={<FaCheckDouble />} label="Closed" value={closedCount} color="text-gray-400" />
        </div>
      </div>

      {/* ── Mobile tabs ── */}
      <div className="sm:hidden flex border-b border-gray-100 bg-white shrink-0">
        <button onClick={() => setShowList(true)}
          className={`flex-1 py-3 text-xs font-tertiary uppercase tracking-[2px] flex items-center justify-center gap-2
            ${showList ? 'border-b-2 border-accent text-accent' : 'text-gray-400'}`}>
          <FaUsers /> Guests
          {totalUnread > 0 && (
            <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-bold animate-bounce">
              {totalUnread > 9 ? '9+' : totalUnread}
            </span>
          )}
        </button>
        <button onClick={() => setShowList(false)}
          className={`flex-1 py-3 text-xs font-tertiary uppercase tracking-[2px] flex items-center justify-center gap-2
            ${!showList ? 'border-b-2 border-accent text-accent' : 'text-gray-400'}`}>
          <FaComments /> Chat
          {active && <span className="text-[9px] text-gray-400 normal-case">· {active.guestName}</span>}
        </button>
      </div>

      {/* ── Two-panel layout ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* ════ LEFT: Sessions list ════ */}
        <aside className={`
          w-full sm:w-72 xl:w-80 bg-white border-r border-gray-100
          flex flex-col shrink-0 overflow-hidden
          ${showList ? 'flex' : 'hidden'} sm:flex
        `}>
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search guests…"
                className="w-full pl-8 pr-3 py-2 bg-gray-50 rounded-lg text-xs text-gray-700
                  placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto admin-scroll divide-y divide-gray-50">
            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                <FaInbox className="text-3xl text-gray-200 mb-3" />
                <p className="text-xs text-gray-300 font-tertiary uppercase tracking-[2px]">No conversations yet</p>
              </div>
            )}
            {filtered.map(s => (
              <SessionRow
                key={s.id}
                session={s}
                isActive={s.id === activeId}
                hasNew={newMsgIds.size > 0 && s.messages.some(m => newMsgIds.has(m.id))}
                onClick={() => openSession(s.id)}
              />
            ))}
          </div>
        </aside>

        {/* ════ RIGHT: Conversation ════ */}
        <main className={`
          flex-1 flex flex-col min-w-0 overflow-hidden bg-[#f7f5f2]
          ${!showList ? 'flex' : 'hidden'} sm:flex
        `}>
          {!active ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mb-4 animate-pulse-glow">
                <FaComments className="text-3xl text-accent/40" />
              </div>
              <p className="font-primary text-xl text-gray-300 mb-2">No chat selected</p>
              <p className="text-xs text-gray-300 font-tertiary uppercase tracking-[2px]">
                Pick a guest session from the left panel
              </p>
            </div>
          ) : (
            <>
              {/* conversation header */}
              <div className="bg-white border-b border-gray-100 px-5 py-3.5 flex items-center gap-3 shrink-0">
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-white font-bold text-sm shadow-sm">
                    {active.guestName.charAt(0).toUpperCase()}
                  </div>
                  {active.isOpen && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-400 border-2 border-white animate-pulse" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-primary text-sm text-primary truncate">{active.guestName}</p>
                  <div className="flex items-center gap-2">
                    <FaCircle className={`text-[6px] ${active.isOpen ? 'text-green-400' : 'text-gray-300'}`} />
                    <span className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400">
                      {active.isOpen ? 'Active session' : 'Closed'} · {active.startedAt}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-300 hidden md:block">
                    {active.messages.length} msg{active.messages.length !== 1 ? 's' : ''}
                  </span>
                  {active.isOpen && (
                    <button onClick={() => closeSession(active.id)} title="Close session"
                      className="flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[2px]
                        px-3 py-1.5 border border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-400
                        transition-colors rounded-lg">
                      <FaTimes className="text-[8px]" /> Close
                    </button>
                  )}
                </div>
              </div>

              {/* messages */}
              <div className="flex-1 overflow-y-auto admin-scroll p-4 space-y-3">
                {messages.map((m, idx) => {
                  const glowing  = newMsgIds.has(m.id);
                  const unreadMsg = isNew(m) && !glowing;  // already arrived, still unread
                  const isLatest  = idx === messages.length - 1;

                  return (
                    <div
                      key={m.id}
                      className={`flex gap-2 transition-all duration-500
                        ${m.from === 'guest' ? 'justify-start' : 'justify-end'}
                        ${glowing ? 'animate-reveal-up' : ''}`}
                    >
                      {/* left avatar — guest or bot */}
                      {m.from !== 'staff' && (
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm transition-all
                          ${glowing ? 'ring-2 ring-accent ring-offset-1' : ''}
                          ${m.from === 'guest' ? 'bg-gray-200' : 'bg-accent'}`}>
                          {m.from === 'guest'
                            ? <span className="text-gray-600 font-bold text-xs">{m.senderName.charAt(0)}</span>
                            : <FaRobot className="text-white text-[9px]" />}
                        </div>
                      )}

                      <div className="max-w-[72%] flex flex-col gap-0.5">
                        {/* sender label + NEW badge */}
                        <div className={`flex items-center gap-1.5 ${m.from === 'staff' ? 'justify-end' : ''}`}>
                          <span className={`text-[9px] font-tertiary uppercase tracking-[1px]
                            ${m.from === 'staff' ? 'text-accent font-bold mr-1' : 'ml-1 text-gray-400'}`}>
                            {m.from === 'staff' ? `✦ ${m.senderName}` : m.from === 'bot' ? 'Concierge Bot' : m.senderName}
                          </span>
                          {(glowing || (unreadMsg && isLatest)) && m.from !== 'staff' && (
                            <span className="text-[8px] font-bold uppercase tracking-widest
                              px-1.5 py-0.5 rounded-full bg-red-500 text-white shadow-sm animate-scale-pop">
                              NEW
                            </span>
                          )}
                        </div>

                        {/* bubble */}
                        <div className={`
                          px-4 py-2.5 text-[11px] leading-relaxed shadow-sm transition-all duration-300
                          ${m.from === 'guest'
                            ? `bg-white text-gray-800 rounded-t-2xl rounded-br-2xl rounded-bl-sm
                               ${glowing ? 'ring-2 ring-accent/50 shadow-[0_0_18px_rgba(163,125,76,0.25)]' : ''}`
                            : m.from === 'staff'
                              ? 'bg-primary text-white rounded-t-2xl rounded-bl-2xl rounded-br-sm'
                              : `bg-accent/90 text-white rounded-t-2xl rounded-br-2xl rounded-bl-sm
                                 ${glowing ? 'shadow-[0_0_18px_rgba(163,125,76,0.4)]' : ''}`}
                        `}>
                          {m.text}
                          <div className="text-[9px] mt-1 opacity-50 text-right">{m.time}</div>
                        </div>
                      </div>

                      {/* right avatar — staff */}
                      {m.from === 'staff' && (
                        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 mt-1 shadow-sm">
                          <FaUserTie className="text-white text-[9px]" />
                        </div>
                      )}
                    </div>
                  );
                })}

                <TypingDots sessionId={active.id} />
                <div ref={bottomRef} />
              </div>

              {/* canned replies */}
              <div className="px-4 py-2 bg-white border-t border-gray-100 flex gap-1.5 overflow-x-auto scrollbar-none shrink-0">
                {CANNED.map(c => (
                  <button key={c} onClick={() => setInput(c)}
                    className="whitespace-nowrap text-[9px] font-tertiary uppercase tracking-[1px]
                      px-2.5 py-1.5 rounded-full border border-accent/30 text-accent
                      hover:bg-accent hover:text-white transition-colors shrink-0">
                    {c}
                  </button>
                ))}
              </div>

              {/* reply input */}
              <div className={`flex items-center gap-2 border-t border-gray-100 bg-white px-4 py-3 shrink-0
                ${!active.isOpen ? 'opacity-50 pointer-events-none' : ''}`}>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={e => handleTyping(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                  placeholder={active.isOpen ? `Reply to ${active.guestName}…` : 'Session closed'}
                  className="flex-1 text-xs bg-gray-100 rounded-full px-4 py-2.5 focus:outline-none
                    focus:ring-2 focus:ring-accent/30 text-gray-700 placeholder:text-gray-400 transition-all"
                />
                <button onClick={sendReply} disabled={!input.trim()} aria-label="Send reply"
                  className="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center
                    hover:bg-accent-hover disabled:opacity-30 disabled:cursor-not-allowed
                    transition-all hover:scale-105 active:scale-95 shrink-0 shadow-md">
                  <FaPaperPlane className="text-xs" />
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

/* ── Canned responses ── */
const CANNED = [
  "Thank you for reaching out!",
  "One moment please…",
  "I'll check that for you.",
  "Your room is being prepared.",
  "I've noted your request.",
  "Is there anything else I can help with?",
];

/* ── TypingDots — isolated so it can call useChat safely ── */
function TypingDots({ sessionId }: { sessionId: string }) {
  const { typing } = useChat();
  const who = typing[sessionId];
  if (!who || who === 'staff') return null;
  return (
    <div className="flex justify-start gap-2">
      <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center shrink-0 shadow-sm">
        <FaRobot className="text-white text-[9px]" />
      </div>
      <div className="bg-white shadow-sm px-4 py-3 rounded-2xl flex items-center gap-1">
        {[0, 1, 2].map(d => (
          <span key={d} className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce"
            style={{ animationDelay: `${d * 150}ms` }} />
        ))}
      </div>
    </div>
  );
}

/* ── SessionRow ── */
interface Session {
  id: string; guestName: string; lastMessage: string;
  unreadCount: number; isOpen: boolean; startedAt: string;
  messages: { time: string; id: string }[];
}

function SessionRow({ session, isActive, hasNew, onClick }: {
  session: Session; isActive: boolean; hasNew: boolean; onClick: () => void;
}) {
  const lastTime = session.messages.length > 0
    ? session.messages[session.messages.length - 1].time
    : session.startedAt;

  const hasUnread = session.unreadCount > 0;

  return (
    <button onClick={onClick}
      className={`w-full text-left px-4 py-3.5 transition-all flex items-start gap-3 group relative
        ${isActive
          ? 'bg-accent/8 border-l-[3px] border-accent'
          : hasNew
            ? 'bg-amber-50/80 border-l-[3px] border-amber-400 animate-gold-pulse'
            : hasUnread
              ? 'bg-orange-50/50 border-l-[3px] border-orange-300 hover:bg-orange-50'
              : 'hover:bg-gray-50 border-l-[3px] border-transparent'}`}>

      {/* avatar */}
      <div className="relative shrink-0">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shadow-sm transition-all
          ${isActive   ? 'bg-accent text-white' :
            hasNew     ? 'bg-amber-400 text-white ring-2 ring-amber-300 ring-offset-1' :
            hasUnread  ? 'bg-orange-400 text-white' :
                         'bg-gray-100 text-gray-500 group-hover:bg-accent/20 group-hover:text-accent'}`}>
          {session.guestName.charAt(0).toUpperCase()}
        </div>
        {session.isOpen && (
          <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white
            ${hasNew ? 'bg-amber-400 animate-ping' : 'bg-green-400'}`} />
        )}
      </div>

      {/* text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className={`text-xs truncate font-semibold
            ${isActive ? 'text-accent' : hasNew ? 'text-amber-700' : hasUnread ? 'text-orange-700' : 'text-gray-700'}`}>
            {session.guestName}
          </span>
          <span className="text-[9px] text-gray-300 shrink-0 font-tertiary">{lastTime}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className={`text-[10px] truncate leading-tight
            ${hasNew ? 'text-amber-600 font-medium' : hasUnread ? 'text-orange-600' : 'text-gray-400'}`}>
            {session.lastMessage || 'No messages yet'}
          </p>
          {session.unreadCount > 0 && (
            <span className={`shrink-0 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[9px]
              flex items-center justify-center font-bold shadow-sm
              ${hasNew ? 'bg-amber-500 animate-bounce' : 'bg-red-500'}`}>
              {session.unreadCount > 9 ? '9+' : session.unreadCount}
            </span>
          )}
        </div>
        {!session.isOpen && (
          <span className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-300 mt-0.5 inline-block">Closed</span>
        )}
      </div>
    </button>
  );
}

/* ── Stat badge ── */
function StatBadge({ icon, label, value, color, pulse }: {
  icon: React.ReactNode; label: string; value: number; color: string; pulse?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`${color} text-sm ${pulse ? 'animate-pulse' : ''}`}>{icon}</span>
      <div>
        <p className={`font-primary text-lg leading-none ${color}`}>{value}</p>
        <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-300">{label}</p>
      </div>
    </div>
  );
}
