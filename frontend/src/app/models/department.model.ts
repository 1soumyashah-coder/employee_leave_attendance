export interface Department {
  departmentId: number;
  departmentCode: string;
  departmentName: string;
  location: string;
  active: boolean;
  employeeCount?: number;
}

export interface DepartmentPayload {
  departmentCode: string;
  departmentName: string;
  location: string;
  active: boolean;
}
