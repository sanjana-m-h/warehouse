import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormControl } from '@angular/forms';
import { Item, Warehouse } from '../models/inventory.models';
import { apiErrorMessage } from '../services/api-error';
import { InventoryApiService } from '../services/inventory-api.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ModalShellComponent } from '../shared/modal-shell.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { TableCardComponent } from '../shared/table-card.component';

type CatalogKind = 'items' | 'warehouses';

@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ConfirmDialogComponent, ModalShellComponent, StatusBadgeComponent, TableCardComponent],
  template: `
    <div class="page-heading">
      <div><div class="eyebrow">MASTER DATA</div><h1>{{ kind === 'items' ? 'Items' : 'Warehouses' }}</h1>
        <p>{{ kind === 'items' ? 'Manage item details, units and replenishment thresholds.' : 'Maintain warehouse locations and contact details.' }}</p></div>
      <button class="btn btn-primary" (click)="openCreate()">＋ &nbsp;Add {{ kind === 'items' ? 'item' : 'warehouse' }}</button>
    </div>
    @if (error) { <div class="error-banner">{{ error }}</div> }
    <app-table-card [title]="(kind === 'items' ? items.length : warehouses.length) + ' records'">
      <input table-tools class="search" [formControl]="search" placeholder="Search records…">
      @if (loading) { <div class="loading">Loading records…</div> }
      @if (!loading && kind === 'items') {
        <div class="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>Unit</th><th>Reorder level</th><th>Status</th><th></th></tr></thead>
          <tbody>@for (item of filteredItems; track item.itemId) {
            <tr><td><span class="record-code">{{ item.itemCode }}</span><br><span>{{ item.itemName }}</span></td><td>{{ item.category || '—' }}</td>
              <td>{{ item.unit }}</td><td>{{ item.reorderLevel | number:'1.0-3' }}</td><td><app-status-badge [label]="item.active ? 'Active' : 'Inactive'" [tone]="item.active ? 'active' : 'cancelled'"></app-status-badge></td>
              <td><div class="table-actions"><button class="icon-btn" (click)="viewItem(item)">View</button><button class="icon-btn" (click)="editItem(item)">Edit</button><button class="icon-btn delete" (click)="deleteItem(item)">Delete</button></div></td></tr>
          } @empty { <tr><td colspan="6" class="empty">No items found. Add an item to start tracking stock.</td></tr> }</tbody>
        </table></div>
      }
      @if (!loading && kind === 'warehouses') {
        <div class="table-wrap"><table><thead><tr><th>Warehouse</th><th>City</th><th>Contact person</th><th>Address</th><th>Status</th><th></th></tr></thead>
          <tbody>@for (warehouse of filteredWarehouses; track warehouse.warehouseId) {
            <tr><td><span class="record-code">{{ warehouse.warehouseCode }}</span><br><span>{{ warehouse.warehouseName }}</span></td><td>{{ warehouse.city || '—' }}</td>
              <td>{{ warehouse.contactPerson || '—' }}</td><td>{{ warehouse.address || '—' }}</td><td><app-status-badge [label]="warehouse.active ? 'Active' : 'Inactive'" [tone]="warehouse.active ? 'active' : 'cancelled'"></app-status-badge></td>
              <td><div class="table-actions"><button class="icon-btn" (click)="viewWarehouse(warehouse)">View</button><button class="icon-btn" (click)="editWarehouse(warehouse)">Edit</button><button class="icon-btn delete" (click)="deleteWarehouse(warehouse)">Delete</button></div></td></tr>
          } @empty { <tr><td colspan="6" class="empty">No warehouses found. Add a location to begin.</td></tr> }</tbody>
        </table></div>
      }
    </app-table-card>

    @if (detailKind) {
      <app-modal-shell [title]="detailKind === 'items' ? 'Item details' : 'Warehouse details'"
        subtitle="Current values loaded from the inventory API." (closed)="closeDetails()">
          @if (detailsError) { <div class="error-banner">{{ detailsError }}</div> }
          @if (detailsLoading) { <div class="loading">Loading details…</div> }
          @if (itemDetails) {
            <dl class="details-grid">
              <div><dt>Item code</dt><dd>{{ itemDetails.itemCode }}</dd></div>
              <div><dt>Item name</dt><dd>{{ itemDetails.itemName }}</dd></div>
              <div><dt>Category</dt><dd>{{ itemDetails.category || '—' }}</dd></div>
              <div><dt>Unit</dt><dd>{{ itemDetails.unit }}</dd></div>
              <div><dt>Reorder level</dt><dd>{{ itemDetails.reorderLevel | number:'1.0-3' }}</dd></div>
              <div><dt>Status</dt><dd>{{ itemDetails.active ? 'Active' : 'Inactive' }}</dd></div>
            </dl>
          }
          @if (warehouseDetails) {
            <dl class="details-grid">
              <div><dt>Warehouse code</dt><dd>{{ warehouseDetails.warehouseCode }}</dd></div>
              <div><dt>Warehouse name</dt><dd>{{ warehouseDetails.warehouseName }}</dd></div>
              <div><dt>City</dt><dd>{{ warehouseDetails.city || '—' }}</dd></div>
              <div><dt>Contact person</dt><dd>{{ warehouseDetails.contactPerson || '—' }}</dd></div>
              <div class="full"><dt>Address</dt><dd>{{ warehouseDetails.address || '—' }}</dd></div>
              <div><dt>Status</dt><dd>{{ warehouseDetails.active ? 'Active' : 'Inactive' }}</dd></div>
            </dl>
          }
          <div class="form-actions"><button class="btn btn-light" (click)="closeDetails()">Close</button></div>
      </app-modal-shell>
    }

    @if (modalOpen) {
      <app-modal-shell [title]="(editingId ? 'Edit ' : 'Add ') + (kind === 'items' ? 'item' : 'warehouse')"
        subtitle="Fields marked required must be completed." (closed)="closeModal()">
          @if (kind === 'items') {
            <form [formGroup]="itemForm" (ngSubmit)="saveItem()">
              @if (error) { <div class="error-banner">{{ error }}</div> }
              <div class="form-grid">
                <div class="field"><label>Item code *</label><input formControlName="itemCode" maxlength="40" placeholder="e.g. MAT-001">
                  @if (itemForm.controls.itemCode.touched && itemForm.controls.itemCode.invalid) { <small>Enter a code up to 40 characters.</small> }</div>
                <div class="field"><label>Item name *</label><input formControlName="itemName" maxlength="120" placeholder="Name">
                  @if (itemForm.controls.itemName.touched && itemForm.controls.itemName.invalid) { <small>Item name is required.</small> }</div>
                <div class="field"><label>Category</label><input formControlName="category" maxlength="80" placeholder="Materials">
                  @if (itemForm.controls.category.touched && itemForm.controls.category.invalid) { <small>Category must be 80 characters or fewer.</small> }</div>
                <div class="field"><label>Unit *</label><input formControlName="unit" maxlength="20" placeholder="pcs, kg, box">
                  @if (itemForm.controls.unit.touched && itemForm.controls.unit.invalid) { <small>Unit is required.</small> }</div>
                <div class="field"><label>Reorder level *</label><input formControlName="reorderLevel" type="number" min="0" step="0.001">
                  @if (itemForm.controls.reorderLevel.touched && itemForm.controls.reorderLevel.invalid) { <small>Enter zero or a positive quantity.</small> }</div>
                <div class="field"><label>Status</label><select formControlName="active"><option [ngValue]="true">Active</option><option [ngValue]="false">Inactive</option></select></div>
              </div>
              @if (itemForm.invalid && itemForm.touched) { <div class="error-banner">Complete required fields and use a non-negative reorder level.</div> }
              <div class="form-actions"><button type="button" class="btn btn-light" (click)="closeModal()">Cancel</button><button class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save item' }}</button></div>
            </form>
          } @else {
            <form [formGroup]="warehouseForm" (ngSubmit)="saveWarehouse()">
              @if (error) { <div class="error-banner">{{ error }}</div> }
              <div class="form-grid">
                <div class="field"><label>Warehouse code *</label><input formControlName="warehouseCode" maxlength="40" placeholder="e.g. WH-NORTH">
                  @if (warehouseForm.controls.warehouseCode.touched && warehouseForm.controls.warehouseCode.invalid) { <small>Warehouse code is required.</small> }</div>
                <div class="field"><label>Warehouse name *</label><input formControlName="warehouseName" maxlength="120" placeholder="Name">
                  @if (warehouseForm.controls.warehouseName.touched && warehouseForm.controls.warehouseName.invalid) { <small>Warehouse name is required.</small> }</div>
                <div class="field"><label>City</label><input formControlName="city" maxlength="80">
                  @if (warehouseForm.controls.city.touched && warehouseForm.controls.city.invalid) { <small>City must be 80 characters or fewer.</small> }</div>
                <div class="field"><label>Contact person</label><input formControlName="contactPerson" maxlength="100">
                  @if (warehouseForm.controls.contactPerson.touched && warehouseForm.controls.contactPerson.invalid) { <small>Contact person must be 100 characters or fewer.</small> }</div>
                <div class="field full"><label>Address</label><input formControlName="address" maxlength="200">
                  @if (warehouseForm.controls.address.touched && warehouseForm.controls.address.invalid) { <small>Address must be 200 characters or fewer.</small> }</div>
                <div class="field"><label>Status</label><select formControlName="active"><option [ngValue]="true">Active</option><option [ngValue]="false">Inactive</option></select></div>
              </div>
              @if (warehouseForm.invalid && warehouseForm.touched) { <div class="error-banner">Complete required fields before saving.</div> }
              <div class="form-actions"><button type="button" class="btn btn-light" (click)="closeModal()">Cancel</button><button class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save warehouse' }}</button></div>
            </form>
          }
      </app-modal-shell>
    }

    @if (confirmation) {
      <app-confirm-dialog [title]="confirmation.title" [message]="confirmation.message"
        (confirmed)="confirmDelete()" (cancelled)="confirmation = null"></app-confirm-dialog>
    }
  `
})
export class CatalogPage implements OnInit {
  private readonly api = inject(InventoryApiService);
  private readonly fb = inject(FormBuilder);
  readonly kind: CatalogKind;
  readonly search = new FormControl('', { nonNullable: true });
  items: Item[] = [];
  warehouses: Warehouse[] = [];
  loading = true;
  saving = false;
  modalOpen = false;
  confirmation: { title: string; message: string; action: () => void } | null = null;
  detailKind: CatalogKind | null = null;
  itemDetails: Item | null = null;
  warehouseDetails: Warehouse | null = null;
  detailsLoading = false;
  detailsError = '';
  editingId: number | null = null;
  error = '';
  itemForm = this.fb.nonNullable.group({
    itemCode: ['', [Validators.required, Validators.maxLength(40)]],
    itemName: ['', [Validators.required, Validators.maxLength(120)]],
    category: ['', Validators.maxLength(80)],
    unit: ['', [Validators.required, Validators.maxLength(20)]],
    reorderLevel: [0, [Validators.required, Validators.min(0)]],
    active: [true]
  });
  warehouseForm = this.fb.nonNullable.group({
    warehouseCode: ['', [Validators.required, Validators.maxLength(40)]],
    warehouseName: ['', [Validators.required, Validators.maxLength(120)]],
    address: ['', Validators.maxLength(200)],
    city: ['', Validators.maxLength(80)],
    contactPerson: ['', Validators.maxLength(100)],
    active: [true]
  });

