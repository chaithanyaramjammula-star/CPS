export class SpacebarStamina {
    constructor() {
        this.el = {
            fill: document.getElementById('stamina-fill'),
            timer: document.getElementById('stamina-time')
        };

        this.state = {
            energy: 0, // 0 to 100
            overdriveTime: 0,
            isPlaying: false,
            lastFrame: 0
        };

        this.bindEvents();
    }

    bindEvents() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.state.isPlaying) {
                e.preventDefault();
                this.addEnergy();
            } else if (e.code === 'Space' && !this.state.isPlaying && document.getElementById('view-stamina').classList.contains('active')) {
                // Auto start on first space
                this.start();
                this.addEnergy();
            }
        });
    }

    addEnergy() {
        this.state.energy += 15; // Jump
        if (this.state.energy > 100) this.state.energy = 100;
        this.updateUI();
    }

    start() {
        this.state.isPlaying = true;
        this.state.lastFrame = performance.now();
        this.loop();
    }

    loop() {
        if (!this.state.isPlaying) return;

        const now = performance.now();
        const dt = (now - this.state.lastFrame) / 1000;
        this.state.lastFrame = now;

        // Decay (faster at higher energy)
        const decayRate = 30 + (this.state.energy * 0.5);
        this.state.energy -= decayRate * dt;

        if (this.state.energy < 0 && this.state.hasStarted) {
            this.state.energy = 0;
            this.end();
            return;
        }

        if (this.state.energy > 0) this.state.hasStarted = true;

        // Overdrive Check (> 80%)
        if (this.state.energy > 80) {
            this.state.overdriveTime += dt;
        }

        this.updateUI();
        requestAnimationFrame(() => this.loop());
    }

    end() {
        this.state.isPlaying = false;
        const time = parseFloat(this.state.overdriveTime.toFixed(2));

        let rank = "TIRED";
        if (time > 10) rank = "ATHLETE";
        if (time > 30) rank = "MACHINE";
        if (time > 60) rank = "UNSTOPPABLE";

        this.gameManager.handleGameEnd('stamina', {
            score: time,
            metric: "Seconds",
            rank: rank,
            isLowerBetter: false,
            labels: ['OVERDRIVE TIME', 'UNIT']
        });
    }

    reset() {
        this.state.energy = 0;
        this.state.overdriveTime = 0;
        this.state.hasStarted = false;
        this.state.isPlaying = false;
        this.updateUI();
    }

    updateUI() {
        this.el.fill.style.height = this.state.energy + '%';
        this.el.timer.textContent = this.state.overdriveTime.toFixed(1) + 's';

        if (this.state.energy > 80) {
            this.el.fill.style.boxShadow = `0 0 40px #fff`; // Super glow
            this.el.fill.style.background = '#fff';
        } else {
            const style = getComputedStyle(document.body);
            const accent = style.getPropertyValue('--accent').trim();
            this.el.fill.style.boxShadow = `0 0 20px ${accent}`;
            this.el.fill.style.background = accent;
        }
    }

    onPause() { this.state.isPlaying = false; }
    onResume() {
        this.state.energy = 0;
        this.state.overdriveTime = 0;
        this.updateUI();
    }
}
