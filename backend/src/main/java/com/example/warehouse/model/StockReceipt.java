package com.example.warehouse.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "stock_receipts", uniqueConstraints = @UniqueConstraint(columnNames = "receipt_number"))
@Getter @Setter @NoArgsConstructor
public class StockReceipt {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long receiptId;

    @NotBlank @Size(max = 50)
    @Column(name = "receipt_number", nullable = false, length = 50)
    private String receiptNumber;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "item_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Item item;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "warehouse_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Warehouse warehouse;

    @NotNull @Column(name = "receipt_date", nullable = false)
    private LocalDate receiptDate;

    @NotNull @DecimalMin(value = "0.001") @Digits(integer = 10, fraction = 3)
    @Column(nullable = false, precision = 13, scale = 3)
    private BigDecimal quantity;

    @Size(max = 80)
    private String referenceNumber;

    @Size(max = 500)
    private String remarks;
}
