/**
 * AdminMessagingConfig - Unified Messaging Platform Configuration
 * Telegram, WhatsApp, SMS, Email - All communication channels in one place
 */
import { useState, useEffect } from 'react';
import {
  FaWhatsapp, FaSave, FaSync, FaPlay,
  FaUsers, FaCog, FaExclamationTriangle, FaCheckCircle,
  FaCopy, FaPhone,
} from 'react-icons/fa';

interface MessagingConfig {
  type: 'telegram' | 'whatsapp' | 'sms' | 'email';
  enabled: boolean;
  auto_send_credentials: boolean;
  welcome_message: string;
  credentials_template: string;
}

interface TelegramConfig extends MessagingConfig {
  type: 'telegram';
  bot_token: string;
  bot_username: string;
}

interface WhatsAppConfig extends MessagingConfig {
  type: 'whatsapp';
  access_token: string;
  phone_number_id: string;
  phone_number: string;
}

interface SMSConfig extends MessagingConfig {
  type: 'sms';
  provider: 'twilio' | 'nexmo';
  api_key: string;
  api_secret: string;
  from_number: string;
}

interface EmailConfig extends MessagingConfig {
  type: 'email';
  smtp_host: string;
  smtp_port: string;
  smtp_user: string;
  smtp_pass: string;
  from_email: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

function getToken(): string {
  return localStorage.getItem('abh_access_token') || '';
}

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white';

export default function AdminMessagingConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  /* ── Telegram Live Chat Bridge state ── */
  const [tgChatId,    setTgChatId]    = useState('');
  const [tgBotToken,  setTgBotToken]  = useState('');
  const [tgSiteUrl,   setTgSiteUrl]   = useState(window.location.origin);
  const [tgStatus,    setTgStatus]    = useState<'idle'|'saving'|'ok'|'err'>('idle');
  const [tgMsg,       setTgMsg]       = useState('');
  const [webhookInfo, setWebhookInfo] = useState<{url?: string; pending_update_count?: number} | null>(null);

  const [whatsappConfig, setWhatsAppConfig] = useState<WhatsAppConfig>({
    type: 'whatsapp',
    access_token: '',
    phone_number_id: '',
    phone_number: '',
    enabled: false,
    auto_send_credentials: true,
    welcome_message: 'Welcome to Bloom Addis Hotel Staff Portal!',
    credentials_template: '🔐 Your Login Credentials\n\nUsername: {email}\nPassword: {password}\n\nPlease change your password after first login.\n\n🏨 Bloom Addis Hotel',
  });

  const [employees, setEmployees] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEmployees = employees.filter(emp =>
    searchTerm === '' ||
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.employee_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    loadData();
    loadWebhookInfo();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };

      // Load WhatsApp config
      const whatsappRes = await fetch(`${API_BASE}/admin/whatsapp/config/`, { headers });
      if (whatsappRes.ok) {
        const data = await whatsappRes.json();
        setWhatsAppConfig(prev => ({ ...prev, ...data }));
      }

