import { useState, useMemo, useEffect, useRef } from 'react';
import { useHR } from '../../context/HRContext';
import type { FingerprintDevice } from '../../types/hr';
import TimePicker12 from '../../components/TimePicker12';
import {
  FaPlus, FaSync, FaEdit, FaTrash, FaCheck, FaTimes,
  FaWifi, FaExclamationTriangle, FaServer, FaFingerprint,
  FaUserCheck, FaUserTimes, FaClock, FaCheckCircle,
  FaPlay, FaBolt, FaSignInAlt, FaSignOutAlt, FaStopwatch,
  FaHeartbeat, FaNetworkWired, FaHistory, FaListAlt,
  FaCog, FaUserPlus, FaChevronDown, FaChevronUp,
  FaBan, FaHandPaper, FaRedo, FaLayerGroup,
  FaCloudUploadAlt, FaCloudDownloadAlt,
  FaCalendarAlt, FaCamera, FaShieldAlt, FaInfoCircle,
  FaMicrochip, FaWheelchair, FaLightbulb, FaVolumeUp,
  FaEye, FaHourglassHalf, FaBell, FaKey,
  FaDoorOpen, FaLock, FaUnlock,
} from 'react-icons/fa';

// ── helpers ────────────────────────────────────────────────────────────────────
function nowHHMM(): string {
  const n = new Date();
  return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
}
function fmtTime(d: Date) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randFrom<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white';
const F = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
    {children}
  </div>
);

// ── collapsible section ────────────────────────────────────────────────────────
function Section({
  title, subtitle, icon, accent = false, defaultOpen = false, children,
}: {
  title: string; subtitle: string; icon: React.ReactNode;
  accent?: boolean; defaultOpen?: boolean; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`bg-white rounded-2xl overflow-hidden border-2 ${accent ? 'border-dashed border-accent/40' : 'border-gray-100'}`}>
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/60 transition-colors">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ? 'bg-accent/10' : 'bg-gray-100'}`}>
            <span className={`text-base ${accent ? 'text-accent' : 'text-gray-500'}`}>{icon}</span>
          </div>
          <div className="text-left">
            <p className="font-primary text-base text-gray-800">{title}</p>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{subtitle}</p>
          </div>
        </div>
        {open ? <FaChevronUp className="text-gray-400 text-xs" /> : <FaChevronDown className="text-gray-400 text-xs" />}
      </button>
      {open && <div className="border-t border-gray-100">{children}</div>}
    </div>
  );
}

// ── device form ────────────────────────────────────────────────────────────────
function DeviceForm({ initial, onSave, onCancel }: {
  initial?: Partial<FingerprintDevice>; onSave: (d: any) => void; onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? '', deviceId: initial?.deviceId ?? '', ip: initial?.ip ?? '',
    port: initial?.port ?? 4370, branch: initial?.branch ?? '', location: initial?.location ?? '',
    timezone: initial?.timezone ?? 'Africa/Addis_Ababa', status: initial?.status ?? 'offline',
    employeeCount: initial?.employeeCount ?? 0,
  });
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <F label="Device Name *"><input value={form.name} onChange={e => set('name', e.target.value)} className={inputCls} placeholder="Main Entrance" /></F>
        <F label="Device ID *"><input value={form.deviceId} onChange={e => set('deviceId', e.target.value)} className={inputCls} placeholder="ZK-001" /></F>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <F label="IP Address *"><input value={form.ip} onChange={e => set('ip', e.target.value)} className={inputCls} placeholder="192.168.1.100" /></F>
        <F label="Port">
          <input type="text" inputMode="numeric" value={String(form.port)} onFocus={e => e.target.select()}
            onChange={e => set('port', e.target.value.replace(/[^0-9]/g, ''))}
            onBlur={e => set('port', parseInt(e.target.value) || 4370)}
            className={inputCls} placeholder="4370" />
        </F>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <F label="Branch"><input value={form.branch} onChange={e => set('branch', e.target.value)} className={inputCls} /></F>
        <F label="Location"><input value={form.location} onChange={e => set('location', e.target.value)} className={inputCls} /></F>
      </div>
      <F label="Timezone">
        <select value={form.timezone} onChange={e => set('timezone', e.target.value)} className={inputCls}>
          <option>Africa/Addis_Ababa</option><option>UTC</option><option>Africa/Nairobi</option>
        </select>
      </F>
      <div className="flex gap-3 pt-2">
        <button onClick={() => onSave({ ...form, lastSync: null })} disabled={!form.name || !form.ip}
          className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
          <FaCheck /> {initial?.id ? 'Update Device' : 'Add Device'}
        </button>
        <button onClick={onCancel} className="px-5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors">Cancel</button>
      </div>
    </div>
  );
}

// ── types ──────────────────────────────────────────────────────────────────────
interface PingResult  { ts: string; latency: number | null; ok: boolean; }
interface ActivityLog { ts: string; deviceId: number; deviceName: string; empName: string; type: 'check-in' | 'check-out'; status: string; }
interface DeviceSettings {
  sensitivity: number; autoSync: boolean; autoSyncInterval: number;
  antiPassback: boolean; dualAuth: boolean; verifyMode: 'fingerprint' | 'card' | 'pin' | 'finger+pin';
  doorOpenTime: number; alarmOnFail: boolean;
}
type PunchMode  = 'checkin' | 'fullday';
type EnrollStep = 'idle' | 'scanning1' | 'scanning2' | 'scanning3' | 'processing' | 'done' | 'failed';
type DeviceType = 'fingerprint' | 'face' | 'hybrid';
type DoorState  = 'locked' | 'unlocked' | 'open' | 'held';

interface AccessSlot { day: string; from: string; to: string; enabled: boolean; }
interface TamperAlert { ts: string; deviceId: number; deviceName: string; type: string; severity: 'low' | 'medium' | 'high'; }
interface FirmwareInfo {
  model: string; serial: string; firmware: string;
  capacity: { fingers: number; faces: number; cards: number; records: number };
  usedFingers: number; usedFaces: number; usedCards: number; usedRecords: number;
}
interface AccessibilitySettings { visualAlert: boolean; doorHoldSec: number; voiceGuidance: boolean; highContrast: boolean; buzzerVolume: number; }
interface DoorControl { state: DoorState; holdTimer: number | null; }

const defaultSettings = (): DeviceSettings => ({
  sensitivity: 3, autoSync: true, autoSyncInterval: 30,
  antiPassback: false, dualAuth: false, verifyMode: 'fingerprint',
  doorOpenTime: 3, alarmOnFail: true,
});

const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];