  constructor(route: ActivatedRoute) {
    this.kind = route.snapshot.data['kind'] === 'warehouses' ? 'warehouses' : 'items';
  }

  get filteredItems() {
    const term = this.search.value.trim().toLowerCase();
    return this.items.filter(item => `${item.itemCode} ${item.itemName} ${item.category ?? ''}`.toLowerCase().includes(term));
  }
  get filteredWarehouses() {
    const term = this.search.value.trim().toLowerCase();
    return this.warehouses.filter(warehouse => `${warehouse.warehouseCode} ${warehouse.warehouseName} ${warehouse.city ?? ''}`.toLowerCase().includes(term));
  }

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.error = '';
    if (this.kind === 'items') {
      this.api.items().subscribe({
        next: records => { this.items = records; this.loading = false; },
        error: (error: unknown) => { this.error = apiErrorMessage(error); this.loading = false; }
      });
    } else {
      this.api.warehouses().subscribe({
        next: records => { this.warehouses = records; this.loading = false; },
        error: (error: unknown) => { this.error = apiErrorMessage(error); this.loading = false; }
      });
    }
  }

  openCreate() {
    this.error = '';
    this.editingId = null;
    this.itemForm.reset({ itemCode: '', itemName: '', category: '', unit: '', reorderLevel: 0, active: true });
    this.warehouseForm.reset({ warehouseCode: '', warehouseName: '', address: '', city: '', contactPerson: '', active: true });
    this.modalOpen = true;
  }
  viewItem(item: Item) {
    this.detailKind = 'items';
    this.itemDetails = null;
    this.warehouseDetails = null;
    this.detailsLoading = true;
    this.detailsError = '';
    this.api.item(item.itemId).subscribe({
      next: record => { this.itemDetails = record; this.detailsLoading = false; },
      error: error => { this.detailsError = apiErrorMessage(error); this.detailsLoading = false; }
    });
  }
  viewWarehouse(warehouse: Warehouse) {
    this.detailKind = 'warehouses';
    this.itemDetails = null;
    this.warehouseDetails = null;
    this.detailsLoading = true;
    this.detailsError = '';
    this.api.warehouse(warehouse.warehouseId).subscribe({
      next: record => { this.warehouseDetails = record; this.detailsLoading = false; },
      error: error => { this.detailsError = apiErrorMessage(error); this.detailsLoading = false; }
    });
  }
  closeDetails() {
    this.detailKind = null;
    this.itemDetails = null;
    this.warehouseDetails = null;
  }
  editItem(item: Item) { this.error = ''; this.editingId = item.itemId; this.itemForm.reset({ ...item, category: item.category ?? '' }); this.modalOpen = true; }
  editWarehouse(warehouse: Warehouse) { this.error = ''; this.editingId = warehouse.warehouseId; this.warehouseForm.reset({ ...warehouse, address: warehouse.address ?? '', city: warehouse.city ?? '', contactPerson: warehouse.contactPerson ?? '' }); this.modalOpen = true; }
  closeModal() { if (!this.saving) this.modalOpen = false; }

  saveItem() {
    if (this.itemForm.invalid) { this.itemForm.markAllAsTouched(); return; }
    this.saving = true;
    const value = this.itemForm.getRawValue();
    const request = this.editingId === null
      ? this.api.createItem({ ...value, category: value.category || null })
      : this.api.updateItem(this.editingId, { ...value, category: value.category || null });
    request.subscribe({
      next: () => { this.saving = false; this.modalOpen = false; this.load(); },
      error: error => { this.saving = false; this.error = apiErrorMessage(error); }
    });
  }

  saveWarehouse() {
    if (this.warehouseForm.invalid) { this.warehouseForm.markAllAsTouched(); return; }
    this.saving = true;
    const value = this.warehouseForm.getRawValue();
    const request = this.editingId === null
      ? this.api.createWarehouse({ ...value, address: value.address || null, city: value.city || null, contactPerson: value.contactPerson || null })
      : this.api.updateWarehouse(this.editingId, { ...value, address: value.address || null, city: value.city || null, contactPerson: value.contactPerson || null });
    request.subscribe({
      next: () => { this.saving = false; this.modalOpen = false; this.load(); },
      error: error => { this.saving = false; this.error = apiErrorMessage(error); }
    });
  }

  deleteItem(item: Item) {
    this.confirmation = {
      title: 'Delete item?',
      message: `Delete ${item.itemName}? Records referenced by movements cannot be deleted.`,
      action: () => this.api.deleteItem(item.itemId).subscribe({
        next: () => this.load(),
        error: error => this.error = apiErrorMessage(error)
      })
    };
  }
  deleteWarehouse(warehouse: Warehouse) {
    this.confirmation = {
      title: 'Delete warehouse?',
      message: `Delete ${warehouse.warehouseName}? Warehouses referenced by movements cannot be deleted.`,
      action: () => this.api.deleteWarehouse(warehouse.warehouseId).subscribe({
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
}
