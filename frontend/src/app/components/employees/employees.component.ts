import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee, EmployeeStatus } from '../../models/employee.model';
import { DepartmentService } from '../../services/department.service';
import { EmployeeService } from '../../services/employee.service';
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
import { EmployeeFormDialogComponent } from '../employee-form-dialog/employee-form-dialog.component';

type EmployeeSortField = 'employeeId' | 'employeeCode' | 'fullName' | 'departmentName' | 'joiningDate';

@Component({
  selector: 'app-employees',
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
  templateUrl: './employees.component.html',
})
export class EmployeesComponent implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly uiPrefs = inject(UiPreferencesService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly employees = signal<Employee[]>([]);
  readonly departments = signal<Department[]>([]);

  readonly viewMode = signal<'table' | 'department'>('table');
  readonly searchTerm = signal('');
  readonly departmentFilter = signal('');
  readonly statusFilter = signal<EmployeeStatus | ''>('');
  readonly sortField = signal<EmployeeSortField>('employeeId');
  readonly sortAsc = signal(true);
  readonly currentPage = signal(1);
  readonly pageSize = signal(this.uiPrefs.preferences().defaultPageSize);

  readonly filteredEmployees = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const deptId = this.departmentFilter() ? Number(this.departmentFilter()) : null;
    const status = this.statusFilter();
    const field = this.sortField();
    const asc = this.sortAsc();

    const filtered = this.employees().filter((e) => {
      if (deptId && e.departmentId !== deptId) return false;
      if (status && e.status !== status) return false;
      if (term) {
        const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
        if (
          !e.employeeCode.toLowerCase().includes(term) &&
          !fullName.includes(term) &&
          !e.email.toLowerCase().includes(term)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (field === 'employeeId') {
        cmp = a.employeeId - b.employeeId;
      } else if (field === 'fullName') {
        cmp = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      } else {
        cmp = (a[field] ?? '').localeCompare(b[field] ?? '');
      }
      return asc ? cmp : -cmp;
    });
  });

  readonly pagedEmployees = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredEmployees().slice(start, start + this.pageSize());
  });

  readonly employeesByDepartment = computed(() => {
    const groups = new Map<string, { departmentName: string; departmentCode: string; employees: Employee[] }>();
    for (const emp of this.filteredEmployees()) {
      const key = `${emp.departmentId}-${emp.departmentName || 'Unassigned'}`;
      if (!groups.has(key)) {
        groups.set(key, {
          departmentName: emp.departmentName || 'Unassigned Department',
          departmentCode: emp.departmentCode || '',
          employees: [],
        });
      }
      groups.get(key)!.employees.push(emp);
    }
    return Array.from(groups.values());
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const q = params.get('q');
      if (q !== null) {
        this.searchTerm.set(q);
      }
    });

    this.loadData();

    if (this.route.snapshot.queryParamMap.get('action') === 'new') {
      queueMicrotask(() => this.openFormModal());
    }
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      employees: this.employeeService.getAll(),
      departments: this.departmentService.getAll().pipe(catchError(() => of([] as Department[]))),
    }).subscribe({
      next: ({ employees, departments }) => {
        const deptMap = new Map(departments.map((d) => [d.departmentId, d]));
        const enriched = employees.map((emp) => {
          const dept = deptMap.get(emp.departmentId);
          return {
            ...emp,
            departmentName: emp.departmentName || dept?.departmentName || 'Unassigned',
            departmentCode: emp.departmentCode || dept?.departmentCode || '',
          };
        });
        this.departments.set(departments);
        this.employees.set(enriched);
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onDepartmentFilterChange(value: string): void {
    this.departmentFilter.set(value);
    this.currentPage.set(1);
  }

  onStatusFilterChange(value: EmployeeStatus | ''): void {
    this.statusFilter.set(value);
    this.currentPage.set(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  toggleSort(field: EmployeeSortField): void {
    if (this.sortField() === field) {
      this.sortAsc.update((v) => !v);
    } else {
      this.sortField.set(field);
      this.sortAsc.set(true);
    }
  }

  sortIcon(field: EmployeeSortField): string {
    if (this.sortField() !== field) return 'bi bi-arrow-down-up text-muted opacity-50 ms-1';
    return this.sortAsc() ? 'bi bi-sort-up text-primary ms-1' : 'bi bi-sort-down text-primary ms-1';
  }

  openFormModal(employee?: Employee): void {
    if (this.departments().length === 0 && !this.loading()) {
      this.notify.warning('Please create at least one department before adding employees.');
      return;
    }

    const ref = this.dialog.open(EmployeeFormDialogComponent, {
      width: '680px',
      maxWidth: '95vw',
      data: { employee, departments: this.departments() },
      disableClose: true,
    });

    ref.afterClosed().subscribe((saved: boolean) => {
      if (saved) {
        this.loadData();
      }
    });
  }

  toggleStatus(emp: Employee): void {
    const nextStatus: EmployeeStatus = emp.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionWord = nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      data: {
        title: `${actionWord} Employee`,
        message: `Are you sure you want to ${actionWord.toLowerCase()} ${emp.firstName} ${emp.lastName} (${emp.employeeCode})?`,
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
            this.notify.success(`Employee ${actionWord.toLowerCase()}d successfully.`);
            this.loadData();
          },
          error: (err: ApiErrorDetail) => {
            this.error.set(err);
            this.notify.error(err.message);
          },
        });
    });
  }

  deleteEmployee(emp: Employee): void {
    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '460px',
      maxWidth: '95vw',
      data: {
        title: 'Delete Employee',
        message: `Delete ${emp.firstName} ${emp.lastName} (${emp.employeeCode})? Note: Employees with existing leave or attendance history cannot be deleted and should be deactivated instead.`,
        confirmLabel: 'Delete',
        confirmTone: 'danger',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.employeeService.delete(emp.employeeId).subscribe({
        next: () => {
          this.notify.success('Employee deleted successfully.');
          this.loadData();
        },
        error: (err: ApiErrorDetail) => {
          this.error.set(err);
          this.notify.error(err.message);
        },
      });
    });
  }
}
