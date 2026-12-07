import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AbstractControl, FormBuilder, FormControl, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { forkJoin, Observable } from 'rxjs';
import { Issue, Item, Receipt, Transfer, Warehouse } from '../models/inventory.models';
import { apiErrorMessage } from '../services/api-error';
import { InventoryApiService } from '../services/inventory-api.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ModalShellComponent } from '../shared/modal-shell.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { TableCardComponent } from '../shared/table-card.component';

type MovementKind = 'receipts' | 'issues' | 'transfers';

const differentWarehouses: ValidatorFn = (control: AbstractControl) => {
  const source = control.get('fromWarehouseId')?.value;
  const destination = control.get('toWarehouseId')?.value;
  return typeof source === 'number' && source > 0 && source === destination
    ? { sameWarehouse: true }
    : null;
};

@Component({
  selector: 'app-movement-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ConfirmDialogComponent, ModalShellComponent, StatusBadgeComponent, TableCardComponent],
  template: `
    <div class="page-heading">
      <div><div class="eyebrow">STOCK MOVEMENTS</div><h1>{{ title }}</h1><p>{{ subtitle }}</p></div>
      <button class="btn btn-primary" (click)="openCreate()">＋ &nbsp;{{ createLabel }}</button>
    </div>
    @if (error) { <div class="error-banner">{{ error }}</div> }
    <app-table-card [title]="records.length + ' records'">
      <input table-tools class="search" [formControl]="search" placeholder="Search movement records…">
      @if (loading) { <div class="loading">Loading movements…</div> }
      @if (!loading && kind === 'receipts') {
        <div class="table-wrap"><table><thead><tr><th>Receipt</th><th>Date</th><th>Item</th><th>Warehouse</th><th>Reference</th><th>Quantity</th><th></th></tr></thead>
          <tbody>@for (receipt of filteredReceipts; track receipt.receiptId) {
            <tr><td class="record-code">{{ receipt.receiptNumber }}</td><td>{{ receipt.receiptDate | date:'mediumDate' }}</td>
              <td>{{ receipt.item.itemName }}<br><small class="muted">{{ receipt.item.itemCode }}</small></td><td>{{ receipt.warehouse.warehouseName }}</td>
              <td>{{ receipt.referenceNumber || '—' }}</td><td>{{ receipt.quantity | number:'1.0-3' }} {{ receipt.item.unit }}</td>
              <td><div class="table-actions"><button class="icon-btn" (click)="viewReceipt(receipt)">View</button><button class="icon-btn" (click)="editReceipt(receipt)">Edit</button><button class="icon-btn delete" (click)="deleteRecord(receipt.receiptId, receipt.receiptNumber)">Delete</button></div></td></tr>
          } @empty { <tr><td colspan="7" class="empty">No receipts found.</td></tr> }</tbody>
        </table></div>
      }
      @if (!loading && kind === 'issues') {
        <div class="table-wrap"><table><thead><tr><th>Issue</th><th>Date</th><th>Item</th><th>Warehouse</th><th>Issued to</th><th>Quantity</th><th></th></tr></thead>
          <tbody>@for (issue of filteredIssues; track issue.issueId) {
            <tr><td class="record-code">{{ issue.issueNumber }}</td><td>{{ issue.issueDate | date:'mediumDate' }}</td>
              <td>{{ issue.item.itemName }}<br><small class="muted">{{ issue.item.itemCode }}</small></td><td>{{ issue.warehouse.warehouseName }}</td>
              <td>{{ issue.issuedTo }}<br><small class="muted">{{ issue.purpose }}</small></td><td>{{ issue.quantity | number:'1.0-3' }} {{ issue.item.unit }}</td>
              <td><div class="table-actions"><button class="icon-btn" (click)="viewIssue(issue)">View</button><button class="icon-btn" (click)="editIssue(issue)">Edit</button><button class="icon-btn delete" (click)="deleteRecord(issue.issueId, issue.issueNumber)">Delete</button></div></td></tr>
          } @empty { <tr><td colspan="7" class="empty">No issues found.</td></tr> }</tbody>
        </table></div>
      }
      @if (!loading && kind === 'transfers') {
        <div class="table-wrap"><table><thead><tr><th>Transfer</th><th>Date</th><th>Item</th><th>Route</th><th>Quantity</th><th>Status</th><th></th></tr></thead>
          <tbody>@for (transfer of filteredTransfers; track transfer.transferId) {
            <tr><td class="record-code">{{ transfer.transferNumber }}</td><td>{{ transfer.transferDate | date:'mediumDate' }}</td>
              <td>{{ transfer.item.itemName }}<br><small class="muted">{{ transfer.item.itemCode }}</small></td>
              <td>{{ transfer.fromWarehouse.warehouseName }}<br><small class="muted">to {{ transfer.toWarehouse.warehouseName }}</small></td>
              <td>{{ transfer.quantity | number:'1.0-3' }} {{ transfer.item.unit }}</td><td><app-status-badge [label]="transfer.status" [tone]="transfer.status === 'PENDING' ? 'pending' : transfer.status === 'CANCELLED' ? 'cancelled' : 'active'"></app-status-badge></td>
              <td><div class="table-actions"><button class="icon-btn" (click)="viewTransfer(transfer)">View</button><button class="icon-btn" (click)="editTransfer(transfer)">Edit</button><button class="icon-btn delete" (click)="deleteRecord(transfer.transferId, transfer.transferNumber)">Delete</button></div></td></tr>
          } @empty { <tr><td colspan="7" class="empty">No transfers found.</td></tr> }</tbody>
        </table></div>
      }
    </app-table-card>

    @if (detailKind) {
      <app-modal-shell [title]="detailKind === 'receipts' ? 'Receipt details' : detailKind === 'issues' ? 'Issue details' : 'Transfer details'"
        subtitle="Current values loaded from the inventory API." (closed)="closeDetails()">
          @if (detailsError) { <div class="error-banner">{{ detailsError }}</div> }
          @if (detailsLoading) { <div class="loading">Loading details…</div> }
          @if (detailReceipt) {
            <dl class="details-grid">
              <div><dt>Receipt number</dt><dd>{{ detailReceipt.receiptNumber }}</dd></div>
              <div><dt>Date</dt><dd>{{ detailReceipt.receiptDate | date:'mediumDate' }}</dd></div>
              <div><dt>Item</dt><dd>{{ detailReceipt.item.itemCode }} · {{ detailReceipt.item.itemName }}</dd></div>
              <div><dt>Warehouse</dt><dd>{{ detailReceipt.warehouse.warehouseName }}</dd></div>
              <div><dt>Quantity</dt><dd>{{ detailReceipt.quantity | number:'1.0-3' }} {{ detailReceipt.item.unit }}</dd></div>
              <div><dt>Reference</dt><dd>{{ detailReceipt.referenceNumber || '—' }}</dd></div>
              <div class="full"><dt>Remarks</dt><dd>{{ detailReceipt.remarks || '—' }}</dd></div>
            </dl>
          }
          @if (detailIssue) {
            <dl class="details-grid">
              <div><dt>Issue number</dt><dd>{{ detailIssue.issueNumber }}</dd></div>
              <div><dt>Date</dt><dd>{{ detailIssue.issueDate | date:'mediumDate' }}</dd></div>
              <div><dt>Item</dt><dd>{{ detailIssue.item.itemCode }} · {{ detailIssue.item.itemName }}</dd></div>
              <div><dt>Warehouse</dt><dd>{{ detailIssue.warehouse.warehouseName }}</dd></div>
              <div><dt>Quantity</dt><dd>{{ detailIssue.quantity | number:'1.0-3' }} {{ detailIssue.item.unit }}</dd></div>
              <div><dt>Issued to</dt><dd>{{ detailIssue.issuedTo }}</dd></div>
              <div class="full"><dt>Purpose</dt><dd>{{ detailIssue.purpose }}</dd></div>
            </dl>
          }
          @if (detailTransfer) {
            <dl class="details-grid">
              <div><dt>Transfer number</dt><dd>{{ detailTransfer.transferNumber }}</dd></div>
              <div><dt>Date</dt><dd>{{ detailTransfer.transferDate | date:'mediumDate' }}</dd></div>
              <div><dt>Item</dt><dd>{{ detailTransfer.item.itemCode }} · {{ detailTransfer.item.itemName }}</dd></div>
              <div><dt>Quantity</dt><dd>{{ detailTransfer.quantity | number:'1.0-3' }} {{ detailTransfer.item.unit }}</dd></div>
              <div><dt>From</dt><dd>{{ detailTransfer.fromWarehouse.warehouseName }}</dd></div>
              <div><dt>To</dt><dd>{{ detailTransfer.toWarehouse.warehouseName }}</dd></div>
              <div><dt>Status</dt><dd>{{ detailTransfer.status }}</dd></div>
            </dl>
          }
          <div class="form-actions"><button class="btn btn-light" (click)="closeDetails()">Close</button></div>
      </app-modal-shell>
    }

    @if (modalOpen) {
      <app-modal-shell [title]="(editingId ? 'Edit ' : 'New ') + (kind === 'receipts' ? 'receipt' : kind === 'issues' ? 'issue' : 'transfer')"
        subtitle="Stock balances update automatically after saving." (closed)="closeModal()">
        @if (error) { <div class="error-banner">{{ error }}</div> }
        @if (kind === 'receipts') {
          <form [formGroup]="receiptForm" (ngSubmit)="saveReceipt()"><div class="form-grid">
            <div class="field"><label>Receipt number *</label><input formControlName="receiptNumber" maxlength="50" placeholder="GRN-0001">
              @if (receiptForm.controls.receiptNumber.touched && receiptForm.controls.receiptNumber.invalid) { <small>Receipt number is required.</small> }</div>
            <div class="field"><label>Date *</label><input type="date" formControlName="receiptDate">
              @if (receiptForm.controls.receiptDate.touched && receiptForm.controls.receiptDate.invalid) { <small>Receipt date is required.</small> }</div>
            <div class="field"><label>Item *</label><select formControlName="itemId"><option [ngValue]="0" disabled>Select item</option>@for (item of items; track item.itemId) { <option [ngValue]="item.itemId">{{ item.itemCode }} · {{ item.itemName }}{{ item.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (receiptForm.controls.itemId.touched && receiptForm.controls.itemId.invalid) { <small>Select an item.</small> }</div>
            <div class="field"><label>Warehouse *</label><select formControlName="warehouseId"><option [ngValue]="0" disabled>Select warehouse</option>@for (warehouse of warehouses; track warehouse.warehouseId) { <option [ngValue]="warehouse.warehouseId">{{ warehouse.warehouseName }}{{ warehouse.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (receiptForm.controls.warehouseId.touched && receiptForm.controls.warehouseId.invalid) { <small>Select a warehouse.</small> }</div>
            <div class="field"><label>Quantity *</label><input type="number" min="0.001" step="0.001" formControlName="quantity">
              @if (receiptForm.controls.quantity.touched && receiptForm.controls.quantity.invalid) { <small>Enter a quantity greater than zero.</small> }</div>
            <div class="field"><label>Reference number</label><input formControlName="referenceNumber" maxlength="80" placeholder="Supplier invoice">
              @if (receiptForm.controls.referenceNumber.touched && receiptForm.controls.referenceNumber.invalid) { <small>Reference must be 80 characters or fewer.</small> }</div>
            <div class="field full"><label>Remarks</label><textarea formControlName="remarks" maxlength="500"></textarea>
              @if (receiptForm.controls.remarks.touched && receiptForm.controls.remarks.invalid) { <small>Remarks must be 500 characters or fewer.</small> }</div>
          </div>
          @if (receiptForm.invalid && receiptForm.touched) { <div class="error-banner">Complete required fields and enter a quantity greater than zero.</div> }
          <div class="form-actions"><button type="button" class="btn btn-light" (click)="closeModal()">Cancel</button><button class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save receipt' }}</button></div></form>
        }
        @if (kind === 'issues') {
          <form [formGroup]="issueForm" (ngSubmit)="saveIssue()"><div class="form-grid">
            <div class="field"><label>Issue number *</label><input formControlName="issueNumber" maxlength="50" placeholder="ISS-0001">
              @if (issueForm.controls.issueNumber.touched && issueForm.controls.issueNumber.invalid) { <small>Issue number is required.</small> }</div>
            <div class="field"><label>Date *</label><input type="date" formControlName="issueDate">
              @if (issueForm.controls.issueDate.touched && issueForm.controls.issueDate.invalid) { <small>Issue date is required.</small> }</div>
            <div class="field"><label>Item *</label><select formControlName="itemId"><option [ngValue]="0" disabled>Select item</option>@for (item of items; track item.itemId) { <option [ngValue]="item.itemId">{{ item.itemCode }} · {{ item.itemName }}{{ item.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (issueForm.controls.itemId.touched && issueForm.controls.itemId.invalid) { <small>Select an item.</small> }</div>
            <div class="field"><label>Warehouse *</label><select formControlName="warehouseId"><option [ngValue]="0" disabled>Select warehouse</option>@for (warehouse of warehouses; track warehouse.warehouseId) { <option [ngValue]="warehouse.warehouseId">{{ warehouse.warehouseName }}{{ warehouse.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (issueForm.controls.warehouseId.touched && issueForm.controls.warehouseId.invalid) { <small>Select a warehouse.</small> }</div>
            <div class="field"><label>Quantity *</label><input type="number" min="0.001" step="0.001" formControlName="quantity">
              @if (issueForm.controls.quantity.touched && issueForm.controls.quantity.invalid) { <small>Enter a quantity greater than zero.</small> }</div>
            <div class="field"><label>Issued to *</label><input formControlName="issuedTo" maxlength="100" placeholder="Department / person">
              @if (issueForm.controls.issuedTo.touched && issueForm.controls.issuedTo.invalid) { <small>Recipient is required.</small> }</div>
            <div class="field full"><label>Purpose *</label><input formControlName="purpose" maxlength="160" placeholder="Reason for issue">
              @if (issueForm.controls.purpose.touched && issueForm.controls.purpose.invalid) { <small>Purpose is required.</small> }</div>
          </div>
          @if (issueForm.invalid && issueForm.touched) { <div class="error-banner">Complete required fields and enter a quantity greater than zero.</div> }
          <div class="form-actions"><button type="button" class="btn btn-light" (click)="closeModal()">Cancel</button><button class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save issue' }}</button></div></form>
        }
        @if (kind === 'transfers') {
          <form [formGroup]="transferForm" (ngSubmit)="saveTransfer()"><div class="form-grid">
            <div class="field"><label>Transfer number *</label><input formControlName="transferNumber" maxlength="50" placeholder="TRF-0001">
              @if (transferForm.controls.transferNumber.touched && transferForm.controls.transferNumber.invalid) { <small>Transfer number is required.</small> }</div>
            <div class="field"><label>Date *</label><input type="date" formControlName="transferDate">
              @if (transferForm.controls.transferDate.touched && transferForm.controls.transferDate.invalid) { <small>Transfer date is required.</small> }</div>
            <div class="field"><label>Item *</label><select formControlName="itemId"><option [ngValue]="0" disabled>Select item</option>@for (item of items; track item.itemId) { <option [ngValue]="item.itemId">{{ item.itemCode }} · {{ item.itemName }}{{ item.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (transferForm.controls.itemId.touched && transferForm.controls.itemId.invalid) { <small>Select an item.</small> }</div>
            <div class="field"><label>Quantity *</label><input type="number" min="0.001" step="0.001" formControlName="quantity">
              @if (transferForm.controls.quantity.touched && transferForm.controls.quantity.invalid) { <small>Enter a quantity greater than zero.</small> }</div>
            <div class="field"><label>From warehouse *</label><select formControlName="fromWarehouseId"><option [ngValue]="0" disabled>Select source</option>@for (warehouse of warehouses; track warehouse.warehouseId) { <option [ngValue]="warehouse.warehouseId">{{ warehouse.warehouseName }}{{ warehouse.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (transferForm.controls.fromWarehouseId.touched && transferForm.controls.fromWarehouseId.invalid) { <small>Select a source warehouse.</small> }</div>
            <div class="field"><label>To warehouse *</label><select formControlName="toWarehouseId"><option [ngValue]="0" disabled>Select destination</option>@for (warehouse of warehouses; track warehouse.warehouseId) { <option [ngValue]="warehouse.warehouseId">{{ warehouse.warehouseName }}{{ warehouse.active ? '' : ' (Inactive)' }}</option> }</select>
              @if (transferForm.controls.toWarehouseId.touched && transferForm.controls.toWarehouseId.invalid) { <small>Select a destination warehouse.</small> }
              @if (transferForm.hasError('sameWarehouse') && transferForm.touched) { <small>Choose a different source and destination warehouse.</small> }</div>
            <div class="field"><label>Status *</label><select formControlName="status"><option value="PENDING">Pending</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select>
              @if (transferForm.controls.status.touched && transferForm.controls.status.invalid) { <small>Select a status.</small> }</div>
          </div>
          @if (transferForm.invalid && transferForm.touched) { <div class="error-banner">Complete required fields and enter a quantity greater than zero.</div> }
          <div class="form-actions"><button type="button" class="btn btn-light" (click)="closeModal()">Cancel</button><button class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save transfer' }}</button></div></form>
        }
      </app-modal-shell>
    }

    @if (confirmation) {
      <app-confirm-dialog [title]="confirmation.title" [message]="confirmation.message"
        (confirmed)="confirmDelete()" (cancelled)="confirmation = null"></app-confirm-dialog>
    }
  `
})
export class MovementPage implements OnInit {
  private readonly api = inject(InventoryApiService);
  private readonly fb = inject(FormBuilder);
  readonly kind: MovementKind;
  readonly search = new FormControl('', { nonNullable: true });
  items: Item[] = [];
  warehouses: Warehouse[] = [];
  receipts: Receipt[] = [];
  issues: Issue[] = [];
  transfers: Transfer[] = [];
  loading = true;
  saving = false;
  modalOpen = false;
  confirmation: { title: string; message: string; action: () => void } | null = null;
  detailKind: MovementKind | null = null;
  detailReceipt: Receipt | null = null;
  detailIssue: Issue | null = null;
  detailTransfer: Transfer | null = null;
  detailsLoading = false;
  detailsError = '';
  editingId: number | null = null;
  error = '';

