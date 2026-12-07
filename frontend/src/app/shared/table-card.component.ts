import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-table-card',
  standalone: true,
  template: `
    <section class="card">
      <div class="toolbar">
        <div class="card-title">{{ title }}</div>
        <ng-content select="[table-tools]" />
      </div>
      <ng-content />
    </section>
  `
})
export class TableCardComponent {
  @Input() title = '';
}
