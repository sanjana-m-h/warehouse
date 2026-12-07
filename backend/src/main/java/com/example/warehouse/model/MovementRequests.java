package com.example.warehouse.model;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public final class MovementRequests {
    private MovementRequests() {}

    public record Receipt(
            @NotBlank @Size(max = 50) String receiptNumber,
            @NotNull @Positive Long itemId,
            @NotNull @Positive Long warehouseId,
            @NotNull LocalDate receiptDate,
            @NotNull @DecimalMin("0.001") @Digits(integer = 10, fraction = 3) BigDecimal quantity,
            @Size(max = 80) String referenceNumber,
            @Size(max = 500) String remarks) {}

    public record Issue(
            @NotBlank @Size(max = 50) String issueNumber,
            @NotNull @Positive Long itemId,
            @NotNull @Positive Long warehouseId,
            @NotNull LocalDate issueDate,
            @NotNull @DecimalMin("0.001") @Digits(integer = 10, fraction = 3) BigDecimal quantity,
            @NotBlank @Size(max = 100) String issuedTo,
            @NotBlank @Size(max = 160) String purpose) {}

    public record Transfer(
            @NotBlank @Size(max = 50) String transferNumber,
            @NotNull @Positive Long itemId,
            @NotNull @Positive Long fromWarehouseId,
            @NotNull @Positive Long toWarehouseId,
            @NotNull LocalDate transferDate,
            @NotNull @DecimalMin("0.001") @Digits(integer = 10, fraction = 3) BigDecimal quantity,
            @NotBlank @Pattern(regexp = "PENDING|COMPLETED|CANCELLED") String status) {}

    public record Balance(Long itemId, String itemCode, String itemName, String unit,
                          Long warehouseId, String warehouseName, BigDecimal quantity,
                          BigDecimal reorderLevel) {}
}
