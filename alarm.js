/* ========================================================
   AURA — Alarm System
   Generates siren, vibration, and voice alert
   All synthesized — no audio files needed, works offline
   ======================================================== */

class AlarmSystem {
    constructor() {
        this.audioCtx = null;
        this.isPlaying = false;
        this.oscillators = [];
        this.gainNode = null;
        this.vibrationInterval = null;
    }

    start() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this._playSiren();
        this._startVibration();
        this._speakAlert();
    }

    stop() {
        this.isPlaying = false;
        this.oscillators.forEach(osc => {
            try { osc.stop(); } catch (e) {}
        });
        this.oscillators = [];
        if (this.gainNode) {
            this.gainNode.disconnect();
            this.gainNode = null;
        }
        if (this.audioCtx && this.audioCtx.state !== 'closed') {
            this.audioCtx.close();
        }
        this.audioCtx = null;
        if (this.vibrationInterval) {
            clearInterval(this.vibrationInterval);
            this.vibrationInterval = null;
        }
        if (navigator.vibrate) navigator.vibrate(0);
        if (window.speechSynthesis) window.speechSynthesis.cancel();
    }

    _playSiren() {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // Mobile browsers start AudioContext in suspended state — must resume
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        this.gainNode = this.audioCtx.createGain();
        this.gainNode.gain.value = 0.4;
        this.gainNode.connect(this.audioCtx.destination);

        // Two-tone siren effect
        const osc1 = this.audioCtx.createOscillator();
        osc1.type = 'sawtooth';
        osc1.connect(this.gainNode);
        osc1.start();
        this.oscillators.push(osc1);

        const osc2 = this.audioCtx.createOscillator();
        osc2.type = 'square';
        osc2.frequency.value = 440;
        osc2.connect(this.gainNode);
        osc2.start();
        this.oscillators.push(osc2);

        // Alternate siren frequencies
        let high = true;
        const sweep = () => {
            if (!this.isPlaying || !this.audioCtx) return;
            const now = this.audioCtx.currentTime;
            osc1.frequency.setValueAtTime(high ? 880 : 580, now);
            osc1.frequency.linearRampToValueAtTime(high ? 580 : 880, now + 0.6);
            osc2.frequency.setValueAtTime(high ? 660 : 440, now);
            osc2.frequency.linearRampToValueAtTime(high ? 440 : 660, now + 0.6);
            high = !high;
            setTimeout(sweep, 600);
        };
        sweep();
    }

    _startVibration() {
        if (!navigator.vibrate) return;
        const pattern = [500, 200, 500, 200, 800, 300];
        navigator.vibrate(pattern);
        this.vibrationInterval = setInterval(() => {
            if (this.isPlaying) navigator.vibrate(pattern);
        }, 2500);
    }

    _speakAlert() {
        if (!window.speechSynthesis) return;
        const messages = [
            'Emergency detected. Sending alerts now.',
            'Accident detected. Help is on the way.'
        ];

        let index = 0;
        const speak = () => {
            if (!this.isPlaying) return;
            const utterance = new SpeechSynthesisUtterance(messages[index % messages.length]);
            utterance.rate = 1.1;
            utterance.pitch = 1.0;
            utterance.volume = 1.0;
            utterance.lang = 'en-IN';
            utterance.onend = () => {
                index++;
                if (this.isPlaying && index < 4) setTimeout(speak, 2000);
            };
            window.speechSynthesis.speak(utterance);
        };

        setTimeout(speak, 1500);
    }
}
