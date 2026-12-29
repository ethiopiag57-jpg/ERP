/**
 * LiveChat — guest-facing floating chat widget.
 *
 * Design rules:
 *  - NO popup / NO bubble auto-shown — user opens chat themselves
 *  - When a staff/bot reply arrives while chat is CLOSED:
 *      → a quiet slim notification strip slides in at the bottom (not a popup)
 *      → the chat button shows a red unread badge
 *  - When chat is OPEN: reply slides in naturally in the message list
 *  - "NEW" badge on new bubbles, no modal, no overlay
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { FaComments, FaTimes, FaPaperPlane, FaRobot, FaUserTie, FaChevronDown, FaPhone, FaEnvelope } from 'react-icons/fa';
import { useChat } from '../context/ChatContext';
import { useBooking } from '../context/BookingContext';
import type { ChatMessage } from '../context/ChatContext';
import { useWebNotifications } from '../hooks/useWebNotifications';

const QUICK = ['Book a room', 'Room prices', 'Check-in time', 'Restaurant hours', 'Spa treatments', 'Airport transfer'];

export default function LiveChat() {
  const { sessions, mySessionId, sendAsGuest, markRead, typing } = useChat();
  const { currentGuest } = useBooking();
  const { permission, requestPermission, notify } = useWebNotifications();

  const [open,        setOpen]        = useState(false);
  const [input,       setInput]       = useState('');
  const [activeTab,   setActiveTab]   = useState<'chat' | 'contact'>('chat');
  const [newMsgIds,   setNewMsgIds]   = useState<Set<string>>(new Set());
  /* quiet notification strip: holds the latest staff/bot message text */
  const [notifText,   setNotifText]   = useState('');
  const [notifVisible,setNotifVisible]= useState(false);
  const notifTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prevLen   = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  const session   = sessions.find(s => s.id === mySessionId);
  const messages  = session?.messages ?? [];
  const unread    = session?.unreadCount ?? 0;
  const isTyping  = typing[mySessionId];
  const guestName = currentGuest?.name ?? 'Guest';

  /* ── detect new staff/bot replies ──────────────────────────────────────── */
  useEffect(() => {
    if (messages.length <= prevLen.current) {
      prevLen.current = messages.length;
      return;
    }
    const arrived = messages
      .slice(prevLen.current)
      .filter((m: ChatMessage) => m.from !== 'guest');
    prevLen.current = messages.length;
    if (arrived.length === 0) return;

    // Mark as glowing for 4s
    const ids = arrived.map((m: ChatMessage) => m.id);
    setNewMsgIds(prev => {
      const next = new Set(prev);
      ids.forEach(id => next.add(id));
      return next;
    });
    const t = setTimeout(() => {
      setNewMsgIds(prev => {
        const next = new Set(prev);
        ids.forEach(id => next.delete(id));
        return next;
      });
    }, 4000);

    // Show quiet notification strip only when chat panel is closed
    if (!open) {
      const last = arrived[arrived.length - 1];
      setNotifText(last.text.slice(0, 80) + (last.text.length > 80 ? '…' : ''));
      setNotifVisible(true);
      if (notifTimer.current) clearTimeout(notifTimer.current);
      notifTimer.current = setTimeout(() => setNotifVisible(false), 6000);

      // Fire browser web notification if tab is not focused
      notify({
        title: 'Bloom Addis Hotel — New Reply',
        body:  last.text.slice(0, 100),
        icon:  '/favicon.ico',
        tag:   'guest-chat-reply',
        url:   window.location.href,
      });
    }

    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  /* auto-scroll */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  /* mark read + focus on open */
  useEffect(() => {
    if (open) {
      markRead(mySessionId);
      setNotifVisible(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open, markRead, mySessionId]);

  const handleOpen = useCallback(() => {
    setOpen(true);
    setNotifVisible(false);
    markRead(mySessionId);
    // Ask for permission when guest opens chat
    if (permission === 'default') requestPermission();
  }, [markRead, mySessionId, permission, requestPermission]);

  const send = useCallback((text: string) => {
    if (!text.trim()) return;
    // Request notification permission on first interaction (best practice)
    if (permission === 'default') requestPermission();
    sendAsGuest(text.trim(), guestName);
    setInput('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [sendAsGuest, guestName, permission, requestPermission]);

  return (
    <>
      {/* ── Quiet notification strip (no popup — slides in from bottom) ── */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className={`
          fixed z-40 transition-all duration-400 ease-out
          /* Mobile: full width just above the chat button */
          bottom-[72px] left-3 right-3
          /* Desktop: slim strip next to chat button */
          sm:left-auto sm:right-[74px] sm:bottom-6 sm:w-72
          ${notifVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-4 opacity-0 pointer-events-none'}
        `}
      >
        <div
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={e => e.key === 'Enter' && handleOpen()}
          className="w-full flex items-center gap-3 bg-primary text-white
            px-4 py-3 rounded-2xl shadow-xl hover:shadow-2xl transition-shadow text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0">
            <FaRobot className="text-white text-xs" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-white/50 mb-0.5">
              Concierge · Just now
            </p>
            <p className="text-xs text-white leading-tight truncate">{notifText}</p>
          </div>
          <FaChevronDown className="text-white/40 text-xs shrink-0 rotate-180" />
          <button
            onClick={e => { e.stopPropagation(); setNotifVisible(false); }}
            className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
            aria-label="Dismiss"
          >
            <FaTimes className="text-[8px]" />
          </button>
        </div>
      </div>

      {/* ── Launcher button ── */}
      <button
        onClick={open ? () => setOpen(false) : handleOpen}
        aria-label={open ? 'Close chat' : 'Open live chat'}
        className="fixed bottom-3.5 right-3 sm:bottom-6 sm:right-6 z-50
          w-11 h-11 sm:w-[50px] sm:h-[50px]
          flex items-center justify-center bg-accent text-white rounded-full
          shadow-2xl hover:bg-accent-hover transition-all duration-200
          hover:scale-105 active:scale-95"
      >
        {open ? <FaTimes className="text-base sm:text-lg" /> : <FaComments className="text-lg sm:text-xl" />}

        {/* Unread badge — shown only when closed */}
        {!open && unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1
            bg-red-500 text-white text-[9px] font-bold rounded-full
            flex items-center justify-center shadow-md">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* ── Chat window ── */}
      {open && (
        <div className="
          fixed z-40 bg-white flex flex-col overflow-hidden shadow-2xl animate-scale-in
          inset-x-3 top-[74px] bottom-[68px]
          sm:inset-auto sm:bottom-[80px] sm:right-6 sm:w-[360px] sm:h-[540px] sm:rounded-2xl
        ">
          {/* Header */}
          <div className="bg-primary shrink-0 sm:rounded-t-2xl">
            {/* Top bar */}
            <div className="px-5 py-3.5 flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
                  <FaRobot className="text-white text-base" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400
                  rounded-full border-2 border-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-primary text-sm leading-tight">Bloom Addis Concierge</p>
                <p className="text-white/50 font-tertiary uppercase tracking-[2px] text-[9px] mt-0.5">
                  Online · Reply within minutes
                </p>
              </div>
              <button onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20
                  flex items-center justify-center text-white/70 hover:text-white
                  transition-colors shrink-0"
                aria-label="Close chat">
                <FaTimes className="text-xs" />
              </button>
            </div>

            {/* Contact strip — always visible below the title */}
            <div className="px-5 pb-3 flex items-center gap-4 border-t border-white/10 pt-2.5">
              <a href="tel:+251115517777"
                className="flex items-center gap-1.5 text-white/80 hover:text-white transition-colors group">
                <div className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-accent/60 flex items-center justify-center transition-colors shrink-0">
                  <FaPhone className="text-[9px]" />
                </div>
                <span className="text-[10px] font-tertiary tracking-[.5px]">+251 11 551 7777</span>
              </a>
              <a href="mailto:info@addisbloomhotel.com"
                className="flex items-center gap-1.5 text-white/80 hover:text-white transition-colors group min-w-0">
                <div className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-accent/60 flex items-center justify-center transition-colors shrink-0">
                  <FaEnvelope className="text-[9px]" />
                </div>
                <span className="text-[10px] font-tertiary tracking-[.5px] truncate">info@addisbloomhotel.com</span>
              </a>
            </div>

            {/* Tab switcher */}
            <div className="flex border-t border-white/10">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-2 text-[10px] font-tertiary uppercase tracking-[2px] transition-colors
                  ${activeTab === 'chat' ? 'text-white border-b-2 border-accent' : 'text-white/40 hover:text-white/70'}`}>
                💬 Live Chat
              </button>
              <button
                onClick={() => setActiveTab('contact')}
                className={`flex-1 py-2 text-[10px] font-tertiary uppercase tracking-[2px] transition-colors
                  ${activeTab === 'contact' ? 'text-white border-b-2 border-accent' : 'text-white/40 hover:text-white/70'}`}>
                📞 Contact Us
              </button>
            </div>
          </div>

          {/* Notification permission prompt — shown once at top of chat */}
          {permission === 'default' && activeTab === 'chat' && (
            <div className="mx-3 mt-3 mb-0 flex items-center gap-2.5 bg-blue-50 border border-blue-100
              rounded-xl px-3 py-2.5 shrink-0">
              <span className="text-base shrink-0">🔔</span>
              <p className="flex-1 text-[10px] text-blue-700 leading-snug">
                Enable notifications so you see our reply even when this tab is in the background.
              </p>
              <button
                onClick={() => requestPermission()}
                className="shrink-0 text-[9px] font-bold uppercase tracking-[2px] px-2.5 py-1.5
                  bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap">
                Allow
              </button>
            </div>
          )}

          {/* ── Contact tab ── */}
          {activeTab === 'contact' && (
            <div className="flex-1 overflow-y-auto p-5 space-y-4"
              style={{ background: 'linear-gradient(180deg,#f9f7f4 0%,#f4f2ef 100%)' }}>

              <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400 text-center mb-2">
                Or reach us directly
              </p>

              {/* Phone */}
              <a href="tel:+251115517777"
                className="flex items-center gap-4 bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all group border border-gray-100">
                <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent transition-colors">
                  <FaPhone className="text-accent text-base group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-0.5">Call us</p>
                  <p className="text-sm font-semibold text-gray-900">+251 11 551 7777</p>
                  <p className="text-[10px] text-gray-400">Available 24 hours</p>
                </div>
                <span className="text-accent text-xs font-tertiary uppercase tracking-[1px] shrink-0">Call →</span>
              </a>

              {/* Email */}
              <a href="mailto:info@addisbloomhotel.com"
                className="flex items-center gap-4 bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all group border border-gray-100">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 group-hover:bg-blue-500 transition-colors">
                  <FaEnvelope className="text-blue-500 text-base group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-0.5">Email us</p>
                  <p className="text-sm font-semibold text-gray-900 truncate">info@addisbloomhotel.com</p>
                  <p className="text-[10px] text-gray-400">Reply within 2 hours</p>
                </div>
                <span className="text-blue-500 text-xs font-tertiary uppercase tracking-[1px] shrink-0">Email →</span>
              </a>

              {/* Live Chat CTA */}
              <button
                onClick={() => setActiveTab('chat')}
                className="w-full flex items-center gap-4 bg-primary rounded-2xl p-4 shadow-sm hover:shadow-md transition-all group border border-primary/20">
                <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <FaComments className="text-white text-base" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-white/50 mb-0.5">Chat with us</p>
                  <p className="text-sm font-semibold text-white">Live chat available</p>
                  <p className="text-[10px] text-white/50">We reply within minutes</p>
                </div>
                <span className="text-accent text-xs font-tertiary uppercase tracking-[1px] shrink-0">Chat →</span>
              </button>

              {/* Hours */}
              <div className="bg-white rounded-2xl p-4 border border-gray-100 text-center">
                <p className="text-[9px] font-tertiary uppercase tracking-[3px] text-gray-400 mb-3">Front Desk Hours</p>
                <div className="space-y-1.5">
                  {[
                    { day: 'Mon – Fri', hours: '24 hours' },
                    { day: 'Sat – Sun', hours: '24 hours' },
                    { day: 'Holidays', hours: '24 hours' },
                  ].map(r => (
                    <div key={r.day} className="flex justify-between text-xs">
                      <span className="text-gray-500">{r.day}</span>
                      <span className="font-semibold text-gray-800">{r.hours}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Chat tab — messages ── */}
          {activeTab === 'chat' && (<>
          <div className="flex-1 overflow-y-auto p-4 space-y-3"
            style={{ background: 'linear-gradient(180deg,#f9f7f4 0%,#f4f2ef 100%)' }}>

            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center py-8">
                <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mb-3">
                  <FaComments className="text-2xl text-accent/40" />
                </div>
                <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
                  Start a conversation
                </p>
                <p className="text-[10px] text-gray-300 mt-1">We reply within minutes</p>
              </div>
            )}

            {messages.map(m => {
              const glowing = newMsgIds.has(m.id);
              return (
                <div key={m.id}
                  className={`flex gap-2 transition-all duration-500
                    ${m.from === 'guest' ? 'justify-end' : 'justify-start'}
                    ${glowing ? 'animate-reveal-up' : ''}`}>

                  {m.from !== 'guest' && (
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center
                      shrink-0 mt-1 shadow-sm transition-all
                      ${glowing ? 'ring-2 ring-accent ring-offset-1' : ''}
                      ${m.isStaffReply ? 'bg-primary' : 'bg-accent'}`}>
                      {m.isStaffReply
                        ? <FaUserTie className="text-white text-[9px]" />
                        : <FaRobot   className="text-white text-[9px]" />}
                    </div>
                  )}

                  <div className="max-w-[72%] flex flex-col gap-0.5">
                    {m.from !== 'guest' && (
                      <div className="flex items-center gap-1.5 ml-1">
                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px]
                          ${m.isStaffReply ? 'text-primary font-bold' : 'text-gray-400'}`}>
                          {m.isStaffReply ? `✦ ${m.senderName}` : 'Concierge Bot'}
                        </span>
                        {glowing && (
                          <span className="text-[8px] font-bold uppercase tracking-widest
                            px-1.5 py-0.5 rounded-full bg-accent text-white
                            shadow-sm animate-scale-pop">
                            NEW
                          </span>
                        )}
                      </div>
                    )}
                    <div className={`px-3.5 py-2.5 text-[11px] leading-relaxed shadow-sm
                      transition-all duration-300
                      ${m.from === 'guest'
                        ? 'bg-accent text-white rounded-t-2xl rounded-bl-2xl rounded-br-sm'
                        : m.isStaffReply
                          ? `bg-primary text-white rounded-t-2xl rounded-br-2xl rounded-bl-sm
                             ${glowing ? 'shadow-[0_0_16px_rgba(10,10,10,0.25)]' : ''}`
                          : `bg-white text-gray-700 rounded-t-2xl rounded-br-2xl rounded-bl-sm
                             ${glowing ? 'ring-2 ring-accent/30 shadow-[0_0_16px_rgba(163,125,76,0.2)]' : ''}`}`}>
                      {m.text}
                      <div className="text-[9px] mt-1 text-right opacity-50">{m.time}</div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {isTyping && isTyping !== 'guest' && (
              <div className="flex justify-start gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0
                  ${isTyping === 'staff' ? 'bg-primary' : 'bg-accent'}`}>
                  {isTyping === 'staff'
                    ? <FaUserTie className="text-white text-[9px]" />
                    : <FaRobot   className="text-white text-[9px]" />}
                </div>
                <div className="bg-white shadow-sm px-4 py-3 rounded-2xl flex items-center gap-1">
                  {[0, 1, 2].map(d => (
                    <span key={d} className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce"
                      style={{ animationDelay: `${d * 150}ms` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick reply chips */}
          <div className="px-3 py-2 bg-white border-t border-gray-100
            flex gap-1.5 overflow-x-auto shrink-0 scrollbar-none">
            {QUICK.map(q => (
              <button key={q} onClick={() => send(q)}
                className="whitespace-nowrap text-[9px] font-tertiary uppercase tracking-[1px]
                  px-2.5 py-1.5 rounded-full border border-accent/30 text-accent
                  hover:bg-accent hover:text-white transition-colors shrink-0">
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="flex items-center gap-2 border-t border-gray-100 bg-white
            px-3 py-2.5 shrink-0 sm:rounded-b-2xl">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); }
              }}
              placeholder="Type a message…"
              className="flex-1 text-xs bg-gray-100 rounded-full px-4 py-2.5
                focus:outline-none focus:ring-2 focus:ring-accent/30
                text-gray-700 placeholder:text-gray-400 transition-all"
            />
            <button
              onClick={() => send(input)}
              disabled={!input.trim()}
              aria-label="Send"
              className="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center
                hover:bg-accent-hover disabled:opacity-30 disabled:cursor-not-allowed
                transition-all hover:scale-105 active:scale-95 shrink-0 shadow-md">
              <FaPaperPlane className="text-xs" />
            </button>
          </div>
          </>)}
        </div>
      )}
    </>
  );
}
