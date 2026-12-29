/**
 * HRContext — manages all HR module state.
 * Calls real Django API; falls back to demo data when backend is unreachable.
 */
import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type {
  Employee, Department, Position, FingerprintDevice,
  AttendanceRecord, LeaveType, LeaveRequest, LeaveBalance, HRDashboardStats,
  EmployeeDocument, Shift, ShiftAssignment,
} from '../types/hr';
import * as api from '../api';
import type { ApiPublicHoliday } from '../api';

// ── Default Ethiopian public holidays ────────────────────────────────────────
export const DEFAULT_HOLIDAYS: ApiPublicHoliday[] = [
  { id: 0, name: "New Year's Day",       date: '2000-01-01', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: 'Ethiopian Christmas',  date: '2000-01-07', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: 'Ethiopian Epiphany',   date: '2000-01-19', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: 'Victory of Adwa',      date: '2000-03-02', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: "Workers' Day",         date: '2000-05-01', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: "Patriots' Victory Day",date: '2000-05-05', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: 'Downfall of the Derg', date: '2000-05-28', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: 'Ethiopian New Year',   date: '2000-09-11', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
  { id: 0, name: 'Meskel',               date: '2000-09-27', recurring: true,  is_active: true, note: '', created_at: '', updated_at: '' },
];

// ── Demo Data ─────────────────────────────────────────────────────────────────
const DEMO_DEPTS: Department[] = [
  { id: 1, name: 'Front Office',   description: 'Guest reception and check-in', manager: 'Abebe Girma',   headCount: 8  },
  { id: 2, name: 'Housekeeping',   description: 'Room cleaning and maintenance', manager: 'Sara Tadesse',  headCount: 12 },
  { id: 3, name: 'Restaurant',     description: 'Food and beverage service',    manager: 'Dawit Haile',   headCount: 10 },
  { id: 4, name: 'Security',       description: 'Hotel security and safety',    manager: 'Kebede Alemu',  headCount: 6  },
  { id: 5, name: 'Administration', description: 'HR, finance and management',   manager: 'Meron Bekele',  headCount: 5  },
];

const DEMO_POSITIONS: Position[] = [
  { id: 1, title: 'Receptionist',       department: 1, level: 'Staff'      },
  { id: 2, title: 'Front Desk Manager', department: 1, level: 'Manager'    },
  { id: 3, title: 'Housekeeper',        department: 2, level: 'Staff'      },
  { id: 4, title: 'Head Housekeeper',   department: 2, level: 'Supervisor' },
  { id: 5, title: 'Waiter',             department: 3, level: 'Staff'      },
  { id: 6, title: 'Chef',               department: 3, level: 'Specialist' },
  { id: 7, title: 'Security Guard',     department: 4, level: 'Staff'      },
  { id: 8, title: 'HR Officer',         department: 5, level: 'Manager'    },
];

const EMPTY_EMP_EXTRAS = {
  firstName: '', middleName: '', lastName: '',
  placeOfBirth: '', nationalId: '', maritalStatus: 'single', religion: '',
  bloodType: '', disabilityStatus: false,
  personalEmail: '', phoneAlt: '', workPhoneExt: '', subCityZone: '',
  emergencyContactName: '', emergencyContactPhone: '',
  role: 'staff', supervisorId: null, supervisorName: '',
  terminationDate: '', probationEndDate: '', confirmationDate: '',
  contractType: 'permanent', employmentType: 'full_time',
  workLocation: 'Head Office', costCenterCode: '', legalEntity: 'Bloom Addis Hotel',
  allowanceTransport: 0, allowanceHousing: 0, payGradeLevel: '',
  salaryCurrency: 'ETB', paymentMethod: 'bank_transfer',
  bankCode: '', bankAccountNumber: '', bankBranchName: '',
  taxIdTin: '', pensionNumber: '', prevPensionNumber: '',
  incomeTaxExempt: false, overtimePolicy: '',
  telegramChatId: '', photoUrl: null, customAttributes: {}, isArchived: false, createdAt: '', updatedAt: '',
};

const DEMO_EMPLOYEES: Employee[] = [
  { ...EMPTY_EMP_EXTRAS, id:1,  employeeId:'EMP-001', firstName:'Abebe',  lastName:'Girma',   name:'Abebe Girma',   email:'abebe@bloomhotel.com',   phone:'+251911001001', gender:'male',   dob:'1985-03-12', nationality:'Ethiopian', address:'Addis Ababa, Bole',      department:1, departmentName:'Front Office',   position:2, positionTitle:'Front Desk Manager', hireDate:'2020-01-15', status:'active',   photo:null, fingerprintId:'FP001', rfidCard:'RF001', basicSalary:15000, documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:2,  employeeId:'EMP-002', firstName:'Sara',   lastName:'Tadesse', name:'Sara Tadesse',  email:'sara@bloomhotel.com',    phone:'+251922002002', gender:'female', dob:'1990-07-22', nationality:'Ethiopian', address:'Addis Ababa, Kazanchis', department:2, departmentName:'Housekeeping',   position:4, positionTitle:'Head Housekeeper',   hireDate:'2019-06-01', status:'active',   photo:null, fingerprintId:'FP002', rfidCard:'RF002', basicSalary:12000, documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:3,  employeeId:'EMP-003', firstName:'Dawit',  lastName:'Haile',   name:'Dawit Haile',   email:'dawit@bloomhotel.com',   phone:'+251933003003', gender:'male',   dob:'1988-11-30', nationality:'Ethiopian', address:'Addis Ababa, Piassa',   department:3, departmentName:'Restaurant',     position:6, positionTitle:'Chef',               hireDate:'2021-03-10', status:'active',   photo:null, fingerprintId:'FP003', rfidCard:null,    basicSalary:18000, documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:4,  employeeId:'EMP-004', firstName:'Meron',  lastName:'Bekele',  name:'Meron Bekele',  email:'meron@bloomhotel.com',   phone:'+251944004004', gender:'female', dob:'1992-05-18', nationality:'Ethiopian', address:'Addis Ababa, Sarbet',   department:5, departmentName:'Administration', position:8, positionTitle:'HR Officer',         hireDate:'2020-09-01', status:'active',   photo:null, fingerprintId:'FP004', rfidCard:'RF004', basicSalary:14000, documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:5,  employeeId:'EMP-005', firstName:'Kebede', lastName:'Alemu',   name:'Kebede Alemu',  email:'kebede@bloomhotel.com',  phone:'+251955005005', gender:'male',   dob:'1983-01-25', nationality:'Ethiopian', address:'Addis Ababa, Megenagna', department:4, departmentName:'Security',       position:7, positionTitle:'Security Guard',     hireDate:'2018-11-20', status:'active',   photo:null, fingerprintId:'FP005', rfidCard:null,    basicSalary:8000,  documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:6,  employeeId:'EMP-006', firstName:'Tigist', lastName:'Worku',   name:'Tigist Worku',  email:'tigist@bloomhotel.com',  phone:'+251966006006', gender:'female', dob:'1995-09-14', nationality:'Ethiopian', address:'Addis Ababa, CMC',      department:1, departmentName:'Front Office',   position:1, positionTitle:'Receptionist',       hireDate:'2022-01-10', status:'active',   photo:null, fingerprintId:'FP006', rfidCard:'RF006', basicSalary:10000, documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:7,  employeeId:'EMP-007', firstName:'Yonas',  lastName:'Tesfaye', name:'Yonas Tesfaye', email:'yonas@bloomhotel.com',   phone:'+251977007007', gender:'male',   dob:'1997-04-02', nationality:'Ethiopian', address:'Addis Ababa, Lideta',   department:3, departmentName:'Restaurant',     position:5, positionTitle:'Waiter',             hireDate:'2023-05-15', status:'inactive', photo:null, fingerprintId:null,    rfidCard:null,    basicSalary:7000,  documents:[] },
  { ...EMPTY_EMP_EXTRAS, id:8,  employeeId:'EMP-008', firstName:'Hana',   lastName:'Girma',   name:'Hana Girma',    email:'hana@bloomhotel.com',    phone:'+251988008008', gender:'female', dob:'1993-12-07', nationality:'Ethiopian', address:'Addis Ababa, Yeka',     department:2, departmentName:'Housekeeping',   position:3, positionTitle:'Housekeeper',        hireDate:'2021-08-20', status:'on_leave', photo:null, fingerprintId:'FP008', rfidCard:'RF008', basicSalary:9000,  documents:[] },
];

const today = new Date().toISOString().split('T')[0];
const DEMO_ATTENDANCE: AttendanceRecord[] = [
  { id:1,  employeeId:1, employeeName:'Abebe Girma',  department:'Front Office',   date:today, checkIn:'08:02', lunchOut:'12:00', lunchIn:'13:00', checkOut:'17:05', workingHours:9.05, lateMinutes:2,  earlyDepartureMinutes:0,  overtime:0.08, status:'present',  source:'fingerprint', note:'', edited:false },
  { id:2,  employeeId:2, employeeName:'Sara Tadesse',  department:'Housekeeping',   date:today, checkIn:'08:25', lunchOut:'12:00', lunchIn:'13:00', checkOut:'17:00', workingHours:8.58, lateMinutes:25, earlyDepartureMinutes:0,  overtime:0,    status:'late',     source:'fingerprint', note:'', edited:false },
  { id:3,  employeeId:3, employeeName:'Dawit Haile',   department:'Restaurant',     date:today, checkIn:'07:55', lunchOut:'12:00', lunchIn:'13:00', checkOut:'16:30', workingHours:8.58, lateMinutes:0,  earlyDepartureMinutes:30, overtime:0,    status:'present',  source:'fingerprint', note:'', edited:false },
  { id:4,  employeeId:4, employeeName:'Meron Bekele',  department:'Administration', date:today, checkIn:'08:00', lunchOut:'12:00', lunchIn:'13:00', checkOut:'18:00', workingHours:10,   lateMinutes:0,  earlyDepartureMinutes:0,  overtime:1,    status:'present',  source:'fingerprint', note:'', edited:false },
  { id:5,  employeeId:5, employeeName:'Kebede Alemu',  department:'Security',       date:today, checkIn:null,    lunchOut:null,    lunchIn:null,    checkOut:null,    workingHours:0,    lateMinutes:0,  earlyDepartureMinutes:0,  overtime:0,    status:'absent',   source:'fingerprint', note:'', edited:false },
  { id:6,  employeeId:6, employeeName:'Tigist Worku',  department:'Front Office',   date:today, checkIn:'08:05', lunchOut:'12:00', lunchIn:'13:00', checkOut:'17:00', workingHours:8.92, lateMinutes:5,  earlyDepartureMinutes:0,  overtime:0,    status:'present',  source:'fingerprint', note:'', edited:false },
  { id:7,  employeeId:7, employeeName:'Yonas Tesfaye', department:'Restaurant',     date:today, checkIn:null,    lunchOut:null,    lunchIn:null,    checkOut:null,    workingHours:0,    lateMinutes:0,  earlyDepartureMinutes:0,  overtime:0,    status:'absent',   source:'fingerprint', note:'', edited:false },
  { id:8,  employeeId:8, employeeName:'Hana Girma',    department:'Housekeeping',   date:today, checkIn:null,    lunchOut:null,    lunchIn:null,    checkOut:null,    workingHours:0,    lateMinutes:0,  earlyDepartureMinutes:0,  overtime:0,    status:'on_leave', source:'manual',      note:'Annual leave', edited:false },
];

const DEMO_DEVICES: FingerprintDevice[] = [
  { id:1, name:'Main Entrance',  deviceId:'ZK-001', ip:'192.168.1.100', port:4370, branch:'Main Building', location:'Lobby',          timezone:'Africa/Addis_Ababa', status:'online',  lastSync:'2026-07-05T08:00:00Z', employeeCount:8  },
  { id:2, name:'Staff Entrance', deviceId:'ZK-002', ip:'192.168.1.101', port:4370, branch:'Main Building', location:'Staff Entrance', timezone:'Africa/Addis_Ababa', status:'online',  lastSync:'2026-07-05T07:58:00Z', employeeCount:8  },
  { id:3, name:'Restaurant',     deviceId:'ZK-003', ip:'192.168.1.102', port:4370, branch:'Restaurant Wing',location:'Kitchen Door',   timezone:'Africa/Addis_Ababa', status:'offline', lastSync:'2026-07-04T20:00:00Z', employeeCount:10 },
];

const DEMO_LEAVE_TYPES: LeaveType[] = [
  { id:1, name:'Annual Leave',   daysAllowed:21, paid:true,  description:'Yearly paid vacation' },
  { id:2, name:'Sick Leave',     daysAllowed:10, paid:true,  description:'Medical leave' },
  { id:3, name:'Maternity Leave',daysAllowed:90, paid:true,  description:'Maternity benefit' },
  { id:4, name:'Unpaid Leave',   daysAllowed:30, paid:false, description:'Leave without pay' },
];

const DEMO_LEAVES: LeaveRequest[] = [
  { id:1, employeeId:8, employeeName:'Hana Girma',   department:'Housekeeping',   leaveTypeId:1, leaveTypeName:'Annual Leave', startDate:'2026-07-03', endDate:'2026-07-10', days:5, reason:'Family vacation', status:'approved', appliedOn:'2026-06-28', reviewedBy:'Meron Bekele', reviewNote:'Approved' },
  { id:2, employeeId:5, employeeName:'Kebede Alemu', department:'Security',       leaveTypeId:2, leaveTypeName:'Sick Leave',   startDate:'2026-07-05', endDate:'2026-07-06', days:2, reason:'Flu',            status:'pending',  appliedOn:'2026-07-04', reviewedBy:null,           reviewNote:'' },
  { id:3, employeeId:6, employeeName:'Tigist Worku', department:'Front Office',   leaveTypeId:1, leaveTypeName:'Annual Leave', startDate:'2026-07-15', endDate:'2026-07-19', days:5, reason:'Travel',         status:'pending',  appliedOn:'2026-07-03', reviewedBy:null,           reviewNote:'' },
];

const DEMO_SHIFTS: Shift[] = [
  { id:1, name:'Morning Shift',    type:'morning',    startTime:'06:00', endTime:'14:00', breakMinutes:30, lunchStart:'10:00', lunchEnd:'10:30', splitSession:false, color:'bg-amber-400',   departments:[1,2,3,4,5], description:'Standard morning shift — 6am to 2pm',           daysOfWeek:[1,2,3,4,5,6], isActive:true,  isDefault:true  },
  { id:2, name:'Evening Shift',    type:'evening',    startTime:'14:00', endTime:'22:00', breakMinutes:30, lunchStart:'18:00', lunchEnd:'18:30', splitSession:false, color:'bg-blue-500',    departments:[1,2,3,4],   description:'Afternoon to evening — 2pm to 10pm',             daysOfWeek:[1,2,3,4,5,6], isActive:true,  isDefault:false },
  { id:3, name:'Night Shift',      type:'night',      startTime:'22:00', endTime:'06:00', breakMinutes:60, lunchStart:'02:00', lunchEnd:'03:00', splitSession:false, color:'bg-indigo-700',  departments:[4,1],       description:'Overnight security and reception — 10pm to 6am', daysOfWeek:[0,1,2,3,4,5,6], isActive:true,  isDefault:false },
  { id:4, name:'Rotational Shift', type:'rotational', startTime:'06:00', endTime:'14:00', breakMinutes:30, lunchStart:'12:00', lunchEnd:'13:00', splitSession:false, color:'bg-purple-500',  departments:[2,3],       description:'Rotates weekly between morning, evening, night',  daysOfWeek:[1,2,3,4,5],   isActive:true,  isDefault:false },
  { id:5, name:'Flexible Hours',   type:'flexible',   startTime:'08:00', endTime:'17:00', breakMinutes:60, lunchStart:'12:00', lunchEnd:'13:00', splitSession:true,  color:'bg-emerald-500', departments:[5],         description:'Flexible start/end within core hours',           daysOfWeek:[1,2,3,4,5],   isActive:true,  isDefault:false },
];

// Generate week assignments for current week
function getWeekStart(): string {
  const d = new Date(); const day = d.getDay(); const diff = d.getDate() - day + (day===0?-6:1);
  return new Date(d.setDate(diff)).toISOString().split('T')[0];
}
const weekStart = getWeekStart();
function addDays(base: string, n: number): string {
  const d = new Date(base); d.setDate(d.getDate()+n); return d.toISOString().split('T')[0];
}

const DEMO_ASSIGNMENTS: ShiftAssignment[] = [
  // Abebe — morning all week
  ...([0,1,2,3,4]).map((d,i) => ({ id:100+i, employeeId:1, employeeName:'Abebe Girma',  department:'Front Office',   shiftId:1, shiftName:'Morning Shift',    shiftType:'morning'    as const, date:addDays(weekStart,d), status:'scheduled' as const, note:'', swappedWith:null })),
  // Sara — evening Mon-Fri
  ...([0,1,2,3,4]).map((d,i) => ({ id:110+i, employeeId:2, employeeName:'Sara Tadesse', department:'Housekeeping',   shiftId:2, shiftName:'Evening Shift',    shiftType:'evening'    as const, date:addDays(weekStart,d), status:'scheduled' as const, note:'', swappedWith:null })),
  // Dawit — rotational
  ...([0,1,2,3,4]).map((d,i) => ({ id:120+i, employeeId:3, employeeName:'Dawit Haile',  department:'Restaurant',     shiftId:4, shiftName:'Rotational Shift', shiftType:'rotational' as const, date:addDays(weekStart,d), status:'scheduled' as const, note:'', swappedWith:null })),
  // Meron — flexible
  ...([0,1,2,3,4]).map((d,i) => ({ id:130+i, employeeId:4, employeeName:'Meron Bekele', department:'Administration', shiftId:5, shiftName:'Flexible Hours',   shiftType:'flexible'   as const, date:addDays(weekStart,d), status:'scheduled' as const, note:'', swappedWith:null })),
  // Kebede — night shift
  ...([0,1,2,3,4,5,6]).map((d,i) => ({ id:140+i, employeeId:5, employeeName:'Kebede Alemu', department:'Security', shiftId:3, shiftName:'Night Shift',     shiftType:'night'      as const, date:addDays(weekStart,d), status:'scheduled' as const, note:'', swappedWith:null })),
  // Tigist — morning
  ...([0,1,2,3,4]).map((d,i) => ({ id:150+i, employeeId:6, employeeName:'Tigist Worku', department:'Front Office',   shiftId:1, shiftName:'Morning Shift',    shiftType:'morning'    as const, date:addDays(weekStart,d), status:'scheduled' as const, note:'', swappedWith:null })),
];

// ── Context Shape ─────────────────────────────────────────────────────────────
interface HRContextValue {
  loading:      boolean;
  employees:    Employee[];
  departments:  Department[];
  positions:    Position[];
  devices:      FingerprintDevice[];
  attendance:   AttendanceRecord[];
  leaveTypes:   LeaveType[];
  leaves:       LeaveRequest[];
  shifts:       Shift[];
  assignments:  ShiftAssignment[];
  stats:        HRDashboardStats;

  // Employees
  addEmployee:         (e: Omit<Employee, 'id' | 'documents'> & { shiftId?: number }) => void;
  updateEmployee:      (id: number, data: Partial<Employee>) => void;
  toggleEmployeeStatus:(id: number) => void;
  addDocument:         (empId: number, file: File, docType: EmployeeDocument['type'], name: string) => void;
  deleteDocument:      (empId: number, docId: number) => void;

  // Attendance
  editAttendance:      (id: number, data: Partial<AttendanceRecord>) => void;
  addManualAttendance: (record: Omit<AttendanceRecord, 'id'>) => void;
  deleteAttendance:    (id: number) => void;
  loadAttendance:      (params: { date?: string; month?: string }) => Promise<void>;
  syncDevice:          (deviceId: number) => void;

  // Leaves
  addLeaveType:       (lt: Omit<LeaveType, 'id'>) => void;
  updateLeaveType:    (id: number, data: Partial<LeaveType>) => void;
  deleteLeaveType:    (id: number) => void;
  addLeaveRequest:    (req: { employeeId: number; leaveTypeId: number; startDate: string; endDate: string; days: number; reason: string }) => void;
  deleteLeaveRequest: (id: number) => void;
  reviewLeave:        (id: number, status: 'approved' | 'rejected', note: string) => void;
  leaveBalances:      LeaveBalance[];
  refreshLeaveBalances: (employeeId?: number, year?: number) => Promise<void>;
  updateLeaveBalance: (id: number, data: Partial<LeaveBalance>) => void;
  initLeaveBalances:  (year: number) => Promise<number>;

  // Shifts
  addShift:           (s: Omit<Shift, 'id'>) => Promise<void>;
  updateShift:        (id: number, data: Partial<Shift>) => Promise<void>;
  removeShift:        (id: number) => void;
  addAssignment:      (a: Omit<ShiftAssignment, 'id'>) => void;
  updateAssignment:   (id: number, data: Partial<ShiftAssignment>) => void;
  removeAssignment:   (id: number) => void;
  swapShift:          (a1: number, a2: number) => void;

  // Devices
  addDevice:          (d: Omit<FingerprintDevice, 'id'>) => void;
  updateDevice:       (id: number, data: Partial<FingerprintDevice>) => void;
  removeDevice:       (id: number) => void;

  // Holidays & Weekends
  holidays:            ApiPublicHoliday[];
  weekendDays:         number[];
  loadHolidays:        () => Promise<void>;
  saveHoliday:         (h: { name: string; date: string; recurring: boolean; note?: string }) => Promise<void>;
  deleteHoliday:       (id: number) => Promise<void>;
  bulkSaveHolidays:    (list: { name: string; date: string; recurring: boolean; note?: string }[]) => Promise<void>;
  saveWeekendDays:     (days: number[]) => Promise<void>;
}

const HRCtx = createContext<HRContextValue | null>(null);

export function HRProvider({ children }: { children: ReactNode }) {
  const [employees,   setEmployees]   = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions,   setPositions]   = useState<Position[]>([]);
  const [devices,     setDevices]     = useState<FingerprintDevice[]>([]);
  const [attendance,  setAttendance]  = useState<AttendanceRecord[]>([]);
  const [leaveTypes,  setLeaveTypes]  = useState<LeaveType[]>([]);
  const [leaves,      setLeaves]      = useState<LeaveRequest[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [shifts,      setShifts]      = useState<Shift[]>([]);
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [loading,     setLoading]     = useState(true);
  // Real dashboard stats from API
  const [apiStats,    setApiStats]    = useState<HRDashboardStats | null>(null);
  // Prevent duplicate loads
  const loaded = useRef(false);
  // Holidays & weekends — fetched from backend, fall back to localStorage + defaults
  const [holidays,    setHolidays]    = useState<ApiPublicHoliday[]>([]);
  const [weekendDays, setWeekendDays] = useState<number[]>(() => {
    try { const s = localStorage.getItem('hr_calendar_weekends'); return s ? JSON.parse(s) : [0]; }
    catch { return [0]; }
  });

  // ── Load from API on mount (only when authenticated; reload on login) ──────
  useEffect(() => {
    const load = async () => {
      if (!localStorage.getItem('abh_access_token')) {
        setLoading(false);
        return;
      }
      if (loaded.current) return;
      loaded.current = true;
      // allSettled — one failing endpoint never wipes the others
      const settled = await Promise.allSettled([
        api.fetchHRDashboard(),
        api.fetchHRDepartments(),
        api.fetchHRPositions(),
        api.fetchHREmployees(),
        api.fetchHRDevices(),
        api.fetchHRAttendance({ date: today }),
        api.fetchHRLeaveTypes(),
        api.fetchHRLeaves(),
        api.fetchHRShifts(),
        api.fetchHRAssignments(),
      ]);
      const ok = (r: PromiseSettledResult<any>, fb: any) =>
        r.status === 'fulfilled' ? r.value : (console.warn('[HRCtx]', (r as PromiseRejectedResult).reason), fb);
      const dashboard = ok(settled[0], { total_employees:0,present_today:0,absent_today:0,late_today:0,on_leave:0,overtime_today:0,device_online:0,device_offline:0,last_sync_time:null,pending_leaves:0 });
      const depts   = ok(settled[1], []);
      const posits  = ok(settled[2], []);
      const emps    = ok(settled[3], []);
      const devs    = ok(settled[4], []);
      const atts    = ok(settled[5], []);
      const ltypes  = ok(settled[6], []);
      const lreqs   = ok(settled[7], []);
      const shs     = ok(settled[8], []);
      const assigns = ok(settled[9], []);
      setApiStats({ totalEmployees:dashboard.total_employees, presentToday:dashboard.present_today, absentToday:dashboard.absent_today, lateToday:dashboard.late_today, onLeave:dashboard.on_leave, overtimeToday:dashboard.overtime_today, deviceOnline:dashboard.device_online, deviceOffline:dashboard.device_offline, lastSyncTime:dashboard.last_sync_time??'', pendingLeaves:dashboard.pending_leaves });
      setDepartments((depts as any[]).map(d => ({ id:d.id, name:d.name, description:d.description, manager:d.manager, headCount:d.head_count })));
      setPositions((posits as any[]).map(p => ({ id:p.id, title:p.title, department:p.department, level:p.level })));
      setEmployees((emps as any[]).map(mapEmployee));
      setDevices((devs as any[]).map(mapDevice));
      setAttendance((atts as any[]).map(mapAttendance));
      setLeaveTypes((ltypes as any[]).map(l => ({ id:l.id, name:l.name, daysAllowed:l.days_allowed, paid:l.paid, description:l.description })));
      setLeaves((lreqs as any[]).map(mapLeave));
      try { const b = await api.fetchHRLeaveBalances(); setLeaveBalances((b as any[]).map(mapLeaveBalance)); } catch { /* none yet */ }
      setShifts((shs as any[]).map(mapShift));
      setAssignments((assigns as any[]).map(mapAssignment));
      try { await loadHolidays(); } catch { /* offline */ }
      try {
        const cfg = await api.fetchHRConfiguration();
        if (cfg?.weekend_days && Array.isArray(cfg.weekend_days)) {
          setWeekendDays(cfg.weekend_days);
          localStorage.setItem('hr_calendar_weekends', JSON.stringify(cfg.weekend_days));
        }
      } catch { /* keep default */ }
      setLoading(false);
    };
    load();
    const onAuth = () => { load(); };
    window.addEventListener('abh_auth_changed', onAuth);
    return () => window.removeEventListener('abh_auth_changed', onAuth);
  }, []); // eslint-disable-line

  // ── API mappers ─────────────────────────────────────────────────────────────
  function mapEmployee(e: api.ApiHREmployee): Employee {
    return {
      id: e.id, employeeId: e.employee_id,
      firstName: (e as any).first_name ?? '', middleName: (e as any).middle_name ?? '', lastName: (e as any).last_name ?? '',
      name: e.name, gender: e.gender as Employee['gender'],
      dob: e.dob ?? '', placeOfBirth: (e as any).place_of_birth ?? '',
      nationality: e.nationality, nationalId: (e as any).national_id ?? '',
      maritalStatus: (e as any).marital_status ?? '', religion: (e as any).religion ?? '',
      bloodType: (e as any).blood_type ?? '', disabilityStatus: (e as any).disability_status ?? false,
      email: e.email, personalEmail: (e as any).personal_email ?? '',
      phone: e.phone, phoneAlt: (e as any).phone_alt ?? '', workPhoneExt: (e as any).work_phone_ext ?? '',
      address: e.address, subCityZone: (e as any).sub_city_zone ?? '',
      emergencyContactName: (e as any).emergency_contact_name ?? '',
      emergencyContactPhone: (e as any).emergency_contact_phone ?? '',
      department: e.department, departmentName: e.department_name,
      position: e.position, positionTitle: e.position_title,
      role: (e as any).role ?? 'staff',
      supervisorId: (e as any).supervisor ?? null, supervisorName: (e as any).supervisor_name ?? '',
      hireDate: e.hire_date,
      terminationDate: (e as any).termination_date ?? '', probationEndDate: (e as any).probation_end_date ?? '',
      confirmationDate: (e as any).confirmation_date ?? '',
      contractType: (e as any).contract_type ?? '', employmentType: (e as any).employment_type ?? 'full_time',
      workLocation: (e as any).work_location ?? '', costCenterCode: (e as any).cost_center_code ?? '',
      legalEntity: (e as any).legal_entity ?? '',
      status: e.status as Employee['status'],
      basicSalary: Number(e.basic_salary ?? 0),
      allowanceTransport: Number((e as any).allowance_transport ?? 0),
      allowanceHousing: Number((e as any).allowance_housing ?? 0),
      payGradeLevel: (e as any).pay_grade_level ?? '', salaryCurrency: (e as any).salary_currency ?? 'ETB',
      paymentMethod: (e as any).payment_method ?? 'bank_transfer',
      bankCode: (e as any).bank_code ?? '', bankAccountNumber: (e as any).bank_account_number ?? '',
      bankBranchName: (e as any).bank_branch_name ?? '',
      taxIdTin: (e as any).tax_id_tin ?? '', pensionNumber: (e as any).pension_number ?? '',
      prevPensionNumber: (e as any).prev_pension_number ?? '',
      incomeTaxExempt: (e as any).income_tax_exempt ?? false, overtimePolicy: (e as any).overtime_policy ?? '',
      photo: e.photo_url, fingerprintId: e.fingerprint_id, rfidCard: e.rfid_card,
      telegramChatId: (e as any).telegram_chat_id ?? '',
      isArchived: (e as any).is_archived ?? false,
      createdAt: (e as any).created_at ?? '', updatedAt: (e as any).updated_at ?? '',
      documents: e.documents.map(d => ({ id: d.id, employeeId: e.id, type: d.doc_type as EmployeeDocument['type'], name: d.name, url: d.url ?? d.file, uploadedAt: d.uploaded_at })),
      customAttributes: ((e as any).custom_attributes as Record<string,string>) ?? {},
    } as Employee;
  }
  function mapDevice(d: api.ApiHRDevice): FingerprintDevice {
    return {
      id:            d.id,
      name:          d.name,
      deviceId:      d.device_id,
      ip:            d.ip_address,
      port:          d.port,
      branch:        d.branch,
      location:      d.location,
      timezone:      d.timezone,
      status:        d.status as FingerprintDevice['status'],
      lastSync:      d.last_sync ?? null,
      employeeCount: d.employee_count,
    };
  }
  function mapAttendance(a: api.ApiAttendanceRecord): AttendanceRecord {
    // Django TimeField returns 'HH:MM:SS' — strip seconds for the time input
    const trimTime = (t: string | null) => t ? t.slice(0, 5) : null;
    return {
      id:                    a.id,
      employeeId:            a.employee,
      employeeName:          a.employee_name,
      department:            a.department,
      date:                  a.date,
      checkIn:               trimTime(a.check_in),
      checkOut:              trimTime(a.check_out),
      lunchOut:              trimTime((a as any).lunch_out  ?? null),
      lunchIn:               trimTime((a as any).lunch_in   ?? null),
      workingHours:          Number(a.working_hours),
      lateMinutes:           a.late_minutes,
      earlyDepartureMinutes: a.early_departure_minutes,
      overtime:              Number(a.overtime),
      status:                a.status as AttendanceRecord['status'],
      source:                a.source as AttendanceRecord['source'],
      note:                  a.note,
      edited:                a.edited,
    };
  }
  function mapLeave(l: api.ApiLeaveRequest): LeaveRequest {
    return { id:l.id, employeeId:l.employee, employeeName:l.employee_name, department:l.department, leaveTypeId:l.leave_type, leaveTypeName:l.leave_type_name, startDate:l.start_date, endDate:l.end_date, days:l.days, reason:l.reason, status:l.status as LeaveRequest['status'], appliedOn:l.applied_on, reviewedBy:l.reviewed_by_name, reviewNote:l.review_note };
  }
  function mapLeaveBalance(b: api.ApiLeaveBalance): LeaveBalance {
    return {
      id:            b.id,
      employeeId:    b.employee,
      employeeName:  b.employee_name,
      employeeIdNo:  b.employee_id_no,
      department:    b.department,
      leaveTypeId:   b.leave_type,
      leaveTypeName: b.leave_type_name,
      daysAllowed:   b.days_allowed,
      paid:          b.paid,
      year:          b.year,
      allocatedDays: Number(b.allocated_days),
      usedDays:      Number(b.used_days),
      carryOver:     Number(b.carry_over),
      remainingDays: Number(b.remaining_days),
    };
  }
  function mapShift(s: api.ApiShift): Shift {
    return {
      id: s.id, name: s.name, type: s.shift_type as Shift['type'],
      startTime: s.start_time.slice(0,5), endTime: s.end_time.slice(0,5),
      breakMinutes: s.break_minutes,
      lunchStart:   (s as any).lunch_start  ?? '12:00',
      lunchEnd:     (s as any).lunch_end    ?? '13:00',
      splitSession: (s as any).split_session ?? false,
      color: s.color, departments: s.departments,
      description: s.description, daysOfWeek: s.days_of_week, isActive: s.is_active,
      isDefault:       (s as any).is_default       ?? false,
      exemptFromSign:  (s as any).exempt_from_sign  ?? false,
    };
  }
  function mapAssignment(a: api.ApiShiftAssignment): ShiftAssignment {
    return { id:a.id, employeeId:a.employee, employeeName:a.employee_name, department:a.department, shiftId:a.shift, shiftName:a.shift_name, shiftType:a.shift_type as ShiftAssignment['shiftType'], date:a.date, status:a.status as ShiftAssignment['status'], note:a.note, swappedWith:a.swapped_with };
  }

  // Use real dashboard stats when loaded, otherwise compute from local state
  const computedStats: HRDashboardStats = {
    totalEmployees: employees.filter(e => e.status !== 'inactive').length,
    presentToday:   attendance.filter(a => a.date === today && a.status === 'present').length,
    absentToday:    attendance.filter(a => a.date === today && a.status === 'absent').length,
    lateToday:      attendance.filter(a => a.date === today && a.status === 'late').length,
    onLeave:        attendance.filter(a => a.date === today && a.status === 'on_leave').length,
    overtimeToday:  attendance.filter(a => a.date === today && a.overtime > 0).reduce((s, a) => s + a.overtime, 0),
    deviceOnline:   devices.filter(d => d.status === 'online').length,
    deviceOffline:  devices.filter(d => d.status === 'offline').length,
    lastSyncTime:   devices.filter(d => d.lastSync).sort((a, b) => (b.lastSync ?? '').localeCompare(a.lastSync ?? ''))[0]?.lastSync ?? '',
    pendingLeaves:  leaves.filter(l => l.status === 'pending').length,
  };
  const stats = apiStats ?? computedStats;

  const addEmployee = useCallback((e: Omit<Employee, 'id' | 'documents'> & { shiftId?: number }) => {
    const fd = new FormData();
    // Core
    fd.append('employee_id',  e.employeeId);
    fd.append('name',         e.name);
    fd.append('email',        e.email);
    fd.append('phone',        e.phone);
    fd.append('gender',       e.gender);
    fd.append('status',       e.status);
    if (e.dob)           fd.append('dob',                 e.dob);
    fd.append('department',   String(e.department));
    fd.append('position',     String(e.position));
    fd.append('hire_date',    e.hireDate);
    // Name parts
    if (e.firstName)     fd.append('first_name',          e.firstName);
    if (e.middleName)    fd.append('middle_name',         e.middleName);
    if (e.lastName)      fd.append('last_name',           e.lastName);
    // Personal
    fd.append('nationality',  e.nationality);
    fd.append('address',      e.address);
    if (e.placeOfBirth)  fd.append('place_of_birth',      e.placeOfBirth);
    if (e.nationalId)    fd.append('national_id',         e.nationalId);
    if (e.maritalStatus) fd.append('marital_status',      e.maritalStatus);
    if (e.religion)      fd.append('religion',            e.religion);
    if (e.bloodType)     fd.append('blood_type',          e.bloodType);
    fd.append('disability_status', String(e.disabilityStatus));
    // Contact
    if (e.personalEmail)  fd.append('personal_email',     e.personalEmail);
    if (e.phoneAlt)       fd.append('phone_alt',          e.phoneAlt);
    if (e.workPhoneExt)   fd.append('work_phone_ext',     e.workPhoneExt);
    if (e.subCityZone)    fd.append('sub_city_zone',      e.subCityZone);
    if (e.emergencyContactName)  fd.append('emergency_contact_name',  e.emergencyContactName);
    if (e.emergencyContactPhone) fd.append('emergency_contact_phone', e.emergencyContactPhone);
    // Employment
    if (e.role)           fd.append('role',               e.role);
    if (e.supervisorId)   fd.append('supervisor',         String(e.supervisorId));
    if (e.terminationDate)  fd.append('termination_date',  e.terminationDate);
    if (e.probationEndDate) fd.append('probation_end_date',e.probationEndDate);
    if (e.confirmationDate) fd.append('confirmation_date', e.confirmationDate);
    if (e.contractType)   fd.append('contract_type',      e.contractType);
    if (e.employmentType) fd.append('employment_type',    e.employmentType);
    if (e.workLocation)   fd.append('work_location',      e.workLocation);
    if (e.costCenterCode) fd.append('cost_center_code',   e.costCenterCode);
    if (e.legalEntity)    fd.append('legal_entity',       e.legalEntity);
    // Payroll
    if (e.basicSalary)        fd.append('basic_salary',         String(e.basicSalary));
    if (e.allowanceTransport) fd.append('allowance_transport',  String(e.allowanceTransport));
    if (e.allowanceHousing)   fd.append('allowance_housing',    String(e.allowanceHousing));
    if (e.payGradeLevel)      fd.append('pay_grade_level',      e.payGradeLevel);
    if (e.salaryCurrency)     fd.append('salary_currency',      e.salaryCurrency);
    if (e.paymentMethod)      fd.append('payment_method',       e.paymentMethod);
    if (e.taxIdTin)           fd.append('tax_id_tin',           e.taxIdTin);
    if (e.pensionNumber)      fd.append('pension_number',       e.pensionNumber);
    if (e.prevPensionNumber)  fd.append('prev_pension_number',  e.prevPensionNumber);
    if (e.overtimePolicy)     fd.append('overtime_policy',      e.overtimePolicy);
    fd.append('income_tax_exempt', String(e.incomeTaxExempt));
    // Banking
    if (e.bankCode)           fd.append('bank_code',            e.bankCode);
    if (e.bankAccountNumber)  fd.append('bank_account_number',  e.bankAccountNumber);
    if (e.bankBranchName)     fd.append('bank_branch_name',     e.bankBranchName);
    // Biometrics
    if (e.fingerprintId) fd.append('fingerprint_id', e.fingerprintId);
    if (e.rfidCard)      fd.append('rfid_card',      e.rfidCard);
    if (e.telegramChatId)fd.append('telegram_chat_id',e.telegramChatId);
    // Custom attributes
    if ((e as any).customAttributes && Object.keys((e as any).customAttributes).length) {
      fd.append('custom_attributes', JSON.stringify((e as any).customAttributes));
    }

    // Optimistic local add — include photo preview and custom attrs immediately
    const tempId = Date.now();
    const tempEmp: Employee = {
      ...e, id: tempId, documents: [],
      photo: (e as any).photo || null,
      customAttributes: (e as any).customAttributes ?? {},
    } as any;
    setEmployees(prev => [...prev.filter(x => x.email !== e.email), tempEmp]);

    // If there's a photo file, send it with the create request
    if ((e as any)._photoFile) {
      fd.append('photo', (e as any)._photoFile);
    }

    api.createHREmployee(fd)
      .then(r => {
        // Replace temp with real id + real photo URL from server
        setEmployees(prev => prev.map(emp =>
          emp.id === tempId ? { ...mapEmployee(r as any), id: r.id } : emp
        ));

        // ── Auto-assign default shifts for next 365 days (1 full year) ────────
        // The backend already handles this in perform_create, but we also
        // update local state so the UI reflects assignments immediately
        // without a full page reload.
        const weekdayShift  = shifts.find(s => s.name === 'Standard Work Shift' && s.isActive)
                           ?? (e.shiftId && e.shiftId > 0 ? shifts.find(s => s.id === e.shiftId) : undefined);
        const saturdayShift = shifts.find(s => s.name === 'Saturday Shift' && s.isActive);

        const today = new Date();
        const localAssignments: ShiftAssignment[] = [];

        for (let delta = 0; delta < 365; delta++) {
          const d   = new Date(today);
          d.setDate(today.getDate() + delta);
          const jsDay  = d.getDay();     // 0=Sun,1=Mon…6=Sat  (JS convention)
          const dateStr = d.toISOString().split('T')[0];

          // Skip if already exists
          const alreadyExists = (sid: number) =>
            assignments.some(a => a.employeeId === r.id && a.date === dateStr)
            || localAssignments.some(a => a.employeeId === r.id && a.date === dateStr);

          let targetShift: typeof weekdayShift;
          if (jsDay >= 1 && jsDay <= 5 && weekdayShift)  targetShift = weekdayShift;   // Mon–Fri
          else if (jsDay === 6 && saturdayShift)          targetShift = saturdayShift;  // Saturday
          else continue;                                                                 // Sunday

          if (alreadyExists(targetShift!.id)) continue;

          const local: ShiftAssignment = {
            id:           Date.now() + delta,
            employeeId:   r.id,
            employeeName: e.name,
            department:   e.departmentName,
            shiftId:      targetShift!.id,
            shiftName:    targetShift!.name,
            shiftType:    targetShift!.type,
            date:         dateStr,
            status:       'scheduled',
            note:         'Auto-assigned on employee creation',
            swappedWith:  null,
          };
          localAssignments.push(local);
        }

        if (localAssignments.length > 0) {
          setAssignments(prev => [...prev, ...localAssignments]);
          // Backend already bulk-created these in perform_create; just refresh
          // assignments after a short delay so IDs are correct
          setTimeout(() => {
            api.fetchHRAssignments().then(data => {
              setAssignments(data.map((a: any) => ({
                id: a.id, employeeId: a.employee, employeeName: a.employee_name,
                department: a.department, shiftId: a.shift, shiftName: a.shift_name,
                shiftType: a.shift_type, date: a.date, status: a.status,
                note: a.note, swappedWith: a.swapped_with,
              })));
            }).catch(() => {});
          }, 1500);
        }
      })
      .catch(() => {
        // Keep optimistic employee on API failure, just with temp id
      });
  }, [shifts]);

  const updateEmployee = useCallback((id: number, data: Partial<Employee>) => {
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...data } : e));
    // Map camelCase → snake_case for PATCH
    const a: Record<string, unknown> = {};
    if (data.employeeId        !== undefined) a.employee_id          = data.employeeId;
    if (data.firstName         !== undefined) a.first_name           = data.firstName;
    if (data.middleName        !== undefined) a.middle_name          = data.middleName;
    if (data.lastName          !== undefined) a.last_name            = data.lastName;
    if (data.name              !== undefined) a.name                 = data.name;
    if (data.gender            !== undefined) a.gender               = data.gender;
    if (data.dob               !== undefined) a.dob                  = data.dob || null;
    if (data.placeOfBirth      !== undefined) a.place_of_birth       = data.placeOfBirth;
    if (data.nationality       !== undefined) a.nationality          = data.nationality;
    if (data.nationalId        !== undefined) a.national_id          = data.nationalId;
    if (data.maritalStatus     !== undefined) a.marital_status       = data.maritalStatus;
    if (data.religion          !== undefined) a.religion             = data.religion;
    if (data.bloodType         !== undefined) a.blood_type           = data.bloodType;
    if (data.disabilityStatus  !== undefined) a.disability_status    = data.disabilityStatus;
    if (data.email             !== undefined) a.email                = data.email;
    if (data.personalEmail     !== undefined) a.personal_email       = data.personalEmail;
    if (data.phone             !== undefined) a.phone                = data.phone;
    if (data.phoneAlt          !== undefined) a.phone_alt            = data.phoneAlt;
    if (data.workPhoneExt      !== undefined) a.work_phone_ext       = data.workPhoneExt;
    if (data.address           !== undefined) a.address              = data.address;
    if (data.subCityZone       !== undefined) a.sub_city_zone        = data.subCityZone;
    if (data.emergencyContactName  !== undefined) a.emergency_contact_name  = data.emergencyContactName;
    if (data.emergencyContactPhone !== undefined) a.emergency_contact_phone = data.emergencyContactPhone;
    if (data.department        !== undefined) a.department           = data.department;
    if (data.position          !== undefined) a.position             = data.position;
    if (data.role              !== undefined) a.role                 = data.role;
    if (data.supervisorId      !== undefined) a.supervisor           = data.supervisorId;
    if (data.hireDate          !== undefined) a.hire_date            = data.hireDate;
    if (data.terminationDate   !== undefined) a.termination_date     = data.terminationDate || null;
    if (data.probationEndDate  !== undefined) a.probation_end_date   = data.probationEndDate || null;
    if (data.confirmationDate  !== undefined) a.confirmation_date    = data.confirmationDate || null;
    if (data.contractType      !== undefined) a.contract_type        = data.contractType;
    if (data.employmentType    !== undefined) a.employment_type      = data.employmentType;
    if (data.workLocation      !== undefined) a.work_location        = data.workLocation;
    if (data.costCenterCode    !== undefined) a.cost_center_code     = data.costCenterCode;
    if (data.legalEntity       !== undefined) a.legal_entity         = data.legalEntity;
    if (data.status            !== undefined) a.status               = data.status;
    if (data.basicSalary       !== undefined) a.basic_salary         = data.basicSalary;
    if (data.allowanceTransport !== undefined) a.allowance_transport  = data.allowanceTransport;
    if (data.allowanceHousing  !== undefined) a.allowance_housing    = data.allowanceHousing;
    if (data.payGradeLevel     !== undefined) a.pay_grade_level      = data.payGradeLevel;
    if (data.salaryCurrency    !== undefined) a.salary_currency      = data.salaryCurrency;
    if (data.paymentMethod     !== undefined) a.payment_method       = data.paymentMethod;
    if (data.bankCode          !== undefined) a.bank_code            = data.bankCode;
    if (data.bankAccountNumber !== undefined) a.bank_account_number  = data.bankAccountNumber;
    if (data.bankBranchName    !== undefined) a.bank_branch_name     = data.bankBranchName;
    if (data.taxIdTin          !== undefined) a.tax_id_tin           = data.taxIdTin;
    if (data.pensionNumber     !== undefined) a.pension_number       = data.pensionNumber;
    if (data.prevPensionNumber !== undefined) a.prev_pension_number  = data.prevPensionNumber;
    if (data.incomeTaxExempt   !== undefined) a.income_tax_exempt    = data.incomeTaxExempt;
    if (data.overtimePolicy    !== undefined) a.overtime_policy      = data.overtimePolicy;
    if (data.fingerprintId     !== undefined) a.fingerprint_id       = data.fingerprintId ?? '';
    if (data.rfidCard          !== undefined) a.rfid_card            = data.rfidCard ?? '';
    if (data.telegramChatId    !== undefined) a.telegram_chat_id     = data.telegramChatId;
    if (data.isArchived        !== undefined) a.is_archived          = data.isArchived;
    if ((data as any).customAttributes !== undefined) a.custom_attributes = (data as any).customAttributes;

    // If a new photo file is attached, use FormData instead of JSON
    if ((data as any)._photoFile instanceof File) {
      const fd = new FormData();
      fd.append('photo', (data as any)._photoFile);
      Object.entries(a).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
          fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        }
      });
      api.updateHREmployee(id, fd).catch(() => {});
    } else {
      api.updateHREmployee(id, a).catch(() => {});
    }
  }, []);

  const toggleEmployeeStatus = useCallback((id: number) => {
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, status: e.status === 'active' ? 'inactive' : 'active' } : e));
    api.toggleHREmployeeStatus(id).catch(() => {});
  }, []);

  const addDocument = useCallback((empId: number, file: File, docType: EmployeeDocument['type'], name: string) => {
    // Optimistic local preview
    const tempId = Date.now();
    const tempDoc: EmployeeDocument = { id: tempId, employeeId: empId, type: docType, name, url: URL.createObjectURL(file), uploadedAt: new Date().toISOString() };
    setEmployees(prev => prev.map(e => e.id === empId ? { ...e, documents: [...e.documents, tempDoc] } : e));
    // Upload to backend
    const fd = new FormData();
    fd.append('file', file);
    fd.append('doc_type', docType);
    fd.append('name', name);
    api.uploadHRDocument(empId, fd)
      .then(r => setEmployees(prev => prev.map(e => e.id === empId
        ? { ...e, documents: e.documents.map(d => d.id === tempId ? { id:r.id, employeeId:empId, type:r.doc_type as EmployeeDocument['type'], name:r.name, url:r.url??r.file, uploadedAt:r.uploaded_at } : d) }
        : e)))
      .catch(() => {}); // keep the blob URL on failure — still usable this session
  }, []);

  const deleteDocument = useCallback((empId: number, docId: number) => {
    setEmployees(prev => prev.map(e => e.id === empId ? { ...e, documents: e.documents.filter(d => d.id !== docId) } : e));
    api.deleteHRDocument(docId).catch(() => {});
  }, []);

  const editAttendance = useCallback((id: number, data: Partial<AttendanceRecord>) => {
    setAttendance(prev => prev.map(a => a.id === id ? { ...a, ...data, edited: true } : a));
    // Map camelCase frontend fields → snake_case API fields
    const apiData: Record<string, unknown> = {};
    if (data.checkIn              !== undefined) apiData.check_in               = data.checkIn;
    if (data.checkOut             !== undefined) apiData.check_out              = data.checkOut;
    if ((data as any).lunchOut    !== undefined) apiData.lunch_out              = (data as any).lunchOut;
    if ((data as any).lunchIn     !== undefined) apiData.lunch_in               = (data as any).lunchIn;
    if (data.status               !== undefined) apiData.status                 = data.status;
    if (data.note                 !== undefined) apiData.note                   = data.note;
    if (data.workingHours         !== undefined) apiData.working_hours          = data.workingHours;
    if (data.lateMinutes          !== undefined) apiData.late_minutes           = data.lateMinutes;
    if (data.earlyDepartureMinutes!== undefined) apiData.early_departure_minutes= data.earlyDepartureMinutes;
    if (data.overtime             !== undefined) apiData.overtime               = data.overtime;
    api.updateHRAttendance(id, apiData).catch(() => {});
  }, []);

  const deleteAttendance = useCallback((id: number) => {
    setAttendance(prev => prev.filter(a => a.id !== id));
    api.deleteHRAttendance(id).catch(() => {});
  }, []);

  const loadAttendance = useCallback(async (params: { date?: string; month?: string }) => {
    try {
      const records = await api.fetchHRAttendance(params);
      const mapped = records.map(mapAttendance);
      setAttendance(prev => {
        // Merge: replace records matching the fetched date/month, keep the rest
        if (params.date) {
          return [...prev.filter(a => a.date !== params.date), ...mapped];
        }
        if (params.month) {
          return [...prev.filter(a => !a.date.startsWith(params.month!)), ...mapped];
        }
        return mapped;
      });
    } catch { /* keep existing data on error */ }
  }, []);

  const addManualAttendance = useCallback((record: Omit<AttendanceRecord, 'id'>) => {
    const local = { ...record, id: Date.now() };
    setAttendance(prev => [...prev, local]);
    // Map to snake_case for the API
    const apiPayload = {
      employee:                record.employeeId,
      date:                    record.date,
      check_in:                record.checkIn,
      lunch_out:               (record as any).lunchOut ?? null,
      lunch_in:                (record as any).lunchIn  ?? null,
      check_out:               record.checkOut,
      working_hours:           record.workingHours,
      late_minutes:            record.lateMinutes,
      early_departure_minutes: record.earlyDepartureMinutes,
      overtime:                record.overtime,
      status:                  record.status,
      source:                  record.source,
      note:                    record.note,
    };
    api.createHRAttendance(apiPayload)
      .then(r => setAttendance(prev => prev.map(a => a.id === local.id ? { ...record, id: r.id } : a)))
      .catch(() => {});
  }, []);

  const syncDevice = useCallback((deviceId: number) => {
    setDevices(prev => prev.map(d => d.id === deviceId ? { ...d, status: 'syncing' as const, lastSync: new Date().toISOString() } : d));

    const today      = new Date().toISOString().split('T')[0];
    const todayDow   = new Date().getDay(); // 0=Sun…6=Sat
    const activeEmps = employees.filter(e => e.status === 'active');

    setTimeout(() => {
      setAttendance(prev => {
        const todayExistingIds = new Set(prev.filter(a => a.date === today).map(a => a.employeeId));
        const newRecords: typeof prev = [];

        activeEmps.forEach(emp => {
          if (todayExistingIds.has(emp.id)) return;

          // ── Resolve this employee's shift for today ───────────────────────
          const assignment  = assignments.find(a => a.employeeId === emp.id && a.date === today);
          const shiftFromAss = assignment ? shifts.find(s => s.id === assignment.shiftId) : undefined;
          // Fallback: any active shift for this department running today
          const deptShift   = shiftFromAss
            ?? shifts.find(s => s.isActive && s.departments.includes(emp.department) && s.daysOfWeek.includes(todayDow));

          const shiftStart  = deptShift?.startTime  ?? '08:00';
          const shiftEnd    = deptShift?.endTime    ?? '17:00';
          const breakMins   = deptShift?.breakMinutes ?? 30;

          const [sH, sM] = shiftStart.split(':').map(Number);
          const [eH, eM] = shiftEnd.split(':').map(Number);
          const shiftStartMins = sH * 60 + sM;
          const shiftEndMins   = eH * 60 + eM;
          const shiftDurMins   = shiftEndMins < shiftStartMins
            ? (shiftEndMins + 1440 - shiftStartMins)
            : (shiftEndMins - shiftStartMins);
          const shiftNetHours  = Math.round(((shiftDurMins - breakMins) / 60) * 100) / 100;

          const roll = Math.random();
          let status: 'present' | 'late' | 'absent' | 'on_leave' = 'present';
          let checkIn: string | null  = null;
          let checkOut: string | null = null;
          let lateMinutes  = 0;
          let workingHours = 0;
          let overtime     = 0;

          if (roll < 0.60) {
            // On time: arrive 0–5 min before shift start
            const jitter = Math.floor(Math.random() * 6);
            const ciMins = shiftStartMins - jitter;
            checkIn  = `${String(Math.floor(ciMins/60)%24).padStart(2,'0')}:${String(ciMins%60).padStart(2,'0')}`;
            // Checkout = shift end ±15 min
            const coJitter = Math.floor(Math.random() * 31) - 5;
            const coMins   = shiftEndMins + coJitter;
            checkOut = `${String(Math.floor(((coMins%1440)+1440)%1440/60)).padStart(2,'0')}:${String(((coMins%1440)+1440)%1440%60).padStart(2,'0')}`;
            workingHours = shiftNetHours;
            overtime     = coJitter > 0 ? Math.round((coJitter / 60) * 100) / 100 : 0;
            status       = 'present';

          } else if (roll < 0.80) {
            // Late: 10–45 min after shift start
            lateMinutes  = 10 + Math.floor(Math.random() * 36);
            const ciMins = shiftStartMins + lateMinutes;
            checkIn  = `${String(Math.floor(ciMins/60)%24).padStart(2,'0')}:${String(ciMins%60).padStart(2,'0')}`;
            checkOut = shiftEnd; // leave on time
            workingHours = Math.max(0, Math.round((shiftNetHours - lateMinutes / 60) * 100) / 100);
            status       = 'late';

          } else if (roll < 0.95) {
            status = 'absent';
          } else {
            status = 'on_leave';
          }

          newRecords.push({
            id:                    Date.now() + emp.id,
            employeeId:            emp.id,
            employeeName:          emp.name,
            department:            emp.departmentName,
            date:                  today,
            checkIn,
            lunchOut:              null,
            lunchIn:               null,
            checkOut,
            workingHours,
            lateMinutes,
            earlyDepartureMinutes: 0,
            overtime,
            status,
            source:                'fingerprint',
            note:                  `Auto-sync · device ${deviceId}${deptShift ? ` · ${deptShift.name}` : ''}`,
            edited:                false,
          });
        });

        return [...prev, ...newRecords];
      });

      setDevices(prev => prev.map(d => d.id === deviceId
        ? { ...d, status: 'online' as const, lastSync: new Date().toISOString(), employeeCount: activeEmps.length }
        : d
      ));

      api.syncHRDevice(deviceId).catch(() => {});
    }, 2000);
  }, [employees, assignments, shifts]);

  const addLeaveRequest = useCallback((req: { employeeId: number; leaveTypeId: number; startDate: string; endDate: string; days: number; reason: string }) => {
    const emp      = employees.find(e => e.id === req.employeeId);
    const lt       = leaveTypes.find(l => l.id === req.leaveTypeId);
    const local: LeaveRequest = {
      id:            Date.now(),
      employeeId:    req.employeeId,
      employeeName:  emp?.name ?? '',
      department:    emp?.departmentName ?? '',
      leaveTypeId:   req.leaveTypeId,
      leaveTypeName: lt?.name ?? '',
      startDate:     req.startDate,
      endDate:       req.endDate,
      days:          req.days,
      reason:        req.reason,
      status:        'pending',
      appliedOn:     new Date().toISOString(),
      reviewedBy:    null,
      reviewNote:    '',
    };
    setLeaves(prev => [local, ...prev]);
    api.createHRLeave({
      employee:   req.employeeId,
      leave_type: req.leaveTypeId,
      start_date: req.startDate,
      end_date:   req.endDate,
      days:       req.days,
      reason:     req.reason,
    }).then(r => setLeaves(prev => prev.map(l => l.id === local.id ? { ...local, id: r.id } : l)))
      .catch((error: any) => {
        // Remove optimistic record on failure and show error
        setLeaves(prev => prev.filter(l => l.id !== local.id));
        const body = error?.body;
        const msg  = (typeof body === 'object' && body !== null)
          ? (body.detail ?? JSON.stringify(body))
          : error?.message ?? 'Failed to create leave request';
        alert(`Leave request failed:\n\n${msg}`);
      });
  }, [employees, leaveTypes]);

  const addLeaveType = useCallback((lt: Omit<LeaveType, 'id'>) => {
    const local = { ...lt, id: Date.now() };
    setLeaveTypes(prev => [...prev, local]);
    api.createHRLeaveType({ name:lt.name, days_allowed:lt.daysAllowed, paid:lt.paid, description:lt.description }).then(r => setLeaveTypes(prev => prev.map(l => l.id === local.id ? { ...lt, id: r.id } : l))).catch(() => {});
  }, []);

  const updateLeaveType = useCallback((id: number, data: Partial<LeaveType>) => {
    setLeaveTypes(prev => prev.map(l => l.id === id ? { ...l, ...data } : l));
    const apiData: Record<string, unknown> = {};
    if (data.name        !== undefined) apiData.name         = data.name;
    if (data.daysAllowed !== undefined) apiData.days_allowed = data.daysAllowed;
    if (data.paid        !== undefined) apiData.paid         = data.paid;
    if (data.description !== undefined) apiData.description  = data.description;
    api.updateHRLeaveType(id, apiData as any).catch(() => {});
  }, []);

  const deleteLeaveType = useCallback((id: number) => {
    setLeaveTypes(prev => prev.filter(l => l.id !== id));
    api.deleteHRLeaveType(id).catch(() => {});
  }, []);

  const deleteLeaveRequest = useCallback((id: number) => {
    setLeaves(prev => prev.filter(l => l.id !== id));
    api.deleteHRLeave(id).catch(() => {});
  }, []);

  const reviewLeave = useCallback((id: number, status: 'approved' | 'rejected', note: string) => {
    // Optimistic update
    setLeaves(prev => prev.map(l => l.id === id ? { ...l, status, reviewNote: note, reviewedBy: 'HR Officer' } : l));
    api.reviewHRLeave(id, status, note)
      .then(r => {
        // Replace optimistic record with real server response
        setLeaves(prev => prev.map(l => l.id === id ? {
          ...l,
          id:           r.id,
          status:       r.status as any,
          reviewNote:   r.review_note,
          reviewedBy:   (r as any).reviewed_by_name ?? 'HR Officer',
        } : l));
        // Re-fetch balances after review so counts stay accurate
        if (status === 'approved' || status === 'rejected') {
          api.fetchHRLeaveBalances().then(bs => setLeaveBalances(bs.map(mapLeaveBalance))).catch(() => {});
        }
      })
      .catch((error: any) => {
        // Revert optimistic update on failure
        setLeaves(prev => prev.map(l => l.id === id ? { ...l, status: 'pending' } : l));
        const body = error?.body;
        const msg  = (typeof body === 'object' && body !== null)
          ? (body.detail ?? JSON.stringify(body))
          : error?.message ?? 'Failed to review leave request';
        alert(`Leave review failed:\n\n${msg}`);
      });
  }, []);

  const refreshLeaveBalances = useCallback(async (employeeId?: number, year?: number) => {
    try {
      const params: { employee?: number; year?: number } = {};
      if (employeeId) params.employee = employeeId;
      if (year)       params.year     = year;
      const bs = await api.fetchHRLeaveBalances(params);
      if (employeeId) {
        // Merge: replace this employee's records, keep everyone else
        setLeaveBalances(prev => [
          ...prev.filter(b => b.employeeId !== employeeId),
          ...bs.map(mapLeaveBalance),
        ]);
      } else if (year) {
        // Merge: replace this year's records, keep other years in state
        setLeaveBalances(prev => [
          ...prev.filter(b => b.year !== year),
          ...bs.map(mapLeaveBalance),
        ]);
      } else {
        setLeaveBalances(bs.map(mapLeaveBalance));
      }
    } catch { /* ignore */ }
  }, []);

  const updateLeaveBalance = useCallback((id: number, data: Partial<LeaveBalance>) => {
    setLeaveBalances(prev => prev.map(b => b.id === id ? { ...b, ...data } : b));
    const apiData: Record<string, unknown> = {};
    if (data.allocatedDays !== undefined) apiData.allocated_days = data.allocatedDays;
    if (data.usedDays      !== undefined) apiData.used_days      = data.usedDays;
    if (data.carryOver     !== undefined) apiData.carry_over     = data.carryOver;
    api.updateHRLeaveBalance(id, apiData as any).catch(() => {});
  }, []);

  const initLeaveBalances = useCallback(async (year: number) => {
    const result = await api.initHRLeaveBalances(year);
    await refreshLeaveBalances();
    return result.created;
  }, [refreshLeaveBalances]);

  // ── Helper: create local assignment records for a default shift ──────────────
  const _localAutoAssignDefault = useCallback((
    shift: Shift,
    empList: Employee[],
    existingAssignments: ShiftAssignment[],
    realShiftId: number,
  ): ShiftAssignment[] => {
    const daysAhead = 365;
    const today = new Date();
    const newAssignments: ShiftAssignment[] = [];

    const activeEmps = empList.filter(e =>
      ['active', 'on_leave', 'probation'].includes(e.status)
    );

    // Build a set of already-assigned (employeeId, date) pairs FOR THIS SPECIFIC SHIFT
    // Only skip if the SAME shift is already there — different shifts on same day are OK
    const alreadyHasThisShift = new Set(
      existingAssignments
        .filter(a => a.shiftId === realShiftId)
        .map(a => `${a.employeeId}|${a.date}`)
    );

    for (const emp of activeEmps) {
      for (let delta = 0; delta < daysAhead; delta++) {
        const d = new Date(today);
        d.setDate(today.getDate() + delta);
        const dateStr = d.toISOString().split('T')[0];

        // JS getDay(): 0=Sun, 1=Mon … 6=Sat — matches our daysOfWeek format exactly
        const jsDay = d.getDay();

        // Skip if shift not active on this day
        if (!shift.daysOfWeek.includes(jsDay)) continue;

        // Skip only if THIS exact shift is already assigned for this employee on this date
        const key = `${emp.id}|${dateStr}`;
        if (alreadyHasThisShift.has(key)) continue;
        if (newAssignments.some(a => a.employeeId === emp.id && a.date === dateStr && a.shiftId === realShiftId)) continue;

        newAssignments.push({
          id: Date.now() + delta * 1000 + emp.id,
          employeeId:   emp.id,
          employeeName: emp.name,
          department:   emp.departmentName,
          shiftId:      realShiftId,
          shiftName:    shift.name,
          shiftType:    shift.type,
          date:         dateStr,
          status:       'scheduled',
          note:         `Auto-assigned — default shift "${shift.name}"`,
          swappedWith:  null,
        });
      }
    }

    return newAssignments;
  }, []);

  const addShift = useCallback(async (s: Omit<Shift, 'id'>) => {
    const tempId = Date.now();
    const local: Shift = { ...s, id: tempId };
    setShifts(prev => [...prev, local]);

    try {
      const result = await api.createHRShift({
        name:          s.name,
        shift_type:    s.type,
        start_time:    s.startTime,
        end_time:      s.endTime,
        break_minutes: s.breakMinutes,
        color:         s.color,
        departments:   s.departments,
        description:   s.description,
        days_of_week:  s.daysOfWeek,
        is_active:     s.isActive,
        is_default:    s.isDefault ?? false,
        exempt_from_sign: (s as any).exemptFromSign ?? false,
        split_session: s.splitSession,
        lunch_start:   s.lunchStart,
        lunch_end:     s.lunchEnd,
      } as any);

      // Replace temp with real server ID
      const realShift: Shift = { ...s, id: result.id };
      setShifts(prev => prev.map(sh => sh.id === tempId ? realShift : sh));

      // If created as default shift → auto-assign to all active employees
      if (s.isDefault) {
        // Get current assignments snapshot
        const currentAssigns = await new Promise<ShiftAssignment[]>(resolve => {
          setAssignments(prev => { resolve(prev); return prev; });
        });
        const newLocals = _localAutoAssignDefault(realShift, employees, currentAssigns, result.id);
        if (newLocals.length > 0) {
          setAssignments(prev => [...prev, ...newLocals]);
        }

        // Refresh from backend to replace temp IDs with real assignment IDs
        try {
          const backendAssigns = await api.fetchHRAssignments();
          setAssignments(backendAssigns.map(mapAssignment));
        } catch { /* keep optimistic locals on API failure */ }
      }

    } catch (error: any) {
      setShifts(prev => prev.filter(sh => sh.id !== tempId));
      // error shape from request(): { status, body } — not axios { response.data }
      const body = error?.body;
      const msg  = (typeof body === 'object' && body !== null)
        ? (body.detail ?? body.name?.[0] ?? body.shift_type?.[0] ?? JSON.stringify(body))
        : error?.message
        ?? 'Failed to create shift';
      console.error('❌ Shift creation error:', error);
      alert(`Failed to create shift:\n\n${msg}`);
      throw error;
    }
  }, [employees, _localAutoAssignDefault]);

  const updateShift = useCallback(async (id: number, data: Partial<Shift>) => {
    // Capture current shift for potential rollback
    let oldShift: Shift | undefined;
    setShifts(prev => {
      oldShift = prev.find(s => s.id === id);
      return prev.map(s => s.id === id ? { ...s, ...data } : s);
    });

    try {
      const apiData: Record<string, unknown> = {};
      if (data.name         !== undefined) apiData.name          = data.name;
      if (data.type         !== undefined) apiData.shift_type    = data.type;
      if (data.startTime    !== undefined) apiData.start_time    = data.startTime;
      if (data.endTime      !== undefined) apiData.end_time      = data.endTime;
      if (data.breakMinutes !== undefined) apiData.break_minutes = data.breakMinutes;
      if (data.color        !== undefined) apiData.color         = data.color;
      if (data.departments  !== undefined) apiData.departments   = data.departments;
      if (data.description  !== undefined) apiData.description   = data.description;
      if (data.daysOfWeek   !== undefined) apiData.days_of_week  = data.daysOfWeek;
      if (data.isActive     !== undefined) apiData.is_active     = data.isActive;
      if (data.isDefault    !== undefined) apiData.is_default    = data.isDefault;
      if ((data as any).exemptFromSign !== undefined) apiData.exempt_from_sign = (data as any).exemptFromSign;
      if (data.splitSession !== undefined) apiData.split_session = data.splitSession;
      if (data.lunchStart   !== undefined) apiData.lunch_start   = data.lunchStart;
      if (data.lunchEnd     !== undefined) apiData.lunch_end     = data.lunchEnd;

      await api.updateHRShift(id, apiData);

      // If is_default was just turned ON (false → true) → apply auto-assignment
      const wasDefault = oldShift?.isDefault ?? false;
      if (data.isDefault === true && !wasDefault) {
        // Build the updated shift object to pass to the helper
        const updatedShift: Shift = { ...(oldShift as Shift), ...data, id };
        const currentAssigns = await new Promise<ShiftAssignment[]>(resolve => {
          setAssignments(prev => { resolve(prev); return prev; });
        });
        const newLocals = _localAutoAssignDefault(updatedShift, employees, currentAssigns, id);
        if (newLocals.length > 0) {
          setAssignments(prev => [...prev, ...newLocals]);
        }

        // Refresh from backend to get real assignment IDs
        try {
          const backendAssigns = await api.fetchHRAssignments();
          setAssignments(backendAssigns.map(mapAssignment));
        } catch { /* keep local assignments on API failure */ }
      }

    } catch (error: any) {
      // Revert optimistic update
      if (oldShift) setShifts(prev => prev.map(s => s.id === id ? oldShift! : s));
      // error shape from request(): { status, body } — not axios { response.data }
      const body = error?.body;
      const msg  = (typeof body === 'object' && body !== null)
        ? (body.detail ?? body.name?.[0] ?? body.shift_type?.[0] ?? JSON.stringify(body))
        : error?.message
        ?? 'Failed to update shift';
      console.error('Failed to update shift:', error);
      alert(`Failed to update shift:\n\n${msg}`);
      throw error;
    }
  }, [employees, _localAutoAssignDefault]);

  const removeShift = useCallback((id: number) => {
    // Optimistic remove — save old list for rollback
    let removed: Shift | undefined;
    setShifts(prev => {
      removed = prev.find(s => s.id === id);
      return prev.filter(s => s.id !== id);
    });
    api.deleteHRShift(id).catch((error: any) => {
      // Rollback on failure
      if (removed) setShifts(prev => [...prev, removed!].sort((a, b) => a.id - b.id));
      const body = error?.body;
      const msg  = (typeof body === 'object' && body !== null)
        ? (body.detail ?? JSON.stringify(body))
        : error?.message ?? 'Failed to delete shift';
      console.error('Failed to delete shift:', error);
      alert(`Failed to delete shift:\n\n${msg}`);
    });
  }, []);

  const addAssignment = useCallback(async (a: Omit<ShiftAssignment, 'id'>) => {
    const local = { ...a, id: Date.now() };
    setAssignments(prev => [...prev, local]);
    
    try {
      const result = await api.createHRAssignment({ 
        employee: a.employeeId, 
        shift: a.shiftId, 
        date: a.date, 
        status: a.status, 
        note: a.note 
      });
      
      setAssignments(prev => prev.map(x => x.id === local.id ? { ...a, id: result.id } : x));
      console.log('✅ Shift assignment created successfully');
      
    } catch (error: any) {
      // Remove optimistic assignment on error
      setAssignments(prev => prev.filter(x => x.id !== local.id));

      // Extract error message — request() throws { status, body }, not axios shape
      const body = error?.body;
      const errorMsg = (typeof body === 'object' && body !== null)
        ? (body.detail ?? body.message ?? JSON.stringify(body))
        : error?.message
        ?? 'Failed to create shift assignment';

      console.error('❌ Shift assignment error:', errorMsg);
      alert(`Failed to assign shift:\n\n${errorMsg}`);
      throw error;
    }
  }, []);

  const updateAssignment = useCallback((id: number, data: Partial<ShiftAssignment>) => {
    setAssignments(prev => prev.map(a => a.id === id ? { ...a, ...data } : a));
    // Map camelCase → snake_case for PATCH
    const apiData: Record<string, unknown> = {};
    if (data.status      !== undefined) apiData.status       = data.status;
    if (data.note        !== undefined) apiData.note         = data.note;
    if (data.shiftId     !== undefined) apiData.shift        = data.shiftId;
    if (data.employeeId  !== undefined) apiData.employee     = data.employeeId;
    if (data.swappedWith !== undefined) apiData.swapped_with = data.swappedWith;
    api.updateHRAssignment(id, apiData).catch(() => {});
  }, []);

  const removeAssignment = useCallback((id: number) => {
    setAssignments(prev => prev.filter(a => a.id !== id));
    api.deleteHRAssignment(id).catch(() => {});
  }, []);

  const swapShift = useCallback((a1id: number, a2id: number) => {
    setAssignments(prev => {
      const a1 = prev.find(a => a.id === a1id); const a2 = prev.find(a => a.id === a2id);
      if (!a1 || !a2) return prev;
      return prev.map(a => {
        if (a.id === a1id) return { ...a, shiftId: a2.shiftId, shiftName: a2.shiftName, shiftType: a2.shiftType, status: 'swapped' as const, swappedWith: a2.employeeId };
        if (a.id === a2id) return { ...a, shiftId: a1.shiftId, shiftName: a1.shiftName, shiftType: a1.shiftType, status: 'swapped' as const, swappedWith: a1.employeeId };
        return a;
      });
    });
    api.swapHRShifts(a1id, a2id).catch(() => {});
  }, []);

  const addDevice = useCallback((d: Omit<FingerprintDevice, 'id'>) => {
    const local = { ...d, id: Date.now() };
    setDevices(prev => [...prev, local]);
    api.createHRDevice({ name:d.name, device_id:d.deviceId, ip_address:d.ip, port:d.port, branch:d.branch, location:d.location, timezone:d.timezone, employee_count:d.employeeCount }).then(r => setDevices(prev => prev.map(x => x.id === local.id ? { ...d, id: r.id } : x))).catch(() => {});
  }, []);

  const updateDevice = useCallback((id: number, data: Partial<FingerprintDevice>) => {
    setDevices(prev => prev.map(d => d.id === id ? { ...d, ...data } : d));
    // Map camelCase → snake_case for PATCH
    const apiData: Record<string, unknown> = {};
    if (data.name          !== undefined) apiData.name           = data.name;
    if (data.deviceId      !== undefined) apiData.device_id      = data.deviceId;
    if (data.ip            !== undefined) apiData.ip_address     = data.ip;
    if (data.port          !== undefined) apiData.port           = data.port;
    if (data.branch        !== undefined) apiData.branch         = data.branch;
    if (data.location      !== undefined) apiData.location       = data.location;
    if (data.timezone      !== undefined) apiData.timezone       = data.timezone;
    if (data.status        !== undefined) apiData.status         = data.status;
    if (data.employeeCount !== undefined) apiData.employee_count = data.employeeCount;
    api.updateHRDevice(id, apiData).catch(() => {});
  }, []);

  const removeDevice = useCallback((id: number) => {
    setDevices(prev => prev.filter(d => d.id !== id));
    api.deleteHRDevice(id).catch(() => {});
  }, []);

  // ── Holidays & Weekends ──────────────────────────────────────────────────────

  const loadHolidays = useCallback(async () => {
    try {
      const list = await api.fetchHRHolidays({ active: true });
      if (list.length > 0) {
        setHolidays(list);
        localStorage.setItem('hr_calendar_holidays', JSON.stringify(list));
      } else {
        // Backend has no holidays yet — seed with defaults
        const saved = localStorage.getItem('hr_calendar_holidays');
        setHolidays(saved ? JSON.parse(saved) : DEFAULT_HOLIDAYS);
      }
    } catch {
      // Offline / error — use localStorage cache or built-in defaults
      const saved = localStorage.getItem('hr_calendar_holidays');
      setHolidays(saved ? JSON.parse(saved) : DEFAULT_HOLIDAYS);
    }
  }, []);

  const saveHoliday = useCallback(async (h: { name: string; date: string; recurring: boolean; note?: string }) => {
    const created = await api.createHRHoliday(h);
    setHolidays(prev => {
      const next = [...prev, created];
      localStorage.setItem('hr_calendar_holidays', JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteHoliday = useCallback(async (id: number) => {
    await api.deleteHRHoliday(id);
    setHolidays(prev => {
      const next = prev.filter(h => h.id !== id);
      localStorage.setItem('hr_calendar_holidays', JSON.stringify(next));
      return next;
    });
  }, []);

  const bulkSaveHolidays = useCallback(async (list: { name: string; date: string; recurring: boolean; note?: string }[]) => {
    const created = await api.bulkReplaceHRHolidays(list);
    setHolidays(created);
    localStorage.setItem('hr_calendar_holidays', JSON.stringify(created));
  }, []);

  const saveWeekendDays = useCallback(async (days: number[]) => {
    setWeekendDays(days);
    localStorage.setItem('hr_calendar_weekends', JSON.stringify(days));
    // Persist to backend — silently ignore permission errors for read-only roles
    api.updateHRConfiguration({ weekend_days: days }).catch(() => {});
  }, []);

  return (
    <HRCtx.Provider value={{
      loading,
      employees, departments, positions, devices, attendance, leaveTypes, leaves,
      shifts, assignments, stats,
      leaveBalances, refreshLeaveBalances, updateLeaveBalance, initLeaveBalances,
      addEmployee, updateEmployee, toggleEmployeeStatus, addDocument, deleteDocument,
      editAttendance, addManualAttendance, deleteAttendance, loadAttendance, syncDevice,
      addLeaveType, updateLeaveType, deleteLeaveType, addLeaveRequest, deleteLeaveRequest, reviewLeave,
      addShift, updateShift, removeShift,
      addAssignment, updateAssignment, removeAssignment, swapShift,
      addDevice, updateDevice, removeDevice,
      // Holidays & Weekends
      holidays, weekendDays, loadHolidays, saveHoliday, deleteHoliday, bulkSaveHolidays, saveWeekendDays,
    }}>
      {children}
    </HRCtx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHR(): HRContextValue {
  const ctx = useContext(HRCtx);
  if (!ctx) throw new Error('useHR must be used within HRProvider');
  return ctx;
}
