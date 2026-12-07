import { Component, Input } from '@angular/core';

export type StatusTone = 'active' | 'pending' | 'cancelled' | 'low';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="status" [class.pending]="tone === 'pending'" [class.cancelled]="tone === 'cancelled'"
      [class.low]="tone === 'low'">{{ label }}</span>
  `
})
export class StatusBadgeComponent {
  @Input() label = '';
  @Input() tone: StatusTone = 'active';
}
