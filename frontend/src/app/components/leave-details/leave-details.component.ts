import { Component, OnInit, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Employee } from '../../models/employee.model';
import { LeaveRequest } from '../../models/leave-request.model';
import { LeaveType } from '../../models/leave-type.model';
import { EmployeeService } from '../../services/employee.service';
import { LeaveRequestService } from '../../services/leave-request.service';
import { LeaveTypeService } from '../../services/leave-type.service';
import { NotificationService } from '../../services/notification.service';
import {
  ConfirmationDialogComponent,
  ConfirmationDialogResult,
} from '../confirmation-dialog/confirmation-dialog.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';

@Component({
  selector: 'app-leave-details',
  standalone: true,
  imports: [RouterLink, ErrorBannerComponent, LoadingSpinnerComponent, StatusBadgeComponent, HrDatePipe],
  templateUrl: './leave-details.component.html',
})
export class LeaveDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly employeeService = inject(EmployeeService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly request = signal<LeaveRequest | null>(null);
  readonly leaveType = signal<LeaveType | null>(null);

  private requestId = 0;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.requestId = Number(params.get('id'));
      this.loadDetails();
    });
  }

  loadDetails(): void {
    if (!this.requestId) return;
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      req: this.leaveRequestService.getById(this.requestId),
      employees: this.employeeService.getAll().pipe(catchError(() => of([] as Employee[]))),
      leaveTypes: this.leaveTypeService.getAll().pipe(catchError(() => of([] as LeaveType[]))),
    }).subscribe({
      next: ({ req, employees, leaveTypes }) => {
        const emp = employees.find((e) => e.employeeId === req.employeeId);
        const lt = leaveTypes.find((t) => t.leaveTypeId === req.leaveTypeId) ?? null;

        this.leaveType.set(lt);
        this.request.set({
          ...req,
          employeeName:
            req.employeeName || (emp ? `${emp.firstName} ${emp.lastName}`.trim() : `Employee #${req.employeeId}`),
          employeeCode: req.employeeCode || emp?.employeeCode || '',
          departmentName: req.departmentName || emp?.departmentName || '—',
          leaveTypeName: req.leaveTypeName || lt?.leaveName || `Type #${req.leaveTypeId}`,
        });
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  updateStatus(targetStatus: 'APPROVED' | 'REJECTED' | 'CANCELLED'): void {
    const req = this.request();
    if (!req) return;

    const actionMap = {
      APPROVED: { title: 'Approve Leave Request', label: 'Approve', tone: 'success' as const, required: false },
      REJECTED: { title: 'Reject Leave Request', label: 'Reject', tone: 'danger' as const, required: true },
      CANCELLED: { title: 'Cancel Leave Request', label: 'Cancel Request', tone: 'warning' as const, required: false },
    };
    const cfg = actionMap[targetStatus];

    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '460px',
      maxWidth: '95vw',
      data: {
        title: cfg.title,
        message: `${cfg.label} leave request #${req.leaveRequestId} for ${req.employeeName}?`,
        confirmLabel: cfg.label,
        confirmTone: cfg.tone,
        showRemarksInput: true,
        remarksLabel: 'Review Remarks',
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
            this.notify.success(`Leave request status updated to ${targetStatus}.`);
            this.leaveRequestService.refreshPendingIndicator();
            this.loadDetails();
          },
          error: (err: ApiErrorDetail) => {
            this.error.set(err);
            this.notify.error(err.message);
          },
        });
    });
  }
}
