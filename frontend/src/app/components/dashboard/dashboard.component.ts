import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { ApiErrorDetail, DashboardSummary } from '../../models/dashboard.model';
import { DashboardService } from '../../services/dashboard.service';
import { ChartCardComponent } from '../chart-card/chart-card.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';

const AVATAR_TINTS = ['#f4c9b4', '#f6c6c2', '#cdeccf', '#cfd6f7', '#f5dfb5', '#e5d3f5', '#c9ebf0'];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ChartCardComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    HrDatePipe,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly currentDate = new Date();

  readonly attendanceChartLabels = ['Present', 'Absent', 'On Leave', 'Half Day'];
  readonly leaveChartLabels = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

  readonly attendanceRate = computed(() => {
    const s = this.summary();
    if (!s || s.activeEmployees === 0) return 0;
    return Math.min(100, Math.round(((s.presentToday + s.halfDayToday * 0.5) / s.activeEmployees) * 100));
  });

  readonly attendanceChartDatasets = computed<ChartConfiguration['data']['datasets']>(() => {
    const s = this.summary();
    if (!s) return [];
    const total = s.presentToday + s.absentToday + s.onLeaveToday + s.halfDayToday;
    if (total === 0) return [];
    return [
      {
        data: [s.presentToday, s.absentToday, s.onLeaveToday, s.halfDayToday],
        backgroundColor: ['#1d7347', '#c23b3b', '#2f55c9', '#b06d0a'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ];
  });

  readonly leaveChartDatasets = computed<ChartConfiguration['data']['datasets']>(() => {
    const s = this.summary();
    if (!s) return [];
    const { pending, approved, rejected, cancelled } = s.leaveOverview;
    if (pending + approved + rejected + cancelled === 0) return [];
    return [
      {
        label: 'Leave Requests',
        data: [pending, approved, rejected, cancelled],
        backgroundColor: ['#e8a317', '#1d7347', '#c23b3b', '#8d9a92'],
        borderRadius: 999,
      },
    ];
  });

  readonly deptChartLabels = computed(() =>
    (this.summary()?.departmentDistribution ?? []).map((d) => d.departmentName || d.departmentCode),
  );

  readonly deptChartDatasets = computed<ChartConfiguration['data']['datasets']>(() => {
    const dist = this.summary()?.departmentDistribution ?? [];
    if (dist.length === 0) return [];
    return [
      {
        label: 'Employees',
        data: dist.map((d) => d.employeeCount),
        backgroundColor: '#163a6b',
        borderRadius: 999,
      },
    ];
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    this.dashboardService.loadDashboardData().subscribe({
      next: (bundle) => {
        this.summary.set(bundle.summary);
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  avatarTint(idx: number): string {
    return AVATAR_TINTS[idx % AVATAR_TINTS.length];
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  navigateToApply(): void {
    this.router.navigate(['/leave-management/apply']);
  }
}
