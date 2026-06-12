// --- Application State ---
let stocks = [];
let user = { cash: 10000.0, portfolio: {}, transactions: [] };
let selectedStockTicker = "AAPL";
let tradeAction = "BUY"; // BUY or SELL
let stockChart = null;
let allocationChart = null;
let previousPrices = {}; // Store prices to detect up/down changes

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
    initCharts();
    fetchData(true); // Initial fetch
    
    // Poll data every 2 seconds for real-time updates
    setInterval(() => {
        fetchData(false);
    }, 2000);
});

// --- API Calls ---
async function fetchData(isInitial = false) {
    try {
        const [stocksRes, portfolioRes] = await Promise.all([
            fetch("/api/stocks"),
            fetch("/api/portfolio")
        ]);

        if (!stocksRes.ok || !portfolioRes.ok) {
            throw new Error("Failed to fetch market data");
        }

        stocks = await stocksRes.json();
        user = await portfolioRes.json();

        // Sort stocks alphabetically by ticker
        stocks.sort((a, b) => a.ticker.localeCompare(b.ticker));

        updateUI(isInitial);
    } catch (error) {
        console.error("Error updates: ", error);
        showStatus("error", "Error connecting to market feed. Reconnecting...");
    }
}

async function submitTrade() {
    const qtyInput = document.getElementById("trade-quantity");
    const quantity = parseInt(qtyInput.value);
    
    if (isNaN(quantity) || quantity <= 0) {
        showStatus("error", "Please enter a valid quantity greater than 0.");
        return;
    }

    const tradeBtn = document.getElementById("btn-execute-trade");
    tradeBtn.disabled = true;
    tradeBtn.innerText = "Processing...";

    try {
        const response = await fetch("/api/trade", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ticker: selectedStockTicker,
                action: tradeAction,
                quantity: quantity
            })
        });

        const data = await response.json();

        if (response.ok) {
            showStatus("success", `Successfully ordered ${quantity} shares of ${selectedStockTicker}!`);
            qtyInput.value = "1";
            await fetchData(false);
        } else {
            showStatus("error", data.error || "Failed to execute trade.");
        }
    } catch (error) {
        showStatus("error", "Network error occurred. Please try again.");
    } finally {
        tradeBtn.disabled = false;
        updateTradeButtonLabel();
    }
}

async function resetPortfolio() {
    closeResetModal();
    try {
        const response = await fetch("/api/reset", { method: "POST" });
        if (response.ok) {
            showStatus("success", "Portfolio reset successfully! Starting fresh with $10,000.00.");
            selectedStockTicker = "AAPL";
            tradeAction = "BUY";
            document.getElementById("trade-quantity").value = "1";
            previousPrices = {};
            await fetchData(true);
        } else {
            showStatus("error", "Failed to reset portfolio.");
        }
    } catch (error) {
        showStatus("error", "Error resetting portfolio.");
    }
}

// --- UI Rendering ---
function updateUI(isInitial) {
    const selectedStock = stocks.find(s => s.ticker === selectedStockTicker) || stocks[0];
    if (selectedStock && isInitial) {
        selectedStockTicker = selectedStock.ticker;
    }

    renderWatchlist();
    renderSelectedStock(selectedStock);
    renderPortfolioAndAllocation();
    renderTransactions();
    calculateEstimate();
}

function renderWatchlist() {
    const watchlistEl = document.getElementById("market-watchlist");
    if (!watchlistEl) return;

    let html = "";
    stocks.forEach(stock => {
        const price = stock.price;
        const change = stock.priceChange;
        const changeClass = change >= 0 ? "green" : "red";
        const changeSign = change >= 0 ? "+" : "";
        const isSelected = stock.ticker === selectedStockTicker ? "selected" : "";
        
        // Check for price flash
        let flashClass = "";
        if (previousPrices[stock.ticker] !== undefined) {
            if (price > previousPrices[stock.ticker]) {
                flashClass = "flash-up";
            } else if (price < previousPrices[stock.ticker]) {
                flashClass = "flash-down";
            }
        }
        previousPrices[stock.ticker] = price;

        html += `
            <div class="stock-card ${isSelected} ${flashClass}" onclick="selectStock('${stock.ticker}')" data-ticker="${stock.ticker}">
                <div class="stock-card-top">
                    <div class="stock-info">
                        <h4>${stock.ticker}</h4>
                        <span>${stock.name}</span>
                    </div>
                    <span class="stock-change-badge ${changeClass}">${changeSign}${change.toFixed(2)}%</span>
                </div>
                <div class="stock-card-price">$${price.toFixed(2)}</div>
            </div>
        `;
    });

    watchlistEl.innerHTML = html;

    // Clean flash classes after animation finishes (800ms)
    setTimeout(() => {
        document.querySelectorAll(".stock-card").forEach(card => {
            card.classList.remove("flash-up", "flash-down");
        });
    }, 800);
}

