/**
 * Comprehensive validation utilities for HR module
 * Matches backend validation rules for consistency
 */

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// ── Employee Validation ────────────────────────────────────────────────────────

export function validateEmployeeName(name: string): string | null {
  if (!name || !name.trim()) {
    return "Employee name is required.";
  }
  if (name.trim().length < 2) {
    return "Employee name must be at least 2 characters.";
  }
  if (name.length > 200) {
    return "Employee name cannot exceed 200 characters.";
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (!email) {
    return "Email is required.";
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return "Please enter a valid email address.";
  }
  return null;
}

export function validateEmployeeId(employeeId: string): string | null {
  if (!employeeId || !employeeId.trim()) {
    return "Employee ID is required.";
  }
  if (employeeId.trim().length < 3) {
    return "Employee ID must be at least 3 characters.";
  }
  return null;
}

export function validatePhone(phone: string): string | null {
  if (!phone) return null; // Phone is optional
  
  if (!phone.startsWith('+')) {
    return "Phone must start with country code (e.g., +251 for Ethiopia).";
  }
  if (phone.length < 10 || phone.length > 20) {
    return "Phone number must be between 10 and 20 characters.";
  }
  // Ethiopian phone format: +251XXXXXXXXX (9 digits after +251)
  const ethiopianRegex = /^\+251[79]\d{8}$/;
  if (phone.startsWith('+251') && !ethiopianRegex.test(phone)) {
    return "Ethiopian phone format: +251 followed by 9 digits starting with 7 or 9.";
  }
  return null;
}

export function validateDateOfBirth(dob: string): string | null {
  if (!dob) return null; // Optional
  
  const dobDate = new Date(dob);
  const today = new Date();
  
  if (dobDate > today) {
    return "Date of birth cannot be in the future.";
  }
  
  // Calculate age
  let age = today.getFullYear() - dobDate.getFullYear();
  const monthDiff = today.getMonth() - dobDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dobDate.getDate())) {
    age--;
  }
  
  if (age < 16) {
    return "Employee must be at least 16 years old.";
  }
  if (age > 80) {
    return "Please check the date of birth - employee cannot be over 80 years old.";
  }
  
  return null;
}

export function validateHireDate(hireDate: string, dob?: string): string | null {
  if (!hireDate) {
    return "Hire date is required.";
  }
  
  const hireDateObj = new Date(hireDate);
  const today = new Date();
  
  if (hireDateObj > today) {
    return "Hire date cannot be in the future.";
  }
  
  const year1950 = new Date('1950-01-01');
  if (hireDateObj < year1950) {
    return "Hire date seems unrealistic. Please check the date.";
  }
  
  // Cross-validation with DOB
  if (dob) {
    const dobDate = new Date(dob);
    let ageAtHire = hireDateObj.getFullYear() - dobDate.getFullYear();
    const monthDiff = hireDateObj.getMonth() - dobDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && hireDateObj.getDate() < dobDate.getDate())) {
      ageAtHire--;
    }
    
    if (ageAtHire < 16) {
      return "Employee must be at least 16 years old at time of hire.";
    }
  }
  
  return null;
}

export function validateBasicSalary(salary: number): string | null {
  if (salary < 0) {
    return "Basic salary cannot be negative.";
  }
  if (salary > 1000000) {
    return "Basic salary cannot exceed 1,000,000 ETB.";
  }
  if (salary > 0 && salary < 2000) {
    return "Basic salary seems too low. Ethiopia minimum wage is around 2,500 ETB.";
  }
  return null;
}

// ── Attendance Validation ──────────────────────────────────────────────────────

export function validateAttendanceDate(dateStr: string): string | null {
  if (!dateStr) {
    return "Attendance date is required.";
  }
  
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  
  const sevenDaysAhead = new Date(today);
  sevenDaysAhead.setDate(today.getDate() + 7);
  
  if (date > sevenDaysAhead) {
    return "Attendance date cannot be more than 7 days in the future.";
  }
  
  const oneYearAgo = new Date(today);
  oneYearAgo.setFullYear(today.getFullYear() - 1);
  
  if (date < oneYearAgo) {
    return "Attendance date cannot be more than 1 year in the past.";
  }
  
  return null;
}

