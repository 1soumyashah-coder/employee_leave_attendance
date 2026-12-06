import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee } from '../../models/employee.model';
import { LeaveRequest, LeaveRequestStatus } from '../../models/leave-request.model';
import { LeaveType } from '../../models/leave-type.model';
import { DepartmentService } from '../../services/department.service';
import { EmployeeService } from '../../services/employee.service';
import { LeaveRequestService } from '../../services/leave-request.service';
import { LeaveTypeService } from '../../services/leave-type.service';
import { NotificationService } from '../../services/notification.service';
import { UiPreferencesService } from '../../services/ui-preferences.service';
import {
  ConfirmationDialogComponent,
  ConfirmationDialogResult,
} from '../confirmation-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { TablePaginationComponent } from '../table-pagination/table-pagination.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';

type SortField = 'leaveRequestId' | 'employeeName' | 'fromDate' | 'totalDays' | 'status';

@Component({
  selector: 'app-leave-requests',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    TablePaginationComponent,
    HrDatePipe,
  ],
  templateUrl: './leave-requests.component.html',
})
export class LeaveRequestsComponent implements OnInit {
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly uiPrefs = inject(UiPreferencesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);

  readonly leaveRequests = signal<LeaveRequest[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly departments = signal<Department[]>([]);
  readonly leaveTypes = signal<LeaveType[]>([]);

  readonly searchTerm = signal('');
  readonly statusFilter = signal<LeaveRequestStatus | ''>('');
  readonly departmentFilter = signal('');
  readonly employeeFilter = signal('');
  readonly leaveTypeFilter = signal('');

  readonly sortField = signal<SortField>('leaveRequestId');
  readonly sortAsc = signal(false);
  readonly currentPage = signal(1);
  readonly pageSize = signal(this.uiPrefs.preferences().defaultPageSize);

  readonly filteredRequests = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const deptId = this.departmentFilter() ? Number(this.departmentFilter()) : null;
    const empId = this.employeeFilter() ? Number(this.employeeFilter()) : null;
    const typeId = this.leaveTypeFilter() ? Number(this.leaveTypeFilter()) : null;
    const field = this.sortField();
    const asc = this.sortAsc();

    const filtered = this.leaveRequests().filter((req) => {
      if (status && req.status !== status) return false;
      if (deptId && req.departmentId !== deptId) return false;
      if (empId && req.employeeId !== empId) return false;
      if (typeId && req.leaveTypeId !== typeId) return false;
      if (term) {
        const idStr = String(req.leaveRequestId);
        const name = (req.employeeName ?? '').toLowerCase();
        const code = (req.employeeCode ?? '').toLowerCase();
        if (!idStr.includes(term) && !name.includes(term) && !code.includes(term)) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (field === 'leaveRequestId' || field === 'totalDays') {
        cmp = a[field] - b[field];
      } else {
        cmp = (a[field] ?? '').localeCompare(b[field] ?? '');
      }
      return asc ? cmp : -cmp;
    });
  });

