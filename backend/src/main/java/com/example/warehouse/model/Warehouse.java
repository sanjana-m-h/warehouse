package com.example.warehouse.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "warehouses", uniqueConstraints = @UniqueConstraint(columnNames = "warehouse_code"))
@Getter @Setter @NoArgsConstructor
public class Warehouse {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long warehouseId;

    @NotBlank @Size(max = 40)
    @Column(name = "warehouse_code", nullable = false, length = 40)
    private String warehouseCode;

    @NotBlank @Size(max = 120)
    @Column(name = "warehouse_name", nullable = false, length = 120)
    private String warehouseName;

    @Size(max = 200)
    private String address;

    @Size(max = 80)
    private String city;

    @Size(max = 100)
    private String contactPerson;

    @Column(nullable = false)
    private boolean active = true;
}