  readonly receiptForm = this.fb.nonNullable.group({
    receiptNumber: ['', [Validators.required, Validators.maxLength(50)]],
    itemId: [0, [Validators.required, Validators.min(1)]], warehouseId: [0, [Validators.required, Validators.min(1)]],
    receiptDate: [this.today(), Validators.required], quantity: [0, [Validators.required, Validators.min(0.001)]],
    referenceNumber: ['', Validators.maxLength(80)], remarks: ['', Validators.maxLength(500)]
  });
  readonly issueForm = this.fb.nonNullable.group({
    issueNumber: ['', [Validators.required, Validators.maxLength(50)]],
    itemId: [0, [Validators.required, Validators.min(1)]], warehouseId: [0, [Validators.required, Validators.min(1)]],
    issueDate: [this.today(), Validators.required], quantity: [0, [Validators.required, Validators.min(0.001)]],
    issuedTo: ['', [Validators.required, Validators.maxLength(100)]],
    purpose: ['', [Validators.required, Validators.maxLength(160)]]
  });
  readonly transferForm = this.fb.nonNullable.group({
    transferNumber: ['', [Validators.required, Validators.maxLength(50)]],
    itemId: [0, [Validators.required, Validators.min(1)]], fromWarehouseId: [0, [Validators.required, Validators.min(1)]],
    toWarehouseId: [0, [Validators.required, Validators.min(1)]], transferDate: [this.today(), Validators.required],
    quantity: [0, [Validators.required, Validators.min(0.001)]], status: ['PENDING' as Transfer['status'], Validators.required]
  }, { validators: differentWarehouses });

