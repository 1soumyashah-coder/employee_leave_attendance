import { LeaveRequest } from './leave-request.model';

export interface DepartmentEmployeeCount {
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  employeeCount: number;
}

export interface DashboardSummary {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  pendingLeaveRequests: number;
  presentToday: number;
  absentToday: number;
  onLeaveToday: number;
  halfDayToday: number;
  leaveOverview: {
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
  };
  recentLeaveRequests: LeaveRequest[];
  departmentDistribution: DepartmentEmployeeCount[];
}

export interface ApiErrorDetail {
  status: number;
  title: string;
  message: string;
  fieldErrors?: Record<string, string>;
  timestamp?: string;
}
