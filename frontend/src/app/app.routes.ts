import { Routes } from '@angular/router';
import { MainLayoutComponent } from './components/main-layout/main-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { title: 'Dashboard' },
        loadComponent: () =>
          import('./components/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'departments',
        data: { title: 'Departments' },
        loadComponent: () =>
          import('./components/departments/departments.component').then((m) => m.DepartmentsComponent),
      },
      {
        path: 'employees',
        data: { title: 'Employees' },
        loadComponent: () =>
          import('./components/employees/employees.component').then((m) => m.EmployeesComponent),
      },
      {
        path: 'employees/:id',
        data: { title: 'Employee Details', group: 'Employees' },
        loadComponent: () =>
          import('./components/employee-details/employee-details.component').then((m) => m.EmployeeDetailsComponent),
      },
      {
        path: 'leave-types',
        data: { title: 'Leave Types' },
        loadComponent: () =>
          import('./components/leave-types/leave-types.component').then((m) => m.LeaveTypesComponent),
      },
      {
        path: 'leave-management',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'requests' },
          {
            path: 'apply',
            data: { title: 'Apply Leave', group: 'Leave Management' },
            loadComponent: () =>
              import('./components/apply-leave/apply-leave.component').then(
                (m) => m.ApplyLeaveComponent,
              ),
          },
          {
            path: 'requests',
            data: { title: 'Leave Requests', group: 'Leave Management' },
            loadComponent: () =>
              import('./components/leave-requests/leave-requests.component').then(
                (m) => m.LeaveRequestsComponent,
              ),
          },
          {
            path: 'history',
            data: { title: 'Leave History', group: 'Leave Management' },
            loadComponent: () =>
              import('./components/leave-history/leave-history.component').then(
                (m) => m.LeaveHistoryComponent,
              ),
          },
          {
            path: 'details/:id',
            data: { title: 'Leave Request Details', group: 'Leave Management' },
            loadComponent: () =>
              import('./components/leave-details/leave-details.component').then(
                (m) => m.LeaveDetailsComponent,
              ),
          },
        ],
      },
      {
        path: 'attendance',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'daily' },
          {
            path: 'daily',
            data: { title: 'Daily Attendance', group: 'Attendance Management' },
            loadComponent: () =>
              import('./components/daily-attendance/daily-attendance.component').then(
                (m) => m.DailyAttendanceComponent,
              ),
          },
          {
            path: 'monthly',
            data: { title: 'Monthly Attendance', group: 'Attendance Management' },
            loadComponent: () =>
              import('./components/monthly-attendance/monthly-attendance.component').then(
                (m) => m.MonthlyAttendanceComponent,
              ),
          },
        ],
      },
      {
        path: 'reports',
        data: { title: 'Reports' },
        loadComponent: () =>
          import('./components/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'settings',
        data: { title: 'Settings' },
        loadComponent: () =>
          import('./components/settings/settings.component').then((m) => m.SettingsComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
