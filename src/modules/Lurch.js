export class Lurch {
    constructor() {
        this.canvas = document.getElementById('lurch-canvas');
        this.ctx = null;
        this.el = {
            startBtn: document.getElementById('lurch-start-btn'),
            startScreen: document.getElementById('lurch-start-screen')
        };

        this.state = {
            isPlaying: false,
            player: { x: 50, y: 50, size: 10 },
            walls: [],
            collisions: 0,
            startTime: 0,
            finished: false
        };

        this.keys = { w: false, a: false, s: false, d: false };

        this.resize();
        this.bindEvents();
    }

    bindEvents() {
        this.el.startBtn.addEventListener('click', () => this.start());

        window.addEventListener('keydown', (e) => {
            if (this.keys.hasOwnProperty(e.key.toLowerCase())) this.keys[e.key.toLowerCase()] = true;
        });
        window.addEventListener('keyup', (e) => {
            if (this.keys.hasOwnProperty(e.key.toLowerCase())) this.keys[e.key.toLowerCase()] = false;
        });

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = this.canvas.parentElement.offsetWidth;
        this.canvas.height = this.canvas.parentElement.offsetHeight;
        this.ctx = this.canvas.getContext('2d');
        // Re-gen walls on resize? Ideally yes, for now just simplistic layout logic
        this.generateLevel();
    }

    generateLevel() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        // Simple Maze
        this.state.walls = [
            { x: 100, y: 0, w: 20, h: h - 100 }, // Vertical 1
            { x: 300, y: 100, w: 20, h: h },     // Vertical 2
            { x: 100, y: 150, w: 200, h: 20 },   // Horiz
        ];
        this.state.endZone = { x: w - 80, y: h - 80, w: 50, h: 50 };
    }

    start() {
        this.state.isPlaying = true;
        this.state.finished = false;
        this.state.player = { x: 50, y: 50, size: 10 };
        this.state.collisions = 0;
        this.state.startTime = performance.now();
        this.el.startScreen.classList.add('hidden');
        this.loop();
    }

    loop() {
        if (!this.state.isPlaying) return;

        // Move
        const speed = 3;
        const prev = { x: this.state.player.x, y: this.state.player.y };

        if (this.keys.w) this.state.player.y -= speed;
        if (this.keys.s) this.state.player.y += speed;
        if (this.keys.a) this.state.player.x -= speed;
        if (this.keys.d) this.state.player.x += speed;

        // Collision Check
        let collided = false;
        // Bounds
        if (this.state.player.x < 0 || this.state.player.x > this.canvas.width ||
            this.state.player.y < 0 || this.state.player.y > this.canvas.height) collided = true;

        // Walls
        const p = this.state.player;
        this.state.walls.forEach(wall => {
            if (p.x + p.size > wall.x && p.x - p.size < wall.x + wall.w &&
                p.y + p.size > wall.y && p.y - p.size < wall.y + wall.h) {
                collided = true;
            }
        });

        if (collided) {
            this.state.player.x = prev.x; // Slide could be better but hard stop for now
            this.state.player.y = prev.y;
            this.state.collisions++;
        }

        // Win Check
        const ez = this.state.endZone;
        if (p.x > ez.x && p.y > ez.y && p.x < ez.x + ez.w && p.y < ez.y + ez.h) {
            this.finish();
            return;
        }

        this.draw(collided);
        requestAnimationFrame(() => this.loop());
    }

    draw(startle) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Walls
        this.ctx.fillStyle = '#555';
        this.state.walls.forEach(w => this.ctx.fillRect(w.x, w.y, w.w, w.h));

        // End Zone
        this.ctx.fillStyle = 'rgba(0, 255, 0, 0.2)';
        this.ctx.fillRect(this.state.endZone.x, this.state.endZone.y, this.state.endZone.w, this.state.endZone.h);

        // Player
        const style = getComputedStyle(document.body);
        const accent = style.getPropertyValue('--accent').trim();
        this.ctx.fillStyle = startle ? '#fff' : accent;

        this.ctx.beginPath();
        this.ctx.arc(this.state.player.x, this.state.player.y, this.state.player.size, 0, Math.PI * 2);
        this.ctx.fill();
    }

    finish() {
        this.state.isPlaying = false;
        const time = ((performance.now() - this.state.startTime) / 1000).toFixed(2);
        this.el.startScreen.classList.remove('hidden');
        this.el.startScreen.classList.remove('hidden');
        this.el.startBtn.textContent = `FINISHED: ${time}s (Hits: ${this.state.collisions})`;

        this.gameManager.handleGameEnd('lurch', {
            score: parseFloat(time),
            metric: `${this.state.collisions} HITS`,
            rank: this.getRank(parseFloat(time)),
            isLowerBetter: true,
            labels: ['TIME', 'COLLISIONS']
        });
    }

    getRank(time) {
        if (time > 40) return "BRONZE";
        if (time > 30) return "SILVER";
        if (time > 20) return "GOLD";
        if (time > 15) return "PLATINUM";
        if (time > 10) return "DIAMOND";
        return "RADIANT";
    }

    onPause() {
        this.state.isPlaying = false;
        this.el.startScreen.classList.remove('hidden');
    }

    onResume() {
        setTimeout(() => this.resize(), 50);
    }

    reset() {
        this.state.isPlaying = false;
        this.state.collisions = 0;
        this.el.startScreen.classList.remove('hidden');
        this.el.startBtn.textContent = "START MAZE";
        if (this.ctx) this.draw(false);
    }
}
