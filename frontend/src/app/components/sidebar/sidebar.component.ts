import { Component, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly collapsed = input(false);
  readonly mobileOpen = input(false);
  readonly pendingCount = input(0);

  readonly toggleCollapse = output<void>();
  readonly closeMobile = output<void>();

  readonly leaveOpen = signal(true);
  readonly attendanceOpen = signal(true);

  toggleGroup(group: 'leave' | 'attendance'): void {
    if (this.collapsed()) {
      this.toggleCollapse.emit();
      return;
    }
    if (group === 'leave') {
      this.leaveOpen.update((v) => !v);
    } else {
      this.attendanceOpen.update((v) => !v);
    }
  }

  onNavClick(): void {
    if (this.mobileOpen()) {
      this.closeMobile.emit();
    }
  }
}
