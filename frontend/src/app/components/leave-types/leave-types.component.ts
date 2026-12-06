import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { LeaveType } from '../../models/leave-type.model';
import { LeaveTypeService } from '../../services/leave-type.service';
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
import { LeaveTypeFormDialogComponent } from '../leave-type-form-dialog/leave-type-form-dialog.component';

type SortField = 'leaveTypeId' | 'leaveCode' | 'leaveName' | 'annualQuota';

@Component({
  selector: 'app-leave-types',
  standalone: true,
  imports: [
    FormsModule,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    TablePaginationComponent,
  ],
  templateUrl: './leave-types.component.html',
})
export class LeaveTypesComponent implements OnInit {
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly uiPrefs = inject(UiPreferencesService);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly leaveTypes = signal<LeaveType[]>([]);
  readonly selectedDetail = signal<LeaveType | null>(null);

  readonly searchTerm = signal('');
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  readonly sortField = signal<SortField>('leaveTypeId');
  readonly sortAsc = signal(true);
  readonly currentPage = signal(1);
  readonly pageSize = signal(this.uiPrefs.preferences().defaultPageSize);

  readonly filteredLeaveTypes = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const field = this.sortField();
    const asc = this.sortAsc();

    const filtered = this.leaveTypes().filter((lt) => {
      if (status === 'ACTIVE' && !lt.active) return false;
      if (status === 'INACTIVE' && lt.active) return false;
      if (term) {
        if (
          !lt.leaveCode.toLowerCase().includes(term) &&
          !lt.leaveName.toLowerCase().includes(term) &&
          !lt.description.toLowerCase().includes(term)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (field === 'leaveTypeId' || field === 'annualQuota') {
        cmp = a[field] - b[field];
      } else {
        cmp = a[field].localeCompare(b[field]);
      }
      return asc ? cmp : -cmp;
    });
  });

  readonly pagedLeaveTypes = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredLeaveTypes().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadLeaveTypes();
  }

  loadLeaveTypes(): void {
    this.loading.set(true);
    this.error.set(null);
    this.leaveTypeService.getAll().subscribe({
      next: (items) => {
        this.leaveTypes.set(items);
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

  openFormModal(leaveType?: LeaveType): void {
    const ref = this.dialog.open(LeaveTypeFormDialogComponent, {
      width: '540px',
      maxWidth: '95vw',
      data: leaveType ? { leaveType } : null,
      disableClose: true,
    });

    ref.afterClosed().subscribe((saved: boolean) => {
      if (saved) {
        this.loadLeaveTypes();
      }
    });
  }

  toggleActive(lt: LeaveType): void {
    const nextActive = !lt.active;
    const actionWord = nextActive ? 'Activate' : 'Deactivate';

    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      data: {
        title: `${actionWord} Leave Type`,
        message: `Are you sure you want to ${actionWord.toLowerCase()} "${lt.leaveName}" (${lt.leaveCode})? Inactive leave types cannot be selected for new leave requests.`,
        confirmLabel: actionWord,
        confirmTone: nextActive ? 'success' : 'warning',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.leaveTypeService
        .update(lt.leaveTypeId, {
          leaveCode: lt.leaveCode,
          leaveName: lt.leaveName,
          annualQuota: lt.annualQuota,
          description: lt.description,
          active: nextActive,
        })
        .subscribe({
          next: () => {
            this.notify.success(`Leave type ${actionWord.toLowerCase()}d successfully.`);
            this.loadLeaveTypes();
          },
          error: (err: ApiErrorDetail) => {
            this.error.set(err);
            this.notify.error(err.message);
          },
        });
    });
  }

  deleteLeaveType(lt: LeaveType): void {
    const ref = this.dialog.open(ConfirmationDialogComponent, {
      width: '450px',
      maxWidth: '95vw',
      data: {
        title: 'Delete Leave Type',
        message: `Delete leave type "${lt.leaveName}" (${lt.leaveCode})? If leave requests reference this type, the backend will prevent deletion.`,
        confirmLabel: 'Delete',
        confirmTone: 'danger',
      },
    });

    ref.afterClosed().subscribe((res?: ConfirmationDialogResult) => {
      if (!res?.confirmed) return;

      this.leaveTypeService.delete(lt.leaveTypeId).subscribe({
        next: () => {
          this.notify.success('Leave type deleted successfully.');
          if (this.selectedDetail()?.leaveTypeId === lt.leaveTypeId) {
            this.selectedDetail.set(null);
          }
          this.loadLeaveTypes();
        },
        error: (err: ApiErrorDetail) => {
          this.error.set(err);
          this.notify.error(err.message);
        },
      });
    });
  }
}
