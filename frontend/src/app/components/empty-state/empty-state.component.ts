import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
})
export class EmptyStateComponent {
  readonly icon = input('bi-inbox');
  readonly title = input('No records found');
  readonly description = input('There are no records matching your current criteria.');
  readonly actionLabel = input('');
  readonly actionIcon = input('');
  readonly action = output<void>();
}
