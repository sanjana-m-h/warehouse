package com.example.warehouse.repository;

import com.example.warehouse.model.StockReceipt;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockReceiptRepository extends JpaRepository<StockReceipt, Long> {}
