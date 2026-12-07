package com.example.warehouse.service;

import com.example.warehouse.model.*;
import com.example.warehouse.model.MovementRequests.Issue;
import com.example.warehouse.model.MovementRequests.Receipt;
import com.example.warehouse.model.MovementRequests.Transfer;
import com.example.warehouse.model.MovementRequests.Balance;
import com.example.warehouse.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {
    @Mock ItemRepository items;
    @Mock WarehouseRepository warehouses;
    @Mock StockReceiptRepository receipts;
    @Mock StockIssueRepository issues;
    @Mock StockTransferRepository transfers;
    @InjectMocks InventoryService inventory;

    @Test
    void rejectsIssueWhenQuantityExceedsAvailableStock() {
        Item item = item(1L);
        Warehouse warehouse = warehouse(1L, "North");
        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptId(1L);
        receipt.setItem(item);
        receipt.setWarehouse(warehouse);
        receipt.setQuantity(new BigDecimal("5"));
        when(items.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(receipts.findAll()).thenReturn(List.of(receipt));
        when(issues.findAll()).thenReturn(List.of());
        when(transfers.findAll()).thenReturn(List.of());

        Issue request = new Issue("ISS-1", 1L, 1L, LocalDate.now(), new BigDecimal("6"), "Maintenance", "Repair");

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class, () -> inventory.createIssue(request));

        assertTrue(error.getMessage().contains("Insufficient stock"));
        verify(issues, never()).save(any());
    }

    @Test
    void receiptIncreasesStockAndIssueReducesIt() {
        Item item = item(1L);
        Warehouse warehouse = warehouse(1L, "North");
        List<StockReceipt> receiptRows = new ArrayList<>();
        List<StockIssue> issueRows = new ArrayList<>();
        when(items.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(items.findById(1L)).thenReturn(Optional.of(item));
        when(items.findAll()).thenReturn(List.of(item));
        when(warehouses.findById(1L)).thenReturn(Optional.of(warehouse));
        when(warehouses.findAll()).thenReturn(List.of(warehouse));
        when(receipts.findAll()).thenReturn(receiptRows);
        when(issues.findAll()).thenReturn(issueRows);
        when(transfers.findAll()).thenReturn(List.of());
        when(receipts.save(any(StockReceipt.class))).thenAnswer(invocation -> {
            StockReceipt saved = invocation.getArgument(0);
            saved.setReceiptId(1L);
            receiptRows.add(saved);
            return saved;
        });
        when(issues.save(any(StockIssue.class))).thenAnswer(invocation -> {
            StockIssue saved = invocation.getArgument(0);
            saved.setIssueId(1L);
            issueRows.add(saved);
            return saved;
        });

        inventory.createReceipt(new Receipt("GRN-1", 1L, 1L, LocalDate.now(),
                new BigDecimal("10"), null, null));
        assertEquals(new BigDecimal("10"), inventory.balances(null).get(0).quantity());

        inventory.createIssue(new Issue("ISS-1", 1L, 1L, LocalDate.now(),
                new BigDecimal("4"), "Maintenance", "Repair"));
        assertEquals(new BigDecimal("6"), inventory.balances(null).get(0).quantity());
    }

    @Test
    void rejectsReceiptEditThatWouldLeaveConsumedStockNegative() {
        Item item = item(1L);
        Warehouse warehouse = warehouse(1L, "North");
        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptId(1L);
        receipt.setItem(item);
        receipt.setWarehouse(warehouse);
        receipt.setQuantity(new BigDecimal("10"));
        StockIssue issue = new StockIssue();
        issue.setIssueId(1L);
        issue.setItem(item);
        issue.setWarehouse(warehouse);
        issue.setQuantity(new BigDecimal("8"));
        when(receipts.findById(1L)).thenReturn(Optional.of(receipt));
        when(items.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(receipts.findAll()).thenReturn(List.of(receipt));
        when(issues.findAll()).thenReturn(List.of(issue));
        when(transfers.findAll()).thenReturn(List.of());

        Receipt request = new Receipt("GRN-1", 1L, 1L, LocalDate.now(), new BigDecimal("7"), null, null);

        assertThrows(IllegalArgumentException.class, () -> inventory.updateReceipt(1L, request));
        verify(receipts, never()).save(any());
    }

    @Test
    void completedTransferMovesBalanceBetweenWarehouses() {
        Item item = item(1L);
        Warehouse source = warehouse(1L, "North");
        Warehouse destination = warehouse(2L, "South");
        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptId(1L);
        receipt.setItem(item);
        receipt.setWarehouse(source);
        receipt.setQuantity(new BigDecimal("10"));
        StockTransfer transfer = new StockTransfer();
        transfer.setTransferId(1L);
        transfer.setItem(item);
        transfer.setFromWarehouse(source);
        transfer.setToWarehouse(destination);
        transfer.setQuantity(new BigDecimal("3"));
        transfer.setStatus("COMPLETED");
        when(receipts.findAll()).thenReturn(List.of(receipt));
        when(issues.findAll()).thenReturn(List.of());
        when(transfers.findAll()).thenReturn(List.of(transfer));
        when(items.findAll()).thenReturn(List.of(item));
        when(warehouses.findAll()).thenReturn(List.of(source, destination));

        List<Balance> balances = inventory.balances(null);

        assertEquals(new BigDecimal("7"), balances.stream().filter(b -> b.warehouseId().equals(1L)).findFirst().orElseThrow().quantity());
        assertEquals(new BigDecimal("3"), balances.stream().filter(b -> b.warehouseId().equals(2L)).findFirst().orElseThrow().quantity());
    }

    @Test
    void updatingCompletedTransferRecalculatesBothWarehouseBalances() {
        Item item = item(1L);
        Warehouse source = warehouse(1L, "North");
        Warehouse destination = warehouse(2L, "South");
        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptId(1L);
        receipt.setItem(item);
        receipt.setWarehouse(source);
        receipt.setQuantity(new BigDecimal("10"));
        StockTransfer transfer = new StockTransfer();
        transfer.setTransferId(1L);
        transfer.setItem(item);
        transfer.setFromWarehouse(source);
        transfer.setToWarehouse(destination);
        transfer.setTransferDate(LocalDate.now());
        transfer.setQuantity(new BigDecimal("3"));
        transfer.setStatus("COMPLETED");
        List<StockTransfer> transferRows = new ArrayList<>(List.of(transfer));
        when(transfers.findById(1L)).thenReturn(Optional.of(transfer));
        when(transfers.findAll()).thenReturn(transferRows);
        when(receipts.findAll()).thenReturn(List.of(receipt));
        when(issues.findAll()).thenReturn(List.of());
        when(items.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(items.findById(1L)).thenReturn(Optional.of(item));
        when(items.findAll()).thenReturn(List.of(item));
        when(warehouses.findById(1L)).thenReturn(Optional.of(source));
        when(warehouses.findById(2L)).thenReturn(Optional.of(destination));
        when(warehouses.findAll()).thenReturn(List.of(source, destination));
        when(transfers.save(any(StockTransfer.class))).thenAnswer(invocation -> invocation.getArgument(0));

        inventory.updateTransfer(1L, new Transfer("TRF-1", 1L, 1L, 2L,
                LocalDate.now(), new BigDecimal("5"), "COMPLETED"));

        List<Balance> balances = inventory.balances(null);
        assertEquals(new BigDecimal("5"), balances.stream()
                .filter(balance -> balance.warehouseId().equals(1L)).findFirst().orElseThrow().quantity());
        assertEquals(new BigDecimal("5"), balances.stream()
                .filter(balance -> balance.warehouseId().equals(2L)).findFirst().orElseThrow().quantity());
    }

    @Test
    void deletingIssueRestoresItsQuantityToAvailableBalance() {
        Item item = item(1L);
        Warehouse warehouse = warehouse(1L, "North");
        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptId(1L);
        receipt.setItem(item);
        receipt.setWarehouse(warehouse);
        receipt.setQuantity(new BigDecimal("10"));
        StockIssue issue = new StockIssue();
        issue.setIssueId(1L);
        issue.setItem(item);
        issue.setWarehouse(warehouse);
        issue.setQuantity(new BigDecimal("4"));
        List<StockIssue> issueRows = new ArrayList<>(List.of(issue));
        when(issues.findById(1L)).thenReturn(Optional.of(issue));
        when(issues.findAll()).thenReturn(issueRows);
        when(receipts.findAll()).thenReturn(List.of(receipt));
        when(transfers.findAll()).thenReturn(List.of());
        when(items.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(items.findAll()).thenReturn(List.of(item));
        when(warehouses.findAll()).thenReturn(List.of(warehouse));
        doAnswer(invocation -> {
            issueRows.remove(invocation.getArgument(0));
            return null;
        }).when(issues).delete(issue);

        assertEquals(new BigDecimal("6"), inventory.balances(null).get(0).quantity());
        inventory.deleteIssue(1L);

        assertEquals(new BigDecimal("10"), inventory.balances(null).get(0).quantity());
    }

    private Item item(Long id) {
        Item item = new Item();
        item.setItemId(id);
        item.setItemCode("MAT-1");
        item.setItemName("Material");
        item.setUnit("pcs");
        item.setReorderLevel(BigDecimal.ZERO);
        return item;
    }

    private Warehouse warehouse(Long id, String name) {
        Warehouse warehouse = new Warehouse();
        warehouse.setWarehouseId(id);
        warehouse.setWarehouseName(name);
        warehouse.setWarehouseCode("WH-" + id);
        return warehouse;
    }
}
