package com.codealpha.stocktrading.model;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class User {
    private double cash;
    private Map<String, PortfolioItem> portfolio;
    private List<Transaction> transactions;

    public User() {
        this.cash = 10000.0; // Starting cash: $10,000
        this.portfolio = new HashMap<>();
        this.transactions = new ArrayList<>();
    }

    public User(double initialCash) {
        this.cash = initialCash;
        this.portfolio = new HashMap<>();
        this.transactions = new ArrayList<>();
    }

    public double getCash() {
        return cash;
    }

    public void setCash(double cash) {
        this.cash = Math.round(cash * 100.0) / 100.0;
    }

    public Map<String, PortfolioItem> getPortfolio() {
        return portfolio;
    }

    public void setPortfolio(Map<String, PortfolioItem> portfolio) {
        this.portfolio = portfolio;
    }

    public List<Transaction> getTransactions() {
        return transactions;
    }

    public void setTransactions(List<Transaction> transactions) {
        this.transactions = transactions;
    }
}
