package com.codealpha.stocktrading.service;

import com.codealpha.stocktrading.model.PortfolioItem;
import com.codealpha.stocktrading.model.Stock;
import com.codealpha.stocktrading.model.Transaction;
import com.codealpha.stocktrading.model.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class UserService {
    private final StorageService storageService;
    private final MarketService marketService;
    private User currentUser;

    @Autowired
    public UserService(StorageService storageService, MarketService marketService) {
        this.storageService = storageService;
        this.marketService = marketService;
        this.currentUser = storageService.loadUser();
    }

    public synchronized User getUser() {
        return currentUser;
    }

    public synchronized void executeTrade(String ticker, String action, int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero.");
        }

        Stock stock = marketService.getStock(ticker);
        if (stock == null) {
            throw new IllegalArgumentException("Stock with ticker " + ticker + " not found.");
        }

        double price = stock.getPrice();

        if ("BUY".equalsIgnoreCase(action)) {
            double totalCost = price * quantity;
            if (currentUser.getCash() < totalCost) {
                throw new IllegalStateException("Insufficient funds to complete transaction. Required: $" 
                    + String.format("%.2f", totalCost) + ", Available: $" + String.format("%.2f", currentUser.getCash()));
            }

            // Deduct cash
            currentUser.setCash(currentUser.getCash() - totalCost);

            // Update portfolio
            Map<String, PortfolioItem> portfolio = currentUser.getPortfolio();
            if (portfolio.containsKey(ticker)) {
                PortfolioItem item = portfolio.get(ticker);
                int oldQty = item.getQuantity();
                double oldAvg = item.getAveragePrice();
                int newQty = oldQty + quantity;
                double newAvg = ((oldQty * oldAvg) + (quantity * price)) / newQty;

                item.setQuantity(newQty);
                item.setAveragePrice(newAvg);
            } else {
                portfolio.put(ticker, new PortfolioItem(ticker, quantity, price));
            }

            // Record transaction (Prepend for latest first)
            currentUser.getTransactions().add(0, new Transaction(ticker, "BUY", quantity, price));

        } else if ("SELL".equalsIgnoreCase(action)) {
            Map<String, PortfolioItem> portfolio = currentUser.getPortfolio();
            if (!portfolio.containsKey(ticker) || portfolio.get(ticker).getQuantity() < quantity) {
                int owned = portfolio.containsKey(ticker) ? portfolio.get(ticker).getQuantity() : 0;
                throw new IllegalStateException("Insufficient shares of " + ticker + " to complete sale. Owned: " 
                    + owned + ", Attempted Sell: " + quantity);
            }

            PortfolioItem item = portfolio.get(ticker);
            double totalYield = price * quantity;

            // Add cash
            currentUser.setCash(currentUser.getCash() + totalYield);

            // Update portfolio
            int remainingQty = item.getQuantity() - quantity;
            if (remainingQty == 0) {
                portfolio.remove(ticker);
            } else {
                item.setQuantity(remainingQty);
            }

            // Record transaction (Prepend for latest first)
            currentUser.getTransactions().add(0, new Transaction(ticker, "SELL", quantity, price));

        } else {
            throw new IllegalArgumentException("Invalid trade action: " + action + ". Must be BUY or SELL.");
        }

        // Persist changes
        storageService.saveUser(currentUser);
    }

    public synchronized void resetPortfolio() {
        this.currentUser = new User(10000.0);
        storageService.saveUser(currentUser);
    }
}
