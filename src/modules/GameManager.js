import { ScoreManager } from './ScoreManager.js';

export class GameManager {
    constructor() {
        this.currentModule = null;
        this.modules = {};
        this.scoreManager = new ScoreManager();

        // DOM Elements
        this.sidebar = document.querySelector('.sidebar');
        this.views = document.querySelectorAll('.view');
        this.navItems = document.querySelectorAll('.nav-item');
        this.title = document.getElementById('page-title');
        this.globalRank = document.getElementById('global-rank');
        this.themeDots = document.querySelectorAll('.theme-dot');

        // Audio
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.soundEnabled = true; // Could be persisted

        // Results Modal
        // Result Elements - query them dynamically to avoid null refs
        this.overlay = document.getElementById('result-overlay');

        // Event Delegation for Restart Button (Robust)
        document.body.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'restart-btn') {
                console.log('Restart button clicked (delegated)');
                this.overlay = document.getElementById('result-overlay'); // Ensure ref
                this.overlay.classList.add('hidden');

                if (this.currentModule) {
                    console.log('Resetting module:', this.currentModule.constructor.name);
                    if (this.currentModule.reset) {
                        this.currentModule.reset();
                    }
                }
            }
        });

        this.init();
    }

    init() {
        this.updateGlobalRank();

        // Navigation Listeners
        this.navItems.forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.target;
                this.switchView(target);
                this.playAudio('ui-click');
            });
        });

        // Theme Listeners
        this.themeDots.forEach(btn => {
            btn.addEventListener('click', () => {
                document.documentElement.setAttribute('data-theme', btn.dataset.theme);
                this.playAudio('ui-click');
            });
        });

        // Initialize user interaction for AudioContext (unlock)
        document.body.addEventListener('click', () => {
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
        }, { once: true });

        // Initialize default view
        this.switchView('cps');
    }

    registerModule(name, moduleInstance) {
        this.modules[name] = moduleInstance;
        // Inject dependencies if needed, or pass in constructor
        moduleInstance.gameManager = this;
    }

    switchView(viewName) {
        this.navItems.forEach(btn => btn.classList.toggle('active', btn.dataset.target === viewName));
        this.views.forEach(view => view.classList.remove('active'));

        const targetView = document.getElementById(`view-${viewName}`);
        if (targetView) targetView.classList.add('active');

        const titles = {
            'cps': 'CLICK SPEED TEST',
            'gridshot': 'GRIDSHOT ACCURACY',
            'strafe': 'STRAFE SYNC',
            'stamina': 'SPACEBAR STAMINA',
            'reaction': 'REACTION GOD',
            'lurch': 'LURCH MOVEMENT',
            'typing': 'TYPING SPEED'
        };
        this.title.textContent = titles[viewName] || 'TRAINING';

        if (this.currentModule && this.currentModule.onPause) {
            this.currentModule.onPause();
        }

        this.currentModule = this.modules[viewName];
        if (this.currentModule && this.currentModule.onResume) {
            this.currentModule.onResume();
        }
    }

    handleGameEnd(gameId, results) {
        // results: { score: number, metric: string, rank: string, isLowerBetter: bool, labels: [str, str] }
        const { score, metric, rank, isLowerBetter, labels } = results;

        // Save
        const isPB = this.scoreManager.saveScore(gameId, score, isLowerBetter);
        this.updateGlobalRank(); // Ensure rank updates immediately based on new score

        // Query Elements Freshly
        this.overlay = document.getElementById('result-overlay');
        const resTitle = document.querySelector('.modal-header h2');
        const resRank = document.getElementById('rank-text');
        const resScore = document.getElementById('final-score');
        const resMetric = document.getElementById('final-cps');
        const resL1 = document.querySelector('.m-stat:nth-child(1) .l');
        const resL2 = document.querySelector('.m-stat:nth-child(2) .l');

        // Show Modal
        if (this.overlay) this.overlay.classList.remove('hidden');
        if (resTitle) resTitle.textContent = "SESSION COMPLETE";

        console.log(`Updating Result: Score=${score}, Rank=${rank}`);

        if (resRank) {
            resRank.textContent = rank || "COMPLETED";
            if (isPB) {
                resRank.textContent += " [NEW PB!]";
                resRank.classList.add('glitch-text');
            } else {
                resRank.classList.remove('glitch-text');
            }
        }

        if (resScore) resScore.textContent = score;
        if (resMetric) resMetric.textContent = metric;

        if (resL1) resL1.textContent = labels ? labels[0] : "SCORE";
        if (resL2) resL2.textContent = labels ? labels[1] : "METRIC";

        // Hide histogram if not CPS (simplified)
        const histo = document.querySelector('.histogram-wrapper');
        if (histo) histo.style.display = gameId === 'cps' ? 'flex' : 'none';

        this.playAudio(isPB ? 'pb' : 'end');
    }

    updateGlobalRank() {
        const rank = this.scoreManager.getGlobalRank();
        this.globalRank.textContent = rank;
    }

    playAudio(type) {
        if (!this.soundEnabled) return;
        const t = this.audioCtx.currentTime;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        if (type === 'ui-click') {
            osc.frequency.setValueAtTime(800, t);
            osc.frequency.exponentialRampToValueAtTime(400, t + 0.05);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.05);
            osc.start(); osc.stop(t + 0.05);
        } else if (type === 'hit') { // Gridshot
            osc.type = 'square';
            osc.frequency.setValueAtTime(880, t);
            osc.frequency.exponentialRampToValueAtTime(110, t + 0.1);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.1);
            osc.start(); osc.stop(t + 0.1);
        } else if (type === 'pb') {
            // Fanfare
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, t);
            osc.frequency.setValueAtTime(554, t + 0.1);
            osc.frequency.setValueAtTime(659, t + 0.2);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.6);
            osc.start(); osc.stop(t + 0.6);
        } else if (type === 'end') {
            osc.frequency.setValueAtTime(300, t);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.3);
            osc.start(); osc.stop(t + 0.3);
        }
    }
}
