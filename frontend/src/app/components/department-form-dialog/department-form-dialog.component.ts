import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Department, DepartmentPayload } from '../../models/department.model';
import { DepartmentService } from '../../services/department.service';
import { NotificationService } from '../../services/notification.service';
import { noWhitespaceValidator } from '../../validators/form-validators';

export interface DepartmentFormDialogData {
  department?: Department;
}

@Component({
  selector: 'app-department-form-dialog',
  standalone: true,
  imports: [MatDialogModule, ReactiveFormsModule],
  templateUrl: './department-form-dialog.component.html',
})
export class DepartmentFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly departmentService = inject(DepartmentService);
  private readonly notify = inject(NotificationService);
  readonly dialogRef = inject(MatDialogRef<DepartmentFormDialogComponent, boolean>);
  readonly data = inject<DepartmentFormDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  readonly saving = signal(false);
  readonly apiError = signal<ApiErrorDetail | null>(null);
  readonly isEdit = Boolean(this.data?.department);

  readonly form = this.fb.nonNullable.group({
    departmentCode: [
      this.data?.department?.departmentCode ?? '',
      [
        Validators.required,
        noWhitespaceValidator(),
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9_-]+$/),
      ],
    ],
    departmentName: [
      this.data?.department?.departmentName ?? '',
      [Validators.required, noWhitespaceValidator(), Validators.minLength(2), Validators.maxLength(100)],
    ],
    location: [
      this.data?.department?.location ?? '',
      [Validators.required, noWhitespaceValidator(), Validators.minLength(2), Validators.maxLength(100)],
    ],
    active: [this.data?.department?.active ?? true],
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
    const payload: DepartmentPayload = {
      departmentCode: raw.departmentCode.trim().toUpperCase(),
      departmentName: raw.departmentName.trim(),
      location: raw.location.trim(),
      active: raw.active,
    };

    const request$ = this.isEdit
      ? this.departmentService.update(this.data!.department!.departmentId, payload)
      : this.departmentService.create(payload);

    request$.subscribe({
      next: () => {
        this.notify.success(
          this.isEdit ? 'Department updated successfully.' : 'Department created successfully.',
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