export function validateCheckInOut(checkIn: string | null, checkOut: string | null): string | null {
  if (!checkIn || !checkOut) return null;
  
  // Convert to minutes
  const [ciH, ciM] = checkIn.split(':').map(Number);
  const [coH, coM] = checkOut.split(':').map(Number);
  const ciMins = ciH * 60 + ciM;
  const coMins = coH * 60 + coM;
  
  if (ciMins === coMins) {
    return "Check-out time cannot be the same as check-in time.";
  }
  
  // For same-day shifts (not overnight)
  if (coMins > ciMins) {
    const diff = coMins - ciMins;
    if (diff < 60) {
      return "Working period seems too short (less than 1 hour). Please verify times.";
    }
  }
  
  return null;
}

export function validateWorkingHours(hours: number): string | null {
  if (hours < 0) {
    return "Working hours cannot be negative.";
  }
  if (hours > 24) {
    return "Working hours cannot exceed 24 hours in a single day.";
  }
  return null;
}

export function validateOvertime(overtime: number): string | null {
  if (overtime < 0) {
    return "Overtime cannot be negative.";
  }
  if (overtime > 12) {
    return "Overtime cannot exceed 12 hours per day.";
  }
  return null;
}

// ── Leave Request Validation ───────────────────────────────────────────────────

export function validateLeaveRequest(
  startDate: string,
  endDate: string,
  days: number
): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!startDate) {
    errors.push({ field: 'startDate', message: 'Start date is required.' });
  }
  if (!endDate) {
    errors.push({ field: 'endDate', message: 'End date is required.' });
  }
  if (days < 1) {
    errors.push({ field: 'days', message: 'Leave request must be for at least 1 day.' });
  }
  if (days > 365) {
    errors.push({ field: 'days', message: 'Leave request cannot exceed 365 days.' });
  }
  
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (end < start) {
      errors.push({ field: 'endDate', message: 'End date must be after start date.' });
    }
    
    // Validate days match date range
    const calculatedDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (Math.abs(days - calculatedDays) > 1) {
      errors.push({ field: 'days', message: `Days (${days}) doesn't match date range (${calculatedDays} days).` });
    }
    
    // Check start date not too far in past
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    if (start < thirtyDaysAgo) {
      errors.push({ field: 'startDate', message: 'Leave start date cannot be more than 30 days in the past.' });
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

// ── Device Validation ──────────────────────────────────────────────────────────

export function validateDeviceName(name: string): string | null {
  if (!name || !name.trim()) {
    return "Device name is required.";
  }
  if (name.trim().length < 2) {
    return "Device name must be at least 2 characters.";
  }
  return null;
}

export function validateDeviceId(deviceId: string): string | null {
  if (!deviceId || !deviceId.trim()) {
    return "Device ID is required.";
  }
  return null;
}

export function validateIPAddress(ip: string): string | null {
  if (!ip) {
    return "IP address is required.";
  }
  const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipRegex.test(ip)) {
    return "Please enter a valid IP address (e.g., 192.168.1.100).";
  }
  const parts = ip.split('.');
  for (const part of parts) {
    const num = parseInt(part, 10);
    if (num < 0 || num > 255) {
      return "Each IP address octet must be between 0 and 255.";
    }
  }
  return null;
}

export function validatePort(port: number): string | null {
  if (port < 1 || port > 65535) {
    return "Port must be between 1 and 65535.";
  }
  return null;
}

// ── Payroll Validation ─────────────────────────────────────────────────────────

export function validatePayrollMonth(month: string): string | null {
  if (!month) {
    return "Payroll month is required.";
  }
  // Format: YYYY-MM
  const regex = /^\d{4}-\d{2}$/;
  if (!regex.test(month)) {
    return "Payroll month must be in YYYY-MM format.";
  }
  return null;
}

export function validateWorkingDays(days: number): string | null {
  if (days < 20 || days > 31) {
    return "Working days must be between 20 and 31.";
  }
  return null;
}

export function validateOvertimeRate(rate: number): string | null {
  if (rate < 1 || rate > 5) {
    return "Overtime rate must be between 1.0 and 5.0.";
  }
  return null;
}

// ── General Validation Helpers ─────────────────────────────────────────────────

export function isValidDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date.getTime());
}

export function formatValidationErrors(errors: ValidationError[]): string {
  if (errors.length === 0) return '';
  if (errors.length === 1) return errors[0].message;
  return errors.map(e => `• ${e.message}`).join('\n');
}

/**
 * Display user-friendly validation error messages
 */
export function showValidationError(message: string) {
  // Can be enhanced to use a toast/notification system
  alert(message);
}
