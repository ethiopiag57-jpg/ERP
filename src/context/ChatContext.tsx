/**
 * ChatContext — real-time chat store.
 *
 * Single source of truth: Django backend.
 * - Guest sends → saved to DB → forwarded to Telegram via bot process
 * - Staff replies in Telegram → webhook/polling → DB → picked up here every 3s
 * - No local bot timer, no local welcome message — all come from backend only
 * - Deduplication by ID and by text+from so nothing shows twice
 * - localStorage used for cross-tab sync (admin ↔ guest) only
 */
import {
  createContext, useContext, useState, useCallback,
  useEffect, useRef, type ReactNode,
} from 'react';
import { apiSendGuestMessage, apiPollMessages, apiStaffReply, apiCloseSession } from '../chatApi';
// ── Types ─────────────────────────────────────────────────────────────────────
export type MessageFrom = 'guest' | 'staff' | 'bot';

export interface ChatMessage {
  id:           string;
  sessionId:    string;
  from:         MessageFrom;
  senderName:   string;
  text:         string;
  time:         string;
  read:         boolean;
  isStaffReply: boolean;
}

export interface ChatSession {
  id:          string;
  guestName:   string;
  guestEmail?: string;
  startedAt:   string;
  lastMessage: string;
  unreadCount: number;
  isOpen:      boolean;
  messages:    ChatMessage[];
}

