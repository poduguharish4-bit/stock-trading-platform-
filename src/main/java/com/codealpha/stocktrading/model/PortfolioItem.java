package com.codealpha.stocktrading.model;

public class PortfolioItem {
    private String ticker;
    private int quantity;
    private double averagePrice;

    public PortfolioItem() {}

    public PortfolioItem(String ticker, int quantity, double averagePrice) {
        this.ticker = ticker;
        this.quantity = quantity;
        this.averagePrice = Math.round(averagePrice * 100.0) / 100.0;
    }

    public String getTicker() {
        return ticker;
    }

    public void setTicker(String ticker) {
        this.ticker = ticker;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public double getAveragePrice() {
        return averagePrice;
    }

    public void setAveragePrice(double averagePrice) {
        this.averagePrice = Math.round(averagePrice * 100.0) / 100.0;
    }
}
