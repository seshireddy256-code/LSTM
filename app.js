/**
 * Main App Controller - Event Wiring, State Management & Render Orchestration
 */

class AppController {
    constructor() {
        this.state = {
            ticker: 'NVDA',
            scenario: 'volatile',
            hyperparams: {
                lookback: 30,
                horizon: 14,
                units: 128,
                layers: 2,
                dropout: 0.20,
                epochs: 50
            },
            overlays: {
                confidence: true,
                signals: true,
                ema: true,
                bollinger: true
            },
            activeCodeTab: 'pytorch',
            historicalData: [],
            forecastData: [],
            indicators: {}
        };

        this.archGraph = null;
    }

    init() {
        this.bindEvents();
        this.archGraph = new ArchitectureGraph('canvas-arch-graph');
        this.runSimulation();
    }

    bindEvents() {
        // Ticker Header Chips
        document.querySelectorAll('.ticker-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                document.querySelectorAll('.ticker-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                const ticker = chip.getAttribute('data-ticker');
                document.getElementById('select-ticker').value = ticker;
                this.state.ticker = ticker;
                this.runSimulation();
            });
        });

        // Sidebar Selectors
        document.getElementById('select-ticker').addEventListener('change', (e) => {
            this.state.ticker = e.target.value;
            this.syncTickerChips(e.target.value);
            this.runSimulation();
        });

        document.getElementById('select-scenario').addEventListener('change', (e) => {
            this.state.scenario = e.target.value;
            this.runSimulation();
        });

        // Hyperparameter Range Sliders
        const sliders = [
            { id: 'param-lookback', key: 'lookback', valId: 'val-lookback', suffix: ' Days' },
            { id: 'param-horizon', key: 'horizon', valId: 'val-horizon', suffix: ' Days' },
            { id: 'param-units', key: 'units', valId: 'val-units', suffix: ' Units' },
            { id: 'param-layers', key: 'layers', valId: 'val-layers', suffix: ' Layers' },
            { id: 'param-dropout', key: 'dropout', valId: 'val-dropout', suffix: '' },
            { id: 'param-epochs', key: 'epochs', valId: 'val-epochs', suffix: ' Epochs' }
        ];

        sliders.forEach(s => {
            const input = document.getElementById(s.id);
            const valLabel = document.getElementById(s.valId);
            input.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                this.state.hyperparams[s.key] = val;
                valLabel.textContent = `${val}${s.suffix}`;
            });
        });

        // Overlay Checkboxes
        document.getElementById('chk-confidence').addEventListener('change', (e) => {
            this.state.overlays.confidence = e.target.checked;
            this.renderChartsOnly();
        });
        document.getElementById('chk-signals').addEventListener('change', (e) => {
            this.state.overlays.signals = e.target.checked;
            this.renderChartsOnly();
        });
        document.getElementById('chk-ema').addEventListener('change', (e) => {
            this.state.overlays.ema = e.target.checked;
            this.renderChartsOnly();
        });
        document.getElementById('chk-bollinger').addEventListener('change', (e) => {
            this.state.overlays.bollinger = e.target.checked;
            this.renderChartsOnly();
        });

        // Re-Train Button
        document.getElementById('btn-retrain').addEventListener('click', () => {
            const btn = document.getElementById('btn-retrain');
            btn.innerHTML = `<span class="pulse-dot"></span> Re-Training LSTM Neural Network...`;
            btn.disabled = true;
            setTimeout(() => {
                this.runSimulation();
                btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg> Re-Train LSTM Model & Predict`;
                btn.disabled = false;
            }, 600);
        });

        // View Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tabId = btn.getAttribute('data-tab');
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(tabId).classList.add('active');

                // Trigger architecture canvas graph redraw if tab switched to arch
                if (tabId === 'tab-arch-graph' && this.archGraph) {
                    this.archGraph.initGraph(this.state.hyperparams);
                }
            });
        });

        // Code Modal Events
        document.getElementById('btn-export-code').addEventListener('click', () => {
            this.openCodeModal();
        });

        document.getElementById('modal-close-btn').addEventListener('click', () => {
            document.getElementById('code-modal').classList.remove('show');
        });

        document.querySelectorAll('.code-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.code-tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.state.activeCodeTab = btn.getAttribute('data-code');
                this.updateCodeDisplay();
            });
        });

        document.getElementById('btn-copy-code').addEventListener('click', () => {
            const codeText = document.getElementById('code-display').textContent;
            navigator.clipboard.writeText(codeText).then(() => {
                const copyBtn = document.getElementById('btn-copy-code');
                copyBtn.textContent = 'Copied to Clipboard!';
                setTimeout(() => copyBtn.textContent = 'Copy Python Script', 2000);
            });
        });

        // AI Question Ask Button
        document.getElementById('btn-ask-ai').addEventListener('click', () => {
            const input = document.getElementById('ai-query-input');
            const query = input.value.trim();
            if (query) {
                const resp = window.aiAnalyst.answerQuery(query, this.state.scenario);
                document.getElementById('ai-chat-response').innerHTML = `<strong>Q: ${query}</strong><br>${resp}`;
                input.value = '';
            }
        });
    }

    syncTickerChips(ticker) {
        document.querySelectorAll('.ticker-chip').forEach(c => {
            if (c.getAttribute('data-ticker') === ticker) {
                c.classList.add('active');
            } else {
                c.classList.remove('active');
            }
        });
    }

    runSimulation() {
        // 1. Historical data & indicators
        this.state.historicalData = window.lstmEngine.generateHistoricalData(this.state.ticker, this.state.scenario, 90);
        this.state.indicators = window.lstmEngine.calculateIndicators(this.state.historicalData);

        // 2. LSTM Prediction
        this.state.forecastData = window.lstmEngine.predict(this.state.historicalData, this.state.hyperparams);

        // 3. Render all graphs & AI analysis
        this.renderChartsOnly();
        this.updateAIReport();

        // 4. Update Node Graph Visualizer parameters
        if (this.archGraph) {
            this.archGraph.initGraph(this.state.hyperparams);
        }
    }

    renderChartsOnly() {
        const { historicalData, forecastData, indicators, overlays } = this.state;
        
        // Render Main Chart
        window.chartRenderer.renderMainChart(
            'chart-main-price',
            historicalData,
            forecastData,
            indicators,
            overlays
        );

        // Technical Indicator Charts
        window.chartRenderer.renderRSIChart('chart-rsi', historicalData, indicators);
        window.chartRenderer.renderMACDChart('chart-macd', historicalData, indicators);

        // Loss & Feature Importance
        window.chartRenderer.renderLossChart('chart-loss', forecastData.trainLoss, forecastData.valLoss);
        window.chartRenderer.renderFeatureChart('chart-features', forecastData.features, forecastData.weights);
    }

    updateAIReport() {
        const report = window.aiAnalyst.generateReport(
            this.state.ticker,
            this.state.scenario,
            this.state.forecastData,
            this.state.historicalData
        );

        document.getElementById('metric-target').textContent = report.targetPrice;
        document.getElementById('metric-expected-change').textContent = report.expectedChange;
        document.getElementById('metric-confidence').textContent = report.confidence;
        document.getElementById('metric-signal').textContent = report.signal;
        document.getElementById('metric-signal').className = `metric-value ${report.signalClass}`;
        document.getElementById('metric-signal-detail').textContent = report.signalDetail;

        document.getElementById('val-rmse').textContent = `$${report.rmse}`;
        document.getElementById('val-r2').textContent = report.r2;

        const listEl = document.getElementById('ai-insights-list');
        listEl.innerHTML = report.insights.map(i => `<li>${i}</li>`).join('');
    }

    openCodeModal() {
        const modal = document.getElementById('code-modal');
        document.getElementById('code-lbl-lookback').textContent = this.state.hyperparams.lookback;
        document.getElementById('code-lbl-units').textContent = this.state.hyperparams.units;
        document.getElementById('code-lbl-layers').textContent = this.state.hyperparams.layers;

        this.updateCodeDisplay();
        modal.classList.add('show');
    }

    updateCodeDisplay() {
        const codeDisplay = document.getElementById('code-display');
        let code = '';
        if (this.state.activeCodeTab === 'pytorch') {
            code = window.codeExporter.generatePyTorchCode(this.state.hyperparams);
        } else if (this.state.activeCodeTab === 'tf') {
            code = window.codeExporter.generateTFCode(this.state.hyperparams);
        } else if (this.state.activeCodeTab === 'plotly') {
            code = window.codeExporter.generatePlotlyCode(this.state.hyperparams);
        }
        codeDisplay.textContent = code;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new AppController();
    window.app.init();
});
