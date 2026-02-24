export class TypingTest {
    constructor() {
        this.WORDS = [
            "the", "be", "of", "and", "a", "to", "in", "he", "have", "it", "that", "for", "they", "i", "with", "as", "not", "on", "she", "at", "by", "this", "we", "you", "do", "but", "from", "or", "which", "one", "would", "all", "will", "there", "say", "who", "make", "when", "can", "more", "if", "no", "man", "out", "other", "so", "what", "time", "up", "go", "about", "than", "into", "could", "state", "only", "new", "year", "some", "take", "come", "these", "know", "see", "use", "get", "like", "then", "first", "any", "work", "now", "may", "such", "give", "over", "think", "most", "even", "find", "day", "also", "after", "way", "many", "must", "look", "before", "great", "back", "through", "long", "where", "much", "should", "well", "people", "down", "own", "just", "because", "good", "each", "those", "feel", "seem", "how", "high", "too", "place", "little", "world", "very", "still", "nation", "hand", "old", "life", "tell", "write", "become", "here", "show", "house", "both", "between", "need", "mean", "call", "develop", "under", "last", "right", "move", "thing", "general", "school", "never", "same", "another", "begin", "while", "number", "part", "turn", "real", "leave", "might", "want", "point", "form", "off", "child", "few", "small", "since", "against", "ask", "late", "home", "interest", "large", "person", "end", "open", "public", "follow", "during", "present", "without", "again", "hold", "govern", "around", "possible", "head", "consider", "word", "program", "problem", "however", "lead", "system", "set", "order", "eye", "plan", "run", "keep", "face", "fact", "group", "play", "stand", "increase", "early", "course", "change", "help", "line"
        ];

        this.el = {
            wrapper: document.getElementById('typing-wrapper'),
            display: document.getElementById('word-display'),
            focusInd: document.getElementById('typing-focus-indicator'),
            time: document.getElementById('typing-time'),
            wpm: document.getElementById('typing-wpm'),
            acc: document.getElementById('typing-acc')
        };

        this.state = {
            words: [],
            currentWordIdx: 0,
            currentCharIdx: 0,
            correctChars: 0,
            totalChars: 0,
            startTime: 0,
            timeLeft: 30,
            isPlaying: false,
            isFocused: false
        };

        this.bindEvents();
    }

    bindEvents() {
        this.handleKey = this.handleKey.bind(this); // Bind scope

        this.el.wrapper.addEventListener('click', () => {
            this.setFocus(true);
            if (!this.state.isPlaying && this.state.timeLeft === 30) {
                // Focus doesn't start, typing starts
            }
        });

        // Global click to unfocus
        document.addEventListener('click', (e) => {
            if (!this.el.wrapper.contains(e.target)) {
                this.setFocus(false);
            }
        });

        window.addEventListener('keydown', this.handleKey);
    }

    setFocus(focused) {
        this.state.isFocused = focused;
        if (focused) {
            this.el.wrapper.classList.add('focused');
        } else {
            this.el.wrapper.classList.remove('focused');
        }
    }

    handleKey(e) {
        if (!this.state.isFocused) return;
        if (this.el.wrapper.parentElement.parentElement.style.display === 'none') return; // Not active view

        if (!this.state.isPlaying) {
            // Start on first valid key char
            if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
                this.start();
            } else {
                return;
            }
        }

        if (e.key === 'Backspace') {
            if (this.state.currentCharIdx > 0) {
                this.state.currentCharIdx--;
                this.render();
            }
            return;
        }

        // Ignore modifiers
        if (e.key.length !== 1 || e.ctrlKey || e.altKey || e.metaKey) return;

        e.preventDefault();

        const currentWord = this.state.words[this.state.currentWordIdx];
        const targetChar = currentWord[this.state.currentCharIdx];

        // Space logic (next word)
        if (e.key === ' ') {
            if (this.state.currentCharIdx > 0) { // Must have typed something
                this.state.currentWordIdx++;
                this.state.currentCharIdx = 0;

                // Add extra chars as incorrect if word wasn't finished?
                // For now, simple logic: just move on

                // Scroll logic if needed
                this.checkScroll();
                this.render();
            }
            return;
        }

        // Character logic
        // If we are past the word length, we could mark extra chars or stop.
        // Let's stop typing if word is full (unless we want to support "red" overflow)
        if (this.state.currentCharIdx < currentWord.length) {
            const isCorrect = e.key === targetChar;

            // We need to store state of each char. 
            // Let's modify the word object or keep a parallel state?
            // Actually, let's just use the DOM render or a simple array of results.
            // Let's add metadata to words

            this.state.words[this.state.currentWordIdx].chars[this.state.currentCharIdx].status = isCorrect ? 'correct' : 'incorrect';
            this.state.currentCharIdx++;

            if (isCorrect) this.state.correctChars++;
            this.state.totalChars++;

            this.render();
            this.updateStats();
        }
    }

    start() {
        this.state.isPlaying = true;
        this.state.startTime = Date.now();
        this.state.timeLeft = 30;
        this.state.correctChars = 0;
        this.state.totalChars = 0;

        this.generateWords();
        this.render();

        this.timerInterval = setInterval(() => {
            this.state.timeLeft--;
            this.el.time.textContent = this.state.timeLeft;
            this.updateStats();

            if (this.state.timeLeft <= 0) {
                this.end();
            }
        }, 1000);
    }

    generateWords() {
        this.state.words = [];
        for (let i = 0; i < 100; i++) {
            const txt = this.WORDS[Math.floor(Math.random() * this.WORDS.length)];
            this.state.words.push({
                text: txt,
                chars: txt.split('').map(c => ({ char: c, status: 'pending' }))
            });
        }
    }

    render() {
        // Only render visible window? For now render all but hide via CSS overflow
        // Optimization: Refactor to only render current line + next line? 
        // Let's just rebuild HTML for the active window.

        let html = '';

        // Render a window of words around current
        const start = Math.max(0, this.state.currentWordIdx - 10);
        const end = Math.min(this.state.words.length, this.state.currentWordIdx + 30);

        for (let i = 0; i < this.state.words.length; i++) {
            // We can render all, 100 words isn't too heavy
            let wHtml = `<div class="word ${i === this.state.currentWordIdx ? 'active' : ''}">`;

            const word = this.state.words[i];
            word.chars.forEach((c, cIdx) => {
                let classes = 'char';
                if (c.status === 'correct') classes += ' correct';
                if (c.status === 'incorrect') classes += ' incorrect';
                if (i === this.state.currentWordIdx && cIdx === this.state.currentCharIdx) classes += ' active';

                wHtml += `<span class="${classes}">${c.char}</span>`;
            });

            // Caret at end of word?
            if (i === this.state.currentWordIdx && this.state.currentCharIdx === word.chars.length) {
                wHtml += `<span class="char active">&nbsp;</span>`; // Space placeholder for caret
            }

            wHtml += `</div>`;
            html += wHtml;
        }

        this.el.display.innerHTML = html;
        this.checkScroll();
    }

    checkScroll() {
        // Auto scroll to keep current word in view
        const active = this.el.display.querySelector('.word.active');
        if (active) {
            active.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    updateStats() {
        const timeElapsed = Math.max(1, 30 - this.state.timeLeft);
        const wpm = Math.round((this.state.correctChars / 5) / (timeElapsed / 60));
        const acc = this.state.totalChars === 0 ? 100 : Math.round((this.state.correctChars / this.state.totalChars) * 100);

        this.el.wpm.textContent = wpm;
        this.el.acc.textContent = acc + '%';
    }

    end() {
        this.state.isPlaying = false;
        clearInterval(this.timerInterval);

        const wpm = parseInt(this.el.wpm.textContent);
        const acc = this.el.acc.textContent;

        this.gameManager.handleGameEnd('typing', {
            score: wpm,
            metric: acc + " ACCURACY",
            rank: this.getRank(wpm),
            isLowerBetter: false,
            labels: ['WPM', 'ACCURACY']
        });
    }

    getRank(wpm) {
        if (wpm < 30) return "BRONZE";
        if (wpm < 50) return "SILVER";
        if (wpm < 70) return "GOLD";
        if (wpm < 90) return "PLATINUM";
        if (wpm < 110) return "DIAMOND";
        return "RADIANT";
    }

    reset() {
        clearInterval(this.timerInterval);
        this.state.isPlaying = false;
        this.state.timeLeft = 30;
        this.el.time.textContent = "30";
        this.el.wpm.textContent = "0";
        this.el.acc.textContent = "100%";
        this.generateWords();

        // Reset state
        this.state.currentWordIdx = 0;
        this.state.currentCharIdx = 0;
        this.state.correctChars = 0;
        this.state.totalChars = 0;

        this.render();
        this.setFocus(false);
    }

    onResume() {
        this.reset();
    }

    onPause() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.state.isPlaying = false;
    }
}
