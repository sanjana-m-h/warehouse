import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    <div class="modal-backdrop" (click)="cancelled.emit()">
      <section class="modal" role="alertdialog" aria-modal="true" [attr.aria-label]="title" (click)="$event.stopPropagation()">
        <div class="modal-header"><div><h2>{{ title }}</h2><p>{{ message }}</p></div></div>
        <div class="form-actions">
          <button type="button" class="btn btn-light" (click)="cancelled.emit()">Cancel</button>
          <button type="button" class="btn btn-danger" (click)="confirmed.emit()">{{ confirmLabel }}</button>
        </div>
      </section>
    </div>
  `
})
export class ConfirmDialogComponent {
  @Input() title = 'Confirm action';
  @Input() message = '';
  @Input() confirmLabel = 'Confirm';
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
