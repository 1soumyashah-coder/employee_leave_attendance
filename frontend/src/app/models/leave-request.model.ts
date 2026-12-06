import { Employee } from './employee.model';
import { LeaveType } from './leave-type.model';

export type LeaveRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface LeaveRequest {
  leaveRequestId: number;
  employeeId: number;
  employeeName?: string;
  employeeCode?: string;
  departmentId?: number;
  departmentName?: string;
  employee?: Employee;
  leaveTypeId: number;
  leaveTypeName?: string;
  leaveCode?: string;
  leaveType?: LeaveType;
  fromDate: string;
  toDate: string;
  totalDays: number;
  reason: string;
  status: LeaveRequestStatus;
  reviewRemarks?: string;
  appliedDate?: string;
}

export interface LeaveRequestPayload {
  employeeId: number;
  leaveTypeId: number;
  fromDate: string;
  toDate: string;
  totalDays: number;
  reason: string;
  status?: LeaveRequestStatus;
  reviewRemarks?: string;
}
