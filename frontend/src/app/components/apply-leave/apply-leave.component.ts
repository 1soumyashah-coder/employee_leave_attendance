import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Employee } from '../../models/employee.model';
import { LeaveRequestPayload } from '../../models/leave-request.model';
import { LeaveType } from '../../models/leave-type.model';
import { EmployeeService } from '../../services/employee.service';
import { LeaveRequestService } from '../../services/leave-request.service';
import { LeaveTypeService } from '../../services/leave-type.service';
import { NotificationService } from '../../services/notification.service';
import { calculateCalendarDays, getTodayIsoDate } from '../../utils/date-export.util';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { dateRangeValidator, noWhitespaceValidator } from '../../validators/form-validators';

@Component({
  selector: 'app-apply-leave',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorBannerComponent, LoadingSpinnerComponent],
  templateUrl: './apply-leave.component.html',
})
export class ApplyLeaveComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly notify = inject(NotificationService);
  private readonly router = inject(Router);

  readonly loadingLookups = signal(true);
  readonly loadError = signal<ApiErrorDetail | null>(null);
  readonly submitError = signal<ApiErrorDetail | null>(null);
  readonly submitting = signal(false);

  readonly employees = signal<Employee[]>([]);
  readonly leaveTypes = signal<LeaveType[]>([]);

  readonly activeEmployees = computed(() =>
    this.employees().filter((e) => e.status === 'ACTIVE'),
  );

  readonly activeLeaveTypes = computed(() =>
    this.leaveTypes().filter((lt) => lt.active),
  );

  readonly selectedLeaveTypeId = signal(0);
  readonly selectedLeaveType = computed(() =>
    this.activeLeaveTypes().find((lt) => lt.leaveTypeId === this.selectedLeaveTypeId()),
  );

  private readonly today = getTodayIsoDate();

  readonly form = this.fb.nonNullable.group(
    {
      employeeId: [0, [Validators.required, Validators.min(1)]],
      leaveTypeId: [0, [Validators.required, Validators.min(1)]],
      fromDate: [this.today, [Validators.required]],
      toDate: [this.today, [Validators.required]],
      totalDays: [1, [Validators.required, Validators.min(1)]],
      reason: ['', [Validators.required, noWhitespaceValidator(), Validators.minLength(5), Validators.maxLength(500)]],
    },
    { validators: [dateRangeValidator('fromDate', 'toDate')] },
  );

  ngOnInit(): void {
    this.loadLookups();

    this.form.controls.leaveTypeId.valueChanges.subscribe((id) => {
      this.selectedLeaveTypeId.set(Number(id));
    });

    this.form.controls.fromDate.valueChanges.subscribe(() => this.recalculateDays());
    this.form.controls.toDate.valueChanges.subscribe(() => this.recalculateDays());
  }

  loadLookups(): void {
    this.loadingLookups.set(true);
    this.loadError.set(null);

    forkJoin({
      employees: this.employeeService.getAll(),
      leaveTypes: this.leaveTypeService.getAll(),
    }).subscribe({
      next: ({ employees, leaveTypes }) => {
        this.employees.set(employees);
        this.leaveTypes.set(leaveTypes);
        this.loadingLookups.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.loadError.set(err);
        this.loadingLookups.set(false);
      },
    });
  }

  recalculateDays(): void {
    const from = this.form.controls.fromDate.value;
    const to = this.form.controls.toDate.value;
    const days = calculateCalendarDays(from, to);
    this.form.controls.totalDays.setValue(days, { emitEvent: false });
  }

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  resetForm(): void {
    this.submitError.set(null);
    this.form.reset({
      employeeId: 0,
      leaveTypeId: 0,
      fromDate: this.today,
      toDate: this.today,
      totalDays: 1,
      reason: '',
    });
    this.selectedLeaveTypeId.set(0);
  }

  submit(): void {
    if (this.form.invalid || this.form.controls.totalDays.value <= 0) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const raw = this.form.getRawValue();
    const payload: LeaveRequestPayload = {
      employeeId: Number(raw.employeeId),
      leaveTypeId: Number(raw.leaveTypeId),
      fromDate: raw.fromDate,
      toDate: raw.toDate,
      totalDays: Number(raw.totalDays),
      reason: raw.reason.trim(),
      status: 'PENDING',
    };

    this.leaveRequestService.create(payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.notify.success(`Leave request #${created.leaveRequestId || ''} submitted successfully.`);
        this.leaveRequestService.refreshPendingIndicator();
        this.router.navigate(['/leave-management/requests']);
      },
      error: (err: ApiErrorDetail) => {
        this.submitError.set(err);
        this.notify.error(err.message);
        this.submitting.set(false);
      },
    });
  }
}
