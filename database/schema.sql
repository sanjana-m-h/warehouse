CREATE DATABASE IF NOT EXISTS warehouse_inventory
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE warehouse_inventory;

CREATE TABLE IF NOT EXISTS items (
  item_id BIGINT NOT NULL AUTO_INCREMENT,
  item_code VARCHAR(40) NOT NULL,
  item_name VARCHAR(120) NOT NULL,
  category VARCHAR(80),
  unit VARCHAR(20) NOT NULL,
  reorder_level DECIMAL(13,3) NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (item_id),
  UNIQUE KEY uk_items_item_code (item_code),
  CONSTRAINT chk_items_reorder_level CHECK (reorder_level >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS warehouses (
  warehouse_id BIGINT NOT NULL AUTO_INCREMENT,
  warehouse_code VARCHAR(40) NOT NULL,
  warehouse_name VARCHAR(120) NOT NULL,
  address VARCHAR(200),
  city VARCHAR(80),
  contact_person VARCHAR(100),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (warehouse_id),
  UNIQUE KEY uk_warehouses_warehouse_code (warehouse_code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS stock_receipts (
  receipt_id BIGINT NOT NULL AUTO_INCREMENT,
  receipt_number VARCHAR(50) NOT NULL,
  item_id BIGINT NOT NULL,
  warehouse_id BIGINT NOT NULL,
  receipt_date DATE NOT NULL,
  quantity DECIMAL(13,3) NOT NULL,
  reference_number VARCHAR(80),
  remarks VARCHAR(500),
  PRIMARY KEY (receipt_id),
  UNIQUE KEY uk_stock_receipts_receipt_number (receipt_number),
  KEY idx_receipts_item_warehouse (item_id, warehouse_id),
  CONSTRAINT fk_receipts_item FOREIGN KEY (item_id) REFERENCES items (item_id),
  CONSTRAINT fk_receipts_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (warehouse_id),
  CONSTRAINT chk_receipts_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS stock_issues (
  issue_id BIGINT NOT NULL AUTO_INCREMENT,
  issue_number VARCHAR(50) NOT NULL,
  item_id BIGINT NOT NULL,
  warehouse_id BIGINT NOT NULL,
  issue_date DATE NOT NULL,
  quantity DECIMAL(13,3) NOT NULL,
  issued_to VARCHAR(100) NOT NULL,
  purpose VARCHAR(160) NOT NULL,
  PRIMARY KEY (issue_id),
  UNIQUE KEY uk_stock_issues_issue_number (issue_number),
  KEY idx_issues_item_warehouse (item_id, warehouse_id),
  CONSTRAINT fk_issues_item FOREIGN KEY (item_id) REFERENCES items (item_id),
  CONSTRAINT fk_issues_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (warehouse_id),
  CONSTRAINT chk_issues_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS stock_transfers (
  transfer_id BIGINT NOT NULL AUTO_INCREMENT,
  transfer_number VARCHAR(50) NOT NULL,
  item_id BIGINT NOT NULL,
  from_warehouse_id BIGINT NOT NULL,
  to_warehouse_id BIGINT NOT NULL,
  transfer_date DATE NOT NULL,
  quantity DECIMAL(13,3) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  PRIMARY KEY (transfer_id),
  UNIQUE KEY uk_stock_transfers_transfer_number (transfer_number),
  KEY idx_transfers_item_from (item_id, from_warehouse_id),
  KEY idx_transfers_item_to (item_id, to_warehouse_id),
  CONSTRAINT fk_transfers_item FOREIGN KEY (item_id) REFERENCES items (item_id),
  CONSTRAINT fk_transfers_from_warehouse FOREIGN KEY (from_warehouse_id) REFERENCES warehouses (warehouse_id),
  CONSTRAINT fk_transfers_to_warehouse FOREIGN KEY (to_warehouse_id) REFERENCES warehouses (warehouse_id),
  CONSTRAINT chk_transfers_quantity CHECK (quantity > 0),
  CONSTRAINT chk_transfers_status CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED')),
  CONSTRAINT chk_transfers_different_warehouses CHECK (from_warehouse_id <> to_warehouse_id)
) ENGINE=InnoDB;

-- Optional demo rows; uncomment after creating the tables.
-- INSERT INTO items (item_code, item_name, category, unit, reorder_level) VALUES
-- ('MAT-001', 'Cement - Portland 50kg', 'Building materials', 'bags', 40),
-- ('TOOL-014', 'Safety helmet', 'Safety equipment', 'pcs', 12);
-- INSERT INTO warehouses (warehouse_code, warehouse_name, address, city) VALUES
-- ('WH-NORTH', 'North Distribution Center', '14 Industrial Road', 'Chennai'),
-- ('WH-SOUTH', 'South Storage Yard', '28 Logistics Avenue', 'Coimbatore');