      // Load employees
      const empRes = await fetch(`${API_BASE}/admin/telegram/employees/`, { headers });
      if (empRes.ok) {
        const data = await empRes.json();
        setEmployees(data.employees || []);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  /* ── Telegram Live Chat Bridge helpers ── */
  const loadWebhookInfo = async () => {
    try {
      const token = getToken();
      const r = await fetch(`${API_BASE}/chat/webhook/info/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) {
        const data = await r.json();
        if (data.result) setWebhookInfo(data.result);
      }
    } catch { /* ignore */ }
  };

  const saveTelegramLiveChat = async () => {
    setTgStatus('saving');
    setTgMsg('');
    try {
      const token = getToken();
      // Save bot token + chat_id to Telegram config endpoint
      const r = await fetch(`${API_BASE}/admin/telegram/config/`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ bot_token: tgBotToken, bot_enabled: true }),
      });
      if (!r.ok) throw new Error('Config save failed');
      setTgMsg('✅ Bot token saved. Now register the webhook below.');
      setTgStatus('ok');
    } catch (e) {
      setTgMsg(`❌ ${String(e)}`);
      setTgStatus('err');
    }
  };

  const registerWebhook = async () => {
    setTgStatus('saving');
    setTgMsg('Registering webhook with Telegram…');
    try {
      const token = getToken();
      const r = await fetch(`${API_BASE}/chat/webhook/set/`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ url: tgSiteUrl }),
      });
      const data = await r.json();
      if (data.result === true || data.ok) {
        setTgMsg('✅ Webhook registered! Telegram replies will now appear in Live Support.');
        setTgStatus('ok');
        loadWebhookInfo();
      } else {
        setTgMsg(`❌ Telegram rejected: ${data.description ?? JSON.stringify(data)}`);
        setTgStatus('err');
      }
    } catch (e) {
      setTgMsg(`❌ ${String(e)}`);
      setTgStatus('err');
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const token = getToken();
      
      const res = await fetch(`${API_BASE}/admin/whatsapp/config/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(whatsappConfig),
      });

      if (res.ok) {
        alert('✅ Configuration saved!');
      } else {
        const err = await res.json();
        alert(`❌ Failed: ${err.detail || 'Error'}`);
      }
    } catch (err) {
      alert('❌ Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const token = getToken();

      const res = await fetch(`${API_BASE}/admin/whatsapp/test/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          access_token: whatsappConfig.access_token,
          phone_number_id: whatsappConfig.phone_number_id,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const msg = `✅ Connected!\n\nPhone: ${data.phone_number}`;
        setTestResult(msg);
        setWhatsAppConfig(prev => ({ ...prev, phone_number: data.phone_number }));
      } else {
        setTestResult(`❌ Failed: ${data.detail}`);
      }
    } catch (err) {
      setTestResult('❌ Network error');
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <FaSync className="text-4xl text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">
          Admin Configuration
        </p>
        <h1 className="font-primary text-3xl text-gray-900 flex items-center gap-3">
          <FaCog className="text-accent" />
          Communications Configuration
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Telegram Live Chat bridge · WhatsApp employee notifications
        </p>
      </div>

      {/* ══ TELEGRAM LIVE CHAT BRIDGE ══════════════════════════════════════════ */}
      <div className="border-2 border-blue-200 rounded-2xl overflow-hidden">
        {/* card header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center text-white text-2xl shrink-0">
            ✈️
          </div>
          <div className="flex-1">
            <h2 className="font-primary text-xl text-white">Telegram Live Chat Bridge</h2>
            <p className="text-blue-100 text-xs font-tertiary uppercase tracking-[2px] mt-0.5">
              Guest website messages → Telegram group · Staff replies → website
            </p>
          </div>
          {webhookInfo?.url && (
            <span className="bg-green-400/20 border border-green-300/40 text-green-100 text-[10px]
              font-tertiary uppercase tracking-[2px] px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Active
            </span>
          )}
        </div>

        <div className="bg-white p-6 space-y-5">
          {/* how it works */}
          <div className="bg-blue-50 rounded-xl p-4 text-xs text-blue-700 leading-relaxed space-y-1.5">
            <p className="font-semibold text-sm mb-2">✅ Simple Setup — No group needed</p>
            <p>1️⃣  Open Telegram → search <strong>@Bloom_Hotell_bot</strong> → press <strong>Start</strong></p>
            <p>2️⃣  Run <code className="bg-blue-100 px-1 rounded">python get_my_telegram_id.py</code> on the server to get your chat ID</p>
            <p>3️⃣  Guest writes on website → message appears <strong>in your personal Telegram</strong></p>
            <p>4️⃣  <strong>Reply to the message</strong> in Telegram → guest sees your reply on the website</p>
          </div>

          {/* step 1 — bot token */}
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
              Step 1 — Bot Token (from @BotFather)
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={tgBotToken}
                onChange={e => setTgBotToken(e.target.value)}
                placeholder="1234567890:ABCDef..."
                className={inputCls}
              />
              <button
                onClick={saveTelegramLiveChat}
                disabled={!tgBotToken || tgStatus === 'saving'}
                className="shrink-0 px-4 py-2.5 bg-blue-600 text-white text-xs font-tertiary uppercase
                  tracking-[2px] rounded-xl hover:bg-blue-700 disabled:opacity-40 transition-colors whitespace-nowrap">
                {tgStatus === 'saving' ? '…' : 'Save Token'}
              </button>
            </div>
          </div>

          {/* step 2 — personal chat id */}
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
              Step 2 — Your Personal Telegram Chat ID
            </label>
            <input
              type="text"
              value={tgChatId}
              onChange={e => setTgChatId(e.target.value)}
              placeholder="e.g. 123456789  (your personal user ID)"
              className={inputCls}
            />
            <p className="text-[10px] text-gray-400 mt-1">
              Open Telegram → search <strong>@Bloom_Hotell_bot</strong> → press Start →
              run <code className="bg-gray-100 px-1 rounded">python get_my_telegram_id.py</code> on the server.
              It will find and auto-save your ID.
            </p>
          </div>

          {/* step 3 — webhook */}
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
              Step 3 — Register Webhook (HTTPS required)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={tgSiteUrl}
                onChange={e => setTgSiteUrl(e.target.value)}
                placeholder="https://yourdomain.com"
                className={inputCls}
              />
              <button
                onClick={registerWebhook}
                disabled={!tgSiteUrl || tgStatus === 'saving'}
                className="shrink-0 px-4 py-2.5 bg-green-600 text-white text-xs font-tertiary uppercase
                  tracking-[2px] rounded-xl hover:bg-green-700 disabled:opacity-40 transition-colors whitespace-nowrap">
                {tgStatus === 'saving' ? '…' : 'Register'}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">
              Webhook URL will be set to: <code className="bg-gray-100 px-1 rounded">{tgSiteUrl}/api/v1/chat/webhook/telegram/</code>
            </p>
          </div>

          {/* current webhook status */}
          {webhookInfo && (
            <div className="bg-gray-50 rounded-xl p-4 text-xs space-y-1">
              <p className="font-semibold text-gray-600 mb-2">Current Webhook Status</p>
              <p><span className="text-gray-400">URL:</span> <span className="text-green-600 break-all">{webhookInfo.url || '(none)'}</span></p>
              <p><span className="text-gray-400">Pending updates:</span> {webhookInfo.pending_update_count ?? 0}</p>
            </div>
          )}

          {/* status message */}
          {tgMsg && (
            <div className={`rounded-xl px-4 py-3 text-sm ${
              tgStatus === 'ok'  ? 'bg-green-50 text-green-700' :
              tgStatus === 'err' ? 'bg-red-50 text-red-600'     :
              'bg-blue-50 text-blue-700'}`}>
              {tgMsg}
            </div>
          )}

          {/* env vars cheat-sheet */}
          <div className="bg-gray-900 rounded-xl p-4 text-xs font-mono text-green-400 space-y-1">
            <p className="text-gray-400 mb-2"># Add to your server .env file:</p>
            <p>TELEGRAM_BOT_TOKEN=<span className="text-yellow-300">{tgBotToken || '8836004522:AAG2nJvnr-IyoMiImj8xk0mIkcGqdACjIcE'}</span></p>
            <p>TELEGRAM_BOT_USERNAME=<span className="text-yellow-300">Bloom_Hotell_bot</span></p>
            <p>TELEGRAM_ADMIN_CHAT_ID=<span className="text-yellow-300">{tgChatId || 'your_personal_telegram_id'}</span></p>
            <p className="text-gray-500 mt-2"># Run python get_my_telegram_id.py to find your ID</p>
          </div>
        </div>
      </div>

      {/* Configuration Section */}
      <div className="border-2 border-green-200 rounded-xl p-6 bg-green-50">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center text-white">
            <FaWhatsapp className="text-2xl" />
          </div>
          <div>
            <h2 className="font-primary text-xl text-gray-900">WhatsApp Settings</h2>
            <p className="text-xs text-gray-600 font-tertiary uppercase tracking-[2px] mt-0.5">
              Configure WhatsApp Business API for employee notifications
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* WhatsApp Access Fields */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                Access Token *
              </label>
              <input
                type="password"
                value={whatsappConfig.access_token}
                onChange={e => setWhatsAppConfig(prev => ({ ...prev, access_token: e.target.value }))}
                className={inputCls}
                placeholder="Get from Meta"
              />
            </div>
            <div>
              <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                Phone Number ID *
              </label>
              <input
                type="text"
                value={whatsappConfig.phone_number_id}
                onChange={e => setWhatsAppConfig(prev => ({ ...prev, phone_number_id: e.target.value }))}
                className={inputCls}
                placeholder="Phone Number ID"
              />
            </div>
          </div>
          <button
            onClick={testConnection}
            disabled={testing}
            className="w-full flex items-center justify-center gap-2 bg-green-600 text-white font-tertiary uppercase tracking-[2px] text-xs py-2.5 rounded-xl hover:bg-green-700 disabled:opacity-50"
          >
            <FaPlay className="text-xs" /> {testing ? 'Testing...' : 'Test Connection'}
          </button>

          {/* Test Result */}
          {testResult && (
            <div className={`p-4 rounded-xl border-2 ${testResult.startsWith('✅') ? 'border-green-200 bg-green-50 text-green-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
              <pre className="text-xs font-mono whitespace-pre-wrap">{testResult}</pre>
            </div>
          )}

          {/* Status Display */}
          {whatsappConfig.phone_number && (
            <div className="p-3 bg-white rounded-xl border border-gray-200">
              <div className="flex items-center gap-2 text-sm font-medium">
                <FaPhone className="text-green-600" />
                {whatsappConfig.phone_number}
              </div>
            </div>
          )}

          {/* Enable Toggle */}
          <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200">
            <div>
              <p className="font-semibold text-sm">Enable WhatsApp</p>
              <p className="text-xs text-gray-500">Activate to send messages</p>
            </div>
            <button
              onClick={() => {
                setWhatsAppConfig(prev => ({ ...prev, enabled: !prev.enabled }));
              }}
              className={`relative w-14 h-7 rounded-full transition-colors ${whatsappConfig.enabled ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <div className={`absolute w-5 h-5 bg-white rounded-full top-1 transition-transform ${whatsappConfig.enabled ? 'translate-x-8' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* Auto-send Toggle */}
          <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200">
            <div>
              <p className="font-semibold text-sm">Auto-send Credentials</p>
              <p className="text-xs text-gray-500">Send when creating accounts</p>
            </div>
            <button
              onClick={() => {
                setWhatsAppConfig(prev => ({ ...prev, auto_send_credentials: !prev.auto_send_credentials }));
              }}
              className={`relative w-14 h-7 rounded-full transition-colors ${whatsappConfig.auto_send_credentials ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <div className={`absolute w-5 h-5 bg-white rounded-full top-1 transition-transform ${whatsappConfig.auto_send_credentials ? 'translate-x-8' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* Messages */}
          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
              Welcome Message
            </label>
            <textarea
              value={whatsappConfig.welcome_message}
              onChange={e => {
                setWhatsAppConfig(prev => ({ ...prev, welcome_message: e.target.value }));
              }}
              rows={2}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
              Credentials Template (use {'{email}'} and {'{password}'})
            </label>
            <textarea
              value={whatsappConfig.credentials_template}
              onChange={e => {
                setWhatsAppConfig(prev => ({ ...prev, credentials_template: e.target.value }));
              }}
              rows={4}
              className={inputCls}
            />
          </div>

          {/* Save Button */}
          <button
            onClick={saveConfig}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover disabled:opacity-50"
          >
            <FaSave /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      {/* Employee Connections */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
          <h3 className="font-primary text-lg flex items-center gap-2">
            <FaUsers className="text-accent" />
            Employee Connections
          </h3>
        </div>

        <div className="px-6 py-4 bg-white border-b border-gray-100">
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="🔍 Search by name, ID, or email..."
            className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left font-tertiary uppercase tracking-[2px] text-xs text-gray-500">Employee</th>
                <th className="px-4 py-3 text-left font-tertiary uppercase tracking-[2px] text-xs text-gray-500">Email</th>
                <th className="px-4 py-3 text-left font-tertiary uppercase tracking-[2px] text-xs text-gray-500">Telegram</th>
                <th className="px-4 py-3 text-left font-tertiary uppercase tracking-[2px] text-xs text-gray-500">Phone</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp, idx) => (
                <tr key={emp.employee_id} className={`border-t border-gray-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold">
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{emp.name}</p>
                        <p className="text-xs text-gray-400">{emp.employee_id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">{emp.email}</td>
                  <td className="px-4 py-3">
                    {emp.telegram_chat_id ? (
                      <span className="text-xs text-blue-600 flex items-center gap-1">
                        <FaCheckCircle /> Connected
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">{emp.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <FaExclamationTriangle className="text-yellow-600 text-lg shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <p className="font-semibold mb-2">Setup Instructions:</p>
            <ol className="list-decimal list-inside space-y-1 text-xs">
              <li>Configure WhatsApp credentials above</li>
              <li>Click "Test Connection" to verify</li>
              <li>Enable platform and auto-send if desired</li>
              <li>Save configuration</li>
              <li>Employees will receive credentials automatically when accounts are created</li>
              <li><strong>For Telegram setup, go to Settings → Telegram tab</strong></li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
