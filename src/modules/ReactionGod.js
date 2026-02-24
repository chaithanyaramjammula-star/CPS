export class ReactionGod {
    constructor() {
        this.el = {
            pad: document.getElementById('reaction-pad'),
            text: document.getElementById('reaction-text')
        };

        this.state = {
            mode: 'idle', // idle, waiting, ready, done
            startTime: 0
        };

        this.bindEvents();
    }

    bindEvents() {
        this.el.pad.addEventListener('mousedown', () => this.handleClick());
    }

    handleClick() {
        if (this.state.mode === 'idle' || this.state.mode === 'done') {
            this.startWait();
        } else if (this.state.mode === 'waiting') {
            // Early click
            this.reset('TOO EARLY (INPUT LAG DETECTED)');
            if (this.timeout) clearTimeout(this.timeout);
        } else if (this.state.mode === 'ready') {
            const ms = performance.now() - this.state.startTime;
            this.finish(ms);
        }
    }

    startWait() {
        this.state.mode = 'waiting';
        this.el.pad.className = 'reaction-pad waiting';
        this.el.text.textContent = 'WAIT FOR GREEN...';

        const delay = 2000 + Math.random() * 3000;
        this.timeout = setTimeout(() => {
            this.setReady();
        }, delay);
    }

    setReady() {
        this.state.mode = 'ready';
        this.state.startTime = performance.now();
        this.el.pad.className = 'reaction-pad ready';
        this.el.text.textContent = 'CLICK!';
    }

    finish(ms) {
        this.state.mode = 'done';
        const val = ms.toFixed(1);
        let msg = `${val}ms`;

        if (ms < 150) msg += "\n(GODLIKE REFLEX)";
        else if (ms < 200) msg += "\n(PRO TIER)";
        else msg += "\n(AVERAGE HUMAN)";

        this.el.text.innerText = msg;
        this.el.pad.style.background = '#1e293b';

        this.gameManager.handleGameEnd('reaction', {
            score: parseFloat(val),
            metric: "MS",
            rank: this.getRank(ms),
            isLowerBetter: true,
            labels: ['REACTION', 'TIME (MS)']
        });
    }

    getRank(ms) {
        if (ms > 400) return "BRONZE";
        if (ms > 300) return "SILVER";
        if (ms > 250) return "GOLD";
        if (ms > 200) return "PLATINUM";
        if (ms > 160) return "DIAMOND";
        return "RADIANT";
    }

    reset(msg) {
        this.state.mode = 'idle';
        this.el.pad.className = 'reaction-pad waiting'; // Resets to red/wait color style
        this.el.text.textContent = msg || 'CLICK TO START';
    }

    onPause() {
        if (this.timeout) clearTimeout(this.timeout);
        this.reset();
    }
}
