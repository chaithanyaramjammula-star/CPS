export class StrafeSync {
    constructor() {
        this.ctx = null;
        this.canvas = document.getElementById('strafe-canvas');
        this.el = {
            sync: document.getElementById('strafe-sync'),
            startBtn: document.getElementById('strafe-start-btn'),
            startScreen: document.getElementById('strafe-start-screen')
        };

        this.state = {
            isPlaying: false,
            playerX: 0.5, // 0 to 1
            targetX: 0.5,
            direction: 1, // input
            syncTime: 0,
            totalTime: 0,
            lastFrame: 0,
            seed: 0
        };

        this.keys = { a: false, d: false };

        this.resize();
        this.bindEvents();
    }

    bindEvents() {
        this.el.startBtn.addEventListener('click', () => this.start());

        window.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'a') this.keys.a = true;
            if (e.key.toLowerCase() === 'd') this.keys.d = true;
        });

        window.addEventListener('keyup', (e) => {
            if (e.key.toLowerCase() === 'a') this.keys.a = false;
            if (e.key.toLowerCase() === 'd') this.keys.d = false;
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
        this.state.isPlaying = true;
        this.state.playerX = 0.5;
        this.state.targetX = 0.5;
        this.state.syncTime = 0;
        this.state.totalTime = 0;
        this.state.lastFrame = performance.now();

        this.el.startScreen.classList.add('hidden');
        this.el.startScreen.classList.add('hidden');
        this.loop();

        // 60s Session
        this.timer = setTimeout(() => this.end(), 60000);
    }

    end() {
        this.state.isPlaying = false;
        if (this.timer) clearTimeout(this.timer);
        this.el.startScreen.classList.remove('hidden');

        const percent = Math.floor((this.state.syncTime / (this.state.totalTime || 1)) * 100);
        this.el.startBtn.textContent = `AGAIN (${percent}%)`;

        this.gameManager.handleGameEnd('strafe', {
            score: percent,
            metric: "TRACKING",
            rank: this.getRank(percent),
            isLowerBetter: false,
            labels: ['SYNC %', 'TRACKING']
        });
    }

    getRank(score) {
        if (score < 40) return "BRONZE";
        if (score < 60) return "SILVER";
        if (score < 75) return "GOLD";
        if (score < 85) return "PLATINUM";
        if (score < 95) return "DIAMOND";
        return "RADIANT";
    }

    loop() {
        if (!this.state.isPlaying) return;

        const now = performance.now();
        const dt = (now - this.state.lastFrame) / 1000;
        this.state.lastFrame = now;
        this.state.totalTime += dt;

        // Move Target (Sine wave composition for unpredictability)
        const t = this.state.totalTime;
        // Combine 3 sine waves
        const noise = Math.sin(t) * 0.3 + Math.sin(t * 2.5) * 0.15 + Math.sin(t * 0.5) * 0.1;
        this.state.targetX = 0.5 + Math.max(-0.45, Math.min(0.45, noise));

        // Move Player
        const speed = 0.8; // units per second
        if (this.keys.a) this.state.playerX -= speed * dt;
        if (this.keys.d) this.state.playerX += speed * dt;

        // Clamp
        this.state.playerX = Math.max(0, Math.min(1, this.state.playerX));

        // Check Sync (approx 10% width tolerance)
        const diff = Math.abs(this.state.playerX - this.state.targetX);
        const isSynced = diff < 0.05; // 5% tolerance

        if (isSynced) this.state.syncTime += dt;

        this.updateStats();
        this.draw(isSynced);

        requestAnimationFrame(() => this.loop());
    }

    updateStats() {
        const percent = Math.floor((this.state.syncTime / (this.state.totalTime || 1)) * 100);
        this.el.sync.textContent = percent + "%";
    }

    draw(isSynced) {
        if (!this.ctx) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.ctx.clearRect(0, 0, w, h);

        // Center Grid
        this.ctx.strokeStyle = '#333';
        this.ctx.beginPath();
        this.ctx.moveTo(w / 2, 0); this.ctx.lineTo(w / 2, h);
        this.ctx.stroke();

        // Target Bar (Ghost)
        const barW = 100;
        const barH = 40;
        const tX = this.state.targetX * w;

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.fillRect(tX - barW / 2, h / 2 - barH / 2, barW, barH);

        // Player Bar
        const pX = this.state.playerX * w;
        const style = getComputedStyle(document.body);
        const accent = style.getPropertyValue('--accent').trim();

        this.ctx.fillStyle = isSynced ? accent : '#fff';
        this.ctx.fillRect(pX - barW / 2, h / 2 - barH / 2 + 60, barW, barH); // Below target

        // Guidelines
        this.ctx.beginPath();
        this.ctx.moveTo(tX, h / 2);
        this.ctx.lineTo(pX, h / 2 + 60);
        this.ctx.strokeStyle = isSynced ? accent : '#555';
        this.ctx.stroke();
    }

    onResume() {
        setTimeout(() => this.resize(), 50);
    }
    onPause() {
        this.state.isPlaying = false;
        this.el.startScreen.classList.remove('hidden');
    }

    reset() {
        this.state.isPlaying = false;
        if (this.timer) clearTimeout(this.timer);
        this.el.startScreen.classList.remove('hidden');
        this.el.startBtn.textContent = "START TRACKING";
        this.state.syncTime = 0;
        this.state.totalTime = 0;
        this.updateStats();
        // Clear canvas?
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
