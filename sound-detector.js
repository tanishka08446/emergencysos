/* ========================================================
   AURA — Sound Detection Engine
   Uses Web Audio API to detect abnormal loud sounds:
   crashes, glass breaking, screaming, impacts
   ======================================================== */

class SoundDetector {
    constructor(options = {}) {
        this.threshold = options.threshold || 0.65;
        this.cooldownMs = options.cooldownMs || 5000;
        this.onTrigger = options.onTrigger || (() => {});
        this.onLevel = options.onLevel || (() => {});

        this.audioCtx = null;
        this.analyser = null;
        this.source = null;
        this.stream = null;
        this.isListening = false;
        this.lastTriggerTime = 0;
        this.noiseFloor = 0.05;
        this.calibrationFrames = 0;
        this.calibrationSum = 0;
        this.isCalibrating = true;
        this.rafId = null;
    }

    async start() {
        // Ensure we are on a secure context (HTTPS) – required for microphone access on mobile browsers (skip if cordova)
        if (!window.isSecureContext && !window.cordova) {
            toast('Microphone requires a secure (HTTPS) connection. Please open the app via its HTTPS URL (e.g., GitHub Pages).');
            return false;
        }
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
            });

            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();

            // Mobile browsers require a user-gesture to resume a suspended AudioContext
            if (this.audioCtx.state === 'suspended') {
                try {
                    await this.audioCtx.resume();
                } catch (e) {
                    console.warn('SoundDetector: Initial resume failed, waiting for user gesture', e);
                }
            }

            // Fallback: If still suspended (e.g. auto-armed on load without user gesture),
            // bind a one-time global gesture listener to resume it on first click/tap.
            if (this.audioCtx.state === 'suspended') {
                const resumeOnGesture = async () => {
                    if (this.audioCtx && this.audioCtx.state === 'suspended') {
                        try {
                            await this.audioCtx.resume();
                            console.log('SoundDetector: AudioContext successfully resumed on user gesture ✓');
                            toast('🎙️ Passive sound detector armed successfully!');
                        } catch (e) {
                            console.error('SoundDetector: Failed to resume on gesture', e);
                        }
                    }
                    // Remove listeners
                    document.removeEventListener('click', resumeOnGesture);
                    document.removeEventListener('touchstart', resumeOnGesture);
                };
                document.addEventListener('click', resumeOnGesture);
                document.addEventListener('touchstart', resumeOnGesture);
            }

            this.analyser = this.audioCtx.createAnalyser();
            this.analyser.fftSize = 2048;
            this.analyser.smoothingTimeConstant = 0.3;

            this.source = this.audioCtx.createMediaStreamSource(this.stream);
            this.source.connect(this.analyser);

            this.isListening = true;
            this.isCalibrating = true;
            this.calibrationFrames = 0;
            this.calibrationSum = 0;

            this._analyze();
            return true;
        } catch (err) {
            const msg = err.name === 'NotAllowedError' ? 'Microphone access denied. Please grant permission and use HTTPS.' : `Microphone error: ${err.message}`;
            toast(msg);
            console.error('SoundDetector: Microphone access denied', err);
            return false;
        }
    }

    stop() {
        this.isListening = false;
        if (this.rafId) clearTimeout(this.rafId);
        if (this.source) this.source.disconnect();
        if (this.stream) this.stream.getTracks().forEach(t => t.stop());
        if (this.audioCtx && this.audioCtx.state !== 'closed') this.audioCtx.close();
        this.audioCtx = null;
        this.analyser = null;
        this.source = null;
        this.stream = null;
    }

    setThreshold(value) {
        this.threshold = Math.max(0.1, Math.min(1.0, value));
    }

    _analyze() {
        if (!this.isListening) return;

        const bufferLength = this.analyser.fftSize;
        const timeDomain = new Uint8Array(bufferLength);
        const freqData = new Uint8Array(this.analyser.frequencyBinCount);

        this.analyser.getByteTimeDomainData(timeDomain);
        this.analyser.getByteFrequencyData(freqData);

        // Calculate RMS amplitude (0..1)
        let sumSquares = 0;
        for (let i = 0; i < bufferLength; i++) {
            const normalized = (timeDomain[i] - 128) / 128;
            sumSquares += normalized * normalized;
        }
        const rms = Math.sqrt(sumSquares / bufferLength);

        // Calculate peak amplitude
        let peak = 0;
        for (let i = 0; i < bufferLength; i++) {
            const val = Math.abs(timeDomain[i] - 128) / 128;
            if (val > peak) peak = val;
        }

        // Frequency spread analysis
        const freqAnalysis = this._analyzeFrequency(freqData);

        // Calibrate ambient noise floor for first 60 frames (~1 second)
        if (this.isCalibrating) {
            this.calibrationSum += rms;
            this.calibrationFrames++;
            if (this.calibrationFrames >= 60) {
                this.noiseFloor = (this.calibrationSum / this.calibrationFrames) * 1.5;
                this.isCalibrating = false;
            }
        }

        // Report levels for visualization
        this.onLevel({
            rms: rms,
            peak: peak,
            noiseFloor: this.noiseFloor,
            freqData: freqData,
            timeDomain: timeDomain,
            category: freqAnalysis.category,
            isCalibrating: this.isCalibrating
        });

        // Detection logic: spike must exceed threshold AND be significantly above noise floor
        const adjustedLevel = rms - this.noiseFloor;
        const now = Date.now();

        if (!this.isCalibrating && adjustedLevel > this.threshold && peak > 0.6 && freqAnalysis.category !== 'noise') {
            if (now - this.lastTriggerTime > this.cooldownMs) {
                this.lastTriggerTime = now;
                this.onTrigger({
                    level: rms,
                    peak: peak,
                    category: freqAnalysis.category,
                    timestamp: now
                });
            }
        }

        this.rafId = setTimeout(() => this._analyze(), 50);
    }

    _analyzeFrequency(freqData) {
        const binCount = freqData.length;
        const sampleRate = this.audioCtx.sampleRate;
        const binWidth = sampleRate / (this.analyser.fftSize);

        // Split into frequency bands
        let lowEnergy = 0, midEnergy = 0, highEnergy = 0;
        let lowCount = 0, midCount = 0, highCount = 0;

        for (let i = 0; i < binCount; i++) {
            const freq = i * binWidth;
            const val = freqData[i] / 255;

            if (freq < 500) {
                lowEnergy += val; lowCount++;
            } else if (freq < 3000) {
                midEnergy += val; midCount++;
            } else {
                highEnergy += val; highCount++;
            }
        }

        lowEnergy = lowCount > 0 ? lowEnergy / lowCount : 0;
        midEnergy = midCount > 0 ? midEnergy / midCount : 0;
        highEnergy = highCount > 0 ? highEnergy / highCount : 0;

        // Check if sound is broad-band white/pink noise (evenly distributed energy like wind, blow, crowd)
        const avgEnergy = (lowEnergy + midEnergy + highEnergy) / 3;
        const variance = (Math.pow(lowEnergy - avgEnergy, 2) + Math.pow(midEnergy - avgEnergy, 2) + Math.pow(highEnergy - avgEnergy, 2)) / 3;
        const stdDev = Math.sqrt(variance);

        let category = 'noise'; // default to non-triggering background noise

        if (stdDev < 0.08) {
            // Evenly distributed energy: white noise, wind, microphone blowing
            category = 'noise';
        } else if (highEnergy > 0.4 && highEnergy > midEnergy * 1.3) {
            category = 'glass_break';
        } else if (midEnergy > 0.35 && midEnergy > lowEnergy && midEnergy > highEnergy) {
            category = 'scream';
        } else if (lowEnergy > 0.4 && lowEnergy > midEnergy) {
            category = 'crash';
        } else if (lowEnergy + midEnergy + highEnergy > 1.2) {
            // General extremely loud sudden impact burst
            category = 'impact';
        }

        return { category, lowEnergy, midEnergy, highEnergy };
    }

    getWaveformData() {
        if (!this.analyser) return null;
        const data = new Uint8Array(this.analyser.fftSize);
        this.analyser.getByteTimeDomainData(data);
        return data;
    }

    getFrequencyData() {
        if (!this.analyser) return null;
        const data = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(data);
        return data;
    }
}
