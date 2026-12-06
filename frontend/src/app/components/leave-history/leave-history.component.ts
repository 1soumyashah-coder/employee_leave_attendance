import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Employee } from '../../models/employee.model';
import { LeaveRequest, LeaveRequestStatus } from '../../models/leave-request.model';
import { LeaveType } from '../../models/leave-type.model';
import { EmployeeService } from '../../services/employee.service';
import { LeaveRequestService } from '../../services/leave-request.service';
import { LeaveTypeService } from '../../services/leave-type.service';
import { UiPreferencesService } from '../../services/ui-preferences.service';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { TablePaginationComponent } from '../table-pagination/table-pagination.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';

@Component({
  selector: 'app-leave-history',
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
  templateUrl: './leave-history.component.html',
})
export class LeaveHistoryComponent implements OnInit {
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly employeeService = inject(EmployeeService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly uiPrefs = inject(UiPreferencesService);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);

  readonly leaveRequests = signal<LeaveRequest[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly leaveTypes = signal<LeaveType[]>([]);

  readonly employeeFilter = signal('');
  readonly leaveTypeFilter = signal('');
  readonly statusFilter = signal<LeaveRequestStatus | ''>('');
  readonly fromDate = signal('');
  readonly toDate = signal('');

  readonly currentPage = signal(1);
  readonly pageSize = signal(this.uiPrefs.preferences().defaultPageSize);

  readonly filteredHistory = computed(() => {
    const empId = this.employeeFilter() ? Number(this.employeeFilter()) : null;
    const typeId = this.leaveTypeFilter() ? Number(this.leaveTypeFilter()) : null;
    const status = this.statusFilter();
    const from = this.fromDate();
    const to = this.toDate();

    return this.leaveRequests()
      .filter((r) => {
        if (empId && r.employeeId !== empId) return false;
        if (typeId && r.leaveTypeId !== typeId) return false;
        if (status && r.status !== status) return false;
        if (from && r.toDate < from) return false;
        if (to && r.fromDate > to) return false;
        return true;
      })
      .sort((a, b) => b.fromDate.localeCompare(a.fromDate));
  });

  readonly pagedHistory = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredHistory().slice(start, start + this.pageSize());
  });

  readonly approvedDaysTotal = computed(() =>
    this.filteredHistory()
      .filter((r) => r.status === 'APPROVED')
      .reduce((sum, r) => sum + r.totalDays, 0),
  );

  readonly pendingCount = computed(() =>
    this.filteredHistory().filter((r) => r.status === 'PENDING').length,
  );

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      requests: this.leaveRequestService.getAll(),
      employees: this.employeeService.getAll().pipe(catchError(() => of([] as Employee[]))),
      leaveTypes: this.leaveTypeService.getAll().pipe(catchError(() => of([] as LeaveType[]))),
    }).subscribe({
      next: ({ requests, employees, leaveTypes }) => {
        const empMap = new Map(employees.map((e) => [e.employeeId, e]));
        const ltMap = new Map(leaveTypes.map((lt) => [lt.leaveTypeId, lt]));

        const enriched = requests.map((r) => {
          const emp = empMap.get(r.employeeId);
          const lt = ltMap.get(r.leaveTypeId);
          return {
            ...r,
            employeeName:
              r.employeeName || (emp ? `${emp.firstName} ${emp.lastName}`.trim() : `Employee #${r.employeeId}`),
            employeeCode: r.employeeCode || emp?.employeeCode || '',
            leaveTypeName: r.leaveTypeName || lt?.leaveName || `Type #${r.leaveTypeId}`,
          };
        });

        this.employees.set(employees);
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

  setFilter(field: 'emp' | 'type' | 'status' | 'from' | 'to', value: string): void {
    if (field === 'emp') this.employeeFilter.set(value);
    if (field === 'type') this.leaveTypeFilter.set(value);
    if (field === 'status') this.statusFilter.set(value as LeaveRequestStatus | '');
    if (field === 'from') this.fromDate.set(value);
    if (field === 'to') this.toDate.set(value);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.employeeFilter.set('');
    this.leaveTypeFilter.set('');
    this.statusFilter.set('');
    this.fromDate.set('');
    this.toDate.set('');
    this.currentPage.set(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }
}
