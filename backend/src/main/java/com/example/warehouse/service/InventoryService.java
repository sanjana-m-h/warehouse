package com.example.warehouse.service;

import com.example.warehouse.model.*;
import com.example.warehouse.model.MovementRequests.*;
import com.example.warehouse.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
public class InventoryService {
    private final ItemRepository items;
    private final WarehouseRepository warehouses;
    private final StockReceiptRepository receipts;
    private final StockIssueRepository issues;
    private final StockTransferRepository transfers;

    @Transactional(readOnly = true)
    public List<Balance> balances(Long warehouseId) {
        Map<String, BigDecimal> quantities = new HashMap<>();
        receipts.findAll().forEach(r -> add(quantities, r.getItem().getItemId(), r.getWarehouse().getWarehouseId(), r.getQuantity()));
        issues.findAll().forEach(i -> add(quantities, i.getItem().getItemId(), i.getWarehouse().getWarehouseId(), i.getQuantity().negate()));
        transfers.findAll().stream().filter(t -> "COMPLETED".equals(t.getStatus())).forEach(t -> {
            add(quantities, t.getItem().getItemId(), t.getFromWarehouse().getWarehouseId(), t.getQuantity().negate());
            add(quantities, t.getItem().getItemId(), t.getToWarehouse().getWarehouseId(), t.getQuantity());
        });
        List<Warehouse> allWarehouses = warehouses.findAll();
        return items.findAll().stream()
                .flatMap(item -> allWarehouses.stream()
                        .filter(warehouse -> warehouseId == null || warehouse.getWarehouseId().equals(warehouseId))
                        .map(warehouse -> new Balance(item.getItemId(), item.getItemCode(), item.getItemName(), item.getUnit(),
                                warehouse.getWarehouseId(), warehouse.getWarehouseName(),
                                quantities.getOrDefault(key(item.getItemId(), warehouse.getWarehouseId()), BigDecimal.ZERO),
                                item.getReorderLevel())))
                .sorted(Comparator.comparing(Balance::itemName).thenComparing(Balance::warehouseName))
                .toList();
    }

    @Transactional
    public StockReceipt createReceipt(Receipt request) {
        lockItem(request.itemId());
        StockReceipt receipt = new StockReceipt();
        apply(receipt, request);
        return receipts.save(receipt);
    }

    @Transactional
    public StockReceipt updateReceipt(Long id, Receipt request) {
        StockReceipt receipt = receipts.findById(id).orElseThrow(() -> missing("Receipt", id));
        lockItem(receipt.getItem().getItemId());
        lockItem(request.itemId());
        BigDecimal oldBalance = currentBalance(receipt.getItem().getItemId(), receipt.getWarehouse().getWarehouseId(),
                receipt.getReceiptId(), null, null);
        boolean sameLocation = receipt.getItem().getItemId().equals(request.itemId())
                && receipt.getWarehouse().getWarehouseId().equals(request.warehouseId());
        BigDecimal resultingOldLocation = sameLocation ? oldBalance.add(request.quantity()) : oldBalance;
        if (resultingOldLocation.compareTo(BigDecimal.ZERO) < 0)
            throw new IllegalArgumentException("Cannot reduce or move this receipt; stock has already been consumed.");
        apply(receipt, request);
        return receipts.save(receipt);
    }

    @Transactional
    public void deleteReceipt(Long id) {
        StockReceipt receipt = receipts.findById(id).orElseThrow(() -> missing("Receipt", id));
        lockItem(receipt.getItem().getItemId());
        requireNonNegative(receipt.getItem().getItemId(), receipt.getWarehouse().getWarehouseId(), receipt.getReceiptId());
        receipts.delete(receipt);
    }

    @Transactional
    public StockIssue createIssue(Issue request) {
        lockItem(request.itemId());
        requireAvailable(request.itemId(), request.warehouseId(), request.quantity(), null, null);
        StockIssue issue = new StockIssue();
        apply(issue, request);
        return issues.save(issue);
    }

