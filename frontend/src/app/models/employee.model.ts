import { Department } from './department.model';

export type EmployeeStatus = 'ACTIVE' | 'INACTIVE';

export interface Employee {
  employeeId: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string;
  joiningDate: string;
  departmentId: number;
  departmentName?: string;
  departmentCode?: string;
  department?: Department;
  status: EmployeeStatus;
}

export interface EmployeePayload {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string;
  joiningDate: string;
  departmentId: number;
  status: EmployeeStatus;
}
