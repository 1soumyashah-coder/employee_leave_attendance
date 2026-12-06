import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Attendance } from '../../models/attendance.model';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee, EmployeeStatus } from '../../models/employee.model';
import { LeaveRequest } from '../../models/leave-request.model';
import { LeaveType } from '../../models/leave-type.model';
import { AttendanceService } from '../../services/attendance.service';
import { DepartmentService } from '../../services/department.service';
import { EmployeeService } from '../../services/employee.service';
import { LeaveRequestService } from '../../services/leave-request.service';
import { LeaveTypeService } from '../../services/leave-type.service';
import { NotificationService } from '../../services/notification.service';
import {
  ConfirmationDialogComponent,
  ConfirmationDialogResult,
} from '../confirmation-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';
import { EmployeeFormDialogComponent } from '../employee-form-dialog/employee-form-dialog.component';

@Component({
  selector: 'app-employee-details',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    HrDatePipe,
  ],
  templateUrl: './employee-details.component.html',
  styleUrl: './employee-details.component.scss',
})
export class EmployeeDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly attendanceService = inject(AttendanceService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);

  readonly employee = signal<Employee | null>(null);
  readonly departments = signal<Department[]>([]);
  readonly employeeLeaves = signal<LeaveRequest[]>([]);
  readonly employeeAttendance = signal<Attendance[]>([]);

  readonly activeSection = signal<'leaves' | 'attendance'>('leaves');
  readonly selectedMonth = signal(new Date().getMonth() + 1);
  readonly selectedYear = signal(new Date().getFullYear());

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

  readonly department = computed(() => {
    const emp = this.employee();
    if (!emp) return undefined;
    return this.departments().find((d) => d.departmentId === emp.departmentId);
  });

  readonly monthlyStats = computed(() => {
    const prefix = `${this.selectedYear()}-${String(this.selectedMonth()).padStart(2, '0')}`;
    const recs = this.employeeAttendance().filter((a) => a.attendanceDate.startsWith(prefix));
    return {
      present: recs.filter((a) => a.attendanceStatus === 'PRESENT').length,
      absent: recs.filter((a) => a.attendanceStatus === 'ABSENT').length,
      halfDay: recs.filter((a) => a.attendanceStatus === 'HALF_DAY').length,
      onLeave: recs.filter((a) => a.attendanceStatus === 'ON_LEAVE').length,
    };
  });

  private employeeId = 0;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.employeeId = Number(params.get('id'));
      this.loadDetails();
    });
  }

  loadDetails(): void {
    if (!this.employeeId) return;
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      employee: this.employeeService.getById(this.employeeId),
      departments: this.departmentService.getAll().pipe(catchError(() => of([] as Department[]))),
      leaveRequests: this.leaveRequestService.getAll().pipe(catchError(() => of([] as LeaveRequest[]))),
      leaveTypes: this.leaveTypeService.getAll().pipe(catchError(() => of([] as LeaveType[]))),
      attendance: this.attendanceService.getAll().pipe(catchError(() => of([] as Attendance[]))),
    }).subscribe({
      next: ({ employee, departments, leaveRequests, leaveTypes, attendance }) => {
        const ltMap = new Map(leaveTypes.map((lt) => [lt.leaveTypeId, lt]));
        this.departments.set(departments);
        this.employee.set(employee);

        this.employeeLeaves.set(
          leaveRequests
            .filter((r) => r.employeeId === this.employeeId)
            .map((r) => ({
              ...r,
              leaveTypeName: r.leaveTypeName || ltMap.get(r.leaveTypeId)?.leaveName || `Type #${r.leaveTypeId}`,
            }))
            .sort((a, b) => b.fromDate.localeCompare(a.fromDate)),
        );

        this.employeeAttendance.set(
          attendance
            .filter((a) => a.employeeId === this.employeeId)
            .sort((a, b) => b.attendanceDate.localeCompare(a.attendanceDate)),
        );

        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  openEdit(): void {
    const emp = this.employee();
    if (!emp) return;
    const ref = this.dialog.open(EmployeeFormDialogComponent, {
      width: '680px',
      maxWidth: '95vw',
      data: { employee: emp, departments: this.departments() },
      disableClose: true,
    });
    ref.afterClosed().subscribe((saved: boolean) => {
      if (saved) this.loadDetails();
    });
  }

  toggleStatus(): void {
    const emp = this.employee();
    if (!emp) return;
    const nextStatus: EmployeeStatus = emp.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionWord = nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      data: {
        title: `${actionWord} Employee`,
        message: `Are you sure you want to ${actionWord.toLowerCase()} ${emp.firstName} ${emp.lastName}?`,
        confirmLabel: actionWord,
        confirmTone: nextStatus === 'ACTIVE' ? 'success' : 'warning',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.employeeService
        .update(emp.employeeId, {
          employeeCode: emp.employeeCode,
          firstName: emp.firstName,
          lastName: emp.lastName,
          email: emp.email,
          phone: emp.phone,
          designation: emp.designation,
          joiningDate: emp.joiningDate,
          departmentId: emp.departmentId,
          status: nextStatus,
        })
        .subscribe({
          next: () => {
            this.notify.success(`Employee ${actionWord.toLowerCase()}d.`);
            this.loadDetails();
          },
          error: (err: ApiErrorDetail) => {
            this.error.set(err);
            this.notify.error(err.message);
          },
        });
    });
  }
}
