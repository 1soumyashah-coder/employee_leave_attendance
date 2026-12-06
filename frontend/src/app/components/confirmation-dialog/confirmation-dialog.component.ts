import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

export interface ConfirmationDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmTone?: 'danger' | 'primary' | 'success' | 'warning';
  showRemarksInput?: boolean;
  remarksLabel?: string;
  remarksPlaceholder?: string;
  remarksRequired?: boolean;
  initialRemarks?: string;
}

export interface ConfirmationDialogResult {
  confirmed: boolean;
  remarks?: string;
}

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  imports: [MatDialogModule, ReactiveFormsModule],
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.scss',
})
export class ConfirmationDialogComponent {
  readonly data = inject<ConfirmationDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ConfirmationDialogComponent, ConfirmationDialogResult>);

  readonly remarksControl = new FormControl(
    this.data.initialRemarks ?? '',
    this.data.remarksRequired ? [Validators.required] : [],
  );

  get tone(): 'danger' | 'primary' | 'success' | 'warning' {
    return this.data.confirmTone ?? 'primary';
  }

  get iconClass(): string {
    switch (this.tone) {
      case 'danger':
        return 'bi-exclamation-triangle-fill';
      case 'warning':
        return 'bi-exclamation-circle-fill';
      case 'success':
        return 'bi-check-circle-fill';
      default:
        return 'bi-question-circle-fill';
    }
  }

  get confirmButtonClass(): string {
    switch (this.tone) {
      case 'danger':
        return 'btn-danger';
      case 'warning':
        return 'btn-warning text-dark';
      case 'success':
        return 'btn-success';
      default:
        return 'btn-hr-primary';
    }
  }

  cancel(): void {
    this.dialogRef.close({ confirmed: false });
  }

  confirm(): void {
    if (this.data.showRemarksInput && this.remarksControl.invalid) {
      this.remarksControl.markAsTouched();
      return;
    }
    this.dialogRef.close({
      confirmed: true,
      remarks: this.remarksControl.value?.trim() || undefined,
    });
  }
}
