import { useState, useEffect, useRef } from 'react';
import {
  FaCheck, FaSave, FaHotel, FaClock, FaShieldAlt, FaEnvelope,
  FaPlus, FaTrash, FaEdit, FaSpinner, FaTimes, FaListUl, FaPhone,
  FaCreditCard, FaBell, FaPalette, FaPlug, FaDatabase, FaTools,
  FaLock, FaEye, FaEyeSlash, FaPaperPlane, FaImage, FaUpload,
  FaFacebook, FaInstagram, FaTwitter, FaLinkedin, FaGlobe, FaMapMarkerAlt,
  FaExclamationTriangle,
} from 'react-icons/fa';
import * as api from '../../api';
import type { ApiFacility } from '../../api';
import AdminSettingsStringsTab from './AdminSettingsStringsTab';
import NumField from '../../components/NumField';

const INITIAL = {
  hotelName:    'Bloom Addis Hotel',
  tagline:      'Where Ethiopian Elegance Meets World-Class Comfort',
  description:  'Bloom Addis Hotel offers a luxurious retreat in the heart of Addis Ababa, blending Ethiopian elegance with world-class hospitality.',
  address:      'Bole Road, Near Friendship Square, Addis Ababa, Ethiopia',
  city:         'Addis Ababa',
  country:      'Ethiopia',
  postalCode:   '',
  website:      'https://www.bloomaddishotel.com',
  phone:        '+251 11 551 7777',
  phone2:       '',
  email:        'info@addisbloomhotel.com',
  eventsEmail:  'events@addisbloomhotel.com',
  // Logo & Branding (General)
  logoUrl:       '',
  logoDataUrl:   '',
  faviconUrl:    '',
  faviconDataUrl:'',
  // Social Media
  facebookUrl:  '',
  instagramUrl: '',
  twitterUrl:   '',
  linkedinUrl:  '',
  youtubeUrl:   '',
  tiktokUrl:    '',
  checkInFrom:  '15:00',
  checkInTo:    '23:00',
  checkOutBy:   '12:00',
  lateCheckout: '14:00',
  cancelPolicy: '48 hours before check-in for full refund',
  minStay:      '1',
  taxRate:      '15',
  currency:     'USD',
  wifi:         'AddisBloom_Free',
  wifiPass:     'welcome2024',
  poolHours:    '06:00 - 22:00',
  gymHours:     '05:30 - 22:30',
  spaHours:     '07:00 - 21:00',
  restaurantBreakfast: '06:30 - 10:30',
  restaurantLunch:     '12:00 - 15:00',
  restaurantDinner:    '18:00 - 22:30',
  barHours:    '11:00 - 01:00',
  // Email Configuration
  smtpHost:     'smtp.gmail.com',
  smtpPort:     '587',
  smtpUser:     '',
  smtpPass:     '',
  smtpFrom:     'noreply@addisbloomhotel.com',
  emailEnabled: 'true',
  // Payment Gateway
  paymentProvider: 'stripe',
  stripePublicKey: '',
  stripeSecretKey: '',
  paypalClientId:  '',
  paypalSecret:    '',
  chappaPubKey:    '',
  chappaSecKey:    '',
  paymentEnabled:  'true',
  // Security
  maxLoginAttempts: '5',
  sessionTimeout:   '60',
  twoFactorAuth:    'false',
  ipWhitelist:      '',
  // Notifications
  bookingEmailNotif:    'true',
  checkInEmailNotif:    'true',
  paymentEmailNotif:    'true',
  bookingSmsNotif:      'false',
  checkInSmsNotif:      'false',
  smsProvider:          'twilio',
  twilioAccountSid:     '',
  twilioAuthToken:      '',
  twilioPhoneNumber:    '',
  // Branding (colors / CSS only — logo managed in General tab)
  primaryColor:   '#d4a574',
  secondaryColor: '#1a1a1a',
  customCss:      '',
  // Integrations
  googleAnalyticsId: '',
  facebookPixelId:   '',
  googleMapsApiKey:  '',
  // Backup
  autoBackupEnabled:  'true',
  backupFrequency:    'daily',
  backupRetention:    '30',
  lastBackupDate:     '',
  // Maintenance
  maintenanceMode:    'false',
  maintenanceMessage: 'System under maintenance. We will be back soon.',
  // Telegram
  telegramBotToken:     '',
  telegramBotUsername:  '',
  telegramTemplate:     '🔐 Your Login Credentials\n\nUsername: {email}\nPassword: {password}\n\nPlease change your password after first login.',
  telegramAutoSend:     'true',
};

type SettingKey = keyof typeof INITIAL;

// ── Available icon names for facilities ──────────────────────────────────────
const ICON_OPTIONS = [
  'FaWifi', 'FaSwimmingPool', 'FaParking', 'FaCar', 'FaConciergeBell',
  'FaSpa', 'FaTshirt', 'FaShieldAlt', 'FaBriefcase', 'FaCoffee',
  'FaHeartbeat', 'FaUsers', 'FaTv', 'FaSnowflake', 'FaUtensils',
  'FaBath', 'FaDumbbell', 'FaBed', 'MdOutlineRoomService',
  'MdFitnessCenter', 'MdLocalBar', 'MdBalcony',
];