interface ChatContextValue {
  sessions:     ChatSession[];
  mySessionId:  string;
  sendAsGuest:  (text: string, guestName?: string) => void;
  sendAsStaff:  (sessionId: string, text: string, staffName: string) => void;
  sendBotReply: (sessionId: string, text: string) => void;
  markRead:     (sessionId: string) => void;
  closeSession: (sessionId: string) => void;
  totalUnread:  number;
  typing:       Record<string, MessageFrom | null>;
  setTyping:    (sessionId: string, who: MessageFrom | null) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
function nowStr() {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
function getMySessionId(): string {
  const KEY = 'abh_my_session_id';
  let id = sessionStorage.getItem(KEY);
  if (!id) { id = uid(); sessionStorage.setItem(KEY, id); }
  return id;
}

// ── KB kept for export compatibility (FrontOffice etc may import getBotReply) ─
export function getBotReply(text: string): string {
  const KB: [RegExp, string][] = [
    [/hello|hi|hey|good (morning|afternoon|evening)/i, 'Hello! 👋 Welcome to Bloom Addis Hotel. How can I assist you today?'],
    [/book|reserv|availab/i,      'You can book directly on our website — browse Rooms, select your preferred room and click "Book Now". It takes less than 3 minutes!'],
    [/price|cost|rate|how much/i, 'Our rooms start from $50/night (Standard Room) up to $850/night (Presidential Suite). All rates include free Wi-Fi, parking, breakfast, pool and fitness centre access.'],
    [/check.?in/i,                'Check-in is from 3:00 PM. Early check-in from 1:00 PM can be arranged for Loyalty members.'],
    [/check.?out/i,               'Check-out is at 12:00 noon. Late check-out until 2:00 PM is available on request.'],
    [/cancel/i,                   'Cancellations made more than 48 hours before check-in receive a full refund. Within 48 hours, one night is charged.'],
    [/spa|massage|wellness|treatment/i, 'The Bloom Spa offers 20+ treatments including our signature Bloom Addis Ritual. Open Mon–Fri 7 AM–9 PM, Sat until 10 PM.'],
    [/restaur|dining|food|eat|coffee/i,  'We have 2 dining venues: The Main Restaurant (6:30 AM–10:30 PM) featuring Ethiopian & international cuisine, and the Bloom Rooftop Terrace (12 PM–11 PM) with grilled meats and sunset views. We also offer traditional Ethiopian coffee ceremony daily.'],
    [/meeting|conference|event/i, 'We have 6 fully equipped venues for 8–300 delegates. Email events@addisbloomhotel.com or call +251 11 551 7777 ext. 2.'],
    [/airport|transfer|pickup/i,  'Private airport transfers from Bole International Airport are available. Please request at least 24 hours in advance.'],
    [/parking/i,                  'Free secure underground parking is available for all guests. Valet parking on request at no charge.'],
    [/wifi|internet/i,            'Complimentary fibre-optic Wi-Fi (500 Mbps) is available throughout all hotel areas at no charge.'],
    [/breakfast/i,                'Breakfast is included with Standard, Twin, Delux and Family rooms. Suites receive full à la carte breakfast.'],
    [/location|address|where/i,   'We are on Bole Road, near Friendship Square, Addis Ababa — 10 minutes from Bole International Airport.'],
    [/pool|swim/i,                'Our heated 25m indoor lap pool is open daily 6:00 AM–10:00 PM.'],
    [/gym|fitness|workout/i,      'The Fitness Centre has full equipment plus personal training available. Open 24 hours for in-house guests.'],
    [/thank/i,                    "You're very welcome! Is there anything else I can help you with?"],
    [/bye|goodbye|see you/i,      'Thank you for contacting Bloom Addis Hotel. We look forward to welcoming you! 🌸'],
  ];
  for (const [re, reply] of KB) if (re.test(text)) return reply;
  return 'Thank you for your message. A member of our team will reply shortly. For immediate assistance call +251 11 551 7777.';
}

// ── localStorage ──────────────────────────────────────────────────────────────
const SESSIONS_KEY = 'abh_chat_sessions';
const TYPING_KEY   = 'abh_chat_typing';

/** Deduplicate messages in a session by text+from key */
function dedupMessages(msgs: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  return msgs.filter(m => {
    const key = `${m.from}|${m.text.slice(0, 80)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// One-time migration: strip duplicate welcome/bot messages from localStorage
if (!sessionStorage.getItem('abh_chat_migrated_v3')) {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (raw) {
      const old = JSON.parse(raw) as ChatSession[];
      const cleaned = old.map(s => ({ ...s, messages: dedupMessages(s.messages) }));
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(cleaned));
    }
  } catch { /* ignore */ }
  sessionStorage.setItem('abh_chat_migrated_v3', '1');
}

function loadSessions(): ChatSession[] {
  try { const r = localStorage.getItem(SESSIONS_KEY); return r ? JSON.parse(r) : []; }
  catch { return []; }
}
function persistSessions(s: ChatSession[]) {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(s.slice(0, 100)));
}
function loadTyping(): Record<string, MessageFrom | null> {
  try { const r = localStorage.getItem(TYPING_KEY); return r ? JSON.parse(r) : {}; }
  catch { return {}; }
}
function persistTyping(t: Record<string, MessageFrom | null>) {
  localStorage.setItem(TYPING_KEY, JSON.stringify(t));
}

// ── Context ───────────────────────────────────────────────────────────────────
const ChatCtx = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const mySessionId             = getMySessionId();
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [typing, setTypingState]= useState<Record<string, MessageFrom | null>>(loadTyping);
  const lastPollTime            = useRef<string>('');

  // ── Persist to localStorage on every change (cross-tab sync) ─────────────
  useEffect(() => { persistSessions(sessions); }, [sessions]);

  // ── Listen for changes from other tabs ────────────────────────────────────
  useEffect(() => {
    const fn = (e: StorageEvent) => {
      if (!e.isTrusted) return;
      if (e.key === SESSIONS_KEY && e.newValue) {
        try { setSessions(JSON.parse(e.newValue)); } catch { /* ignore */ }
      }
      if (e.key === TYPING_KEY && e.newValue) {
        try { setTypingState(JSON.parse(e.newValue)); } catch { /* ignore */ }
      }
    };
    window.addEventListener('storage', fn);
    return () => window.removeEventListener('storage', fn);
  }, []);

  // ── Ensure session row exists — inject welcome message immediately ─────────
  useEffect(() => {
    setSessions(prev => {
      const existing = prev.find(s => s.id === mySessionId);
      if (existing) {
        // Clean up any old duplicate messages
        const cleaned = dedupMessages(existing.messages);
        if (cleaned.length === existing.messages.length) return prev;
        return prev.map(s => s.id === mySessionId ? { ...s, messages: cleaned } : s);
      }
      // New session — add welcome message instantly (no waiting for backend)
      const welcome: ChatMessage = {
        id: uid(), sessionId: mySessionId,
        from: 'bot', senderName: 'Concierge Bot',
        text: '👋 Hello! Welcome to Bloom Addis Hotel. How can I help you today?',
        time: nowStr(), read: false, isStaffReply: false,
      };
      return [...prev, {
        id: mySessionId, guestName: 'Guest', startedAt: nowStr(),
        lastMessage: welcome.text, unreadCount: 1, isOpen: true,
        messages: [welcome],
      }];
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── localStorage polling — cross-tab sync ────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => {
      setSessions(prev => {
        const latest = loadSessions();
        return JSON.stringify(latest) !== JSON.stringify(prev) ? latest : prev;
      });
      setTypingState(prev => {
        const latest = loadTyping();
        return JSON.stringify(latest) !== JSON.stringify(prev) ? latest : prev;
      });
    }, 1500);
    return () => clearInterval(t);
  }, []);

  // ── Backend polling every 3s — picks up HUMAN Telegram replies only ───────
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const result = await apiPollMessages(mySessionId, lastPollTime.current);
        if (!result.messages?.length) return;
        lastPollTime.current = new Date().toISOString();

        setSessions(prev => {
          const session = prev.find(s => s.id === mySessionId);
          if (!session) return prev;

          const existingIds  = new Set(session.messages.map(m => m.id));
          const existingKeys = new Set(session.messages.map(m => `${m.from}|${m.text.slice(0, 80)}`));

          // Only import STAFF replies from backend — bot replies are handled locally
          const fresh = result.messages.filter(m =>
            m.from === 'staff' &&          // only human staff replies
            !existingIds.has(m.id) &&
            !existingKeys.has(`${m.from}|${m.text.slice(0, 80)}`)
          ).map(m => ({
            id: m.id, sessionId: mySessionId,
            from: m.from as MessageFrom,
            senderName: m.senderName, text: m.text, time: m.time,
            read: m.read, isStaffReply: m.isStaffReply,
          }));

          if (!fresh.length) return prev;

          return prev.map(s => s.id === mySessionId
            ? { ...s, isOpen: result.isOpen,
                lastMessage: fresh[fresh.length - 1].text,
                unreadCount: s.unreadCount + fresh.length,
                messages: [...s.messages, ...fresh] }
            : s
          );
        });
      } catch { /* ignore */ }
    }, 3000);
    return () => clearInterval(t);
  }, [mySessionId]);

  // ── Send as guest — instant bot reply + Telegram notification ────────────
  const sendAsGuest = useCallback((text: string, guestName = 'Guest') => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const guestMsg: ChatMessage = {
      id: uid(), sessionId: mySessionId,
      from: 'guest', senderName: guestName,
      text: trimmed, time: nowStr(),
      read: false, isStaffReply: false,
    };

    // Check if bot knows the answer
    const botAnswer = getBotReply(trimmed);
    const botKnows  = !botAnswer.includes('team will reply shortly');

    if (botKnows) {
      // ── Bot knows → reply instantly, still notify Telegram (info only) ──
      const botMsg: ChatMessage = {
        id: uid(), sessionId: mySessionId,
        from: 'bot', senderName: 'Concierge Bot',
        text: botAnswer, time: nowStr(),
        read: false, isStaffReply: false,
      };
      setSessions(prev => prev.map(s =>
        s.id !== mySessionId ? s : {
          ...s, guestName, lastMessage: botAnswer,
          unreadCount: s.unreadCount + 1,
          messages: [...s.messages, guestMsg, botMsg],
        }
      ));
    } else {
      // ── Bot doesn't know → show "connecting staff" message immediately ──
      const waitMsg: ChatMessage = {
        id: uid(), sessionId: mySessionId,
        from: 'bot', senderName: 'Concierge Bot',
        text: '⏳ Connecting you with our staff... Please hold on for a moment.',
        time: nowStr(), read: false, isStaffReply: false,
      };
      setSessions(prev => prev.map(s =>
        s.id !== mySessionId ? s : {
          ...s, guestName, lastMessage: waitMsg.text,
          unreadCount: s.unreadCount + 1,
          messages: [...s.messages, guestMsg, waitMsg],
        }
      ));
    }

    // Send to backend — forwards to Telegram (non-blocking)
    apiSendGuestMessage(mySessionId, guestName, trimmed).catch(() => {});
  }, [mySessionId]);

  // ── Send as staff ─────────────────────────────────────────────────────────
  const sendAsStaff = useCallback((sessionId: string, text: string, staffName: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const msg: ChatMessage = {
      id: uid(), sessionId,
      from: 'staff', senderName: staffName,
      text: trimmed, time: nowStr(),
      read: true, isStaffReply: true,
    };
    setSessions(prev => prev.map(s =>
      s.id === sessionId
        ? { ...s, lastMessage: trimmed, messages: [...s.messages, msg] }
        : s
    ));
    const token = (() => {
      try { return localStorage.getItem('abh_access_token') ?? ''; }
      catch { return ''; }
    })();
    if (token) apiStaffReply(sessionId, staffName, trimmed, token).catch(() => {});
  }, []);

  // ── Send bot reply (admin console manual bot) ─────────────────────────────
  const sendBotReply = useCallback((sessionId: string, text: string) => {
    const msg: ChatMessage = {
      id: uid(), sessionId, from: 'bot',
      senderName: 'Concierge Bot', text,
      time: nowStr(), read: false, isStaffReply: false,
    };
    setSessions(prev => prev.map(s =>
      s.id === sessionId
        ? { ...s, lastMessage: text, unreadCount: s.unreadCount + 1, messages: [...s.messages, msg] }
        : s
    ));
  }, []);

  // ── Mark read ─────────────────────────────────────────────────────────────
  const markRead = useCallback((sessionId: string) => {
    setSessions(prev => prev.map(s =>
      s.id === sessionId
        ? { ...s, unreadCount: 0, messages: s.messages.map(m => ({ ...m, read: true })) }
        : s
    ));
  }, []);

  // ── Close session ─────────────────────────────────────────────────────────
  const closeSession = useCallback((sessionId: string) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, isOpen: false } : s));
    const token = (() => {
      try { return localStorage.getItem('abh_access_token') ?? ''; }
      catch { return ''; }
    })();
    if (token) apiCloseSession(sessionId, token).catch(() => {});
  }, []);

  // ── Typing indicator ──────────────────────────────────────────────────────
  const setTyping = useCallback((sessionId: string, who: MessageFrom | null) => {
    setTypingState(prev => {
      const next = { ...prev, [sessionId]: who };
      persistTyping(next);
      return next;
    });
  }, []);

  const totalUnread = sessions.reduce((acc, s) => acc + s.unreadCount, 0);

  return (
    <ChatCtx.Provider value={{
      sessions, mySessionId,
      sendAsGuest, sendAsStaff, sendBotReply,
      markRead, closeSession,
      totalUnread, typing, setTyping,
    }}>
      {children}
    </ChatCtx.Provider>
  );
}

/* eslint-disable react-refresh/only-export-components */
export function useChat(): ChatContextValue {
  const ctx = useContext(ChatCtx);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
}

if (import.meta.hot) {
  import.meta.hot.accept(() => {
    // Force full page reload when this context file changes via HMR
    // to prevent stale module references (useChat must be within ChatProvider)
    window.location.reload();
  });
}