    @Transactional
    public StockIssue updateIssue(Long id, Issue request) {
        StockIssue issue = issues.findById(id).orElseThrow(() -> missing("Issue", id));
        lockItem(issue.getItem().getItemId());
        lockItem(request.itemId());
        requireAvailable(request.itemId(), request.warehouseId(), request.quantity(), id, null);
        apply(issue, request);
        return issues.save(issue);
    }

    @Transactional
    public void deleteIssue(Long id) {
        StockIssue issue = issues.findById(id).orElseThrow(() -> missing("Issue", id));
        lockItem(issue.getItem().getItemId());
        issues.delete(issue);
    }

    @Transactional
    public StockTransfer createTransfer(Transfer request) {
        validateTransfer(request);
        lockItem(request.itemId());
        if ("COMPLETED".equals(request.status()))
            requireAvailable(request.itemId(), request.fromWarehouseId(), request.quantity(), null, null);
        StockTransfer transfer = new StockTransfer();
        apply(transfer, request);
        return transfers.save(transfer);
    }

    @Transactional
    public StockTransfer updateTransfer(Long id, Transfer request) {
        StockTransfer transfer = transfers.findById(id).orElseThrow(() -> missing("Transfer", id));
        validateTransfer(request);
        lockItem(transfer.getItem().getItemId());
        lockItem(request.itemId());
        if ("COMPLETED".equals(transfer.getStatus())) {
            BigDecimal destinationAfterEdit = currentBalance(transfer.getItem().getItemId(),
                    transfer.getToWarehouse().getWarehouseId(), null, null, id);
            boolean keepsDestinationCredit = "COMPLETED".equals(request.status())
                    && transfer.getItem().getItemId().equals(request.itemId())
                    && transfer.getToWarehouse().getWarehouseId().equals(request.toWarehouseId());
            if (keepsDestinationCredit) destinationAfterEdit = destinationAfterEdit.add(request.quantity());
            if (destinationAfterEdit.compareTo(BigDecimal.ZERO) < 0)
                throw new IllegalArgumentException("Cannot reverse this transfer; destination stock has already been consumed.");
        }
        if ("COMPLETED".equals(request.status()))
            requireAvailable(request.itemId(), request.fromWarehouseId(), request.quantity(), null, id);
        apply(transfer, request);
        return transfers.save(transfer);
    }

    @Transactional
    public void deleteTransfer(Long id) {
        StockTransfer transfer = transfers.findById(id).orElseThrow(() -> missing("Transfer", id));
        lockItem(transfer.getItem().getItemId());
        if ("COMPLETED".equals(transfer.getStatus()))
            requireAvailable(transfer.getItem().getItemId(), transfer.getToWarehouse().getWarehouseId(),
                    transfer.getQuantity(), null, null);
        transfers.delete(transfer);
    }

    @Transactional(readOnly = true)
    public void validateItemDelete(Long id) {
        if (receipts.findAll().stream().anyMatch(r -> r.getItem().getItemId().equals(id))
                || issues.findAll().stream().anyMatch(i -> i.getItem().getItemId().equals(id))
                || transfers.findAll().stream().anyMatch(t -> t.getItem().getItemId().equals(id)))
            throw new IllegalArgumentException("Item is referenced by stock movements; deactivate it instead.");
    }

    @Transactional(readOnly = true)
    public void validateWarehouseDelete(Long id) {
        if (receipts.findAll().stream().anyMatch(r -> r.getWarehouse().getWarehouseId().equals(id))
                || issues.findAll().stream().anyMatch(i -> i.getWarehouse().getWarehouseId().equals(id))
                || transfers.findAll().stream().anyMatch(t -> t.getFromWarehouse().getWarehouseId().equals(id)
                || t.getToWarehouse().getWarehouseId().equals(id)))
            throw new IllegalArgumentException("Warehouse is referenced by stock movements; deactivate it instead.");
    }

    private void requireAvailable(Long itemId, Long warehouseId, BigDecimal quantity, Long excludeIssueId, Long excludeTransferId) {
        BigDecimal available = currentBalance(itemId, warehouseId, null, excludeIssueId, excludeTransferId);
        if (available.compareTo(quantity) < 0)
            throw new IllegalArgumentException("Insufficient stock. Available: " + available.stripTrailingZeros().toPlainString());
    }

