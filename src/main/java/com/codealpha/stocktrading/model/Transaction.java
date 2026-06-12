package com.codealpha.stocktrading.model;

import java.util.UUID;

public class Transaction {
    private String id;
    private String ticker;
    private String type; // BUY or SELL
    private int quantity;
    private double price;
    private long timestamp;

    public Transaction() {
        this.id = UUID.randomUUID().toString();
        this.timestamp = System.currentTimeMillis();
    }

    public Transaction(String ticker, String type, int quantity, double price) {
        this.id = UUID.randomUUID().toString();
        this.ticker = ticker;
        this.type = type;
        this.quantity = quantity;
        this.price = Math.round(price * 100.0) / 100.0;
        this.timestamp = System.currentTimeMillis();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTicker() {
        return ticker;
    }

    public void setTicker(String ticker) {
        this.ticker = ticker;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }
}