export default function AdminSettings() {
  const [form, setForm] = useState(INITIAL);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [saved, setSaved]       = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [tab, setTab]     = useState<'general' | 'hours' | 'policies' | 'access' | 'facilities' | 'email' | 'payment' | 'security' | 'notifications' | 'branding' | 'integrations' | 'telegram' | 'socialfeed' | 'backup' | 'strings'>('general');
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  // File objects for logo/favicon (kept separate from the form string state)
  const [logoFile,    setLogoFile]    = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);

  // ── Telegram state ──────────────────────────────────────────────────────
  const [testChatId, setTestChatId] = useState('5246162942');
  const [testMessage, setTestMessage] = useState('');
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<{ success?: boolean; error?: string; detail?: string } | null>(null);

  // ── Social Feed state ────────────────────────────────────────────────────
  const [sfConfig, setSfConfig] = useState({
    instagram_access_token: '',
    instagram_user_id: '',
    instagram_posts_limit: 8,
    instagram_cache_minutes: 30,
    instagram_enabled: false,
    instagram_token_set: false,
  });
  const [sfLoading,    setSfLoading]    = useState(false);
  const [sfSaved,      setSfSaved]      = useState(false);
  const [sfError,      setSfError]      = useState<string | null>(null);
  const [sfTestResult, setSfTestResult] = useState<{ ok?: boolean; count?: number; error?: string } | null>(null);
  const [sfTesting,    setSfTesting]    = useState(false);

  // ── String Configuration state ───────────────────────────────────────────
  const [stringConfig, setStringConfig] = useState<any>({});
  const [stringSaving, setStringSaving] = useState(false);
  const [stringSaved, setStringSaved] = useState(false);
  const [stringError, setStringError] = useState<string | undefined>();
  const [stringLoading, setStringLoading] = useState(false);

  // ── Facilities state ─────────────────────────────────────────────────────
  const [facilities,    setFacilities]    = useState<ApiFacility[]>([]);
  const [facLoading,    setFacLoading]    = useState(false);
  const [facError,      setFacError]      = useState<string | null>(null);
  const [addingFac,     setAddingFac]     = useState(false);
  const [editingFac,    setEditingFac]    = useState<ApiFacility | null>(null);
  const [facForm,       setFacForm]       = useState({ name: '', icon_name: 'FaWifi' });
  const [savingFac,     setSavingFac]     = useState(false);
  const [deletingFacId, setDeletingFacId] = useState<number | null>(null);

  useEffect(() => {
    if (tab !== 'facilities') return;
    setFacLoading(true);
    api.fetchFacilities()
      .then(data => { setFacilities(data); setFacError(null); })
      .catch(() => setFacError('Could not load facilities.'))
      .finally(() => setFacLoading(false));
  }, [tab]);

  // ── Load Social Feed config when tab is opened ────────────────────────────
  useEffect(() => {
    if (tab !== 'socialfeed') return;
    const token = localStorage.getItem('abh_access_token');
    fetch('/api/v1/config/social-feed/config/', {
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setSfConfig(prev => ({ ...prev, ...data })))
      .catch(() => {});
  }, [tab]);

  // ── Load HotelSettings + Telegram config from backend on mount ────────────
  useEffect(() => {
    const load = async () => {
      setSettingsLoading(true);
      try {
        // Load hotel settings from backend
        const hs = await api.fetchHotelSettings();
        setForm(prev => ({
          ...prev,
          hotelName:   hs.hotel_name,
          tagline:     hs.tagline,
          description: hs.description,
          address:     hs.address,
          city:        hs.city,
          country:     hs.country,
          postalCode:  hs.postal_code,
          website:     hs.website,
          phone:       hs.phone,
          phone2:      hs.phone2,
          email:       hs.email,
          eventsEmail: hs.events_email,
          // Logo / Favicon — use the backend-served URL for preview
          logoUrl:     hs.logo_image_url || hs.logo_url || '',
          logoDataUrl: '',
          faviconUrl:     hs.favicon_image_url || hs.favicon_url || '',
          faviconDataUrl: '',
          // Social
          facebookUrl:  hs.facebook_url,
          instagramUrl: hs.instagram_url,
          twitterUrl:   hs.twitter_url,
          linkedinUrl:  hs.linkedin_url,
          tiktokUrl:    (hs as unknown as Record<string,string>).tiktok_url || '',
          youtubeUrl:   hs.youtube_url,
          // Finance
          currency: hs.currency,
          taxRate:  hs.tax_rate,
          // Hours
          checkInFrom:         hs.check_in_from,
          checkInTo:           hs.check_in_to,
          checkOutBy:          hs.check_out_by,
          lateCheckout:        hs.late_checkout,
          restaurantBreakfast: hs.restaurant_breakfast,
          restaurantLunch:     hs.restaurant_lunch,
          restaurantDinner:    hs.restaurant_dinner,
          barHours:            hs.bar_hours,
          poolHours:           hs.pool_hours,
          gymHours:            hs.gym_hours,
          spaHours:            hs.spa_hours,
          // Policies
          cancelPolicy: hs.cancel_policy,
          minStay:      String(hs.min_stay),
          // Access
          wifi:     hs.wifi,
          wifiPass: hs.wifi_pass,
          // Security
          maxLoginAttempts: String(hs.max_login_attempts),
          sessionTimeout:   String(hs.session_timeout),
          twoFactorAuth:    hs.two_factor_auth ? 'true' : 'false',
          ipWhitelist:      hs.ip_whitelist,
          // Branding
          primaryColor:   hs.primary_color,
          secondaryColor: hs.secondary_color,
          customCss:      hs.custom_css,
          // Integrations
          googleAnalyticsId: hs.google_analytics_id,
          facebookPixelId:   hs.facebook_pixel_id,
          googleMapsApiKey:  hs.google_maps_api_key,
          // Backup
          autoBackupEnabled:  hs.auto_backup_enabled ? 'true' : 'false',
          backupFrequency:    hs.backup_frequency,
          backupRetention:    String(hs.backup_retention),
          maintenanceMode:    hs.maintenance_mode ? 'true' : 'false',
          maintenanceMessage: hs.maintenance_message,
          // Notifications
          bookingEmailNotif:  hs.booking_email_notif  ? 'true' : 'false',
          checkInEmailNotif:  hs.check_in_email_notif ? 'true' : 'false',
          paymentEmailNotif:  hs.payment_email_notif  ? 'true' : 'false',
          bookingSmsNotif:    hs.booking_sms_notif    ? 'true' : 'false',
          checkInSmsNotif:    hs.check_in_sms_notif   ? 'true' : 'false',
        }));
      } catch (err) {
        console.warn('Could not load hotel settings from API — falling back to defaults.', err);
      }

      // Also load Telegram config
      try {
        const token = localStorage.getItem('abh_access_token');
        const response = await fetch('/api/v1/admin/telegram/config/', {
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        });
        if (response.ok) {
          const data = await response.json();
          setForm(prev => ({
            ...prev,
            telegramBotToken:    data.bot_token || '',
            telegramBotUsername: data.bot_username || '',
            telegramTemplate:    data.credentials_template || prev.telegramTemplate,
            telegramAutoSend:    data.auto_send_credentials ? 'true' : 'false',
          }));
        }
      } catch (err) {
        console.error('Failed to load Telegram config:', err);
      }

      setSettingsLoading(false);
    };
    load();
  }, []);

  // Load String Configuration from backend on mount
  useEffect(() => {
    const loadStringConfig = async () => {
      setStringLoading(true);
      try {
        const token = localStorage.getItem('abh_access_token') || localStorage.getItem('token');
        const response = await fetch('/api/v1/admin/string-configuration/', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
        });

        if (response.ok) {
          const data = await response.json();
          setStringConfig(data);
          setStringError(undefined);
        } else if (response.status === 404) {
          setStringConfig({});
          setStringError(undefined);
        } else {
          const errorData = await response.json().catch(() => ({}));
          setStringError(`Failed to load: ${errorData.detail || 'Unknown error'}`);
        }
      } catch (err: any) {
        console.error('Error loading string config:', err);
        setStringError(`Connection error: ${err.message}`);
      } finally {
        setStringLoading(false);
      }
    };

    loadStringConfig();
  }, []);

  const saveSocialFeedConfig = async () => {
    setSfLoading(true);
    setSfError(null);
    setSfSaved(false);
    const token = localStorage.getItem('abh_access_token');
    try {
      const body: Record<string, unknown> = {
        instagram_user_id:       sfConfig.instagram_user_id,
        instagram_posts_limit:   sfConfig.instagram_posts_limit,
        instagram_cache_minutes: sfConfig.instagram_cache_minutes,
        instagram_enabled:       sfConfig.instagram_enabled,
      };
      // Only send token if user actually typed one (non-empty)
      if (sfConfig.instagram_access_token.trim()) {
        body.instagram_access_token = sfConfig.instagram_access_token;
      }
      const res = await fetch('/api/v1/config/social-feed/config/', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Save failed');
      const data = await res.json();
      setSfConfig(prev => ({ ...prev, ...data, instagram_access_token: '' }));
      setSfSaved(true);
      setTimeout(() => setSfSaved(false), 3000);
    } catch (err: any) {
      setSfError(err.message || 'Save failed');
    } finally {
      setSfLoading(false);
    }
  };

  const testSocialFeed = async () => {
    setSfTesting(true);
    setSfTestResult(null);
    const token = localStorage.getItem('abh_access_token');
    try {
      const res = await fetch('/api/v1/config/social-feed/posts/', {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const data = await res.json();
      const posts = data.instagram || [];
      setSfTestResult({ ok: true, count: posts.length });
    } catch (err: any) {
      setSfTestResult({ ok: false, error: err.message });
    } finally {
      setSfTesting(false);
    }
  };

  const openAddFac = () => {
    setFacForm({ name: '', icon_name: 'FaWifi' });
    setEditingFac(null);
    setAddingFac(true);
  };
  const openEditFac = (f: ApiFacility) => {
    setFacForm({ name: f.name, icon_name: f.icon_name });
    setEditingFac(f);
    setAddingFac(true);
  };
  const cancelFac = () => { setAddingFac(false); setEditingFac(null); };

  const saveFac = async () => {
    if (!facForm.name.trim()) return;
    setSavingFac(true);
    try {
      if (editingFac) {
        const updated = await api.updateFacility(editingFac.id, facForm);
        setFacilities(prev => prev.map(f => f.id === editingFac.id ? updated : f));
      } else {
        const created = await api.createFacility(facForm);
        setFacilities(prev => [...prev, created]);
      }
      cancelFac();
    } catch {
      setFacError('Save failed. Check your connection.');
    } finally {
      setSavingFac(false);
    }
  };

  const deleteFac = async (id: number) => {
    if (!confirm('Delete this facility? It will be removed from all rooms.')) return;
    setDeletingFacId(id);
    try {
      await api.deleteFacility(id);
      setFacilities(prev => prev.filter(f => f.id !== id));
    } catch {
      setFacError('Delete failed.');
    } finally {
      setDeletingFacId(null);
    }
  };

  const sendTestTelegram = async () => {
    if (!testChatId.trim()) {
      setTestResult({ error: 'Chat ID is required' });
      return;
    }
    setTestLoading(true);
    setTestResult(null);
    try {
      const token = localStorage.getItem('abh_access_token');
      
      const response = await fetch('/api/v1/admin/telegram/test-message/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          chat_id: testChatId,
          message: testMessage || '🧪 Test message from Bloom Addis Hotel Admin\n\nIf you see this, the bot is working!',
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setTestResult({ success: true, detail: data.detail });
        setTestChatId('');
        setTestMessage('');
      } else {
        setTestResult({
          error: data.error || data.detail || 'Failed to send test message',
        });
      }
    } catch (err: any) {
      setTestResult({
        error: err.message || 'Failed to send test message',
      });
    } finally {
      setTestLoading(false);
    }
  };

  const logoInputRef    = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    dataKey: SettingKey,
    urlKey: SettingKey,
    fileKey: 'logoFile' | 'faviconFile',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Keep actual File for FormData upload
    if (fileKey === 'logoFile')    setLogoFile(file);
    if (fileKey === 'faviconFile') setFaviconFile(file);
    // Also read as data URL for instant preview
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setForm((f: typeof form) => ({ ...f, [dataKey]: result, [urlKey]: file.name }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const change = (key: SettingKey, val: string) => setForm((f: typeof form) => ({ ...f, [key]: val }));

  const save = async () => {
    setSaved(false);
    setSaveError(null);
    try {
      // ── Build payload for HotelSettings ─────────────────────────────────
      const hasFiles = logoFile || faviconFile;
      let hotelPayload: FormData | Partial<api.ApiHotelSettings>;

      if (hasFiles) {
        const fd = new FormData();
        const append = (key: string, val: string | boolean | number) =>
          fd.append(key, String(val));

        append('hotel_name',   form.hotelName);
        append('tagline',      form.tagline);
        append('description',  form.description);
        append('address',      form.address);
        append('city',         form.city);
        append('country',      form.country);
        append('postal_code',  form.postalCode);
        append('website',      form.website);
        append('phone',        form.phone);
        append('phone2',       form.phone2);
        append('email',        form.email);
        append('events_email', form.eventsEmail);
        append('logo_url',     form.logoUrl);
        append('favicon_url',  form.faviconUrl);
        append('facebook_url', form.facebookUrl);
        append('instagram_url',form.instagramUrl);
        append('tiktok_url',   form.tiktokUrl);
        append('twitter_url',  form.twitterUrl);
        append('linkedin_url', form.linkedinUrl);
        append('currency',     form.currency);
        append('tax_rate',     form.taxRate);
        append('check_in_from',        form.checkInFrom);
        append('check_in_to',          form.checkInTo);
        append('check_out_by',         form.checkOutBy);
        append('late_checkout',        form.lateCheckout);
        append('restaurant_breakfast', form.restaurantBreakfast);
        append('restaurant_lunch',     form.restaurantLunch);
        append('restaurant_dinner',    form.restaurantDinner);
        append('bar_hours',            form.barHours);
        append('pool_hours',           form.poolHours);
        append('gym_hours',            form.gymHours);
        append('spa_hours',            form.spaHours);
        append('cancel_policy',        form.cancelPolicy);
        append('min_stay',             form.minStay);
        append('wifi',                 form.wifi);
        append('wifi_pass',            form.wifiPass);
        append('max_login_attempts',   form.maxLoginAttempts);
        append('session_timeout',      form.sessionTimeout);
        append('two_factor_auth',      form.twoFactorAuth);
        append('ip_whitelist',         form.ipWhitelist);
        append('primary_color',        form.primaryColor);
        append('secondary_color',      form.secondaryColor);
        append('custom_css',           form.customCss);
        append('google_analytics_id',  form.googleAnalyticsId);
        append('facebook_pixel_id',    form.facebookPixelId);
        append('google_maps_api_key',  form.googleMapsApiKey);
        append('auto_backup_enabled',  form.autoBackupEnabled);
        append('backup_frequency',     form.backupFrequency);
        append('backup_retention',     form.backupRetention);
        append('maintenance_mode',     form.maintenanceMode);
        append('maintenance_message',  form.maintenanceMessage);
        append('booking_email_notif',  form.bookingEmailNotif);
        append('check_in_email_notif', form.checkInEmailNotif);
        append('payment_email_notif',  form.paymentEmailNotif);
        append('booking_sms_notif',    form.bookingSmsNotif);
        append('check_in_sms_notif',   form.checkInSmsNotif);
        if (logoFile)    fd.append('logo_image',    logoFile);
        if (faviconFile) fd.append('favicon_image', faviconFile);
        hotelPayload = fd;
      } else {
        hotelPayload = {
          hotel_name:   form.hotelName,
          tagline:      form.tagline,
          description:  form.description,
          address:      form.address,
          city:         form.city,
          country:      form.country,
          postal_code:  form.postalCode,
          website:      form.website,
          phone:        form.phone,
          phone2:       form.phone2,
          email:        form.email,
          events_email: form.eventsEmail,
          logo_url:     form.logoUrl,
          favicon_url:  form.faviconUrl,
          facebook_url: form.facebookUrl,
          instagram_url:form.instagramUrl,
          tiktok_url:   form.tiktokUrl,
          twitter_url:  form.twitterUrl,
          linkedin_url: form.linkedinUrl,
          currency:     form.currency,
          tax_rate:     form.taxRate as any,
          check_in_from:        form.checkInFrom,
          check_in_to:          form.checkInTo,
          check_out_by:         form.checkOutBy,
          late_checkout:        form.lateCheckout,
          restaurant_breakfast: form.restaurantBreakfast,
          restaurant_lunch:     form.restaurantLunch,
          restaurant_dinner:    form.restaurantDinner,
          bar_hours:            form.barHours,
          pool_hours:           form.poolHours,
          gym_hours:            form.gymHours,
          spa_hours:            form.spaHours,
          cancel_policy:        form.cancelPolicy,
          min_stay:             Number(form.minStay),
          wifi:      form.wifi,
          wifi_pass: form.wifiPass,
          max_login_attempts: Number(form.maxLoginAttempts),
          session_timeout:    Number(form.sessionTimeout),
          two_factor_auth:    form.twoFactorAuth === 'true',
          ip_whitelist:       form.ipWhitelist,
          primary_color:   form.primaryColor,
          secondary_color: form.secondaryColor,
          custom_css:      form.customCss,
          google_analytics_id: form.googleAnalyticsId,
          facebook_pixel_id:   form.facebookPixelId,
          google_maps_api_key: form.googleMapsApiKey,
          auto_backup_enabled:  form.autoBackupEnabled  === 'true',
          backup_frequency:     form.backupFrequency,
          backup_retention:     Number(form.backupRetention),
          maintenance_mode:     form.maintenanceMode    === 'true',
          maintenance_message:  form.maintenanceMessage,
          booking_email_notif:  form.bookingEmailNotif  === 'true',
          check_in_email_notif: form.checkInEmailNotif  === 'true',
          payment_email_notif:  form.paymentEmailNotif  === 'true',
          booking_sms_notif:    form.bookingSmsNotif    === 'true',
          check_in_sms_notif:   form.checkInSmsNotif    === 'true',
        };
      }

      const updated = await api.saveHotelSettings(hotelPayload);

      // Refresh logo/favicon URLs from backend response
      setForm(prev => ({
        ...prev,
        logoUrl:     updated.logo_image_url || updated.logo_url || prev.logoUrl,
        logoDataUrl: '',
        faviconUrl:     updated.favicon_image_url || updated.favicon_url || prev.faviconUrl,
        faviconDataUrl: '',
      }));
      setLogoFile(null);
      setFaviconFile(null);

      // ── Telegram config ─────────────────────────────────────────────────
      if (form.telegramBotToken) {
        const token = localStorage.getItem('abh_access_token');
        await fetch('/api/v1/admin/telegram/config/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            bot_token: form.telegramBotToken,
            bot_username: form.telegramBotUsername,
            credentials_template: form.telegramTemplate,
            auto_send_credentials: form.telegramAutoSend === 'true',
          }),
        });
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      console.error('Save failed:', err);
      setSaveError(
        typeof err?.body === 'object'
          ? JSON.stringify(err.body)
          : err?.body || err?.message || 'Save failed. Please try again.'
      );
    }
  };

  const saveStringConfig = async () => {
    setStringSaving(true);
    setStringError(undefined);
    try {
      const token = localStorage.getItem('abh_access_token') || localStorage.getItem('token');
      const response = await fetch('/api/v1/admin/string-configuration/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(stringConfig),
      });

      if (response.ok) {
        setStringSaved(true);
        setTimeout(() => setStringSaved(false), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setStringError(`Save failed: ${errorData.detail || 'Unknown error'}`);
      }
    } catch (err: any) {
      setStringError(`Error: ${err.message}`);
    } finally {
      setStringSaving(false);
    }
  };

  const Field = ({ label, k, type = 'text' }: { label: string; k: SettingKey; type?: string }) => (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      <input
        type={type}
        value={form[k]}
        onChange={e => change(k, e.target.value)}
        className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
      />
    </div>
  );

  const SecretField = ({ label, k }: { label: string; k: SettingKey }) => (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={showSecrets[k] ? 'text' : 'password'}
          value={form[k]}
          onChange={e => change(k, e.target.value)}
          className="w-full border border-gray-200 px-4 py-2.5 pr-12 text-sm focus:outline-none focus:border-accent transition"
        />
        <button
          type="button"
          onClick={() => setShowSecrets(s => ({ ...s, [k]: !s[k] }))}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-accent transition"
        >
          {showSecrets[k] ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
        </button>
      </div>
    </div>
  );

  const Toggle = ({ label, k }: { label: string; k: SettingKey }) => (
    <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200">
      <label className="text-sm font-medium">{label}</label>
      <button
        type="button"
        onClick={() => change(k, form[k] === 'true' ? 'false' : 'true')}
        className={`relative w-12 h-6 rounded-full transition-colors ${
          form[k] === 'true' ? 'bg-accent' : 'bg-gray-300'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
            form[k] === 'true' ? 'translate-x-6' : ''
          }`}
        />
      </button>
    </div>
  );

  const inp = 'w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition';

  const TABS = [
    { id: 'general',      label: 'General',      icon: FaHotel      },
    { id: 'hours',        label: 'Hours',        icon: FaClock      },
    { id: 'policies',     label: 'Policies',     icon: FaShieldAlt  },
    { id: 'access',       label: 'Access',       icon: FaEnvelope   },
    { id: 'facilities',   label: 'Facilities',   icon: FaListUl     },
    { id: 'email',        label: 'Email',        icon: FaEnvelope   },
    { id: 'payment',      label: 'Payment',      icon: FaCreditCard },
    { id: 'security',     label: 'Security',     icon: FaLock       },
    { id: 'notifications', label: 'Notifications', icon: FaBell      },
    { id: 'branding',     label: 'Branding',     icon: FaPalette    },
    { id: 'integrations', label: 'Integrations', icon: FaPlug       },
    { id: 'telegram',     label: 'Telegram',     icon: FaPaperPlane },
    { id: 'socialfeed',   label: 'Social Feed',  icon: FaInstagram  },
    { id: 'strings',      label: 'Text Strings', icon: FaTools      },
    { id: 'backup',       label: 'Backup',       icon: FaDatabase   },
  ] as const;

  return (
    <div>
      {/* Loading overlay */}
      {settingsLoading && (
        <div className="flex items-center gap-3 mb-6 p-4 bg-accent/5 border border-accent/20 text-sm text-gray-500">
          <FaSpinner className="animate-spin text-accent" />
          Loading settings from database…
        </div>
      )}

      {/* Save error banner */}
      {saveError && (
        <div className="flex items-start gap-3 mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm">
          <FaExclamationTriangle className="shrink-0 mt-0.5" />
          <div className="flex-1">{saveError}</div>
          <button onClick={() => setSaveError(null)}><FaTimes className="text-red-400 hover:text-red-600" /></button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Hotel Settings</h2>
          <p className="text-gray-400 text-sm">Configure hotel information, hours, policies and room amenities.</p>
        </div>
        {tab !== 'facilities' && tab !== 'telegram' && tab !== 'strings' && tab !== 'socialfeed' && (
          <button onClick={save}
            className={`flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white transition-all
              ${saved ? 'bg-green-500' : 'bg-accent hover:bg-accent-hover'}`}>
            {saved ? <><FaCheck /> Saved!</> : <><FaSave /> Save Changes</>}
          </button>
        )}
      </div>

      {/* Tab strip */}
      <div className="flex flex-wrap gap-1 mb-6 bg-gray-100 p-1 w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-tertiary uppercase tracking-[2px] transition-all
              ${tab === id ? 'bg-white shadow-sm text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
            <Icon className="text-sm" /> {label}
          </button>
        ))}
      </div>

      <div className="bg-white shadow-sm p-8">

        {/* ── General ─────────────────────────────────────────────────── */}
        {tab === 'general' && (
          <div className="space-y-10">

            {/* Logo & Favicon */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3 flex items-center gap-2">
                <FaImage className="text-accent text-base" /> Logo &amp; Favicon
              </h3>
              <p className="text-sm text-gray-400 mt-2 mb-5">Upload your hotel logo and browser favicon. PNG or SVG recommended.</p>
              <div className="grid sm:grid-cols-2 gap-6">
                {/* Hotel Logo */}
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Hotel Logo</label>
                  <div className="border-2 border-dashed border-gray-200 hover:border-accent/50 transition-colors p-4">
                    <div className="flex items-center justify-center bg-gray-50 h-28 mb-4 overflow-hidden">
                      {(form.logoDataUrl || form.logoUrl) ? (
                        <img
                          src={form.logoDataUrl || form.logoUrl}
                          alt="Hotel logo preview"
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-gray-300">
                          <FaHotel className="text-4xl mb-2" />
                          <span className="text-[10px] font-tertiary uppercase tracking-[2px]">No logo set</span>
                        </div>
                      )}
                    </div>
                    {form.logoUrl && (
                      <p className="text-[10px] text-gray-400 font-tertiary truncate mb-2 text-center">{form.logoUrl}</p>
                    )}
                    <div className="flex gap-2">
                      <button type="button" onClick={() => logoInputRef.current?.click()}
                        className="flex-1 flex items-center justify-center gap-2 border border-accent text-accent hover:bg-accent hover:text-white transition-colors px-3 py-2 text-xs font-tertiary uppercase tracking-[2px]">
                        <FaUpload className="text-[10px]" /> Upload File
                      </button>
                      {(form.logoDataUrl || form.logoUrl) && (
                        <button type="button"
                          onClick={() => setForm((f: typeof form) => ({ ...f, logoDataUrl: '', logoUrl: '' }))}
                          className="flex items-center justify-center border border-red-200 text-red-400 hover:bg-red-50 transition-colors px-3 py-2 text-xs">
                          <FaTimes />
                        </button>
                      )}
                    </div>
                    <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      className="hidden" onChange={e => handleImageUpload(e, 'logoDataUrl', 'logoUrl', 'logoFile')} />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1.5">Or paste a URL</p>
                  <input type="text" value={form.logoUrl} onChange={e => change('logoUrl', e.target.value)}
                    placeholder="https://..." className="w-full border border-gray-200 px-4 py-2 text-sm focus:outline-none focus:border-accent transition mt-1" />
                </div>

                {/* Favicon */}
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Favicon (browser tab icon)</label>
                  <div className="border-2 border-dashed border-gray-200 hover:border-accent/50 transition-colors p-4">
                    <div className="flex items-center justify-center bg-gray-50 h-28 mb-4 overflow-hidden">
                      {(form.faviconDataUrl || form.faviconUrl) ? (
                        <img
                          src={form.faviconDataUrl || form.faviconUrl}
                          alt="Favicon preview"
                          className="max-h-16 max-w-16 object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-gray-300">
                          <FaImage className="text-4xl mb-2" />
                          <span className="text-[10px] font-tertiary uppercase tracking-[2px]">No favicon set</span>
                        </div>
                      )}
                    </div>
                    {form.faviconUrl && (
                      <p className="text-[10px] text-gray-400 font-tertiary truncate mb-2 text-center">{form.faviconUrl}</p>
                    )}
                    <div className="flex gap-2">
                      <button type="button" onClick={() => faviconInputRef.current?.click()}
                        className="flex-1 flex items-center justify-center gap-2 border border-accent text-accent hover:bg-accent hover:text-white transition-colors px-3 py-2 text-xs font-tertiary uppercase tracking-[2px]">
                        <FaUpload className="text-[10px]" /> Upload File
                      </button>
                      {(form.faviconDataUrl || form.faviconUrl) && (
                        <button type="button"
                          onClick={() => setForm((f: typeof form) => ({ ...f, faviconDataUrl: '', faviconUrl: '' }))}
                          className="flex items-center justify-center border border-red-200 text-red-400 hover:bg-red-50 transition-colors px-3 py-2 text-xs">
                          <FaTimes />
                        </button>
                      )}
                    </div>
                    <input ref={faviconInputRef} type="file" accept="image/png,image/x-icon,image/svg+xml,image/jpeg"
                      className="hidden" onChange={e => handleImageUpload(e, 'faviconDataUrl', 'faviconUrl', 'faviconFile')} />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1.5">Or paste a URL</p>
                  <input type="text" value={form.faviconUrl} onChange={e => change('faviconUrl', e.target.value)}
                    placeholder="https://..." className="w-full border border-gray-200 px-4 py-2 text-sm focus:outline-none focus:border-accent transition mt-1" />
                </div>
              </div>
            </div>

            {/* Hotel Information */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Hotel Information</h3>
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <Field label="Hotel Name" k="hotelName" />
                <Field label="Tagline"    k="tagline"   />
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
                  <textarea
                    value={form.description}
                    onChange={e => change('description', e.target.value)}
                    rows={3}
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition resize-none"
                    placeholder="Brief description shown to guests..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaMapMarkerAlt className="text-accent text-[9px]" /> Street Address
                  </label>
                  <input value={form.address} onChange={e => change('address', e.target.value)} className={inp} />
                </div>
                <Field label="City"        k="city"       />
                <Field label="Country"     k="country"    />
                <Field label="Postal Code" k="postalCode" />
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaGlobe className="text-accent text-[9px]" /> Website
                  </label>
                  <input value={form.website} onChange={e => change('website', e.target.value)} className={inp} placeholder="https://..." />
                </div>
              </div>
            </div>

            {/* Contact Details */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Contact Details</h3>
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaPhone className="text-accent text-[9px]" /> Main Phone
                  </label>
                  <input value={form.phone} onChange={e => change('phone', e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaPhone className="text-accent text-[9px]" /> Secondary Phone
                  </label>
                  <input value={form.phone2} onChange={e => change('phone2', e.target.value)} className={inp} placeholder="Optional" />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaEnvelope className="text-accent text-[9px]" /> General Email
                  </label>
                  <input value={form.email} onChange={e => change('email', e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaEnvelope className="text-accent text-[9px]" /> Events Email
                  </label>
                  <input value={form.eventsEmail} onChange={e => change('eventsEmail', e.target.value)} className={inp} />
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Social Media</h3>
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaFacebook className="text-blue-600 text-[10px]" /> Facebook URL
                  </label>
                  <input value={form.facebookUrl} onChange={e => change('facebookUrl', e.target.value)} className={inp} placeholder="https://facebook.com/..." />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaInstagram className="text-pink-500 text-[10px]" /> Instagram URL
                  </label>
                  <input value={form.instagramUrl} onChange={e => change('instagramUrl', e.target.value)} className={inp} placeholder="https://instagram.com/..." />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaTwitter className="text-sky-500 text-[10px]" /> X / Twitter URL
                  </label>
                  <input value={form.twitterUrl} onChange={e => change('twitterUrl', e.target.value)} className={inp} placeholder="https://twitter.com/..." />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FaLinkedin className="text-blue-700 text-[10px]" /> LinkedIn URL
                  </label>
                  <input value={form.linkedinUrl} onChange={e => change('linkedinUrl', e.target.value)} className={inp} placeholder="https://linkedin.com/..." />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <span className="text-[10px] font-bold">TT</span> TikTok URL
                  </label>
                  <input value={form.tiktokUrl} onChange={e => change('tiktokUrl', e.target.value)} className={inp} placeholder="https://tiktok.com/@..." />
                </div>
              </div>
            </div>

            {/* Finance */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Finance</h3>
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Currency</label>
                  <select value={form.currency} onChange={e => change('currency', e.target.value)}
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white">
                    <option value="USD">USD — US Dollar</option>
                    <option value="ETB">ETB — Ethiopian Birr</option>
                    <option value="EUR">EUR — Euro</option>
                    <option value="GBP">GBP — British Pound</option>
                  </select>
                </div>
                <NumField id="taxRate" label="Tax Rate (%)" value={form.taxRate} onChange={v => change('taxRate', v)} min={0} />
              </div>
            </div>

          </div>
        )}

        {/* ── Hours ───────────────────────────────────────────────────── */}
        {tab === 'hours' && (
          <div className="space-y-8">
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Check-In / Check-Out</h3>
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <Field label="Check-In From"  k="checkInFrom"  type="time" />
                <Field label="Check-In Until" k="checkInTo"    type="time" />
                <Field label="Check-Out By"   k="checkOutBy"   type="time" />
                <Field label="Late Check-Out" k="lateCheckout" type="time" />
              </div>
            </div>
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Dining Hours</h3>
              <div className="grid sm:grid-cols-2 gap-5 mt-5">
                <Field label="Breakfast Service" k="restaurantBreakfast" />
                <Field label="Lunch Service"     k="restaurantLunch"     />
                <Field label="Dinner Service"    k="restaurantDinner"    />
                <Field label="Bar & Lounge"      k="barHours"            />
              </div>
            </div>
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Facilities Hours</h3>
              <div className="grid sm:grid-cols-3 gap-5 mt-5">
                <Field label="Swimming Pool"  k="poolHours" />
                <Field label="Fitness Centre" k="gymHours"  />
                <Field label="Bloom Spa"      k="spaHours"  />
              </div>
            </div>
          </div>
        )}

        {/* ── Policies ────────────────────────────────────────────────── */}
        {tab === 'policies' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Booking Policies</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Cancellation Policy</label>
                <input value={form.cancelPolicy} onChange={e => change('cancelPolicy', e.target.value)} className={inp} />
              </div>
              <NumField id="minStay" label="Minimum Stay (nights)" value={form.minStay} onChange={v => change('minStay', v)} min={1} />
            </div>
            <div className="mt-8">
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">House Rules</h3>
              <div className="grid gap-3 mt-5">
                {[
                  `Check-in: ${form.checkInFrom} – ${form.checkInTo}`,
                  `Check-out: ${form.checkOutBy}`,
                  'No smoking in rooms',
                  'No pets allowed',
                  'Quiet hours: 10:00 PM – 7:00 AM',
                  'Valid ID required at check-in',
                ].map((rule, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 text-sm text-gray-600">
                    <FaCheck className="text-accent text-xs shrink-0" /> {rule}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Access ──────────────────────────────────────────────────── */}
        {tab === 'access' && (
          <div className="space-y-6">
            <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Guest WiFi</h3>
            <div className="grid sm:grid-cols-2 gap-5 mt-5">
              <Field label="Network Name (SSID)" k="wifi"     />
              <Field label="WiFi Password"       k="wifiPass" />
            </div>
            <div className="bg-accent/5 border border-accent/20 p-5 mt-4">
              <p className="text-sm text-gray-600 mb-3">Current guest WiFi credentials:</p>
              <div className="flex gap-8">
                <div>
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Network</p>
                  <p className="font-primary text-lg">{form.wifi}</p>
                </div>
                <div>
                  <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Password</p>
                  <p className="font-primary text-lg">{form.wifiPass}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Facilities ──────────────────────────────────────────────── */}
        {tab === 'facilities' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-primary text-xl">Room Facilities / Amenities</h3>
                <p className="text-gray-400 text-sm mt-0.5">
                  These appear in the room Add/Edit form. {facilities.length} total.
                </p>
              </div>
              <button onClick={openAddFac}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all shrink-0">
                <FaPlus className="text-[10px]" /> Add Facility
              </button>
            </div>

            {/* Add / Edit inline form */}
            {addingFac && (
              <div className="bg-accent/5 border border-accent/20 p-5 mb-6 space-y-4">
                <p className="font-primary text-lg">{editingFac ? `Edit: ${editingFac.name}` : 'New Facility'}</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Name *</label>
                    <input
                      value={facForm.name}
                      onChange={e => setFacForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="e.g. Free WiFi"
                      className={inp}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Icon</label>
                    <select
                      value={facForm.icon_name}
                      onChange={e => setFacForm(f => ({ ...f, icon_name: e.target.value }))}
                      className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white"
                    >
                      {ICON_OPTIONS.map(ic => (
                        <option key={ic} value={ic}>{ic}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={saveFac} disabled={savingFac || !facForm.name.trim()}
                    className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all shrink-0 disabled:opacity-60">
                    {savingFac ? <FaSpinner className="animate-spin text-[10px]" /> : <FaCheck className="text-[10px]" />}
                    {savingFac ? 'Saving…' : editingFac ? 'Update' : 'Create'}
                  </button>
                  <button onClick={cancelFac}
                    className="flex items-center gap-2 px-5 py-2.5 text-xs font-tertiary uppercase tracking-[2px] border border-gray-200 text-gray-500 hover:border-gray-400 transition-colors">
                    <FaTimes className="text-[10px]" /> Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Error */}
            {facError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 mb-4 flex items-center justify-between">
                {facError}
                <button onClick={() => setFacError(null)}><FaTimes /></button>
              </div>
            )}

            {/* Loading */}
            {facLoading && (
              <div className="flex items-center gap-3 py-16 justify-center text-gray-400">
                <FaSpinner className="animate-spin text-accent text-xl" />
                <span className="font-tertiary uppercase tracking-[3px] text-sm">Loading facilities…</span>
              </div>
            )}

            {/* Grid */}
            {!facLoading && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {facilities.length === 0 && (
                  <div className="col-span-3 text-center py-16 text-gray-300">
                    <FaListUl className="text-4xl mx-auto mb-3 opacity-30" />
                    <p>No facilities yet. Click <b>Add Facility</b> to create the first one.</p>
                  </div>
                )}
                {facilities.map(f => (
                  <div key={f.id}
                    className="flex items-center justify-between px-4 py-3 border border-gray-200 hover:border-accent/40 hover:bg-accent/3 transition-all group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 bg-accent/10 flex items-center justify-center shrink-0">
                        <span className="text-accent text-[9px] font-tertiary uppercase">{f.icon_name.replace(/^(Fa|Md)/,'').slice(0,4)}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{f.name}</p>
                        <p className="text-[10px] text-gray-400 font-tertiary">{f.icon_name}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => openEditFac(f)}
                        className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
                        <FaEdit className="text-xs" />
                      </button>
                      <button onClick={() => deleteFac(f.id)} disabled={deletingFacId === f.id}
                        className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40">
                        {deletingFacId === f.id
                          ? <FaSpinner className="animate-spin text-xs" />
                          : <FaTrash className="text-xs" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Social Feed ──────────────────────────────────────────────── */}
        {tab === 'socialfeed' && (
          <div className="space-y-8">
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3 flex items-center gap-2">
                <FaInstagram className="text-pink-500" /> Instagram Live Feed
              </h3>
              <p className="text-sm text-gray-500 mt-3 mb-6">
                Connect your Instagram Business/Creator account via the Meta Graph API.
                Real posts will appear in the Social Gallery on your homepage.
                <br />
                <a
                  href="https://developers.facebook.com/docs/instagram-basic-display-api/getting-started"
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent underline text-xs mt-1 inline-block"
                >
                  How to get an Instagram access token →
                </a>
              </p>

              {/* Enable toggle */}
              <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 mb-6">
                <div>
                  <p className="text-sm font-medium">Enable Instagram Feed</p>
                  <p className="text-xs text-gray-400 mt-0.5">Fetch and display real Instagram posts in the gallery</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSfConfig(c => ({ ...c, instagram_enabled: !c.instagram_enabled }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${sfConfig.instagram_enabled ? 'bg-accent' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${sfConfig.instagram_enabled ? 'translate-x-6' : ''}`} />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {/* Access Token */}
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    Access Token {sfConfig.instagram_token_set && <span className="ml-2 text-green-500 normal-case">● Token saved</span>}
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={sfConfig.instagram_access_token}
                      onChange={e => setSfConfig(c => ({ ...c, instagram_access_token: e.target.value }))}
                      placeholder={sfConfig.instagram_token_set ? '••••••••••••  (leave blank to keep existing)' : 'Paste your long-lived access token here'}
                      className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Long-lived token from Meta for Developers. Valid for 60 days — refresh before expiry.</p>
                </div>

                {/* User ID */}
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Instagram Account ID (numeric)</label>
                  <input
                    type="text"
                    value={sfConfig.instagram_user_id}
                    onChange={e => setSfConfig(c => ({ ...c, instagram_user_id: e.target.value }))}
                    placeholder="e.g. 17841400008460056"
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Find this in Meta Business Suite → Settings → Instagram Account</p>
                </div>

                {/* Posts limit */}
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Posts to Show</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={sfConfig.instagram_posts_limit}
                    onChange={e => setSfConfig(c => ({ ...c, instagram_posts_limit: Number(e.target.value) }))}
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
                  />
                </div>

                {/* Cache */}
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Cache Duration (minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    value={sfConfig.instagram_cache_minutes}
                    onChange={e => setSfConfig(c => ({ ...c, instagram_cache_minutes: Number(e.target.value) }))}
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">How long to cache fetched posts before calling the API again</p>
                </div>
              </div>

              {/* Error */}
              {sfError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                  <FaTimes className="shrink-0" /> {sfError}
                </div>
              )}

              {/* Test result */}
              {sfTestResult && (
                <div className={`mt-4 p-3 border text-sm flex items-center gap-2 ${sfTestResult.ok ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                  {sfTestResult.ok
                    ? <><FaCheck /> Fetched {sfTestResult.count} post{sfTestResult.count !== 1 ? 's' : ''} successfully</>
                    : <><FaTimes /> {sfTestResult.error}</>
                  }
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={saveSocialFeedConfig}
                  disabled={sfLoading}
                  className={`flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white transition-all
                    ${sfSaved ? 'bg-green-500' : 'bg-accent hover:bg-accent-hover'} disabled:opacity-50`}
                >
                  {sfLoading ? <FaSpinner className="animate-spin" /> : sfSaved ? <FaCheck /> : <FaSave />}
                  {sfSaved ? 'Saved!' : sfLoading ? 'Saving…' : 'Save Config'}
                </button>
                <button
                  type="button"
                  onClick={testSocialFeed}
                  disabled={sfTesting}
                  className="flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs border border-accent text-accent hover:bg-accent hover:text-white transition-all disabled:opacity-50"
                >
                  {sfTesting ? <FaSpinner className="animate-spin" /> : <FaInstagram />}
                  {sfTesting ? 'Testing…' : 'Test Connection'}
                </button>
              </div>
            </div>

            {/* Info box */}
            <div className="p-5 bg-amber-50 border border-amber-200 text-sm text-amber-800 space-y-2">
              <p className="font-semibold flex items-center gap-2"><FaExclamationTriangle /> Setup steps</p>
              <ol className="list-decimal list-inside space-y-1 text-xs">
                <li>Go to <strong>Meta for Developers</strong> → create an App (type: Business)</li>
                <li>Add <strong>Instagram Graph API</strong> product to the app</li>
                <li>Connect your hotel Instagram Business/Creator account</li>
                <li>Generate a <strong>long-lived access token</strong> (valid 60 days)</li>
                <li>Copy your <strong>Instagram numeric User ID</strong></li>
                <li>Paste both here, enable the feed, save and click Test Connection</li>
              </ol>
            </div>
          </div>
        )}

        {/* ── Telegram ────────────────────────────────────────────────── */}
        {tab === 'telegram' && (
          <div className="space-y-8">
            {/* ── Configuration Section ─────────────────────────────── */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Bot Configuration</h3>
              <p className="text-sm text-gray-600 mt-3 mb-5">Configure your Telegram bot for sending employee notifications.</p>

              <div className="grid sm:grid-cols-2 gap-5">
                <SecretField label="Bot Token" k="telegramBotToken" />
                <Field label="Bot Username" k="telegramBotUsername" />
              </div>

              <div className="mt-5">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Credentials Template</label>
                <textarea
                  value={form.telegramTemplate || '🔐 Your Login Credentials\n\nUsername: {email}\nPassword: {password}\n\nPlease change your password after first login.'}
                  onChange={e => change('telegramTemplate' as SettingKey, e.target.value)}
                  rows={4}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition font-mono text-[12px]"
                />
                <p className="text-[10px] text-gray-400 mt-1.5">Use {'{email}'} and {'{password}'} as placeholders</p>
              </div>

              <Toggle label="Enable Auto-Send Credentials" k="telegramAutoSend" />

              <button onClick={save}
                className={`mt-6 flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white transition-all
                  ${saved ? 'bg-green-500' : 'bg-accent hover:bg-accent-hover'}`}>
                {saved ? <><FaCheck /> Saved!</> : <><FaSave /> Save Configuration</>}
              </button>
            </div>

            {/* ── Test Section ─────────────────────────────────────── */}
            <div>
              <h3 className="font-primary text-xl border-b border-gray-100 pb-3">Test Message</h3>
              <p className="text-sm text-gray-600 mt-3 mb-5">Send a test message to verify your bot is working.</p>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Chat ID *</label>
                  <input
                    type="text"
                    value={testChatId}
                    onChange={e => setTestChatId(e.target.value)}
                    placeholder="Enter Telegram chat ID (numeric)"
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
                  />
                  <p className="text-[10px] text-gray-400 mt-1.5">Your chat ID: 5246162942</p>
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Test Message</label>
                <textarea
                  value={testMessage}
                  onChange={e => setTestMessage(e.target.value)}
                  placeholder="Leave empty for default test message"
                  rows={3}
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition font-mono text-[12px]"
                />
              </div>

              <button
                onClick={sendTestTelegram}
                disabled={testLoading || !testChatId.trim()}
                className="mt-5 flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white bg-accent hover:bg-accent-hover disabled:opacity-60 transition-all"
              >
                {testLoading ? (
                  <>
                    <FaSpinner className="animate-spin text-sm" />
                    Sending…
                  </>
                ) : (
                  <>
                    <FaPaperPlane className="text-sm" />
                    Send Test Message
                  </>
                )}
              </button>

              {/* Test Result */}
              {testResult && (
                <div
                  className={`mt-5 border p-4 rounded ${
                    testResult.success
                      ? 'bg-green-50 border-green-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <FaCheck className={`text-lg flex-shrink-0 ${testResult.success ? 'text-green-500' : 'text-red-500'}`} />
                    <div>
                      {testResult.success ? (
                        <>
                          <p className="font-primary text-lg text-green-700">✓ Message sent successfully!</p>
                          <p className="text-sm text-green-600 mt-1">Check your Telegram app.</p>
                        </>
                      ) : (
                        <>
                          <p className="font-primary text-lg text-red-700">✗ Failed to send message</p>
                          {testResult.error && (
                            <p className="text-sm text-red-600 mt-1 font-mono">
                              <strong>Error:</strong> {testResult.error}
                            </p>
                          )}
                          {testResult.detail && (
                            <p className="text-sm text-red-600 mt-1">
                              <strong>Details:</strong> {testResult.detail}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Troubleshooting ──────────────────────────────────── */}
            <div className="bg-blue-50 border border-blue-200 p-4">
              <h4 className="font-primary text-sm text-blue-900 mb-2">ℹ️ Troubleshooting</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li><strong>Bot can't reach user:</strong> User must send /start to the bot first</li>
                <li><strong>Invalid chat ID:</strong> Must be numeric (e.g., 5246162942)</li>
                <li><strong>401 Unauthorized:</strong> Check bot token is correct</li>
                <li><strong>400 Bad Request:</strong> User may have blocked the bot or not started it</li>
              </ul>
            </div>
          </div>
        )}

        {/* ── Text Strings ────────────────────────────────────────── */}
        {tab === 'strings' && (
          stringLoading ? (
            <div className="flex items-center justify-center p-16">
              <p className="text-gray-500 flex items-center gap-2">
                <FaSpinner className="animate-spin" /> Loading string configuration...
              </p>
            </div>
          ) : (
            <AdminSettingsStringsTab
              stringConfig={stringConfig}
              setStringConfig={setStringConfig}
              saving={stringSaving}
              saved={stringSaved}
              onSave={saveStringConfig}
              error={stringError}
            />
          )
        )}

      </div>
    </div>
  );
}
