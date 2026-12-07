export interface Item {
  itemId: number;
  itemCode: string;
  itemName: string;
  category: string | null;
  unit: string;
  reorderLevel: number;
  active: boolean;
}

export interface Warehouse {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  address: string | null;
  city: string | null;
  contactPerson: string | null;
  active: boolean;
}

export interface Balance {
  itemId: number;
  itemCode: string;
  itemName: string;
  unit: string;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  reorderLevel: number;
}

export interface Receipt {
  receiptId: number;
  receiptNumber: string;
  item: Item;
  warehouse: Warehouse;
  receiptDate: string;
  quantity: number;
  referenceNumber: string | null;
  remarks: string | null;
}

export interface Issue {
  issueId: number;
  issueNumber: string;
  item: Item;
  warehouse: Warehouse;
  issueDate: string;
  quantity: number;
  issuedTo: string;
  purpose: string;
}

export interface Transfer {
  transferId: number;
  transferNumber: string;
  item: Item;
  fromWarehouse: Warehouse;
  toWarehouse: Warehouse;
  transferDate: string;
  quantity: number;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
}

export interface ReceiptRequest {
  receiptNumber: string;
  itemId: number;
  warehouseId: number;
  receiptDate: string;
  quantity: number;
  referenceNumber: string;
  remarks: string;
}

export interface IssueRequest {
  issueNumber: string;
  itemId: number;
  warehouseId: number;
  issueDate: string;
  quantity: number;
  issuedTo: string;
  purpose: string;
}

export interface TransferRequest {
  transferNumber: string;
  itemId: number;
  fromWarehouseId: number;
  toWarehouseId: number;
  transferDate: string;
  quantity: number;
  status: Transfer['status'];
}
