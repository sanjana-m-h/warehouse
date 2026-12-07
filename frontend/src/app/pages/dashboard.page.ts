import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Balance, Issue, Item, Receipt, Transfer, Warehouse } from '../models/inventory.models';
import { apiErrorMessage } from '../services/api-error';
import { InventoryApiService } from '../services/inventory-api.service';

interface RecentMovement {
  kind: 'Receipt' | 'Issue' | 'Transfer';
  number: string;
  itemName: string;
  date: string;
  quantity: number;
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-heading">
      <div><div class="eyebrow">WAREHOUSE OPERATIONS</div><h1>Inventory overview</h1>
        <p>Monitor stock health and movement across your warehouses.</p></div>
      <a routerLink="/receipts" class="btn btn-primary">＋ &nbsp;Record receipt</a>
    </div>
    @if (error) { <div class="error-banner">{{ error }}</div> }
    @if (loading) { <div class="loading">Loading inventory overview…</div> }
    @if (!loading && !error) {
      <div class="stats-grid">
        <div class="card stat-card"><span class="stat-icon">◇</span><div class="stat-label">Active items</div>
          <div class="stat-value">{{ activeItems }}</div><div class="stat-note">Across all categories</div></div>
        <div class="card stat-card"><span class="stat-icon">▤</span><div class="stat-label">Warehouses</div>
          <div class="stat-value">{{ activeWarehouses }}</div><div class="stat-note">Active storage locations</div></div>
        <div class="card stat-card"><span class="stat-icon">!</span><div class="stat-label">Low stock</div>
          <div class="stat-value">{{ lowStock.length }}</div><div class="stat-note">Items at or below reorder level</div></div>
        <div class="card stat-card"><span class="stat-icon">⇄</span><div class="stat-label">Movements this month</div>
          <div class="stat-value">{{ movementsThisMonth }}</div><div class="stat-note">Receipts, issues &amp; transfers</div></div>
      </div>
      <div class="dashboard-grid">
        <section class="card panel">
          <div class="panel-head"><div><div class="card-title">Stock attention</div><small class="muted">Items that need replenishment</small></div>
            <a routerLink="/stock">View stock →</a></div>
          @for (row of lowStock; track row.item.itemId + '-' + row.warehouseName) {
            <div class="low-item"><div><strong>{{ row.item.itemName }}</strong><small>{{ row.item.itemCode }} · {{ row.warehouseName }}</small></div>
              <div class="low-qty">{{ row.quantity | number:'1.0-3' }} {{ row.item.unit }}<small>Reorder at {{ row.item.reorderLevel | number:'1.0-3' }}</small></div></div>
          } @empty { <div class="empty">All active items are above their reorder levels.</div> }
        </section>
        <section class="card panel">
          <div class="panel-head"><div><div class="card-title">Recent activity</div><small class="muted">Latest recorded stock movements</small></div>
            <a routerLink="/receipts">Movement history →</a></div>
          <div class="movement-list">
            @for (movement of recent; track movement.number) {
              <div class="movement-row">
                <span class="movement-mark" [class.issue]="movement.kind === 'Issue'" [class.transfer]="movement.kind === 'Transfer'">
                  {{ movement.kind === 'Receipt' ? '↘' : movement.kind === 'Issue' ? '↗' : '⇄' }}</span>
                <div><strong>{{ movement.kind }} · {{ movement.number }}</strong><small>{{ movement.itemName }} · {{ movement.date | date:'mediumDate' }}</small></div>
                <span class="qty">{{ movement.quantity | number:'1.0-3' }}</span>
              </div>
            } @empty { <div class="empty">No movement recorded yet.</div> }
          </div>
        </section>
      </div>
    }
  `
})
export class DashboardPage implements OnInit {
  private readonly api = inject(InventoryApiService);
  loading = true;
  error = '';
  items: Item[] = [];
  warehouses: Warehouse[] = [];
  balances: Balance[] = [];
  receipts: Receipt[] = [];
  issues: Issue[] = [];
  transfers: Transfer[] = [];

  get activeItems() { return this.items.filter(item => item.active).length; }
  get activeWarehouses() { return this.warehouses.filter(warehouse => warehouse.active).length; }
  get lowStock() {
    const balances = new Map<string, number>();
    this.balances.forEach(balance => balances.set(`${balance.itemId}:${balance.warehouseId}`, balance.quantity));
    return this.items.filter(item => item.active).flatMap(item =>
      this.warehouses.filter(warehouse => warehouse.active)
        .map(warehouse => ({ item, warehouseName: warehouse.warehouseName,
          quantity: balances.get(`${item.itemId}:${warehouse.warehouseId}`) ?? 0 }))
        .filter(row => row.quantity <= item.reorderLevel))
      .sort((a, b) => a.quantity - b.quantity);
  }
  get movementsThisMonth() {
    const now = new Date();
    const isThisMonth = (date: string) => {
      const parsed = new Date(`${date}T00:00:00`);
      return parsed.getMonth() === now.getMonth() && parsed.getFullYear() === now.getFullYear();
    };
    return this.receipts.filter(record => isThisMonth(record.receiptDate)).length
      + this.issues.filter(record => isThisMonth(record.issueDate)).length
      + this.transfers.filter(record => isThisMonth(record.transferDate)).length;
  }
  get recent(): RecentMovement[] {
    return [
      ...this.receipts.map(record => ({ kind: 'Receipt' as const, number: record.receiptNumber, itemName: record.item.itemName, date: record.receiptDate, quantity: record.quantity })),
      ...this.issues.map(record => ({ kind: 'Issue' as const, number: record.issueNumber, itemName: record.item.itemName, date: record.issueDate, quantity: record.quantity })),
      ...this.transfers.map(record => ({ kind: 'Transfer' as const, number: record.transferNumber, itemName: record.item.itemName, date: record.transferDate, quantity: record.quantity }))
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }

  ngOnInit() {
    forkJoin({
      items: this.api.items(), warehouses: this.api.warehouses(), balances: this.api.balances(),
      receipts: this.api.receipts(), issues: this.api.issues(), transfers: this.api.transfers()
    }).subscribe({
      next: data => { Object.assign(this, data); this.loading = false; },
      error: error => { this.error = apiErrorMessage(error); this.loading = false; }
    });
  }
}
