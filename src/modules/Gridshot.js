export class Gridshot {
    constructor() {
        this.ctx = null;
        this.canvas = document.getElementById('gridshot-canvas');
        this.el = {
            score: document.getElementById('grid-score'),
            acc: document.getElementById('grid-acc'),
            time: document.getElementById('grid-time'),
            startBtn: document.getElementById('grid-start-btn'),
            startScreen: document.getElementById('grid-start-screen')
        };

        this.state = {
            isPlaying: false,
            score: 0,
            misses: 0,
            clicks: 0,
            timeLeft: 60,
            targets: [], // {x, y, r, birth}
            lastFrame: 0
        };

        this.CONFIG = {
            radius: 40,
            maxTargets: 3,
            duration: 60
        };

        this.resize();
        this.bindEvents();
    }

    bindEvents() {
        this.el.startBtn.addEventListener('click', () => this.start());

        this.canvas.addEventListener('pointerdown', (e) => {
            if (!this.state.isPlaying) return;
            const rect = this.canvas.getBoundingClientRect();
            this.handleClick(e.clientX - rect.left, e.clientY - rect.top);
        });

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = this.canvas.parentElement.offsetWidth;
        this.canvas.height = this.canvas.parentElement.offsetHeight;
        this.ctx = this.canvas.getContext('2d');
    }

    start() {
        this.state = {
            isPlaying: true,
            score: 0,
            misses: 0,
            clicks: 0,
            timeLeft: this.CONFIG.duration,
            targets: [],
            lastFrame: performance.now()
        };

        this.el.startScreen.classList.add('hidden');
        this.spawnTarget(3); // Start with 3
        this.loop();

        this.timerInterval = setInterval(() => {
            this.state.timeLeft--;
            this.el.time.textContent = this.state.timeLeft;
            if (this.state.timeLeft <= 0) this.end();
        }, 1000);
    }

    spawnTarget(count = 1) {
        for (let i = 0; i < count; i++) {
            const padding = 100;
            const x = padding + Math.random() * (this.canvas.width - padding * 2);
            const y = padding + Math.random() * (this.canvas.height - padding * 2);
            this.state.targets.push({
                x, y,
                r: 0, // Animate in
                birth: Date.now(),
                color: this.getAccent()
            });
        }
    }

    handleClick(x, y) {
        this.state.clicks++;
        let hit = false;

        // Check hits (reverse to hit top-most first)
        for (let i = this.state.targets.length - 1; i >= 0; i--) {
            const t = this.state.targets[i];
            const dist = Math.hypot(t.x - x, t.y - y);

            if (dist < this.CONFIG.radius) {
                // HIT
                this.state.score += 100;
                this.state.targets.splice(i, 1);
                this.spawnTarget(1);
                this.createExplosion(x, y, t.color);
                hit = true;
                break; // Only hit one
            }
        }

        if (!hit) this.state.misses++;

        this.updateStats();
    }

    createExplosion(x, y, color) {
        // Simple particle effect could go here
        // For now just audovisual feedback
    }

    updateStats() {
        this.el.score.textContent = this.state.score;
        const total = this.state.clicks;
        const acc = total === 0 ? 100 : Math.round(((total - this.state.misses) / total) * 100);
        this.el.acc.textContent = acc + "%";
    }

    loop() {
        if (!this.state.isPlaying) return;

        const now = performance.now();
        const dt = now - this.state.lastFrame;
        this.state.lastFrame = now;

        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Target Logic
        this.state.targets.forEach(t => {
            // Animate radius in
            if (t.r < this.CONFIG.radius) {
                t.r += 2;
            }

            this.ctx.beginPath();
            this.ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
            this.ctx.fillStyle = t.color;
            this.ctx.fill();
            this.ctx.lineWidth = 2;
            this.ctx.strokeStyle = '#fff';
            this.ctx.stroke();

            // Inner glow
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = t.color;
        });

        this.ctx.shadowBlur = 0;
    }

    end() {
        this.state.isPlaying = false;
        clearInterval(this.timerInterval);
        this.el.startScreen.classList.remove('hidden');
        this.el.startBtn.textContent = "AGAIN";

        // Calculate final stats
        const total = this.state.clicks;
        const acc = total === 0 ? 0 : Math.round(((total - this.state.misses) / total) * 100);

        this.gameManager.handleGameEnd('gridshot', {
            score: this.state.score,
            metric: acc + "% ACCURACY",
            rank: this.getRank(this.state.score),
            isLowerBetter: false,
            labels: ['SCORE', 'ACCURACY']
        });
    }

    getRank(score) {
        if (score < 10000) return "BRONZE";
        if (score < 30000) return "SILVER";
        if (score < 50000) return "GOLD";
        if (score < 70000) return "PLATINUM";
        if (score < 90000) return "DIAMOND";
        return "RADIANT";
    }

    getAccent() {
        const style = getComputedStyle(document.body);
        return style.getPropertyValue('--accent').trim();
    }

    onResume() {
        // Delay resize to allow display transition to complete
        setTimeout(() => this.resize(), 50);
    }
    onPause() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.state.isPlaying = false;
        this.el.startScreen.classList.remove('hidden');
    }

    reset() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.state.isPlaying = false;
        this.el.startScreen.classList.remove('hidden');
        this.el.startBtn.textContent = "START GRIDSHOT";
        this.state.score = 0;
        this.state.targets = [];
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.updateStats();
    }
}