  constructor(route: ActivatedRoute) {
    const kind = route.snapshot.data['kind'];
    this.kind = kind === 'issues' || kind === 'transfers' ? kind : 'receipts';
  }

  get title() { return this.kind === 'receipts' ? 'Goods receipts' : this.kind === 'issues' ? 'Stock issues' : 'Stock transfers'; }
  get subtitle() {
    return this.kind === 'receipts' ? 'Record incoming goods and review receipt history.'
      : this.kind === 'issues' ? 'Issue available stock to a department or reference.'
      : 'Move stock between warehouses and track transfer completion.';
  }
  get createLabel() { return this.kind === 'receipts' ? 'New receipt' : this.kind === 'issues' ? 'New issue' : 'New transfer'; }
  get records() { return this.kind === 'receipts' ? this.receipts : this.kind === 'issues' ? this.issues : this.transfers; }
  get filteredReceipts() { const term = this.search.value.toLowerCase(); return this.receipts.filter(r => `${r.receiptNumber} ${r.item.itemName} ${r.warehouse.warehouseName} ${r.referenceNumber ?? ''}`.toLowerCase().includes(term)); }
  get filteredIssues() { const term = this.search.value.toLowerCase(); return this.issues.filter(r => `${r.issueNumber} ${r.item.itemName} ${r.warehouse.warehouseName} ${r.issuedTo}`.toLowerCase().includes(term)); }
  get filteredTransfers() { const term = this.search.value.toLowerCase(); return this.transfers.filter(r => `${r.transferNumber} ${r.item.itemName} ${r.fromWarehouse.warehouseName} ${r.toWarehouse.warehouseName} ${r.status}`.toLowerCase().includes(term)); }

