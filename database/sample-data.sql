USE warehouse_inventory;

-- Re-runnable demonstration data for the dashboard and stock movement workflows.
INSERT IGNORE INTO items (item_code, item_name, category, unit, reorder_level, active)
VALUES ('CEM-50', 'Portland cement 50 kg', 'Building materials', 'bags', 40, TRUE);

INSERT IGNORE INTO items (item_code, item_name, category, unit, reorder_level, active)
VALUES ('PPE-HLM-001', 'Protective safety helmet', 'Safety equipment', 'pcs', 12, TRUE);

INSERT IGNORE INTO warehouses (warehouse_code, warehouse_name, address, city, contact_person, active)
VALUES ('WH-NORTH', 'North Distribution Center', '14 Industrial Road', 'Chennai', 'Operations Team', TRUE);

INSERT IGNORE INTO warehouses (warehouse_code, warehouse_name, address, city, contact_person, active)
VALUES ('WH-SOUTH', 'South Storage Yard', '28 Logistics Avenue', 'Coimbatore', 'Warehouse Team', TRUE);

INSERT IGNORE INTO stock_receipts
  (receipt_number, item_id, warehouse_id, receipt_date, quantity, reference_number, remarks)
SELECT 'GRN-DEMO-CEM-NORTH', i.item_id, w.warehouse_id, CURRENT_DATE, 120, 'PO-DEMO-001', 'Initial cement stock'
FROM items i JOIN warehouses w ON w.warehouse_code = 'WH-NORTH'
WHERE i.item_code = 'CEM-50';

INSERT IGNORE INTO stock_receipts
  (receipt_number, item_id, warehouse_id, receipt_date, quantity, reference_number, remarks)
SELECT 'GRN-DEMO-PPE-NORTH', i.item_id, w.warehouse_id, CURRENT_DATE, 30, 'PO-DEMO-002', 'Initial safety equipment stock'
FROM items i JOIN warehouses w ON w.warehouse_code = 'WH-NORTH'
WHERE i.item_code = 'PPE-HLM-001';

INSERT IGNORE INTO stock_issues
  (issue_number, item_id, warehouse_id, issue_date, quantity, issued_to, purpose)
SELECT 'ISS-DEMO-CEM-NORTH', i.item_id, w.warehouse_id, CURRENT_DATE, 20, 'Construction Team A', 'Site consumption'
FROM items i JOIN warehouses w ON w.warehouse_code = 'WH-NORTH'
WHERE i.item_code = 'CEM-50';

INSERT IGNORE INTO stock_issues
  (issue_number, item_id, warehouse_id, issue_date, quantity, issued_to, purpose)
SELECT 'ISS-DEMO-PPE-NORTH', i.item_id, w.warehouse_id, CURRENT_DATE, 4, 'Maintenance Team', 'Protective equipment issue'
FROM items i JOIN warehouses w ON w.warehouse_code = 'WH-NORTH'
WHERE i.item_code = 'PPE-HLM-001';

INSERT IGNORE INTO stock_transfers
  (transfer_number, item_id, from_warehouse_id, to_warehouse_id, transfer_date, quantity, status)
SELECT 'TRF-DEMO-CEM-SOUTH', i.item_id, src.warehouse_id, dst.warehouse_id, CURRENT_DATE, 25, 'COMPLETED'
FROM items i
JOIN warehouses src ON src.warehouse_code = 'WH-NORTH'
JOIN warehouses dst ON dst.warehouse_code = 'WH-SOUTH'
WHERE i.item_code = 'CEM-50';

INSERT IGNORE INTO stock_transfers
  (transfer_number, item_id, from_warehouse_id, to_warehouse_id, transfer_date, quantity, status)
SELECT 'TRF-DEMO-PPE-PENDING', i.item_id, src.warehouse_id, dst.warehouse_id, CURRENT_DATE, 5, 'PENDING'
FROM items i
JOIN warehouses src ON src.warehouse_code = 'WH-NORTH'
JOIN warehouses dst ON dst.warehouse_code = 'WH-SOUTH'
WHERE i.item_code = 'PPE-HLM-001';
