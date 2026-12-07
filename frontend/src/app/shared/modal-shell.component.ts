import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal-shell',
  standalone: true,
  template: `
    <div class="modal-backdrop" (click)="closed.emit()">
      <section class="modal" role="dialog" aria-modal="true" [attr.aria-label]="title" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div><h2>{{ title }}</h2><p>{{ subtitle }}</p></div>
          <button type="button" class="icon-btn" aria-label="Close dialog" (click)="closed.emit()">✕</button>
        </div>
        <ng-content />
      </section>
    </div>
  `
})
export class ModalShellComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Output() closed = new EventEmitter<void>();
}