  ngOnInit() { this.load(); }
  load() {
    this.loading = true;
    this.error = '';
    forkJoin({
      items: this.api.items(), warehouses: this.api.warehouses(), receipts: this.api.receipts(),
      issues: this.api.issues(), transfers: this.api.transfers()
    }).subscribe({
      next: data => { Object.assign(this, data); this.loading = false; },
      error: error => { this.error = apiErrorMessage(error); this.loading = false; }
    });
  }
  openCreate() {
    this.error = ''; this.editingId = null;
    this.receiptForm.reset({ receiptNumber: '', itemId: 0, warehouseId: 0, receiptDate: this.today(), quantity: 0, referenceNumber: '', remarks: '' });
    this.issueForm.reset({ issueNumber: '', itemId: 0, warehouseId: 0, issueDate: this.today(), quantity: 0, issuedTo: '', purpose: '' });
    this.transferForm.reset({ transferNumber: '', itemId: 0, fromWarehouseId: 0, toWarehouseId: 0, transferDate: this.today(), quantity: 0, status: 'PENDING' });
    this.modalOpen = true;
  }
  viewReceipt(record: Receipt) {
    this.startDetails('receipts');
    this.api.receipt(record.receiptId).subscribe({
      next: value => { this.detailReceipt = value; this.detailsLoading = false; },
      error: error => { this.detailsError = apiErrorMessage(error); this.detailsLoading = false; }
    });
  }
  viewIssue(record: Issue) {
    this.startDetails('issues');
    this.api.issue(record.issueId).subscribe({
      next: value => { this.detailIssue = value; this.detailsLoading = false; },
      error: error => { this.detailsError = apiErrorMessage(error); this.detailsLoading = false; }
    });
  }
  viewTransfer(record: Transfer) {
    this.startDetails('transfers');
    this.api.transfer(record.transferId).subscribe({
      next: value => { this.detailTransfer = value; this.detailsLoading = false; },
      error: error => { this.detailsError = apiErrorMessage(error); this.detailsLoading = false; }
    });
  }
  private startDetails(kind: MovementKind) {
    this.detailKind = kind;
    this.detailReceipt = null;
    this.detailIssue = null;
    this.detailTransfer = null;
    this.detailsLoading = true;
    this.detailsError = '';
  }
  closeDetails() {
    this.detailKind = null;
    this.detailReceipt = null;
    this.detailIssue = null;
    this.detailTransfer = null;
  }
  editReceipt(record: Receipt) {
    this.editingId = record.receiptId; this.error = '';
    this.receiptForm.reset({ receiptNumber: record.receiptNumber, itemId: record.item.itemId, warehouseId: record.warehouse.warehouseId,
      receiptDate: record.receiptDate, quantity: record.quantity, referenceNumber: record.referenceNumber ?? '', remarks: record.remarks ?? '' });
    this.modalOpen = true;
  }
  editIssue(record: Issue) {
    this.editingId = record.issueId; this.error = '';
    this.issueForm.reset({ issueNumber: record.issueNumber, itemId: record.item.itemId, warehouseId: record.warehouse.warehouseId,
      issueDate: record.issueDate, quantity: record.quantity, issuedTo: record.issuedTo, purpose: record.purpose });
    this.modalOpen = true;
  }
  editTransfer(record: Transfer) {
    this.editingId = record.transferId; this.error = '';
    this.transferForm.reset({ transferNumber: record.transferNumber, itemId: record.item.itemId,
      fromWarehouseId: record.fromWarehouse.warehouseId, toWarehouseId: record.toWarehouse.warehouseId,
      transferDate: record.transferDate, quantity: record.quantity, status: record.status });
    this.modalOpen = true;
  }
  closeModal() { if (!this.saving) this.modalOpen = false; }

