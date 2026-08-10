/**
 * Interactive LSTM Network Computational Node & Edge Canvas Graph Visualizer
 */

class ArchitectureGraph {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.nodes = [];
        this.edges = [];
        this.particles = [];
        this.selectedNode = null;
        this.animationFrame = null;
        
        this.initGraph();
        this.bindEvents();
        this.startAnimation();
    }

    initGraph(hyperparams = { lookback: 30, units: 128, layers: 2, horizon: 14, dropout: 0.2 }) {
        const { lookback, units, layers, horizon, dropout } = hyperparams;
        this.nodes = [];
        this.edges = [];

        // Define Layer Layout Coordinates
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Column X coordinates
        const xInput = 120;
        const xLstm1 = 340;
        const xGate = 560;
        const xLstm2 = 780;
        const xOutput = 980;

        // 1. Input Node Sequence
        this.nodes.push({
            id: 'input_seq',
            name: `Input Sequence [Batch, T=${lookback}, Features=5]`,
            shortName: 'Input Window [T=30]',
            x: xInput, y: h / 2, r: 35,
            color: '#00f2fe',
            layer: 'Input',
            desc: `Input Tensor representing ${lookback} past trading days with 5 features: [Close, Volume, RSI, MACD, Volatility]. Shape: (Batch, ${lookback}, 5)`
        });

        // 2. Layer 1 LSTM Recurrent Node
        this.nodes.push({
            id: 'lstm_layer1',
            name: `LSTM Layer 1 (${units} Recurrent Units)`,
            shortName: `LSTM L1 (${units} Units)`,
            x: xLstm1, y: h / 2, r: 42,
            color: '#00e676',
            layer: 'LSTM Recurrent',
            desc: `First stacked LSTM layer containing ${units} memory cells. Evaluates temporal dependencies across sequential time-steps t=1..${lookback}.`
        });

        // 3. LSTM Gate Internal Breakdown Nodes
        const gateYCenter = h / 2;
        const gateOffsetY = 70;

        this.nodes.push({
            id: 'forget_gate',
            name: 'Forget Gate (f_t)',
            shortName: 'f_t (Forget)',
            x: xGate, y: gateYCenter - gateOffsetY * 1.5, r: 24,
            color: '#ff4d6d',
            layer: 'Gate Breakdown',
            desc: `Forget Gate f_t = σ(W_f · [h_{t-1}, x_t] + b_f). Decides what percentage of previous cell state c_{t-1} to discard.`
        });

        this.nodes.push({
            id: 'input_gate',
            name: 'Input Gate (i_t) & Candidate c_t',
            shortName: 'i_t (Input Gate)',
            x: xGate, y: gateYCenter - gateOffsetY * 0.5, r: 24,
            color: '#ffb703',
            layer: 'Gate Breakdown',
            desc: `Input Gate i_t = σ(W_i · [h_{t-1}, x_t] + b_i). Controls how much new memory candidate c~_t = tanh(W_c · [h_{t-1}, x_t] + b_c) to store.`
        });

        this.nodes.push({
            id: 'cell_state',
            name: 'Cell State Highway (c_t)',
            shortName: 'c_t (Cell State)',
            x: xGate, y: gateYCenter + gateOffsetY * 0.5, r: 26,
            color: '#9d4edd',
            layer: 'Gate Breakdown',
            desc: `Cell State Highway c_t = f_t ⊙ c_{t-1} + i_t ⊙ c~_t. Transmits long-term gradients down the sequence without vanishing gradient degradation.`
        });

        this.nodes.push({
            id: 'output_gate',
            name: 'Output Gate (o_t) & Hidden State (h_t)',
            shortName: 'o_t (Output Gate)',
            x: xGate, y: gateYCenter + gateOffsetY * 1.5, r: 24,
            color: '#00f2fe',
            layer: 'Gate Breakdown',
            desc: `Output Gate o_t = σ(W_o · [h_{t-1}, x_t] + b_o). Outputs final hidden state h_t = o_t ⊙ tanh(c_t).`
        });

        // 4. Layer 2 LSTM / Dropout Layer
        this.nodes.push({
            id: 'lstm_layer2',
            name: `LSTM Layer 2 + Dropout (p=${dropout})`,
            shortName: `Dropout & Dense (${dropout})`,
            x: xLstm2, y: h / 2, r: 38,
            color: '#9d4edd',
            layer: 'Stacked Layer',
            desc: `Second hidden representation with Dropout probability p=${dropout} applied during training to prevent co-adaptation and overfitting.`
        });

        // 5. Output Dense Layer (Multi-Step Projection)
        this.nodes.push({
            id: 'output_layer',
            name: `Dense Output Layer [Horizon k=${horizon} Days]`,
            shortName: `Output [k=${horizon} Forecast]`,
            x: xOutput, y: h / 2, r: 40,
            color: '#00e676',
            layer: 'Output Layer',
            desc: `Linear projection layer mapping hidden vector h_T to future stock price target vector [y_{t+1}, y_{t+2}, ..., y_{t+${horizon}}].`
        });

        // Define Directed Graph Edges
        this.edges = [
            { from: 'input_seq', to: 'lstm_layer1' },
            { from: 'lstm_layer1', to: 'forget_gate' },
            { from: 'lstm_layer1', to: 'input_gate' },
            { from: 'lstm_layer1', to: 'cell_state' },
            { from: 'lstm_layer1', to: 'output_gate' },
            { from: 'forget_gate', to: 'lstm_layer2' },
            { from: 'input_gate', to: 'lstm_layer2' },
            { from: 'cell_state', to: 'lstm_layer2' },
            { from: 'output_gate', to: 'lstm_layer2' },
            { from: 'lstm_layer2', to: 'output_layer' }
        ];

        // Initialize Animated Particles traveling on Edges
        this.initParticles();
        this.selectNode(this.nodes[1]); // Default select LSTM Layer 1
    }

    initParticles() {
        this.particles = [];
        for (let i = 0; i < 24; i++) {
            const edge = this.edges[Math.floor(Math.random() * this.edges.length)];
            this.particles.push({
                edge,
                progress: Math.random(),
                speed: 0.005 + Math.random() * 0.008
            });
        }
    }

    bindEvents() {
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const clickX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
            const clickY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

            for (const node of this.nodes) {
                const dist = Math.hypot(clickX - node.x, clickY - node.y);
                if (dist <= node.r + 5) {
                    this.selectNode(node);
                    break;
                }
            }
        });
    }

    selectNode(node) {
        this.selectedNode = node;
        const titleEl = document.getElementById('node-title');
        const descEl = document.getElementById('node-desc');
        if (titleEl && descEl) {
            titleEl.textContent = `${node.name} [Layer: ${node.layer}]`;
            descEl.innerHTML = node.desc;
        }
    }

    startAnimation() {
        const render = () => {
            this.draw();
            this.updateParticles();
            this.animationFrame = requestAnimationFrame(render);
        };
        render();
    }

    updateParticles() {
        for (const p of this.particles) {
            p.progress += p.speed;
            if (p.progress >= 1.0) {
                p.progress = 0;
                p.edge = this.edges[Math.floor(Math.random() * this.edges.length)];
            }
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 1. Draw Edges
        for (const edge of this.edges) {
            const n1 = this.nodes.find(n => n.id === edge.from);
            const n2 = this.nodes.find(n => n.id === edge.to);

            this.ctx.beginPath();
            this.ctx.moveTo(n1.x, n1.y);
            this.ctx.lineTo(n2.x, n2.y);
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }

        // 2. Draw Traveling Energy Pulses
        for (const p of this.particles) {
            const n1 = this.nodes.find(n => n.id === p.edge.from);
            const n2 = this.nodes.find(n => n.id === p.edge.to);

            const px = n1.x + (n2.x - n1.x) * p.progress;
            const py = n1.y + (n2.y - n1.y) * p.progress;

            this.ctx.beginPath();
            this.ctx.arc(px, py, 3.5, 0, Math.PI * 2);
            this.ctx.fillStyle = '#00f2fe';
            this.ctx.shadowColor = '#00f2fe';
            this.ctx.shadowBlur = 8;
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
        }

        // 3. Draw Nodes
        for (const node of this.nodes) {
            const isSelected = this.selectedNode && this.selectedNode.id === node.id;

            // Outer Glow ring if selected
            if (isSelected) {
                this.ctx.beginPath();
                this.ctx.arc(node.x, node.y, node.r + 8, 0, Math.PI * 2);
                this.ctx.fillStyle = 'rgba(0, 242, 254, 0.2)';
                this.ctx.fill();
                this.ctx.strokeStyle = '#00f2fe';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            }

            // Circle Body
            this.ctx.beginPath();
            this.ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
            this.ctx.fillStyle = '#0e1526';
            this.ctx.fill();
            this.ctx.strokeStyle = node.color;
            this.ctx.lineWidth = 3;
            this.ctx.stroke();

            // Label Text
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '600 11px Inter';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            
            // Multi-line wrap label inside node
            const words = node.shortName.split(' ');
            if (words.length > 2) {
                this.ctx.fillText(words.slice(0, 2).join(' '), node.x, node.y - 6);
                this.ctx.fillText(words.slice(2).join(' '), node.x, node.y + 8);
            } else {
                this.ctx.fillText(node.shortName, node.x, node.y);
            }
        }
    }
}

window.ArchitectureGraph = ArchitectureGraph;
