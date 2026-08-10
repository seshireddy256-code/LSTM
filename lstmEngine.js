/**
 * LSTM Financial Simulation Engine & Technical Indicator Calculator
 */

class LSTMEngine {
    constructor() {
        this.presetPrices = {
            NVDA: { base: 128.50, vol: 0.025, drift: 0.0012, name: 'NVIDIA Corp' },
            AAPL: { base: 224.30, vol: 0.015, drift: 0.0008, name: 'Apple Inc' },
            TSLA: { base: 248.10, vol: 0.038, drift: 0.0005, name: 'Tesla Motors' },
            MSFT: { base: 442.20, vol: 0.014, drift: 0.0009, name: 'Microsoft Corp' },
            BTCUSD: { base: 64250.00, vol: 0.045, drift: 0.0025, name: 'Bitcoin / USD' },
            SPY: { base: 552.40, vol: 0.009, drift: 0.0006, name: 'S&P 500 ETF' }
        };
    }

    /**
     * Generate realistic historical stock prices based on geometric Brownian motion + scenario adjustments
     */
    generateHistoricalData(ticker = 'NVDA', scenario = 'volatile', days = 120) {
        const config = this.presetPrices[ticker] || this.presetPrices.NVDA;
        let price = config.base * 0.85; // start slightly earlier
        let vol = config.vol;
        let drift = config.drift;

        if (scenario === 'bullish') drift *= 2.5;
        if (scenario === 'bearish') drift = -Math.abs(drift) * 2.0;
        if (scenario === 'volatile') vol *= 1.8;
        if (scenario === 'recovery') drift = -0.001;

        const data = [];
        const dates = [];
        const now = new Date();

        for (let i = days; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            dates.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

            if (scenario === 'recovery' && i < days / 2) {
                drift = Math.abs(config.drift) * 2.8; // V-shape turnaround halfway
            }

            // Pseudo random walk with seed stability
            const rand = Math.sin(i * 9999 + ticker.charCodeAt(0)) * 0.8 + Math.cos(i * 333) * 0.2;
            const changePct = drift + rand * vol;
            price = Math.max(1.0, price * (1 + changePct));
            
            // Random high/low/volume
            const open = price * (1 + (Math.sin(i) * 0.004));
            const high = Math.max(price, open) * (1 + Math.abs(Math.cos(i) * 0.008));
            const low = Math.min(price, open) * (1 - Math.abs(Math.sin(i) * 0.008));
            const volume = Math.floor(1000000 + Math.abs(Math.sin(i * 12)) * 5000000);

            data.push({
                date: dates[dates.length - 1],
                close: parseFloat(price.toFixed(2)),
                open: parseFloat(open.toFixed(2)),
                high: parseFloat(high.toFixed(2)),
                low: parseFloat(low.toFixed(2)),
                volume: volume
            });
        }

        return data;
    }

    /**
     * Run simulated LSTM Forward Pass Prediction
     */
    predict(historicalData, hyperparameters) {
        const { lookback, horizon, units, layers, dropout, epochs } = hyperparameters;
        const lastPrice = historicalData[historicalData.length - 1].close;
        
        // Calculate recent momentum and volatility over lookback window
        const windowData = historicalData.slice(-lookback);
        let returnSum = 0;
        for (let i = 1; i < windowData.length; i++) {
            returnSum += (windowData[i].close - windowData[i - 1].close) / windowData[i - 1].close;
        }
        const avgReturn = returnSum / (windowData.length - 1);
        
        // Model capacity effect: higher units & layers fit non-linear drift more effectively
        const modelCapacityFactor = Math.min(1.2, (units / 128) * (layers / 2));
        const predictedDrift = avgReturn * modelCapacityFactor;

        const forecast = [];
        const upperBand = [];
        const lowerBand = [];
        const dates = [];

        let currentPrice = lastPrice;
        const baseDate = new Date();

        for (let step = 1; step <= horizon; step++) {
            const d = new Date(baseDate);
            d.setDate(d.getDate() + step);
            dates.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

            // Dampened neural projection trajectory
            const noise = Math.sin(step * 1.5) * 0.005;
            const stepReturn = predictedDrift * Math.exp(-step * 0.02) + noise;
            currentPrice = currentPrice * (1 + stepReturn);
            
            // Monte Carlo Dropout Uncertainty Bounds (increases with step horizon and dropout rate)
            const sigma = (0.01 + dropout * 0.03 + (step / horizon) * 0.025) * currentPrice;

            forecast.push(parseFloat(currentPrice.toFixed(2)));
            upperBand.push(parseFloat((currentPrice + 1.96 * sigma).toFixed(2)));
            lowerBand.push(parseFloat((currentPrice - 1.96 * sigma).toFixed(2)));
        }

        // Generate synthetic training loss curve
        const trainLoss = [];
        const valLoss = [];
        let curTrain = 0.08 / (layers * 0.8);
        let curVal = 0.09 / (layers * 0.8);

        for (let ep = 1; ep <= epochs; ep++) {
            curTrain *= 0.94 + Math.random() * 0.02;
            curVal *= 0.945 + Math.random() * 0.025;
            if (ep > epochs * 0.7 && dropout < 0.1) {
                curVal += 0.0003; // Overfitting simulation if low dropout
            }
            trainLoss.push(parseFloat(curTrain.toFixed(5)));
            valLoss.push(parseFloat(curVal.toFixed(5)));
        }

        // Feature Importance / Attention Weights
        const features = ['Close Price', 'Volume', 'RSI (14)', 'MACD Hist', 'Volatility', 'Sentiment Score'];
        const weights = [0.38, 0.18, 0.15, 0.12, 0.09, 0.08];

        return {
            forecast,
            upperBand,
            lowerBand,
            dates,
            trainLoss,
            valLoss,
            features,
            weights
        };
    }

