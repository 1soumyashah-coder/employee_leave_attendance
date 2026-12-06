import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department } from '../../models/department.model';
import { Employee, EmployeePayload, EmployeeStatus } from '../../models/employee.model';
import { EmployeeService } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { getTodayIsoDate } from '../../utils/date-export.util';
import { noWhitespaceValidator, phoneNumberValidator } from '../../validators/form-validators';

export interface EmployeeFormDialogData {
  employee?: Employee;
  departments: Department[];
}

@Component({
  selector: 'app-employee-form-dialog',
  standalone: true,
  imports: [MatDialogModule, ReactiveFormsModule],
  templateUrl: './employee-form-dialog.component.html',
})
export class EmployeeFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly notify = inject(NotificationService);
  readonly dialogRef = inject(MatDialogRef<EmployeeFormDialogComponent, boolean>);
  readonly data = inject<EmployeeFormDialogData>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly apiError = signal<ApiErrorDetail | null>(null);
  readonly isEdit = Boolean(this.data.employee);

  readonly availableDepartments = this.data.departments.filter(
    (d) => d.active || d.departmentId === this.data.employee?.departmentId,
  );

  readonly form = this.fb.nonNullable.group({
    employeeCode: [
      this.data.employee?.employeeCode ?? '',
      [
        Validators.required,
        noWhitespaceValidator(),
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9_-]+$/),
      ],
    ],
    firstName: [
      this.data.employee?.firstName ?? '',
      [Validators.required, noWhitespaceValidator(), Validators.minLength(2), Validators.maxLength(60)],
    ],
    lastName: [
      this.data.employee?.lastName ?? '',
      [Validators.required, noWhitespaceValidator(), Validators.minLength(1), Validators.maxLength(60)],
    ],
    email: [
      this.data.employee?.email ?? '',
      [Validators.required, Validators.email, Validators.maxLength(120)],
    ],
    phone: [
      this.data.employee?.phone ?? '',
      [Validators.required, noWhitespaceValidator(), phoneNumberValidator()],
    ],
    designation: [
      this.data.employee?.designation ?? '',
      [Validators.required, noWhitespaceValidator(), Validators.minLength(2), Validators.maxLength(80)],
    ],
    departmentId: [
      this.data.employee?.departmentId ?? 0,
      [Validators.required, Validators.min(1)],
    ],
    joiningDate: [
      this.data.employee?.joiningDate || getTodayIsoDate(),
      [Validators.required],
    ],
    status: [
      (this.data.employee?.status ?? 'ACTIVE') as EmployeeStatus,
      [Validators.required],
    ],
  });

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.apiError.set(null);

    const raw = this.form.getRawValue();
    const payload: EmployeePayload = {
      employeeCode: raw.employeeCode.trim().toUpperCase(),
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim(),
      designation: raw.designation.trim(),
      departmentId: Number(raw.departmentId),
      joiningDate: raw.joiningDate,
      status: raw.status,
    };

    const request$ = this.isEdit
      ? this.employeeService.update(this.data.employee!.employeeId, payload)
      : this.employeeService.create(payload);

    request$.subscribe({
      next: () => {
        this.notify.success(
          this.isEdit ? 'Employee updated successfully.' : 'Employee created successfully.',
        );
        this.dialogRef.close(true);
      },
      error: (err: ApiErrorDetail) => {
        this.apiError.set(err);
        this.saving.set(false);
      },
    });
  }
}