function renderSelectedStock(stock) {
    if (!stock) return;

    document.getElementById("selected-stock-symbol").innerText = stock.ticker;
    document.getElementById("selected-stock-name").innerText = stock.name;
    document.getElementById("selected-stock-price").innerText = `$${stock.price.toFixed(2)}`;
    
    const changeEl = document.getElementById("selected-stock-change");
    const changeSign = stock.priceChange >= 0 ? "+" : "";
    changeEl.innerText = `${changeSign}${stock.priceChange.toFixed(2)}%`;
    changeEl.className = `selected-change ${stock.priceChange >= 0 ? "green" : "red"}`;

    // Update Price Detail in Estimator block
    document.getElementById("est-share-price").innerText = `$${stock.price.toFixed(2)}`;

    updateChart(stock);
}

function renderPortfolioAndAllocation() {
    let totalStockValue = 0;
    
    // Calculate total values of holdings
    const holdingsTableBody = document.getElementById("holdings-table-body");
    let holdingsHtml = "";

    const ownedTickers = Object.keys(user.portfolio);

    if (ownedTickers.length === 0) {
        holdingsHtml = `
            <tr>
                <td colspan="6" class="empty-table-state">No stocks in portfolio yet. Buy some stocks to start tracking performance!</td>
            </tr>
        `;
        document.getElementById("allocation-empty").classList.remove("hidden");
    } else {
        document.getElementById("allocation-empty").classList.add("hidden");
        
        ownedTickers.forEach(ticker => {
            const item = user.portfolio[ticker];
            const marketStock = stocks.find(s => s.ticker === ticker);
            const currentPrice = marketStock ? marketStock.price : item.averagePrice;
            const totalValue = item.quantity * currentPrice;
            totalStockValue += totalValue;

            const profitLoss = totalValue - (item.quantity * item.averagePrice);
            const returnPercent = ((currentPrice - item.averagePrice) / item.averagePrice) * 100;

            const plClass = profitLoss > 0 ? "green" : (profitLoss < 0 ? "red" : "neutral");
            const plSign = profitLoss > 0 ? "+" : "";

            holdingsHtml += `
                <tr>
                    <td><span class="table-ticker">${ticker}</span></td>
                    <td>${item.quantity}</td>
                    <td>$${item.averagePrice.toFixed(2)}</td>
                    <td>$${currentPrice.toFixed(2)}</td>
                    <td><strong>$${totalValue.toFixed(2)}</strong></td>
                    <td>
                        <span class="table-profit-loss ${plClass}">
                            ${plSign}$${profitLoss.toFixed(2)} (${plSign}${returnPercent.toFixed(2)}%)
                        </span>
                    </td>
                </tr>
            `;
        });
    }

    holdingsTableBody.innerHTML = holdingsHtml;

    // Net Worth Calculations
    const netWorth = user.cash + totalStockValue;
    const initialFunds = 10000.0;
    const totalReturn = netWorth - initialFunds;
    const totalReturnPercent = (totalReturn / initialFunds) * 100;

    document.getElementById("net-worth").innerText = `$${netWorth.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    document.getElementById("cash-balance").innerText = `$${user.cash.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

    const returnEl = document.getElementById("total-return");
    const retSign = totalReturn >= 0 ? "+" : "";
    returnEl.innerText = `${retSign}$${totalReturn.toFixed(2)} (${retSign}${totalReturnPercent.toFixed(2)}%)`;
    returnEl.className = `stat-value ${totalReturn > 0 ? "green" : (totalReturn < 0 ? "red" : "neutral")}`;

    updateAllocationChart(user.cash, totalStockValue);
}

function renderTransactions() {
    const logEl = document.getElementById("transactions-log");
    if (!logEl) return;

    if (user.transactions.length === 0) {
        logEl.innerHTML = `<div class="empty-state">No transaction logs available</div>`;
        return;
    }

    let html = "";
    user.transactions.forEach(tx => {
        const date = new Date(tx.timestamp);
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const total = tx.quantity * tx.price;
        const typeClass = tx.type.toLowerCase() === "buy" ? "buy" : "sell";

        html += `
            <div class="log-item">
                <div class="log-left">
                    <span class="log-badge ${typeClass}">${tx.type}</span>
                    <div class="log-details">
                        <span class="log-ticker">${tx.ticker}</span>
                        <span class="log-time">${timeStr}</span>
                    </div>
                </div>
                <div class="log-right">
                    <span class="log-shares">${tx.quantity} shares @ $${tx.price.toFixed(2)}</span>
                    <span class="log-cost">$${total.toFixed(2)}</span>
                </div>
            </div>
        `;
    });

    logEl.innerHTML = html;
}

// --- Trading Controls ---
function selectStock(ticker) {
    selectedStockTicker = ticker;
    
    // Update selected class in watchlist UI instantly
    document.querySelectorAll(".stock-card").forEach(card => {
        if (card.getAttribute("data-ticker") === ticker) {
            card.classList.add("selected");
        } else {
            card.classList.remove("selected");
        }
    });

    const stock = stocks.find(s => s.ticker === ticker);
    renderSelectedStock(stock);
    calculateEstimate();
}

function setTradeAction(action) {
    tradeAction = action;
    
    const buyBtn = document.getElementById("btn-buy-type");
    const sellBtn = document.getElementById("btn-sell-type");
    
    if (action === "BUY") {
        buyBtn.classList.add("active");
        sellBtn.classList.remove("active");
    } else {
        buyBtn.classList.remove("active");
        sellBtn.classList.add("active");
    }

    updateTradeButtonLabel();
    calculateEstimate();
}

function updateTradeButtonLabel() {
    const executeBtn = document.getElementById("btn-execute-trade");
    executeBtn.className = `execute-btn ${tradeAction.toLowerCase()}`;
    executeBtn.innerText = `Submit ${tradeAction} Order`;
}

function adjustQty(amount) {
    const qtyInput = document.getElementById("trade-quantity");
    let current = parseInt(qtyInput.value) || 0;
    current = Math.max(1, current + amount);
    qtyInput.value = current;
    calculateEstimate();
}

function setQuickQty(qty) {
    document.getElementById("trade-quantity").value = qty;
    calculateEstimate();
}

function setMaxQty() {
    const stock = stocks.find(s => s.ticker === selectedStockTicker);
    if (!stock) return;

    let maxQty = 0;
    if (tradeAction === "BUY") {
        maxQty = Math.floor(user.cash / stock.price);
    } else {
        const holding = user.portfolio[selectedStockTicker];
        maxQty = holding ? holding.quantity : 0;
    }

    document.getElementById("trade-quantity").value = Math.max(1, maxQty);
    calculateEstimate();
}

function calculateEstimate() {
    const qtyInput = document.getElementById("trade-quantity");
    const quantity = parseInt(qtyInput.value) || 0;
    const stock = stocks.find(s => s.ticker === selectedStockTicker);
    
    if (!stock) return;

    const total = quantity * stock.price;

    document.getElementById("est-type-label").innerText = tradeAction === "BUY" ? "Estimated Cost:" : "Estimated Proceeds:";
    document.getElementById("est-total-cost").innerText = `$${total.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

// --- Charting Engine (Chart.js) ---
function initCharts() {
    // 1. Stock Price History Chart
    const ctx = document.getElementById('stockChart').getContext('2d');
    
    // Create standard line gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(79, 70, 229, 0.2)');
    gradient.addColorStop(1, 'rgba(79, 70, 229, 0.0)');

    stockChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array(30).fill(''), // Placeholders for rolling ticks
            datasets: [{
                label: 'Price',
                data: [],
                borderColor: '#818cf8',
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 5,
                fill: true,
                backgroundColor: gradient,
                tension: 0.15
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    titleColor: '#9ca3af',
                    bodyColor: '#f3f4f6',
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return `Price: $${context.parsed.y.toFixed(2)}`;
                        }
                    }
                }
            },
            scales: {
                x: { display: false },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.04)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#9ca3af',
                        font: { family: 'Outfit', size: 10 },
                        callback: function(value) { return '$' + value; }
                    }
                }
            }
        }
    });

    // 2. Asset Allocation Chart
    const actx = document.getElementById('allocationChart').getContext('2d');
    allocationChart = new Chart(actx, {
        type: 'doughnut',
        data: {
            labels: ['Cash', 'Stocks'],
            datasets: [{
                data: [10000, 0],
                backgroundColor: [
                    'rgba(129, 140, 248, 0.75)', // Indigo
                    'rgba(16, 185, 129, 0.75)'   // Emerald Green
                ],
                borderColor: 'rgba(18, 20, 38, 0.8)',
                borderWidth: 2,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#9ca3af',
                        font: { family: 'Outfit', size: 11 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed;
                            return ` ${context.label}: $${value.toFixed(2)}`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

function updateChart(stock) {
    if (!stockChart || !stock) return;

    const history = stock.priceHistory || [];
    
    // Update chart labels count to match history size
    stockChart.data.labels = Array(history.length).fill('');
    stockChart.data.datasets[0].data = history;

    // Adjust theme color dynamically depending on stock direction
    const isUp = stock.priceChange >= 0;
    const accentColor = isUp ? '#10b981' : '#ef4444';
    
    stockChart.data.datasets[0].borderColor = accentColor;
    
    // Create new linear gradient matching color
    const ctx = document.getElementById('stockChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    if (isUp) {
        gradient.addColorStop(0, 'rgba(16, 185, 129, 0.15)');
        gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
    } else {
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.15)');
        gradient.addColorStop(1, 'rgba(239, 68, 68, 0.0)');
    }
    
    stockChart.data.datasets[0].backgroundColor = gradient;
    stockChart.update('none'); // Update without full recalculation transition for smooth updates
}

function updateAllocationChart(cash, stocksValue) {
    if (!allocationChart) return;

    // Prepare granular list of assets: Cash + individual stock values
    const labels = ['Cash'];
    const data = [cash];
    const colors = ['rgba(129, 140, 248, 0.7)']; // Initial cash color

    // Preset color list for stocks
    const stockColors = [
        'rgba(16, 185, 129, 0.7)',  // Emerald
        'rgba(245, 158, 11, 0.7)',  // Amber
        'rgba(239, 68, 68, 0.7)',   // Rose
        'rgba(59, 130, 246, 0.7)',  // Blue
        'rgba(236, 72, 153, 0.7)',  // Pink
        'rgba(168, 85, 247, 0.7)'   // Purple
    ];

    let colorIdx = 0;
    Object.keys(user.portfolio).forEach(ticker => {
        const item = user.portfolio[ticker];
        const marketStock = stocks.find(s => s.ticker === ticker);
        const price = marketStock ? marketStock.price : item.averagePrice;
        const total = item.quantity * price;

        labels.push(ticker);
        data.push(total);
        colors.push(stockColors[colorIdx % stockColors.length]);
        colorIdx++;
    });

    allocationChart.data.labels = labels;
    allocationChart.data.datasets[0].data = data;
    allocationChart.data.datasets[0].backgroundColor = colors;
    allocationChart.update();
}

// --- Utility Helpers ---
function showStatus(type, text) {
    const banner = document.getElementById("trade-message");
    if (!banner) return;

    banner.innerText = text;
    banner.className = `message-banner ${type}`;
    
    // Auto fadeout after 4 seconds
    setTimeout(() => {
        if (banner.innerText === text) {
            banner.className = "message-banner hidden";
        }
    }, 4000);
}

function confirmReset() {
    document.getElementById("reset-modal").classList.remove("hidden");
}

function closeResetModal() {
    document.getElementById("reset-modal").classList.add("hidden");
}
