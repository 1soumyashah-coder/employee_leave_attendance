import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  readonly status = input.required<string | boolean>();

  private readonly normalized = computed(() => {
    const val = this.status();
    if (typeof val === 'boolean') {
      return val ? 'ACTIVE' : 'INACTIVE';
    }
    return String(val).trim().toUpperCase().replace(/[\s-]+/g, '_');
  });

  readonly label = computed(() => {
    switch (this.normalized()) {
      case 'ACTIVE':
        return 'Active';
      case 'INACTIVE':
        return 'Inactive';
      case 'PENDING':
        return 'Pending';
      case 'APPROVED':
        return 'Approved';
      case 'REJECTED':
        return 'Rejected';
      case 'CANCELLED':
        return 'Cancelled';
      case 'PRESENT':
        return 'Present';
      case 'ABSENT':
        return 'Absent';
      case 'HALF_DAY':
        return 'Half Day';
      case 'ON_LEAVE':
        return 'On Leave';
      default:
        return String(this.status());
    }
  });

  readonly badgeClass = computed(() => {
    switch (this.normalized()) {
      case 'ACTIVE':
      case 'APPROVED':
      case 'PRESENT':
        return 'badge-success';
      case 'PENDING':
      case 'HALF_DAY':
        return 'badge-warning';
      case 'REJECTED':
      case 'ABSENT':
        return 'badge-danger';
      case 'ON_LEAVE':
        return 'badge-info';
      case 'INACTIVE':
      case 'CANCELLED':
      default:
        return 'badge-neutral';
    }
  });
}
