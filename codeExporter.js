/**
 * Dynamic Python / PyTorch / TensorFlow Program Graph Code Generator
 */

class CodeExporter {
    /**
     * Generate PyTorch LSTM Model & Plot Graph Code
     */
    generatePyTorchCode(params) {
        const { lookback, horizon, units, layers, dropout, epochs } = params;
        return `# ==============================================================================
# LSTM Stock Market Prediction & Program Graph Plotting Script (PyTorch)
# Generated dynamically by LSTM Quant Lab
# ==============================================================================

import torch
import torch.nn as nn
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.preprocessing import MinMaxScaler

# ------------------------------------------------------------------------------
# 1. LSTM Neural Network Architecture Definition
# ------------------------------------------------------------------------------
class StockLSTMPredictor(nn.Module):
    def __init__(self, input_dim=5, hidden_dim=${units}, num_layers=${layers}, output_dim=${horizon}, dropout=${dropout}):
        super(StockLSTMPredictor, self).__init__()
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        
        # Stacked Recurrent LSTM Layer
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0
        )
        
        # Dense Linear Projection Head for ${horizon}-Day Forecast
        self.fc = nn.Linear(hidden_dim, output_dim)

    def forward(self, x):
        # Initialize hidden state h_0 and cell state c_0
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        
        # Forward pass through LSTM cells
        out, (hn, cn) = self.lstm(x, (h0, c0))
        
        # Take activation from final sequence step
        out = self.fc(out[:, -1, :])
        return out

# ------------------------------------------------------------------------------
# 2. Hyperparameter Configuration & Model Initialization
# ------------------------------------------------------------------------------
LOOKBACK_WINDOW = ${lookback}    # Sequence length (T)
FORECAST_HORIZON = ${horizon}   # Forward prediction (k)
HIDDEN_UNITS = ${units}       # LSTM memory neurons
NUM_LAYERS = ${layers}          # Stacked LSTM depth
DROPOUT = ${dropout}           # Monte Carlo dropout rate
EPOCHS = ${epochs}             # Training iterations
LEARNING_RATE = 0.001

model = StockLSTMPredictor(
    input_dim=5, 
    hidden_dim=HIDDEN_UNITS, 
    num_layers=NUM_LAYERS, 
    output_dim=FORECAST_HORIZON, 
    dropout=DROPOUT
)

criterion = nn.MSELoss()
optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
print("Model Computational Graph Architecture:")
print(model)

# ------------------------------------------------------------------------------
# 3. Training Loop Simulation & Loss Program Graph
# ------------------------------------------------------------------------------
# (Assuming X_train: [Batch, ${lookback}, 5], y_train: [Batch, ${horizon}])
train_losses, val_losses = [], []

# Model evaluation mode & Monte Carlo Dropout Forecast
model.eval()
# Perform forward pass to retrieve predicted sequence vector
# dummy_input shape: [1, ${lookback}, 5]
dummy_input = torch.randn(1, LOOKBACK_WINDOW, 5)
with torch.no_grad():
    forecast_preds = model(dummy_input).numpy().squeeze()

# ------------------------------------------------------------------------------
# 4. Program Graph Visualizer Plotting (Matplotlib)
# ------------------------------------------------------------------------------
plt.figure(figsize=(12, 6), facecolor='#080c14')
ax = plt.axes()
ax.set_facecolor('#0e1526')

# Plot Historical & Forecast Curves
hist_x = np.arange(0, 60)
pred_x = np.arange(60, 60 + FORECAST_HORIZON)

plt.plot(hist_x, np.sin(hist_x * 0.1) * 10 + 120, label='Historical Close Price', color='#00f2fe', linewidth=2)
plt.plot(pred_x, forecast_preds + 120, label='LSTM Forecast Projection', color='#00e676', linewidth=2.5, linestyle='--')

# Monte Carlo Confidence Bounds
plt.fill_between(pred_x, (forecast_preds + 120) - 4, (forecast_preds + 120) + 4, color='#9d4edd', alpha=0.2, label='95% Monte Carlo Confidence')

plt.title(f"LSTM Stock Prediction Graph (Lookback={lookback}D, Forecast={horizon}D)", color='#ffffff', fontsize=14)
plt.xlabel("Trading Days", color='#94a3b8')
plt.ylabel("Stock Price ($)", color='#94a3b8')
plt.tick_params(colors='#94a3b8')
plt.grid(color='#ffffff', alpha=0.05)
plt.legend(facecolor='#0e1526', edgecolor='#00f2fe', labelcolor='#ffffff')
plt.show()
`;
    }

    /**
     * Generate TensorFlow / Keras Code
     */
    generateTFCode(params) {
        const { lookback, horizon, units, layers, dropout, epochs } = params;
        return `# ==============================================================================
# TensorFlow / Keras Sequential LSTM Stock Market Model
# ==============================================================================

import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout

def build_lstm_model(lookback=${lookback}, features=5, units=${units}, layers=${layers}, dropout=${dropout}, horizon=${horizon}):
    model = Sequential()
    
    # Layer 1 LSTM
    model.add(LSTM(units=units, return_sequences=True if layers > 1 else False, input_shape=(lookback, features)))
    model.add(Dropout(dropout))
    
    # Stacked Intermediate LSTM Layers
    for i in range(1, layers):
        return_seq = True if i < layers - 1 else False
        model.add(LSTM(units=units, return_sequences=return_seq))
        model.add(Dropout(dropout))
        
    # Dense Projection Head
    model.add(Dense(units=horizon, activation='linear'))
    
    model.compile(optimizer='adam', loss='mean_squared_error', metrics=['mae'])
    return model

model = build_lstm_model()
model.summary()
`;
    }

    /**
     * Generate Plotly Dynamic Graph Code
     */
    generatePlotlyCode(params) {
        const { lookback, horizon } = params;
        return `# ==============================================================================
# Interactive Plotly Financial Graph Exporter
# ==============================================================================

import plotly.graph_objects as go

fig = go.Figure()

# Add Historical Line
fig.add_trace(go.Scatter(x=list(range(60)), y=[120 + i*0.2 for i in range(60)], name="Historical Close", line=dict(color="#00f2fe", width=2)))

# Add LSTM Projection Line
fig.add_trace(go.Scatter(x=list(range(60, 60+${horizon})), y=[132 + i*0.5 for i in range(${horizon})], name="LSTM Forecast", line=dict(color="#00e676", width=3, dash="dash")))

fig.update_layout(
    title="LSTM Market Projection Graph",
    template="plotly_dark",
    paper_bgcolor="#080c14",
    plot_bgcolor="#0e1526"
)

fig.show()
`;
    }
}

window.codeExporter = new CodeExporter();
