export class ScoreManager {
    constructor() {
        this.SCORES_KEY = 'pro_pvp_scores';
        this.scores = JSON.parse(localStorage.getItem(this.SCORES_KEY)) || {};

        // Ranks thresholds (heuristic)
        this.RANKS = [
            'IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'ASCENDANT', 'RADIANT'
        ];
    }

    saveScore(gameId, value, lowerIsBetter = false) {
        const current = this.scores[gameId];
        let isNewPB = false;

        if (current === undefined) {
            isNewPB = true;
        } else {
            if (lowerIsBetter) {
                if (value < current) isNewPB = true;
            } else {
                if (value > current) isNewPB = true;
            }
        }

        if (isNewPB) {
            this.scores[gameId] = value;
            localStorage.setItem(this.SCORES_KEY, JSON.stringify(this.scores));
        }

        return isNewPB;
    }

    getPB(gameId) {
        return this.scores[gameId];
    }

    getGlobalRank() {
        // Simple point system mapping
        // CPS: 6-15
        // Gridshot: 10000 - 100000
        // Strafe: 0 - 100%
        // Stamina: 0 - 60s
        // Reaction: 400ms - 150ms
        // Lurch: 60s - 10s

        let points = 0;

        // CPS (approx 0-100 pts)
        if (this.scores['cps']) points += (this.scores['cps'] / 12) * 20;

        // Gridshot (approx 0-100 pts) max score ~50k?
        if (this.scores['gridshot']) points += (this.scores['gridshot'] / 50000) * 20;

        // Strafe (0-100 pts)
        if (this.scores['strafe']) points += this.scores['strafe'] * 0.2; // already %

        // Stamina (0-100 pts) - 30s is a lot
        if (this.scores['stamina']) points += (this.scores['stamina'] / 30) * 20;

        // Reaction (inverted)
        if (this.scores['reaction']) {
            const rxn = this.scores['reaction'];
            if (rxn < 500) points += Math.max(0, (300 - (rxn - 150)) / 3);
        }

        // Lurch (inverted)
        if (this.scores['lurch']) {
            const time = this.scores['lurch'];
            if (time < 60) points += Math.max(0, (60 - time) * 0.5);
        }

        // Total max approx 120-150? Map to 8 ranks
        const rankIndex = Math.min(this.RANKS.length - 1, Math.floor(points / 15));
        return this.RANKS[rankIndex] || 'UNRATED';
    }
}
