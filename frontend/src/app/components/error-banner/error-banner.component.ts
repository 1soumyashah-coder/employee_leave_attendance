import { Component, input, output } from '@angular/core';
import { ApiErrorDetail } from '../../models/dashboard.model';

@Component({
  selector: 'app-error-banner',
  standalone: true,
  templateUrl: './error-banner.component.html',
})
export class ErrorBannerComponent {
  readonly error = input<ApiErrorDetail | null>(null);
  readonly showRetry = input(true);
  readonly retry = output<void>();
}
