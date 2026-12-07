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
@Table(name = "stock_issues", uniqueConstraints = @UniqueConstraint(columnNames = "issue_number"))
@Getter @Setter @NoArgsConstructor
public class StockIssue {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long issueId;

    @NotBlank @Size(max = 50)
    @Column(name = "issue_number", nullable = false, length = 50)
    private String issueNumber;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "item_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Item item;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "warehouse_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Warehouse warehouse;

    @NotNull @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @NotNull @DecimalMin(value = "0.001") @Digits(integer = 10, fraction = 3)
    @Column(nullable = false, precision = 13, scale = 3)
    private BigDecimal quantity;

    @NotBlank @Size(max = 100)
    @Column(name = "issued_to", nullable = false, length = 100)
    private String issuedTo;

    @NotBlank @Size(max = 160)
    @Column(nullable = false, length = 160)
    private String purpose;
}
