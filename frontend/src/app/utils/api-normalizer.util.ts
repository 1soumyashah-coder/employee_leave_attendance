import { Attendance, AttendanceStatus } from '../models/attendance.model';
import { Department } from '../models/department.model';
import { Employee, EmployeeStatus } from '../models/employee.model';
import { LeaveRequest, LeaveRequestStatus } from '../models/leave-request.model';
import { LeaveType } from '../models/leave-type.model';

type RawRecord = Record<string, unknown>;

export function extractCollection<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }
  if (response && typeof response === 'object') {
    const obj = response as RawRecord;
    if (Array.isArray(obj['content'])) {
      return obj['content'] as T[];
    }
    if (Array.isArray(obj['data'])) {
      return obj['data'] as T[];
    }
    if (Array.isArray(obj['items'])) {
      return obj['items'] as T[];
    }
  }
  return [];
}

export function extractItem<T>(response: unknown): T {
  if (response && typeof response === 'object') {
    const obj = response as RawRecord;
    if (obj['data'] && typeof obj['data'] === 'object' && !Array.isArray(obj['data'])) {
      return obj['data'] as T;
    }
  }
  return response as T;
}

function asNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    return value;
  }
  if (value === null || value === undefined) {
    return fallback;
  }
  return String(value);
}

function asNullableString(value: unknown): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return String(value);
}

function asBoolean(value: unknown, fallback = true): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true' || value.toUpperCase() === 'ACTIVE';
  }
  if (typeof value === 'number') {
    return value !== 0;
  }
  return fallback;
}

export function normalizeDateOnly(value: unknown): string {
  const raw = asString(value).trim();
  if (!raw) {
    return '';
  }
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  return isoMatch ? isoMatch[1] : raw;
}

export function normalizeTimeOnly(value: unknown): string | null {
  const raw = asNullableString(value);
  if (!raw) {
    return null;
  }
  const match = /^(\d{2}:\d{2})/.exec(raw.trim());
  return match ? match[1] : raw.trim();
}

export function normalizeDepartment(rawInput: unknown): Department {
  const raw = (rawInput ?? {}) as RawRecord;
  return {
    departmentId: asNumber(raw['departmentId'] ?? raw['id']),
    departmentCode: asString(raw['departmentCode'] ?? raw['code']),
    departmentName: asString(raw['departmentName'] ?? raw['name']),
    location: asString(raw['location']),
    active: asBoolean(raw['active'], true),
    employeeCount:
      raw['employeeCount'] !== undefined && raw['employeeCount'] !== null
        ? asNumber(raw['employeeCount'])
        : undefined,
  };
}

export function normalizeEmployeeStatus(value: unknown): EmployeeStatus {
  const normalized = asString(value, 'ACTIVE').trim().toUpperCase();
  return normalized === 'INACTIVE' || normalized === 'FALSE' ? 'INACTIVE' : 'ACTIVE';
}

export function normalizeEmployee(rawInput: unknown): Employee {
  const raw = (rawInput ?? {}) as RawRecord;
  const nestedDept =
    raw['department'] && typeof raw['department'] === 'object'
      ? normalizeDepartment(raw['department'])
      : undefined;

  const statusVal =
    raw['status'] !== undefined
      ? normalizeEmployeeStatus(raw['status'])
      : raw['active'] !== undefined
        ? asBoolean(raw['active'], true)
          ? 'ACTIVE'
          : 'INACTIVE'
        : 'ACTIVE';

  return {
    employeeId: asNumber(raw['employeeId'] ?? raw['id']),
    employeeCode: asString(raw['employeeCode'] ?? raw['code']),
    firstName: asString(raw['firstName']),
    lastName: asString(raw['lastName']),
    email: asString(raw['email']),
    phone: asString(raw['phone'] ?? raw['phoneNumber']),
    designation: asString(raw['designation']),
    joiningDate: normalizeDateOnly(raw['joiningDate']),
    departmentId: asNumber(raw['departmentId'] ?? nestedDept?.departmentId),
    departmentName: asString(raw['departmentName'] ?? nestedDept?.departmentName),
    departmentCode: asString(raw['departmentCode'] ?? nestedDept?.departmentCode),
    department: nestedDept,
    status: statusVal,
  };
}

export function normalizeLeaveType(rawInput: unknown): LeaveType {
  const raw = (rawInput ?? {}) as RawRecord;
  return {
    leaveTypeId: asNumber(raw['leaveTypeId'] ?? raw['id']),
    leaveCode: asString(raw['leaveCode'] ?? raw['code']),
    leaveName: asString(raw['leaveName'] ?? raw['name']),
    annualQuota: asNumber(raw['annualQuota'] ?? raw['maxDays'] ?? raw['quota']),
    description: asString(raw['description']),
    active: asBoolean(raw['active'], true),
  };
}

