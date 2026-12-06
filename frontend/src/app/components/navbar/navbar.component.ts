import { DatePipe } from '@angular/common';
import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LeaveRequest } from '../../models/leave-request.model';
import { UiPreferencesService } from '../../services/ui-preferences.service';

export interface BreadcrumbItem {
  label: string;
  route?: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  private readonly router = inject(Router);
  readonly uiPrefs = inject(UiPreferencesService);

  readonly pageTitle = input('Dashboard');
  readonly breadcrumbs = input<BreadcrumbItem[]>([{ label: 'Dashboard' }]);
  readonly pendingRequests = input<LeaveRequest[]>([]);

  readonly toggleSidebar = output<void>();
  readonly openMobileMenu = output<void>();

  readonly notificationsOpen = signal(false);
  readonly today = new Date();
  quickSearch = '';

  toggleNotifications(): void {
    this.notificationsOpen.update((v) => !v);
  }

  submitQuickSearch(): void {
    const query = this.quickSearch.trim();
    this.notificationsOpen.set(false);
    this.router.navigate(['/employees'], {
      queryParams: query ? { q: query } : {},
    });
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
}
