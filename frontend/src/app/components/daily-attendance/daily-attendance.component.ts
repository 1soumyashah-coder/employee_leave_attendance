import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { catchError, forkJoin, of } from 'rxjs';
import { Attendance, AttendancePayload, AttendanceStatus } from '../../models/attendance.model';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee } from '../../models/employee.model';
import { AttendanceService } from '../../services/attendance.service';
import { DepartmentService } from '../../services/department.service';
import { EmployeeService } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { UiPreferencesService } from '../../services/ui-preferences.service';
import { getTodayIsoDate } from '../../utils/date-export.util';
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
import { timeRangeValidator } from '../../validators/form-validators';

type SortField = 'attendanceId' | 'attendanceDate' | 'employeeName' | 'attendanceStatus';

@Component({
  selector: 'app-daily-attendance',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    TablePaginationComponent,
    HrDatePipe,
  ],
  templateUrl: './daily-attendance.component.html',
})
export class DailyAttendanceComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly attendanceService = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly uiPrefs = inject(UiPreferencesService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly submitError = signal<ApiErrorDetail | null>(null);

  readonly records = signal<Attendance[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly departments = signal<Department[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly selectedDetail = signal<Attendance | null>(null);

  readonly searchTerm = signal('');
  readonly dateFilter = signal('');
  readonly departmentFilter = signal('');
  readonly statusFilter = signal<AttendanceStatus | ''>('');
  readonly sortField = signal<SortField>('attendanceDate');
  readonly sortAsc = signal(false);
  readonly currentPage = signal(1);
  readonly pageSize = signal(this.uiPrefs.preferences().defaultPageSize);

  private readonly today = getTodayIsoDate();

  readonly form = this.fb.nonNullable.group(
    {
      employeeId: [0, [Validators.required, Validators.min(1)]],
      attendanceDate: [this.today, [Validators.required]],
      checkInTime: ['09:00'],
      checkOutTime: ['18:00'],
      attendanceStatus: ['PRESENT' as AttendanceStatus, [Validators.required]],
      remarks: ['', [Validators.maxLength(250)]],
    },
    { validators: [timeRangeValidator('checkInTime', 'checkOutTime')] },
  );

  readonly selectedFormEmpId = signal(0);
  readonly selectedFormDate = signal(this.today);

  readonly activeOrEditingEmployees = computed(() =>
    this.employees().filter(
      (e) => e.status === 'ACTIVE' || e.employeeId === this.selectedFormEmpId(),
    ),
  );

  readonly duplicateMatch = computed(() => {
    const empId = this.selectedFormEmpId();
    const date = this.selectedFormDate();
    if (!empId || !date) return undefined;
    return this.records().find((r) => r.employeeId === empId && r.attendanceDate === date);
  });

  readonly filteredRecords = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const date = this.dateFilter();
    const deptId = this.departmentFilter() ? Number(this.departmentFilter()) : null;
    const status = this.statusFilter();
    const field = this.sortField();
    const asc = this.sortAsc();

    const filtered = this.records().filter((r) => {
      if (date && r.attendanceDate !== date) return false;
      if (deptId && r.departmentId !== deptId) return false;
      if (status && r.attendanceStatus !== status) return false;
      if (term) {
        const name = (r.employeeName ?? '').toLowerCase();
        const code = (r.employeeCode ?? '').toLowerCase();
        const idStr = String(r.attendanceId);
        if (!name.includes(term) && !code.includes(term) && !idStr.includes(term)) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (field === 'attendanceId') {
        cmp = a.attendanceId - b.attendanceId;
      } else {
        cmp = (a[field] ?? '').localeCompare(b[field] ?? '');
      }
      return asc ? cmp : -cmp;
    });
  });

  readonly pagedRecords = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredRecords().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadData();

    this.form.controls.employeeId.valueChanges.subscribe((val) => {
      this.selectedFormEmpId.set(Number(val));
    });
    this.form.controls.attendanceDate.valueChanges.subscribe((val) => {
      this.selectedFormDate.set(val);
    });
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      attendance: this.attendanceService.getAll(),
      employees: this.employeeService.getAll().pipe(catchError(() => of([] as Employee[]))),
      departments: this.departmentService.getAll().pipe(catchError(() => of([] as Department[]))),
    }).subscribe({
      next: ({ attendance, employees, departments }) => {
        const deptMap = new Map(departments.map((d) => [d.departmentId, d]));
        const empMap = new Map(employees.map((e) => [e.employeeId, e]));

        const enriched = attendance.map((a) => {
          const emp = empMap.get(a.employeeId);
          const dept = emp ? deptMap.get(emp.departmentId) : undefined;
          return {
            ...a,
            employeeName:
              a.employeeName || (emp ? `${emp.firstName} ${emp.lastName}`.trim() : `Employee #${a.employeeId}`),
            employeeCode: a.employeeCode || emp?.employeeCode || '',
            departmentId: a.departmentId || emp?.departmentId,
            departmentName: a.departmentName || emp?.departmentName || dept?.departmentName || '—',
          };
        });

        this.departments.set(departments);
        this.employees.set(employees);
        this.records.set(enriched);
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  startEdit(att: Attendance): void {
    this.editingId.set(att.attendanceId);
    this.submitError.set(null);
    this.form.setValue({
      employeeId: att.employeeId,
      attendanceDate: att.attendanceDate,
      checkInTime: att.checkInTime ?? '',
      checkOutTime: att.checkOutTime ?? '',
      attendanceStatus: att.attendanceStatus,
      remarks: att.remarks ?? '',
    });
    this.selectedFormEmpId.set(att.employeeId);
    this.selectedFormDate.set(att.attendanceDate);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.submitError.set(null);
    this.form.reset({
      employeeId: 0,
      attendanceDate: this.today,
      checkInTime: '09:00',
      checkOutTime: '18:00',
      attendanceStatus: 'PRESENT',
      remarks: '',
    });
    this.selectedFormEmpId.set(0);
    this.selectedFormDate.set(this.today);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.submitError.set(null);

    const raw = this.form.getRawValue();
    const payload: AttendancePayload = {
      employeeId: Number(raw.employeeId),
      attendanceDate: raw.attendanceDate,
      checkInTime: raw.checkInTime ? raw.checkInTime : null,
      checkOutTime: raw.checkOutTime ? raw.checkOutTime : null,
      attendanceStatus: raw.attendanceStatus,
      remarks: raw.remarks.trim(),
    };

    const id = this.editingId();
    const req$ = id ? this.attendanceService.update(id, payload) : this.attendanceService.create(payload);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success(id ? 'Attendance record updated successfully.' : 'Attendance recorded successfully.');
        this.cancelEdit();
        this.loadData();
      },
      error: (err: ApiErrorDetail) => {
        this.submitError.set(err);
        this.notify.error(err.message);
        this.saving.set(false);
      },
    });
  }

  deleteAttendance(att: Attendance): void {
    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      data: {
        title: 'Delete Attendance Record',
        message: `Are you sure you want to delete attendance record #${att.attendanceId} for ${att.employeeName} on ${att.attendanceDate}?`,
        confirmLabel: 'Delete',
        confirmTone: 'danger',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.attendanceService.delete(att.attendanceId).subscribe({
        next: () => {
          this.notify.success('Attendance record deleted.');
          if (this.selectedDetail()?.attendanceId === att.attendanceId) {
            this.selectedDetail.set(null);
          }
          if (this.editingId() === att.attendanceId) {
            this.cancelEdit();
          }
          this.loadData();
        },
        error: (err: ApiErrorDetail) => {
          this.error.set(err);
          this.notify.error(err.message);
        },
      });
    });
  }

  onFilterChange(field: 'search' | 'date' | 'dept' | 'status', value: string): void {
    if (field === 'search') this.searchTerm.set(value);
    if (field === 'date') this.dateFilter.set(value);
    if (field === 'dept') this.departmentFilter.set(value);
    if (field === 'status') this.statusFilter.set(value as AttendanceStatus | '');
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.dateFilter.set('');
    this.departmentFilter.set('');
    this.statusFilter.set('');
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
}
