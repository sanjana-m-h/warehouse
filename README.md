# Warehouse Inventory and Stock Movement System

A full-stack inventory application with an Angular 20 frontend, Spring Boot REST API and MySQL persistence. Stock-on-hand is calculated from receipts, issues and completed transfers; balances are never directly editable.

## Problem, objective and scope

Spreadsheet-based stock tracking makes it difficult to identify low-stock items, trace movements and reconcile warehouse balances. This system gives storekeepers, warehouse supervisors, inventory controllers and operations managers a shared, auditable view of item and warehouse masters, receipts, issues, transfers and calculated stock.

The workflow is to maintain item and warehouse records, record receipts, issue available stock, complete transfers between warehouses and review stock balances and movement history. The scope is one organization and excludes barcode devices, accounting valuation, multi-company support and security.

## Requirements

- Node.js 20.19+ and npm
- Java 17+
- Maven 3.9+
- MySQL 8+ (InnoDB)

## Run locally

1. Create the database and tables:

   ```powershell
   cmd /c "mysql -u root -p < database\schema.sql"
   ```

2. Load optional dashboard/workflow demonstration data:

   ```powershell
   cmd /c "mysql -u root -p < database\sample-data.sql"
   ```

   The seed script is safe to run again. It creates two items and two warehouses, receipts, issues, one completed transfer and one pending transfer. Expected balances include 75 cement bags at North, 25 at South, 26 helmets at North, and no helmet stock at South because its transfer is still pending.

3. Start the API. Configure credentials through environment variables (defaults are `root` and an empty password):

   ```powershell
   Set-Location .\backend
   $env:DB_USERNAME = "root"
   $env:DB_PASSWORD = "your-password"
   mvn spring-boot:run
   ```

   `DB_URL` can override the default JDBC URL. The API listens on `http://localhost:8080`.

4. Start the Angular application in another terminal:

   ```powershell
   Set-Location .\frontend
   npm ci
   npm start
   ```

   Open `http://localhost:4200`. The frontend calls the Spring Boot API directly; there is no mock server.

## Verify

- Backend unit tests: from the repository root, run `Set-Location .\backend; mvn test`.
- Frontend production build: from the repository root, run `Set-Location .\frontend; npm run build`.
- The Postman collection in `postman/Warehouse-Inventory.postman_collection.json` exercises item/warehouse and movement CRUD, rejects an over-issue, asserts recalculated balances after edits, then removes its test records.

## Included features

- Inventory dashboard with active item/location counts, low stock and recent movement summary.
- Angular Router, typed HttpClient services, reactive validation forms, loading/error states, responsive navigation and shared table, status, modal and confirmation components.
- Searchable item and warehouse masters with detail views, create, edit, deactivate and delete. Records referenced by movements must be deactivated rather than deleted.
- Receipt, issue and transfer CRUD with detail views. Transaction changes run in database transactions and validate the resulting stock.
- Warehouse-specific and consolidated stock balance views.
- Field and backend validation, JSON errors, unique movement/master codes and database foreign keys.
- Transfer stock effects apply only in `COMPLETED` status. `PENDING` and `CANCELLED` transfers do not change balances.
- Item row locks serialize stock-affecting actions for the same item; issues and completed transfers cannot make stock negative. Deleting/reducing a receipt or reversing a completed transfer is rejected if its stock was consumed.

## Data model

```mermaid
erDiagram
  ITEM ||--o{ STOCK_RECEIPT : receives
  WAREHOUSE ||--o{ STOCK_RECEIPT : stores
  ITEM ||--o{ STOCK_ISSUE : issued
  WAREHOUSE ||--o{ STOCK_ISSUE : fulfills
  ITEM ||--o{ STOCK_TRANSFER : moved
  WAREHOUSE ||--o{ STOCK_TRANSFER : source
  WAREHOUSE ||--o{ STOCK_TRANSFER : destination

  ITEM {
    bigint item_id PK
    varchar item_code UK
    varchar item_name
    varchar category "optional"
    varchar unit
    decimal reorder_level
    boolean active
  }
  WAREHOUSE {
    bigint warehouse_id PK
    varchar warehouse_code UK
    varchar warehouse_name
    varchar address "optional"
    varchar city "optional"
    varchar contact_person "optional"
    boolean active
  }
  STOCK_RECEIPT {
    bigint receipt_id PK
    varchar receipt_number UK
    bigint item_id FK
    bigint warehouse_id FK
    date receipt_date
    decimal quantity
    varchar reference_number "optional"
    varchar remarks "optional"
  }
  STOCK_ISSUE {
    bigint issue_id PK
    varchar issue_number UK
    bigint item_id FK
    bigint warehouse_id FK
    date issue_date
    decimal quantity
    varchar issued_to
    varchar purpose
  }
  STOCK_TRANSFER {
    bigint transfer_id PK
    varchar transfer_number UK
    bigint item_id FK
    bigint from_warehouse_id FK
    bigint to_warehouse_id FK
    date transfer_date
    decimal quantity
    varchar status
  }
```

The schema is in `database/schema.sql`. The five business entities are the only persistent application entities; inventory balances are derived from movement records.

## REST API

| Resource | Endpoints |
|---|---|
| Items | `GET/POST /api/items`, `GET/PUT/DELETE /api/items/{id}` |
| Warehouses | `GET/POST /api/warehouses`, `GET/PUT/DELETE /api/warehouses/{id}` |
| Receipts | `GET/POST /api/stock-receipts`, `GET/PUT/DELETE /api/stock-receipts/{id}` |
| Issues | `GET/POST /api/stock-issues`, `GET/PUT/DELETE /api/stock-issues/{id}` |
| Transfers | `GET/POST /api/stock-transfers`, `GET/PUT/DELETE /api/stock-transfers/{id}` |
| Balances | `GET /api/inventory/balances`, optional `?warehouseId={id}` |

Use JSON bodies with `itemId`, `warehouseId`, `fromWarehouseId` and `toWarehouseId` for movement references. Movement quantities are positive decimal values. Duplicate business identifiers return `409`; validation/stock rule failures return `400`; missing records return `404`.

`postman/Warehouse-Inventory.postman_collection.json` contains sample API requests. Verify the key workflows: create an item and warehouse, receipt stock, issue part of the balance, reject an excessive issue, complete a transfer, then edit/delete a movement and confirm balances.

## Submission evidence

The project brief also asks for runtime screenshots of setup, dashboard, create, searchable list/detail, update, delete/status, Postman GET/POST/PUT/DELETE responses, and MySQL tables/foreign keys. Capture these from the running local application and database before submission; the source and build do not generate those screenshots.
