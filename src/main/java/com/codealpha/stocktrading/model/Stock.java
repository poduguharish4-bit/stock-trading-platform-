package com.codealpha.stocktrading.model;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class Stock {
    private String ticker;
    private String name;
    private double price;
    private double priceChange; // Percentage change
    private List<Double> priceHistory;

    public Stock() {
        this.priceHistory = new CopyOnWriteArrayList<>();
    }

    public Stock(String ticker, String name, double initialPrice) {
        this.ticker = ticker;
        this.name = name;
        this.price = initialPrice;
        this.priceChange = 0.0;
        this.priceHistory = new CopyOnWriteArrayList<>();
        this.priceHistory.add(initialPrice);
    }

    public String getTicker() {
        return ticker;
    }

    public void setTicker(String ticker) {
        this.ticker = ticker;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public double getPrice() {
        return price;
    }

    public synchronized void setPrice(double price) {
        double oldPrice = this.price;
        this.price = Math.round(price * 100.0) / 100.0; // Round to 2 decimal places
        if (oldPrice > 0) {
            this.priceChange = Math.round(((this.price - oldPrice) / oldPrice) * 10000.0) / 100.0;
        }
        this.priceHistory.add(this.price);
        
        // Maintain a history limit of 30 data points to prevent unbounded memory growth
        while (this.priceHistory.size() > 30) {
            this.priceHistory.remove(0);
        }
    }

    public double getPriceChange() {
        return priceChange;
    }

    public void setPriceChange(double priceChange) {
        this.priceChange = priceChange;
    }

    public List<Double> getPriceHistory() {
        return priceHistory;
    }

    public void setPriceHistory(List<Double> priceHistory) {
        this.priceHistory = priceHistory;
    }
}
