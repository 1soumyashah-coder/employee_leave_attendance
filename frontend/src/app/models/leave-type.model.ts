export interface LeaveType {
  leaveTypeId: number;
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  description: string;
  active: boolean;
}

export interface LeaveTypePayload {
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  description: string;
  active: boolean;
}