    /**
     * Compute Technical Indicators: RSI, MACD, EMA, Bollinger
     */
    calculateIndicators(data) {
        const prices = data.map(d => d.close);
        
        // 1. EMA (20 & 50)
        const ema20 = this.calcEMA(prices, 20);
        const ema50 = this.calcEMA(prices, 50);

        // 2. RSI (14)
        const rsi = this.calcRSI(prices, 14);

        // 3. MACD (12, 26, 9)
        const macd = this.calcMACD(prices);

        // 4. Bollinger Bands (20, 2)
        const bollinger = this.calcBollingerBands(prices, 20, 2);

        return { ema20, ema50, rsi, macd, bollinger };
    }

    calcEMA(prices, period) {
        const k = 2 / (period + 1);
        const ema = [prices[0]];
        for (let i = 1; i < prices.length; i++) {
            ema.push(prices[i] * k + ema[i - 1] * (1 - k));
        }
        return ema.map(v => parseFloat(v.toFixed(2)));
    }

    calcRSI(prices, period = 14) {
        const rsi = new Array(prices.length).fill(50);
        let gains = 0, losses = 0;

        for (let i = 1; i <= period; i++) {
            const diff = prices[i] - prices[i - 1];
            if (diff >= 0) gains += diff;
            else losses -= diff;
        }

        let avgGain = gains / period;
        let avgLoss = losses / period;

        for (let i = period + 1; i < prices.length; i++) {
            const diff = prices[i] - prices[i - 1];
            if (diff >= 0) {
                avgGain = (avgGain * 13 + diff) / 14;
                avgLoss = (avgLoss * 13) / 14;
            } else {
                avgGain = (avgGain * 13) / 14;
                avgLoss = (avgLoss * 13 - diff) / 14;
            }
            const rs = avgGain / (avgLoss || 1e-5);
            rsi[i] = parseFloat((100 - (100 / (1 + rs))).toFixed(2));
        }
        return rsi;
    }

    calcMACD(prices) {
        const ema12 = this.calcEMA(prices, 12);
        const ema26 = this.calcEMA(prices, 26);
        const macdLine = [];
        for (let i = 0; i < prices.length; i++) {
            macdLine.push(ema12[i] - ema26[i]);
        }
        const signalLine = this.calcEMA(macdLine, 9);
        const histogram = [];
        for (let i = 0; i < prices.length; i++) {
            histogram.push(parseFloat((macdLine[i] - signalLine[i]).toFixed(2)));
        }
        return {
            macdLine: macdLine.map(v => parseFloat(v.toFixed(2))),
            signalLine: signalLine.map(v => parseFloat(v.toFixed(2))),
            histogram
        };
    }

    calcBollingerBands(prices, period = 20, stdDevMultiplier = 2) {
        const upper = [];
        const lower = [];
        const middle = [];

        for (let i = 0; i < prices.length; i++) {
            if (i < period - 1) {
                middle.push(prices[i]);
                upper.push(prices[i]);
                lower.push(prices[i]);
                continue;
            }
            const slice = prices.slice(i - period + 1, i + 1);
            const mean = slice.reduce((a, b) => a + b, 0) / period;
            const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period;
            const stdDev = Math.sqrt(variance);

            middle.push(parseFloat(mean.toFixed(2)));
            upper.push(parseFloat((mean + stdDevMultiplier * stdDev).toFixed(2)));
            lower.push(parseFloat((mean - stdDevMultiplier * stdDev).toFixed(2)));
        }
        return { upper, lower, middle };
    }
}

window.lstmEngine = new LSTMEngine();
