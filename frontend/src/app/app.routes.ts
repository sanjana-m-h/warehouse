import { Routes } from '@angular/router';
import { DashboardPage } from './pages/dashboard.page';
import { CatalogPage } from './pages/catalog.page';
import { MovementPage } from './pages/movement.page';
import { StockPage } from './pages/stock.page';

export const routes: Routes = [
  { path: 'dashboard', component: DashboardPage },
  { path: 'items', component: CatalogPage, data: { kind: 'items' } },
  { path: 'warehouses', component: CatalogPage, data: { kind: 'warehouses' } },
  { path: 'receipts', component: MovementPage, data: { kind: 'receipts' } },
  { path: 'issues', component: MovementPage, data: { kind: 'issues' } },
  { path: 'transfers', component: MovementPage, data: { kind: 'transfers' } },
  { path: 'stock', component: StockPage },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' }
];
