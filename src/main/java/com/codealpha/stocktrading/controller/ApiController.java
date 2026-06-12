package com.codealpha.stocktrading.controller;

import com.codealpha.stocktrading.model.Stock;
import com.codealpha.stocktrading.model.Transaction;
import com.codealpha.stocktrading.model.User;
import com.codealpha.stocktrading.service.MarketService;
import com.codealpha.stocktrading.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collection;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ApiController {

    private final MarketService marketService;
    private final UserService userService;

    @Autowired
    public ApiController(MarketService marketService, UserService userService) {
        this.marketService = marketService;
        this.userService = userService;
    }

    @GetMapping("/stocks")
    public ResponseEntity<Collection<Stock>> getStocks() {
        return ResponseEntity.ok(marketService.getAllStocks());
    }

    @GetMapping("/portfolio")
    public ResponseEntity<User> getPortfolio() {
        return ResponseEntity.ok(userService.getUser());
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Transaction>> getTransactions() {
        return ResponseEntity.ok(userService.getUser().getTransactions());
    }

    @PostMapping("/trade")
    public ResponseEntity<?> trade(@RequestBody TradeRequest request) {
        try {
            userService.executeTrade(
                request.getTicker(),
                request.getAction(),
                request.getQuantity()
            );
            return ResponseEntity.ok(Map.of("message", "Trade executed successfully."));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Internal server error: " + e.getMessage()));
        }
    }

    @PostMapping("/reset")
    public ResponseEntity<?> reset() {
        try {
            userService.resetPortfolio();
            return ResponseEntity.ok(Map.of("message", "Portfolio reset successfully."));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Error resetting portfolio: " + e.getMessage()));
        }
    }

    public static class TradeRequest {
        private String ticker;
        private String action;
        private int quantity;

        public String getTicker() {
            return ticker;
        }

        public void setTicker(String ticker) {
            this.ticker = ticker;
        }

        public String getAction() {
            return action;
        }

        public void setAction(String action) {
            this.action = action;
        }

        public int getQuantity() {
            return quantity;
        }

        public void setQuantity(int quantity) {
            this.quantity = quantity;
        }
    }
}
