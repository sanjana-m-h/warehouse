import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { InventoryApiService } from '../services/inventory-api.service';
import { Balance, Warehouse } from '../models/inventory.models';
import { apiErrorMessage } from '../services/api-error';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { TableCardComponent } from '../shared/table-card.component';

@Component({
  selector: 'app-stock-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadgeComponent, TableCardComponent],
  template: `
    <div class="page-heading"><div><div class="eyebrow">INVENTORY VISIBILITY</div><h1>Stock on hand</h1>
      <p>Current calculated balance by item and warehouse.</p></div>
      <select class="filter-select" [formControl]="warehouseFilter"><option [ngValue]="null">All warehouses</option>
        @for (warehouse of warehouses; track warehouse.warehouseId) { <option [ngValue]="warehouse.warehouseId">{{ warehouse.warehouseName }}</option> }
      </select>
    </div>
    @if (error) { <div class="error-banner">{{ error }}</div> }
    <app-table-card title="Calculated balances">
      <span table-tools class="muted">{{ balances.length }} item-location balances</span>
      @if (loading) { <div class="loading">Calculating stock balances…</div> }
      @if (!loading) { <div class="table-wrap"><table><thead><tr><th>Item</th><th>Warehouse</th><th>Quantity on hand</th><th>Reorder point</th><th>Stock status</th></tr></thead>
        <tbody>@for (balance of balances; track balance.itemId + '-' + balance.warehouseId) {
          <tr><td><span class="record-code">{{ balance.itemCode }}</span><br><span>{{ balance.itemName }}</span></td>
            <td>{{ balance.warehouseName }}</td><td><strong>{{ balance.quantity | number:'1.0-3' }}</strong> {{ balance.unit }}</td>
            <td>{{ balance.reorderLevel | number:'1.0-3' }} {{ balance.unit }}</td>
            <td><app-status-badge [label]="balance.quantity <= balance.reorderLevel ? 'Reorder' : 'In stock'" [tone]="balance.quantity <= balance.reorderLevel ? 'low' : 'active'"></app-status-badge></td></tr>
        } @empty { <tr><td colspan="5" class="empty">No movement balances yet. Add a receipt to establish stock.</td></tr> }</tbody>
      </table></div> }
    </app-table-card>
  `
})
export class StockPage implements OnInit {
  private readonly api = inject(InventoryApiService);
  readonly warehouseFilter = new FormControl<number | null>(null);
  warehouses: Warehouse[] = [];
  balances: Balance[] = [];
  loading = true;
  error = '';

  ngOnInit() {
    this.api.warehouses().subscribe({
      next: warehouses => { this.warehouses = warehouses; this.loadBalances(); },
      error: error => { this.error = apiErrorMessage(error); this.loading = false; }
    });
    this.warehouseFilter.valueChanges.subscribe(() => this.loadBalances());
  }

  private loadBalances() {
    this.loading = true;
    this.api.balances(this.warehouseFilter.value ?? undefined).subscribe({
      next: balances => { this.balances = balances; this.loading = false; },
      error: error => { this.error = apiErrorMessage(error); this.loading = false; }
    });
  }
}
