package com.example.warehouse.controller;

import com.example.warehouse.model.*;
import com.example.warehouse.model.MovementRequests.*;
import com.example.warehouse.repository.*;
import com.example.warehouse.service.InventoryService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:4200")
@RequiredArgsConstructor
public class MovementController {
    private final StockReceiptRepository receipts;
    private final StockIssueRepository issues;
    private final StockTransferRepository transfers;
    private final InventoryService inventory;

    @GetMapping("/stock-receipts") public List<StockReceipt> receipts() { return receipts.findAll(); }
    @GetMapping("/stock-receipts/{id}") public StockReceipt receipt(@PathVariable Long id) { return receipts.findById(id).orElseThrow(() -> missing("Receipt", id)); }
    @PostMapping("/stock-receipts") @ResponseStatus(HttpStatus.CREATED)
    public StockReceipt createReceipt(@Valid @RequestBody Receipt body) { return inventory.createReceipt(body); }
    @PutMapping("/stock-receipts/{id}") public StockReceipt updateReceipt(@PathVariable Long id, @Valid @RequestBody Receipt body) { return inventory.updateReceipt(id, body); }
    @DeleteMapping("/stock-receipts/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReceipt(@PathVariable Long id) { inventory.deleteReceipt(id); }

    @GetMapping("/stock-issues") public List<StockIssue> issues() { return issues.findAll(); }
    @GetMapping("/stock-issues/{id}") public StockIssue issue(@PathVariable Long id) { return issues.findById(id).orElseThrow(() -> missing("Issue", id)); }
    @PostMapping("/stock-issues") @ResponseStatus(HttpStatus.CREATED)
    public StockIssue createIssue(@Valid @RequestBody Issue body) { return inventory.createIssue(body); }
    @PutMapping("/stock-issues/{id}") public StockIssue updateIssue(@PathVariable Long id, @Valid @RequestBody Issue body) { return inventory.updateIssue(id, body); }
    @DeleteMapping("/stock-issues/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteIssue(@PathVariable Long id) { inventory.deleteIssue(id); }

    @GetMapping("/stock-transfers") public List<StockTransfer> transfers() { return transfers.findAll(); }
    @GetMapping("/stock-transfers/{id}") public StockTransfer transfer(@PathVariable Long id) { return transfers.findById(id).orElseThrow(() -> missing("Transfer", id)); }
    @PostMapping("/stock-transfers") @ResponseStatus(HttpStatus.CREATED)
    public StockTransfer createTransfer(@Valid @RequestBody Transfer body) { return inventory.createTransfer(body); }
    @PutMapping("/stock-transfers/{id}") public StockTransfer updateTransfer(@PathVariable Long id, @Valid @RequestBody Transfer body) { return inventory.updateTransfer(id, body); }
    @DeleteMapping("/stock-transfers/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTransfer(@PathVariable Long id) { inventory.deleteTransfer(id); }

    @GetMapping("/inventory/balances") public List<Balance> balances(@RequestParam(required = false) Long warehouseId) {
        return inventory.balances(warehouseId);
    }

    private static EntityNotFoundException missing(String type, Long id) { return new EntityNotFoundException(type + " not found: " + id); }
}
