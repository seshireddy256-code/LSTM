/**
 * Chart Renderer - Handles Chart.js instance rendering and visual overlays
 */

class ChartRenderer {
    constructor() {
        this.charts = {};
    }

    /**
     * Render or update Main Stock Price & LSTM Prediction Chart
     */
    renderMainChart(canvasId, historicalData, forecastData, indicators, overlays) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        const histDates = historicalData.map(d => d.date);
        const histPrices = historicalData.map(d => d.close);

        const allDates = [...histDates, ...forecastData.dates];

        // Pad historical arrays for alignment
        const paddedHistPrices = [...histPrices, ...new Array(forecastData.dates.length).fill(null)];

        // Pad forecast arrays (connect from last historical price point)
        const lastHistPrice = histPrices[histPrices.length - 1];
        const paddedForecast = [...new Array(histPrices.length - 1).fill(null), lastHistPrice, ...forecastData.forecast];
        const paddedUpper = [...new Array(histPrices.length - 1).fill(null), lastHistPrice, ...forecastData.upperBand];
        const paddedLower = [...new Array(histPrices.length - 1).fill(null), lastHistPrice, ...forecastData.lowerBand];

        // EMA overlays
        const paddedEMA20 = overlays.ema ? [...indicators.ema20, ...new Array(forecastData.dates.length).fill(null)] : [];
        const paddedEMA50 = overlays.ema ? [...indicators.ema50, ...new Array(forecastData.dates.length).fill(null)] : [];

        // Build Datasets
        const datasets = [];

        // 1. Confidence interval band (Shaded region between lower and upper)
        if (overlays.confidence) {
            datasets.push({
                label: '95% Upper Bound',
                data: paddedUpper,
                borderColor: 'transparent',
                backgroundColor: 'rgba(157, 78, 221, 0.15)',
                fill: '+1', // fill down to lower band
                pointRadius: 0,
                tension: 0.3
            });
            datasets.push({
                label: '95% Lower Bound',
                data: paddedLower,
                borderColor: 'transparent',
                backgroundColor: 'transparent',
                fill: false,
                pointRadius: 0,
                tension: 0.3
            });
        }

        // 2. Historical Price Line
        datasets.push({
            label: 'Historical Close',
            data: paddedHistPrices,
            borderColor: '#00f2fe',
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            tension: 0.2
        });

        // 3. LSTM Forecast Line
        datasets.push({
            label: 'LSTM Forecast',
            data: paddedForecast,
            borderColor: '#00e676',
            borderWidth: 3,
            borderDash: [6, 4],
            pointRadius: 2,
            pointBackgroundColor: '#00e676',
            tension: 0.3
        });

