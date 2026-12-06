import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { LeaveRequestService } from '../../services/leave-request.service';
import { UiPreferencesService } from '../../services/ui-preferences.service';
import { BreadcrumbItem, NavbarComponent } from '../navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SidebarComponent, NavbarComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  readonly uiPrefs = inject(UiPreferencesService);
  readonly leaveRequestService = inject(LeaveRequestService);

  readonly sidebarCollapsed = signal(this.uiPrefs.preferences().sidebarCollapsedByDefault);
  readonly mobileMenuOpen = signal(false);
  readonly pageTitle = signal('Dashboard');
  readonly breadcrumbs = signal<BreadcrumbItem[]>([{ label: 'Dashboard' }]);

  ngOnInit(): void {
    this.syncRouteMetadata();
    this.leaveRequestService.refreshPendingIndicator();

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.syncRouteMetadata();
        this.mobileMenuOpen.set(false);
      });
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((v) => !v);
  }

  private syncRouteMetadata(): void {
    let current: ActivatedRoute | null = this.activatedRoute;
    const crumbs: BreadcrumbItem[] = [];
    let title = 'Dashboard';

    while (current) {
      const data = current.snapshot.data;
      const routeTitle = data['title'] as string | undefined;
      const parentGroup = data['group'] as string | undefined;

      if (parentGroup && !crumbs.some((c) => c.label === parentGroup)) {
        crumbs.push({ label: parentGroup });
      }
      if (routeTitle) {
        title = routeTitle;
        crumbs.push({ label: routeTitle });
      }
      current = current.firstChild;
    }

    this.pageTitle.set(title);
    this.breadcrumbs.set(crumbs.length > 0 ? crumbs : [{ label: 'Dashboard' }]);
  }
}