// ══════════════════════════════════════════════════════════════════════════════
export default function HRDevices() {
  const { devices, employees, attendance, assignments, shifts,
    syncDevice, addDevice, updateDevice, removeDevice, addManualAttendance } = useHR();

  const today      = new Date().toISOString().split('T')[0];
  const activeEmps = useMemo(() => employees.filter(e => e.status === 'active'), [employees]);

  // ── slide-over panel ──────────────────────────────────────────────────────
  const [panel,   setPanel]   = useState<'add' | 'edit' | null>(null);
  const [editing, setEditing] = useState<FingerprintDevice | null>(null);
  const [syncLog, setSyncLog] = useState<Record<number, { count: number; time: string }>>({});

  // ── demo tester ───────────────────────────────────────────────────────────
  const [testerOpen,   setTesterOpen]   = useState(false);
  const [testerDevice, setTesterDevice] = useState(0);
  const [testerDate,   setTesterDate]   = useState(today);
  const [punchMode,    setPunchMode]    = useState<PunchMode>('fullday');
  const [selectedEmps, setSelectedEmps] = useState<Set<number>>(new Set());
  const [empOverrides, setEmpOverrides] = useState<Record<number, {
    checkIn: string; checkOut: string; status: 'present' | 'late' | 'absent' | 'on_leave' | 'half_day';
  }>>({});
  const [punchResults, setPunchResults] = useState<{ name: string; status: string; checkIn: string; checkOut: string }[]>([]);
  const [punching,     setPunching]     = useState(false);
  const [punchDone,    setPunchDone]    = useState(false);

  // ── [F1] health / diagnostics ─────────────────────────────────────────────
  const [pingResults, setPingResults] = useState<Record<number, PingResult[]>>({});
  const [pinging,     setPinging]     = useState<Record<number, boolean>>({});
  const [uptimeMap,   setUptimeMap]   = useState<Record<number, number>>({});

  useEffect(() => {
    const u: Record<number, number> = {};
    devices.forEach(d => { u[d.id] = d.status === 'online' ? randInt(85, 99) : randInt(10, 60); });
    setUptimeMap(u);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devices.length]);

  const pingDevice = (devId: number) => {
    setPinging(p => ({ ...p, [devId]: true }));
    [120, 280, 450].forEach((delay, i, arr) => {
      setTimeout(() => {
        const ok      = Math.random() > 0.25;
        const latency = ok ? randInt(4, 80) : null;
        setPingResults(p => ({ ...p, [devId]: [...(p[devId] ?? []).slice(-19), { ts: fmtTime(new Date()), latency, ok }] }));
        if (i === arr.length - 1) setPinging(p => ({ ...p, [devId]: false }));
      }, delay * (i + 1));
    });
  };

  // ── [F2] enrolled employees ───────────────────────────────────────────────
  const [enrolledMap,    setEnrolledMap]    = useState<Record<number, Set<number>>>({});
  const [enrollSearches, setEnrollSearches] = useState<Record<number, string>>({});

  const getEnrolled  = (devId: number) => enrolledMap[devId] ?? new Set<number>();
  const toggleEnroll = (devId: number, empId: number) => {
    setEnrolledMap(prev => {
      const cur = new Set(prev[devId] ?? []);
      cur.has(empId) ? cur.delete(empId) : cur.add(empId);
      return { ...prev, [devId]: cur };
    });
  };
  const enrollAll = (devId: number) =>
    setEnrolledMap(prev => ({ ...prev, [devId]: new Set(activeEmps.map(e => e.id)) }));

  // ── [F3] activity timeline ────────────────────────────────────────────────
  const [activityLog,    setActivityLog]    = useState<ActivityLog[]>([]);
  const [activityFilter, setActivityFilter] = useState<'all' | 'check-in' | 'check-out'>('all');

  const generateActivityLog = () => {
    if (!devices.length || !activeEmps.length) return;
    const entries: ActivityLog[] = Array.from({ length: 20 }, (_, i) => {
      const emp = activeEmps[i % activeEmps.length];
      const dev = devices[i % devices.length];
      const ts  = new Date(Date.now() - randInt(1, 180) * 60000);
      return {
        ts: ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        deviceId: dev.id, deviceName: dev.name, empName: emp.name,
        type:   randFrom(['check-in', 'check-out'] as const),
        status: randFrom(['present', 'present', 'present', 'late']),
      };
    });
    setActivityLog(entries.sort((a, b) => b.ts.localeCompare(a.ts)));
  };

  // ── [F4] bulk sync ────────────────────────────────────────────────────────
  const [bulkSyncing,  setBulkSyncing]  = useState(false);
  const [bulkProgress, setBulkProgress] = useState<Record<number, 'pending' | 'syncing' | 'done' | 'failed'>>({});

  const bulkSyncAll = () => {
    if (!devices.length) return;
    setBulkSyncing(true);
    const init: Record<number, 'pending'> = {};
    devices.forEach(d => { init[d.id] = 'pending'; });
    setBulkProgress(init);
    devices.forEach((d, i) => {
      setTimeout(() => {
        setBulkProgress(p => ({ ...p, [d.id]: 'syncing' }));
        setTimeout(() => {
          const ok = Math.random() > 0.15;
          setBulkProgress(p => ({ ...p, [d.id]: ok ? 'done' : 'failed' }));
          if (ok) syncDevice(d.id);
          if (i === devices.length - 1) setTimeout(() => setBulkSyncing(false), 600);
        }, randInt(600, 1800));
      }, i * 400);
    });
  };

  // ── [F5] device settings ──────────────────────────────────────────────────
  const [deviceSettings, setDeviceSettings] = useState<Record<number, DeviceSettings>>({});
  const [settingsSaved,  setSettingsSaved]  = useState<Record<number, boolean>>({});

  const getSettings = (devId: number): DeviceSettings => deviceSettings[devId] ?? defaultSettings();
  const updSetting  = (devId: number, k: keyof DeviceSettings, v: any) =>
    setDeviceSettings(p => ({ ...p, [devId]: { ...getSettings(devId), [k]: v } }));
  const saveSettings = (devId: number) => {
    setSettingsSaved(p => ({ ...p, [devId]: true }));
    setTimeout(() => setSettingsSaved(p => ({ ...p, [devId]: false })), 2000);
  };

  // ── [F6] enrollment simulator ─────────────────────────────────────────────
  const [enrollDevice,  setEnrollDevice]  = useState(0);
  const [enrollEmp,     setEnrollEmp]     = useState(0);
  const [enrollHand,    setEnrollHand]    = useState<'right' | 'left'>('right');
  const [enrollFinger,  setEnrollFinger]  = useState(1);
  const [enrollStep,    setEnrollStep]    = useState<EnrollStep>('idle');
  const [enrollAttempts,setEnrollAttempts]= useState(0);
  const [enrollLog,     setEnrollLog]     = useState<string[]>([]);
  const enrollTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // ── [NEW FEATURE 1] Device type (fingerprint / face / hybrid) ───────────
  const [deviceTypes, setDeviceTypes] = useState<Record<number, DeviceType>>({});
  const getDeviceType = (devId: number): DeviceType => deviceTypes[devId] ?? 'fingerprint';

  // ── [NEW FEATURE 2] Access Schedules ────────────────────────────────────
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const defaultSlots = (): AccessSlot[] =>
    DAYS.map(day => ({ day, from: '06:00', to: '22:00', enabled: day !== 'Sun' }));
  const [accessSchedules, setAccessSchedules] = useState<Record<number, AccessSlot[]>>({});
  const [scheduleSaved, setScheduleSaved] = useState<Record<number, boolean>>({});
  const getSchedule = (devId: number): AccessSlot[] => accessSchedules[devId] ?? defaultSlots();
  const saveSchedule = (devId: number, slots: AccessSlot[]) => {
    setAccessSchedules(p => ({ ...p, [devId]: slots }));
    setScheduleSaved(p => ({ ...p, [devId]: true }));
    setTimeout(() => setScheduleSaved(p => ({ ...p, [devId]: false })), 2000);
  };

  // ── [NEW FEATURE 3] Tamper & Security Alerts ────────────────────────────
  const [tamperAlerts, setTamperAlerts] = useState<TamperAlert[]>([]);
  const TAMPER_TYPES = [
    { type: 'Anti-tamper triggered',       severity: 'high'   as const },
    { type: 'Forced door open',            severity: 'high'   as const },
    { type: 'Repeated auth failure (5x)',  severity: 'medium' as const },
    { type: 'Device cover removed',        severity: 'high'   as const },
    { type: 'Unknown card presented',      severity: 'low'    as const },
    { type: 'Power interruption',          severity: 'medium' as const },
  ];
  const generateTamperAlerts = () => {
    if (!devices.length) return;
    const alerts: TamperAlert[] = Array.from({ length: 12 }, (_, i) => {
      const dev  = devices[i % devices.length];
      const evt  = TAMPER_TYPES[i % TAMPER_TYPES.length];
      const minsAgo = randInt(1, 480);
      const d = new Date(Date.now() - minsAgo * 60000);
      return { ts: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), deviceId: dev.id, deviceName: dev.name, type: evt.type, severity: evt.severity };
    });
    setTamperAlerts(alerts.sort((a, b) => b.ts.localeCompare(a.ts)));
  };

  // ── [NEW FEATURE 4] Firmware Info ───────────────────────────────────────
  const MODELS: Record<DeviceType, string[]> = {
    fingerprint: ['ZKTeco K40', 'ZKTeco F18', 'Suprema BioLite N2'],
    face:        ['ZKTeco SpeedFace-V5L', 'ZKTeco UFace 800', 'Hikvision DS-K1T671'],
    hybrid:      ['ZKTeco ProFace X', 'ZKTeco MultiBio 800-H', 'Anviz FacePass 7'],
  };
  const [firmwareMap, setFirmwareMap] = useState<Record<number, FirmwareInfo>>({});
  const [firmwareUpdating, setFirmwareUpdating] = useState<Record<number, boolean>>({});
  const getFirmware = (devId: number, type: DeviceType): FirmwareInfo => {
    if (firmwareMap[devId]) return firmwareMap[devId];
    const models = MODELS[type];
    return {
      model: models[devId % models.length],
      serial: `SN-${String(devId).padStart(4, '0')}-${randInt(1000, 9999)}`,
      firmware: `V${randInt(6, 9)}.${randInt(0, 9)}.${randInt(10, 99)}`,
      capacity: { fingers: 3000, faces: type !== 'fingerprint' ? 1000 : 0, cards: 10000, records: 100000 },
      usedFingers: randInt(20, 250), usedFaces: type !== 'fingerprint' ? randInt(5, 80) : 0,
      usedCards: randInt(0, 200), usedRecords: randInt(500, 20000),
    };
  };
  const simulateFirmwareUpdate = (devId: number) => {
    setFirmwareUpdating(p => ({ ...p, [devId]: true }));
    setTimeout(() => {
      setFirmwareMap(p => ({ ...p, [devId]: { ...getFirmware(devId, getDeviceType(devId)), firmware: `V${randInt(9,10)}.0.${randInt(10,99)}` } }));
      setFirmwareUpdating(p => ({ ...p, [devId]: false }));
    }, 3000);
  };

  // ── [NEW FEATURE 5] Accessibility Settings ──────────────────────────────
  const defaultAccessibility = (): AccessibilitySettings => ({
    visualAlert: true, doorHoldSec: 5, voiceGuidance: false, highContrast: false, buzzerVolume: 50,
  });
  const [accessibilityMap, setAccessibilityMap] = useState<Record<number, AccessibilitySettings>>({});
  const [accessibilitySaved, setAccessibilitySaved] = useState<Record<number, boolean>>({});
  const getAccessibility = (devId: number): AccessibilitySettings => accessibilityMap[devId] ?? defaultAccessibility();
  const saveAccessibility = (devId: number, a: AccessibilitySettings) => {
    setAccessibilityMap(p => ({ ...p, [devId]: a }));
    setAccessibilitySaved(p => ({ ...p, [devId]: true }));
    setTimeout(() => setAccessibilitySaved(p => ({ ...p, [devId]: false })), 2000);
  };

  // ── [NEW FEATURE 6] Remote Door Control ─────────────────────────────────
  const [doorControls, setDoorControls] = useState<Record<number, DoorControl>>({});
  const [holdCountdown, setHoldCountdown] = useState<Record<number, number>>({});
  const getDoor = (devId: number): DoorControl => doorControls[devId] ?? { state: 'locked', holdTimer: null };
  const remoteDoorAction = (devId: number, action: 'open' | 'lock' | 'unlock' | 'hold') => {
    if (action === 'open') {
      setDoorControls(p => ({ ...p, [devId]: { state: 'open', holdTimer: null } }));
      setTimeout(() => setDoorControls(p => ({ ...p, [devId]: { state: 'locked', holdTimer: null } })), 4000);
    } else if (action === 'lock') {
      setDoorControls(p => ({ ...p, [devId]: { state: 'locked', holdTimer: null } }));
    } else if (action === 'unlock') {
      setDoorControls(p => ({ ...p, [devId]: { state: 'unlocked', holdTimer: null } }));
    } else {
      const sec = getAccessibility(devId).doorHoldSec || 10;
      setDoorControls(p => ({ ...p, [devId]: { state: 'held', holdTimer: sec } }));
      setHoldCountdown(p => ({ ...p, [devId]: sec }));
      const interval = setInterval(() => {
        setHoldCountdown(p => {
          const next = (p[devId] ?? 1) - 1;
          if (next <= 0) {
            clearInterval(interval);
            setDoorControls(pp => ({ ...pp, [devId]: { state: 'locked', holdTimer: null } }));
            return { ...p, [devId]: 0 };
          }
          return { ...p, [devId]: next };
        });
      }, 1000);
    }
  };

  const resetEnroll = () => {
    enrollTimers.current.forEach(clearTimeout);
    setEnrollStep('idle'); setEnrollLog([]); setEnrollAttempts(0);
  };

  const startEnrollment = () => {
    enrollTimers.current.forEach(clearTimeout);
    const log: string[] = [];
    const push = (msg: string) => { log.push(msg); setEnrollLog([...log]); };
    setEnrollLog([]); setEnrollAttempts(0); setEnrollStep('scanning1');

    const t1 = setTimeout(() => push('📡 Device connected — ready to scan'), 400);
    const t2 = setTimeout(() => push('👆 Scan 1 of 3 — place finger on sensor…'), 900);
    const t3 = setTimeout(() => {
      if (Math.random() > 0.2) { push('✅ Scan 1 captured (quality: good)'); setEnrollStep('scanning2'); }
      else { push('⚠️ Scan 1 poor quality — retrying…'); setEnrollAttempts(a => a + 1); }
    }, 2000);
    const t4 = setTimeout(() => push('👆 Scan 2 of 3 — place finger again…'), 2800);
    const t5 = setTimeout(() => { push('✅ Scan 2 captured (quality: excellent)'); setEnrollStep('scanning3'); }, 3800);
    const t6 = setTimeout(() => push('👆 Scan 3 of 3 — final scan…'), 4400);
    const t7 = setTimeout(() => {
      if (Math.random() > 0.1) { push('✅ Scan 3 captured'); setEnrollStep('processing'); push('⚙️  Processing fingerprint template…'); }
      else { push('❌ Scan 3 failed — quality too low'); setEnrollStep('failed'); }
    }, 5400);
    const t8 = setTimeout(() => {
      if (Math.random() > 0.08) {
        push('🔐 Template generated — uploading to device…');
        setEnrollStep('done');
        push('✅ Enrollment complete! Employee registered on device.');
        if (enrollDevice && enrollEmp) {
          setEnrolledMap(prev => {
            const cur = new Set(prev[enrollDevice] ?? []);
            cur.add(enrollEmp);
            return { ...prev, [enrollDevice]: cur };
          });
        }
      } else { push('❌ Template generation failed — please retry.'); setEnrollStep('failed'); }
    }, 6600);
    enrollTimers.current = [t1, t2, t3, t4, t5, t6, t7, t8];
  };

  // ── misc helpers ──────────────────────────────────────────────────────────
  const [testDeviceCreating, setTestDeviceCreating] = useState(false);
  const createTestDevice = () => {
    setTestDeviceCreating(true);
    const idx = devices.length + 1;
    addDevice({
      name: `Test Device ${idx}`, deviceId: `ZK-TEST-${String(idx).padStart(3,'0')}`,
      ip: `10.0.0.${idx}`, port: 4370 + idx - 1, branch: 'Test Branch',
      location: ['Main Entrance','Back Office','Staff Room','Server Room'][idx % 4],
      timezone: 'Africa/Addis_Ababa', status: 'online' as const,
      employeeCount: activeEmps.length, lastSync: new Date().toISOString(),
    });
    setTimeout(() => setTestDeviceCreating(false), 1200);
  };

  const handleSync = (deviceId: number) => {
    syncDevice(deviceId);
    setTimeout(() => setSyncLog(prev => ({ ...prev, [deviceId]: { count: activeEmps.length, time: new Date().toLocaleTimeString() } })), 2600);
  };

  const defaultOverride = (empId: number) => {
    if (empOverrides[empId]) return empOverrides[empId];
    const shiftAss  = assignments.find(a => a.employeeId === empId && a.date === testerDate);
    const shiftData = shiftAss ? shifts.find(s => s.id === shiftAss.shiftId) : null;
    const ci = punchMode === 'checkin' ? nowHHMM() : (shiftData?.startTime ?? '08:00');
    return { checkIn: ci, checkOut: shiftData?.endTime ?? '17:00', status: 'present' as const };
  };

  const toggleEmp = (id: number) => setSelectedEmps(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selectAll = () => setSelectedEmps(new Set(activeEmps.filter(e => !attendance.some(a => a.employeeId === e.id && a.date === testerDate)).map(e => e.id)));
  const clearSel  = () => setSelectedEmps(new Set());

  const punchIn = () => {
    if (!selectedEmps.size) return;
    setPunching(true); setPunchDone(false);
    const results: typeof punchResults = [];
    selectedEmps.forEach(empId => {
      const emp = employees.find(e => e.id === empId);
      if (!emp) return;
      const ov        = { ...defaultOverride(empId), ...(empOverrides[empId] ?? {}) };
      const shiftAss  = assignments.find(a => a.employeeId === empId && a.date === testerDate);
      const shiftData = shiftAss ? shifts.find(s => s.id === shiftAss.shiftId) : null;
      const noTime    = ov.status === 'absent' || ov.status === 'on_leave';
      const ci: string | null = noTime ? null : ov.checkIn;
      const co: string | null = noTime ? null : (punchMode === 'checkin' ? null : ov.checkOut);
      const isSplit   = !noTime && shiftData?.splitSession && punchMode === 'fullday';
      const lunchOut: string | null = isSplit ? (shiftData?.lunchStart ?? '12:00') : null;
      const lunchIn:  string | null = isSplit ? (shiftData?.lunchEnd   ?? '13:00') : null;
      let workingHours = 0, overtime = 0, lateMinutes = 0;
      if (!noTime && shiftData) {
        const [sH,sM] = shiftData.startTime.split(':').map(Number);
        const [eH,eM] = shiftData.endTime.split(':').map(Number);
        const durMins = (eH*60+eM)<(sH*60+sM) ? (eH*60+eM+1440-sH*60-sM) : (eH*60+eM-sH*60-sM);
        let shiftNet: number;
        if (shiftData.splitSession && lunchOut && lunchIn) {
          const [loh,lom]=lunchOut.split(':').map(Number); const [lih,lim]=lunchIn.split(':').map(Number);
          shiftNet = (Math.max(0,(loh*60+lom)-(sH*60+sM))+Math.max(0,eH*60+eM-(lih*60+lim)))/60;
        } else { shiftNet = Math.max(0,durMins-(shiftData.breakMinutes??0))/60; }
        if (punchMode==='fullday') workingHours = Math.round((ov.status==='half_day'?shiftNet/2:shiftNet)*100)/100;
        if (ci) { const [h,m]=ci.split(':').map(Number); lateMinutes=Math.max(0,h*60+m-sH*60-sM); }
        if (co&&punchMode==='fullday') {
          const [h,m]=co.split(':').map(Number); let diff=h*60+m-eH*60-eM;
          if (diff<-720) diff+=1440; if (diff>720) diff-=1440;
          overtime = diff>0 ? Math.round(diff/60*100)/100 : 0;
        }
      } else if (!noTime&&ci&&co) {
        const [h1,m1]=ci.split(':').map(Number); const [h2,m2]=co.split(':').map(Number);
        const rawMins=(h2*60+m2)<(h1*60+m1)?(h2*60+m2+1440-h1*60-m1):(h2*60+m2-h1*60-m1);
        workingHours=Math.round(rawMins/60*100)/100;
        overtime=Math.max(0,Math.round((workingHours-8)*100)/100);
      }
      addManualAttendance({
        employeeId: empId, employeeName: emp.name, department: emp.departmentName,
        date: testerDate, checkIn: ci, checkOut: co, lunchOut, lunchIn,
        workingHours, lateMinutes, earlyDepartureMinutes: 0, overtime,
        status: ov.status, source: 'fingerprint',
        note: `Demo ${punchMode} · device ${testerDevice||'tester'} · ${new Date().toLocaleTimeString()}`,
        edited: false,
      });
      results.push({ name: emp.name, status: ov.status, checkIn: ov.checkIn, checkOut: co??'' });
    });
    setTimeout(() => { setPunchResults(results); setPunching(false); setPunchDone(true); }, 800);
  };

  const statusMeta: Record<string,{icon:React.ReactNode;cls:string}> = {
    online:  { icon:<FaWifi className="text-xs"/>,               cls:'bg-emerald-100 text-emerald-700' },
    offline: { icon:<FaExclamationTriangle className="text-xs"/>, cls:'bg-red-100 text-red-600'        },
    syncing: { icon:<FaSync className="text-xs animate-spin"/>,  cls:'bg-blue-100 text-blue-700'       },
  };

  // ── toggle helper ─────────────────────────────────────────────────────────
  const Toggle = ({ on, onToggle, danger = false }: { on: boolean; onToggle: () => void; danger?: boolean }) => (
    <button onClick={onToggle}
      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${on ? (danger ? 'bg-red-400' : 'bg-accent') : 'bg-gray-300'}`}>
      <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-all ${on ? 'right-0.5' : 'left-0.5'}`} />
    </button>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
            <h1 className="font-primary text-3xl text-gray-900">Fingerprint Devices</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button onClick={bulkSyncAll} disabled={bulkSyncing || !devices.length}
              className="flex items-center gap-2 border border-gray-200 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:border-accent hover:text-accent transition-all disabled:opacity-50">
              <FaLayerGroup className="text-[10px]" />
              {bulkSyncing ? 'Syncing All…' : 'Sync All Devices'}
            </button>
            <button onClick={createTestDevice} disabled={testDeviceCreating}
              className={`flex items-center gap-2 border-2 border-dashed font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl transition-all disabled:opacity-60
                ${testDeviceCreating ? 'border-emerald-400 text-emerald-600 bg-emerald-50' : 'border-accent text-accent hover:bg-accent hover:text-white hover:border-accent'}`}>
              {testDeviceCreating
                ? <><FaCheckCircle className="text-[10px] animate-pulse" /> Creating…</>
                : <><FaServer className="text-[10px]" /> Create Test Device</>}
            </button>
            <button onClick={() => { setEditing(null); setPanel('add'); }}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors shadow-lg">
              <FaPlus /> Add Device
            </button>
          </div>
        </div>

        {/* stats */}
        <div className="flex gap-3 mt-4 flex-wrap">
          {[
            { l:'Total Devices',  v: devices.length,                                 c:'text-white'        },
            { l:'Online',         v: devices.filter(d=>d.status==='online').length,   c:'text-emerald-400'  },
            { l:'Offline',        v: devices.filter(d=>d.status==='offline').length,  c:'text-red-400'      },
            { l:'Employees Reg.', v: employees.filter(e=>e.fingerprintId).length,     c:'text-accent'       },
            { l:'Total Enrolled', v: Object.values(enrolledMap).reduce((s,x)=>s+x.size,0), c:'text-purple-500' },
          ].map(s => (
            <div key={s.l} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
              <p className={`font-primary text-xl ${s.c}`}>{s.v}</p>
              <p className="text-gray-400 text-[9px] font-tertiary uppercase tracking-[1px]">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-6">

        {/* demo notice */}
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 text-xs text-blue-700">
          <FaFingerprint className="text-blue-400 text-sm shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold mb-0.5">Demo Mode — Simulated ZKTeco Devices</p>
            <p className="text-blue-600">All sync, ping and enrollment actions are simulated locally. Use the panels below to manage devices, enroll employees, run diagnostics and configure settings.</p>
          </div>
        </div>

        {/* ── [F4] Bulk sync progress bar ── */}
        {Object.keys(bulkProgress).length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="font-primary text-base text-gray-800 mb-3 flex items-center gap-2">
              <FaLayerGroup className="text-accent" /> Bulk Sync Progress
            </p>
            <div className="space-y-2">
              {devices.map(d => {
                const s = bulkProgress[d.id];
                return (
                  <div key={d.id} className="flex items-center gap-3 text-sm">
                    <div className="w-36 truncate text-gray-700 text-xs font-medium">{d.name}</div>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-700 ${
                        s==='done'    ? 'w-full bg-emerald-400' :
                        s==='syncing' ? 'w-3/4 bg-accent animate-pulse' :
                        s==='failed'  ? 'w-full bg-red-400' : 'w-0'}`} />
                    </div>
                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] w-14 text-right ${
                      s==='done'?'text-emerald-600':s==='failed'?'text-red-500':s==='syncing'?'text-accent':'text-gray-400'}`}>
                      {s??'pending'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Device cards ─────────────────────────────────────────────────── */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {devices.map(d => {
            const meta      = statusMeta[d.status];
            const enrolled  = getEnrolled(d.id).size;
            return (
              <div key={d.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className={`px-5 py-4 flex items-center justify-between ${d.status==='online'?'bg-emerald-50':d.status==='syncing'?'bg-blue-50':'bg-red-50'}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                      <FaServer className="text-accent text-base" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{d.name}</p>
                      <p className="text-xs text-gray-500">{d.deviceId}</p>
                    </div>
                  </div>
                  <span className={`flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full ${meta.cls}`}>
                    {meta.icon} {d.status}
                  </span>
                </div>
                <div className="px-5 py-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">IP / Port</span><span className="font-medium">{d.ip}:{d.port}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Location</span><span className="font-medium">{d.location}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Uptime</span>
                    <span className={`text-xs font-medium ${(uptimeMap[d.id]??0)>=80?'text-emerald-600':'text-orange-500'}`}>{uptimeMap[d.id]??'--'}%</span>
                  </div>
                  <div className="flex justify-between"><span className="text-gray-500">Enrolled</span>
                    <span className="text-xs font-medium text-purple-600">{enrolled} employees</span>
                  </div>
                  <div className="flex justify-between"><span className="text-gray-500">Last Sync</span>
                    <span className="text-xs text-gray-400">{d.lastSync?new Date(d.lastSync).toLocaleString():'Never'}</span>
                  </div>
                </div>
                <div className="px-5 pb-4 flex flex-col gap-2">
                  <button onClick={() => handleSync(d.id)} disabled={d.status==='syncing'}
                    className="flex items-center justify-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[1px] text-[10px] py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                    <FaSync className={d.status==='syncing'?'animate-spin':''} />
                    {d.status==='syncing'?'Syncing…':'Demo Sync Now'}
                  </button>
                  {syncLog[d.id] && d.status!=='syncing' && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs text-emerald-700 space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold"><FaCheckCircle className="text-[10px]" /> Synced at {syncLog[d.id].time}</div>
                      <div className="flex gap-3 text-[10px] font-tertiary uppercase tracking-[1px]">
                        <span className="flex items-center gap-1 text-emerald-600"><FaUserCheck className="text-[9px]"/>{attendance.filter(a=>a.date===today&&a.status==='present').length} present</span>
                        <span className="flex items-center gap-1 text-orange-500"><FaClock className="text-[9px]"/>{attendance.filter(a=>a.date===today&&a.status==='late').length} late</span>
                        <span className="flex items-center gap-1 text-red-500"><FaUserTimes className="text-[9px]"/>{attendance.filter(a=>a.date===today&&a.status==='absent').length} absent</span>
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => { setEditing(d); setPanel('edit'); }}
                      className="flex-1 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 py-1.5 hover:text-accent hover:border-accent transition-colors">
                      <FaEdit className="text-xs" />
                    </button>
                    <button onClick={() => { if(confirm('Delete this device?')) removeDevice(d.id); }}
                      className="flex-1 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 py-1.5 hover:text-red-500 hover:border-red-200 transition-colors">
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {devices.length === 0 && (
            <div className="col-span-3 text-center py-16 text-gray-300">
              <FaServer className="text-5xl mx-auto mb-3 opacity-30" />
              <p className="text-sm">No devices yet — click <b>Add Device</b> or <b>Create Test Device</b></p>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            FEATURE 1 — Health / Diagnostics
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Device Health & Diagnostics" subtitle="Ping test · latency chart · uptime · connection log" icon={<FaHeartbeat />}>
          {devices.length === 0
            ? <p className="text-center py-8 text-gray-300 text-sm">No devices to diagnose.</p>
            : (
              <div className="p-5 grid sm:grid-cols-2 gap-5">
                {devices.map(d => {
                  const pings = pingResults[d.id] ?? [];
                  const okPings = pings.filter(p => p.ok);
                  const avgLatency = okPings.length ? okPings.reduce((s,p)=>s+(p.latency??0),0)/okPings.length : 0;
                  const successRate = pings.length ? Math.round(okPings.length/pings.length*100) : null;
                  const uptime = uptimeMap[d.id] ?? '--';
                  return (
                    <div key={d.id} className="border border-gray-100 rounded-2xl overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <FaNetworkWired className="text-accent text-sm" />
                          <span className="font-medium text-gray-800 text-sm">{d.name}</span>
                          <span className="text-[9px] text-gray-400 font-tertiary">{d.ip}:{d.port}</span>
                        </div>
                        <button onClick={() => pingDevice(d.id)} disabled={pinging[d.id]}
                          className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] bg-accent text-white px-3 py-1.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50">
                          {pinging[d.id]
                            ? <><FaSync className="animate-spin text-[9px]" /> Pinging…</>
                            : <><FaBolt className="text-[9px]" /> Ping Test</>}
                        </button>
                      </div>
                      <div className="p-4 space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { label:'Uptime', value:`${uptime}%`, good: (typeof uptime==='number'?uptime:0)>=80 },
                            { label:'Avg Latency', value: okPings.length?`${Math.round(avgLatency)}ms`:'--', good: okPings.length>0&&avgLatency<30 },
                            { label:'Success', value: successRate===null?'--':`${successRate}%`, good: successRate!==null&&successRate>=90 },
                          ].map(m => (
                            <div key={m.label} className="bg-gray-50 rounded-xl p-2.5 text-center">
                              <p className={`font-primary text-lg ${m.good?'text-emerald-500':'text-orange-500'}`}>{m.value}</p>
                              <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px]">{m.label}</p>
                            </div>
                          ))}
                        </div>
                        {pings.length === 0
                          ? <div className="bg-gray-50 rounded-xl p-4 text-center text-[11px] text-gray-400">Click <b>Ping Test</b> to run diagnostics</div>
                          : (
                            <div className="bg-gray-900 rounded-xl p-3 max-h-28 overflow-y-auto font-mono text-[10px] space-y-0.5">
                              {pings.slice(-10).map((p,i)=>(
                                <div key={i} className={p.ok?'text-emerald-400':'text-red-400'}>
                                  <span className="text-gray-500 mr-2">{p.ts}</span>
                                  {p.ok?`Reply from ${d.ip}: time=${p.latency}ms TTL=128`:`Request timeout for ${d.ip}`}
                                </div>
                              ))}
                            </div>
                          )}
                        {okPings.length > 0 && (
                          <div className="flex items-end gap-0.5 h-8">
                            {pings.slice(-15).map((p,i)=>{
                              const h = p.ok&&p.latency ? Math.max(4,Math.min(32,p.latency/2)) : 4;
                              return <div key={i} className={`flex-1 rounded-sm ${p.ok?'bg-accent/60':'bg-red-300'}`} style={{height:h}} title={p.ok?`${p.latency}ms`:'timeout'}/>;
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            FEATURE 2 — Enrolled employees per device
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Employee Enrollment per Device" subtitle="Enroll or unenroll employees — click to toggle" icon={<FaUserCheck />}>
          {devices.length === 0
            ? <p className="text-center py-8 text-gray-300 text-sm">No devices yet.</p>
            : (
              <div className="divide-y divide-gray-100">
                {devices.map(d => {
                  const enrolled = getEnrolled(d.id);
                  const search   = enrollSearches[d.id] ?? '';
                  const filtered = activeEmps.filter(e =>
                    e.name.toLowerCase().includes(search.toLowerCase()) ||
                    (e.departmentName ?? '').toLowerCase().includes(search.toLowerCase())
                  );
                  return (
                    <div key={d.id} className="p-5">
                      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <FaServer className="text-accent text-sm" />
                          <span className="font-medium text-gray-800">{d.name}</span>
                          <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-600">
                            {enrolled.size} enrolled
                          </span>
                        </div>
                        <div className="flex gap-2 items-center flex-wrap">
                          <input value={search}
                            onChange={e => setEnrollSearches(p=>({...p,[d.id]:e.target.value}))}
                            placeholder="Search employee…"
                            className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-accent w-40" />
                          <button onClick={() => enrollAll(d.id)}
                            className="text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors">
                            Enroll All
                          </button>
                          <button onClick={() => setEnrolledMap(p=>({...p,[d.id]:new Set()}))}
                            className="text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 border border-gray-200 text-gray-500 rounded-xl hover:border-red-300 hover:text-red-500 transition-colors">
                            Clear All
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                        {filtered.map(emp => {
                          const isEnrolled = enrolled.has(emp.id);
                          return (
                            <div key={emp.id}
                              onClick={() => toggleEnroll(d.id, emp.id)}
                              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 cursor-pointer transition-all
                                ${isEnrolled?'border-accent bg-accent/5':'border-gray-100 hover:border-gray-300'}`}>
                              <div className="w-7 h-7 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0 overflow-hidden">
                                {emp.photo?<img src={emp.photo} alt="" className="w-full h-full object-cover"/>:emp.name.charAt(0)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-gray-800 truncate">{emp.name}</p>
                                <p className="text-[9px] text-gray-400 truncate">{emp.departmentName}</p>
                              </div>
                              {isEnrolled
                                ? <FaFingerprint className="text-accent text-xs shrink-0" />
                                : <FaUserPlus className="text-gray-300 text-xs shrink-0" />}
                            </div>
                          );
                        })}
                        {filtered.length === 0 && <p className="text-xs text-gray-400 col-span-3 py-4 text-center">No employees match.</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            FEATURE 3 — Activity Timeline
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Recent Activity Timeline" subtitle="Live punch-log across all devices" icon={<FaHistory />}>
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex gap-1.5">
                {(['all','check-in','check-out'] as const).map(f=>(
                  <button key={f} onClick={()=>setActivityFilter(f)}
                    className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-xl transition-colors
                      ${activityFilter===f?'bg-accent text-white':'border border-gray-200 text-gray-500 hover:border-accent hover:text-accent'}`}>
                    {f==='all'?'All':f==='check-in'?'Check-Ins':'Check-Outs'}
                  </button>
                ))}
              </div>
              <button onClick={generateActivityLog}
                className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] border border-gray-200 px-3 py-1.5 rounded-xl text-gray-500 hover:border-accent hover:text-accent transition-colors">
                <FaSync className="text-[9px]" /> Generate Demo Log
              </button>
            </div>
            {activityLog.length === 0
              ? (
                <div className="text-center py-10 text-gray-300">
                  <FaListAlt className="text-4xl mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Click <b>Generate Demo Log</b> to populate the timeline</p>
                </div>
              )
              : (
                <div className="space-y-1.5 max-h-72 overflow-y-auto">
                  {activityLog
                    .filter(a => activityFilter==='all' || a.type===activityFilter)
                    .map((a,i)=>(
                      <div key={i} className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${a.type==='check-in'?'bg-emerald-100':'bg-blue-100'}`}>
                          {a.type==='check-in'
                            ? <FaSignInAlt className="text-emerald-600 text-[10px]"/>
                            : <FaSignOutAlt className="text-blue-600 text-[10px]"/>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-gray-800">{a.empName}</p>
                          <p className="text-[9px] text-gray-400">{a.deviceName}</p>
                        </div>
                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${
                          a.status==='present'?'bg-emerald-100 text-emerald-700':
                          a.status==='late'   ?'bg-orange-100 text-orange-600':'bg-gray-100 text-gray-500'}`}>
                          {a.status}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono shrink-0">{a.ts}</span>
                      </div>
                    ))}
                </div>
              )}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            FEATURE 5 — Device Settings
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Device Settings" subtitle="Sensitivity · auto-sync · anti-passback · door · auth mode" icon={<FaCog />}>
          {devices.length === 0
            ? <p className="text-center py-8 text-gray-300 text-sm">No devices.</p>
            : (
              <div className="divide-y divide-gray-100">
                {devices.map(d => {
                  const s    = getSettings(d.id);
                  const saved= settingsSaved[d.id];
                  const upd  = (k: keyof DeviceSettings, v: any) => updSetting(d.id, k, v);
                  return (
                    <div key={d.id} className="p-5 space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <FaServer className="text-accent text-sm"/>
                          <span className="font-medium text-gray-800">{d.name}</span>
                        </div>
                        <button onClick={() => saveSettings(d.id)}
                          className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-4 py-2 rounded-xl transition-all
                            ${saved?'bg-emerald-500 text-white':'bg-accent text-white hover:bg-accent-hover'}`}>
                          {saved?<><FaCheckCircle className="text-[9px]"/> Saved!</>:<><FaCloudUploadAlt className="text-[9px]"/> Save Settings</>}
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Sensitivity slider */}
                        <div>
                          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">
                            Fingerprint Sensitivity — level {s.sensitivity}
                          </label>
                          <input type="range" min={1} max={5} value={s.sensitivity}
                            onChange={e => upd('sensitivity', Number(e.target.value))}
                            className="w-full accent-accent" />
                          <div className="flex justify-between text-[9px] text-gray-400 mt-0.5">
                            <span>Low</span><span>High</span>
                          </div>
                        </div>
                        {/* Door open time */}
                        <div>
                          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Door Open Time (sec)</label>
                          <input type="number" min={1} max={30} value={s.doorOpenTime}
                            onChange={e => upd('doorOpenTime', Number(e.target.value))} className={inputCls} />
                        </div>
                        {/* Verify mode */}
                        <div>
                          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Verify Mode</label>
                          <select value={s.verifyMode} onChange={e => upd('verifyMode', e.target.value)} className={inputCls}>
                            <option value="fingerprint">Fingerprint Only</option>
                            <option value="card">Card Only</option>
                            <option value="pin">PIN Only</option>
                            <option value="finger+pin">Fingerprint + PIN</option>
                          </select>
                        </div>
                        {/* Auto sync toggle */}
                        <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                          <div>
                            <p className="text-xs font-medium text-gray-700">Auto Sync</p>
                            <p className="text-[9px] text-gray-400">Every {s.autoSyncInterval} min</p>
                          </div>
                          <Toggle on={s.autoSync} onToggle={() => upd('autoSync', !s.autoSync)} />
                        </div>
                        {/* Sync interval */}
                        {s.autoSync && (
                          <div>
                            <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Sync Interval (min)</label>
                            <input type="number" min={5} max={240} value={s.autoSyncInterval}
                              onChange={e => upd('autoSyncInterval', Number(e.target.value))} className={inputCls} />
                          </div>
                        )}
                        {/* Anti-passback */}
                        <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                          <div>
                            <p className="text-xs font-medium text-gray-700">Anti-Passback</p>
                            <p className="text-[9px] text-gray-400">Prevent double entry</p>
                          </div>
                          <Toggle on={s.antiPassback} onToggle={() => upd('antiPassback', !s.antiPassback)} />
                        </div>
                        {/* Dual auth */}
                        <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                          <div>
                            <p className="text-xs font-medium text-gray-700">Dual Authentication</p>
                            <p className="text-[9px] text-gray-400">Finger + PIN required</p>
                          </div>
                          <Toggle on={s.dualAuth} onToggle={() => upd('dualAuth', !s.dualAuth)} />
                        </div>
                        {/* Alarm on fail */}
                        <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                          <div>
                            <p className="text-xs font-medium text-gray-700">Alarm on Auth Fail</p>
                            <p className="text-[9px] text-gray-400">Buzzer on bad scan</p>
                          </div>
                          <Toggle on={s.alarmOnFail} onToggle={() => upd('alarmOnFail', !s.alarmOnFail)} danger />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            FEATURE 6 — Fingerprint Enrollment Simulator
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Fingerprint Enrollment Simulator" subtitle="Scan · template generation · upload to device" icon={<FaFingerprint />} accent>
          <div className="p-5 space-y-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <F label="Target Device">
                <select value={enrollDevice} onChange={e => { setEnrollDevice(Number(e.target.value)); resetEnroll(); }} className={inputCls}>
                  <option value={0}>— Select device —</option>
                  {devices.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </F>
              <F label="Employee">
                <select value={enrollEmp} onChange={e => { setEnrollEmp(Number(e.target.value)); resetEnroll(); }} className={inputCls}>
                  <option value={0}>— Select employee —</option>
                  {activeEmps.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </F>
              <F label="Hand">
                <div className="flex gap-1.5">
                  {(['right','left'] as const).map(h => (
                    <button key={h} onClick={() => setEnrollHand(h)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-[10px] font-tertiary uppercase tracking-[1px] transition-all
                        ${enrollHand===h?'border-accent bg-accent text-white':'border-gray-200 text-gray-500 hover:border-accent'}`}>
                      <FaHandPaper className={h==='left'?'scale-x-[-1]':''} /> {h}
                    </button>
                  ))}
                </div>
              </F>
              <F label="Finger">
                <select value={enrollFinger} onChange={e => setEnrollFinger(Number(e.target.value))} className={inputCls}>
                  {FINGERS.map((f,i) => <option key={i} value={i+1}>{f} ({enrollHand} hand)</option>)}
                </select>
              </F>
            </div>

            {/* Finger diagram */}
            <div className="flex items-end justify-center gap-2 py-2">
              {FINGERS.map((f,i) => {
                const active = enrollFinger === i+1;
                const sizes  = [26, 30, 34, 30, 26];
                const sz     = sizes[i];
                return (
                  <button key={i} onClick={() => setEnrollFinger(i+1)} className="flex flex-col items-center gap-1">
                    <div className={`rounded-full border-2 flex items-center justify-center transition-all
                      ${active?'border-accent bg-accent/10 shadow-md':'border-gray-200 bg-gray-50'}`}
                      style={{ width: sz, height: sz }}>
                      {active && <FaFingerprint className="text-accent" style={{fontSize: sz*0.4}} />}
                    </div>
                    <span className={`text-[8px] font-tertiary ${active?'text-accent font-semibold':'text-gray-400'}`}>{f[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Buttons */}
            <div className="flex gap-3">
              <button onClick={startEnrollment}
                disabled={!enrollDevice || !enrollEmp || ['scanning1','scanning2','scanning3','processing'].includes(enrollStep)}
                className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                <FaFingerprint />
                {['scanning1','scanning2','scanning3','processing'].includes(enrollStep) ? 'Scanning…' : 'Start Enrollment'}
              </button>
              <button onClick={resetEnroll}
                className="px-5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors flex items-center gap-1.5">
                <FaRedo className="text-[10px]" /> Reset
              </button>
            </div>

            {/* Step progress */}
            {enrollStep !== 'idle' && (
              <div className="flex items-center gap-2">
                {(['scanning1','scanning2','scanning3','processing','done'] as const).map((st,i) => {
                  const order: EnrollStep[] = ['scanning1','scanning2','scanning3','processing','done'];
                  const cur  = order.indexOf(enrollStep);
                  const done = i < cur || enrollStep === 'done';
                  const active = i === cur && enrollStep !== 'done' && enrollStep !== 'failed';
                  const labels = ['Scan 1','Scan 2','Scan 3','Process','Done'];
                  return (
                    <div key={st} className="flex-1 flex flex-col items-center gap-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all
                        ${done?'bg-emerald-500 border-emerald-500':active?'border-accent bg-accent/10 animate-pulse':'border-gray-200 bg-gray-50'}`}>
                        {done  ? <FaCheck className="text-white text-[10px]" />
                               : active ? <FaSync className="text-accent text-[10px] animate-spin" />
                               : <span className="text-[10px] text-gray-400">{i+1}</span>}
                      </div>
                      <span className={`text-[8px] font-tertiary uppercase tracking-[1px]
                        ${done?'text-emerald-600':active?'text-accent':'text-gray-400'}`}>{labels[i]}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Terminal log */}
            {enrollLog.length > 0 && (
              <div className="bg-gray-900 rounded-xl p-4 space-y-0.5 font-mono text-[11px] max-h-44 overflow-y-auto">
                {enrollLog.map((line,i) => (
                  <div key={i} className={
                    line.startsWith('✅')||line.startsWith('🔐') ? 'text-emerald-400' :
                    line.startsWith('❌')                         ? 'text-red-400'     :
                    line.startsWith('⚠️')                        ? 'text-orange-400'  :
                    line.startsWith('⚙️')                        ? 'text-blue-400'    : 'text-gray-300'}>
                    {line}
                  </div>
                ))}
                {['scanning1','scanning2','scanning3','processing'].includes(enrollStep) && (
                  <div className="text-gray-500 animate-pulse">▊</div>
                )}
              </div>
            )}

            {enrollAttempts > 0 && (
              <div className="flex items-center gap-2 text-xs text-orange-600 bg-orange-50 border border-orange-200 rounded-xl px-4 py-2.5">
                <FaExclamationTriangle className="shrink-0" />
                {enrollAttempts} poor quality scan{enrollAttempts>1?'s':''} — ensure clean, dry finger placement
              </div>
            )}

            {enrollStep === 'done' && (
              <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                <FaCheckCircle className="text-emerald-500 text-lg shrink-0" />
                <div>
                  <p className="font-semibold text-emerald-700 text-sm">Enrollment Successful</p>
                  <p className="text-xs text-emerald-600">
                    {activeEmps.find(e=>e.id===enrollEmp)?.name} registered on {devices.find(d=>d.id===enrollDevice)?.name} — {FINGERS[enrollFinger-1]} ({enrollHand} hand)
                  </p>
                </div>
              </div>
            )}

            {enrollStep === 'failed' && (
              <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <FaBan className="text-red-500 text-lg shrink-0" />
                <div>
                  <p className="font-semibold text-red-700 text-sm">Enrollment Failed</p>
                  <p className="text-xs text-red-500">Template quality insufficient. Clean the sensor and try a different finger.</p>
                </div>
              </div>
            )}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            Access Schedule / Time Zone Rules
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Access Schedule" subtitle="Set allowed access hours per day for each device" icon={<FaCalendarAlt />}>
          {devices.length === 0 && <p className="text-center py-8 text-gray-300 text-sm">No devices.</p>}
          <div className="divide-y divide-gray-100">
            {devices.map(d => {
              const slots = getSchedule(d.id);
              const saved = scheduleSaved[d.id];
              const updateSlot = (idx: number, key: keyof AccessSlot, val: any) => {
                const next = slots.map((s, i) => i === idx ? { ...s, [key]: val } : s);
                setAccessSchedules(p => ({ ...p, [d.id]: next }));
              };
              return (
                <div key={d.id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      {getDeviceType(d.id) === 'face' ? <FaCamera className="text-accent text-sm" /> : <FaServer className="text-accent text-sm" />}
                      <span className="font-medium text-gray-800">{d.name}</span>
                      <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{d.location}</span>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setAccessSchedules(p => ({ ...p, [d.id]: defaultSlots() }))}
                        className="text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 border border-gray-200 rounded-xl text-gray-500 hover:border-gray-400 transition-colors">
                        Reset
                      </button>
                      <button onClick={() => saveSchedule(d.id, slots)}
                        className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-4 py-1.5 rounded-xl transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-accent text-white hover:bg-accent-hover'}`}>
                        {saved ? <><FaCheckCircle className="text-[9px]" /> Saved!</> : <><FaCloudUploadAlt className="text-[9px]" /> Save Schedule</>}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {slots.map((slot, idx) => (
                      <div key={slot.day} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 transition-all ${slot.enabled ? 'border-accent/20 bg-accent/5' : 'border-gray-100 bg-gray-50'}`}>
                        <button onClick={() => updateSlot(idx, 'enabled', !slot.enabled)}
                          className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${slot.enabled ? 'bg-accent' : 'bg-gray-300'}`}>
                          <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-all ${slot.enabled ? 'right-0.5' : 'left-0.5'}`} />
                        </button>
                        <span className={`text-xs font-medium w-8 shrink-0 ${slot.enabled ? 'text-gray-800' : 'text-gray-400'}`}>{slot.day}</span>
                        {slot.enabled ? (
                          <>
                            <input type="time" value={slot.from} onChange={e => updateSlot(idx, 'from', e.target.value)}
                              className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent bg-white" />
                            <span className="text-gray-400 text-xs">→</span>
                            <input type="time" value={slot.to} onChange={e => updateSlot(idx, 'to', e.target.value)}
                              className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-accent bg-white" />
                            <div className="flex-1 flex items-center gap-2 justify-end">
                              <div className="hidden sm:flex flex-1 max-w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                                {(() => {
                                  const toMins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
                                  const start = toMins(slot.from) / (24 * 60) * 100;
                                  const width = Math.max(4, (toMins(slot.to) - toMins(slot.from)) / (24 * 60) * 100);
                                  return <div className="h-full bg-accent/60 rounded-full" style={{ marginLeft: `${start}%`, width: `${width}%` }} />;
                                })()}
                              </div>
                              <span className="text-[9px] text-gray-400 font-tertiary">
                                {(() => { const toM = (t: string) => { const [h,m] = t.split(':').map(Number); return h*60+m; }; const dur = Math.max(0, toM(slot.to) - toM(slot.from)); return `${Math.floor(dur/60)}h ${dur%60}m`; })()}
                              </span>
                            </div>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Access blocked all day</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            Tamper & Security Alerts
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Tamper & Security Alerts" subtitle="Anti-tamper · forced door · repeated auth failures" icon={<FaShieldAlt />}>
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex gap-2 flex-wrap">
                {[
                  { label: 'High', cls: 'bg-red-100 text-red-600', count: tamperAlerts.filter(a => a.severity === 'high').length },
                  { label: 'Medium', cls: 'bg-orange-100 text-orange-600', count: tamperAlerts.filter(a => a.severity === 'medium').length },
                  { label: 'Low', cls: 'bg-yellow-100 text-yellow-600', count: tamperAlerts.filter(a => a.severity === 'low').length },
                ].map(s => (
                  <span key={s.label} className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-xl ${s.cls}`}>
                    {s.label}: {s.count}
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={generateTamperAlerts}
                  className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] border border-gray-200 px-3 py-1.5 rounded-xl text-gray-500 hover:border-accent hover:text-accent transition-colors">
                  <FaSync className="text-[9px]" /> Generate Demo Alerts
                </button>
                {tamperAlerts.length > 0 && (
                  <button onClick={() => setTamperAlerts([])}
                    className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] border border-gray-200 px-3 py-1.5 rounded-xl text-gray-500 hover:border-red-300 hover:text-red-500 transition-colors">
                    <FaTimes className="text-[9px]" /> Clear All
                  </button>
                )}
              </div>
            </div>
            {tamperAlerts.length === 0 ? (
              <div className="text-center py-10 text-gray-300">
                <FaShieldAlt className="text-4xl mx-auto mb-2 opacity-30" />
                <p className="text-sm">No security alerts — click <b>Generate Demo Alerts</b></p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto">
                {tamperAlerts.map((a, i) => (
                  <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl border-l-4 ${
                    a.severity === 'high' ? 'bg-red-50 border-red-400' :
                    a.severity === 'medium' ? 'bg-orange-50 border-orange-400' :
                    'bg-yellow-50 border-yellow-400'}`}>
                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      a.severity === 'high' ? 'bg-red-100' : a.severity === 'medium' ? 'bg-orange-100' : 'bg-yellow-100'}`}>
                      {a.severity === 'high' ? <FaBan className="text-red-500 text-[10px]" /> :
                       a.severity === 'medium' ? <FaExclamationTriangle className="text-orange-500 text-[10px]" /> :
                       <FaInfoCircle className="text-yellow-500 text-[10px]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800">{a.type}</p>
                      <p className="text-[9px] text-gray-400">{a.deviceName}</p>
                    </div>
                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full shrink-0 ${
                      a.severity === 'high' ? 'bg-red-100 text-red-600' :
                      a.severity === 'medium' ? 'bg-orange-100 text-orange-600' :
                      'bg-yellow-100 text-yellow-600'}`}>{a.severity}</span>
                    <span className="text-[10px] text-gray-400 font-mono shrink-0">{a.ts}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            Firmware & Device Capacity Info
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Firmware & Device Info" subtitle="Model · serial · firmware version · storage capacity" icon={<FaMicrochip />}>
          {devices.length === 0 && <p className="text-center py-8 text-gray-300 text-sm">No devices.</p>}
          <div className="p-5 grid sm:grid-cols-2 gap-5">
            {devices.map(d => {
              const type = getDeviceType(d.id);
              const fw = getFirmware(d.id, type);
              const updating = firmwareUpdating[d.id];
              const capBars = [
                { label: 'Fingerprints', used: fw.usedFingers, total: fw.capacity.fingers, color: 'bg-accent', show: type !== 'face' },
                { label: 'Face Templates', used: fw.usedFaces, total: fw.capacity.faces, color: 'bg-blue-400', show: type !== 'fingerprint' },
                { label: 'Cards', used: fw.usedCards, total: fw.capacity.cards, color: 'bg-purple-400', show: true },
                { label: 'Records', used: fw.usedRecords, total: fw.capacity.records, color: 'bg-emerald-400', show: true },
              ].filter(b => b.show);
              return (
                <div key={d.id} className="border border-gray-100 rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <FaMicrochip className="text-accent text-sm" />
                      <span className="font-medium text-gray-800 text-sm">{d.name}</span>
                    </div>
                    <button onClick={() => simulateFirmwareUpdate(d.id)} disabled={updating}
                      className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-xl transition-colors ${updating ? 'bg-blue-100 text-blue-600' : 'bg-accent text-white hover:bg-accent-hover'} disabled:opacity-60`}>
                      {updating ? <><FaSync className="animate-spin text-[9px]" /> Updating…</> : <><FaCloudDownloadAlt className="text-[9px]" /> Update FW</>}
                    </button>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        { l: 'Model', v: fw.model },
                        { l: 'Serial', v: fw.serial },
                        { l: 'Firmware', v: fw.firmware },
                        { l: 'Type', v: type === 'face' ? '📷 Face Rec.' : type === 'hybrid' ? '🔀 Hybrid' : '👆 Fingerprint' },
                      ].map(r => (
                        <div key={r.l} className="bg-gray-50 rounded-xl px-3 py-2">
                          <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px] mb-0.5">{r.l}</p>
                          <p className="font-medium text-gray-700 truncate">{r.v}</p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      {capBars.map(b => {
                        const pct = Math.min(100, Math.round((b.used / b.total) * 100));
                        return (
                          <div key={b.label}>
                            <div className="flex justify-between text-[9px] text-gray-500 mb-1">
                              <span className="font-tertiary uppercase tracking-[1px]">{b.label}</span>
                              <span>{b.used.toLocaleString()} / {b.total.toLocaleString()} ({pct}%)</span>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all ${b.color} ${pct > 85 ? 'animate-pulse' : ''}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {updating && (
                      <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
                        <FaSync className="animate-spin shrink-0" />
                        Downloading firmware update… please do not power off
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            Accessibility Mode
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Accessibility Mode" subtitle="Visual alerts · door hold · voice guidance for deaf & impaired users" icon={<FaWheelchair />}>
          {devices.length === 0 && <p className="text-center py-8 text-gray-300 text-sm">No devices.</p>}
          <div className="divide-y divide-gray-100">
            {devices.map(d => {
              const a = getAccessibility(d.id);
              const saved = accessibilitySaved[d.id];
              const upd = (k: keyof AccessibilitySettings, v: any) =>
                setAccessibilityMap(p => ({ ...p, [d.id]: { ...getAccessibility(d.id), [k]: v } }));
              return (
                <div key={d.id} className="p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      {getDeviceType(d.id) === 'face' ? <FaCamera className="text-accent text-sm" /> : <FaServer className="text-accent text-sm" />}
                      <span className="font-medium text-gray-800">{d.name}</span>
                    </div>
                    <button onClick={() => saveAccessibility(d.id, a)}
                      className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-4 py-2 rounded-xl transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-accent text-white hover:bg-accent-hover'}`}>
                      {saved ? <><FaCheckCircle className="text-[9px]" /> Saved!</> : <><FaCloudUploadAlt className="text-[9px]" /> Save</>}
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FaLightbulb className={`text-sm ${a.visualAlert ? 'text-yellow-400' : 'text-gray-300'}`} />
                        <div>
                          <p className="text-xs font-medium text-gray-700">Visual Alert</p>
                          <p className="text-[9px] text-gray-400">LED flash on auth</p>
                        </div>
                      </div>
                      <button onClick={() => upd('visualAlert', !a.visualAlert)}
                        className={`w-10 h-5 rounded-full transition-colors relative ${a.visualAlert ? 'bg-yellow-400' : 'bg-gray-300'}`}>
                        <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-all ${a.visualAlert ? 'right-0.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FaVolumeUp className={`text-sm ${a.voiceGuidance ? 'text-blue-400' : 'text-gray-300'}`} />
                        <div>
                          <p className="text-xs font-medium text-gray-700">Voice Guidance</p>
                          <p className="text-[9px] text-gray-400">Audio prompts</p>
                        </div>
                      </div>
                      <button onClick={() => upd('voiceGuidance', !a.voiceGuidance)}
                        className={`w-10 h-5 rounded-full transition-colors relative ${a.voiceGuidance ? 'bg-blue-400' : 'bg-gray-300'}`}>
                        <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-all ${a.voiceGuidance ? 'right-0.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FaEye className={`text-sm ${a.highContrast ? 'text-purple-400' : 'text-gray-300'}`} />
                        <div>
                          <p className="text-xs font-medium text-gray-700">High Contrast</p>
                          <p className="text-[9px] text-gray-400">Screen visibility</p>
                        </div>
                      </div>
                      <button onClick={() => upd('highContrast', !a.highContrast)}
                        className={`w-10 h-5 rounded-full transition-colors relative ${a.highContrast ? 'bg-purple-400' : 'bg-gray-300'}`}>
                        <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-all ${a.highContrast ? 'right-0.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <FaHourglassHalf className="text-sm text-emerald-400" />
                        <div>
                          <p className="text-xs font-medium text-gray-700">Door Hold Time</p>
                          <p className="text-[9px] text-gray-400">Extended for mobility aids</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="range" min={3} max={30} value={a.doorHoldSec} onChange={e => upd('doorHoldSec', Number(e.target.value))} className="flex-1 accent-emerald-500" />
                        <span className="text-xs font-medium text-emerald-600 w-12 text-right">{a.doorHoldSec}s</span>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <FaBell className="text-sm text-orange-400" />
                        <div>
                          <p className="text-xs font-medium text-gray-700">Buzzer Volume</p>
                          <p className="text-[9px] text-gray-400">Auth success/fail tone</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="range" min={0} max={100} value={a.buzzerVolume} onChange={e => upd('buzzerVolume', Number(e.target.value))} className="flex-1 accent-orange-400" />
                        <span className="text-xs font-medium text-orange-500 w-12 text-right">{a.buzzerVolume}%</span>
                      </div>
                    </div>
                  </div>
                  {(a.voiceGuidance || a.visualAlert || a.highContrast) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5">
                      <FaWheelchair className="shrink-0 text-blue-500" />
                      <span>Accessibility features active:</span>
                      {a.visualAlert && <span className="px-1.5 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-[9px] font-tertiary uppercase tracking-[1px]">LED Flash</span>}
                      {a.voiceGuidance && <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] font-tertiary uppercase tracking-[1px]">Voice</span>}
                      {a.highContrast && <span className="px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[9px] font-tertiary uppercase tracking-[1px]">Hi-Contrast</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            Remote Door Control
        ══════════════════════════════════════════════════════════════════ */}
        <Section title="Remote Door Control" subtitle="Open · lock · unlock · hold-open with countdown" icon={<FaKey />} accent>
          {devices.length === 0 && <p className="text-center py-8 text-gray-300 text-sm">No devices.</p>}
          <div className="p-5 grid sm:grid-cols-2 gap-5">
            {devices.map(d => {
              const door = getDoor(d.id);
              const countdown = holdCountdown[d.id] ?? 0;
              const stateColor = door.state === 'open' ? 'text-emerald-500' : door.state === 'held' ? 'text-orange-500' : door.state === 'unlocked' ? 'text-blue-500' : 'text-red-500';
              const stateIcon = door.state === 'open' ? <FaDoorOpen /> : door.state === 'held' ? <FaHourglassHalf /> : door.state === 'unlocked' ? <FaUnlock /> : <FaLock />;
              const stateLabel = door.state === 'open' ? 'Door Open' : door.state === 'held' ? `Hold Open (${countdown}s)` : door.state === 'unlocked' ? 'Unlocked' : 'Locked';
              return (
                <div key={d.id} className="border border-gray-100 rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      {getDeviceType(d.id) === 'face' ? <FaCamera className="text-accent text-sm" /> : <FaServer className="text-accent text-sm" />}
                      <span className="font-medium text-gray-800 text-sm">{d.name}</span>
                      <span className="text-[9px] text-gray-400 font-tertiary">{d.location}</span>
                    </div>
                    <div className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-2.5 py-1 rounded-full bg-gray-100 ${stateColor}`}>
                      {stateIcon}<span className="ml-1">{stateLabel}</span>
                    </div>
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="flex justify-center">
                      <div className={`relative w-24 h-28 rounded-xl border-4 transition-all duration-500 flex flex-col items-center justify-center gap-1 ${
                        door.state === 'locked' ? 'border-red-300 bg-red-50' :
                        door.state === 'open' ? 'border-emerald-300 bg-emerald-50' :
                        door.state === 'held' ? 'border-orange-300 bg-orange-50' :
                        'border-blue-300 bg-blue-50'}`}>
                        <span className={`text-3xl ${stateColor}`}>{stateIcon}</span>
                        {door.state === 'held' && countdown > 0 && (
                          <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-orange-400 rounded-full transition-all duration-1000"
                              style={{ width: `${(countdown / (getAccessibility(d.id).doorHoldSec || 10)) * 100}%` }} />
                          </div>
                        )}
                        {door.state === 'open' && (
                          <span className="text-[8px] text-emerald-600 font-tertiary uppercase tracking-[0.5px]">Auto-close</span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => remoteDoorAction(d.id, 'open')} disabled={door.state === 'open'}
                        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-emerald-200 text-emerald-600 text-[10px] font-tertiary uppercase tracking-[1px] hover:bg-emerald-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                        <FaDoorOpen className="text-xs" /> Open
                      </button>
                      <button onClick={() => remoteDoorAction(d.id, 'hold')} disabled={door.state === 'held' || door.state === 'open'}
                        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-orange-200 text-orange-500 text-[10px] font-tertiary uppercase tracking-[1px] hover:bg-orange-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                        <FaHourglassHalf className="text-xs" /> Hold Open
                      </button>
                      <button onClick={() => remoteDoorAction(d.id, 'unlock')} disabled={door.state === 'unlocked'}
                        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-blue-200 text-blue-500 text-[10px] font-tertiary uppercase tracking-[1px] hover:bg-blue-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                        <FaUnlock className="text-xs" /> Unlock
                      </button>
                      <button onClick={() => remoteDoorAction(d.id, 'lock')} disabled={door.state === 'locked'}
                        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-red-200 text-red-500 text-[10px] font-tertiary uppercase tracking-[1px] hover:bg-red-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                        <FaLock className="text-xs" /> Lock
                      </button>
                    </div>
                    <p className="text-[9px] text-gray-400 text-center font-tertiary">
                      Hold-open duration: {getAccessibility(d.id).doorHoldSec}s (set in Accessibility panel)
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {/* ══════════════════════════════════════════════════════════════════
            Demo Device Tester (original — kept intact)
        ══════════════════════════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl border-2 border-dashed border-accent/40 overflow-hidden">
          <button onClick={() => { setTesterOpen(!testerOpen); setPunchDone(false); setPunchResults([]); }}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-accent/3 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center">
                <FaBolt className="text-accent text-base" />
              </div>
              <div className="text-left">
                <p className="font-primary text-base text-gray-800">Demo Device Tester</p>
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">
                  Select employees · set time &amp; status · punch in from this laptop
                </p>
              </div>
            </div>
            <span className={`text-[10px] font-tertiary uppercase tracking-[2px] px-3 py-1.5 rounded-full transition-colors ${testerOpen?'bg-accent text-white':'bg-gray-100 text-gray-500'}`}>
              {testerOpen?'Close':'Open Tester'}
            </span>
          </button>

          {testerOpen && (
            <div className="border-t border-gray-100">
              {/* Config row */}
              <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Device</label>
                  <select value={testerDevice} onChange={e=>setTesterDevice(Number(e.target.value))}
                    className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent">
                    <option value={0}>— Select device —</option>
                    {devices.map(d=><option key={d.id} value={d.id}>{d.name} · {d.location}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Date</label>
                  <input type="date" value={testerDate}
                    onChange={e=>{ setTesterDate(e.target.value); setSelectedEmps(new Set()); setPunchDone(false); setEmpOverrides({}); }}
                    className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Punch Mode</label>
                  <div className="flex gap-0.5 bg-gray-200 p-0.5 rounded-xl">
                    <button onClick={()=>{setPunchMode('checkin');setEmpOverrides({});}}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-tertiary uppercase tracking-[1px] transition-all whitespace-nowrap ${punchMode==='checkin'?'bg-white shadow text-emerald-600 font-semibold':'text-gray-500 hover:text-gray-700'}`}>
                      <FaSignInAlt className="text-[9px]"/> Check In Only
                    </button>
                    <button onClick={()=>{setPunchMode('fullday');setEmpOverrides({});}}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-tertiary uppercase tracking-[1px] transition-all whitespace-nowrap ${punchMode==='fullday'?'bg-white shadow text-blue-600 font-semibold':'text-gray-500 hover:text-gray-700'}`}>
                      <FaStopwatch className="text-[9px]"/> Full Day (In + Out)
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 ml-auto">
                  <button onClick={selectAll} className="text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-2 border border-gray-200 rounded-xl text-gray-500 hover:border-accent hover:text-accent transition-colors">Select All</button>
                  <button onClick={clearSel}  className="text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-2 border border-gray-200 rounded-xl text-gray-500 hover:border-red-300 hover:text-red-500 transition-colors">Clear</button>
                </div>
              </div>

              {/* Employee list */}
              <div className="px-6 py-4 space-y-2 max-h-[440px] overflow-y-auto">
                {activeEmps.length===0 && <p className="text-center py-8 text-gray-300 text-sm">No active employees found.</p>}
                {activeEmps.map(emp=>{
                  const selected      = selectedEmps.has(emp.id);
                  const ov            = { ...defaultOverride(emp.id), ...(empOverrides[emp.id]??{}) };
                  const shiftAss      = assignments.find(a=>a.employeeId===emp.id&&a.date===testerDate);
                  const shiftData     = shiftAss ? shifts.find(s=>s.id===shiftAss.shiftId) : null;
                  const alreadyLogged = attendance.some(a=>a.employeeId===emp.id&&a.date===testerDate);
                  const statusColors: Record<string,string> = {
                    present: 'text-emerald-600 border-emerald-200 bg-emerald-50',
                    late:    'text-orange-500  border-orange-200  bg-orange-50',
                    absent:  'text-red-500     border-red-200     bg-red-50',
                    on_leave:'text-purple-500  border-purple-200  bg-purple-50',
                  };
                  return (
                    <div key={emp.id}
                      className={`rounded-2xl border-2 transition-all ${selected?'border-accent bg-accent/3':'border-gray-100 bg-white'} ${alreadyLogged?'opacity-50':''}`}>
                      <div className="flex items-center gap-3 px-4 py-3 flex-wrap">
                        <button type="button" onClick={()=>!alreadyLogged&&toggleEmp(emp.id)} disabled={alreadyLogged}
                          className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${selected?'bg-accent border-accent':'border-gray-300 hover:border-accent'} ${alreadyLogged?'cursor-not-allowed opacity-40':'cursor-pointer'}`}>
                          {selected&&<FaCheck className="text-white text-[9px]"/>}
                        </button>
                        <div className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0 overflow-hidden">
                          {emp.photo?<img src={emp.photo} alt="" className="w-full h-full object-cover"/>:emp.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-[120px]">
                          <p className="text-sm font-medium text-gray-800">{emp.name}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-gray-400">{emp.departmentName}</span>
                            {shiftData&&(
                              <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-1.5 py-0.5 rounded-full text-white ${shiftData.color}`}>
                                {shiftData.name} · {shiftData.startTime}
                              </span>
                            )}
                            {alreadyLogged&&(
                              <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-400">✓ Already logged</span>
                            )}
                          </div>
                        </div>
                        {selected&&(
                          <div className="flex flex-wrap items-start gap-2 shrink-0">
                            <select value={ov.status}
                              onChange={e=>setEmpOverrides(p=>({...p,[emp.id]:{...ov,status:e.target.value as typeof ov.status}}))}
                              className={`text-[10px] font-tertiary uppercase tracking-[1px] border rounded-xl px-2 py-1.5 focus:outline-none bg-white ${statusColors[ov.status]}`}>
                              <option value="present">✅ Present</option>
                              <option value="late">🕐 Late</option>
                              <option value="absent">❌ Absent</option>
                              <option value="on_leave">🌴 On Leave</option>
                            </select>
                            {ov.status!=='absent'&&ov.status!=='on_leave'&&(
                              <div className="flex flex-wrap items-start gap-2">
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1 mb-0.5">
                                    <FaSignInAlt className="text-emerald-500 text-[9px]"/>
                                    <span className="text-[9px] text-gray-500 font-tertiary uppercase tracking-[1px]">Check In</span>
                                    {shiftData&&(
                                      <button type="button"
                                        onClick={()=>setEmpOverrides(p=>({...p,[emp.id]:{...ov,checkIn:shiftData.startTime,status:'present'}}))}
                                        className="text-[8px] text-accent hover:underline font-tertiary tracking-[1px]">={shiftData.startTime}</button>
                                    )}
                                    <button type="button"
                                      onClick={()=>setEmpOverrides(p=>({...p,[emp.id]:{...ov,checkIn:nowHHMM()}}))}
                                      className="text-[8px] text-blue-500 hover:underline font-tertiary tracking-[1px] border border-blue-200 rounded px-1">Now</button>
                                  </div>
                                  <TimePicker12 value={ov.checkIn}
                                    onChange={val=>{
                                      setEmpOverrides(p=>{
                                        const lm = shiftData ? (() => { const[h,m]=val.split(':').map(Number); const[sh,sm]=shiftData.startTime.split(':').map(Number); return Math.max(0, h*60+m-sh*60-sm); })() : 0;
                                        return {...p,[emp.id]:{...ov,checkIn:val,status:(ov.status==='late'||ov.status==='present')?(lm>0?'late':'present'):ov.status}};
                                      });
                                    }}/>
                                </div>
                                {punchMode==='fullday'&&(
                                  <>
                                    <span className="text-gray-300 text-sm pt-5">→</span>
                                    <div className="flex flex-col gap-0.5">
                                      <div className="flex items-center gap-1 mb-0.5">
                                        <FaSignOutAlt className="text-blue-400 text-[9px]"/>
                                        <span className="text-[9px] text-gray-500 font-tertiary uppercase tracking-[1px]">Check Out</span>
                                        {shiftData&&(
                                          <button type="button"
                                            onClick={()=>setEmpOverrides(p=>({...p,[emp.id]:{...ov,checkOut:shiftData.endTime}}))}
                                            className="text-[8px] text-accent hover:underline font-tertiary tracking-[1px]">={shiftData.endTime}</button>
                                        )}
                                        <button type="button"
                                          onClick={()=>setEmpOverrides(p=>({...p,[emp.id]:{...ov,checkOut:nowHHMM()}}))}
                                          className="text-[8px] text-blue-500 hover:underline font-tertiary tracking-[1px] border border-blue-200 rounded px-1">Now</button>
                                      </div>
                                      <TimePicker12 value={ov.checkOut}
                                        onChange={v=>setEmpOverrides(p=>({...p,[emp.id]:{...ov,checkOut:v}}))}/>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Punch bar */}
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between gap-4 flex-wrap">
                <p className="text-sm text-gray-500">
                  {selectedEmps.size>0
                    ? <><b className="text-accent">{selectedEmps.size}</b> employee{selectedEmps.size!==1?'s':''} selected</>
                    : <span className="text-gray-400">Select employees above to punch</span>}
                </p>
                <button onClick={punchIn} disabled={!selectedEmps.size||punching}
                  className={`flex items-center gap-2 text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-3 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                    ${punchMode==='checkin'?'bg-emerald-500 hover:bg-emerald-600':'bg-accent hover:bg-accent-hover'}`}>
                  {punching
                    ? <><FaSync className="animate-spin text-[10px]"/> Sending…</>
                    : punchMode==='checkin'
                    ? <><FaSignInAlt className="text-[10px]"/> Send Check-In</>
                    : <><FaPlay className="text-[10px]"/> Send Full Day</>}
                </button>
              </div>

              {/* Punch result */}
              {punchDone&&punchResults.length>0&&(
                <div className="px-6 pb-5">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <FaCheckCircle className="text-emerald-500"/>
                      <p className="font-semibold text-emerald-700 text-sm">{punchResults.length} record{punchResults.length!==1?'s':''} sent</p>
                    </div>
                    <div className="space-y-1.5">
                      {punchResults.map((r,i)=>(
                        <div key={i} className="flex items-center gap-2 text-sm flex-wrap">
                          <FaFingerprint className="text-accent text-[10px] shrink-0"/>
                          <span className="font-medium text-gray-700">{r.name}</span>
                          <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full
                            ${r.status==='present'?'bg-emerald-100 text-emerald-700':r.status==='late'?'bg-orange-100 text-orange-600':'bg-red-100 text-red-600'}`}>{r.status}</span>
                          {r.status!=='absent'&&r.status!=='on_leave'&&(
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <FaSignInAlt className="text-emerald-400 text-[9px]"/> {r.checkIn}
                              {r.checkOut&&<><span className="text-gray-300 mx-0.5">→</span><FaSignOutAlt className="text-blue-400 text-[9px]"/> {r.checkOut}</>}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* Add/Edit slide-over */}
      {(panel==='add'||panel==='edit')&&(
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={()=>setPanel(null)}/>
          <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h3 className="font-primary text-xl">{panel==='edit'?'Edit Device':'Add Device'}</h3>
              <button onClick={()=>setPanel(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100"><FaTimes/></button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <DeviceForm initial={editing??undefined}
                onSave={data=>{ panel==='edit'&&editing?updateDevice(editing.id,data):addDevice(data); setPanel(null); }}
                onCancel={()=>setPanel(null)}/>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
