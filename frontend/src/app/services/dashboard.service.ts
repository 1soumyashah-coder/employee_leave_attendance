import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { Attendance } from '../models/attendance.model';
import { DashboardSummary, DepartmentEmployeeCount } from '../models/dashboard.model';
import { Department } from '../models/department.model';
import { Employee } from '../models/employee.model';
import { LeaveRequest } from '../models/leave-request.model';
import { LeaveType } from '../models/leave-type.model';
import { getTodayIsoDate } from '../utils/date-export.util';
import { AttendanceService } from './attendance.service';
import { DepartmentService } from './department.service';
import { EmployeeService } from './employee.service';
import { LeaveRequestService } from './leave-request.service';
import { LeaveTypeService } from './leave-type.service';

export interface DashboardBundle {
  departments: Department[];
  employees: Employee[];
  leaveTypes: LeaveType[];
  leaveRequests: LeaveRequest[];
  attendanceRecords: Attendance[];
  summary: DashboardSummary;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly departmentService = inject(DepartmentService);
  private readonly employeeService = inject(EmployeeService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly attendanceService = inject(AttendanceService);

  loadDashboardData(): Observable<DashboardBundle> {
    return forkJoin({
      departments: this.departmentService.getAll(),
      employees: this.employeeService.getAll(),
      leaveTypes: this.leaveTypeService.getAll(),
      leaveRequests: this.leaveRequestService.getAll(),
      attendanceRecords: this.attendanceService.getAll(),
    }).pipe(
      map(({ departments, employees, leaveTypes, leaveRequests, attendanceRecords }) => {
        const deptMap = new Map<number, Department>();
        for (const dept of departments) {
          deptMap.set(dept.departmentId, dept);
        }

        const empMap = new Map<number, Employee>();
        const enrichedEmployees = employees.map((emp) => {
          const dept = deptMap.get(emp.departmentId);
          const enriched: Employee = {
            ...emp,
            departmentName: emp.departmentName || dept?.departmentName || 'Unassigned',
            departmentCode: emp.departmentCode || dept?.departmentCode || '',
          };
          empMap.set(enriched.employeeId, enriched);
          return enriched;
        });

        const leaveTypeMap = new Map<number, LeaveType>();
        for (const lt of leaveTypes) {
          leaveTypeMap.set(lt.leaveTypeId, lt);
        }

        const enrichedLeaveRequests = leaveRequests.map((req) => {
          const emp = empMap.get(req.employeeId);
          const lt = leaveTypeMap.get(req.leaveTypeId);
          return {
            ...req,
            employeeName:
              req.employeeName || (emp ? `${emp.firstName} ${emp.lastName}`.trim() : `Employee #${req.employeeId}`),
            employeeCode: req.employeeCode || emp?.employeeCode || '',
            departmentId: req.departmentId || emp?.departmentId,
            departmentName: req.departmentName || emp?.departmentName || '—',
            leaveTypeName: req.leaveTypeName || lt?.leaveName || `Type #${req.leaveTypeId}`,
            leaveCode: req.leaveCode || lt?.leaveCode || '',
          };
        });

        const enrichedAttendance = attendanceRecords.map((att) => {
          const emp = empMap.get(att.employeeId);
          return {
            ...att,
            employeeName:
              att.employeeName || (emp ? `${emp.firstName} ${emp.lastName}`.trim() : `Employee #${att.employeeId}`),
            employeeCode: att.employeeCode || emp?.employeeCode || '',
            departmentId: att.departmentId || emp?.departmentId,
            departmentName: att.departmentName || emp?.departmentName || '—',
          };
        });

        const today = getTodayIsoDate();
        const todaysAttendance = enrichedAttendance.filter((a) => a.attendanceDate === today);

        const presentToday = todaysAttendance.filter((a) => a.attendanceStatus === 'PRESENT').length;
        const absentToday = todaysAttendance.filter((a) => a.attendanceStatus === 'ABSENT').length;
        const onLeaveToday = todaysAttendance.filter((a) => a.attendanceStatus === 'ON_LEAVE').length;
        const halfDayToday = todaysAttendance.filter((a) => a.attendanceStatus === 'HALF_DAY').length;

        const pending = enrichedLeaveRequests.filter((r) => r.status === 'PENDING').length;
        const approved = enrichedLeaveRequests.filter((r) => r.status === 'APPROVED').length;
        const rejected = enrichedLeaveRequests.filter((r) => r.status === 'REJECTED').length;
        const cancelled = enrichedLeaveRequests.filter((r) => r.status === 'CANCELLED').length;

        const countByDept = new Map<number, number>();
        for (const emp of enrichedEmployees) {
          countByDept.set(emp.departmentId, (countByDept.get(emp.departmentId) ?? 0) + 1);
        }

        const departmentDistribution: DepartmentEmployeeCount[] = departments.map((dept) => ({
          departmentId: dept.departmentId,
          departmentName: dept.departmentName,
          departmentCode: dept.departmentCode,
          employeeCount: countByDept.get(dept.departmentId) ?? dept.employeeCount ?? 0,
        }));

        const recentLeaveRequests = [...enrichedLeaveRequests]
          .sort((a, b) => {
            const dateCmp = (b.appliedDate || b.fromDate).localeCompare(a.appliedDate || a.fromDate);
            return dateCmp !== 0 ? dateCmp : b.leaveRequestId - a.leaveRequestId;
          })
          .slice(0, 6);

        const summary: DashboardSummary = {
          totalEmployees: enrichedEmployees.length,
          activeEmployees: enrichedEmployees.filter((e) => e.status === 'ACTIVE').length,
          totalDepartments: departments.length,
          pendingLeaveRequests: pending,
          presentToday,
          absentToday,
          onLeaveToday,
          halfDayToday,
          leaveOverview: {
            pending,
            approved,
            rejected,
            cancelled,
          },
          recentLeaveRequests,
          departmentDistribution,
        };

        return {
          departments,
          employees: enrichedEmployees,
          leaveTypes,
          leaveRequests: enrichedLeaveRequests,
          attendanceRecords: enrichedAttendance,
          summary,
        };
      }),
    );
  }
}
