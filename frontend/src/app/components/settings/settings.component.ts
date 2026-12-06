import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiErrorDetail } from '../../models/dashboard.model';
import { DepartmentService } from '../../services/department.service';
import { EmployeeService } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { ACCENT_PRESETS, UiPreferencesService } from '../../services/ui-preferences.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  readonly uiPrefs = inject(UiPreferencesService);
  private readonly departmentService = inject(DepartmentService);
  private readonly employeeService = inject(EmployeeService);
  private readonly notify = inject(NotificationService);

  readonly accents = ACCENT_PRESETS;
  readonly apiBaseUrl = environment.apiBaseUrl;
  readonly checking = signal(false);
  readonly connectionResult = signal<{ ok: boolean; title: string; detail: string } | null>(null);

  updateTheme(theme: 'light' | 'dark'): void {
    this.uiPrefs.update({ theme });
    this.notify.success(`Switched to ${theme} theme.`);
  }

  updateAccent(hex: string, label: string): void {
    this.uiPrefs.update({ accentColor: hex });
    this.notify.success(`Accent updated to ${label}.`);
  }

  updatePageSize(size: number): void {
    this.uiPrefs.update({ defaultPageSize: Number(size) });
    this.notify.success('Default table page size updated.');
  }

  updateDateFormat(format: 'mediumDate' | 'shortDate' | 'iso'): void {
    this.uiPrefs.update({ dateFormat: format });
    this.notify.success('Date format preference saved.');
  }

  updateSidebarDefault(collapsed: boolean): void {
    this.uiPrefs.update({ sidebarCollapsedByDefault: Boolean(collapsed) });
    this.notify.success('Sidebar preference saved.');
  }

  resetPreferences(): void {
    this.uiPrefs.reset();
    this.notify.info('UI preferences restored to defaults.');
  }

  checkConnection(): void {
    this.checking.set(true);
    this.connectionResult.set(null);
    const start = performance.now();

    forkJoin({
      departments: this.departmentService.getAll(),
      employees: this.employeeService.getAll(),
    }).subscribe({
      next: ({ departments, employees }) => {
        const ms = Math.round(performance.now() - start);
        this.connectionResult.set({
          ok: true,
          title: `Connected (${ms} ms)`,
          detail: `Successfully reached Spring Boot API: ${departments.length} departments and ${employees.length} employees loaded.`,
        });
        this.checking.set(false);
      },
      error: (err: ApiErrorDetail) => {
        this.connectionResult.set({
          ok: false,
          title: err.title,
          detail: err.message,
        });
        this.checking.set(false);
      },
    });
  }
}
