package com.codealpha.stocktrading.service;

import com.codealpha.stocktrading.model.Stock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class MarketService {
    private final Map<String, Stock> stocks = new ConcurrentHashMap<>();

    public MarketService() {
        initializeStocks();
    }

    private void initializeStocks() {
        stocks.put("AAPL", new Stock("AAPL", "Apple Inc.", 175.50));
        stocks.put("GOOGL", new Stock("GOOGL", "Alphabet Inc.", 152.30));
        stocks.put("MSFT", new Stock("MSFT", "Microsoft Corp.", 420.15));
        stocks.put("AMZN", new Stock("AMZN", "Amazon.com Inc.", 185.80));
        stocks.put("TSLA", new Stock("TSLA", "Tesla Inc.", 172.90));
        stocks.put("NVDA", new Stock("NVDA", "NVIDIA Corp.", 120.45));
    }

    public Collection<Stock> getAllStocks() {
        return stocks.values();
    }

    public Stock getStock(String ticker) {
        return stocks.get(ticker.toUpperCase());
    }

    @Scheduled(fixedRate = 2000) // Update prices every 2 seconds
    public void updateMarketPrices() {
        for (Stock stock : stocks.values()) {
            double currentPrice = stock.getPrice();
            
            // Generate a random fluctuation between -1.5% and +1.5%
            double changePercent = (Math.random() * 3.0 - 1.5) / 100.0;
            
            // Add a tiny positive drift to simulate general market growth over time
            changePercent += 0.0005;
            
            double newPrice = currentPrice * (1.0 + changePercent);
            
            // Prevent stock price from dropping below $1.00
            if (newPrice < 1.0) {
                newPrice = 1.0;
            }
            
            stock.setPrice(newPrice);
        }
    }
}
