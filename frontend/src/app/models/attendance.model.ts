import { Employee } from './employee.model';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE';

export interface Attendance {
  attendanceId: number;
  employeeId: number;
  employeeName?: string;
  employeeCode?: string;
  departmentId?: number;
  departmentName?: string;
  employee?: Employee;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  attendanceStatus: AttendanceStatus;
  remarks?: string;
}

export interface AttendancePayload {
  employeeId: number;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  attendanceStatus: AttendanceStatus;
  remarks?: string;
}
