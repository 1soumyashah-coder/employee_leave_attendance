import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { LeaveType, LeaveTypePayload } from '../../models/leave-type.model';
import { LeaveTypeService } from '../../services/leave-type.service';
import { NotificationService } from '../../services/notification.service';
import { noWhitespaceValidator } from '../../validators/form-validators';

export interface LeaveTypeFormDialogData {
  leaveType?: LeaveType;
}

@Component({
  selector: 'app-leave-type-form-dialog',
  standalone: true,
  imports: [MatDialogModule, ReactiveFormsModule],
  templateUrl: './leave-type-form-dialog.component.html',
})
export class LeaveTypeFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly notify = inject(NotificationService);
  readonly dialogRef = inject(MatDialogRef<LeaveTypeFormDialogComponent, boolean>);
  readonly data = inject<LeaveTypeFormDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  readonly saving = signal(false);
  readonly apiError = signal<ApiErrorDetail | null>(null);
  readonly isEdit = Boolean(this.data?.leaveType);

  readonly form = this.fb.nonNullable.group({
    leaveCode: [
      this.data?.leaveType?.leaveCode ?? '',
      [
        Validators.required,
        noWhitespaceValidator(),
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9_-]+$/),
      ],
    ],
    leaveName: [
      this.data?.leaveType?.leaveName ?? '',
      [Validators.required, noWhitespaceValidator(), Validators.minLength(2), Validators.maxLength(80)],
    ],
    annualQuota: [
      this.data?.leaveType?.annualQuota ?? 12,
      [Validators.required, Validators.min(0), Validators.max(365), Validators.pattern(/^\d+$/)],
    ],
    description: [this.data?.leaveType?.description ?? '', [Validators.maxLength(300)]],
    active: [this.data?.leaveType?.active ?? true],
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
    const payload: LeaveTypePayload = {
      leaveCode: raw.leaveCode.trim().toUpperCase(),
      leaveName: raw.leaveName.trim(),
      annualQuota: Number(raw.annualQuota),
      description: raw.description.trim(),
      active: raw.active,
    };

    const request$ = this.isEdit
      ? this.leaveTypeService.update(this.data!.leaveType!.leaveTypeId, payload)
      : this.leaveTypeService.create(payload);

    request$.subscribe({
      next: () => {
        this.notify.success(
          this.isEdit ? 'Leave type updated successfully.' : 'Leave type created successfully.',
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
