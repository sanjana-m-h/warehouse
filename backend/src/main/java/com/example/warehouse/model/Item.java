package com.example.warehouse.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "items", uniqueConstraints = @UniqueConstraint(columnNames = "item_code"))
@Getter @Setter @NoArgsConstructor
public class Item {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long itemId;

    @NotBlank @Size(max = 40)
    @Column(name = "item_code", nullable = false, length = 40)
    private String itemCode;

    @NotBlank @Size(max = 120)
    @Column(name = "item_name", nullable = false, length = 120)
    private String itemName;

    @Size(max = 80)
    private String category;

    @NotBlank @Size(max = 20)
    @Column(nullable = false, length = 20)
    private String unit;

    @NotNull @DecimalMin("0.0") @Digits(integer = 10, fraction = 3)
    @Column(name = "reorder_level", nullable = false, precision = 13, scale = 3)
    private java.math.BigDecimal reorderLevel = java.math.BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean active = true;
}
