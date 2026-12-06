import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee } from '../../models/employee.model';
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
import { DepartmentDetailDialogComponent } from '../department-detail-dialog/department-detail-dialog.component';
import { DepartmentFormDialogComponent } from '../department-form-dialog/department-form-dialog.component';

type SortField = 'departmentId' | 'departmentCode' | 'departmentName' | 'location' | 'employeeCount';

@Component({
  selector: 'app-departments',
  standalone: true,
  imports: [
    FormsModule,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    TablePaginationComponent,
  ],
  templateUrl: './departments.component.html',
})
export class DepartmentsComponent implements OnInit {
  private readonly departmentService = inject(DepartmentService);
  private readonly employeeService = inject(EmployeeService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly uiPrefs = inject(UiPreferencesService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly departments = signal<Department[]>([]);
  readonly employees = signal<Employee[]>([]);

  readonly searchTerm = signal('');
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  readonly sortField = signal<SortField>('departmentId');
  readonly sortAsc = signal(true);
  readonly currentPage = signal(1);
  readonly pageSize = signal(this.uiPrefs.preferences().defaultPageSize);

  readonly employeeCountMap = computed(() => {
    const map = new Map<number, number>();
    for (const emp of this.employees()) {
      map.set(emp.departmentId, (map.get(emp.departmentId) ?? 0) + 1);
    }
    return map;
  });

  readonly filteredDepartments = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const field = this.sortField();
    const asc = this.sortAsc();

    const filtered = this.departments().filter((d) => {
      if (status === 'ACTIVE' && !d.active) return false;
      if (status === 'INACTIVE' && d.active) return false;
      if (term) {
        const matchCode = d.departmentCode.toLowerCase().includes(term);
        const matchName = d.departmentName.toLowerCase().includes(term);
        const matchLoc = d.location.toLowerCase().includes(term);
        if (!matchCode && !matchName && !matchLoc) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (field === 'departmentId') {
        cmp = a.departmentId - b.departmentId;
      } else if (field === 'employeeCount') {
        cmp = this.getEmployeeCount(a) - this.getEmployeeCount(b);
      } else {
        cmp = a[field].localeCompare(b[field]);
      }
      return asc ? cmp : -cmp;
    });
  });

  readonly pagedDepartments = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredDepartments().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadData();
    if (this.route.snapshot.queryParamMap.get('action') === 'new') {
      queueMicrotask(() => this.openFormModal());
    }
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      departments: this.departmentService.getAll(),
      employees: this.employeeService.getAll().pipe(catchError(() => of([] as Employee[]))),
    }).subscribe({
      next: ({ departments, employees }) => {
        this.departments.set(departments);
        this.employees.set(employees);
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  getEmployeeCount(dept: Department): number {
    return this.employeeCountMap().get(dept.departmentId) ?? dept.employeeCount ?? 0;
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onStatusFilterChange(value: 'ALL' | 'ACTIVE' | 'INACTIVE'): void {
    this.statusFilter.set(value);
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

  openFormModal(department?: Department): void {
    const ref = this.dialog.open(DepartmentFormDialogComponent, {
      width: '540px',
      maxWidth: '95vw',
      data: department ? { department } : null,
      disableClose: true,
    });

    ref.afterClosed().subscribe((saved: boolean) => {
      if (saved) {
        this.loadData();
      }
    });
  }

  openDetailsModal(department: Department): void {
    const deptEmployees = this.employees().filter((e) => e.departmentId === department.departmentId);
    this.dialog.open(DepartmentDetailDialogComponent, {
      width: '680px',
      maxWidth: '95vw',
      data: { department, employees: deptEmployees },
    });
  }

  toggleActive(dept: Department): void {
    const nextActive = !dept.active;
    const actionWord = nextActive ? 'Activate' : 'Deactivate';

    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      data: {
        title: `${actionWord} Department`,
        message: `Are you sure you want to ${actionWord.toLowerCase()} "${dept.departmentName}" (${dept.departmentCode})?`,
        confirmLabel: actionWord,
        confirmTone: nextActive ? 'success' : 'warning',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.departmentService
        .update(dept.departmentId, {
          departmentCode: dept.departmentCode,
          departmentName: dept.departmentName,
          location: dept.location,
          active: nextActive,
        })
        .subscribe({
          next: () => {
            this.notify.success(`Department ${actionWord.toLowerCase()}d successfully.`);
            this.loadData();
          },
          error: (err: ApiErrorDetail) => {
            this.error.set(err);
            this.notify.error(err.message);
          },
        });
    });
  }

  deleteDepartment(dept: Department): void {
    const empCount = this.getEmployeeCount(dept);
    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '460px',
      maxWidth: '95vw',
      data: {
        title: 'Delete Department',
        message:
          empCount > 0
            ? `"${dept.departmentName}" currently has ${empCount} assigned employee(s). Departments with employees cannot be deleted.`
            : `Are you sure you want to permanently delete "${dept.departmentName}" (${dept.departmentCode})?`,
        confirmLabel: 'Delete',
        confirmTone: 'danger',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.departmentService.delete(dept.departmentId).subscribe({
        next: () => {
          this.notify.success('Department deleted successfully.');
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
