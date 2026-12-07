package com.example.warehouse.controller;

import com.example.warehouse.model.Item;
import com.example.warehouse.model.Warehouse;
import com.example.warehouse.repository.ItemRepository;
import com.example.warehouse.repository.WarehouseRepository;
import com.example.warehouse.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:4200")
@RequiredArgsConstructor
public class MasterController {
    private final ItemRepository items;
    private final WarehouseRepository warehouses;
    private final InventoryService inventory;

    @GetMapping("/items") public List<Item> items() { return items.findAll(); }
    @GetMapping("/items/{id}") public Item item(@PathVariable Long id) { return items.findById(id).orElseThrow(() -> missing("Item", id)); }
    @PostMapping("/items") @ResponseStatus(HttpStatus.CREATED)
    public Item createItem(@Valid @RequestBody Item item) { item.setItemId(null); return items.save(item); }
    @PutMapping("/items/{id}") public Item updateItem(@PathVariable Long id, @Valid @RequestBody Item body) {
        Item current = item(id);
        current.setItemCode(body.getItemCode()); current.setItemName(body.getItemName());
        current.setCategory(body.getCategory()); current.setUnit(body.getUnit());
        current.setReorderLevel(body.getReorderLevel()); current.setActive(body.isActive());
        return items.save(current);
    }
    @DeleteMapping("/items/{id}") public void deleteItem(@PathVariable Long id) {
        item(id); inventory.validateItemDelete(id); items.deleteById(id);
    }

    @GetMapping("/warehouses") public List<Warehouse> warehouses() { return warehouses.findAll(); }
    @GetMapping("/warehouses/{id}") public Warehouse warehouse(@PathVariable Long id) { return warehouses.findById(id).orElseThrow(() -> missing("Warehouse", id)); }
    @PostMapping("/warehouses") @ResponseStatus(HttpStatus.CREATED)
    public Warehouse createWarehouse(@Valid @RequestBody Warehouse body) { body.setWarehouseId(null); return warehouses.save(body); }
    @PutMapping("/warehouses/{id}") public Warehouse updateWarehouse(@PathVariable Long id, @Valid @RequestBody Warehouse body) {
        Warehouse current = warehouse(id);
        current.setWarehouseCode(body.getWarehouseCode()); current.setWarehouseName(body.getWarehouseName());
        current.setAddress(body.getAddress()); current.setCity(body.getCity());
        current.setContactPerson(body.getContactPerson()); current.setActive(body.isActive());
        return warehouses.save(current);
    }
    @DeleteMapping("/warehouses/{id}") public void deleteWarehouse(@PathVariable Long id) {
        warehouse(id); inventory.validateWarehouseDelete(id); warehouses.deleteById(id);
    }

    private static EntityNotFoundException missing(String type, Long id) {
        return new EntityNotFoundException(type + " not found: " + id);
    }
}
