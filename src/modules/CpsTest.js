export class CpsTest {
    constructor() {
        this.state = {
            duration: 5,
            timeLeft: 5,
            clicks: 0,
            isPlaying: false,
            history: []
        };

        this.el = {
            timer: document.getElementById('cps-timer'),
            score: document.getElementById('cps-score'),
            hitbox: document.getElementById('cps-hitbox'),
            count: document.getElementById('cps-count'),
            canvas: document.getElementById('cps-visualizer'),
            timeBtns: document.querySelectorAll('.time-selector .mini-btn')
        };

        this.ctx = this.el.canvas.getContext('2d');
        this.timerInterval = null;
        this.frameId = null;

        this.bindEvents();
    }

    bindEvents() {
        this.el.hitbox.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch') e.preventDefault();
            this.handleClick(e);
        });

        // Time Selectors
        this.el.timeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.el.timeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.state.duration = parseInt(btn.dataset.time);
                this.reset();
            });
        });

        window.addEventListener('resize', () => this.resizeCanvas());
        this.resizeCanvas();
    }

    handleClick(e) {
        if (!this.state.isPlaying && this.state.timeLeft === this.state.duration) {
            this.start();
        }

        if (this.state.isPlaying) {
            this.state.clicks++;
            this.el.count.textContent = this.state.clicks;

            // Record history for graph
            const now = Date.now();
            this.state.history.push(now);

            // Clean old history (> 10s or duration) for visualizer optimization
            // But we need full history for graph? Let's just keep it.

            if (e) {
                const rect = this.el.hitbox.getBoundingClientRect();
                this.spawnRipple(e.clientX - rect.left, e.clientY - rect.top);
            } else {
                // Formatting fallback or center
                this.spawnRipple(this.el.hitbox.offsetWidth / 2, this.el.hitbox.offsetHeight / 2);
            }
        }
    }

    drawVisualizer() {
        if (!this.state.isPlaying) return;

        const ctx = this.ctx;
        const w = this.el.canvas.width;
        const h = this.el.canvas.height;
        const now = Date.now();

        ctx.clearRect(0, 0, w, h);

        // Draw Live CPS Graph
        // We want to show a rolling window of CPS (last 1s or 5s?)
        // Let's draw a line graph of "Instanterous CPS"

        ctx.beginPath();
        ctx.strokeStyle = '#22c55e'; // Accent
        ctx.lineWidth = 2;

        const timeWindow = 5000; // 5 seconds view
        const end = now;
        const start = end - timeWindow;

        // Calculate CPS at intervals
        if (this.state.history.length < 2) return;

        // Simple visualization: Just draw dots for clicks?
        // Or a line? Let's draw a line representing clicks over time
        // Actually, just drawing vertical lines for each click is a cool "barcode" or "seismograph" style

        this.state.history.forEach(t => {
            if (t > start) {
                const x = ((t - start) / timeWindow) * w;
                const alpha = Math.max(0, (x / w)); // Fade in from left

                ctx.beginPath();
                ctx.moveTo(x, h);
                ctx.lineTo(x, h - 30); // 30px high blip
                ctx.strokeStyle = `rgba(34, 197, 94, ${alpha})`;
                ctx.stroke();
            }
        });

        // Ripples
        this.ripples = this.ripples || [];
        for (let i = this.ripples.length - 1; i >= 0; i--) {
            const r = this.ripples[i];
            r.age++;

            ctx.beginPath();
            ctx.arc(r.x, r.y, r.age * 2, 0, Math.PI * 2);
            const opacity = 1 - (r.age / 20);
            ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
            ctx.stroke();

            if (r.age > 20) this.ripples.splice(i, 1);
        }
    }

    spawnRipple(x, y) {
        this.ripples = this.ripples || [];
        this.ripples.push({ x, y, age: 0 });
    }

    start() {
        this.state.isPlaying = true;
        this.state.startTime = Date.now();

        this.timerInterval = setInterval(() => {
            const elapsed = (Date.now() - this.state.startTime) / 1000;
            this.state.timeLeft = Math.max(0, this.state.duration - elapsed);

            if (this.state.timeLeft <= 0) this.end();
            this.updateUI();
        }, 16);

        this.loop();
    }

    loop() {
        if (!this.state.isPlaying) return;
        this.drawVisualizer();
        this.frameId = requestAnimationFrame(() => this.loop());
    }

    end() {
        clearInterval(this.timerInterval);
        this.state.isPlaying = false;

        const cps = (this.state.clicks / this.state.duration).toFixed(2);

        // Rank Logic
        const ranks = [
            { max: 5, label: "CIVILIAN" },
            { max: 8, label: "ROOKIE" },
            { max: 12, label: "PRO GAMER" },
            { max: 20, label: "GODLIKE" },
            { max: Infinity, label: "AIMBOT" }
        ];
        const rank = ranks.find(r => parseFloat(cps) <= r.max).label;

        this.gameManager.handleGameEnd('cps', {
            score: parseFloat(cps),
            metric: this.state.clicks, // Secondary
            rank: rank,
            isLowerBetter: false,
            labels: ['CPS', 'TOTAL CLICKS']
        });

        this.el.count.textContent = "DONE";
    }

    reset() {
        console.log("CpsTest reset called");
        clearInterval(this.timerInterval);
        cancelAnimationFrame(this.frameId);
        this.state.isPlaying = false;
        this.state.clicks = 0;
        this.state.timeLeft = this.state.duration;
        this.state.history = [];
        this.updateUI();
        this.el.count.textContent = "0";
        if (this.ctx) this.ctx.clearRect(0, 0, this.el.canvas.width, this.el.canvas.height);
    }

    updateUI() {
        this.el.timer.textContent = this.state.timeLeft.toFixed(2);
        const elapsed = Math.max(0.1, this.state.duration - this.state.timeLeft);
        this.el.score.textContent = (this.state.clicks / elapsed).toFixed(1);
    }

    resizeCanvas() {
        this.el.canvas.width = this.el.canvas.parentElement.offsetWidth;
        this.el.canvas.height = this.el.canvas.parentElement.offsetHeight;
    }



    onPause() {
        this.reset();
    }

    onResume() {
        this.resizeCanvas();
    }
}
