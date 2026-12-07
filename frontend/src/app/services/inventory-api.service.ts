import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Balance, Issue, IssueRequest, Item, Receipt, ReceiptRequest, Transfer,
  TransferRequest, Warehouse
} from '../models/inventory.models';

@Injectable({ providedIn: 'root' })
export class InventoryApiService {
  private readonly http = inject(HttpClient);
  private readonly base = 'http://localhost:8080/api';

  items() { return this.http.get<Item[]>(`${this.base}/items`); }
  item(id: number) { return this.http.get<Item>(`${this.base}/items/${id}`); }
  createItem(body: Omit<Item, 'itemId'>) { return this.http.post<Item>(`${this.base}/items`, body); }
  updateItem(id: number, body: Omit<Item, 'itemId'>) { return this.http.put<Item>(`${this.base}/items/${id}`, body); }
  deleteItem(id: number) { return this.http.delete<void>(`${this.base}/items/${id}`); }

  warehouses() { return this.http.get<Warehouse[]>(`${this.base}/warehouses`); }
  warehouse(id: number) { return this.http.get<Warehouse>(`${this.base}/warehouses/${id}`); }
  createWarehouse(body: Omit<Warehouse, 'warehouseId'>) { return this.http.post<Warehouse>(`${this.base}/warehouses`, body); }
  updateWarehouse(id: number, body: Omit<Warehouse, 'warehouseId'>) { return this.http.put<Warehouse>(`${this.base}/warehouses/${id}`, body); }
  deleteWarehouse(id: number) { return this.http.delete<void>(`${this.base}/warehouses/${id}`); }

  receipts() { return this.http.get<Receipt[]>(`${this.base}/stock-receipts`); }
  receipt(id: number) { return this.http.get<Receipt>(`${this.base}/stock-receipts/${id}`); }
  createReceipt(body: ReceiptRequest) { return this.http.post<Receipt>(`${this.base}/stock-receipts`, body); }
  updateReceipt(id: number, body: ReceiptRequest) { return this.http.put<Receipt>(`${this.base}/stock-receipts/${id}`, body); }
  deleteReceipt(id: number) { return this.http.delete<void>(`${this.base}/stock-receipts/${id}`); }

  issues() { return this.http.get<Issue[]>(`${this.base}/stock-issues`); }
  issue(id: number) { return this.http.get<Issue>(`${this.base}/stock-issues/${id}`); }
  createIssue(body: IssueRequest) { return this.http.post<Issue>(`${this.base}/stock-issues`, body); }
  updateIssue(id: number, body: IssueRequest) { return this.http.put<Issue>(`${this.base}/stock-issues/${id}`, body); }
  deleteIssue(id: number) { return this.http.delete<void>(`${this.base}/stock-issues/${id}`); }

  transfers() { return this.http.get<Transfer[]>(`${this.base}/stock-transfers`); }
  transfer(id: number) { return this.http.get<Transfer>(`${this.base}/stock-transfers/${id}`); }
  createTransfer(body: TransferRequest) { return this.http.post<Transfer>(`${this.base}/stock-transfers`, body); }
  updateTransfer(id: number, body: TransferRequest) { return this.http.put<Transfer>(`${this.base}/stock-transfers/${id}`, body); }
  deleteTransfer(id: number) { return this.http.delete<void>(`${this.base}/stock-transfers/${id}`); }

  balances(warehouseId?: number) {
    let params = new HttpParams();
    if (warehouseId !== undefined) params = params.set('warehouseId', warehouseId);
    return this.http.get<Balance[]>(`${this.base}/inventory/balances`, { params });
  }
}
