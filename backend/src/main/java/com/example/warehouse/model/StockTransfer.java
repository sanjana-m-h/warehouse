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
@Table(name = "stock_transfers", uniqueConstraints = @UniqueConstraint(columnNames = "transfer_number"))
@Getter @Setter @NoArgsConstructor
public class StockTransfer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long transferId;

    @NotBlank @Size(max = 50)
    @Column(name = "transfer_number", nullable = false, length = 50)
    private String transferNumber;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "item_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Item item;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "from_warehouse_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Warehouse fromWarehouse;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "to_warehouse_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Warehouse toWarehouse;

    @NotNull @Column(name = "transfer_date", nullable = false)
    private LocalDate transferDate;

    @NotNull @DecimalMin(value = "0.001") @Digits(integer = 10, fraction = 3)
    @Column(nullable = false, precision = 13, scale = 3)
    private BigDecimal quantity;

    @NotBlank @Pattern(regexp = "PENDING|COMPLETED|CANCELLED")
    @Column(nullable = false, length = 20)
    private String status = "PENDING";
}
