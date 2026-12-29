// â”€â”€ HR Module Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type EmployeeStatus = 'active' | 'inactive' | 'on_leave' | 'terminated' | 'probation';
export type Gender         = 'male' | 'female' | 'other';
export type LeaveStatus    = 'pending' | 'approved' | 'rejected';
export type DeviceStatus   = 'online' | 'offline' | 'syncing';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'on_leave';
export type ShiftType      = 'morning' | 'evening' | 'night' | 'rotational' | 'flexible';
export type ScheduleStatus = 'scheduled' | 'completed' | 'missed' | 'swapped';

export interface Department {
  id:          number;
  name:        string;
  description: string;
  manager:     string;
  headCount:   number;
}

export interface Position {
  id:         number;
  title:      string;
  department: number;
  level:      string;
}

export interface Employee {
  id:              number;
  employeeId:      string;

  // Name parts
  firstName:       string;
  middleName:      string;
  lastName:        string;
  name:            string;   // full display name

  // Personal
  gender:          Gender;
  dob:             string;
  placeOfBirth:    string;
  nationality:     string;
  nationalId:      string;
  maritalStatus:   string;
  religion:        string;
  bloodType:       string;
  disabilityStatus: boolean;

  // Contact
  email:           string;
  personalEmail:   string;
  phone:           string;
  phoneAlt:        string;
  workPhoneExt:    string;
  address:         string;
  subCityZone:     string;
  emergencyContactName:  string;
  emergencyContactPhone: string;

  // Assignment
  department:      number;
  departmentName:  string;
  position:        number;
  positionTitle:   string;
  role:            string;
  supervisorId:    number | null;
  supervisorName:  string;
  hireDate:        string;
  terminationDate: string;
  probationEndDate:   string;
  confirmationDate:   string;
  contractType:    string;
  employmentType:  string;
  workLocation:    string;
  costCenterCode:  string;
  legalEntity:     string;
  status:          EmployeeStatus;

  // Payroll
  basicSalary:         number;
  allowanceTransport:  number;
  allowanceHousing:    number;
  payGradeLevel:       string;
  salaryCurrency:      string;
  paymentMethod:       string;
  bankCode:            string;
  bankAccountNumber:   string;
  bankBranchName:      string;
  taxIdTin:            string;
  pensionNumber:       string;
  prevPensionNumber:   string;
  incomeTaxExempt:     boolean;
  overtimePolicy:      string;

  // Biometrics & access
  photo:           string | null;
  photoUrl:        string | null;  // Absolute URL from backend
  fingerprintId:   string | null;
  rfidCard:        string | null;
  telegramChatId:  string;

  // Audit
  isArchived:        boolean;
  createdAt:         string;
  updatedAt:         string;

  // Custom attributes (admin-defined post-deployment fields)
  customAttributes:  Record<string, string>;

  documents:         EmployeeDocument[];
}

export interface EmployeeDocument {
  id:         number;
  employeeId: number;
  type:       'contract' | 'id' | 'cv' | 'certificate' | 'other';
  name:       string;
  url:        string;
  uploadedAt: string;
}

export interface FingerprintDevice {
  id:           number;
  name:         string;
  deviceId:     string;
  ip:           string;
  port:         number;
  branch:       string;
  location:     string;
  timezone:     string;
  status:       DeviceStatus;
  lastSync:     string | null;
  employeeCount: number;
}

export interface AttendanceRecord {
  id:           number;
  employeeId:   number;
  employeeName: string;
  department:   string;
  date:         string;
  checkIn:      string | null;    // Session 1 check-in
  checkOut:     string | null;    // Session 2 check-out (end of day)
  lunchOut:     string | null;    // Session 1 check-out / lunch start
  lunchIn:      string | null;    // Session 2 check-in / lunch end
  workingHours: number;
  lateMinutes:  number;
  earlyDepartureMinutes: number;
  overtime:     number;
  status:       AttendanceStatus;
  source:       'fingerprint' | 'manual' | 'rfid';
  note:         string;
  edited:       boolean;
}

export interface LeaveType {
  id:          number;
  name:        string;
  daysAllowed: number;
  paid:        boolean;
  description: string;
}

export interface LeaveRequest {
  id:           number;
  employeeId:   number;
  employeeName: string;
  department:   string;
  leaveTypeId:  number;
  leaveTypeName:string;
  startDate:    string;
  endDate:      string;
  days:         number;
  reason:       string;
  status:       LeaveStatus;
  appliedOn:    string;
  reviewedBy:   string | null;
  reviewNote:   string;
}

export interface LeaveBalance {
  id:            number;
  employeeId:    number;
  employeeName:  string;
  employeeIdNo:  string;
  department:    string;
  leaveTypeId:   number;
  leaveTypeName: string;
  daysAllowed:   number;
  paid:          boolean;
  year:          number;
  allocatedDays: number;
  usedDays:      number;
  carryOver:     number;
  remainingDays: number;
}

export interface HRDashboardStats {
  totalEmployees:   number;
  presentToday:     number;
  absentToday:      number;
  lateToday:        number;
  onLeave:          number;
  overtimeToday:    number;
  deviceOnline:     number;
  deviceOffline:    number;
  lastSyncTime:     string;
  pendingLeaves:    number;
}

// â”€â”€ Shift Management Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface Shift {
  id:          number;
  name:        string;         // e.g. "Morning Shift"
  type:        ShiftType;
  startTime:   string;         // "06:00"
  endTime:     string;         // "14:00"
  breakMinutes:number;
  // Two-session support: morning session â†’ lunch break â†’ afternoon session
  lunchStart:  string;         // "12:00" â€” start of lunch break
  lunchEnd:    string;         // "13:00" â€” end of lunch break (afternoon session starts)
  splitSession:boolean;        // true = show morning + afternoon sessions separately
  color:       string;         // Tailwind bg color class for calendar
  departments: number[];       // Which departments use this shift
  description: string;
  daysOfWeek:  number[];       // 0=Sun â€¦ 6=Sat (for fixed shifts)
  isActive:        boolean;
  isDefault:       boolean;    // true = auto-assigned to ALL employees; can still be edited
  exemptFromSign?: boolean;    // true = no sign-in required; attendance auto-recorded (Boss Shift)
}

export interface ShiftAssignment {
  id:          number;
  employeeId:  number;
  employeeName:string;
  department:  string;
  shiftId:     number;
  shiftName:   string;
  shiftType:   ShiftType;
  date:        string;         // YYYY-MM-DD
  status:      ScheduleStatus;
  note:        string;
  swappedWith: number | null;  // employeeId if swapped
}

export interface WeeklySchedule {
  weekStart:   string;         // YYYY-MM-DD (Monday)
  assignments: ShiftAssignment[];
}
