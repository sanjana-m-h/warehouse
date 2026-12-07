package com.example.warehouse.repository;

import com.example.warehouse.model.StockIssue;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockIssueRepository extends JpaRepository<StockIssue, Long> {}
