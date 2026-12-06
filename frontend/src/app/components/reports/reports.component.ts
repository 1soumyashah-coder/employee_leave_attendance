import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { Attendance } from '../../models/attendance.model';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee } from '../../models/employee.model';
import { LeaveRequest, LeaveRequestStatus } from '../../models/leave-request.model';
import { LeaveType } from '../../models/leave-type.model';
import { DashboardService } from '../../services/dashboard.service';
import { NotificationService } from '../../services/notification.service';
import { exportToCsv } from '../../utils/date-export.util';
import { ChartCardComponent } from '../chart-card/chart-card.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';

type ReportTab =
  | 'employee-summary'
  | 'department-employees'
  | 'monthly-attendance'
  | 'leave-history'
  | 'leave-status';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    FormsModule,
    ChartCardComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    HrDatePipe,
  ],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly notify = inject(NotificationService);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly activeTab = signal<ReportTab>('employee-summary');

  readonly departments = signal<Department[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly leaveTypes = signal<LeaveType[]>([]);
  readonly leaveRequests = signal<LeaveRequest[]>([]);
  readonly attendanceRecords = signal<Attendance[]>([]);

  // Filters
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly selectedDepartmentId = signal('');
  readonly selectedEmployeeId = signal('');
  readonly selectedLeaveStatus = signal<LeaveRequestStatus | ''>('');

  readonly attendanceMonth = signal(new Date().getMonth() + 1);
  readonly attendanceYear = signal(new Date().getFullYear());

  readonly months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  readonly years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 3 + i);

  readonly filteredEmployees = computed(() => {
    const deptId = this.selectedDepartmentId() ? Number(this.selectedDepartmentId()) : null;
    const empId = this.selectedEmployeeId() ? Number(this.selectedEmployeeId()) : null;
    return this.employees().filter((e) => {
      if (deptId && e.departmentId !== deptId) return false;
      if (empId && e.employeeId !== empId) return false;
      return true;
    });
  });

  readonly activeFilteredEmployeesCount = computed(
    () => this.filteredEmployees().filter((e) => e.status === 'ACTIVE').length,
  );

  readonly filteredLeaveRequests = computed(() => {
    const deptId = this.selectedDepartmentId() ? Number(this.selectedDepartmentId()) : null;
    const empId = this.selectedEmployeeId() ? Number(this.selectedEmployeeId()) : null;
    const status = this.selectedLeaveStatus();
    const from = this.fromDate();
    const to = this.toDate();

    return this.leaveRequests().filter((req) => {
      if (deptId && req.departmentId !== deptId) return false;
      if (empId && req.employeeId !== empId) return false;
      if (status && req.status !== status) return false;
      if (from && req.toDate < from) return false;
      if (to && req.fromDate > to) return false;
      return true;
    });
  });

  readonly employeeSummaryRows = computed(() => {
    const from = this.fromDate();
    const to = this.toDate();
    return this.filteredEmployees().map((emp) => {
      const empLeaves = this.leaveRequests().filter((r) => {
        if (r.employeeId !== emp.employeeId || r.status !== 'APPROVED') return false;
        if (from && r.toDate < from) return false;
        if (to && r.fromDate > to) return false;
        return true;
      });
      const approvedLeaveDays = empLeaves.reduce((sum, r) => sum + r.totalDays, 0);

      const empAtt = this.attendanceRecords().filter((a) => {
        if (a.employeeId !== emp.employeeId) return false;
        if (from && a.attendanceDate < from) return false;
        if (to && a.attendanceDate > to) return false;
        return true;
      });

      return {
        employee: emp,
        approvedLeaveDays,
        attendanceCount: empAtt.length,
      };
    });
  });

  readonly departmentReportRows = computed(() => {
    const deptFilter = this.selectedDepartmentId() ? Number(this.selectedDepartmentId()) : null;
    return this.departments()
      .filter((d) => !deptFilter || d.departmentId === deptFilter)
      .map((dept) => {
        const members = this.employees().filter((e) => e.departmentId === dept.departmentId);
        const active = members.filter((e) => e.status === 'ACTIVE').length;
        return {
          department: dept,
          total: members.length,
          active,
          inactive: members.length - active,
        };
      });
  });

  readonly deptReportLabels = computed(() =>
    this.departmentReportRows().map((r) => r.department.departmentName),
  );

  readonly deptReportDatasets = computed<ChartConfiguration['data']['datasets']>(() => {
    const rows = this.departmentReportRows();
    if (rows.length === 0) return [];
    return [
      { label: 'Active', data: rows.map((r) => r.active), backgroundColor: '#16a34a', borderRadius: 4 },
      { label: 'Inactive', data: rows.map((r) => r.inactive), backgroundColor: '#94a3b8', borderRadius: 4 },
    ];
  });

  readonly monthlyAttendanceRows = computed(() => {
    const monthPrefix = `${this.attendanceYear()}-${String(this.attendanceMonth()).padStart(2, '0')}`;
    return this.filteredEmployees().map((emp) => {
      const records = this.attendanceRecords().filter(
        (a) => a.employeeId === emp.employeeId && a.attendanceDate.startsWith(monthPrefix),
      );
      const present = records.filter((r) => r.attendanceStatus === 'PRESENT').length;
      const absent = records.filter((r) => r.attendanceStatus === 'ABSENT').length;
      const halfDay = records.filter((r) => r.attendanceStatus === 'HALF_DAY').length;
      const onLeave = records.filter((r) => r.attendanceStatus === 'ON_LEAVE').length;
      return {
        employee: emp,
        present,
        absent,
        halfDay,
        onLeave,
        total: records.length,
      };
    });
  });

  readonly monthlyAttendanceChartDatasets = computed<ChartConfiguration['data']['datasets']>(() => {
    const rows = this.monthlyAttendanceRows();
    const p = rows.reduce((s, r) => s + r.present, 0);
    const a = rows.reduce((s, r) => s + r.absent, 0);
    const hd = rows.reduce((s, r) => s + r.halfDay, 0);
    const ol = rows.reduce((s, r) => s + r.onLeave, 0);
    if (p + a + hd + ol === 0) return [];
    return [
      {
        data: [p, a, hd, ol],
        backgroundColor: ['#16a34a', '#dc2626', '#d97706', '#2563eb'],
      },
    ];
  });

  readonly leaveStatusChartDatasets = computed<ChartConfiguration['data']['datasets']>(() => {
    const reqs = this.filteredLeaveRequests();
    if (reqs.length === 0) return [];
    return [
      {
        data: [
          reqs.filter((r) => r.status === 'PENDING').length,
          reqs.filter((r) => r.status === 'APPROVED').length,
          reqs.filter((r) => r.status === 'REJECTED').length,
          reqs.filter((r) => r.status === 'CANCELLED').length,
        ],
        backgroundColor: ['#f59e0b', '#16a34a', '#dc2626', '#64748b'],
      },
    ];
  });

  readonly leaveTypeSummaryRows = computed(() => {
    const reqs = this.filteredLeaveRequests();
    return this.leaveTypes().map((lt) => {
      const matching = reqs.filter((r) => r.leaveTypeId === lt.leaveTypeId);
      const approved = matching.filter((r) => r.status === 'APPROVED');
      return {
        leaveType: lt,
        pending: matching.filter((r) => r.status === 'PENDING').length,
        approved: approved.length,
        rejected: matching.filter((r) => r.status === 'REJECTED').length,
        cancelled: matching.filter((r) => r.status === 'CANCELLED').length,
        approvedDays: approved.reduce((sum, r) => sum + r.totalDays, 0),
      };
    });
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);
    this.dashboardService.loadDashboardData().subscribe({
      next: (bundle) => {
        this.departments.set(bundle.departments);
        this.employees.set(bundle.employees);
        this.leaveTypes.set(bundle.leaveTypes);
        this.leaveRequests.set(bundle.leaveRequests);
        this.attendanceRecords.set(bundle.attendanceRecords);
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  resetFilters(): void {
    this.fromDate.set('');
    this.toDate.set('');
    this.selectedDepartmentId.set('');
    this.selectedEmployeeId.set('');
    this.selectedLeaveStatus.set('');
  }

  exportCurrentReport(): void {
    const tab = this.activeTab();
    if (tab === 'employee-summary') {
      exportToCsv(
        'employee-summary-report.csv',
        ['Code', 'Name', 'Email', 'Department', 'Designation', 'Joining Date', 'Approved Leave Days', 'Attendance Entries', 'Status'],
        this.employeeSummaryRows().map((r) => [
          r.employee.employeeCode,
          `${r.employee.firstName} ${r.employee.lastName}`,
          r.employee.email,
          r.employee.departmentName,
          r.employee.designation,
          r.employee.joiningDate,
          r.approvedLeaveDays,
          r.attendanceCount,
          r.employee.status,
        ]),
      );
    } else if (tab === 'department-employees') {
      exportToCsv(
        'department-employees-report.csv',
        ['Code', 'Department Name', 'Location', 'Total Employees', 'Active', 'Inactive', 'Status'],
        this.departmentReportRows().map((r) => [
          r.department.departmentCode,
          r.department.departmentName,
          r.department.location,
          r.total,
          r.active,
          r.inactive,
          r.department.active ? 'Active' : 'Inactive',
        ]),
      );
    } else if (tab === 'monthly-attendance') {
      exportToCsv(
        `monthly-attendance-${this.attendanceYear()}-${this.attendanceMonth()}.csv`,
        ['Code', 'Employee', 'Department', 'Present', 'Absent', 'Half Day', 'On Leave', 'Total Logged'],
        this.monthlyAttendanceRows().map((r) => [
          r.employee.employeeCode,
          `${r.employee.firstName} ${r.employee.lastName}`,
          r.employee.departmentName,
          r.present,
          r.absent,
          r.halfDay,
          r.onLeave,
          r.total,
        ]),
      );
    } else if (tab === 'leave-history') {
      exportToCsv(
        'employee-leave-history-report.csv',
        ['Request ID', 'Employee Code', 'Employee Name', 'Department', 'Leave Type', 'From Date', 'To Date', 'Total Days', 'Status', 'Remarks'],
        this.filteredLeaveRequests().map((r) => [
          r.leaveRequestId,
          r.employeeCode,
          r.employeeName,
          r.departmentName,
          r.leaveTypeName,
          r.fromDate,
          r.toDate,
          r.totalDays,
          r.status,
          r.reviewRemarks,
        ]),
      );
    } else {
      exportToCsv(
        'leave-status-summary-report.csv',
        ['Leave Code', 'Leave Type', 'Annual Quota', 'Pending', 'Approved', 'Rejected', 'Cancelled', 'Approved Days'],
        this.leaveTypeSummaryRows().map((r) => [
          r.leaveType.leaveCode,
          r.leaveType.leaveName,
          r.leaveType.annualQuota,
          r.pending,
          r.approved,
          r.rejected,
          r.cancelled,
          r.approvedDays,
        ]),
      );
    }
    this.notify.success('Report exported to CSV.');
  }
}
