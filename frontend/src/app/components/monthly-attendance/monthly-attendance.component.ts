import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { Attendance } from '../../models/attendance.model';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { Employee } from '../../models/employee.model';
import { AttendanceService } from '../../services/attendance.service';
import { EmployeeService } from '../../services/employee.service';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ErrorBannerComponent } from '../error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { HrDatePipe } from '../../pipes/hr-date.pipe';

interface CalendarDayCell {
  day: number | null;
  isoDate?: string;
  record?: Attendance;
}

@Component({
  selector: 'app-monthly-attendance',
  standalone: true,
  imports: [
    FormsModule,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    HrDatePipe,
  ],
  templateUrl: './monthly-attendance.component.html',
  styleUrl: './monthly-attendance.component.scss',
})
export class MonthlyAttendanceComponent implements OnInit {
  private readonly attendanceService = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);

  readonly loading = signal(true);
  readonly error = signal<ApiErrorDetail | null>(null);

  readonly employees = signal<Employee[]>([]);
  readonly allAttendance = signal<Attendance[]>([]);

  readonly selectedEmployeeId = signal(0);
  readonly selectedMonth = signal(new Date().getMonth() + 1);
  readonly selectedYear = signal(new Date().getFullYear());

  readonly weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];
  readonly years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 3 + i);

  readonly selectedMonthName = computed(
    () => this.months.find((m) => m.value === this.selectedMonth())?.label ?? '',
  );

  readonly daysInSelectedMonth = computed(() =>
    new Date(this.selectedYear(), this.selectedMonth(), 0).getDate(),
  );

  readonly monthlyRecords = computed(() => {
    const empId = this.selectedEmployeeId();
    if (!empId) return [];
    const prefix = `${this.selectedYear()}-${String(this.selectedMonth()).padStart(2, '0')}`;
    return this.allAttendance()
      .filter((a) => a.employeeId === empId && a.attendanceDate.startsWith(prefix))
      .sort((a, b) => a.attendanceDate.localeCompare(b.attendanceDate));
  });

  readonly counts = computed(() => {
    const recs = this.monthlyRecords();
    return {
      present: recs.filter((r) => r.attendanceStatus === 'PRESENT').length,
      absent: recs.filter((r) => r.attendanceStatus === 'ABSENT').length,
      halfDay: recs.filter((r) => r.attendanceStatus === 'HALF_DAY').length,
      onLeave: recs.filter((r) => r.attendanceStatus === 'ON_LEAVE').length,
    };
  });

  readonly calendarCells = computed<CalendarDayCell[]>(() => {
    const year = this.selectedYear();
    const month = this.selectedMonth();
    const firstWeekday = new Date(year, month - 1, 1).getDay();
    const totalDays = this.daysInSelectedMonth();

    const byDate = new Map<string, Attendance>();
    for (const rec of this.monthlyRecords()) {
      byDate.set(rec.attendanceDate, rec);
    }

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null });
    }
    for (let day = 1; day <= totalDays; day++) {
      const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        isoDate,
        record: byDate.get(isoDate),
      });
    }
    return cells;
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      employees: this.employeeService.getAll().pipe(catchError(() => of([] as Employee[]))),
      attendance: this.attendanceService.getAll(),
    }).subscribe({
      next: ({ employees, attendance }) => {
        this.employees.set(employees);
        this.allAttendance.set(attendance);
        if (!this.selectedEmployeeId() && employees.length > 0) {
          const active = employees.find((e) => e.status === 'ACTIVE') ?? employees[0];
          this.selectedEmployeeId.set(active.employeeId);
        }
        this.loading.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  cellStatusClass(record?: Attendance): string {
    if (!record) return '';
    switch (record.attendanceStatus) {
      case 'PRESENT':
        return 'cell-present';
      case 'ABSENT':
        return 'cell-absent';
      case 'HALF_DAY':
        return 'cell-half';
      case 'ON_LEAVE':
        return 'cell-leave';
    }
  }
}