        // 4. EMA Overlays
        if (overlays.ema) {
            datasets.push({
                label: 'EMA 20',
                data: paddedEMA20,
                borderColor: '#ffb703',
                borderWidth: 1.5,
                pointRadius: 0,
                tension: 0.2
            });
            datasets.push({
                label: 'EMA 50',
                data: paddedEMA50,
                borderColor: '#ff4d6d',
                borderWidth: 1.5,
                pointRadius: 0,
                tension: 0.2
            });
        }

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: allDates,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0e1526',
                        titleColor: '#00f2fe',
                        borderColor: 'rgba(0, 242, 254, 0.3)',
                        borderWidth: 1,
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                if (context.raw === null || context.dataset.label.includes('Bound')) return null;
                                return `${context.dataset.label}: $${context.raw}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.04)' },
                        ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } }
                    },
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.04)' },
                        ticks: {
                            color: '#94a3b8',
                            font: { family: 'JetBrains Mono', size: 11 },
                            callback: value => '$' + value
                        }
                    }
                }
            }
        });
    }

    /**
     * Render RSI Technical Indicator Chart
     */
    renderRSIChart(canvasId, historicalData, indicators) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (this.charts[canvasId]) this.charts[canvasId].destroy();

        const dates = historicalData.map(d => d.date);

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [
                    {
                        label: 'RSI (14)',
                        data: indicators.rsi,
                        borderColor: '#00f2fe',
                        borderWidth: 2,
                        pointRadius: 0,
                        tension: 0.2
                    },
                    {
                        label: 'Overbought (70)',
                        data: new Array(dates.length).fill(70),
                        borderColor: 'rgba(255, 77, 109, 0.5)',
                        borderWidth: 1,
                        borderDash: [4, 4],
                        pointRadius: 0
                    },
                    {
                        label: 'Oversold (30)',
                        data: new Array(dates.length).fill(30),
                        borderColor: 'rgba(0, 230, 118, 0.5)',
                        borderWidth: 1,
                        borderDash: [4, 4],
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { display: false }, grid: { color: 'rgba(255,255,255,0.03)' } },
                    y: {
                        min: 0, max: 100,
                        ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono', size: 10 } },
                        grid: { color: 'rgba(255,255,255,0.04)' }
                    }
                }
            }
        });
    }

    /**
     * Render MACD Indicator Chart
     */
    renderMACDChart(canvasId, historicalData, indicators) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (this.charts[canvasId]) this.charts[canvasId].destroy();

        const dates = historicalData.map(d => d.date);
        const histColors = indicators.macd.histogram.map(v => v >= 0 ? 'rgba(0, 230, 118, 0.7)' : 'rgba(255, 77, 109, 0.7)');

        this.charts[canvasId] = new Chart(ctx, {
            data: {
                labels: dates,
                datasets: [
                    {
                        type: 'bar',
                        label: 'Histogram',
                        data: indicators.macd.histogram,
                        backgroundColor: histColors,
                        borderRadius: 2
                    },
                    {
                        type: 'line',
                        label: 'MACD Line',
                        data: indicators.macd.macdLine,
                        borderColor: '#00f2fe',
                        borderWidth: 1.5,
                        pointRadius: 0
                    },
                    {
                        type: 'line',
                        label: 'Signal Line',
                        data: indicators.macd.signalLine,
                        borderColor: '#ffb703',
                        borderWidth: 1.5,
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { display: false }, grid: { color: 'rgba(255,255,255,0.03)' } },
                    y: {
                        ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono', size: 10 } },
                        grid: { color: 'rgba(255,255,255,0.04)' }
                    }
                }
            }
        });
    }

    /**
     * Render Training & Validation Loss Chart over Epochs
     */
    renderLossChart(canvasId, trainLoss, valLoss) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (this.charts[canvasId]) this.charts[canvasId].destroy();

        const epochs = Array.from({ length: trainLoss.length }, (_, i) => `Epoch ${i + 1}`);

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: epochs,
                datasets: [
                    {
                        label: 'Train Loss (MSE)',
                        data: trainLoss,
                        borderColor: '#00f2fe',
                        borderWidth: 2,
                        pointRadius: 0,
                        tension: 0.3
                    },
                    {
                        label: 'Val Loss (MSE)',
                        data: valLoss,
                        borderColor: '#9d4edd',
                        borderWidth: 2,
                        borderDash: [4, 4],
                        pointRadius: 0,
                        tension: 0.3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, labels: { color: '#94a3b8' } } },
                scales: {
                    x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.03)' } },
                    y: { ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } }
                }
            }
        });
    }

    /**
     * Render Feature Importance Bar Chart
     */
    renderFeatureChart(canvasId, features, weights) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (this.charts[canvasId]) this.charts[canvasId].destroy();

        this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: features,
                datasets: [{
                    label: 'Attention Weight',
                    data: weights,
                    backgroundColor: [
                        '#00f2fe', '#00e676', '#9d4edd', '#ffb703', '#ff4d6d', '#4facfe'
                    ],
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
                    y: { ticks: { color: '#f1f5f9', font: { size: 11 } }, grid: { display: false } }
                }
            }
        });
    }
}

window.chartRenderer = new ChartRenderer();