  saveReceipt() {
    if (this.receiptForm.invalid) { this.receiptForm.markAllAsTouched(); return; }
    const value = this.receiptForm.getRawValue();
    const body = { ...value, quantity: Number(value.quantity) };
    const request = this.editingId === null ? this.api.createReceipt(body) : this.api.updateReceipt(this.editingId, body);
    this.persist(request);
  }
  saveIssue() {
    if (this.issueForm.invalid) { this.issueForm.markAllAsTouched(); return; }
    const value = this.issueForm.getRawValue();
    const body = { ...value, quantity: Number(value.quantity) };
    const request = this.editingId === null ? this.api.createIssue(body) : this.api.updateIssue(this.editingId, body);
    this.persist(request);
  }
  saveTransfer() {
    if (this.transferForm.invalid) { this.transferForm.markAllAsTouched(); return; }
    const value = this.transferForm.getRawValue();
    const body = { ...value, quantity: Number(value.quantity) };
    const request = this.editingId === null ? this.api.createTransfer(body) : this.api.updateTransfer(this.editingId, body);
    this.persist(request);
  }
  deleteRecord(id: number, number: string) {
    const request = this.kind === 'receipts' ? this.api.deleteReceipt(id)
      : this.kind === 'issues' ? this.api.deleteIssue(id) : this.api.deleteTransfer(id);
    this.confirmation = {
      title: 'Delete stock movement?',
      message: `Delete ${number}? The stock effect will be reversed if valid.`,
      action: () => request.subscribe({
        next: () => this.load(),
        error: error => this.error = apiErrorMessage(error)
      })
    };
  }
  confirmDelete() {
    const action = this.confirmation?.action;
    this.confirmation = null;
    action?.();
  }
  private persist(request: Observable<unknown>) {
    this.saving = true;
    request.subscribe({
      next: () => { this.saving = false; this.modalOpen = false; this.load(); },
      error: (error: unknown) => { this.saving = false; this.error = apiErrorMessage(error); }
    });
  }
  private today() { return new Date().toISOString().slice(0, 10); }
}