    private void requireNonNegative(Long itemId, Long warehouseId, Long excludeReceiptId) {
        BigDecimal available = currentBalance(itemId, warehouseId, excludeReceiptId, null, null);
        if (available.compareTo(BigDecimal.ZERO) < 0)
            throw new IllegalArgumentException("Cannot remove or reduce this receipt; stock has already been consumed.");
    }

    private BigDecimal currentBalance(Long itemId, Long warehouseId, Long excludeReceiptId, Long excludeIssueId, Long excludeTransferId) {
        BigDecimal balance = receipts.findAll().stream()
                .filter(r -> !r.getReceiptId().equals(excludeReceiptId) && r.getItem().getItemId().equals(itemId)
                        && r.getWarehouse().getWarehouseId().equals(warehouseId))
                .map(StockReceipt::getQuantity).reduce(BigDecimal.ZERO, BigDecimal::add);
        balance = balance.subtract(issues.findAll().stream()
                .filter(i -> !i.getIssueId().equals(excludeIssueId) && i.getItem().getItemId().equals(itemId)
                        && i.getWarehouse().getWarehouseId().equals(warehouseId))
                .map(StockIssue::getQuantity).reduce(BigDecimal.ZERO, BigDecimal::add));
        for (StockTransfer transfer : transfers.findAll()) {
            if (!"COMPLETED".equals(transfer.getStatus()) || transfer.getTransferId().equals(excludeTransferId)
                    || !transfer.getItem().getItemId().equals(itemId)) continue;
            if (transfer.getFromWarehouse().getWarehouseId().equals(warehouseId))
                balance = balance.subtract(transfer.getQuantity());
            if (transfer.getToWarehouse().getWarehouseId().equals(warehouseId))
                balance = balance.add(transfer.getQuantity());
        }
        return balance;
    }

    private void lockItem(Long id) {
        items.findByIdForUpdate(id).orElseThrow(() -> missing("Item", id));
    }

    private void apply(StockReceipt entity, Receipt request) {
        entity.setReceiptNumber(request.receiptNumber());
        entity.setItem(item(request.itemId()));
        entity.setWarehouse(warehouse(request.warehouseId()));
        entity.setReceiptDate(request.receiptDate());
        entity.setQuantity(request.quantity());
        entity.setReferenceNumber(request.referenceNumber());
        entity.setRemarks(request.remarks());
    }

    private void apply(StockIssue entity, Issue request) {
        entity.setIssueNumber(request.issueNumber());
        entity.setItem(item(request.itemId()));
        entity.setWarehouse(warehouse(request.warehouseId()));
        entity.setIssueDate(request.issueDate());
        entity.setQuantity(request.quantity());
        entity.setIssuedTo(request.issuedTo());
        entity.setPurpose(request.purpose());
    }

    private void apply(StockTransfer entity, Transfer request) {
        entity.setTransferNumber(request.transferNumber());
        entity.setItem(item(request.itemId()));
        entity.setFromWarehouse(warehouse(request.fromWarehouseId()));
        entity.setToWarehouse(warehouse(request.toWarehouseId()));
        entity.setTransferDate(request.transferDate());
        entity.setQuantity(request.quantity());
        entity.setStatus(request.status());
    }

    private void validateTransfer(Transfer request) {
        if (request.fromWarehouseId().equals(request.toWarehouseId()))
            throw new IllegalArgumentException("Source and destination warehouses must be different.");
    }

    private Item item(Long id) {
        return items.findById(id).orElseThrow(() -> missing("Item", id));
    }

    private Warehouse warehouse(Long id) {
        return warehouses.findById(id).orElseThrow(() -> missing("Warehouse", id));
    }

    private static EntityNotFoundException missing(String type, Long id) {
        return new EntityNotFoundException(type + " not found: " + id);
    }

    private static void add(Map<String, BigDecimal> quantities, Long itemId, Long warehouseId, BigDecimal amount) {
        quantities.merge(key(itemId, warehouseId), amount, BigDecimal::add);
    }

    private static String key(Long itemId, Long warehouseId) { return itemId + ":" + warehouseId; }
}