export function normalizeLeaveStatus(value: unknown): LeaveRequestStatus {
  const normalized = asString(value, 'PENDING').trim().toUpperCase();
  if (normalized === 'APPROVED') return 'APPROVED';
  if (normalized === 'REJECTED') return 'REJECTED';
  if (normalized === 'CANCELLED' || normalized === 'CANCELED') return 'CANCELLED';
  return 'PENDING';
}

export function normalizeLeaveRequest(rawInput: unknown): LeaveRequest {
  const raw = (rawInput ?? {}) as RawRecord;
  const nestedEmployee =
    raw['employee'] && typeof raw['employee'] === 'object'
      ? normalizeEmployee(raw['employee'])
      : undefined;
  const nestedLeaveType =
    raw['leaveType'] && typeof raw['leaveType'] === 'object'
      ? normalizeLeaveType(raw['leaveType'])
      : undefined;

  const empFullName = nestedEmployee
    ? `${nestedEmployee.firstName} ${nestedEmployee.lastName}`.trim()
    : '';

  return {
    leaveRequestId: asNumber(raw['leaveRequestId'] ?? raw['requestId'] ?? raw['id']),
    employeeId: asNumber(raw['employeeId'] ?? nestedEmployee?.employeeId),
    employeeName: asString(raw['employeeName'] ?? empFullName),
    employeeCode: asString(raw['employeeCode'] ?? nestedEmployee?.employeeCode),
    departmentId:
      raw['departmentId'] !== undefined
        ? asNumber(raw['departmentId'])
        : nestedEmployee?.departmentId,
    departmentName: asString(raw['departmentName'] ?? nestedEmployee?.departmentName),
    employee: nestedEmployee,
    leaveTypeId: asNumber(raw['leaveTypeId'] ?? nestedLeaveType?.leaveTypeId),
    leaveTypeName: asString(raw['leaveTypeName'] ?? nestedLeaveType?.leaveName),
    leaveCode: asString(raw['leaveCode'] ?? nestedLeaveType?.leaveCode),
    leaveType: nestedLeaveType,
    fromDate: normalizeDateOnly(raw['fromDate'] ?? raw['startDate']),
    toDate: normalizeDateOnly(raw['toDate'] ?? raw['endDate']),
    totalDays: asNumber(raw['totalDays'] ?? raw['days'] ?? raw['numberOfDays'], 1),
    reason: asString(raw['reason']),
    status: normalizeLeaveStatus(raw['status']),
    reviewRemarks: asString(raw['reviewRemarks'] ?? raw['remarks'] ?? raw['comments']),
    appliedDate: normalizeDateOnly(raw['appliedDate'] ?? raw['createdAt']),
  };
}

export function normalizeAttendanceStatus(value: unknown): AttendanceStatus {
  const normalized = asString(value, 'PRESENT')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  if (normalized === 'ABSENT') return 'ABSENT';
  if (normalized === 'HALF_DAY' || normalized === 'HALFDAY') return 'HALF_DAY';
  if (normalized === 'ON_LEAVE' || normalized === 'LEAVE') return 'ON_LEAVE';
  return 'PRESENT';
}

export function normalizeAttendance(rawInput: unknown): Attendance {
  const raw = (rawInput ?? {}) as RawRecord;
  const nestedEmployee =
    raw['employee'] && typeof raw['employee'] === 'object'
      ? normalizeEmployee(raw['employee'])
      : undefined;

  const empFullName = nestedEmployee
    ? `${nestedEmployee.firstName} ${nestedEmployee.lastName}`.trim()
    : '';

  return {
    attendanceId: asNumber(raw['attendanceId'] ?? raw['id']),
    employeeId: asNumber(raw['employeeId'] ?? nestedEmployee?.employeeId),
    employeeName: asString(raw['employeeName'] ?? empFullName),
    employeeCode: asString(raw['employeeCode'] ?? nestedEmployee?.employeeCode),
    departmentId:
      raw['departmentId'] !== undefined
        ? asNumber(raw['departmentId'])
        : nestedEmployee?.departmentId,
    departmentName: asString(raw['departmentName'] ?? nestedEmployee?.departmentName),
    employee: nestedEmployee,
    attendanceDate: normalizeDateOnly(raw['attendanceDate'] ?? raw['date']),
    checkInTime: normalizeTimeOnly(raw['checkInTime'] ?? raw['checkIn']),
    checkOutTime: normalizeTimeOnly(raw['checkOutTime'] ?? raw['checkOut']),
    attendanceStatus: normalizeAttendanceStatus(raw['attendanceStatus'] ?? raw['status']),
    remarks: asString(raw['remarks']),
  };
}
