/**
 * chatApi.ts — thin wrapper over the Django /api/v1/chat/ endpoints.
 *
 * All calls gracefully no-op when the backend is unreachable so the
 * localStorage-based ChatContext still works in offline / dev mode.
 */

const BASE = '/api/v1/chat';

export interface ApiMessage {
  id:           string;
  sessionId:    string;
  from:         'guest' | 'staff' | 'bot';
  senderName:   string;
  text:         string;
  time:         string;
  read:         boolean;
  isStaffReply: boolean;
}

export interface PollResult {
  messages: ApiMessage[];
  isOpen:   boolean;
}

/** POST /api/v1/chat/send/ — guest sends a message */
export async function apiSendGuestMessage(
  sessionId:  string,
  guestName:  string,
  text:       string,
  guestEmail = '',
): Promise<ApiMessage | null> {
  try {
    const r = await fetch(`${BASE}/send/`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ session_id: sessionId, guest_name: guestName, text, guest_email: guestEmail }),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

/** GET /api/v1/chat/messages/?session=<id>&after=<iso> — poll for new messages */
export async function apiPollMessages(
  sessionId: string,
  after = '',
): Promise<PollResult> {
  try {
    const params = new URLSearchParams({ session: sessionId });
    if (after) params.set('after', after);
    const r = await fetch(`${BASE}/messages/?${params}`);
    if (!r.ok) return { messages: [], isOpen: true };
    return await r.json();
  } catch {
    return { messages: [], isOpen: true };
  }
}

/** POST /api/v1/chat/staff-reply/ — staff sends from admin console */
export async function apiStaffReply(
  sessionId:  string,
  staffName:  string,
  text:       string,
  token:      string,
): Promise<ApiMessage | null> {
  try {
    const r = await fetch(`${BASE}/staff-reply/`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization:  `Bearer ${token}`,
      },
      body: JSON.stringify({ session_id: sessionId, staff_name: staffName, text }),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

/** GET /api/v1/chat/sessions/ — admin fetches all sessions */
export async function apiGetSessions(token: string) {
  try {
    const r = await fetch(`${BASE}/sessions/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

/** POST /api/v1/chat/session/close/ — close a session */
export async function apiCloseSession(sessionId: string, token: string) {
  try {
    await fetch(`${BASE}/session/close/`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization:  `Bearer ${token}`,
      },
      body: JSON.stringify({ session_id: sessionId }),
    });
  } catch { /* ignore */ }
}

/** POST /api/v1/chat/webhook/set/ — register Telegram webhook (admin action) */
export async function apiSetWebhook(siteUrl: string, token: string) {
  try {
    const r = await fetch(`${BASE}/webhook/set/`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization:  `Bearer ${token}`,
      },
      body: JSON.stringify({ url: siteUrl }),
    });
    return await r.json();
  } catch (e) {
    return { error: String(e) };
  }
}

/** GET /api/v1/chat/webhook/info/ */
export async function apiGetWebhookInfo(token: string) {
  try {
    const r = await fetch(`${BASE}/webhook/info/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return await r.json();
  } catch {
    return {};
  }
}