  readonly pagedRequests = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredRequests().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const statusParam = params.get('status');
      if (statusParam === 'PENDING' || statusParam === 'APPROVED' || statusParam === 'REJECTED' || statusParam === 'CANCELLED') {
        this.statusFilter.set(statusParam);
      }
    });
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      requests: this.leaveRequestService.getAll(),
      employees: this.employeeService.getAll().pipe(catchError(() => of([] as Employee[]))),
      departments: this.departmentService.getAll().pipe(catchError(() => of([] as Department[]))),
      leaveTypes: this.leaveTypeService.getAll().pipe(catchError(() => of([] as LeaveType[]))),
    }).subscribe({
      next: ({ requests, employees, departments, leaveTypes }) => {
        const deptMap = new Map(departments.map((d) => [d.departmentId, d]));
        const empMap = new Map(employees.map((e) => [e.employeeId, e]));
        const ltMap = new Map(leaveTypes.map((lt) => [lt.leaveTypeId, lt]));

        const enriched = requests.map((r) => {
          const emp = empMap.get(r.employeeId);
          const dept = emp ? deptMap.get(emp.departmentId) : undefined;
          const lt = ltMap.get(r.leaveTypeId);
          return {
            ...r,
            employeeName:
              r.employeeName || (emp ? `${emp.firstName} ${emp.lastName}`.trim() : `Employee #${r.employeeId}`),
            employeeCode: r.employeeCode || emp?.employeeCode || '',
            departmentId: r.departmentId || emp?.departmentId,
            departmentName: r.departmentName || emp?.departmentName || dept?.departmentName || '—',
            leaveTypeName: r.leaveTypeName || lt?.leaveName || `Type #${r.leaveTypeId}`,
          };
        });

        this.employees.set(employees);
        this.departments.set(departments);
        this.leaveTypes.set(leaveTypes);
        this.leaveRequests.set(enriched);
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  onFilterChange(field: 'search' | 'status' | 'dept' | 'emp' | 'type', value: string): void {
    if (field === 'search') this.searchTerm.set(value);
    if (field === 'status') this.statusFilter.set(value as LeaveRequestStatus | '');
    if (field === 'dept') this.departmentFilter.set(value);
    if (field === 'emp') this.employeeFilter.set(value);
    if (field === 'type') this.leaveTypeFilter.set(value);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
    this.departmentFilter.set('');
    this.employeeFilter.set('');
    this.leaveTypeFilter.set('');
    this.currentPage.set(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  toggleSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortAsc.update((v) => !v);
    } else {
      this.sortField.set(field);
      this.sortAsc.set(true);
    }
  }

  sortIcon(field: SortField): string {
    if (this.sortField() !== field) return 'bi bi-arrow-down-up text-muted opacity-50 ms-1';
    return this.sortAsc() ? 'bi bi-sort-up text-primary ms-1' : 'bi bi-sort-down text-primary ms-1';
  }

  reviewRequest(req: LeaveRequest, targetStatus: 'APPROVED' | 'REJECTED' | 'CANCELLED'): void {
    const labelMap = {
      APPROVED: { title: 'Approve Leave Request', action: 'Approve', tone: 'success' as const, required: false },
      REJECTED: { title: 'Reject Leave Request', action: 'Reject', tone: 'danger' as const, required: true },
      CANCELLED: { title: 'Cancel Leave Request', action: 'Cancel Request', tone: 'warning' as const, required: false },
    };
    const cfg = labelMap[targetStatus];

    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '480px',
      maxWidth: '95vw',
      data: {
        title: cfg.title,
        message: `${cfg.action} request #${req.leaveRequestId} for ${req.employeeName} (${req.fromDate} to ${req.toDate}, ${req.totalDays} day(s))?`,
        confirmLabel: cfg.action,
        confirmTone: cfg.tone,
        showRemarksInput: true,
        remarksLabel: 'Review Remarks',
        remarksPlaceholder:
          targetStatus === 'REJECTED'
            ? 'Provide reason for rejecting this leave request...'
            : 'Optional review remarks...',
        remarksRequired: cfg.required,
        initialRemarks: req.reviewRemarks ?? '',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.leaveRequestService
        .update(req.leaveRequestId, {
          employeeId: req.employeeId,
          leaveTypeId: req.leaveTypeId,
          fromDate: req.fromDate,
          toDate: req.toDate,
          totalDays: req.totalDays,
          reason: req.reason,
          status: targetStatus,
          reviewRemarks: res.remarks ?? req.reviewRemarks ?? '',
        })
        .subscribe({
          next: () => {
            this.notify.success(`Leave request #${req.leaveRequestId} marked as ${targetStatus}.`);
            this.loadData();
          },
          error: (err: ApiErrorDetail) => {
            this.error.set(err);
            this.notify.error(err.message);
          },
        });
    });
  }

  goToApply(): void {
    this.router.navigate(['/leave-management/apply']);
  }
}
